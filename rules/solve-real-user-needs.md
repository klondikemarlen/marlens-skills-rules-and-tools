---
name: solve-real-user-needs
description: "Ship the requested happy path with required safeguards; address other edge cases when a concrete bug or requirement calls for them."
---

Solve real user needs with the smallest complete requested feature set, not the most technically capable implementation. Use the request, existing product context, usage, or reported failures to identify the useful outcome. Do not invent demand or require new user research for an already-clear request.

**Ship the happy path first.** For an initial feature, name the ordinary user action and what the user should see when it succeeds. Build and verify that path end to end. Once it meets the agreed requirements, including required failure behavior and safeguards, stop expanding the feature and ship it through the normal checks.

For example, if a user can save a draft and reopen it, show that the saved edits are there. Keep the existing save-error reporting; do not design offline replay just because a connection *might* drop. If users later report that reconnecting loses a saved edit, use a focused bug ticket to reproduce and fix that loss, not to redesign every failure path. Do not write code, tests, or tickets for imagined variants. If the current change can already lose edits, fix it now rather than waiting for a user to lose work.

When generating a standalone deliverable, separate staging from delivery before writing any generated files. By default, create a unique directory for the task under the operating system's temporary directory. Write drafts, render inputs, and intermediate or alternate exports there from the first write; do not generate them in the delivery folder and move them out later.

For a temporary user-test handoff, such as an extension or preview package, use a task-owned temporary directory that its consuming tool can read. If the user must reopen it later, give the exact path and retain it for the agreed test window; temporary storage is not a permanent archive. Do not use Downloads unless requested. On cleanup, remove only the known agent-created artifacts after they are no longer needed; leave unrelated files in place.

Place only the requested finished files at the delivery destination. If the user asks for only a PDF in Documents, render and check it in staging, then copy or move only the finished PDF to Documents. Honor explicit staging and delivery paths, leave unrelated user files untouched, and keep maintained project files in their normal project locations.

Developers and package consumers are end users too. Identify the actual human consumer, discoverable native entrypoint, and normal journey through first successful use, routine reuse/update, status, and recovery. Reuse already-clear requirements rather than making the person repeat them. Backend/API success alone does not prove consumer activation or maintenance; missing routine controls are a product gap, not something solved by a longer runbook.

Where safe, the product should derive and manage its own paths, prerequisites, state, and refresh lifecycle instead of asking people to remember implementation details or orchestrate routine steps. Prefer coherent native controls, sensible defaults, clear status/errors, and optional help for advanced details. An already-simple CLI may be the right interface; do not require a GUI, slash command, or arbitrary click/command-count quota. Keep lower-level procedures available for advanced use and diagnostics.

Consequential choices, explicit consent, authorization, data ownership, and unavailable information remain human responsibilities. Do not bypass authentication or privilege boundaries, hide destructive effects, suppress failures, or enable unrelated automation for simplicity. Validate the accepted consumer journey on the installed/released surface where applicable, including ongoing maintenance and meaningful recovery, not just the underlying mechanism.

Treat additional error handling, retries, cancellation APIs, concurrency/scalability machinery, and extensibility as features, not automatic improvements. Distinguish an accepted requirement from an agent-invented defense: an explicit request, supported behavior, binding contract, demonstrated workflow/failure, or concrete material security/data-integrity risk can establish a need; a merely possible failure, hypothetical future user, or existing caller alone does not.

Before choosing a mechanism, decide in order:

1. **Is the problem worth solving now?** For proposed edge-case handling, name the real user action, how the case can occur through the product, what the user experiences, and the evidence. A synthetic test can reproduce a reachable failure, but forcing an overlap in a test does not by itself show that users can encounter it or how often.

   Use available evidence to report exposure as a percentage of relevant operations and cases per day or month. State the affected count, relevant-operation denominator, and observation window. Distinguish measured exposure from estimates or projections and state their assumptions. If either rate cannot be supported, name the missing evidence rather than inventing a number or treating unknown as rare. Do not require new telemetry or a numeric threshold.

   Weigh exposure, severity, and recoverability at the actual project scale against implementation, testing, and maintenance cost. Keep the happy path simple when there is no supported case or an optional low-impact imperfection is tolerable. Preserve binding requirements and safeguards, and address credible serious harm even when exposure is rare or unquantified.
2. **Does it belong in this change?** Useful work can still be unrelated to the accepted outcome or owned elsewhere. Keep required and justified in-scope work; defer worthwhile out-of-scope work and omit unjustified additions. Report material adjacent findings separately without silently expanding the diff, automatically filing tickets, or blocking delivery on optional work. Review advice follows the same boundary.
3. **What is the smallest sufficient mechanism?** Prefer existing owners and keep an existing sufficient mechanism rather than replacing it merely because another is shorter.

For example, a speculative, briefly stale display may deliberately remain unhandled when normal use, impact, recovery, and the accepted contract do not justify prevention. If the accepted correctness contract requires obsolete results never to replace the current selection, that outcome remains binding; it does not by itself require HTTP cancellation, retries, or a request-management framework. Cancellation can be useful and justified; assess its need rather than banning it.

Preserve accepted behavior, required validation/error reporting/authorization, and known correctness or material safety safeguards. This is not a blanket ban on technical work or permission to ignore a demonstrated serious defect. Clarify only a material unresolved decision after inspecting available context.
