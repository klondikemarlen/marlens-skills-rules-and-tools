import { spawnSync } from "node:child_process"
import {
  accessSync,
  closeSync,
  constants,
  fstatSync,
  openSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs"
import { userInfo } from "node:os"
import { dirname, relative } from "node:path"
import process from "node:process"

import { findOwnershipBlockers, repairDirectoryOwnership } from "./worktree-ownership-repair.mjs"
import {
  assertNoMounts,
  assertUnlocked,
  directoryChain,
  isExactPath,
  matchingRegistration,
  primaryCheckout,
  readGit,
  readWorktrees,
  sameDirectory,
  statIfPresent,
  worktreeContainer,
} from "./worktree-retirement-removal.mjs"
import {
  checkLocalConsumers,
  isComposePath,
  isGeneratedPath,
} from "./worktree-retirement-safety.mjs"

export async function cleanupWorktreeArtifact(target, { mode, disposable, composeClean }) {
  const home = realpathSync(userInfo().homedir)
  if (!isExactPath(target) || !target.startsWith(`${home}/`)) {
    throw new Error("Select an exact artifact directory strictly below your home.")
  }
  if (mode !== "inspect-artifact" && !disposable) {
    throw new Error(
      "Confirm disposal of this exact artifact with --disposable before repair or removal."
    )
  }

  const primary = primaryCheckout()
  const [, ...linked] = readWorktrees(primary)
  const owners = linked.filter(({ path }) => target.startsWith(`${path}/`))
  if (owners.length !== 1 || dirname(owners[0].path) !== worktreeContainer(primary)) {
    throw new Error(
      "Select a child of one registered task worktree, never the primary or an entire worktree."
    )
  }

  const [registration] = owners
  const worktree = registration.path
  const artifact = relative(worktree, target)
  if (
    !isGeneratedPath(artifact) ||
    linked.some(({ path }) => path === target || path.startsWith(`${target}/`))
  ) {
    throw new Error(
      "Select one generated artifact, with no worktree registrations at or below the target."
    )
  }

  assertUnlocked(registration)
  const parent = dirname(target)
  const parentChain = directoryChain(parent, true)
  if (readGit(parent, ["rev-parse", "--show-toplevel"]).slice(0, -1) !== worktree) {
    throw new Error("The artifact parent does not belong to the selected worktree.")
  }
  if (!statIfPresent(target)) return { target, result: "already-absent" }

  const targetChain = directoryChain(target, true)
  const targetFd = openSync(
    target,
    constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW
  )
  try {
    const pinned = fstatSync(targetFd, { bigint: true })
    function revalidate() {
      assertNoMounts(worktree)
      if (
        directoryChain(parent, true) !== parentChain ||
        directoryChain(target, true) !== targetChain ||
        !sameDirectory(pinned, statIfPresent(target)) ||
        matchingRegistration(primary, worktree)?.raw !== registration.raw
      ) {
        throw new Error("The registered artifact identity changed. Removal has not started.")
      }
      checkArtifactContents(worktree, artifact, target, composeClean)
      checkLocalConsumers(worktree)
    }

    revalidate()
    const blockers = findArtifactBlockers(target)
    if (mode === "inspect-artifact")
      return { target, result: blockers.length ? "needs-repair" : "removable", blockers }
    if (mode === "repair-artifact-ownership") {
      if (!blockers.length) return { target, result: "already-writable" }

      await repairDirectoryOwnership({ target, targetFd, blockers, revalidate, label: "Artifact" })
      revalidate()
      if (findArtifactBlockers(target).length)
        throw new Error("Ownership still prevents removal; the artifact was kept.")

      return { target, result: "ownership-repaired" }
    }
    if (blockers.length) {
      throw new Error(
        `Ownership blocks removal of ${blockers.map((path) => JSON.stringify(path)).join(", ")}. ` +
          "Removal has not started. Run repair-artifact-ownership in your own terminal."
      )
    }

    revalidate()
    rmSync(target, { recursive: true })
    if (statIfPresent(target)) throw new Error("Removal did not leave the artifact absent.")
    if (matchingRegistration(primary, worktree)?.raw !== registration.raw) {
      throw new Error("The artifact was removed, but the owning worktree registration changed.")
    }

    return { target, result: "removed" }
  } finally {
    closeSync(targetFd)
  }
}

function findArtifactBlockers(target) {
  // An empty directory can be unlinked from its writable parent without writing into it.
  return findOwnershipBlockers(target).filter((directory) => readdirSync(directory).length > 0)
}

function checkArtifactContents(worktree, artifact, target, composeClean) {
  if (!composeClean && readGit(worktree, ["ls-files", "-z"]).split("\0").some(isComposePath)) {
    throw new Error(
      "Verify scoped Compose shutdown and protected resources before continuing; then use --compose-clean."
    )
  }
  const pathspec = `:(literal)${artifact}`
  const index = readGit(worktree, ["ls-files", "-z", "--", pathspec])
  const status = readGit(worktree, [
    "-c",
    "core.fsmonitor=false",
    "status",
    "--porcelain=v1",
    "-z",
    "--untracked-files=all",
    "--ignored=matching",
    "--ignore-submodules=none",
    "--",
    pathspec,
  ])
  if (index || status !== `!! ${artifact}/\0`) {
    throw new Error(
      "The exact artifact is not exclusively ignored; preserve tracked, staged, or untracked files."
    )
  }

  const markers = spawnSync(
    "/usr/bin/find",
    ["-P", target, "-xdev", "-name", ".git", "-print", "-quit"],
    {
      encoding: "utf8",
    }
  )
  if (markers.error) throw markers.error
  if (markers.status !== 0 || markers.stderr || markers.stdout) {
    throw new Error("Cannot exclude nested Git data or unreadable contents; keep the artifact.")
  }

  const parent = dirname(target)
  const parentStat = statIfPresent(parent)
  const targetStat = statIfPresent(target)
  const user = BigInt(process.geteuid())
  if (parentStat.mode & 0o1000n && parentStat.uid !== user && targetStat.uid !== user) {
    throw new Error("The sticky parent blocks removal; repair outside the artifact is not allowed.")
  }
  accessSync(parent, constants.W_OK | constants.X_OK)
}
