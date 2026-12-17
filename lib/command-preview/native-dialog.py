#!/usr/bin/python3
"""Render one validated authorization request; credentials stay in native UI."""

import json
import os
import pwd
import shlex
import sys
from datetime import datetime

MAX_MESSAGE_BYTES = 131072
FINAL_RESULTS = {
    "command-completed", "authorization-or-command-failed", "error",
    "cancelled", "expired", "interrupted", "demo-completed",
}


def read_initial_message():
    pending = bytearray()
    while b"\n" not in pending:
        chunk = os.read(sys.stdin.fileno(), 4096)
        if not chunk:
            raise ValueError("Parent closed stdin before the request was complete")
        pending.extend(chunk)
        if len(pending) > MAX_MESSAGE_BYTES:
            raise ValueError("Request exceeds the native dialog message limit")

    line, remainder = bytes(pending).split(b"\n", 1)
    message = json.loads(line)
    if not isinstance(message, dict):
        raise TypeError("Expected a request envelope")
    if not isinstance(message.get("demo"), bool):
        raise TypeError("Expected an explicit demo flag")
    if type(message.get("expiresAt")) is not int:
        raise ValueError("Expected the caller's approval deadline")
    request = message.get("request")
    if not isinstance(request, dict):
        raise TypeError("Expected a validated request")
    return message, remainder


def main():
    if os.geteuid() == 0:
        print("command-preview: the native dialog must not run as root", file=sys.stderr)
        return 1

    has_activation_token = bool(os.environ.get("XDG_ACTIVATION_TOKEN"))
    try:
        import gi

        gi.require_version("Gtk", "4.0")
        gi.require_version("Adw", "1")
        from gi.repository import Adw, Gdk, Gio, GLib, Gtk, Pango

        from pending_notification import PendingNotification

        if not Gtk.init_check():
            raise RuntimeError("A working graphical display is required")
        envelope, pending = read_initial_message()
        deadline = datetime.fromtimestamp(envelope["expiresAt"] / 1000).astimezone()
        deadline_text = deadline.strftime("%Y-%m-%d %H:%M:%S %Z")
    except (ImportError, TypeError, ValueError, RuntimeError, OSError, OverflowError) as error:
        print(f"command-preview: native dialog startup failed: {error}", file=sys.stderr)
        return 1

    class PrivilegeDialog:
        def __init__(self):
            self.request = envelope["request"]
            self.demo = envelope["demo"]
            self.pending = bytearray(pending)
            self.parent_pid = os.getppid()
            self.state = "starting"
            self.exit_code = 0
            self.window = None
            self.notification = None
            self.application = Adw.Application(
                application_id="org.omp.PrivilegePreview",
                flags=Gio.ApplicationFlags.NON_UNIQUE,
            )
            self.application.connect("activate", self.activate)

        def emit(self, result):
            try:
                print(json.dumps({"result": result}), flush=True)
                return True
            except (BrokenPipeError, OSError):
                self.quit()
                return False

        def quit(self):
            self.state = "finished"
            self.application.quit()

        def fail(self, message):
            print(f"command-preview: {message}", file=sys.stderr)
            self.exit_code = 1
            self.quit()

        def finish(self, result):
            if self.state != "waiting":
                return
            self.state = "finished"
            self.emit(result)
            self.application.quit()

        def cancel(self, *_arguments):
            self.finish("cancelled")

        def close_requested(self, *_arguments):
            self.cancel()
            return True

        def key_pressed(self, _controller, keyval, _keycode, _modifiers):
            if keyval == Gdk.KEY_Escape:
                self.cancel()
                return True
            return False

        def approve(self, *_arguments):
            self.finish("demo-completed" if self.demo else "approved")

        def text(self, value, style=None):
            widget = Gtk.Label(label=value, xalign=0, wrap=True, selectable=True)
            widget.set_use_markup(False)
            widget.set_wrap_mode(Pango.WrapMode.WORD_CHAR)
            widget.set_max_width_chars(60)
            if style:
                widget.add_css_class(style)
            return widget

        def section(self, container, title, value):
            container.append(self.text(title, "heading"))
            container.append(self.text(value))

        def activate(self, application):
            try:
                self.build_window(application)
                os.set_blocking(sys.stdin.fileno(), False)
                GLib.io_add_watch(
                    sys.stdin.fileno(),
                    GLib.IO_IN | GLib.IO_HUP | GLib.IO_ERR | GLib.IO_NVAL,
                    self.parent_message,
                )
                GLib.timeout_add_seconds(1, self.check_parent)
                self.state = "waiting"
                wayland = self.window.get_display().__gtype__.name == "GdkWaylandDisplay"
                if wayland and not self.demo and not has_activation_token:
                    # A shell without launch activation cannot identify the focused terminal.
                    self.window.minimize()
                    self.window.set_visible(True)
                else:
                    self.window.present()
                if not self.emit("ready"):
                    return
                if self.pending:
                    self.consume_messages()
                if self.state == "waiting" and not self.demo:
                    try:
                        self.notification = PendingNotification(self.window, deadline_text)
                    except GLib.Error:
                        # The native window remains available without desktop notifications.
                        pass
            except (KeyError, TypeError, ValueError, RuntimeError, OSError) as error:
                self.fail(f"Cannot show the native request: {error}")

        def build_window(self, application):
            request = self.request
            context = request["context"]
            command = request["command"]
            targets = request["target"]
            execution = request["execution"]
            terminal = request.get("terminal", False)
            show_admin_command = execution == "administrator" and not self.demo
            exact_command = shlex.join([command["executable"], *command["arguments"]])
            execution_copy = {
                "administrator": {
                    "header": "Administrator access requested",
                    "details": "Runs as administrator (root), for this command only. ",
                    "continue": (
                        "Continue hands this exact command to polkit for administrator "
                        "authentication. This window does not collect passwords."
                    ),
                },
                "current-user": {
                    "header": "Operation preview",
                    "details": (
                        "Runs directly as the current user, without administrator elevation. "
                    ),
                    "continue": (
                        "Continue runs this exact command directly as your user. "
                        "Any credential request uses the application's normal native UI. "
                        "This window does not collect passwords."
                    ),
                },
            }[execution]
            execution_identity = "Administrator (root, UID 0)"
            if execution == "current-user":
                account = pwd.getpwuid(os.geteuid())
                execution_identity = f"Current user: {account.pw_name} (UID {account.pw_uid})"

            self.window = Adw.ApplicationWindow(
                application=application,
                title=targets[0]["value"],
                default_width=580,
                default_height=650,
            )
            self.window.update_property(
                [Gtk.AccessibleProperty.LABEL], [targets[0]["value"]]
            )
            self.window.connect("close-request", self.close_requested)
            keys = Gtk.EventControllerKey()
            keys.set_propagation_phase(Gtk.PropagationPhase.CAPTURE)
            keys.connect("key-pressed", self.key_pressed)
            self.window.add_controller(keys)

            toolbar = Adw.ToolbarView()
            self.header = Adw.HeaderBar()
            toolbar.add_top_bar(self.header)
            content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=14)
            for side in ("top", "bottom", "start", "end"):
                getattr(content, "set_margin_" + side)(24)

            content.append(self.text("Demo · No authentication or execution" if self.demo
                                     else execution_copy["header"], "dim-label"))
            content.append(self.text(targets[0]["value"], "title-1"))
            self.section(content, "What happened", context["whatHappened"])
            pull_request_url = context.get("pullRequestUrl")
            if pull_request_url:
                pull_request_number = pull_request_url.rsplit("/", 1)[-1]
                content.append(Gtk.LinkButton(
                    uri=pull_request_url,
                    label=f"View PR #{pull_request_number}",
                    halign=Gtk.Align.START,
                ))
            content.append(self.text(request["reason"]))
            if context.get("repository"):
                self.section(content, "Project", context["repository"])
            for target in targets[1:]:
                self.section(content, target["label"], target["value"])
            self.section(content, "Execution identity",
                         f"Demo only; would use {execution_identity}" if self.demo
                         else execution_identity)

            if terminal:
                cwd_prefix = command["cwd"].rstrip("/") + "/"
                executable = command["executable"]
                if executable.startswith(cwd_prefix) and executable != cwd_prefix:
                    executable = "./" + executable[len(cwd_prefix):]
                self.section(content, "Command in terminal",
                             shlex.join([executable, *command["arguments"]]))

            details = Gtk.Expander(label="Details")
            detail_content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
            detail_content.set_margin_top(12)
            if not show_admin_command:
                self.section(detail_content, "Exact command (quoted arguments)", exact_command)
                self.section(detail_content, "Working directory", command["cwd"])
            self.section(detail_content, "User goal", context["task"])
            self.section(detail_content, "Intended effect", context["completionEffect"])
            self.section(detail_content, "Requested by", context["agent"])
            execution_details = execution_copy["details"]
            if terminal:
                execution_details = "A local terminal runs the command as the current user. "
            detail_content.append(self.text(
                "Demo only: this command will not run." if self.demo else
                execution_details
                + "The displayed command and arguments are passed directly, not to a shell.",
                "dim-label",
            ))
            details.set_child(detail_content)
            content.append(details)

            continue_copy = execution_copy["continue"]
            if terminal:
                continue_copy = (
                    "Continue opens a terminal and runs this exact command as your user. "
                    "If the command requests credentials, enter them only in the terminal."
                )
            self.status = self.text("" if self.demo else continue_copy, "dim-label")
            if not self.demo:
                content.append(self.status)
            content.append(self.text(
                f"Approval expires at {deadline_text}.",
                "dim-label",
            ))
            scroller = Gtk.ScrolledWindow(
                hscrollbar_policy=Gtk.PolicyType.NEVER,
                vscrollbar_policy=Gtk.PolicyType.AUTOMATIC,
                vexpand=True,
            )
            scroller.set_child(content)
            toolbar.set_content(scroller)

            footer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
            actions = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12,
                              halign=Gtk.Align.END)
            for side in ("top", "bottom", "start", "end"):
                getattr(actions, "set_margin_" + side)(12)
            self.cancel_button = Gtk.Button(label="Cancel")
            self.cancel_button.connect("clicked", self.cancel)
            self.continue_button = Gtk.Button(label="Close Demo" if self.demo else "Continue")
            self.continue_button.add_css_class("suggested-action")
            self.continue_button.connect("clicked", self.approve)
            if show_admin_command:
                approval_command = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
                approval_command.set_margin_start(24)
                approval_command.set_margin_end(24)
                approval_command.set_margin_top(8)
                self.section(approval_command, "Working directory", command["cwd"])
                self.section(approval_command, "Exact command (quoted arguments)", exact_command)
                command_scroller = Gtk.ScrolledWindow(
                    hscrollbar_policy=Gtk.PolicyType.NEVER,
                    vscrollbar_policy=Gtk.PolicyType.AUTOMATIC,
                    propagate_natural_height=True,
                    max_content_height=150,
                )
                command_scroller.set_child(approval_command)
                footer.append(command_scroller)
                copy_command = Gtk.Button(label="Copy Command")
                copy_command.connect(
                    "clicked", lambda _button: self.window.get_clipboard().set(exact_command)
                )
                actions.append(copy_command)

            actions.append(self.cancel_button)
            actions.append(self.continue_button)
            footer.append(actions)
            toolbar.add_bottom_bar(footer)
            self.window.set_content(toolbar)
            self.cancel_button.grab_focus()

        def consume_messages(self):
            if len(self.pending) > MAX_MESSAGE_BYTES:
                self.fail("Parent message exceeds the native dialog limit")
                return False
            while b"\n" in self.pending:
                line, remainder = self.pending.split(b"\n", 1)
                self.pending = bytearray(remainder)
                try:
                    message = json.loads(line)
                except (ValueError, UnicodeDecodeError):
                    self.fail("Parent sent an invalid completion message")
                    return False
                if (not isinstance(message, dict)
                        or not isinstance(message.get("result"), str)
                        or message["result"] not in FINAL_RESULTS):
                    self.fail("Parent sent an unexpected completion message")
                    return False
                self.quit()
                return False
            return True

        def parent_message(self, descriptor, condition):
            if condition & (GLib.IO_ERR | GLib.IO_NVAL):
                self.quit()
                return GLib.SOURCE_REMOVE
            try:
                chunk = os.read(descriptor, 4096)
            except BlockingIOError:
                return GLib.SOURCE_CONTINUE
            except OSError:
                self.quit()
                return GLib.SOURCE_REMOVE
            if not chunk:
                self.quit()
                return GLib.SOURCE_REMOVE
            self.pending.extend(chunk)
            if not self.consume_messages():
                return GLib.SOURCE_REMOVE
            return GLib.SOURCE_CONTINUE

        def check_parent(self):
            if self.state == "finished":
                return GLib.SOURCE_REMOVE
            if os.getppid() != self.parent_pid:
                self.quit()
                return GLib.SOURCE_REMOVE
            return GLib.SOURCE_CONTINUE

        def run(self):
            try:
                application_status = self.application.run([])
                return self.exit_code or application_status
            finally:
                if self.notification:
                    try:
                        self.notification.close()
                    except GLib.Error:
                        pass

    return PrivilegeDialog().run()


if __name__ == "__main__":
    sys.exit(main())
