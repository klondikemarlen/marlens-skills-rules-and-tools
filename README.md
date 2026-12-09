# Marlen's Skills, Rules, and Tools

Reusable coding conventions, task workflows, and practical tools for AI-assisted development. The goal is code and communication that reflect how Marlen works, with the knowledge kept in Git so it can be reviewed, shared, and recovered on another machine.

Install the package for **OMP** or **Claude Code**, or use its Markdown guidance with another agent. MSSRT is pronounced “em-ess-ess-are-tee”.

## Try It First

See the command before it runs. **Command Preview** opens a native GNOME window explaining what will happen and why before running an explicitly authorized command. It handles ordinary commands and administrator operations; GPG signing and administrator checks are examples, not restrictions.

After installing for OMP, type this **inside OMP**:

```text
/command-preview demo
```

The demo never inspects your machine, authenticates, or executes the displayed command. `/privilege-preview demo` remains available as a compatibility alias. [Preview usage and safety boundaries](docs/references/command-preview-reference.md).

## Install

### OMP Plugin

```bash
omp plugin install github:klondikemarlen/marlens-skills-rules-and-tools
```

Restart OMP after installation or an update. This direct install follows the repository's default branch; see the [install reference](docs/references/omp-plugin-install-reference.md) for exact artifact identity and cache troubleshooting. Browser automation, project test dependencies, and companion runtime plugins are separate.

### Claude Code Plugin

```bash
claude plugin marketplace add klondikemarlen/marlens-skills-rules-and-tools
claude plugin install marlens-skills-rules-and-tools@marlens-skills-rules-and-tools
```

Claude skills use the plugin namespace, for example `/marlens-skills-rules-and-tools:feature`. OMP-specific slash commands are not Claude commands.

### Manual Install

For agents without a plugin system, clone this repository and point the agent at [`AGENTS.md`](AGENTS.md). Preserve existing local guidance; [guidance precedence](docs/references/guidance-precedence-reference.md) explains which instruction wins.

## What You Get

| If you want to… | Start here |
| --- | --- |
| Move a project forward | [`advance`](skills/advance/SKILL.md), or ask “Move this project forward.” |
| Reassess evidence and deliver one justified improvement | [`improve`](skills/improve/SKILL.md) |
| Make a real code hotspot easier to understand | [`simplify`](skills/simplify/SKILL.md) |
| Close delivery loops and remove owned temporary work | [`wrap-up`](skills/wrap-up/SKILL.md) |
| Assess a ticket or bounded backlog without implementing it | [`triage`](skills/triage/SKILL.md) |
| Run a complete selected improvement cycle | [`evolve`](skills/evolve/SKILL.md) |
| Choose among merge and review procedures | [Workflow entry points](docs/index.md#workflow-entry-points) |

In OMP, type `/skill:` to browse the full catalog. Specialist skills prefixed with `agent-` are implementation procedures normally selected by an agent within a larger task; they remain directly invocable. Workflows respect project-local instructions and the task's authorization. Neither `evolve` nor `wrap-up` exits OMP unless explicitly requested.

## Rules and Verification

Every reusable rule under [`rules/`](rules/) is active by default after plugin discovery. Define a project or user rule with the **same name** to override one, add a differently named rule under `.omp/rules/` or `~/.omp/agent/rules/` to extend the defaults, or use OMP's `ttsr.disabledRules` setting to disable one deliberately.

Project-local guidance wins over this package's fallback guidance. The detailed ownership rules live in [guidance precedence](docs/references/guidance-precedence-reference.md).

MSSRT also supplies checks and semantic review contracts; the optional [Verifier](https://github.com/klondikemarlen/omp-verifier) runtime discovers and runs them. Installing this package alone does not enable automatic advisor correction. After setting up Verifier, restart OMP and run `/advisor status`. A `verifier [no model]` result means the advisor cannot perform correction. A UI notification alone is not correction evidence. See [Rules and Verifications](docs/references/rules-and-verifications-reference.md) and [Quality Ownership](docs/references/quality-ownership-reference.md).

## Choose Well

Use [Choose Well](docs/choose-well.md) as a short lens for names, boundaries, compatibility, ownership, recovery, and verification. It distills the detailed guidance; it does not replace project-local contracts or the full references.

## Documentation Map

The [full documentation map](docs/index.md) is the starting point for procedures, templates, and references. Common routes:

| Task | Read |
| --- | --- |
| Deliver an issue or feature | [Feature workflow](docs/workflows/feature-workflow.md) |
| Create or update a pull request | [PR management](docs/workflows/pull-request-management-workflow.md) |
| Commit changes or edit older commits | [Commit conventions](COMMITTING.md) and [rebase workflow](docs/workflows/git-rebase-workflow.md) |
| Start from an established code shape | [Templates](docs/templates/) and [before/after examples](examples/) |
| Maintain a project's own knowledge | [Project knowledge base](docs/workflows/project-knowledge-base-workflow.md) |
| Understand the docs as a Task-Oriented Documentation Map | [Documentation map](docs/index.md), including [pull-request-management-workflow.md](docs/workflows/pull-request-management-workflow.md) and [git-rebase-workflow.md](docs/workflows/git-rebase-workflow.md) |
| Understand this repository's checks and release | [Maintainer deployment checks](docs/deployment/maintainer-checks.md) and [maintainer release workflow](docs/maintainer/release-workflow.md) |

## Release Versioning

For maintainers: use semantic versioning with cumulative release judgment. There is no numeric patch threshold. Promote to a minor release before a long run of compatible changes becomes misleading; use the size and public significance of the accumulated work rather than a mechanical counter. Do not rewrite historical versions. The detailed process lives in the [maintainer release workflow](docs/maintainer/release-workflow.md).

## Companion Runtime Plugins

These are separate, optional installations with independent releases. Follow each project's setup guide; install only the capabilities you need.

| Companion | Use it for |
| --- | --- |
| [Verifier](https://github.com/klondikemarlen/omp-verifier) | Running declared checks and delivering advisor correction. |
| [Learner](https://github.com/klondikemarlen/omp-learner) | Turning corrections and workflow gaps into reviewable proposals. |
| [Soft Boundary Guard](https://github.com/klondikemarlen/omp-soft-boundary-guard) | Approval for recognized external GitHub writes; not a sandbox. |
| [Send Context](https://github.com/klondikemarlen/omp-send-context) | Sending selected editor or Firefox content into an OMP prompt. |
| [Instance Control](https://github.com/klondikemarlen/omp-instance-control) | Linux managed-terminal discovery, peer messaging, and restart/resume. |
| [Project Time](https://github.com/klondikemarlen/omp-project-time) | Recording local human-active and agent-turn intervals. |
| [Worklog](https://github.com/klondikemarlen/omp-worklog) | Preparing work-log drafts and filing approved Harvest batches. |
| [Auto Retitle](https://github.com/klondikemarlen/omp-auto-retitle) | Cleaning up session titles automatically. |
| [Exit Command](https://github.com/klondikemarlen/omp-exit-command) | Ending OMP sessions intentionally. |

See [CHANGELOG.md](CHANGELOG.md) for the curated release history.
