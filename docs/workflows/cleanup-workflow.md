# Cleanup Workflow

Use Cleanup on its own or as the resource-disposal stage of [Wrap-Up](wrap-up-workflow.md). It identifies, releases, and verifies exact task-owned resources. It does not merge a PR, certify delivery, or end the session.

## Establish What Can Go

Resolve the exact task, checkout, Git refs, processes, and runtime resources. Apply [Worktree and Branch Cleanup](feature-workflow.md#worktree-and-branch-cleanup) for delivery, ownership, local contents, dependent consumers, and outstanding review sources. Treat tracked, untracked, and ignored data separately. Preserve primary and unrelated checkouts, protected resources, and anything whose ownership, use, or disposability is uncertain. Do not run a new review solely for housekeeping.

## Stop and Reconcile Docker Resources

Use the owning project's documented wrapper and [Dockerized Worktree Cleanup](feature-workflow.md#dockerized-worktree-cleanup) before removing checkout files. Verify the exact Compose project and stop its writers before inspecting or repairing file ownership. Preserve shared resources and volumes that have not been approved for deletion. For a runtime started only for QA, apply [Verification-Only Compose Runtime](wrap-up-workflow.md#verification-only-compose-runtime).

## Repair Ownership Left by Docker

Repair only what prevents ordinary-user cleanup. Ownership repair and disposal are separate effects; neither authorizes the other. Do not infer authority from the path being under home. Never repair or delete as administrator merely because the ordinary command failed.

For an exactly verified, disposable, registered Linux worktree strictly below home, use [the existing retirement checkpoint](wrap-up-workflow.md#retiring-a-merged-worktree). This includes the project's normal delivery checks and `--compose-clean` when required. Do not substitute raw Git removal after an ownership refusal. For a confirmed merge, use `closeout`, not `merge` again.

- **Writable:** Retirement proceeds without an administrator prompt.
- **Ownership blocks removal:** The checkpoint names the blocking directories. An operator can run the same command from their own terminal to review and authorize repair in Command Preview. Use the installed `retire-merged-worktree` executable, the literal verified absolute worktree path, and the same delivery and disposition arguments. State the working directory separately: the surviving primary checkout. Do not put path-discovery substitutions or `sudo` in the command.
- **Safe to repair:** The preview lists the exact root-owned directories selected for ownership transfer to the invoking user. The repair does not recurse into files, follow symlinks, or change shared hard-linked inodes. The checkpoint refuses nested mounts and unverified or changed targets. Keep the target and its trusted ancestors quiescent through review and execution.
- **Declined, expired, unavailable, or failed:** Leave the checkout registered and report the observed result. Do not retry without renewed direction or switch executors to get around a tool restriction. On failed or interrupted execution, verify actual ownership before suggesting another repair. If inspection or repair cannot be scoped or the preview is unavailable even in the operator's terminal, retain the checkout.

This path does not depend on a shell alias. It changes ownership only; if the directory cannot be inventoried or ownership alone will not make it removable, stop. The integrated repair applies to retirement of a whole verified checkout, not to removing arbitrary paths or only one dependency installation while keeping its checkout.

## Finish and Verify Disposal

After a successful repair, the checkpoint revalidates the target and permissions, removes the worktree as the ordinary user, and verifies both the path and Git registration are gone. Reconcile exact topic refs only after the use and history checks pass. Check runtime dispositions separately from file and Git cleanup. If the directory lingers without registration, use [Handle an Unregistered Leftover](wrap-up-workflow.md#handle-an-unregistered-leftover), not a new ownership repair request.

For each resource, report removed, already absent, or retained with the reason and next safe action. A successful shutdown, merge, or preview is not proof of cleanup. Preserve resources needed by another session or by release or source review.
