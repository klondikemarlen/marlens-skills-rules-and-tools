# Marlen's Skills, Rules, and Tools

Reusable coding conventions, task workflows, and practical tools for AI-assisted development. The goal is code and communication that reflect how Marlen works, with the knowledge kept in Git so it can be reviewed, shared, and recovered on another machine.

Install the package for **OMP** or **Claude Code**, or use its Markdown guidance with another agent. MSSRT is pronounced “em-ess-ess-are-tee”.

## Try It First

<a name="privilege-preview"></a>

**Command Preview** shows what a command will do and why before you approve it. It works for ordinary commands as well as administrator operations; the preview does not grant authorization or act as a sandbox.

On a Linux desktop with [the required GNOME libraries](docs/references/command-preview-reference.md#prerequisites), type this **inside OMP** after [installing the plugin](#omp-plugin):

```text
/command-preview demo
```

The demo never inspects your machine, authenticates, or runs the displayed command. Choose **Close Demo** when you're done. `/privilege-preview demo` is still supported. The [Command Preview reference](docs/references/command-preview-reference.md) explains how to run the demo from a terminal or submit a real request.

## Install

### OMP Plugin

```bash
omp plugin install github:klondikemarlen/marlens-skills-rules-and-tools
```

Restart OMP to load the commands, skills, and rules. The install follows the repository's default branch; see the [OMP install reference](docs/references/omp-plugin-install-reference.md) for updates, artifact identity, and cache troubleshooting. Browser automation, project test dependencies, and [companion plugins](docs/index.md#companion-runtime-plugins) are separate.

### Claude Code Plugin

```bash
claude plugin marketplace add klondikemarlen/marlens-skills-rules-and-tools
claude plugin install marlens-skills-rules-and-tools@marlens-skills-rules-and-tools
```

Claude skills use the plugin namespace, for example `/marlens-skills-rules-and-tools:feature`. OMP-specific slash commands are not Claude commands.

### Manual Install

For an agent without a plugin system, clone this repository and point the agent at [`AGENTS.md`](AGENTS.md). Copy or link the [skills](skills/), [workflows](docs/workflows/), or [rules](rules/) you need into locations the agent reads, preserving existing local guidance. Restart the agent after changing startup-loaded instructions. See [guidance precedence](docs/references/guidance-precedence-reference.md) for placement and overrides.

## Choose a Workflow

| If you want to…                                                                   | Start here                                                                                                                                                                          |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Move a project forward                                                            | [`advance`](skills/advance/SKILL.md), or ask “Move this project forward.”                                                                                                           |
| Reassess evidence and deliver one justified improvement                           | [`improve`](skills/improve/SKILL.md)                                                                                                                                                |
| Make a real code hotspot easier to understand                                     | [`simplify`](skills/simplify/SKILL.md)                                                                                                                                              |
| Review what a product does today and decide what to keep, change, delete, or move | Invoke [`/skill:feature-inventory`](skills/feature-inventory/SKILL.md) in OMP.                                                                                                      |
| Close delivery loops and remove owned temporary work                              | [`wrap-up`](skills/wrap-up/SKILL.md)                                                                                                                                                |
| Assess tickets without starting implementation                                    | [`triage`](skills/triage/SKILL.md); say “assessment only” for no writes.                                                                                                            |
| Run a complete selected improvement cycle                                         | [`evolve`](skills/evolve/SKILL.md)                                                                                                                                                  |
| Sketch or compare a UI before implementation                                      | Invoke [`/skill:wireframe`](skills/wireframe/SKILL.md) in OMP. It uses the same workflow as [`/skill:prototype`](skills/prototype/SKILL.md).                                        |
| Diagnose and fix a suspected global standards violation in already editable code  | Send the selection with `gsv`, or invoke [`/skill:global-standards-violation`](skills/global-standards-violation/SKILL.md) in OMP. Ask for investigation only to keep it read-only. |

In OMP, type `/skill:` to browse the [skill catalog](skills/). `gsv` is a prompt shortcut, not a slash alias; `/violation` is not registered. Skills prefixed with `agent-` are usually selected as part of a larger task, but you can invoke them directly. Workflows respect project-local instructions and the authorization you give them. Neither `evolve` nor `wrap-up` exits OMP unless you ask.

## Rules and Verification

Every reusable rule under [`rules/`](rules/) is active by default after plugin discovery. Define a project or user rule with the **same name** to override one, add a differently named rule under `.omp/rules/` or `~/.omp/agent/rules/` to extend the defaults, or use OMP's `ttsr.disabledRules` setting to disable one deliberately.

Project-local guidance wins over this package's fallback guidance. The detailed ownership rules live in [guidance precedence](docs/references/guidance-precedence-reference.md).

MSSRT supplies checks and semantic review contracts; the optional [Verifier](https://github.com/klondikemarlen/omp-verifier) runtime runs them. Installing MSSRT alone does not enable automatic advisor correction. After setting up Verifier, restart OMP and run `/advisor status`. A `verifier [no model]` result means the advisor cannot perform correction. A UI notification alone is not correction evidence. See [Rules and Verifications](docs/references/rules-and-verifications-reference.md) for configuration and [correction coverage](docs/references/quality-ownership-reference.md#correction-coverage-and-verification-evidence) for what counts as proof.

## Find What You Need

- [Documentation map](docs/index.md): workflows, tools, templates, and references by task.
- [Package commands](bin/README.md): find a helper and how to invoke it. OMP adds these commands to its own process `PATH`, not your external terminal's.
- [Choose Well](docs/choose-well.md): a short decision guide for names, boundaries, compatibility, recovery, and verification.
- [Maintainer checks](docs/deployment/maintainer-checks.md), [release workflow](docs/maintainer/release-workflow.md), and [release history](CHANGELOG.md): contribute, verify, and see what changed.
