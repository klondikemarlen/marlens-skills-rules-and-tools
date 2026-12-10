# Maintainer Release Workflow

Follow the [feature workflow](../workflows/feature-workflow.md), [contribution policy](../../.github/CONTRIBUTING.md), and [checkout rules](../../AGENTS.md#same-origin-github-delivery). This page records what is specific to releasing this repository. See [maintainer checks](../deployment/maintainer-checks.md) for local setup and verification commands.

1. Bump `package.json` for every change and keep the lockfile and Claude manifest aligned. Curate the outcome under `Unreleased` in [CHANGELOG.md](../../CHANGELOG.md) using the [release-notes workflow](../workflows/release-notes-workflow.md).
2. At release preparation, move the changelog outcome into the selected version heading with a UTC date and a real PR, release, or immutable comparison link.
3. Merge the reviewed PR to `main`: **that merge is the release**, not a separate npm or marketplace publish. Verify the changelog date against GitHub's `mergedAt`; correct a mismatch through the normal issue and PR workflow. If the fix already landed on `main`, cite the commit when closing the issue instead of creating a misleading closing PR.
4. Reinstall from this repository after merge. Follow the [checkout's reinstall instructions](../../AGENTS.md#repo-release-rules) and [released-plugin QA](../references/omp-plugin-install-reference.md#released-plugin-qa) to verify the installed artifact and test changed behavior in a fresh OMP process.

## Release Versioning

Use semantic versioning with cumulative release judgment:

- Bump **major** for a breaking public plugin, tool, skill, workflow, or configuration contract.
- Bump **minor** for a backward-compatible reusable capability, substantive core workflow change, or a cumulative set of compatible changes that now merits a higher-tier release.
- Bump **patch** for compatible fixes, clarifications, and narrow maintenance.

There is no numeric patch threshold. Promote to a minor release before a long run of compatible changes becomes misleading; use the size and public significance of the accumulated work rather than a mechanical counter. Do not rewrite historical versions.

## Stability

The package's public surfaces are its installable metadata, skill entrypoints, workflows/templates/references under `docs/`, examples, rules, packaged commands, and thin OMP/Claude adapters. Optional companion runtimes, downstream project configuration, browser automation, and project test dependencies are separate concerns with their own owners.
