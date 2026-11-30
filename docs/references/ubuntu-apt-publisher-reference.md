# Moving an Ubuntu Package from a PPA to OBS

Changing the publisher from Launchpad to the Open Build Service (OBS) should leave users on APT with the same binary package name and a normal upgrade path. The package repository owns its release commands, supported Ubuntu series and architectures, archive address, signing-key fingerprint, and installation instructions. A tracking issue is not evidence that an archive exists or a package has shipped.

## Archive and Release Identity

Use a permanent OBS project dedicated to the releasing project. For Marlen's packages, the convention is `home:klondikemarlen:<project>`. Record the OBS source package and Debian binary package names separately when they differ. Read the actual repository name and build architectures from the OBS project configuration; map them to the supported Ubuntu series and APT architectures. For example, [ompi's completed cutover](https://github.com/klondikemarlen/omp-instance-control/issues/126) used `xUbuntu_26.04` and OBS `x86_64` for Resolute `amd64`. That archive serves ompi, not other projects. A pilot URL is not an installation channel.

Build the Debian source package from the reviewed release revision. Upload its `.dsc` and every referenced source file after verifying their checksums. Preserve the existing binary package identity and choose a Debian version strictly newer than the last PPA package (`dpkg --compare-versions`); compare the full versions, including any epoch and Debian revision. Record the source revision, OBS build result, and published version for each supported target.

## Trust and Upgrade Evidence

Ship a project-specific deb822 `.sources` file pointing to the verified permanent repository. Scope trust to that source with `Signed-By`: embed its public signing key or reference a dedicated keyring. Check the full signing-key fingerprint against the expected project key obtained through an independently trusted channel. Do not add the key to global APT trust. Verify the signed Release metadata and follow its checksums through the Packages index to the binary for the claimed version and architecture. An OBS build marked successful is not proof that APT can install it.

In disposable Ubuntu matching each supported target, install the last PPA package first. Add the new source alongside the PPA, refresh APT, and inspect `apt-cache policy <package>` for the candidate's version **and origin**. Stop if either is wrong. Upgrade through APT and check the installed version and a user-facing command in a fresh process. Remove and reinstall from OBS, then repeat the installed checks. Only after the OBS origin and upgrade path are verified should the migration instructions explain how users can disable their old source. Keep the PPA available for existing users; stop new Launchpad uploads at cutover. Release QA does not authorize changing a workstation's sources, trust, or installed packages.
