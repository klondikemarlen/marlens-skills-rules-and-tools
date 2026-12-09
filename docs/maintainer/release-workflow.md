# Maintainer Release Workflow

The detailed [feature workflow](../workflows/feature-workflow.md) and [contribution policy](../../.github/CONTRIBUTING.md) remain authoritative. Extra proposal approval applies only to external contributions with concrete security implications; maintainer requests and routine low-risk contributions follow normal scoped delivery and review.

In this repo only, an explicit request to follow the GitHub issue or feature request workflow authorizes staging and committing the scoped files for that workflow. Keep the broader global Git safety rules in place for other repositories.

1. Create or identify an issue with the user story and acceptance criteria.
2. Branch from current `main` using the issue number and a concise outcome slug before editing when possible; create the issue-named branch before committing existing scoped work.
3. Make the smallest change that resolves the request, including affected docs and skill mirrors.
4. Bump `package.json` for every change, keeping the lockfile and Claude manifest aligned. Curate the outcome under `Unreleased` in [CHANGELOG.md](../../CHANGELOG.md), following the [release-notes workflow](../workflows/release-notes-workflow.md).
5. Open an issue-linked draft PR as soon as the first coherent change can be pushed. Continue implementation and QA in that draft; mark it ready only after verification.
6. At release preparation, move the changelog outcome into the selected version heading with a UTC date and real PR/release or immutable comparison link. Merge to `main`: **that merge is this package's release**. Verify the date against GitHub's `mergedAt`; correct a mismatch through the normal issue/PR flow. Do not claim a separate npm or marketplace publish.
7. Close the issue via the fixing PR. If a fix already landed directly on `main`, cite its commit and close the issue rather than creating a misleading closing PR.
8. Reinstall from this repository after merge, verify the installed artifact, and reload the plugin if supported or restart OMP before retesting.

## Release Versioning

Use semantic versioning with cumulative release judgment:

- Bump **major** for a breaking public plugin, tool, skill, workflow, or configuration contract.
- Bump **minor** for a backward-compatible reusable capability, substantive core workflow change, or a cumulative set of compatible changes that now merits a higher-tier release.
- Bump **patch** for compatible fixes, clarifications, and narrow maintenance.

There is no numeric patch threshold. Promote to a minor release before a long run of compatible changes becomes misleading; use the size and public significance of the accumulated work rather than a mechanical counter. Do not rewrite historical versions.

## Stability

The package's public surfaces are its installable metadata, skill entrypoints, workflows/templates/references under `docs/`, examples, rules, packaged commands, and thin OMP/Claude adapters. Optional companion runtimes, downstream project configuration, browser automation, and project test dependencies are separate concerns with their own owners.
