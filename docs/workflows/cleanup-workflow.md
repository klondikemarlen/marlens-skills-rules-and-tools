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
- **Ownership blocks removal:** The checkpoint names the blocking directories without starting Git removal. From the surviving primary checkout, run `retire-merged-worktree repair-ownership <absolute-worktree-path>` in your own terminal. For a handoff, substitute the installed executable and literal verified worktree path; do not add `sudo` to the command or put path-discovery substitutions in it.
- **Safe to repair:** The repair command shows the worktree and the exact root-owned directories, then goes straight to the system’s `sudo` authorization. The explicit command selects the worktree; no second confirmation or Git removal follows. It does not recurse into files, follow symlinks, or change shared hard-linked inodes. It refuses nested mounts and unverified or changed targets. Keep the target and its trusted ancestors quiescent through review and execution.
- **Declined, unavailable, or failed:** Leave the checkout registered and report the observed result. Do not retry without renewed direction or switch executors to get around a tool restriction. On failed or interrupted execution, verify actual ownership before suggesting another repair. If inspection or repair cannot be scoped, retain the checkout.

This path does not depend on a shell alias. It changes ownership only; if the directory cannot be inventoried or ownership alone will not make it removable, stop. The integrated repair applies to retirement of a whole verified checkout, not to removing arbitrary paths or only one dependency installation while keeping its checkout.

## Finish and Verify Disposal

After successful repair, rerun the retirement checkpoint with the same verified delivery and disposition arguments. It revalidates the target and permissions, removes the worktree as the ordinary user, and verifies both the path and Git registration are gone. Reconcile exact topic refs only after the use and history checks pass. If the directory lingers without registration, use [Handle an Unregistered Leftover](wrap-up-workflow.md#handle-an-unregistered-leftover), not a new ownership repair request.

For each resource, report removed, already absent, or retained with the reason and next safe action. A successful shutdown, merge, or preview is not proof of cleanup. Preserve resources needed by another session or by release or source review.
