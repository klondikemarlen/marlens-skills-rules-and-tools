"""Offer a desktop action that raises an existing pending preview, never approves it."""

from gi.repository import Gio, GLib

SERVICE = "org.freedesktop.Notifications"
OBJECT_PATH = "/org/freedesktop/Notifications"
CALL_TIMEOUT_MS = 500


class PendingNotification:
    def __init__(self, window, deadline):
        self.window = window
        self.proxy = Gio.DBusProxy.new_for_bus_sync(
            Gio.BusType.SESSION,
            Gio.DBusProxyFlags.DO_NOT_AUTO_START | Gio.DBusProxyFlags.DO_NOT_LOAD_PROPERTIES,
            None, SERVICE, OBJECT_PATH, SERVICE, None,
        )
        self.owner = self.proxy.get_name_owner()
        self.activation_token = None
        self.notification_id = self.call("Notify", GLib.Variant("(susssasa{sv}i)", (
            "Command Preview", 0, "dialog-question", "Command approval pending",
            f"Expires at {deadline}. Open the existing preview to review it.",
            ["default", "Show Preview", "show-preview", "Show Preview"],
            {"resident": GLib.Variant("b", True), "suppress-sound": GLib.Variant("b", True)},
            0,
        ))).unpack()[0]
        self.proxy.connect("g-signal", self.on_signal)

    def call(self, method, arguments):
        return self.proxy.call_sync(
            method, arguments, Gio.DBusCallFlags.NO_AUTO_START, CALL_TIMEOUT_MS, None,
        )

    def on_signal(self, _proxy, sender, name, values):
        if not self.notification_id or sender != self.owner:
            return
        if name not in {"ActivationToken", "ActionInvoked", "NotificationClosed"}:
            return

        notification_id, payload = values.unpack()
        if notification_id != self.notification_id:
            return
        if name == "ActivationToken":
            self.activation_token = payload
        elif name == "NotificationClosed":
            self.notification_id = None
            self.activation_token = None
        elif payload in {"default", "show-preview"}:
            if self.activation_token:
                self.window.set_startup_id(self.activation_token)
                self.activation_token = None
            self.window.unminimize()
            self.window.present()

    def close(self):
        if self.notification_id and self.proxy.get_name_owner() == self.owner:
            notification_id = self.notification_id
            self.notification_id = None
            self.call("CloseNotification", GLib.Variant("(u)", (notification_id,)))
