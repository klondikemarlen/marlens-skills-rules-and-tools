# Publishing Ubuntu Packages With OBS

The package repository owns its release commands, supported Ubuntu series and architectures, archive address, signing-key fingerprint, and installation instructions. The Open Build Service (OBS) can replace Launchpad as publisher without changing the binary package name or breaking normal APT upgrades.

## Archive and Release Identity

A permanent OBS project serves one releasing project. For Marlen's packages the convention is `home:klondikemarlen:<project>`. The OBS source name can differ from the APT binary package name, and the OBS repository and build architecture names can differ from their Ubuntu series and APT counterparts. For example, [ompi's completed cutover](https://github.com/klondikemarlen/omp-instance-control/issues/126) used `xUbuntu_26.04` and OBS `x86_64` for Resolute `amd64`. A pilot archive is not the permanent update channel.

Debian version ordering compares the full version, including any epoch and Debian revision. A normal upgrade from a PPA requires the first OBS version to sort strictly above the last PPA version.

## Local OBS Authentication

The local publisher uses the invoking user’s `osc` login. Authentication to OBS and permission to release are separate: a desktop keyring can supply credentials, but neither a stored credential nor a green CI run expands the requested release scope.

On Ubuntu with GNOME Keyring, the optional `python3-keyring` package enables the **Secret Service** password-store choice in `osc`. Install it once (`sudo apt install python3-keyring`) as a separate workstation setup step, not inside the publisher. Then, as the normal user, run `osc config https://api.opensuse.org --change-password` in a private terminal (substitute the intended API URL for another OBS server). Enter the existing OBS password at the hidden prompt and select **Secret Service** by name. This sets the local credential, not a new password on OBS. If only transient, obfuscated, or plaintext stores appear, cancel and check the keyring setup; do not silently downgrade storage.

Run subsequent releases directly. If a credential interaction is necessary, leave it to the native keyring dialog or the operator at the application’s own prompt; never collect the credential in chat, arguments, or logs. If a command is interrupted, inspect the OBS revision and source digests before considering another submission. An identical-release readback verifies the previously published bytes, not a new upload. Success without a terminal does not prove a keyring unlock or retrieval: `osc` can reuse an authenticated session.

## Evidence for Each Release Stage

Tested-source provenance ties the full Git SHA and Debian version to an exact successful GitHub Actions run and attempt. The artifact's SHA-256 digests identify the tested `.dsc` and all referenced source files; the descriptor's own checksums identify the payload it declares. OBS submission evidence ties those same bytes to a source revision and source identity. Neither CI success nor source submission proves archive availability.

Signed publication evidence links the successful OBS build for that source revision to the archive. The archive's signed Release metadata authenticates the Packages index by SHA-256; the index authenticates the binary for the expected name, version, and architecture. The downloaded binary digest must also match that OBS build. A tracking issue or a successful build alone does not establish signed publication or installation.

## Archive Trust and Install Evidence

A project-specific deb822 `.sources` entry points to the permanent archive. Its `Signed-By` field confines trust to the embedded public signing key or a dedicated keyring, rather than trusting that key globally. The expected full signing-key fingerprint comes from an independently trusted channel.

Installation evidence shows the expected candidate version and origin on the supported Ubuntu target, the installed version, and a working user-facing command in a fresh process. A clean OBS installation does not by itself establish that a PPA installation upgrades in place.
