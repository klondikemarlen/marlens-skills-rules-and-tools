import assert from "node:assert/strict"
import { execFileSync, spawn, spawnSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import { once } from "node:events"
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import process from "node:process"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { runDeliveryRetirement } from "../../lib/worktree-retirement-delivery.mjs"
import { retireMergedWorktree } from "../../lib/worktree-retirement-removal.mjs"

const skip = process.platform !== "linux" || process.getuid() === 0
const repository = "fixture/delivery"
const command = fileURLToPath(new URL("../../bin/retire-merged-worktree", import.meta.url))

function createDelivery(t, { files = {}, startOpen = false } = {}) {
  const sandbox = mkdtempSync(join(realpathSync(homedir()), ".worktree-delivery-test-"))
  t.after(() => rmSync(sandbox, { force: true, recursive: true }))
  const primary = join(sandbox, "project")
  const origin = join(sandbox, "origin.git")
  const root = join(sandbox, "project-worktrees")
  const target = join(root, "issue-current")
  mkdirSync(primary)
  const git = (cwd, ...args) =>
    execFileSync("/usr/bin/git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" },
    }).trimEnd()

  git(primary, "init", "--initial-branch=main", "--template=")
  git(sandbox, "init", "--bare", "--initial-branch=main", "--template=", origin)
  git(primary, "config", "user.email", "retirement@example.com")
  git(primary, "config", "user.name", "Retirement Fixture")
  git(primary, "config", "commit.gpgSign", "false")
  git(primary, "config", "core.hooksPath", "/dev/null")
  git(primary, "remote", "add", "origin", origin)
  writeFileSync(join(primary, ".gitignore"), ".envrc\n.env.local\nnode_modules/\nprivate/\n")
  for (const [name, content] of Object.entries(files)) writeFileSync(join(primary, name), content)
  git(primary, "add", ".")
  git(primary, "commit", "-m", "Base")
  git(primary, "push", "origin", "main")
  const baseHead = git(primary, "rev-parse", "HEAD")

  git(primary, "worktree", "add", "-b", "issue-current", target)
  function commitChange(name) {
    writeFileSync(join(target, name), `${name}\n`)
    git(target, "add", name)
    git(target, "commit", "-m", `Add ${name}`)
    return git(target, "rev-parse", "HEAD")
  }
  const head = commitChange("one.txt")
  git(target, "push", "origin", "HEAD:refs/heads/issue-current")

  const options = {
    mode: startOpen ? "merge" : "closeout",
    target,
    pr: 14,
    branch: "issue-current",
    base: "main",
    head,
    disposable: true,
    sourceReviewed: true,
    generated: new Set(),
  }
  const pulls = new Map()
  function setPull(pr, branch, topicHead, mergeCommit) {
    pulls.set(pr, {
      number: pr,
      state: mergeCommit ? "closed" : "open",
      merged: Boolean(mergeCommit),
      merge_commit_sha: mergeCommit,
      base: { ref: "main", repo: { full_name: repository } },
      head: { ref: branch, sha: topicHead, repo: { full_name: repository } },
    })
  }
  function deliver(topicHead = head, mergeCommit = topicHead) {
    git(primary, "push", "origin", `${mergeCommit}:refs/heads/main`)
    setPull(14, "issue-current", topicHead, mergeCommit)
  }
  if (startOpen) setPull(14, "issue-current", head, null)
  else deliver()

  const tracker = {
    repository,
    pull(number) {
      return pulls.get(number)
    },
    merge() {
      deliver()
      return null
    },
    recentMergedPulls(limit) {
      return [...pulls.values()]
        .filter((pull) => pull.merged)
        .slice(0, limit)
        .map((pull) => ({
          number: pull.number,
          baseRefName: pull.base.ref,
          headRefName: pull.head.ref,
          headRefOid: pull.head.sha,
          isCrossRepository: false,
        }))
    },
  }
  return {
    primary,
    origin,
    root,
    target,
    sandbox,
    head,
    baseHead,
    git,
    commitChange,
    deliver,
    setPull,
    tracker,
    run(overrides, dependencies) {
      return runDeliveryRetirement(primary, { ...options, ...overrides }, tracker, dependencies)
    },
  }
}

async function leaveRetirementOrphan(fixture) {
  const artifact = join(fixture.target, "node_modules")
  const payload = join(artifact, "fixture.txt")
  mkdirSync(artifact)
  writeFileSync(payload, "retirement artifact")

  const options = { generated: new Set(["node_modules"]) }
  let first
  try {
    first = await fixture.run(options, {
      removeWorktree(target, hooks) {
        return retireMergedWorktree(target, {
          ...hooks,
          beforeRemove(paths) {
            hooks.beforeRemove(paths)
            chmodSync(artifact, 0o500)
          },
        })
      },
    })
  } finally {
    if (existsSync(artifact)) chmodSync(artifact, 0o700)
  }

  assert.equal(first.worktree.status, "retained")
  assert.doesNotMatch(
    fixture.git(fixture.primary, "worktree", "list", "--porcelain"),
    /issue-current/u
  )
  assert.equal(readFileSync(payload, "utf8"), "retirement artifact")
  return { artifact, options, payload }
}

test(
  "when Git unregisters a recorded checkout but leaves an artifact, closeout removes it after manual repair",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    await leaveRetirementOrphan(fixture)
    const env = connectCliFixture(fixture)
    const sibling = join(fixture.root, "unrelated")
    mkdirSync(sibling)
    const unrelated = join(sibling, "keep.txt")
    writeFileSync(unrelated, "unrelated work")

    // Act
    const result = JSON.parse(
      execFileSync(
        process.execPath,
        [
          command,
          "closeout",
          fixture.target,
          "--pr",
          "14",
          "--branch",
          "issue-current",
          "--base",
          "main",
          "--head",
          fixture.head,
          "--disposable",
          "--source-reviewed",
          "--generated",
          "node_modules",
        ],
        { cwd: fixture.primary, env, encoding: "utf8" }
      )
    )

    // Assert
    assert.equal(result.worktree.status, "removed", result.reason)
    assert.equal(result.localBranch.status, "removed")
    assert.equal(existsSync(fixture.target), false)
    assert.doesNotMatch(
      fixture.git(fixture.primary, "worktree", "list", "--porcelain"),
      /issue-current/u
    )
    assert.equal(readFileSync(unrelated, "utf8"), "unrelated work")
  }
)

test(
  "when an unregistered checkout has no retirement record, closeout retains it",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    fixture.git(fixture.primary, "worktree", "remove", fixture.target)
    mkdirSync(fixture.target, { recursive: true })
    const payload = join(fixture.target, "keep.txt")
    writeFileSync(payload, "unrelated work")

    // Act
    const result = await fixture.run()

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /No private retirement record/u)
    assert.equal(readFileSync(payload, "utf8"), "unrelated work")
  }
)

test(
  "when the original checkout was replaced at the same path, closeout retains the replacement",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const { options } = await leaveRetirementOrphan(fixture)
    renameSync(fixture.target, join(fixture.root, "original"))
    mkdirSync(fixture.target)
    const payload = join(fixture.target, "keep.txt")
    writeFileSync(payload, "replacement work")

    // Act
    const result = await fixture.run(options)

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /no longer matches the recorded retirement identity/u)
    assert.equal(readFileSync(payload, "utf8"), "replacement work")
  }
)

test(
  "when new unverified files appear beside an approved artifact, closeout leaves both in place",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const { options, payload } = await leaveRetirementOrphan(fixture)
    const unexpected = join(fixture.target, "keep.txt")
    writeFileSync(unexpected, "new local work")

    // Act
    const result = await fixture.run(options)

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /Unverified files remain/u)
    assert.equal(readFileSync(payload, "utf8"), "retirement artifact")
    assert.equal(readFileSync(unexpected, "utf8"), "new local work")
  }
)

test(
  "when a tracked leftover is edited, closeout preserves the local bytes",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const { options, payload } = await leaveRetirementOrphan(fixture)
    const tracked = join(fixture.target, "one.txt")
    writeFileSync(tracked, "local edit")

    // Act
    const result = await fixture.run(options)

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /Unverified files remain/u)
    assert.equal(readFileSync(tracked, "utf8"), "local edit")
    assert.equal(readFileSync(payload, "utf8"), "retirement artifact")
  }
)

test(
  "when the retry does not approve a remaining artifact, closeout retains it",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const { payload } = await leaveRetirementOrphan(fixture)

    // Act
    const result = await fixture.run()

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /not reapproved/u)
    assert.equal(readFileSync(payload, "utf8"), "retirement artifact")
  }
)

test(
  "when permissions still block an unregistered checkout, closeout does not begin removal",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const { artifact, options, payload } = await leaveRetirementOrphan(fixture)
    chmodSync(artifact, 0o500)

    // Act
    let result
    try {
      result = await fixture.run(options)
    } finally {
      chmodSync(artifact, 0o700)
    }

    // Assert
    assert.equal(result.worktree.status, "retained")
    assert.match(result.reason, /Ownership still prevents ordinary-user removal/u)
    assert.equal(readFileSync(payload, "utf8"), "retirement artifact")
  }
)

function connectCliFixture(fixture) {
  const { git, primary, sandbox, origin, tracker } = fixture
  const pullFile = join(sandbox, "pull.json")
  const ssh = join(sandbox, "fixture-ssh")
  writeFileSync(pullFile, JSON.stringify(tracker.pull(14)))
  writeFileSync(
    ssh,
    `#!/bin/sh
case "$*" in
  *"git-upload-pack 'fixture/delivery.git'") exec /usr/bin/git upload-pack "$RETIREMENT_TEST_ORIGIN" ;;
  *"git-receive-pack 'fixture/delivery.git'") exec /usr/bin/git receive-pack "$RETIREMENT_TEST_ORIGIN" ;;
  *) exit 42 ;;
esac
`,
    { mode: 0o700 }
  )
  writeFileSync(
    join(sandbox, "gh"),
    `#!/usr/bin/env node
const assert = require("node:assert/strict")
const { execFileSync } = require("node:child_process")
const { readFileSync, writeFileSync } = require("node:fs")
const file = process.env.RETIREMENT_TEST_PULL
const pull = JSON.parse(readFileSync(file, "utf8"))
const args = process.argv.slice(2)
if (args[0] === "api") {
  assert.deepEqual(args, ["api", "--hostname", "github.com", "repos/fixture/delivery/pulls/14"])
  console.log(JSON.stringify(pull))
} else {
  assert.deepEqual(args, [
    "pr", "merge", "14", "--repo", "github.com/fixture/delivery", "--match-head-commit", pull.head.sha, "--merge",
  ])
  execFileSync("/usr/bin/git", ["--git-dir", process.env.RETIREMENT_TEST_ORIGIN, "update-ref", "refs/heads/main", pull.head.sha])
  writeFileSync(file, JSON.stringify({ ...pull, state: "closed", merged: true, merge_commit_sha: pull.head.sha }))
}
`,
    { mode: 0o700 }
  )

  git(primary, "remote", "set-url", "origin", `git@github.com:${repository}.git`)
  git(primary, "config", "core.sshCommand", '"$RETIREMENT_TEST_SSH"')
  git(primary, "config", "ssh.variant", "simple")
  return {
    ...process.env,
    PATH: `${sandbox}:${process.env.PATH}`,
    RETIREMENT_TEST_SSH: ssh,
    RETIREMENT_TEST_ORIGIN: origin,
    RETIREMENT_TEST_PULL: pullFile,
  }
}

function inspectFixture(fixture, head = fixture.head) {
  return runRetirementCli(fixture, [
    "inspect",
    fixture.target,
    "--pr",
    "14",
    "--branch",
    "issue-current",
    "--base",
    "main",
    "--head",
    head,
  ])
}

function runRetirementCli(fixture, args) {
  const env = connectCliFixture(fixture)
  const execution = spawnSync(process.execPath, [command, ...args], {
    cwd: fixture.primary,
    env,
    encoding: "utf8",
  })

  return { exitCode: execution.status, report: JSON.parse(execution.stdout) }
}

test(
  "when a merged checkout is still registered, inspection gives exact next arguments without retiring it",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t)

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 0)
    assert.equal(report.inspection.state, "pending closeout")
    assert.deepEqual(report.inspection.nextCommand, [
      "retire-merged-worktree",
      "closeout",
      fixture.target,
      "--pr",
      "14",
      "--branch",
      "issue-current",
      "--base",
      "main",
      "--head",
      fixture.head,
    ])
    assert.equal(report.worktree.status, "retained")
    assert.match(
      fixture.git(fixture.primary, "worktree", "list", "--porcelain"),
      /branch refs\/heads\/issue-current/u
    )
    assert.equal(fixture.git(fixture.primary, "rev-parse", "HEAD"), fixture.baseHead)
    assert.equal(fixture.git(fixture.origin, "rev-parse", "refs/heads/issue-current"), fixture.head)
  }
)

test(
  "when a merged detached checkout has no topic refs, inspection identifies standalone retirement without changing it",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t)
    fixture.git(fixture.target, "switch", "--detach", fixture.head)
    fixture.git(fixture.primary, "branch", "-D", "issue-current")
    fixture.git(fixture.origin, "update-ref", "-d", "refs/heads/issue-current", fixture.head)

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 0)
    assert.equal(report.inspection.state, "pending standalone retirement")
    assert.deepEqual(report.inspection.nextCommand, ["retire-merged-worktree", fixture.target])
    assert.equal(report.localBranch.status, "already absent")
    assert.equal(report.remoteBranch.status, "already absent")
    assert.equal(report.worktree.status, "retained")
    assert.equal(fixture.git(fixture.target, "rev-parse", "HEAD"), fixture.head)
    assert.match(fixture.git(fixture.primary, "worktree", "list", "--porcelain"), /detached/u)
  }
)

function deliverRebasedDetached(fixture) {
  const { baseHead, git, head, primary, target } = fixture
  git(primary, "commit", "--allow-empty", "-m", "Advance main before rebase")
  const advancedBase = git(primary, "rev-parse", "HEAD")
  git(target, "switch", "--detach", head)
  git(target, "rebase", "--onto", advancedBase, baseHead)
  const rebased = git(target, "rev-parse", "HEAD")
  git(primary, "merge", "--no-ff", "-m", "Merge the rebased topic", rebased)
  fixture.deliver(rebased, git(primary, "rev-parse", "HEAD"))
  return rebased
}

test(
  "when a detached delivery has an equivalent pre-rebase topic, only the local ref is retired",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const delivered = deliverRebasedDetached(fixture)
    const localRef = "refs/heads/issue-current"
    writeFileSync(join(fixture.target, "keep.txt"), "User data\n")

    // Act
    const inspection = inspectFixture(fixture, delivered)
    const headAfterInspection = fixture.git(fixture.primary, "rev-parse", localRef)
    const [, ...args] = inspection.report.localBranch.nextCommand
    const result = runRetirementCli(fixture, args)

    // Assert
    assert.equal(inspection.exitCode, 0)
    assert.equal(headAfterInspection, fixture.head)
    assert.equal(inspection.report.inspection.state, "pending standalone retirement")
    assert.equal(inspection.report.localBranch.equivalence, "rebase patch equivalence")
    assert.equal(result.exitCode, 0, result.report.reason)
    assert.equal(result.report.localBranch.status, "removed")
    assert.equal(fixture.git(fixture.primary, "for-each-ref", localRef), "")
    assert.equal(fixture.git(fixture.origin, "rev-parse", localRef), fixture.head)
    assert.equal(fixture.git(fixture.target, "rev-parse", "HEAD"), delivered)
    assert.match(fixture.git(fixture.primary, "worktree", "list", "--porcelain"), /detached/u)
    assert.equal(readFileSync(join(fixture.target, "keep.txt"), "utf8"), "User data\n")
  }
)

test(
  "when a stale local tip gains a unique commit after inspection, it is kept independently of the checkout",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const delivered = deliverRebasedDetached(fixture)
    const inspection = inspectFixture(fixture, delivered)
    const [, ...args] = inspection.report.localBranch.nextCommand
    const other = join(fixture.root, "temporary-topic")
    fixture.git(fixture.primary, "worktree", "add", other, "issue-current")
    writeFileSync(join(other, "unique.txt"), "Only on the local topic\n")
    fixture.git(other, "add", "unique.txt")
    fixture.git(other, "commit", "-m", "Preserve unique changes")
    const moved = fixture.git(other, "rev-parse", "HEAD")
    fixture.git(fixture.primary, "worktree", "remove", other)

    // Act
    const refused = runRetirementCli(fixture, args)
    const refreshed = inspectFixture(fixture, delivered)

    // Assert
    assert.equal(refused.exitCode, 1)
    assert.match(refused.report.localBranch.reason, /tip has changed/u)
    assert.equal(refreshed.report.inspection.state, "pending standalone retirement")
    assert.equal(refreshed.report.localBranch.nextCommand, undefined)
    assert.match(
      refreshed.report.localBranch.reason,
      /commits without verified ancestry or exact patch equivalence/u
    )
    assert.equal(fixture.git(fixture.primary, "rev-parse", "refs/heads/issue-current"), moved)
  }
)

test(
  "when an equivalent topic is checked out elsewhere after inspection, branch retirement leaves it in use",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const delivered = deliverRebasedDetached(fixture)
    const inspection = inspectFixture(fixture, delivered)
    const [, ...args] = inspection.report.localBranch.nextCommand
    const other = join(fixture.root, "in-use-topic")
    fixture.git(fixture.primary, "worktree", "add", other, "issue-current")

    // Act
    const refused = runRetirementCli(fixture, args)
    const refreshed = inspectFixture(fixture, delivered)

    // Assert
    assert.equal(refused.exitCode, 1)
    assert.match(refused.report.localBranch.reason, /still checked out/u)
    assert.equal(refreshed.report.inspection.state, "pending standalone retirement")
    assert.equal(refreshed.report.localBranch.nextCommand, undefined)
    assert.equal(fixture.git(other, "rev-parse", "HEAD"), fixture.head)
  }
)

test(
  "when an old patch differs from the delivered patch only in whitespace, inspection preserves it",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    fixture.git(fixture.target, "switch", "--detach", fixture.head)
    writeFileSync(join(fixture.target, "one.txt"), " one.txt\n")
    fixture.git(fixture.target, "add", "one.txt")
    fixture.git(fixture.target, "commit", "--amend", "--no-edit")
    const delivered = fixture.git(fixture.target, "rev-parse", "HEAD")
    fixture.deliver(delivered)

    // Act
    const { report } = inspectFixture(fixture, delivered)

    // Assert
    assert.equal(report.inspection.state, "pending standalone retirement")
    assert.match(report.localBranch.reason, /without verified ancestry or exact patch equivalence/u)
    assert.equal(report.localBranch.nextCommand, undefined)
    assert.equal(
      fixture.git(fixture.primary, "rev-parse", "refs/heads/issue-current"),
      fixture.head
    )
  }
)

test(
  "when Git is configured to ignore submodules, a unique gitlink still prevents local topic retirement",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const { primary, target, git, baseHead, head } = fixture
    const gitlink = "vendor/renderer"
    git(primary, "update-index", "--add", "--cacheinfo", `160000,${baseHead},${gitlink}`)
    git(primary, "commit", "-m", "Record the original submodule revision")
    git(target, "rebase", "main")
    const delivered = git(target, "rev-parse", "HEAD")
    git(target, "update-index", "--cacheinfo", `160000,${head},${gitlink}`)
    git(target, "commit", "--amend", "-m", "Deliver the same text with a different submodule")
    const localHead = git(target, "rev-parse", "HEAD")
    git(target, "switch", "--detach", delivered)
    fixture.deliver(delivered)
    git(primary, "config", "diff.ignoreSubmodules", "all")
    git(primary, "config", "diff.submodule", "log")

    // Act
    const inspection = inspectFixture(fixture, delivered)
    const direct = runRetirementCli(fixture, [
      "retire-local-topic",
      target,
      "--pr",
      "14",
      "--branch",
      "issue-current",
      "--base",
      "main",
      "--head",
      delivered,
      "--local-head",
      localHead,
      "--disposable",
    ])

    // Assert
    assert.equal(inspection.report.inspection.state, "pending standalone retirement")
    assert.equal(inspection.report.localBranch.nextCommand, undefined)
    assert.equal(direct.exitCode, 1)
    assert.match(
      direct.report.localBranch.reason,
      /without verified ancestry or exact patch equivalence/u
    )
    assert.equal(git(primary, "rev-parse", "refs/heads/issue-current"), localHead)
    assert.equal(git(target, "rev-parse", "HEAD"), delivered)
  }
)

test(
  "when a detached checkout is not at the exact merged PR head, inspection gives no removal command",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t)
    fixture.git(fixture.target, "switch", "--detach", fixture.baseHead)
    fixture.git(fixture.primary, "branch", "-D", "issue-current")
    fixture.git(fixture.origin, "update-ref", "-d", "refs/heads/issue-current", fixture.head)

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 0)
    assert.equal(report.inspection.state, "retained")
    assert.equal(report.inspection.nextCommand, undefined)
    assert.equal(fixture.git(fixture.target, "rev-parse", "HEAD"), fixture.baseHead)
  }
)

test(
  "when origin rewinds past a historical merge, inspection retains the superseded branch with no closeout command",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t)
    fixture.git(fixture.primary, "worktree", "remove", fixture.target)
    fixture.git(fixture.origin, "update-ref", "refs/heads/main", fixture.baseHead, fixture.head)
    fixture.git(fixture.primary, "update-ref", "refs/heads/backup", fixture.head)

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 0)
    assert.equal(report.inspection.state, "retained")
    assert.match(report.inspection.reason, /Historical merge is not in the current origin base/u)
    assert.equal(report.inspection.nextCommand, undefined)
    assert.equal(report.worktree.status, "already absent")
    assert.equal(report.localBranch.status, "retained")
    assert.equal(
      fixture.git(fixture.primary, "rev-parse", "refs/heads/issue-current"),
      fixture.head
    )
    assert.equal(fixture.git(fixture.primary, "rev-parse", "refs/heads/backup"), fixture.head)
    assert.equal(fixture.git(fixture.origin, "rev-parse", "refs/heads/issue-current"), fixture.head)
  }
)

test(
  "when inspection cannot read the new origin base locally, it reports unverified without fetching",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const unpublishedLocally = fixture.git(
      fixture.origin,
      "-c",
      "user.name=Retirement Fixture",
      "-c",
      "user.email=retirement@example.com",
      "commit-tree",
      `${fixture.head}^{tree}`,
      "-p",
      fixture.head,
      "-m",
      "New delivery"
    )
    fixture.git(fixture.origin, "update-ref", "refs/heads/main", unpublishedLocally, fixture.head)

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 1)
    assert.equal(report.inspection.state, "unverified")
    assert.equal(report.inspection.nextCommand, undefined)
    assert.throws(() => fixture.git(fixture.primary, "cat-file", "-e", unpublishedLocally))
    assert.equal(report.worktree.status, "retained")
  }
)

test(
  "when the exact checkout and topics are already absent, inspection reports no remaining task resources",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    await fixture.run()

    // Act
    const { exitCode, report } = inspectFixture(fixture)

    // Assert
    assert.equal(exitCode, 0)
    assert.deepEqual(report.inspection, { state: "already absent" })
    assert.equal(report.worktree.status, "already absent")
    assert.equal(report.localBranch.status, "already absent")
    assert.equal(report.remoteBranch.status, "already absent")
  }
)

test(
  "when ordinary delivery confirms the pinned merge, it also removes the exact worktree, topic and empty container",
  { skip },
  (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    fixture.git(fixture.primary, "update-ref", "refs/remotes/origin/stale", fixture.baseHead)
    fixture.git(fixture.primary, "branch", "--set-upstream-to=origin/stale", "issue-current")
    writeFileSync(join(fixture.primary, ".env.local"), "task-local environment copy")
    writeFileSync(join(fixture.target, ".env.local"), "task-local environment copy")
    const env = connectCliFixture(fixture)

    // Act
    const result = JSON.parse(
      execFileSync(
        process.execPath,
        [
          command,
          "merge",
          fixture.target,
          "--pr",
          "14",
          "--branch",
          "issue-current",
          "--base",
          "main",
          "--head",
          fixture.head,
          "--disposable",
          "--source-reviewed",
          "--copied",
          ".env.local",
        ],
        { cwd: fixture.primary, env, encoding: "utf8" }
      )
    )

    // Assert
    assert.equal(result.merge.state, "merged")
    assert.equal(result.worktree.status, "removed", result.reason)
    assert.equal(result.localBranch.equivalence, "ancestry")
    assert.equal(result.remoteBranch.status, "removed")
    assert.equal(result.container.status, "removed")
    assert.equal(existsSync(fixture.target), false)
    assert.equal(fixture.git(fixture.primary, "rev-parse", "HEAD"), fixture.head)
    assert.doesNotMatch(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
    assert.equal(fixture.git(fixture.origin, "for-each-ref", "refs/heads/issue-current"), "")
  }
)

test(
  "when the merged delivery is already retired, rerunning closeout reports independently verified absences",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    await fixture.run()

    // Act
    const result = await fixture.run()

    // Assert
    assert.equal(result.worktree.status, "already absent", result.reason)
    assert.equal(result.localBranch.status, "already absent")
    assert.equal(result.remoteBranch.status, "already absent")
    assert.equal(result.container.status, "already absent")
  }
)

test(
  "when a merge remains queued or open, checkout retirement does not run",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    fixture.tracker.merge = () => null

    // Act
    const result = await fixture.run()

    // Assert
    assert.equal(result.merge.state, "open")
    assert.match(result.worktree.reason, /not confirmed merged/u)
    assert.match(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
  }
)

for (const scenario of [
  {
    name: "staged changes",
    prepare(fixture) {
      writeFileSync(join(fixture.target, "one.txt"), "unreleased index edit")
      fixture.git(fixture.target, "add", "one.txt")
    },
    reason: /staged/u,
  },
  {
    name: "unverified ignored data",
    prepare(fixture) {
      mkdirSync(join(fixture.target, "private"))
      writeFileSync(join(fixture.target, "private", "settings"), "private fixture bytes")
    },
    reason: /unique or unverified/u,
  },
  {
    name: "a changed environment copy",
    prepare(fixture) {
      writeFileSync(join(fixture.primary, ".envrc"), "original fixture bytes")
      writeFileSync(join(fixture.target, ".envrc"), "unique fixture bytes")
    },
    reason: /unique or unverified/u,
  },
  {
    name: "unattested generated dependencies",
    prepare(fixture) {
      mkdirSync(join(fixture.target, "node_modules"))
      writeFileSync(join(fixture.target, "node_modules", "dependency"), "possibly modified bytes")
    },
    reason: /unique or unverified/u,
  },
  {
    name: "an undisposed Compose runtime",
    files: { "docker-compose.yml": "services: {}\n" },
    reason: /Compose configuration/u,
  },
  {
    name: "an outstanding Verifier source review",
    options: { sourceReviewed: false },
    reason: /Verifier source review/u,
  },
  {
    name: "a missing Verifier handoff",
    prepare(fixture) {
      return { sourceReviewed: false, handoff: join(fixture.sandbox, "missing.json") }
    },
    reason: /Verifier handoff is unavailable/u,
  },
]) {
  test(
    `when a merged checkout has ${scenario.name}, it stays registered with a reason`,
    { skip },
    async (t) => {
      // Arrange
      const fixture = createDelivery(t, { files: scenario.files })
      const options = scenario.prepare?.(fixture) ?? scenario.options

      // Act
      const result = await fixture.run(options)

      // Assert
      assert.equal(result.worktree.status, "retained")
      assert.match(result.worktree.reason, scenario.reason)
      assert.equal(result.localBranch.status, "retained")
      assert.match(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
    }
  )
}

test(
  "when a local process still uses a merged worktree, retirement retains it",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const processInWorktree = spawn(process.execPath, ["-e", "setInterval(() => {}, 10000)"], {
      cwd: fixture.target,
      stdio: "ignore",
    })
    const stopped = once(processInWorktree, "exit")
    t.after(async () => {
      processInWorktree.kill()
      await stopped
    })
    await once(processInWorktree, "spawn")

    // Act
    const result = await fixture.run()

    // Assert
    assert.match(result.worktree.reason, /Active local process/u)
    assert.match(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
  }
)

test(
  "when generated dependencies and a byte-identical environment copy are verified, they do not block retirement",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    mkdirSync(join(fixture.target, "node_modules"))
    writeFileSync(join(fixture.target, "node_modules", "dependency"), "disposable fixture install")
    writeFileSync(join(fixture.primary, ".envrc"), "disposable fixture copy")
    writeFileSync(join(fixture.target, ".envrc"), "disposable fixture copy")

    // Act
    const result = await fixture.run({ generated: new Set(["node_modules"]) })

    // Assert
    assert.equal(result.worktree.status, "removed", result.reason)
    assert.equal(existsSync(join(fixture.primary, ".envrc")), true)
  }
)

test(
  "when the exact Verifier handoff source is pinned outside the tree, retirement preserves the handoff",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const handoff = join(fixture.sandbox, "handoff.json")
    const id = randomUUID()
    const pin = `refs/omp-verifier/deliveries/${id}`
    fixture.git(fixture.primary, "update-ref", pin, fixture.head)
    writeFileSync(
      handoff,
      JSON.stringify({
        id,
        status: "PREPARED",
        originalRoot: fixture.target,
        tipCommit: fixture.head,
        commonDirectory: join(fixture.primary, ".git"),
      }),
      { mode: 0o600 }
    )

    // Act
    const result = await fixture.run({ sourceReviewed: false, handoff })

    // Assert
    assert.equal(result.worktree.status, "removed", result.reason)
    assert.equal(existsSync(handoff), true)
    assert.equal(fixture.git(fixture.primary, "rev-parse", pin), fixture.head)
  }
)

test(
  "when a squash combines multiple topic commits, matching aggregate content permits exact local branch deletion",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const head = fixture.commitChange("two.txt")
    fixture.git(fixture.target, "push", "origin", "HEAD:refs/heads/issue-current")
    const squash = fixture.git(
      fixture.primary,
      "commit-tree",
      `${head}^{tree}`,
      "-p",
      fixture.baseHead,
      "-m",
      "Squash"
    )
    fixture.deliver(head, squash)

    // Act
    const result = await fixture.run({ mode: "closeout", head })

    // Assert
    assert.equal(result.localBranch.status, "removed", result.reason)
    assert.equal(result.localBranch.equivalence, "squash diff equivalence")
    assert.equal(fixture.git(fixture.primary, "for-each-ref", "refs/heads/issue-current"), "")
  }
)

test(
  "when a rebase rewrites commit identity but preserves the patch, the exact topic can be retired",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const rebased = fixture.git(
      fixture.primary,
      "commit-tree",
      `${fixture.head}^{tree}`,
      "-p",
      fixture.baseHead,
      "-m",
      "Rebased"
    )
    fixture.deliver(fixture.head, rebased)

    // Act
    const result = await fixture.run({ mode: "closeout" })

    // Assert
    assert.equal(result.localBranch.status, "removed", result.reason)
    assert.equal(result.localBranch.equivalence, "rebase patch equivalence")
  }
)

test(
  "when the merged PR does not account for the exact local patch, the topic and checkout are retained",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t, { startOpen: true })
    const unrelated = fixture.git(
      fixture.primary,
      "commit-tree",
      `${fixture.baseHead}^{tree}`,
      "-p",
      fixture.baseHead,
      "-m",
      "Unrelated"
    )
    fixture.deliver(fixture.head, unrelated)

    // Act
    const result = await fixture.run({ mode: "closeout" })

    // Assert
    assert.match(result.worktree.reason, /without verified ancestry or patch equivalence/u)
    assert.match(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
  }
)

test(
  "when the surviving checkout has an unsaved edit and needs to fast-forward, closeout leaves both checkouts alone",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    writeFileSync(join(fixture.primary, "local-notes.txt"), "retain primary checkout notes")

    // Act
    const result = await fixture.run()

    // Assert
    assert.match(result.worktree.reason, /primary needs a fast-forward but has local changes/u)
    assert.equal(fixture.git(fixture.primary, "rev-parse", "HEAD"), fixture.baseHead)
    assert.match(fixture.git(fixture.primary, "worktree", "list"), /issue-current/u)
  }
)

test(
  "when remote topic contents moved after merge, the unexpected remote head is retained",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const newHead = fixture.commitChange("remote-only.txt")
    fixture.git(fixture.target, "push", "origin", "HEAD:refs/heads/issue-current")
    fixture.git(fixture.target, "reset", "--hard", fixture.head)

    // Act
    const result = await fixture.run()

    // Assert
    assert.equal(result.remoteBranch.status, "retained")
    assert.match(result.remoteBranch.reason, /unexpected head/u)
    assert.equal(fixture.git(fixture.origin, "rev-parse", "refs/heads/issue-current"), newHead)
  }
)

test(
  "when a previous merged worktree was missed, later delivery reports it without authorizing removal",
  { skip },
  async (t) => {
    // Arrange
    const fixture = createDelivery(t)
    const earlier = join(fixture.root, "issue-earlier")
    fixture.git(
      fixture.primary,
      "worktree",
      "add",
      "-b",
      "issue-earlier",
      earlier,
      fixture.baseHead
    )
    fixture.setPull(9, "issue-earlier", fixture.baseHead, fixture.baseHead)

    // Act
    const result = await fixture.run()
    const wasStillPresent = existsSync(earlier)
    const retry = await fixture.run({
      target: earlier,
      pr: 9,
      branch: "issue-earlier",
      head: fixture.baseHead,
    })

    // Assert
    assert.equal(result.missed.candidates[0].path, earlier)
    assert.equal(result.missed.candidates[0].pr, 9)
    assert.equal(result.container.status, "retained")
    assert.equal(wasStillPresent, true)
    assert.equal(retry.worktree.status, "removed", retry.reason)
  }
)
