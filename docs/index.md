# Agent Workflows and References

This directory contains reusable, agent-readable workflows, templates, references, and plans. Top-level [`examples/`](../examples/) contains concise before/after outcome cases.

## Important

Start design decisions with the short [Choose Well](choose-well.md) lens; the references below carry the detailed rationale.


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
- Memorable outcome skills: [Advance](workflows/advance-workflow.md), [Simplify](workflows/simplify-workflow.md), [Improve](workflows/improve-workflow.md), and [Wrap-Up](workflows/wrap-up-workflow.md); see [invocation examples](../README.md#four-verbs-to-remember).
- [Autonomous Merge](workflows/autonomous-merge-workflow.md): complete an already-authorized Feature or Evolve merge, including a corrected head after fresh verification. Required approvals, protection, and merge authority still apply. See [decision examples](../examples/outcome-skills.md#autonomous-merge).
- [Review and Merge](workflows/review-and-merge-workflow.md): explicit operator review and merge. If corrections are needed, fix, verify, push, and hand back the PR for manual re-review. Append `with override` to explicitly authorize a needed administrative override, not to waive checks or the post-fix hold. See [decision examples](../examples/outcome-skills.md#review-and-merge).
- Shape a rough idea into a feature spec through guided conversation: [Shape](workflows/shape-workflow.md); use it before implementation planning when the desired behavior or scope is still unclear.
- Build and hand off an app-aligned design preview: [UI Prototyping](workflows/ui-prototyping-workflow.md), separate from application implementation.
- Readability during the current task: [Readable Code](workflows/readable-code-workflow.md) and the [Human Readability](references/code-organization-reference.md#human-readability) standard.
- Extract insights from a selected OMP chat, completed task, or separately selected project/global memory banks: [Data Mine](../skills/data-mine/SKILL.md), backed by the [session insight mining workflow](workflows/session-insight-mining-workflow.md) also used by wrap-up.
- Worktree creation: [`workflows/worktree-creation-workflow.md`](workflows/worktree-creation-workflow.md)
- Project knowledge base: [`workflows/project-knowledge-base-workflow.md`](workflows/project-knowledge-base-workflow.md), [`references/project-knowledge-base-reference.md`](references/project-knowledge-base-reference.md), and [`templates/project-knowledge-base-template.md`](templates/project-knowledge-base-template.md)
- Evidence-backed ticket and portfolio triage: [`workflows/ticket-triage-workflow.md`](workflows/ticket-triage-workflow.md) and the [read-only CLI contract](references/ticket-triage-reference.md).

## Agent-Specific Documents

- Codex command approval guidance: [`codex-rules-guide.md`](./codex-rules-guide.md)

## Maintainer Tools

- Downstream agent guidance audit: [`references/downstream-agent-guidance-audit-reference.md`](./references/downstream-agent-guidance-audit-reference.md)
- Cross-project quality ownership, integration contracts, and evidence limits: [`references/quality-ownership-reference.md`](references/quality-ownership-reference.md)
