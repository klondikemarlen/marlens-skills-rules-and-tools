# Development Tooling Portability Reference

Use when making project development tools reproducible or deciding whether a project-local executable helper belongs in this shared package.

## Project-Scoped Development Tools

When a tool needs to match the repository’s chosen runtime or dependency versions, prefer declaring it as a project development dependency and committing the matching lockfile. Document the supported install and launch commands from the project directory, including how the consuming process finds the local executable. Keep independently managed workstation prerequisites in their existing installation channels; this is not a reason to change version managers or remove global tools.

Try the ordinary launch first. For example, in a trusted TypeScript 5 project with `typescript` and `typescript-language-server` in `devDependencies`, run `npm ci`. With no global language server or manual `PATH` additions, start `omp` from the project directory and request references to an exported symbol. Confirm the result includes its use in another file. With local discovery enabled, OMP finds the server in `node_modules/.bin`; document the plain launch.

A successful `npm run editor` alone doesn't show a wrapper is needed: npm changes executable lookup for the editor and its children. If ordinary discovery fails, prefer a supported tool-specific setting. If a wrapper is still necessary, scope it to that consumer and document how it changes command resolution. Repeat the same lookup.

## Shared Dev Wrapper Pattern

Start from the ordinary repository-root setup: install the documented Ruby/runtime and project dependencies, provide required local configuration, then run `bin/dev` from the project root. The shared Ruby `dev` executable owns generic Docker Compose commands and project-local `bin/dev` shims select the local config path and pass caller arguments through unchanged. Keep service names, command overrides, ports, profiles, and environment details in `dev.config.rb`.

The shared wrapper should own behavior that is consistent across repositories: compose passthrough, `up`, `down`, `logs`, `ps`, `run`, `exec`, service shells, test dispatch, and type-check dispatch. Local projects should own the names and commands that vary.

On the documented path, required prerequisites should be present. If a required editor, configuration value, executable, or integration prerequisite is absent, fail with a direct actionable error; do not add fallback startup branches merely to make an unsupported setup appear to work. Keep the check at the boundary that owns the prerequisite.

### Choosing a Language for a CLI

Keep shell for command glue: a launcher that ends in `exec dev --config dev.config.rb "$@"` hands the work and the arguments to another program. A generator that validates a destination, chooses file permissions, and writes several files owns those decisions itself. For that tool, prefer a language the project already runs and tests, such as Ruby or JavaScript, so its validation, writes, and failure paths read together. Choose by responsibility, not by line count; do not introduce a runtime or rewrite unrelated scripts to satisfy this preference.

### Thin Entry Points and Values

Forward caller options verbatim and let the underlying command own its option semantics. For example, `bin/dev up -d --wait` should reach Compose as supplied; do not parse a local `--wait` or `--wait=true` and synthesize `-d`. A documented upstream limitation is not by itself reason to build a project-specific compatibility parser.

Use ordinary Bundler and repository configuration. Avoid custom `BUNDLE_GEMFILE` discovery or repeated configuration calls when standard setup and one clear default suffice. Keep required bind/exposure configuration explicit; do not invent credentials, editor commands, or unrelated defaults.

Use descriptive names for values and helpers. For dynamic environment passed to a Ruby API that accepts a hash, use one builder (for example, `dynamic_environment_variables`) and keep native hash values until the shell boundary requires serialization. Avoid duplicate builders, dual-format flags, and indirection that merely renames a direct operation.

A static callable that only constructs and delegates should preserve that boundary: `static perform(options) { return new Task(options).perform() }`. The instance operation loads its prerequisites before reading settings so direct instance callers and static callers follow the same sequence. Keep genuinely static work static, and leave process-wide setup at the outer entrypoint when it belongs to that process rather than the operation. Do not introduce a base class just to implement the delegate.

#### Application-Owned Runtime Paths

Resolve files owned by the application from a named root anchored to a known module or the installed executable layout, not from the caller's working directory or a nested helper's relative depth. Declare the root once; a short relative hop at that declaration is fine. Reuse an existing root when it does not require importing unrelated application startup. Preserve the established meaning of paths provided by the caller.

For example, if the installed CLI entrypoint is in `dist/` one level below the application root, declare the root from that entrypoint and resolve the application's environment file there. The caller's `--input ./records.csv` remains relative to the calling directory:

```js
const applicationRoot = new URL("../", import.meta.url)
const environmentFile = new URL("config/operator.env", applicationRoot)
```

Run a small smoke from a different working directory to confirm that the owned file resolves to the same location while the caller's relative input does not.

#### Ownership and Control-Boundary Checks

When a wrapper validates configured keys or ownership, derive the catalog from the authoritative runtime configuration or the same builder used for execution; do not maintain a parallel key list. A small disposable add/remove-setting scenario should show that validation coverage follows that owner without a separate policy edit. Preserve only override boundaries accepted by the project contract: deriving validation ownership does not require changing runtime configuration or inventing an override feature.

Keep wrapper control decisions separate from child-command data. A child argument that resembles a wrapper flag (including `--help` or `-h`) remains opaque and must not skip wrapper-owned prerequisite, conflict, or lifecycle checks. Determine control behavior only from wrapper-owned argument positions and the operation grammar; do not scan the full argv for familiar flags, build a universal parser, or maintain an upstream option catalog. Preserve thin passthrough unchanged.

For a wrapper with configuration validation or child-process forwarding, use disposable behavioral smoke scenarios when no established focused suite covers the contract:

- Add and remove a setting at the authoritative configuration/execution source, confirming validation ownership follows each change with no parallel catalog edit. Exercise only genuine overrides allowed by the existing project contract; do not add runtime configuration or override behavior for the smoke.
- With a conflicting setup, invoke the wrapper to spawn an actual child process whose trailing arguments include `--help` and, separately, `-h`; both calls must reject before the child starts. Do not substitute a mock that only echoes a copied argv.
- With valid configuration, spawn the same child with trailing `--help`, `-h`, an empty argument, and an argument containing spaces; verify the child actually starts and receives each argument unchanged, including empty/spaced values.
- Exercise genuine wrapper/operation help at its wrapper-owned position and verify it remains available without starting the wrapped process.

The guidance consumer scenario for wrapper reviews should select these ownership and spawned-child checks whenever the change touches validation catalogs, argument handling, or preflight decisions.

### Dependency Release Selection

When adopting or integrating a dependency, honor an explicit request for its latest published release: at the adoption decision, inspect the authoritative package registry and that release's public API and changelog. Reuse a sibling project's responsibility boundaries and organization, but do not treat its older dependency pin as a constraint that overrides the request. Prefer documented capabilities and defaults of the requested release over plumbing needed only by an older reference, while preserving necessary integration and safety boundaries.

Before removing consumer setup, check the caller's settings and the release's changed defaults, security implications, and compatibility with the project's dependency constraints. If an evidenced incompatibility or release constraint prevents adoption, state the evidence and the materially different choice before reducing scope. Without an upgrade request, leave intentional pins unchanged; stylistic alignment alone does not authorize an upgrade.

For an installed executable's upgrade, first resolve the executable actually used (including PATH/symlinks), its installed version, and its distribution/package owner. Upgrade through that same distribution by default. Distinguish the newest upstream release from the newest release offered by the installed distribution; do not add a standalone installation, change channels/distributions, or retain a second copy merely because another source is newer. If no newer version is available there, report the limitation and leave the installation unchanged.

An explicitly requested distribution migration or multiple-version setup is a different authorized outcome; preserve its chosen coexistence/removal contract and normal privilege/safety gates. For example, an ordinary upgrade of a Snap-managed AWS CLI uses the installed Snap distribution, not a parallel official installer for rollback. A source inspection or proposed command does not prove an upgrade: afterward verify the resolved executable and installed version through that same owner.

When adding or updating a declared versioned dependency or artifact reference, prefer an exact selected version rather than a compatible range or floating `latest`; keep its lockfile consistent. Preserve deliberate package compatibility ranges, such as peer dependency contracts, and stronger ecosystem/project requirements. This does not authorize upgrading untouched dependencies or override [routine OMP default-branch installation](omp-plugin-install-reference.md#routine-install).

Verify the chosen version in the manifest and lockfile, confirm the installed artifact version, and exercise the changed consumer path. Do not claim a version is latest based on an earlier check in the conversation. Registry inspection is an adoption-time decision, not a repeated query on every tool turn or an automatic-upgrade policy.

When upgrading a runtime library whose consumers use separately shipped type declarations, include the companion declaration package in the same change when a newer compatible release is available. Check the runtime release’s public API and the declaration package’s published compiler support (for example, minimum TypeScript version, compiler-specific tags, or `typesVersions`). Match the API and the project’s resolved compiler, not the runtime and declaration version numbers. If the current declarations already fit or no compatible update is available, record why they were kept. This does not apply to bundled types or unrelated declaration packages.

Check the runtime and declaration entries in every affected manifest and their resolved versions in the corresponding lockfiles, including when the declarations stay unchanged. Use targeted package-manager updates rather than refreshing unrelated packages. Run each affected consumer’s normal type-check with its existing compiler against the declarations it actually resolves; inspect compiler module resolution if multiple declaration copies make that unclear. A successful runtime build alone is not evidence that the consumer checked the intended declarations.

For example, consider an API and a web app that use Lodash `4.18.1` and TypeScript `5.4.5`. The `@types/lodash` `4.17.24` release declares a TypeScript `5.2` minimum; `4.17.25` requires `5.6`. Check the Lodash APIs both apps use and choose `4.17.24` rather than upgrading the compiler for the newer declarations. Verify the resolution in both lockfiles, install from them, and run the API and web type-checks separately.

### Local npm Dependencies

The documented consumer install should provision both a declared local package and its transitive runtime dependencies. A `file:` directory dependency installed as a symlink can resolve the sibling's entry point without installing the packages it imports. Document a separate install only for developers running the sibling on its own.

For example, for adjacent `app/` and `local-helper/` packages outside an npm workspace, declare `"local-helper": "file:../local-helper"` in `app/package.json` under `dependencies`. Put the helper's runtime dependencies in `local-helper/package.json` under `dependencies`. Set `install-links=true` in `app/.npmrc` so npm packs and installs the sibling instead of symlinking it. Generate `app/package-lock.json` with that setting in place (`npm install --package-lock-only` from `app/`) and commit the manifest, config, and matching lockfile together. The normal consumer setup is then `npm ci` from `app/`.

An existing npm workspace can instead install from its root with its workspace lockfile. A project can also reference a packed local `.tgz` via `file:`, provided the tarball is available at the declared path on a clean setup and the lockfile matches it. Choose the setup that fits the repository; no workspace migration is required.

Verify from a clean checkout with no preexisting `node_modules` in either package. Run the documented install, then run a real consumer command that imports the helper and calls behavior that uses one of its runtime dependencies. For example, run `node check.mjs` from `app/` where `check.mjs` imports `local-helper` and calls it to validate input using a dependency declared by the helper. Installing successfully or resolving the helper's entry point alone does not prove its runtime dependencies work.

### Before and After

Before: a shim detects `--wait`/`--wait=true`, edits arguments to inject `-d`, checks whether an editor exists, then silently starts without editor integration if absent. This duplicates upstream option handling and hides a missing prerequisite.

After: `exec dev --config dev.config.rb "$@"` forwards the invocation unchanged; `dev up -d --wait` requests detached startup with Compose's own flags. The normal setup supplies required editor/configuration, and a missing editor fails explicitly with an actionable message. This follows the project's existing shim/config split; it does not remove real integration prerequisites or adapter-owned cleanup.

Review criteria: reject fallback branches, local argument normalization, repeated configuration, duplicate environment builders, and generic helper indirection unless a concrete current invariant or integration boundary requires them. Keep necessary safety/lifecycle contracts and enable optional integrations only on paths that supply their prerequisites (for example, do not activate a mounted Vite plugin for a one-off container that lacks its module).

## Ownership Boundary

The shared wrapper and any future reusable helpers own cross-project command mechanics and reusable adapter behavior. A project owns its entrypoint, configuration, service and command names, Compose files, ports, credentials, deployment assumptions, and opt-in integrations. Reuse the existing shim, `dev.config.rb`, and plugin extension points; do not turn the shared layer into an exhaustive compatibility framework or require a universal DSL.

The examples and criteria above reflect reviewed corrections and observed QA in [Travel Authorization PR #406](https://github.com/icefoganalytics/travel-authorization/pull/406): [thin-helper and detached-startup correction](https://github.com/icefoganalytics/travel-authorization/pull/406#issuecomment-6149477228), [happy-path/configuration correction](https://github.com/icefoganalytics/travel-authorization/pull/406#issuecomment-6150213633), and [mounted-plugin prerequisite failure](https://github.com/icefoganalytics/travel-authorization/pull/406#discussion_r4239465373). These sources support the behavioral examples, not a claim that shared gem APIs or artifacts exist.

For the bounded, conditional evolution path from current shim/config/plugin seams to a separately released artifact, see the [composable dev-helper gem adoption plan](../plans/composable-dev-helper-gem-adoption-plan.md).

## Default

Keep binaries project-local unless the same command contract is useful across multiple repositories or can be expressed as a `dev` config override.

## Good Shared-Tool Candidates

- Dependency-light scripts that use standard CLIs or package dependencies already declared by this repo.
- Commands with stable inputs and outputs across projects.
- Helpers that do not know project service names, ports, cloud targets, database names, or issue tracker project keys.
- Read-only inspection helpers, formatters, or text transformations with low operational risk.

## Keep Project-Local

- Project-local `bin/dev` shims and `dev.config.rb` files that choose Docker Compose files, service names, profiles, ports, databases, or local environment variables.
- Deploy, restart, release, or cloud-operation helpers tied to a specific infrastructure account or role.
- Jira/GitHub helpers that embed project keys, labels, boards, milestones, or team conventions.
- Editor bridges or API waiters that assume a particular app server, route shape, or authentication setup.
- Scripts whose failure could mutate production or non-test data.

## Import Checklist

Before moving a binary into this package:

1. Identify at least two repositories that can call it with the same documented contract.
2. Remove project names, service names, secret names, cloud targets, ports, and issue tracker IDs.
3. Define safety boundaries: read-only vs write, local vs remote, production blocked by default.
4. Add focused verification for the command's contract.
5. Document when a project should keep its own wrapper instead.

## Better First Step

When a helper is not portable yet, import the reusable workflow or reference pattern instead of the executable. For development wrappers, prefer adding a `dev` config option before adding another project-specific command.
