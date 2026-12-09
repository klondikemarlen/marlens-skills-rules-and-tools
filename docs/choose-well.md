# Choose Well

The short version of the guidance in this repository. It is a lens for decisions, not a syntax rule, a quota, or permission to rewrite a project. When an existing project convention, contract, or safeguard disagrees with these lines, follow the binding constraint and learn why.

## The Short Version

- Start with a real reader or user outcome.
- Name what the operation changes and who owns its effects.
- Keep one authoritative owner for each behavior and fact.
- Make the ordinary path direct; make recovery honest.
- Use established local convention before inventing a new pattern.
- Prefer explicit steps to clever compression.
- Choose the smallest complete solution that preserves the outcome.
- Reuse only behavior that should change together.
- Keep independent concerns independent; put boundaries where meaning changes.
- Validate at the edge; pass meaning inward.
- Leave names that say what the code does, not how you happened to build it.
- Keep failure visible, scoped, and recoverable at the right owner.
- Test the contract a consumer relies on, not the implementation it happens to use.
- Keep compatibility where callers already depend on it, and say when it ends.
- Remove dead paths; leave fewer obvious choices, not more clever ones.
- Ship the verified outcome, then stop.

## When Two Principles Conflict

Prefer correctness and binding ownership over terseness. Prefer the local project's conventions over this page. Preserve explicit user authorization, security, and compatibility boundaries over convenience. A mechanical edit that preserves behavior needs no redesign. When the conflict is material, name the tradeoff rather than hiding it in an abstraction.

The deeper rationale and worked examples live in [Code Organization](references/code-organization-reference.md), [Solve Real User Needs](../rules/solve-real-user-needs.md), and [Guidance Precedence](references/guidance-precedence-reference.md).
