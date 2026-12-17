"""Run an approved argv in a local VTE terminal; stdout carries only the outcome."""

import json
import os
import signal
import sys


def run_terminal(command):
    import gi

    gi.require_version("Gtk", "3.0")
    gi.require_version("Vte", "2.91")
    from gi.repository import Gio, GLib, Gtk, Vte

    if not Gtk.init_check()[0]:
        raise RuntimeError("Cannot open a desktop terminal.")

    window = Gtk.Window(title="Command Preview · Terminal", default_width=780, default_height=440)
    terminal = Vte.Terminal()
    window.add(terminal)
    pending_spawn = Gio.Cancellable()
    outcome = None

    def child_exited(_terminal, status):
        nonlocal outcome
        if os.WIFEXITED(status):
            outcome = {"exitCode": os.WEXITSTATUS(status), "signal": None}
        elif os.WIFSIGNALED(status):
            outcome = {"exitCode": None, "signal": signal.Signals(os.WTERMSIG(status)).name}
        Gtk.main_quit()

    def spawned(_terminal, _pid, error, _data):
        nonlocal outcome
        if error is not None:
            outcome = {"message": error.message}
            Gtk.main_quit()

    def closed(_window):
        pending_spawn.cancel()
        Gtk.main_quit()

    window.connect("destroy", closed)
    terminal.connect("child-exited", child_exited)
    window.show_all()
    terminal.grab_focus()
    # Launch locally: do not ask another process or service to run the command.
    terminal.spawn_async(
        Vte.PtyFlags.DEFAULT, os.getcwd(), command, None,
        GLib.SpawnFlags(Vte.SPAWN_NO_SYSTEMD_SCOPE), None, None, 10_000,
        pending_spawn, spawned, None,
    )
    Gtk.main()
    return outcome


def main():
    try:
        outcome = run_terminal(sys.argv[1:])
    except (ImportError, OSError, RuntimeError, TypeError, ValueError) as error:
        outcome = {"message": f"Cannot start the local VTE terminal: {error}"}
    if outcome is not None:
        print(json.dumps(outcome), flush=True)


if __name__ == "__main__":
    main()
