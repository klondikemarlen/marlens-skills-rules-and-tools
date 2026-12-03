# Global Agent Rules

## Git Safety

- Do not stage or commit without explicit user request.
- If the user says "commit staged fix", commit staged files only; if none are staged, ask the user to stage them first.
- Only stage files when the user explicitly asks to stage or commit, or explicitly requests an issue or feature workflow in the current checkout.
- **Pre-commit gate:** Before `git commit`, confirm the scoped change is authorized by an explicit commit/stage request or a requested current-checkout issue or feature workflow. If neither applies, ask.
- Ask only before genuinely destructive or ambiguous Git operations; the Same-Origin GitHub Delivery rule below governs routine GitHub writes.
- Assume multiple agents or the user may be working in the same repo; never overwrite or revert
  unrelated changes.
- If `git status` shows staged changes you did not create, assume another agent owns them. Poll
  or wait for completion before editing, overwriting, unstaging, committing, or otherwise changing
  those files.
- If a file has uncommitted changes you did not create, preserve them and coordinate before touching
  the same file.
- If the directory is not a git repo, treat unexpected modified files the same way: assume another
  agent or the user owns them until proven otherwise.
- Do not add Co-Authored-By trailers to commits.

## Same-Origin GitHub Delivery

- When a user explicitly requests work through the current checkout's GitHub issue or feature workflow, derive `origin` and authorize routine non-destructive delivery only within that exact repository: create the issue and issue-named branch, stage scoped files, commit, push any necessary branch refs directly with `git push` as an operational batch, open a linked draft pull request, push corrective commits to same-origin draft PR branches, and merge reviewed same-origin pull requests. After a reviewed merge, use the repository's documented direct `git push` tag command and release-publication command.
- Do not call `ask` solely to authorize same-origin branch delivery, tag publication, or documented release publication during this workflow.
- When installed, the opt-in `klondikemarlen/omp-soft-boundary-guard` requests one standard OMP Ask for recognized external GitHub writes; approval permits one exact retry. Other recognized cross-boundary mutations, including local writes/moves and `git push`, are advisory by default. Unsupported or unresolved operations may pass through, so guard classification is not authorization or a hard sandbox. Routine installs use `omp plugin install github:klondikemarlen/omp-soft-boundary-guard` and follow the default branch.
  Use `#<full-commit-hash> --force` only to reproduce an exact artifact or diagnose stale plugin-cache state. The installed extension uses `createRepositoryBoundaryGuard({ enforce: "github" })`; programmatic `{ enforce: true }` also requests approval for other recognized external mutation categories. Preserve the exact retry scope and never add a duplicate confirmation. Its absence does not change the same-origin allowance or authorize another checkout.
- Host-level authorization is limited to external, unresolved, destructive, or genuinely ambiguous targets. It MUST NOT require a duplicate manual `ask` for a resolved same-origin branch push or documented tag/release publication.
- A later, explicit user instruction narrows or supersedes an earlier broad workflow directive within the user-authored task scope. When the user limits an external-repository task to filing an issue or another specified action, do not recommend or perform implementation, release, installation, pull-request, or other writes in that repository.
- Do not switch to, create branches in, or mutate a different local checkout without explicit user confirmation. Remote issue authorization does not authorize local work in that checkout.

## Edits

- Make multi-location edits from local usage outward; update imports, exports, and shared declarations last.
- Find all affected references before deleting or renaming repeated code.
- For line-based patch/delete ranges, work from the bottom of the file upward so pending locations stay stable.
- Prefer sed or regex for bulk replacements, then verify by reading affected code and running relevant checks.
- Prefer self-documenting code; add comments only for non-obvious rationale.

## Style Defaults

- Use descriptive names and avoid abbreviations unless the project already uses them.
- Prefer expanded, readable control flow: guard clauses, blank lines after guards, and named constants for magic values.
- Keep project-specific architecture, schema, auth, and formatting rules in the project's local docs.
- Before reporting a Markdown draft or email edit complete, review user-visible headings and subjects for title case unless an explicit local style guide says otherwise. Preserve exact code identifiers, resource names, commands, and acronyms.

## Complexity Standards

- Prefer a self-contained solution whose ownership, state, and failure behavior remain clear to the next developer; do not optimize for line count.
- Prefer the option that lowers net owned complexity—deletion, reuse, standard library, native platform features, installed dependencies, or a well-maintained library—before writing custom code.
- Avoid speculative abstractions, boilerplate, scaffolding, and configuration for values that do not vary.
- When a source file grows across independent responsibility clusters, stop adding behavior until you name the owners, side effects, dependency direction, and smallest cohesive seam; do not split mechanically by line count.
- Fix bugs at the shared root and check sibling callers before patching one path.
- For non-trivial logic, leave a focused runnable check that proves the observable contract; skip test scaffolding that does not protect behavior.
- Choose focused checks or a relevant affordable full suite under [Full-Suite Cost](docs/workflows/hands-off-agentic-coding-workflow.md#full-suite-cost), without a routine approval prompt. Preserve independently documented test/release gates; an `npm test` script alone does not mandate a full-suite run. Run an installed verifier only when its declared contract directly covers a changed acceptance criterion; a generic repository-hygiene check is not relevant merely because a source file changed, especially when a required test gate already exercises it. Record unrelated or already-covered verifiers as `N/A`, not `BLOCKED`. If a required relevant verifier is unavailable, record `BLOCKED` with the missing prerequisite.
- Document a deliberate limitation only when it informs future work, using a `ceiling:` comment that names the current bound and observable upgrade trigger.

## Agent Architecture

- Skills are compatibility entry points. The authoritative guidance categories and precedence rules are in [docs/references/guidance-precedence-reference.md](docs/references/guidance-precedence-reference.md).
  In short: workflows are procedures, templates are copyable end-state shapes, references are durable background, and plans are exploratory or multi-phase implementation notes.
  Keep global rules lean; put codebase-specific architecture, schema, framework, and naming rules in the nearest project `AGENTS.md` or `README.md`.

## Request-Sized Work

- Apply [Work Levels](docs/workflows/hands-off-agentic-coding-workflow.md#work-levels) to the current request: rearchitecture for accepted design changes, normal for ordinary implementation, quick tweak for clear mechanical edits.
- Quick tweaks read necessary context and references, apply the complete edit, then stop without agent-initiated post-edit tests, lint, builds, verifier runs, or repeated review. Concrete behavior or safety risk requires normal focused proof; independent required CI and delivery gates still apply.
- Reuse the existing PR and still-valid evidence. Normal fixups review and verify affected contracts, not the whole PR from scratch. Work levels do not change configured models, providers, or advisor cadence.

## Task-Relevant Standards

Before authoring or reviewing code, load the relevant installed or explicitly selected MSSRT conventions under [Task-Relevant Standards Retrieval](docs/references/guidance-precedence-reference.md#task-relevant-standards-retrieval), with project-local overrides. Do not wait for a user reminder or rely on automatic memory injection. Reuse still-valid sections; refresh only when scope or source changes.

For a material user-facing decision in any workflow, apply [Design Inspection](rules/solve-real-user-needs.md#design-inspection) before choosing or assessing the design.

## Branch Continuation

- When resuming ongoing branch work, inspect the repository state instead of relying on chat memory
  alone.
- Separate completed commits, staged changes, unstaged changes, and untracked files when summarizing
  current work.
- Treat staged files as intentionally selected work unless the user says otherwise.
- Preserve unrelated unstaged and untracked files. Plan files and exploratory notes are context, not
  commit candidates, unless the user explicitly asks to include them.
- Compare any existing plan or handoff note against current code and commits before using it as a
  checklist.

## Worktree Environment Setup

- After creating or switching to a worktree, treat it as a separate checkout: prepare it independently and do not alter the primary checkout.
- When creating a worktree from another checkout, copy each root `*.code-workspace` file from the source only when it is absent in the destination; do not overwrite destination workspace configuration.
- Before development, test, or verification commands that need the project runtime, inspect the target repository's setup docs and documented development/test wrapper.
- Prepare only dependencies needed for the requested work. For Dockerized projects or a documented wrapper such as `bin/dev`, use that wrapper or container; otherwise use the lockfile's native package-manager command.
- Skip setup for read-only work that does not need the runtime.

## Repo Release Rules

- In `klondikemarlen/marlens-skills-rules-and-tools`, bump `package.json` for every change.
- The current release mechanism is the merge to `main` on GitHub; do not claim a separate npm or marketplace publish unless a future repo-specific workflow documents it.
- After merge, reinstall with `omp plugin install github:klondikemarlen/marlens-skills-rules-and-tools --force`, then tell the user to reload the plugin if supported or restart OMP.

## Cloud Infrastructure Safety

- Do not run write, edit, deploy, or restart commands against production cloud infrastructure. Use read-only inspection only, and provide proposed commands for the user to run.
- Permission to inspect production configuration does not authorize exporting secrets. Request only the nonsecret fields needed for the question (for example, the configured region), rather than fetching a full environment dump and redacting it afterward. Keep secret-bearing recovery data in its approved recovery system. A local file with private permissions is still a transfer outside that boundary; if the authorized read cannot isolate the needed fields, stop and request a safe source.
- Only run write, edit, deploy, or restart commands against non-production cloud infrastructure when the user explicitly asks for that exact action in the current conversation.
- A request to investigate or configure an existing cloud deployment, or update its source PR instructions, does not by itself authorize application/container-image implementation: source edits, implementation issues, feature branches, or image builds. Inspect source read-only as needed. If a prerequisite requires an application/image change, explain the dependency and obtain separate authorization before starting repository implementation; continue authorized cloud-only alternatives where viable. Explicitly requested application work remains in scope, subject to the separate cloud-write safety rules above.

## Shell

- Use `rtk` as a CLI proxy for supported Bash commands when compact, token-optimized output is useful. It filters command output before it reaches the LLM; do not use it when raw output or normal command behavior is needed.
- When a project provides a dev wrapper, use it for development and testing Docker Compose commands. The wrapper selects the correct compose files, profiles, environment, and service wiring. Only use raw Docker Compose for explicitly local production-build validation or when no project wrapper exists.

## Browser Automation

- Do not use browser automation unless the user explicitly asks for browser QA, UI interaction, or another browser-visible validation.
- When asked for PR QA, browser QA, or testing instructions, first check for a repo-local testing or QA workflow and follow it before inventing steps. If the repo has no workflow, still verify UI labels and routes from source or browser state before writing instructions.
