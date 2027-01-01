# References

Durable background guidance lives here.

References are not step-by-step workflows and are not copyable templates. They capture techniques, conventions, and operational notes that multiple workflows can point to.

## Use References For

- Browser QA tactics.
- Commit or PR wording principles.
- Tool-specific caveats.
- Express Light Rail backend concepts.
- [Code Organization](./code-organization-reference.md): readability, boundaries and testing. See also [Types, Modules, and Naming](./types-modules-and-naming-reference.md) and [Operations and Control Flow](./operations-and-control-flow-reference.md).
- Module ownership, public surfaces, and semantic verification: [`module-boundary-reference.md`](./module-boundary-reference.md).
- Outcome-first planning and fit checks: [`outcome-first-planning-reference.md`](./outcome-first-planning-reference.md).
- Project knowledge base taxonomy, authority boundaries, and publication safety: [`project-knowledge-base-reference.md`](./project-knowledge-base-reference.md).
- OMP plugin installation, user and agent feature access, and released-plugin QA: [`omp-plugin-install-reference.md`](./omp-plugin-install-reference.md).
- Ubuntu package identity, release evidence, archive trust, and PPA upgrade compatibility: [`ubuntu-apt-publisher-reference.md`](./ubuntu-apt-publisher-reference.md).
- Engineering techniques with evidence status and safety boundaries: [`engineering-techniques-reference.md`](./engineering-techniques-reference.md).
- Finite lazy TypeScript runtime verification and declaration ownership: [`typescript-runtime-entrypoints-verifier-reference.md`](./typescript-runtime-entrypoints-verifier-reference.md).
- Shared-baseline test-alignment verifier rules and scoped suppression: [`test-alignment-verifier-reference.md`](./test-alignment-verifier-reference.md).
- One-expect HTTP response contracts and the focused standalone matcher package: [`http-response-matcher-reference.md`](./http-response-matcher-reference.md).
- Rule versus verification selection and current package classification: [`rules-and-verifications-reference.md`](./rules-and-verifications-reference.md).
- Quality ownership across MSSRT, Verifier, and Learner: [`quality-ownership-reference.md`](./quality-ownership-reference.md).
- GitHub CLI and metadata editing caveats.
- Thin development wrappers and generic/project ownership: [`dev-tooling-portability-reference.md`](./dev-tooling-portability-reference.md), with its bounded [future gem adoption plan](../plans/composable-dev-helper-gem-adoption-plan.md).
- Evidence-backed ticket assessment, snapshot identity, and read-only helper limits: [`ticket-triage-reference.md`](./ticket-triage-reference.md).
- Cross-workflow conventions.
- Guidance precedence and placement policy.
- Downstream agent-guidance audit checks.

Keep task procedures in `../workflows/`, implementation plans in `../plans/`, and copyable examples in `../templates/`.

Delete stale references when the underlying model or local project docs no longer need the hint. References should stay durable and hard to rediscover, not become a second README.
