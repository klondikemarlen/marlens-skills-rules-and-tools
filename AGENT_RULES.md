# Agent Rules

Shared guidance for AI agents working in this repository.

This file is intentionally agent-agnostic. Keep repo-wide decision rules here, and move
tool-specific guidance into agent-specific documents when needed.

## Scope

Use this file for:

- repo-wide workflow expectations
- cross-agent decision rules
- general guidance about how to work in this codebase

Do not overload this file with tool-specific mechanics. If guidance depends on a specific agent,
CLI, sandbox model, or approval system, keep that in an agent-specific document and link to it
from here.

If this file grows too large, keep it focused on shared rules and add links out to more specific
documents.

## Shared Rules

### Command Approval Rules

When working with command approval systems that support reusable command prefix allowlists, prefer
durable prefix patterns over one-off command strings.

- Prefer reusable prefixes such as `["git", "commit", "-m"]` over a single hard-coded commit
  message.
- When using command wrappers such as `rtk`, remember that wrapped commands are separate command
  trees from the underlying command.
- Do not approve overly broad wrapper prefixes by themselves when a narrower prefix is possible.

### Workflow Guidance

- Inspect [intended user behavior](rules/solve-real-user-needs.md#design-inspection) before choosing or assessing a material design, and prioritize [real user needs over speculative edge cases](rules/solve-real-user-needs.md).
- Choose rearchitecture, normal, or quick-tweak effort for the current request under [Work Levels](docs/workflows/hands-off-agentic-coding-workflow.md#work-levels); a small PR follow-up does not inherit the original task's ceremony.
- For new implementation work, default to an appropriate separate worktree; reuse the registered checkout for continuation and honor explicit checkout/boundary instructions. Follow [Checkout Selection](docs/workflows/worktree-creation-workflow.md#checkout-selection) instead of duplicating its setup mechanics.
- Prefer small, logically isolated commits.
- Keep pull requests scoped to one story slice or one coherent integration step.
- When a branch contains multiple meaningful slices, explain the current slice clearly in the PR
  context instead of treating the whole branch as one undifferentiated change.

### Evidence-First Verification

Start from the success condition before judging implementation quality: name the behavior, invariant, or regression risk that the work must prove.

Report verification outcomes with this vocabulary:

- `PASS`: observed evidence proves the claimed behavior or invariant.
- `FAIL`: observed evidence disproves the claim or shows a concrete regression or bug.
- `BLOCKED`: required evidence is missing, unreachable, or cannot be run.

For mechanical quick tweaks, follow [Work Levels](docs/workflows/hands-off-agentic-coding-workflow.md#work-levels): read needed context, edit, and stop without agent-initiated post-edit verification. Do not claim unrun checks passed. Independent required delivery gates still apply when delivery is requested.

### Plain Language

Use plain terms in user-facing summaries, PR bodies, and final reports. Define domain terms once when they are useful; otherwise choose clearer phrases so maintainers and reviewers do not need glossary context.

Apply the same standard to [end-user validation and conflict messages](docs/references/operations-and-control-flow-reference.md#internal-errors-public-messages-and-logs), even when the text is defined in backend code.

Keep user responses and GitHub comments brief, natural, and human. Lead with the useful outcome, question, or blocker; preserve necessary links, limitations, and explicitly requested detail. Workflow output fields are execution requirements, not automatic public headings or permission to post. Use [Workflow Outputs and Publication](docs/references/guidance-precedence-reference.md#workflow-outputs-and-publication) to select the reader and destination; publish nothing when there is no new reader-needed information.

Before a potentially long wait, tell the user what is still running, what will end the wait if known, and whether their request depends on it. For example: “The documentation change is complete. A separate release check is waiting for approval from the signing team; it doesn't hold up the docs.” Skip narration for short routine calls, and don't repeat the update unless something changes.

Operational handoffs must use the recipient's available tools and artifacts, or explain how to obtain them. Follow [Actionable Operational Handoffs](docs/references/guidance-precedence-reference.md#actionable-operational-handoffs); developer-local files are not recipient prerequisites by assumption.

### Guarded Computations

Prefer explicit logical forks over ternary arguments that hide branch choices; repeat the branch-local call when clearer while sharing dependencies and common setup outside the fork. For a predicate gating related computations, use a named helper with an early return only when it improves readability. Keep concise scalar ternaries when genuinely clearest; see [Guarded Computations](docs/references/operations-and-control-flow-reference.md#guarded-computations) for scope and examples.

### End-User Preferences

Expose end-user preferences as a boolean, number, or string. Do not make users author JSON objects or arrays; model structured settings as separate scalar preferences instead.

### API Surface Ordering

When editing barrel files, index files, or grouped API namespace surfaces, preserve the existing
grouping shape and alphabetize entries within each group:

- namespace imports, such as `import * as Foo from "./foo"`
- named exports, such as `export { Foo } from "./foo"`
- default export object keys, such as `export default { Foo, Bar }`

Do not collapse intentional grouping comments unless the project asks for that cleanup. Apply this
only to API surface files, not ordinary import blocks in every source file.

### Documentation Placement

Use [docs/references/guidance-precedence-reference.md](docs/references/guidance-precedence-reference.md) for the detailed placement and precedence policy. This file keeps only shared, agent-agnostic rules that apply while working in this repository.

## Agent-Specific Documents

- Codex-specific command approval guidance: [docs/codex-rules-guide.md](docs/codex-rules-guide.md)
