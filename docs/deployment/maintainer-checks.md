# Maintainer Development and Deployment Checks

Use Node.js 22.13 or newer on the 22.x line, or Node.js 24+, with npm, Bun 1.4.4, and Python 3.10+ with `venv` support. Run these commands natively from this checkout:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-lint.txt
npm ci
npm run lint
npm run lint:python
npm test
npm run test:memory
npm run test:reviewed-files
npm pack --dry-run --json
```

JavaScript/TypeScript lint runs without fixes or warnings; TypeScript lint is not typechecking. Python lint uses the repository's pinned Ruff rules for the native dialog. GUI dependencies are separate system prerequisites; linting does not open a window or request administrator access.

The [Verifier bindings](../../.omp-verifier.json) are checkout-specific, not installed rules for consuming projects. The packaged `bin/dev` is a downstream Docker Compose helper, **not this repository's test wrapper**; these checks need no Docker service. CI runs both lint commands, the package checks, and the native-memory and reviewed-files suites.

## Develop a Plugin From This Checkout

Use the absolute path of your local checkout in the applicable command:

```bash
omp plugin link /path/to/marlens-skills-rules-and-tools
claude --plugin-dir /path/to/marlens-skills-rules-and-tools
```

For a compatible OMP version, [reload local extension changes](../references/omp-plugin-install-reference.md#reload-local-extension-changes) in the current development session; otherwise start a fresh session. A local link or reload does not verify the remote release; see [release verification](../maintainer/release-workflow.md).
