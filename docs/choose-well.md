# Choose Well

When two designs would work, pick the one the next person can understand, change, and trust. The questions below can help you decide. They are not a checklist or a substitute for project-local conventions, public contracts, or safeguards.

## What Gets Better for the User?

Start with what someone should be able to do. A new command name is useful if readers can guess when to use it; changing the execution model is a different task. Deliver the smallest complete improvement, including the existing safeguards, rather than preparing for imagined uses. See [Solve Real User Needs](../rules/solve-real-user-needs.md).

## What Belongs Together?

Share a rule when a change for one caller should also affect the others. If two callers happen to use the same fields today but answer different questions, keep their choices separate. Give effects and durable facts one owner, and use names that say what changes: `submitInvoice` tells a caller more than `process`. See [Human Readability](references/code-organization-reference.md#human-readability).

For analytics and other data that accumulates across runs, decide what should expire and who removes it before choosing how to store it. See [Long-Lived Local History](references/engineering-techniques-reference.md#long-lived-local-history).

## What Happens When It Fails?

Keep the ordinary path direct, and leave recovery where the relevant state is known. If loading another page fails, keep the rows already shown and let the user retry that page. Don't turn a failure into an empty success or add retries without knowing whether the effect already happened. See [Error Ownership and Local Recovery](references/operations-and-control-flow-reference.md#error-ownership-and-local-recovery).

## What Are Callers Already Counting On?

Preserve the promises people and integrations rely on. A clearer public command can become the preferred name while the old name still reaches the same operation with the same approval and result. That is different from keeping unused private code around just in case. When local conventions or binding contracts conflict with a general preference, name the tradeoff instead of hiding it behind a new layer. See [Guidance Precedence](references/guidance-precedence-reference.md#precedence).

## What Would Prove the Choice Works?

Check the outcome a caller depends on. For a command rename, exercise both names and observe the same result; finding both strings in the source proves only that the names appear there. Match the proof to the change and stop once it answers the question. See [Scenario-Oriented Verification](references/code-organization-reference.md#scenario-oriented-verification).
