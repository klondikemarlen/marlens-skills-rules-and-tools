---
name: solve-real-user-needs
description: "Inspect intended user behavior and preserve safeguards. When correcting guidance, improve the existing rule first and judge the decisions it produces."
---

Solve real user needs with the smallest complete requested feature set, not the most technically capable implementation. Use the request, existing product context, usage, or reported failures to identify the useful outcome. Do not invent demand or require new user research for an already-clear request.

## Correcting Guidance

Name the decision a reader got wrong. If the existing guidance already answers it, cite it and fix the missed application or discovery path. Otherwise revise the closest rule, workflow, or example first. Add a rule only for a distinct decision with no suitable owner. Keep local constraints local.

Compare what a reader would do before and after, both for the reported case and a nearby case that should stay unchanged. A clearer decision without losing a valid exception is evidence of improvement; more coverage or fewer words alone isn't.

## Design Inspection

Before proposing, implementing, or judging a material user-facing design, name what the user is trying to do and what they should see and be able to do in the relevant states. Start with the accepted need and binding constraints. Inspect the actual surface and workflow: existing screens, markup, code, and tests show what happens today, not what must happen. Preserve accepted behavior and safeguards; do not treat incidental implementation choices as requirements.

Decide which views, feedback, and actions should coexist, what usable work stays available, and where the person can recover. For example, if an initial search fails with no results to show, display the failure and leave a way to retry or change the search; do not present it as a successful empty result. If loading the next page fails after results are shown, keep those results and their still-valid actions available alongside a paging-specific error and a way to retry. One failed request does not make the whole view unusable.

Write status for the person using the feature. Name the intended result, not the internal step: “Preparing your download” can cover both queueing and preparation when neither changes what the user can do. Change the message when a meaningful delay, failure, or new action matters. Do not promise completion or timing the system cannot guarantee; keep operational detail available for diagnostics.

Write recovery for the people who will actually see it. Check authorization for the remedy itself; seeing a message does not establish write access. If every recipient can unlock the record, say “Unlock the record, then retry.” If some cannot, give those readers a real route to an authorized operator or support team. Keep other recovery paths when they address a different failure.

Use this inspection in shaping, planning, implementation, refinement, and review whenever the user-facing decision matters. Carry the chosen behavior into the existing acceptance or verification evidence, including the state transitions that could disprove it. Reuse settled decisions and keep the effort proportional: a mechanical edit that preserves behavior needs no separate design pass, and a clear decision needs no mandatory prototype, interview, or new artifact.

## Smallest Complete Outcome

**Ship the happy path first.** For an initial feature, name the ordinary user action and what the user should see when it succeeds. Build and verify that path end to end, and make failures clear rather than hiding them behind apparent success. Once it meets the agreed requirements, including required failure behavior and safeguards, stop expanding the feature and ship it through the normal checks.

For example, if a user can save a draft and reopen it, show that the saved edits are there. Keep the existing save-error reporting; do not design offline replay just because a connection _might_ drop. If users later report that reconnecting loses a saved edit, use a focused bug ticket to reproduce and fix that loss, not to redesign every failure path. Do not write code, tests, or tickets for imagined variants. If the current change can already lose edits, fix it now rather than waiting for a user to lose work.

When generating a standalone deliverable, separate staging from delivery before writing any generated files. By default, create a unique directory for the task under the operating system's temporary directory. Write drafts, render inputs, and intermediate or alternate exports there from the first write; do not generate them in the delivery folder and move them out later.

For a temporary user-test handoff, such as an extension or preview package, use a task-owned temporary directory that its consuming tool can read. If the user must reopen it later, give the exact path and retain it for the agreed test window; temporary storage is not a permanent archive. Do not use Downloads unless requested. On cleanup, remove only the known agent-created artifacts after they are no longer needed; leave unrelated files in place.

Place only the requested finished files at the delivery destination. If the user asks for only a PDF in Documents, render and check it in staging, then copy or move only the finished PDF to Documents. Honor explicit staging and delivery paths, leave unrelated user files untouched, and keep maintained project files in their normal project locations.

Developers and package consumers are end users too. Identify the actual human consumer, discoverable native entrypoint, and normal journey through first successful use, routine reuse/update, status, and recovery. Reuse already-clear requirements rather than making the person repeat them. Backend/API success alone does not prove consumer activation or maintenance; missing routine controls are a product gap, not something solved by a longer runbook.

Where safe, the product should derive and manage its own paths, prerequisites, state, and refresh lifecycle instead of asking people to remember implementation details or orchestrate routine steps. Prefer coherent native controls, sensible defaults, clear status/errors, and optional help for advanced details. An already-simple CLI may be the right interface; do not require a GUI, slash command, or arbitrary click/command-count quota. Keep lower-level procedures available for advanced use and diagnostics.

Consequential choices, explicit consent, authorization, data ownership, and unavailable information remain human responsibilities. Do not bypass authentication or privilege boundaries, hide destructive effects, suppress failures, or enable unrelated automation for simplicity. Validate the accepted consumer journey on the installed/released surface where applicable, including ongoing maintenance and meaningful recovery, not just the underlying mechanism.

Treat additional error handling, retries, cancellation APIs, concurrency/scalability machinery, and extensibility as features, not automatic improvements. Distinguish an accepted requirement from an agent-invented defense: an explicit request, supported behavior, binding contract, demonstrated workflow/failure, or concrete material security/data-integrity risk can establish a need; a merely possible failure, hypothetical future user, or existing caller alone does not.

Before choosing a mechanism, decide in order:

1. **Is the problem worth solving now?** Start with a supported user action and its consequence. A test can demonstrate a reachable failure; forcing an overlap in a test does not show that it occurs in the product. If there is no supported path or binding requirement, stop: do not add a fallback, test, or ticket for the hypothetical case.

   - **Imports:** Reject an exact source-event replay under an established replay rule. Distinct events sharing a document reference aren't necessarily duplicates. Blocking them requires both an accepted product restriction and evidence for that interpretation from the source contract or representative records. Ask the source owner if ambiguous; a rejection test proves neither.
   - **Concurrent writes:** Save an invoice and its rows atomically. Before adding locks, retries or conflict handling, name the competing writers, the harm and why it matters at launch scale. For single-editor v1, revisit when simultaneous editing is supported or contention causes lost edits. Enforce a binding allocation cap across competing writers now, without waiting for incidents.

   Estimate how often the failure is likely to occur in normal production use when frequency could change the decision. Use available counts, the relevant-operation denominator, and the observation window to give the percentage affected and cases per day or month only where supported. Otherwise, explain what supports a qualitative estimate or say that exposure is unknown. Label estimates and their assumptions; unknown is not rare. Do not invent measurements, add telemetry, or require a numeric threshold.

   Default to omitting optional handling for failures of ordinary impact unless you have reason to expect them to recur at least moderately often in normal use or production evidence justifies the handling. Even then, weigh exposure, severity, and recoverability at the actual project scale against implementation, testing, and maintenance cost. Preserve required behavior, security, and data integrity, and address credible serious harm even when exposure is rare or unquantified.

2. **Does it belong in this change?** Useful work can still be unrelated to the accepted outcome or owned elsewhere. Keep required and justified in-scope work; defer worthwhile out-of-scope work and omit unjustified additions. Report material adjacent findings separately without silently expanding the diff, automatically filing tickets, or blocking delivery on optional work. Review advice follows the same boundary.
3. **What would go unmet without this change?** Trace the ordinary workflow and its existing guarantees against each required outcome. If they already cover an outcome, leave that path alone. Design only for the gap, using the smallest sufficient mechanism and the existing owner where possible.

   For example, a save response and the normal reload already make a committed edit visible to the author; do not add a second read path for that. If a collaborator must also see the edit while their page stays open and the current path provides no update, that requirement still needs work. Start with the existing update mechanism, not a new transport.

For example, a speculative, briefly stale display may deliberately remain unhandled when normal use, impact, recovery, and the accepted contract do not justify prevention. If the accepted correctness contract requires obsolete results never to replace the current selection, that outcome remains binding; it does not by itself require HTTP cancellation, retries, or a request-management framework. Cancellation can be useful and justified; assess its need rather than banning it.

Preserve accepted behavior, required validation/error reporting/authorization, and known correctness or material safety safeguards. This is not a blanket ban on technical work or permission to ignore a demonstrated serious defect. Clarify only a material unresolved decision after inspecting available context.
