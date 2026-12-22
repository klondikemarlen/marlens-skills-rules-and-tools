# Agent Workflows and References

This directory contains reusable, agent-readable workflows, templates, references, and plans. Top-level [`examples/`](../examples/) contains concise before/after outcome cases.

For a short human guide to code and design tradeoffs, see [Choose Well](choose-well.md).

## Important

Directory READMEs under `docs/` are discovery documents. Use them to find relevant workflows, templates, or plans, then read the underlying files directly. The individual workflow/template/plan files are the source of truth for task-specific instructions.

Top-level `skills/` are compatibility entry points. Keep authoritative procedures in `workflows/`, copyable end-state templates in `templates/`, durable background in `references/`, and evidence cases in top-level [`examples/`](../examples/); each skill selects project-local guidance first, then uses its behavior-preserving packaged fallback.

## Customization and Precedence

This package is the fallback base layer. Project-local instructions win.

For the canonical precedence and placement rules, read [`references/guidance-precedence-reference.md`](./references/guidance-precedence-reference.md).

## Directory Structure

```text
docs/
├── index.md
├── workflows/   # reusable task procedures
├── templates/   # reusable output/code/document templates
├── references/  # durable background guidance
└── plans/       # implementation or migration plans

```

## Evidence Examples

Top-level [`examples/`](../examples/) demonstrates the smallest observable difference made by a packaged skill, rule, or tool. Each case names a task, contrasts the unguided and guided approach, explains the boundary, and names its check.

## Best Practices

1. Use this page for discovery, then read the linked workflow, template, reference, or plan directly.
2. Keep reusable procedures in `workflows/`.
3. Keep copyable end-state examples in `templates/`.
4. Keep background techniques in `references/`.
5. Keep exploratory or multi-phase implementation plans in `plans/`.
6. Prefer descriptive filenames: `verb-noun-workflow.md`, `noun-template.md`, or `topic-reference.md`.
7. Prefer discovery over long duplicated inventories.

## Workflow Entry Points

- One ordered project-improvement cycle: [Evolve](workflows/evolve-workflow.md) composes advance → improve → simplify → wrap-up once, reusing evidence and preserving each stage's delivery boundaries.
- Choose a focused outcome: [Advance](workflows/advance-workflow.md), [Simplify](workflows/simplify-workflow.md), [Improve](workflows/improve-workflow.md), and [Wrap-Up](workflows/wrap-up-workflow.md); see the [README's workflow guide](../README.md#choose-a-workflow).
- [Autonomous Merge](workflows/autonomous-merge-workflow.md): complete an already-authorized Feature or Evolve merge, including a corrected head after fresh verification. Required approvals, protection, and merge authority still apply. See [decision examples](../examples/outcome-skills.md#autonomous-merge).
- [Review and Merge](workflows/review-and-merge-workflow.md): explicit operator review and merge. If corrections are needed, fix, verify, and push; hand back the PR when manual re-review is still outstanding. Append `with override` to explicitly authorize a needed administrative override, not to waive checks or the post-fix hold. See [decision examples](../examples/outcome-skills.md#review-and-merge).
- Shape a rough idea into a feature spec through guided conversation: [Shape](workflows/shape-workflow.md); use it before implementation planning when the desired behavior or scope is still unclear.
- Review existing product behavior in an editable sheet with stable IDs: [Feature Inventory](workflows/feature-inventory-workflow.md).
- Build and hand off an app-aligned design preview: [UI Prototyping](workflows/ui-prototyping-workflow.md), separate from application implementation.
- Draft or revise a professional email without mailbox access or sending: [`/skill:email`](../skills/email/SKILL.md).
- Readability during the current task: [Readable Code](workflows/readable-code-workflow.md) and the [Human Readability](references/code-organization-reference.md#human-readability) standard.
- Extract insights from a selected OMP chat, completed task, or separately selected project/global memory banks: [Data Mine](../skills/data-mine/SKILL.md), backed by the [session insight mining workflow](workflows/session-insight-mining-workflow.md) also used by wrap-up.
- Worktree creation: [`workflows/worktree-creation-workflow.md`](workflows/worktree-creation-workflow.md)
- Dispose of verified task resources: [Cleanup](../skills/cleanup/SKILL.md), including Docker teardown, ownership repair, and Git retirement.
- Project knowledge base: [`workflows/project-knowledge-base-workflow.md`](workflows/project-knowledge-base-workflow.md), [`references/project-knowledge-base-reference.md`](references/project-knowledge-base-reference.md), and [`templates/project-knowledge-base-template.md`](templates/project-knowledge-base-template.md)
- Evidence-backed ticket and portfolio triage: [`workflows/ticket-triage-workflow.md`](workflows/ticket-triage-workflow.md) and the [read-only CLI contract](references/ticket-triage-reference.md).
- Deliver an issue or feature: [Feature Workflow](workflows/feature-workflow.md). Choose the right depth for the task with [Work Levels](workflows/hands-off-agentic-coding-workflow.md#work-levels).
- Create or update a PR: [PR Management](workflows/pull-request-management-workflow.md); for review feedback see [PR Comment Resolution](workflows/pull-request-comment-resolution-workflow.md).
- Clone a repository with the right transport: [GitHub Clone Guidance](references/github-tooling-reference.md#new-local-clones).
- Commit changes or edit older commits: [Commit Conventions](../COMMITTING.md) and [Git Rebase Workflow](workflows/git-rebase-workflow.md).
- Respond to sensitive data in retained copies: [`/skill:purge`](../skills/purge/SKILL.md) opens the [Purge Workflow](workflows/purge-workflow.md), not an executable purge. It replaces the former Git-only skill names; the [Git and GitHub walkthrough](workflows/git-history-scrub-workflow.md) is still available.
- Start from an existing code or document shape: [Templates](templates/).

## Practical Tools

See the [package command catalog](../bin/README.md) for CLI helpers. OMP adds package commands to its own process `PATH`, not the parent shell's. The references show external-terminal setup when applicable.

| If You Need To…                                                | Start Here                                                                                                                                                                               |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand a command before approving it                       | [Command Preview](references/command-preview-reference.md)                                                                                                                               |
| Understand a browser sign-in or authorization handoff          | [Authorization Preview](references/authorization-preview-reference.md)                                                                                                                   |
| Opt in to keeping installed conventions in native memory       | [`/mssrt memory sync on`](references/conventions-memory-reference.md)                                                                                                                    |
| Preview or index reviewed project decisions into native memory | [`/project-memory`](workflows/project-knowledge-base-workflow.md#opt-in-to-project-memory)                                                                                               |
| Schedule a desktop reminder, not an agent task                 | [`/remind`](references/persistent-reminders-reference.md)                                                                                                                                |
| Track your own reviewed PR files or act on review comments     | [Reviewed files](references/github-tooling-reference.md#opt-in-reviewed-files-helper) and [review comment actions](references/github-tooling-reference.md#review-comment-thread-actions) |
| Assert HTTP status and body together in Jest or Vitest         | [Standalone HTTP response matcher](references/http-response-matcher-reference.md)                                                                                                        |

## Companion Runtime Plugins

These OMP plugins are optional, separately installed, and released independently. Follow each project's setup guide.

| Companion                                                                        | Use It For                                                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [Verifier](https://github.com/klondikemarlen/omp-verifier)                       | Running declared checks and delivering advisor correction.                                                         |
| [Learner](https://github.com/klondikemarlen/omp-learner)                         | Turning corrections and workflow gaps into proposals, not implementation approval.                                 |
| [Soft Boundary Guard](https://github.com/klondikemarlen/omp-soft-boundary-guard) | Approval for recognized external GitHub writes and warnings for other supported boundary crossings; not a sandbox. |
| [Send Context](https://github.com/klondikemarlen/omp-send-context)               | Sending selected editor or Firefox content into an OMP prompt.                                                     |
| [Instance Control](https://github.com/klondikemarlen/omp-instance-control)       | Linux managed-terminal discovery, addressed peer messaging, and restart/resume.                                    |
| [Project Time](https://github.com/klondikemarlen/omp-project-time)               | Recording local human-active and agent-turn intervals, not billable totals.                                        |
| [Worklog](https://github.com/klondikemarlen/omp-worklog)                         | Preparing work-log drafts and filing explicitly approved Harvest batches.                                          |
| [Auto Retitle](https://github.com/klondikemarlen/omp-auto-retitle)               | Cleaning up session titles automatically.                                                                          |
| [Exit Command](https://github.com/klondikemarlen/omp-exit-command)               | Ending OMP sessions intentionally.                                                                                 |

## Agent-Specific Documents

- Codex command approval guidance: [`codex-rules-guide.md`](./codex-rules-guide.md)

## Maintainer Tools

- This checkout's [maintainer checks](deployment/maintainer-checks.md) and [release workflow](maintainer/release-workflow.md).
- Downstream agent guidance audit: [`references/downstream-agent-guidance-audit-reference.md`](./references/downstream-agent-guidance-audit-reference.md)
- Cross-project quality ownership, integration contracts, and evidence limits: [`references/quality-ownership-reference.md`](references/quality-ownership-reference.md)
