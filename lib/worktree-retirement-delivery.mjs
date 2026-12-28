import { rmdirSync } from "node:fs"
import { dirname } from "node:path"
import {
  isExactPath,
  matchingRegistration,
  readGit,
  readWorktrees,
  retireMergedWorktree,
  runGit,
  statIfPresent,
  worktreeContainer,
} from "./worktree-retirement-removal.mjs"
import { retirementRecovery } from "./worktree-retirement-recovery.mjs"
import {
  checkHandoff,
  checkLocalConsumers,
  checkWorktreeContents,
} from "./worktree-retirement-safety.mjs"

export async function runDeliveryRetirement(
  primary,
  options,
  tracker,
  { removeWorktree = retireMergedWorktree } = {}
) {
  const { branch, base, head, target, pr, mode } = options
  const root = worktreeContainer(primary)
  const topicRef = checkedBranchRef(primary, branch)
  const baseRef = checkedBranchRef(primary, base)
  if (branch === base) throw new Error("The task branch must differ from the delivery base.")
  if (!isExactPath(target) || dirname(target) !== root) {
    throw new Error(
      "The task worktree must be an exact direct child of the primary checkout’s sibling worktree root."
    )
  }

  const report = {
    pr,
    merge: { state: "unconfirmed" },
    worktree: disposition(target),
    localBranch: disposition(branch),
    remoteBranch: disposition(`origin/${branch}`),
    container: disposition(root),
  }
  let blockingReason

  try {
    let pull = tracker.pull(pr)
    checkPullIdentity(pull, tracker.repository, options)
    if (mode === "merge" && pull.state === "open" && !pull.merged) {
      const mergeError = tracker.merge(options)
      pull = tracker.pull(pr)
      checkPullIdentity(pull, tracker.repository, options)
      report.merge.state = pull.state
      if (!pull.merged && mergeError) throw new Error(mergeError)
    }

    if (!pull.merged) {
      report.merge.state = pull.state
      throw new Error(
        "The PR is not confirmed merged; a queued or open PR cannot authorize retirement."
      )
    }
    if (!isObjectId(pull.merge_commit_sha))
      throw new Error("The merged PR has no verified merge commit.")
    report.merge = { state: "merged", commit: pull.merge_commit_sha, base, head }

    if (mode === "inspect") {
      inspectRetirement(primary, options, topicRef, baseRef, report)
      return report
    }

    if (mode === "retire-local-topic") {
      retireLocalTopic(primary, options, topicRef, baseRef, report)
      determineRetainedDispositions(
        primary,
        target,
        topicRef,
        report,
        "Not changed by local topic retirement."
      )
      return report
    }

    if (options.retain) throw new Error(options.retain)
    if (!options.disposable)
      throw new Error("Task ownership, dependent consumers, and disposability were not confirmed.")
    checkHandoff(primary, { ...options, root })

    if (topicRef === remoteDefaultRef(primary))
      throw new Error("The task topic is origin’s protected default branch.")

    const remoteBase = remoteHead(primary, baseRef)
    if (!remoteBase) throw new Error("The intended delivery base is absent on origin.")
    readGit(primary, [
      "fetch",
      "--no-tags",
      "--no-recurse-submodules",
      "--no-write-fetch-head",
      "--refmap=",
      "origin",
      remoteBase,
    ])
    if (!isAncestor(primary, pull.merge_commit_sha, remoteBase)) {
      throw new Error("The observed PR merge commit is not in the freshly fetched delivery branch.")
    }

    const localHead = readLocalHead(primary, topicRef)
    if (localHead && localHead !== head)
      throw new Error("The local topic has moved from the exact merged PR head.")
    const registration = matchingRegistration(primary, target)
    const targetPresent = Boolean(statIfPresent(target))
    if (
      registration &&
      (!localHead ||
        !registration.fields.includes(`branch ${topicRef}`) ||
        !registration.fields.includes(`HEAD ${head}`))
    ) {
      throw new Error("The checkout is not exactly registered at the merged task branch and head.")
    }

    if (!registration && targetPresent && (mode !== "closeout" || !localHead)) {
      throw new Error(
        "Use closeout with the exact local topic to recover an unregistered checkout."
      )
    }

    const equivalence = localHead
      ? accountForLocalTopic(primary, head, remoteBase, pull.merge_commit_sha)
      : null
    synchronizePrimary(primary, baseRef, remoteBase)
    const recovery = retirementRecovery(primary, options, tracker.repository, pull.merge_commit_sha)
    if (registration) {
      const result = await removeWorktree(target, {
        primary,
        checkDisposable() {
          checkLocalConsumers(target)
          checkHandoff(primary, { ...options, root })
          return checkWorktreeContents(primary, options)
        },
        beforeRemove: recovery.record,
      })
      if (result.result !== "removed")
        throw new Error(`Git worktree removal did not complete: ${result.result}.`)
      report.worktree.status = "removed"
    } else if (targetPresent) {
      recovery.removeLeftover()
      report.worktree.status = "removed"
    } else {
      report.worktree.status = "already absent"
    }

    recovery.clear()
    reconcileContainer(primary, root, report.container)
    reconcileLocalBranch(primary, topicRef, head, equivalence, report.localBranch)
    reconcileRemoteBranch(primary, topicRef, head, report.remoteBranch)
  } catch (error) {
    blockingReason = error.message
  }

  if (blockingReason) {
    report.reason = blockingReason
    determineRetainedDispositions(primary, target, topicRef, report, blockingReason)
    if (mode === "inspect") {
      report.inspection = { state: "unverified", reason: blockingReason }
      return report
    }
    if (mode === "retire-local-topic") return report
  }
  if (report.merge.state === "merged") {
    report.missed = discoverMissedRetirements(primary, target, tracker)
  }
  return report
}

function inspectRetirement(primary, { target, pr, branch, base, head }, topicRef, baseRef, report) {
  const registration = matchingRegistration(primary, target)
  const targetStat = statIfPresent(target)
  const localHead = readLocalHead(primary, topicRef)
  const remoteTopic = remoteHead(primary, topicRef)

  if (!registration && !targetStat) report.worktree.status = "already absent"
  if (!localHead) report.localBranch.status = "already absent"
  if (!remoteTopic) report.remoteBranch.status = "already absent"
  if (!statIfPresent(report.container.resource)) report.container.status = "already absent"
  else report.container.reason = "The shared worktree container is not removed by inspection."

  const taskResources = [report.worktree, report.localBranch, report.remoteBranch]
  if (taskResources.every(({ status }) => status === "already absent")) {
    report.inspection = { state: "already absent" }
    return
  }

  const remoteBase = remoteHead(primary, baseRef)
  if (!remoteBase) throw new Error("The intended delivery base is absent on origin.")
  const isDetached = registration?.fields.includes("detached")
  const verifiedDetached =
    isDetached && targetStat?.isDirectory() && registration.fields.includes(`HEAD ${head}`)
  if (!isAncestor(primary, report.merge.commit, remoteBase, { localOnly: true })) {
    const reason =
      "Historical merge is not in the current origin base. Preserve the exact topic and establish a separate disposition for its history; do not force-delete it."
    report.inspection = { state: "retained", reason }
  } else if (verifiedDetached) {
    report.inspection = {
      state: "pending standalone retirement",
      reason:
        "The detached checkout is at the exact merged PR head. Before standalone removal, recheck its identity and verify ownership, local contents, consumers, review needs, and any Compose cleanup. Reconcile topic refs separately.",
      nextCommand: ["retire-merged-worktree", target],
    }
    inspectLocalTopic(
      primary,
      { target, pr, branch, base, head },
      topicRef,
      localHead,
      remoteBase,
      report.localBranch
    )
    if (remoteTopic) {
      report.remoteBranch.reason =
        remoteTopic === head
          ? "The remote topic is at the exact merged PR head; reconcile it separately."
          : "The remote topic differs from the merged PR head; retain it."
    }
  } else if (!registration && !targetStat && localHead && localHead !== head) {
    inspectLocalTopic(
      primary,
      { target, pr, branch, base, head },
      topicRef,
      localHead,
      remoteBase,
      report.localBranch
    )
    report.inspection = { state: "retained", reason: report.localBranch.reason }
    if (remoteTopic) report.remoteBranch.reason = "Reconcile the remote topic separately."
  } else if (
    (localHead && localHead !== head) ||
    (remoteTopic && remoteTopic !== head) ||
    (!registration &&
      readWorktrees(primary).some(({ fields }) => fields.includes(`branch ${topicRef}`))) ||
    (registration &&
      (!targetStat?.isDirectory() ||
        !registration.fields.includes(`HEAD ${head}`) ||
        (!isDetached &&
          (localHead !== head || !registration.fields.includes(`branch ${topicRef}`))))) ||
    topicRef === remoteDefaultRef(primary)
  ) {
    report.inspection = {
      state: "retained",
      reason:
        "A checkout or topic does not match the exact merged delivery or is the origin default. Resolve its ownership and identity before closeout.",
    }
  } else {
    report.inspection = {
      state: "pending closeout",
      reason:
        "Run exact closeout only after confirming ownership, review, contents, and any Compose cleanup.",
      nextCommand: [
        "retire-merged-worktree",
        "closeout",
        target,
        "--pr",
        String(pr),
        "--branch",
        branch,
        "--base",
        base,
        "--head",
        head,
      ],
    }
  }

  for (const resource of taskResources) {
    if (resource.status === "retained" && !resource.reason)
      resource.reason = report.inspection.reason
  }
}

function inspectLocalTopic(
  primary,
  { target, pr, branch, base, head },
  ref,
  localHead,
  delivery,
  report
) {
  if (!localHead) return

  try {
    report.equivalence = checkLocalTopic(primary, ref, localHead, delivery)
  } catch (error) {
    report.reason = error.message
    return
  }
  report.reason =
    "The local topic is unchecked out and its changes are accounted for in the delivery history."
  report.nextCommand = [
    "retire-merged-worktree",
    "retire-local-topic",
    target,
    "--pr",
    String(pr),
    "--branch",
    branch,
    "--base",
    base,
    "--head",
    head,
    "--local-head",
    localHead,
    "--disposable",
  ]
}

function retireLocalTopic(primary, { localHead, disposable }, ref, baseRef, report) {
  if (!disposable || !isObjectId(localHead)) {
    throw new Error("Use the inspected local tip and confirm the local topic is disposable.")
  }

  const current = readLocalHead(primary, ref)
  if (!current) {
    report.localBranch.status = "already absent"
    return
  }
  if (current !== localHead) throw new Error("The local topic tip has changed since inspection.")

  const delivery = remoteHead(primary, baseRef)
  if (!delivery || !isAncestor(primary, report.merge.commit, delivery, { localOnly: true })) {
    throw new Error("The observed PR merge is not verified in the current origin base.")
  }
  const equivalence = checkLocalTopic(primary, ref, localHead, delivery)
  // Pin the deletion to the inspected tip; a concurrent ref update must not delete new work.
  readGit(primary, ["update-ref", "--no-deref", "-d", ref, localHead])
  if (readLocalHead(primary, ref)) throw new Error("The local topic remains after deletion.")
  report.localBranch.status = "removed"
  report.localBranch.equivalence = equivalence
}

function checkLocalTopic(primary, ref, head, delivery) {
  if (ref === remoteDefaultRef(primary)) {
    throw new Error("The local topic is origin’s protected default branch.")
  }
  const symbolic = runGit(primary, ["symbolic-ref", "--quiet", "--no-recurse", ref])
  if (symbolic.error || symbolic.status !== 1 || symbolic.stderr) {
    throw new Error("The local topic is not verified as a direct branch ref.")
  }
  if (readWorktrees(primary).some(({ fields }) => fields.includes(`branch ${ref}`))) {
    throw new Error("The local topic is still checked out by a registered worktree.")
  }
  if (isAncestor(primary, head, delivery, { localOnly: true })) return "ancestry"

  const outgoing = `${delivery}..${head}`
  const count = Number(readGit(primary, ["--no-lazy-fetch", "rev-list", "--count", outgoing]))
  const localPatches = retirementPatchIds(primary, outgoing)
  // Merges and empty commits have no patch ID here. Keep them rather than treating them as delivered.
  if (count > 0 && localPatches.length === count) {
    const deliveredCounts = new Map()
    for (const patch of retirementPatchIds(primary, `${head}..${delivery}`)) {
      deliveredCounts.set(patch, (deliveredCounts.get(patch) ?? 0) + 1)
    }
    if (
      localPatches.every((patch) => {
        const remaining = deliveredCounts.get(patch) ?? 0
        if (remaining === 0) return false
        deliveredCounts.set(patch, remaining - 1)
        return true
      })
    )
      return "rebase patch equivalence"
  }
  throw new Error(
    "The local topic contains commits without verified ancestry or exact patch equivalence."
  )
}

function retirementPatchIds(primary, range) {
  const patches = readGit(primary, [
    "--no-lazy-fetch",
    "log",
    "--format=commit %H",
    "--no-show-signature",
    "--no-notes",
    "--no-decorate",
    "--no-merges",
    "--patch",
    "--unified=3",
    "--no-ext-diff",
    "--no-textconv",
    "--no-renames",
    "--no-color",
    "--binary",
    // Include exact gitlink changes regardless of the caller's diff display settings.
    "--ignore-submodules=none",
    "--submodule=short",
    range,
    "--",
  ])
  // Whitespace can be application behavior; do not use Git cherry's whitespace-insensitive match.
  return readGit(primary, ["patch-id", "--verbatim"], patches)
    .trimEnd()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" ")[0])
}

const missedPullLimit = 100

export function discoverMissedRetirements(primary, target, tracker) {
  const root = worktreeContainer(primary)
  try {
    const linked = readWorktrees(primary)
      .slice(1)
      .filter(
        (entry) => entry.path !== target && isExactPath(entry.path) && dirname(entry.path) === root
      )
    if (linked.length === 0) return { candidates: [] }

    const pulls = tracker.recentMergedPulls(missedPullLimit)
    const candidates = linked.flatMap(({ path, fields }) => {
      const branch = fields.find((field) => field.startsWith("branch refs/heads/"))?.slice(18)
      if (!branch) return []
      const matches = pulls.filter(
        (pull) => pull.isCrossRepository === false && pull.headRefName === branch
      )
      if (matches.length === 0) return []

      const exactHead = matches.filter((pull) => fields.includes(`HEAD ${pull.headRefOid}`))
      const [match] = exactHead
      if (exactHead.length !== 1) {
        return [
          {
            path,
            branch,
            status: "retained",
            reason: "Merged PR match is ambiguous or the local head differs.",
          },
        ]
      }

      return [
        {
          path,
          branch,
          pr: match.number,
          base: match.baseRefName,
          head: match.headRefOid,
          status: "retained",
          reason: "Earlier delivery candidate; verify ownership and data before exact closeout.",
        },
      ]
    })
    return { scannedRecentMergedPulls: pulls.length, limit: missedPullLimit, candidates }
  } catch (error) {
    return { reason: `Missed-retirement inventory unavailable: ${error.message}` }
  }
}

export function isObjectId(value) {
  return typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(value)
}

function disposition(resource) {
  return { resource, status: "retained" }
}

function checkedBranchRef(primary, branch) {
  const ref = `refs/heads/${branch}`
  if (
    branch.startsWith("-") ||
    readGit(primary, ["check-ref-format", "--normalize", ref]).trimEnd() !== ref
  ) {
    throw new Error("Use exact task and base branch names, not branch expressions.")
  }
  return ref
}

function checkPullIdentity(pull, repository, { pr, base, branch, head }) {
  if (
    pull.number !== pr ||
    pull.base?.repo?.full_name?.toLowerCase() !== repository ||
    pull.head?.repo?.full_name?.toLowerCase() !== repository ||
    pull.base.ref !== base ||
    pull.head.ref !== branch ||
    pull.head.sha !== head
  ) {
    throw new Error(
      "Live PR repository, number, base, branch, or head differs from the specified delivery."
    )
  }
}

function remoteDefaultRef(primary) {
  const output = readGit(primary, ["ls-remote", "--symref", "origin", "HEAD"])
  const symbolicHead = /^ref: (refs\/heads\/[^\t\n]+)\tHEAD$/mu.exec(output)?.[1]
  if (!symbolicHead)
    throw new Error("Cannot identify origin’s default branch; branch cleanup is unsafe.")
  return symbolicHead
}

function synchronizePrimary(primary, baseRef, remoteBase) {
  const checkedOut = readGit(primary, ["symbolic-ref", "HEAD"]).trimEnd()
  if (checkedOut !== baseRef) {
    throw new Error(
      "The surviving checkout is not on the intended base; it was not switched automatically."
    )
  }
  const localBase = readLocalHead(primary, baseRef)
  if (localBase === remoteBase) return
  if (!localBase || !isAncestor(primary, localBase, remoteBase)) {
    throw new Error(
      "The primary base is not safely fast-forwardable; local commits were preserved."
    )
  }
  if (
    readGit(primary, [
      "-c",
      "core.fsmonitor=false",
      "status",
      "--porcelain=v1",
      "--untracked-files=all",
    ])
  ) {
    throw new Error(
      "The primary needs a fast-forward but has local changes; it was left untouched."
    )
  }

  const sync = runGit(primary, [
    "merge",
    "--ff-only",
    "--no-autostash",
    "--no-overwrite-ignore",
    remoteBase,
  ])
  if (sync.error || sync.status !== 0 || readLocalHead(primary, baseRef) !== remoteBase) {
    throw new Error("The primary base could not fast-forward without overwriting local data.")
  }
}

function remoteHead(primary, ref) {
  const output = readGit(primary, ["ls-remote", "--refs", "origin", ref]).trimEnd()
  if (!output) return null

  const [head, returnedRef] = output.split("\t")
  if (!isObjectId(head) || returnedRef !== ref)
    throw new Error("Origin did not report the exact requested ref.")
  return head
}

function readLocalHead(primary, ref) {
  const result = runGit(primary, ["rev-parse", "--verify", "--quiet", ref])
  if (!result.error && result.status === 1 && !result.stderr) return null
  const head = result.stdout?.trimEnd()
  if (result.error || result.status !== 0 || result.stderr || !isObjectId(head)) {
    throw new Error("Cannot verify the exact local topic ref.")
  }
  return head
}

function isAncestor(primary, head, base, { localOnly = false } = {}) {
  const args = ["merge-base", "--is-ancestor", head, base]
  if (localOnly) args.unshift("--no-lazy-fetch")

  const result = runGit(primary, args)
  const incompleteHistory =
    localOnly &&
    result.status === 1 &&
    readGit(primary, ["rev-parse", "--is-shallow-repository"]).trimEnd() === "true"
  if (result.error || ![0, 1].includes(result.status) || result.stderr || incompleteHistory) {
    if (localOnly) {
      throw new Error(
        "Cannot establish ancestry against the current origin base from local objects. Fetch the exact delivery history and retry inspection."
      )
    }

    throw new Error("Cannot establish ancestry against the freshly fetched delivery branch.")
  }
  return result.status === 0
}

function accountForLocalTopic(primary, head, delivery, mergeCommit) {
  if (isAncestor(primary, head, delivery)) return "ancestry"

  const cherry = readGit(primary, ["cherry", delivery, head]).trimEnd()
  if (cherry && cherry.split("\n").every((line) => line.startsWith("- ")))
    return "rebase patch equivalence"

  const mergeParent = readGit(primary, ["rev-parse", `${mergeCommit}^1`]).trimEnd()
  const topicBase = readGit(primary, ["merge-base", mergeParent, head]).trimEnd()
  const diff = ["diff", "--no-ext-diff", "--no-textconv", "--binary", "--no-renames", "--no-color"]
  const topicPatch = readGit(primary, [...diff, topicBase, head, "--"])
  if (topicPatch && topicPatch === readGit(primary, [...diff, mergeParent, mergeCommit, "--"])) {
    return "squash diff equivalence"
  }

  throw new Error(
    "The exact local topic contains changes without verified ancestry or patch equivalence."
  )
}

function reconcileLocalBranch(primary, ref, head, equivalence, report) {
  const current = readLocalHead(primary, ref)
  if (!current) {
    report.status = "already absent"
    return
  }
  if (current !== head || !equivalence)
    throw new Error("The local topic changed since delivery was checked.")
  if (readWorktrees(primary).some(({ fields }) => fields.includes(`branch ${ref}`))) {
    throw new Error("The exact topic is still checked out by a registered worktree.")
  }

  const safe = runGit(primary, ["branch", "-d", "--", report.resource])
  if (safe.error || safe.signal) throw new Error("Safe local branch deletion could not complete.")
  if (safe.status !== 0) {
    if (
      !/^error: [^\n]+ is not fully merged\.?$/mu.test(safe.stderr) ||
      readLocalHead(primary, ref) !== head
    ) {
      throw new Error(
        "Git did not limit its refusal to merge metadata; the local branch was retained."
      )
    }

    readGit(primary, ["branch", "-D", "--", report.resource])
  }

  if (readLocalHead(primary, ref))
    throw new Error("The exact local topic remains after branch deletion.")
  report.status = "removed"
  report.equivalence = equivalence
}

function reconcileRemoteBranch(primary, ref, head, report) {
  const remote = remoteHead(primary, ref)
  if (!remote) {
    report.status = "already absent"
    return
  }
  if (remote !== head)
    throw new Error("The exact remote topic has an unexpected head; it was not deleted.")

  const push = runGit(primary, [
    "push",
    "--no-follow-tags",
    "--recurse-submodules=no",
    `--force-with-lease=${ref}:${head}`,
    "origin",
    `:${ref}`,
  ])
  const after = remoteHead(primary, ref)
  if (after)
    throw new Error(
      "The exact remote topic remains after scoped deletion; check remote permissions or a concurrent update."
    )
  report.status = push.status === 0 ? "removed" : "already absent"
}

function reconcileContainer(primary, root, report) {
  if (!statIfPresent(root)) {
    report.status = "already absent"
    return
  }
  if (
    !statIfPresent(root).isDirectory() ||
    readWorktrees(primary).some(({ path }) => path.startsWith(`${root}/`))
  ) {
    report.reason = "The container has registered worktrees or is not a plain directory."
    return
  }

  try {
    rmdirSync(root)
    if (statIfPresent(root)) {
      report.reason = "The container was recreated during closeout."
      return
    }
    report.status = "removed"
  } catch (error) {
    if (error.code === "ENOENT") report.status = "already absent"
    else if (["ENOTEMPTY", "EEXIST"].includes(error.code))
      report.reason = "The container has remaining contents."
    else report.reason = `Could not remove the empty container (${error.code}).`
  }
}

function determineRetainedDispositions(primary, target, topicRef, report, reason) {
  for (const [resource, absent] of [
    [report.worktree, () => !statIfPresent(target) && !matchingRegistration(primary, target)],
    [report.localBranch, () => !readLocalHead(primary, topicRef)],
    [report.remoteBranch, () => !remoteHead(primary, topicRef)],
    [report.container, () => !statIfPresent(report.container.resource)],
  ]) {
    if (resource.status !== "retained" || resource.reason) continue
    try {
      if (absent()) resource.status = "already absent"
      else resource.reason = reason
    } catch {
      resource.reason = `${reason} Final state could not be verified.`
    }
  }
}
