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
- **Ownership blocks removal:** The checkpoint names the blocking directories without starting Git removal. Copy its full repair command into your own terminal. It uses the surviving primary checkout as the working directory and quotes the installed executable and verified worktree path so the package need not be on your terminal’s `PATH`. Do not prepend `sudo` or replace the quoted paths with discovery commands.
- **Safe to repair:** The repair command shows the worktree and the exact root-owned directories, then goes straight to the system’s `sudo` authorization. The explicit command selects the worktree; no second confirmation or Git removal follows. It does not recurse into files, follow symlinks, or change shared hard-linked inodes. It refuses nested mounts and unverified or changed targets. Keep the target and its trusted ancestors quiescent through review and execution.
- **Declined, unavailable, or failed:** Leave the checkout registered and report the observed result. Do not retry without renewed direction or switch executors to get around a tool restriction. On failed or interrupted execution, verify actual ownership before suggesting another repair. If inspection or repair cannot be scoped, retain the checkout.

This path does not depend on a shell alias. It changes ownership only; if the directory cannot be inventoried or ownership alone will not make it removable, stop.

### Keep the Worktree and Remove One Artifact

For a verified disposable generated directory in a registered task worktree strictly below home, use the artifact modes from the surviving primary checkout. Keep the worktree, branch, and unrelated files. The target must be the exact ignored directory (for example, the verified absolute path to `web/node_modules`), not the parent directory, home, the primary checkout, or an arbitrary path.

1. Verify the artifact has no unique data or consumers. Stop its Docker writers through the project wrapper and verify protected resources before passing `--compose-clean` where required.
2. Run `retire-merged-worktree inspect-artifact <absolute-artifact-path>` to learn whether ordinary-user removal is blocked. This does not repair or remove anything.
3. If ownership is the blocker, run `retire-merged-worktree repair-artifact-ownership <absolute-artifact-path> --disposable` in your ordinary terminal. Review the listed directories before authorizing the system password prompt. A refusal, cancelled prompt, or failed repair leaves removal unstarted; recheck state before suggesting another action.
4. Once writable, run `retire-merged-worktree remove-artifact <absolute-artifact-path> --disposable` as the ordinary user. Check that the exact path is gone and the checkout is still registered.

Supply `--compose-clean` on each applicable artifact command only after the scoped checks. The commands reject tracked or untracked data, nested Git registrations or metadata, symlinked targets or ancestors, mounts in the checkout, and detected local consumers. A nested symlink may be unlinked with the artifact, but its destination is not touched. Keep the checkout quiescent: the preflight cannot see every consumer or mount in another namespace. Do not widen the repair to ancestors or use elevated deletion.

## Reconcile Configuration Backups Created During Cleanup

Before copying a task-local configuration file, find its documented owner among the known surviving sources. Follow known configuration symlinks to the exact regular file they resolve to; the primary checkout's file is not necessarily that owner. Before treating a copy as redundant, verify that the owner is outside the resources being retired and outside temporary backup storage, and that it is independently retained. Compare contents silently (for example, `cmp -s -- "$backup" "$owner"`). A mismatch with primary, a broken symlink, or an unreadable comparison does not establish uniqueness or redundancy.

If preservation is necessary, record each backup you create in the existing task handoff. Use an owner-only file in a private, owner-only location outside the retiring resources. Do not put configuration values in the handoff or a command's output. Before deleting any redundant backup, recheck its exact path and the surviving owner's identity and equality with writers stopped. Remove only the task-created backup within the authorized cleanup scope, never the owner or the surviving link. Do not search unrelated secret directories, and retain genuinely unique or uncertain data with its protected location and the reason.

### Disposable Backup Fixture

Use synthetic data only. This fixture has a primary file that differs, a surviving worktree pointing to a separate shared owner, an identical backup, and a unique backup:

```bash
(
  set -eu
  umask 077
  fixture=$(mktemp -d)
  trap 'rm -rf -- "$fixture"' EXIT
  mkdir -- "$fixture"/{primary,surviving,shared,backups}
  printf '%s\n' 'DEMO=primary' > "$fixture/primary/.envrc"
  printf '%s\n' 'DEMO=shared' > "$fixture/shared/.envrc"
  ln -s -- ../shared/.envrc "$fixture/surviving/.envrc"
  cp -- "$fixture/shared/.envrc" "$fixture/backups/redundant"
  printf '%s\n' 'DEMO=unique' > "$fixture/backups/unique"

  owner=$(realpath -e -- "$fixture/surviving/.envrc")
  test "$owner" = "$fixture/shared/.envrc"
  status=0
  cmp -s -- "$fixture/backups/redundant" "$fixture/primary/.envrc" || status=$?
  test "$status" -eq 1

  cmp -s -- "$fixture/backups/redundant" "$owner"
  status=0
  cmp -s -- "$fixture/backups/unique" "$owner" || status=$?
  test "$status" -eq 1

  rm -- "$fixture/backups/redundant"
  test ! -e "$fixture/backups/redundant"
  test -L "$fixture/surviving/.envrc"
  cmp -s -- "$fixture/surviving/.envrc" <(printf '%s\n' 'DEMO=shared')
  cmp -s -- "$fixture/backups/unique" <(printf '%s\n' 'DEMO=unique')
)
```

## Finish and Verify Disposal

After successful repair, rerun the retirement checkpoint with the same verified delivery and disposition arguments. It revalidates the target and permissions, removes the worktree as the ordinary user, and verifies both the path and Git registration are gone. Reconcile exact topic refs only after the use and history checks pass. If the directory lingers without registration, use [Handle an Unregistered Leftover](wrap-up-workflow.md#handle-an-unregistered-leftover), not a new ownership repair request.

For each resource, including any cleanup-created backup, verify and report removed, already absent, or retained with the reason and next safe action. Check that any retained configuration owner still exists before considering its backup resolved. A successful shutdown, merge, or preview is not proof of cleanup. Preserve resources needed by another session or by release or source review.
