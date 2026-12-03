---
name: human-readable-code
description: "Load task-relevant MSSRT standards before authoring or reviewing code; make readability and low ownership burden the default."
---

Before editing or judging code, follow [Task-Relevant Standards Retrieval](../docs/references/guidance-precedence-reference.md#task-relevant-standards-retrieval). Do not wait for a reminder to apply global standards or assume automatic memory recall supplied them.

Write code for the next maintainer: explanatory names, cohesive responsibilities, readable spacing, and straightforward low-complexity control flow. Prefer explicit steps over clever compression; extract only when a meaningful boundary makes behavior easier to follow. Follow the target project's conventions and preserve correctness, effects, and error behavior. Do not optimize complexity metrics through fragmentation or expand the task into unrelated refactoring.

Use the [Human Readability](../docs/references/code-organization-reference.md#human-readability) standard and [Contextual Defaults](../docs/references/guidance-precedence-reference.md#contextual-defaults) for detail. Apply the specific convention before a generic style preference; preserve binding contracts. A separate skill invocation is not required to apply this baseline.

For [JavaScript and TypeScript guards](../docs/references/code-organization-reference.md#guard-clauses-and-exceptional-responses), a short condition and simple exit can share one line, including `return null` or rethrowing the caught error. Prefer multiline braces when the condition or exit is complex. Keep consecutive simple guards for the same step adjacent, then leave a blank line before the next step. Do not move a guard across a calculation it depends on. Honor local formatting and style rules.

## Naming Test Scenarios

Use a table when one behavioral description covers all rows and the inputs or expected values make that rule clearer. Interpolating those values in the title is fine. If a row needs its own prose to explain the cause or expected outcome, write a separate, explicitly named test, even when its Act and Assert look identical to another test’s. Keep independently evolving scenarios separate even when values alone can supply descriptive titles. This is a judgment about behavior, not a ban on tables or a syntax lint rule.

When only one concrete case remains in a table used only by that test, write a plain test with a specific behavioral title. Put the concrete input in Arrange and keep the same observable assertion. Keep a genuinely shared case table with other consumers, even if it currently has one row; keep useful multi-row tables that demonstrate one invariant.
