# Publishing Ubuntu Packages With OBS

The package repository owns its release commands, supported Ubuntu series and architectures, archive address, signing-key fingerprint, and installation instructions. Publishing through the Open Build Service (OBS) keeps users on APT. When moving from Launchpad, keep the same binary package name and a normal upgrade path. A tracking issue is not evidence that an archive exists or a package has shipped.

## Archive and Release Identity

Use a permanent OBS project dedicated to the releasing project. For Marlen's packages, the convention is `home:klondikemarlen:<project>`. Record the OBS source package and Debian binary package names separately when they differ. Read the actual repository name and build architectures from the OBS project configuration; map them to the supported Ubuntu series and APT architectures. For example, [ompi's completed cutover](https://github.com/klondikemarlen/omp-instance-control/issues/126) used `xUbuntu_26.04` and OBS `x86_64` for Resolute `amd64`. That archive serves ompi, not other projects. A pilot URL is not an installation channel.

Advance the Debian version in `debian/changelog` for each new production release. Compare full versions with `dpkg --compare-versions`, including any epoch and Debian revision. At a PPA cutover, the first OBS version must also be strictly newer than the last PPA version.

## GitHub Prepares the Tested Sources

After merge, the repository's GitHub Actions workflow for pushes to `main` tests that exact commit and prepares the Debian source package from it. The successful run attempt's artifact must identify the full Git commit SHA, the Debian version from that commit, and the SHA-256 digest of the `.dsc` and every source file it references. Keep the workflow run ID and attempt number with that evidence. No Git tag or GitHub Release is required; the tested source artifact is the handoff.

## The Maintainer Submits Locally

Once CI succeeds, the maintainer can run `./bin/publish <commit>` with the full tested commit SHA and their existing local `osc` login for the intended OBS project and package. That invocation is the only production approval; neither the merge nor local login on its own approves submission. GitHub must not hold OBS credentials, use a deployment environment for publication, or submit to OBS. Do not offer a parallel CI or manual upload path.

Before writing to production, the command must resolve the artifact from the exact successful `main` push run and attempt for that SHA. Verify the commit and Debian version, the SHA-256 digest of every source file, and the `.dsc` checksums of the files it references. If the artifact expired or is unavailable, stop until a new successful attempt tests and packages the same SHA. Reject mismatches; do not substitute a newer commit or rebuild locally.

Submit only the verified files for a version newer than production. If that version is already submitted, do not replace its files: continue verification only if the source bytes match. Record the OBS revision and source identity, and confirm the files at that revision match the tested digests. If archive proof is pending after submission, continue verifying that revision instead of resubmitting it.

## Trust and Upgrade Evidence

Ship a project-specific deb822 `.sources` file pointing to the verified permanent repository. Scope trust to that source with `Signed-By`: embed its public signing key or reference a dedicated keyring. Check the full signing-key fingerprint against the expected project key obtained through an independently trusted channel. Do not add the key to global APT trust.

For each supported target, match the successful OBS build to the submitted source revision. Verify the archive's signed Release metadata and follow its SHA-256 checksums through the Packages index to the exact binary name, version, and architecture. Match the downloaded binary's digest to both the signed index and that OBS build. Record the source revision, build result, and signed archive proof separately. An accepted submission or successful build is not proof that APT can install it.

In disposable Ubuntu matching each supported target, refresh APT with the verified source configured. Check `apt-cache policy <package>` for the candidate's version **and origin**; stop if either is wrong. Test installation of the exact OBS version, then check the installed version and a user-facing command in a fresh process. For a PPA migration, first install the last PPA package, add the OBS source alongside the PPA, and prove the in-place APT upgrade before removing and reinstalling from OBS and repeating the installed checks. Only then document how users can disable their old source. Keep the PPA available for existing users; stop new Launchpad uploads at cutover. Release QA does not authorize changing a workstation's sources, trust, or installed packages.
