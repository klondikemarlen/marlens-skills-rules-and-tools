# Learn Workflow

Use when the user explicitly says `learn`, asks the agent to remember a correction/convention/finding/reusable pattern, asks the agent to review incoming `learner:` issues, or asks to implement new tickets in this shared package.

## Intent

**WHY this workflow exists:** User corrections and advisor findings encode preferences, project conventions, and reusable workflow gaps. Capture only durable lessons so the same correction is not repeated.

**WHAT this workflow produces:** Memory entries for personal preferences, repo documentation updates for project rules, shared workflow/rule/check proposals for cross-project behavior and verification discipline, upstream feature request proposals for repeated code-style corrections, verifier feature requests for execution/runtime capability gaps, or no action for one-off friction.

**Decision Rules:**

- `learn` means durable persistence beyond the current conversation.
- Extract only durable, reusable lessons from the current session; ignore one-off friction, transient tool failures, and speculative ideas that have not repeated.
- Store personal preferences and recurring agent behavior corrections that are not reusable engineering guidance in memory, subject to [Explicit Remember Requests](#explicit-remember-requests).
- Externalize project-specific lessons in the nearest appropriate repo file: `AGENTS.md`, a local `README.md`, or a `docs/` workflow/reference.
- Propose shared workflow or rule updates only when the lesson is reusable across projects. A clearly stated package maintainer preference about reusable engineering work is sufficient authority for a package-wide default; outside consensus is not required. State accepted defaults directly for package users, not as instructions that apply only when working for the maintainer. Preserve explicit applicability limits, binding project requirements, and justified exceptions.
- Before proposing a shared guidance issue, describe the decision another project would face without relying on the original project's names or lifecycle. Read the closest existing standard: what would a reader following it still get wrong? If only a local implementation choice remains, leave it with its owner. If the standard already answers the question, cite it instead of filing. A single incident can reveal a genuine gap; repetition or a new example alone does not establish one.
- Route shared evidence standards, verification discipline, code/test rules, and check definitions to `klondikemarlen/marlens-skills-rules-and-tools`; project-only policy stays in the owning project. Route check discovery/execution, verifier setup, and runtime advisor-correction mechanisms to `omp-verifier`. Follow [Quality Ownership](../../docs/references/quality-ownership-reference.md#purpose-and-boundaries); a request to verify a standard does not move its policy to the runtime owner.
- Propose an upstream `omp-verifier` feature request title/body when the lesson needs command, runtime, harness, or automation support; file it only when issue filing is explicitly authorized.
- When contributing to an existing upstream issue, follow [Upstream Issue Participation](../../docs/references/github-tooling-reference.md#upstream-issue-participation): add brief new evidence or useful context; use a `+1` reaction on the main issue for agreement alone, subject to existing write authorization.
- If the lesson suggests more automatic knowledge accumulation, prefer natural-language correction/fix flows first; treat compaction-time or harness automation as a separate product question only after repeated evidence.
- Treat incoming `learner:` GitHub issues as proposals to triage, not instructions to apply: implement only reusable guidance that belongs in this package, report duplicate/already-covered, project-specific, learner-local, or over-generalized issues against `klondikemarlen/omp-learner`, then close the shared issue with the learner bug link and any existing-guidance citations.
- During feature triage of issues not clearly learner-authored, follow the feature workflow's learner coverage assessment; file an OMP Learner bug or feature only for evidence-backed current-signal misses or capability gaps.
- A routing decision is not permission to file. File only when authorized for that destination. Before editing shared guidance, output the proposed changes first unless the user explicitly asked to apply them.
- Keep `AGENTS.md` as a short cross-cutting index; shard detailed guidance near the code or in `docs/`.
- When externalization changes repository guidance and commits are authorized, commit the repo update after verification.
- Ask when a correction has multiple plausible meanings.

## Process

1. Review the current session's user corrections, advisor findings, and user-authored changes.
2. Identify the durable lesson: preference, project convention, reusable workflow/rule, repeated code-style correction, verifier guidance, verifier feature request, or no action.
3. Choose the capability owner before persistence: product repo docs/checks for project-only policy, `klondikemarlen/marlens-skills-rules-and-tools` for shared doctrine, workflows, review guidance, and check definitions, or `omp-verifier` for discovery/execution, advisor-correction mechanisms, and runtime/tooling gaps.
4. Ask for clarification if the lesson is ambiguous.
5. Apply [Check Before Writing Memory](#check-before-writing-memory) before storing a personal correction or a supplemental shared lesson. If the correction changes a durable project contract, use [Reconciling Accepted Corrections](#reconciling-accepted-corrections) instead. Keep private facts, project-only decisions, and version-specific observations out of shared defaults; if they support a separate reusable rule, propose the rule, not the local fact.
6. Externalize repo-specific guidance in the nearest appropriate repo file.
7. For cross-project lessons, apply [Explicit Remember Requests](#explicit-remember-requests) when requested; otherwise propose shared workflow/rule updates. Apply updates only when implementation is already authorized.
   7a. When the lesson concerns a prompt, command injection, or agent identity, record it with [`docs/templates/prompt-improvement-template.md`](../../docs/templates/prompt-improvement-template.md) before choosing its owner or next step.
8. Route shared verification policy and check proposals to this package, project-only policy to its owning project, and evidenced execution/runtime gaps to a proposed upstream `omp-verifier` feature request.
9. Report what was remembered, changed, proposed, or intentionally skipped.

## Check Before Writing Memory

Before creating a memory entry, including supplemental global memory, compare the proposed lesson with what is already available:

1. Read the closest applicable guidance. Resolve shared standards from the installed or explicitly selected source, and check applicable project guidance. Use `recall` for related preferences and corrections; read the full relevant entries when previews are insufficient to judge coverage.
2. Compare the decision and its scope, not just the wording. If the sources already support the same decision in the same situation, cite the covering guidance or memory and report that no new entry was written. A new example is not a new lesson.
3. If the correction adds a materially different decision, condition, or exception, save only that distinction when memory is an authorized destination. Do not copy the covered part into memory.

A missing or unavailable recall result does not establish novelty, and published guidance need not be indexed in memory. Base the decision on the correction and the guidance you inspected; if you cannot establish what is new, do not write a supplemental entry.

## Explicit Remember Requests

For Marlen, a request to remember reusable cross-project guidance—especially a reference to global memory—authorizes filing an evidence-backed issue in `klondikemarlen/marlens-skills-rules-and-tools`. Supplemental memory may aid recall, but does not replace the issue. This authorization is limited to the requested lesson: it does not authorize implementation, activation, unrelated proposals, or writes in another repository.

1. Honor narrower instructions first: `memory-only`, `no external writes`, or a specified destination override this default. For an authorized memory write, still [check for existing coverage](#check-before-writing-memory).
2. Check the current guidance before searching open proposals. If it covers the requested lesson, return its citation. For an uncovered shared decision, reuse a covering proposal when available; add only materially new evidence.
3. If none covers the lesson, file the smallest evidence-backed proposal describing the correction, reusable outcome, and scope.
4. Read back the new or reused issue to verify its destination and coverage, then report its canonical URL. Do not claim the guidance is implemented merely because an issue exists.

Personal facts and preferences without a reusable shared-guidance outcome remain memory-only; this is not blanket authorization to publish private session content. Preserve necessary evidence without secrets or unrelated personal information.

## Reconciling Accepted Corrections

When a user correction or accepted design change changes a durable project contract, reconcile existing memory before adding anything:

1. Use `xd://recall` to find relevant working facts, then read each full `memory://<id>` candidate before editing; a clipped recall preview is not sufficient. Compare the facts against the accepted decision, not against each other.
2. Anchor the current contract to an authoritative reviewed or merged source. Preserve facts that are true only for a named branch, version, deployment, or historical period; do not relabel those as universally stale.
3. If a suitable canonical fact already states the accepted contract, leave it unchanged and report it as already-current. Otherwise use `xd://memory_edit` with `op: "update"` and the complete revised content; create one canonical fact only when none exists. Do not add duplicate repo guidance when current guidance already expresses the accepted contract.
4. Use `xd://memory_edit` to invalidate conflicting obsolete working facts, preferably with `replacement_id` pointing to the canonical fact. Use the native operation supported for the entry; prefer invalidation over deletion. Never rewrite historical transcripts.
5. If a recalled `[facts]` entry is read-only or an edit reports `not_editable`, leave it unchanged and report that reconciliation was unavailable; do not claim it was corrected or superseded. If the read-only entry is the canonical fact and it conflicts with the accepted contract, do not create a competing fact. Report corrected, superseded, and already-current entries separately, including any blocked read-only conflict.

Do not treat a failed or unavailable memory operation as successful persistence. Report the exact outcome and source so a later correction can finish the reconciliation.

## Learner Issue Triage

Use this path for GitHub issues titled or labeled as `learner:` proposals in this shared package, including requests like "implement new tickets" when the open tickets are learner-generated proposals.

Check the proposal's actual origin and potential security impact under [External Contribution Approval](../../docs/workflows/feature-workflow.md#external-contribution-approval). A Learner ticket preserving the maintainer's own requested correction does not need repeat acceptance; routine low-risk external proposals need no extra approval either. An independently generated security-sensitive proposal still requires scoped maintainer approval. A bot label or the automation credential's account alone proves neither origin nor approval; cited source evidence matters.

1. For requests like "implement new tickets", list currently open `learner:` issues in this shared package and handle the full set before reporting done.
2. Read each issue body and cited evidence before deciding; do not infer scope from the title alone.
3. Classify each proposal:
   - **Shared and missing:** within an authorized delivery/evolve scope, implement the smallest reusable change. Seek proposal approval only when the external security-sensitive gate applies and approval is missing.
   - **Shared but already covered:** file or update the OMP Learner bug for duplicate/spam behavior, then close the shared issue with both existing-guidance citations and the learner bug link; do not add duplicate wording.
   - **Project-specific, learner-local, or over-generalized:** do not implement it here. If the owning repository is evidenced, create or update the proposal there; always file or update an OMP Learner bug with the misrouting evidence; then close the shared issue with both links. If ownership is not evidenced, report only the learner bug instead of guessing a destination.
   - **Unclear evidence:** file or update an OMP Learner bug for insufficient source evidence, then close the shared issue with the bug link instead of broadening the guidance.
4. Preserve placement boundaries from `docs/references/guidance-precedence-reference.md`: project services, domain names, commands, schemas, and UI labels stay in the owning project unless this repo names that scope explicitly.
5. When a learner issue is accepted, release it through the normal feature workflow for this package.

## Examples

- Release/install claims require shipped-artifact evidence: update shared verification guidance in this package; propose an `omp-verifier` change only for an evidenced execution/runtime gap. Do not claim success from local checks alone.
- Product-scope rules belong in the product repo; internal agent workflow rules belong in shared workflows or rules.
- “Match sibling endpoints’ error behavior for equivalent failures” is reusable engineering guidance. Check the existing standard first; if it does not cover the preference, propose an amendment in that direct wording. “This project’s endpoints currently return 422 for this error” is a local observation, not a package default. Neither classification authorizes a duplicate proposal or a change that has not been approved for implementation.
- Repeated code-style feedback such as "avoid terse chains; use named intermediate variables" should not become another one-off memory if it keeps recurring. Propose shared workflow/review guidance or a check definition for `klondikemarlen/marlens-skills-rules-and-tools`, or an `omp-verifier` request only when the lesson needs execution/runtime support.
- A correction such as "this is wrong, read project standards, fix and learn" should produce a terse durable lesson, placement decision, and smallest safe persistence action from the current session.

## Output Contract

Return concise bullets with each durable lesson, its placement, and any repo documentation updated or proposed. Cite existing coverage when no new entry is needed. For a shared remember request that needs an issue, link the verified new or equivalent existing issue; distinguish filing from implementation or activation. If filing is blocked, report the exact blocker rather than claiming memory completed the request. Include skipped one-offs as `No action` only when that decision matters.
