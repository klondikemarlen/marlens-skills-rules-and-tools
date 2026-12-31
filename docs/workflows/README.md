# Workflows

Reusable AI-agent procedures live here.

## Intent

**WHY this directory exists:** Workflows turn repeated agent tasks into explicit procedures so agents
do not infer important decision rules from examples or prior chat.

**WHAT this directory produces:** Reusable workflow files with clear inputs, steps, decision rules,
and output contracts.

**Decision Rules:**

- **Workflow shape:** Start each workflow with an `Intent` section that states why it exists, what it
  produces, and the key decision rules.
- **Specificity:** Keep project-specific details out of generic workflows. If a workflow is
  project-specific, put it under a project-named subtree or name that scope explicitly.
- **Skill shims:** Select the project's `docs/workflows/` procedure, then its legacy `agents/workflows/` equivalent. Otherwise read the packaged owner relative to the installed skill. A `workflow.md` index can route to that owner without copying it. If a required source can't be read, report it and stop the affected work. When routing changes, check the links and verify retrieval in a fresh installation.
- **Local precedence:** Project-local rules, docs, workflows, templates, and skills override this
  package. Use this package only as the base layer when the target project does not say otherwise.
- **Command discovery:** Read project-local setup docs and wrappers before choosing commands. For
  example, prefer a repo's `bin/dev` or documented Docker wrapper over raw commands.

## Naming

Use `verb-noun-workflow.md` or `task-domain-workflow.md`.

Examples:

- `code-review-workflow.md`
- `commit-workflow.md`
- `express-light-rail-backend-workflow.md`
- `full-stack-admin-crud-workflow.md`
- `feature-workflow.md`
- `git-rebase-workflow.md`
- `hands-off-agentic-coding-workflow.md`
- `learn-workflow.md`
- `jira-reporting-workflow.md`
- `github-bug-reporting-workflow.md`
- `ubuntu-bug-reporting-workflow.md`
- `domain-modeling-workflow.md`
- `shape-workflow.md`
- `ui-prototyping-workflow.md`
- `outcome-first-planning-workflow.md`
- `project-knowledge-base-workflow.md`
- `pull-request-management-workflow.md`
- `testing-instructions-workflow.md`
- `pull-request-comment-resolution-workflow.md`
- `release-notes-workflow.md`
- `self-improvement-workflow.md`
- `session-insight-mining-workflow.md`
- `temporary-mcp-task-workflow.md`
- `typescript-migration-slice-workflow.md`
- `upload-pr-screenshots-workflow.md`
- `ticket-triage-workflow.md`

## Authoring Rules

- State when to use the workflow.
- List required source material to inspect before acting.
- Include ordered steps for the expected path.
- Include decision rules for common forks.
- Include an output contract.
