# GitHub PR Stack

Use when creating or verifying a GitHub pull-request stack for dependent slices, or propagating an accepted fix through an existing stack.

A direct request to stack GitHub PRs (for example, “stack these PRs”) explicitly requests native GitHub registration. The requester does not need to say “register.” A planning question or read-only review does not authorize registration. Requests for dependent branches or PR bases without a stack request remain base-only, and an explicit instruction not to register takes precedence.

## Creating a Stack

Create dependent slices as a bottom-to-top chain. For the bottom slice, create its branch from the intended trunk; for each child slice, create its branch from the immediate predecessor's head branch so its diff contains only its own work. Push each branch and open each PR as a draft targeting its predecessor's head branch (the bottom targets trunk). Do not mark the whole ticket ready while any slice remains unmerged; each PR must carry its own callers, tests, and verification.

Follow [Customer Contract in Stacked PRs](../pr/workflow.md#customer-contract-in-stacked-prs) when drafting each PR body and when refreshing affected open bodies after the agreed contract changes. This applies whether or not the chain is registered natively.

Before native registration, preflight the chain with the installed `github-pr-stack` helper, which confirms every PR is in the same repository, reports each base/head branch, exact SHAs, draft state, and current stack membership, and prints the `gh stack link` command without running it:

```bash
github-pr-stack \
  https://github.com/OWNER/REPO/pull/BOTTOM_PR \
  https://github.com/OWNER/REPO/pull/NEXT_PR \
  https://github.com/OWNER/REPO/pull/TOP_PR
```

## Registering Natively

After a successful preflight, run the emitted `gh stack link` command only for a request that authorizes native registration. Use the existing PR URLs, not branch arguments or `--open`. Registration does not authorize rewriting commits, merging, or changing readiness.

Chained bases and body links alone do not prove native stack membership. Re-read every PR through `gh api repos/OWNER/REPO/pulls/NUMBER` and verify its base chain, base/head SHAs, and draft state are unchanged and all PRs report the same non-null `stack.id` and `stack.number`, the expected `stack.size`, and consecutive `stack.position` values from bottom to top. If any required state cannot be verified, report the exact missing prerequisite instead of claiming registration.

Fix a base-chain error by retargeting the PR base, not by rewriting history, unless the user explicitly authorizes history changes.

## Re-register an Existing GitHub Stack

Use this only for an authorized change to native membership or order that plain `link` cannot make. `link` can append to an existing stack; it does not remove its members. A base-only request or an ordinary append does not require detaching a stack.

1. **Plan before detaching.** Check `gh stack unstack --help` and `gh stack link --help` in the installed CLI. Resolve the verified repository, exact stack number, and full live membership. Record each affected PR's state, queue and draft status, base and head repositories, refs and SHAs, and native membership. Confirm the scope covers every eligible member the stack-wide detach would affect and any local tracking it would remove.

   Decide the intended open chain and bottom base. Exclude merged or queued members, then count the distinct eligible open PRs in the intended chain. If fewer than two remain, stop before detaching, retargeting, or changing local tracking: neither the preflight nor `gh stack link` can register that chain. Stop before writes if membership or queue state is unresolved, any detach is unauthorized, or the CLI cannot target the stack by number or use the intended non-default base. Fetch exact tips, inspect the intended per-PR diffs, and apply [Retarget Before Publishing Conflicting Ancestry](#retarget-before-publishing-conflicting-ancestry) to every planned base change before detaching.
2. **Detach the eligible PRs.** From the verified repository, use the installed CLI's `gh stack unstack <stack-number>` with the confirmed number, not the implicit current stack or `--local`. Re-read all members. GitHub can retain merged or queued members under the old stack; leave them and their queue state alone. Continue only if the intended open chain is detached and everything else matches the expected state, allowing retained history's stack positions or size to reflect the detach. Stop on a missing member, unexpected detachment, changed head or draft state, or still-attached PR required by the new chain.
3. **Repair the open base chain and preflight.** Change only the authorized PR bases. Re-read each retargeted PR before proceeding: its exact new base must match the plan and its head, open state, and draft status must be unchanged. Run `github-pr-stack` against the existing open PR URLs in intended bottom-to-top order. Check the bottom base explicitly; the helper checks adjacent bases, not the intended trunk. Use `gh stack link` with those URLs only, specifying `--base <branch>` if the verified bottom base is not the repository default and installed help supports it. Never use branch arguments, `--open`, force-push, rebase, or merge to repair registration.
4. **Read back both dispositions.** Verify the open chain's actual order, membership ID/number/positions/size, expected base refs and SHAs, unchanged head refs and SHAs, and draft state. Read back retained history separately; do not include it in the new open chain or assume the new stack keeps the old ID. On a mismatch or unavailable readback, stop and report what was detached or retargeted and what remains unverified. Do not blindly retry or claim success from the CLI exit alone.

## Retarget Before Publishing Conflicting Ancestry

Apply this check when an authorized stack change rewrites a published head or changes which branch an open PR targets. GitHub can [mark a PR indirectly merged](https://docs.github.com/en/pull-requests/reference/pull-request-merges#indirect-merges) when its head becomes reachable from its base. A push lease guards a branch against concurrent updates; it does not guard the PR's base or open state.

1. **Project each step before writing.** Fetch the exact current tips and identify the proposed tips. For each affected open PR, use `git merge-base --is-ancestor "$head_sha" "$base_sha"` with the head and base it would have after each proposed push or retarget, including a push that changes a base used by descendants. Exit `0` (including equal tips) means the head is reachable: do not perform that step while the PR is meant to remain open. Exit `1` means not reachable; any other result or missing revision means stop and resolve the uncertainty. Also inspect the intended child-only diff; non-reachability alone does not prove it is the right base.
2. **Read back an authorized retarget before pushing.** If the old base would contain the rewritten head, retarget first to the intended base, provided it does not already contain the current head and will not contain the rewritten head. Re-read the PR via GitHub and confirm it is still open, its expected draft/readiness state is unchanged, and its base repo/ref/SHA and unchanged head repo/ref/SHA match the plan. If the retarget is unauthorized, the readback fails or differs, or no safe order is established, do not push. Keeping the same base is fine when the projected ancestry is safe and that base is still intended.
3. **Read back after each authorized push.** Use the exact expected-remote-SHA lease for any published rewrite. Re-read the affected remote refs and PRs, including descendants whose base moved, and confirm the exact expected head/base refs and SHAs, open and draft/readiness states, and native stack order where applicable. On any mismatch or unavailable readback, stop subsequent dependent updates and report what was actually observed. A successful push is not proof the PR stayed open.

**Example:** A child PR currently targets `old-parent`. Its replayed head is already an ancestor of the tip of `old-parent`, but neither its current nor replayed head is reachable from the intended `new-parent`. Verify and read back the retarget to `new-parent` before publishing the replay. If the child is still reported on `old-parent`, don't push. By contrast, replaying a child so it is still ahead of the same intended parent does not require retargeting just because the head changed. Use a disposable Git graph to check these ancestry decisions; do not push conflicting ancestry to a live PR as a test.

## Propagating a Fix Through an Existing Stack

Start with the originating PR, the exact accepted change (its behavior and any known commit or diff), and the requested scope. This applies to native stacks and ordinary chained bases. It is not a request to create or register a stack.

1. **Map the live dependencies.** List open PRs in the authorized repository, paginating as needed. Use the existing [REST PR readback](../pr/workflow.md#pr-size-and-stack-planning) to record state, draft state, base and head repository/ref and SHA, and any native membership.
   - Follow each parent head repository/ref to the matching child base repository/ref. Work only on the requested open descendants. Native membership can corroborate the chain; issue numbers, body links, branch names alone, and historical stack lists cannot establish it.
   - If the origin was merged, verify the revision where the fix landed and the live dependency on that revision before proceeding. Sharing a trunk base does not establish descent.
2. **Start at the origin and work parent to child.** Verify where the accepted fix is published. If it is still local, use the originating PR's existing fixup workflow to deliver it only when authorized. Before each update, re-read and fetch the actual parent and child heads. Inspect the child's own changes against its parent, including affected callers and tests.
   - Before mutating a child, use the project-local PR workflow or the packaged [PR fixup process](../pr/workflow.md#process), including the [Stack Target Advisory](../pr/workflow.md#stack-target-advisory), continuation on the actual child branch in its verified worktree, and any applicable draft/readiness gates.
   - **Inherits the fix:** If the published child head does not contain the updated parent, integrate the parent using the project's authorized procedure. Do not duplicate the parent fix or manufacture a child code change. A current GitHub base SHA alone does not mean the branch head contains it.
   - **Needs adaptation:** Integrate the verified parent and update the child-owned callers, tests, or behavior affected by the accepted change. Keep shared changes in the owning lower slice. Compare the old and new child-only changes against their respective parents to account for the adaptation and preserve the child's other work.
3. **Stop unsafe updates.** If a child needs a replay, use the project-local equivalent or [Stacked Pull Request Conflicts](../rebase/workflow.md#stacked-pull-request-conflicts) for the historical parent boundary, backup ref, child-only replay and comparison, preservation of merge conflict-resolution intent, and exact expected-remote-SHA lease on an authorized published rewrite.
   - Stop on unclear ancestry or unexpected remote work. Abort an in-progress replay if conflicts are out of scope or the child's work cannot be preserved safely. Block any further updates that require the blocked slice; independently authorized paths can continue.
   - Before publishing a rewritten head or changing a base, apply [Retarget Before Publishing Conflicting Ancestry](#retarget-before-publishing-conflicting-ancestry).
   - Propagation grants no new authority to rewrite an exact branch, retarget bases, register a stack, change readiness, or merge. If a required update or gate is unauthorized, stop rather than bypassing it with a different history strategy.
4. **Prove the published result.** After each authorized push, re-read the PR and resolve its exact remote head before using it as the next child's parent. Do the same readback for an unchanged child.
   - Check ancestry on the fetched commits (for example, `git merge-base --is-ancestor <verified-parent-sha> <published-child-sha>`). Inspect the resulting tree for the accepted fix and the child-only diff for preserved work and intended edits. Ancestry alone cannot show that the child did not undo the fix.
   - Use affected-contract evidence tied to the published SHA, such as a focused check on that revision or a check run locally on the same SHA. Reuse inherited evidence only where it still applies to that head. A changed caller or test needs its own focused proof. Apply required current-head checks under the PR workflow. A local commit, successful push command, base update, or stale check alone is not proof.
5. **Confirm the whole requested path.** Re-read GitHub at the end: confirm each child is still open on its intended immediate parent, with the expected base and head SHAs, and that the recorded evidence still matches. If the accepted customer contract changed, use [Customer Contract in Stacked PRs](../pr/workflow.md#customer-contract-in-stacked-prs) to refresh affected bodies and read them back.
   - Report per PR whether it inherited the fix or adapted its slice, its observed head and relevant checks, and the exact blocker for any slice not updated or verified. Do not call the stack synchronized if any requested dependency, update, or proof is missing.

**Example:** The origin renames a nested-write method. The first child adds behavior that does not call that method: verify its published head contains the updated parent, preserves its own diff, and has applicable behavior evidence; no child code edit is needed. The next child calls the old method and tests it: update the caller and its test, then verify both on that child's published head. If the first child needs an unauthorized rewrite or a conflict would discard its work, stop that update and leave the dependent child's synchronization unverified even if a proposed caller edit passes locally.
