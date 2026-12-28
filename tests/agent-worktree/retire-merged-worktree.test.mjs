import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const command = fileURLToPath(new URL("../../bin/retire-merged-worktree", import.meta.url))

let skip = false
if (process.platform !== "linux" || process.getuid() === 0) {
  skip = "Worktree retirement requires an ordinary Linux user."
}

function createRepository(t) {
  const home = realpathSync(homedir())
  const sandbox = mkdtempSync(path.join(home, ".retire-merged-worktree-test-"))
  t.after(() => rmSync(sandbox, { force: true, recursive: true }))

  const primary = path.join(sandbox, "repo")
  const worktreeRoot = path.join(sandbox, "repo-worktrees")
  mkdirSync(primary)
  mkdirSync(worktreeRoot)
  chmodSync(worktreeRoot, 0o775)

  const env = {
    HOME: sandbox,
    PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`,
    LC_ALL: "C",
  }
  const options = {
    cwd: primary,
    env,
    encoding: "utf8",
  }

  function git(...args) {
    return execFileSync("/usr/bin/git", args, options)
  }

  git("init", "--initial-branch=main", "--template=")
  git("config", "user.email", "tests@example.com")
  git("config", "user.name", "Test Runner")
  writeFileSync(path.join(primary, "README.md"), "Primary checkout\n")
  git("add", "README.md")
  git("-c", "commit.gpgSign=false", "commit", "-m", "Initial commit")

  function retire(target) {
    return spawnSync(process.execPath, [command, target], options)
  }

  function repair(target) {
    return spawnSync(process.execPath, [command, "repair-ownership", target], options)
  }

  function runHandoff(line) {
    return spawnSync("/bin/sh", ["-c", line], { ...options, cwd: sandbox })
  }

  return { primary, worktreeRoot, git, retire, repair, runHandoff }
}

test("when a linked worktree is writable, retirement removes only that worktree", { skip }, (t) => {
  // Arrange
  const { primary, worktreeRoot, git, retire } = createRepository(t)
  const target = path.join(worktreeRoot, "merged-topic")
  const sibling = path.join(worktreeRoot, "unrelated-topic")
  git("worktree", "add", "-b", "merged-topic", target)
  git("worktree", "add", "-b", "unrelated-topic", sibling)
  writeFileSync(path.join(sibling, "keep.txt"), "Unrelated work\n")

  // Act
  const result = retire(target)

  // Assert
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), {
    result: "removed",
    method: "git",
    target,
    targetPresent: false,
    registrationPresent: false,
  })
  assert.equal(existsSync(target), false)
  assert.equal(readFileSync(path.join(primary, "README.md"), "utf8"), "Primary checkout\n")
  assert.equal(readFileSync(path.join(sibling, "keep.txt"), "utf8"), "Unrelated work\n")

  const registrations = git("worktree", "list", "--porcelain", "-z").split("\0")
  assert.ok(registrations.includes(`worktree ${primary}`))
  assert.ok(registrations.includes(`worktree ${sibling}`))
  assert.ok(!registrations.includes(`worktree ${target}`))
})

test(
  "when repair is requested on a writable worktree, it leaves Git registration intact",
  { skip },
  (t) => {
    // Arrange
    const { worktreeRoot, git, repair } = createRepository(t)
    const target = path.join(worktreeRoot, "repair-only")
    git("worktree", "add", "-b", "repair-only", target)

    // Act
    const result = repair(target)

    // Assert
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout.trim(), "Already writable. Worktree kept.")
    assert.ok(
      git("worktree", "list", "--porcelain", "-z").split("\0").includes(`worktree ${target}`)
    )
  }
)

test("when a directory is unregistered, retirement preserves it", { skip }, (t) => {
  // Arrange
  const { worktreeRoot, retire } = createRepository(t)
  const unregistered = path.join(worktreeRoot, "unregistered")
  mkdirSync(unregistered)
  writeFileSync(path.join(unregistered, "keep.txt"), "User data\n")

  // Act
  const result = retire(unregistered)

  // Assert
  assert.ifError(result.error)
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /not an exactly registered linked worktree/i)
  assert.equal(readFileSync(path.join(unregistered, "keep.txt"), "utf8"), "User data\n")
})

test("when given the primary checkout, retirement preserves it", { skip }, (t) => {
  // Arrange
  const { primary, git, retire } = createRepository(t)
  const originalHead = git("rev-parse", "HEAD")

  // Act
  const result = retire(primary)

  // Assert
  assert.ifError(result.error)
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, /direct child of the primary checkout's sibling worktree root/i)
  assert.equal(git("rev-parse", "HEAD"), originalHead)
  assert.equal(readFileSync(path.join(primary, "README.md"), "utf8"), "Primary checkout\n")
})

test(
  "when a blocked worktree has local edits, retirement retains it without repair",
  { skip },
  (t) => {
    // Arrange
    const { worktreeRoot, git, retire } = createRepository(t)
    const target = path.join(worktreeRoot, "merged-topic")
    const directory = path.join(target, "generated")
    const editedFile = path.join(target, "README.md")
    git("worktree", "add", "-b", "merged-topic", target)
    mkdirSync(directory, 0o555)
    writeFileSync(editedFile, "Keep this edit\n")

    // Act
    const result = retire(target)

    // Assert
    assert.equal(result.status, 1)
    assert.match(result.stderr, /refusing ownership repair on a worktree with local changes/i)
    assert.equal(readFileSync(editedFile, "utf8"), "Keep this edit\n")
    assert.ok(
      git("worktree", "list", "--porcelain", "-z").split("\0").includes(`worktree ${target}`)
    )
  }
)

test(
  "when retirement is blocked, the quoted repair handoff reaches the helper without a package PATH",
  { skip },
  (t) => {
    // Arrange
    const { worktreeRoot, git, retire, runHandoff } = createRepository(t)
    const target = path.join(worktreeRoot, "merged topic's $directory")
    const lockedDirectory = path.join(target, "generated")
    const sibling = path.join(worktreeRoot, "keep.txt")
    git("worktree", "add", "-b", "merged-topic", target)
    mkdirSync(lockedDirectory)
    writeFileSync(sibling, "unrelated work")
    chmodSync(lockedDirectory, 0o555)

    // Act
    const blocked = retire(target)
    assert.equal(blocked.status, 1, blocked.stderr)
    assert.ok(blocked.stderr.includes(JSON.stringify(lockedDirectory)), blocked.stderr)
    const handoff = blocked.stderr.split("Run in your own terminal:\n")[1]?.trimEnd()
    assert.ok(handoff, blocked.stderr)
    const unavailable = runHandoff("command -v retire-merged-worktree")
    const refused = runHandoff(handoff)
    const registeredWhileBlocked = git("worktree", "list", "--porcelain", "-z")
      .split("\0")
      .includes(`worktree ${target}`)
    chmodSync(lockedDirectory, 0o755)
    const writable = runHandoff(handoff)
    const registeredAfterRepair = git("worktree", "list", "--porcelain", "-z")
      .split("\0")
      .includes(`worktree ${target}`)
    const resumed = retire(target)

    // Assert
    assert.notEqual(unavailable.status, 0)
    assert.equal(unavailable.stdout, "")
    assert.equal(refused.status, 1, refused.stderr)
    assert.match(
      refused.stderr,
      /requires an operator terminal|cannot authorize administrator repair/u
    )
    assert.equal(registeredWhileBlocked, true)
    assert.equal(writable.status, 0, writable.stderr)
    assert.equal(writable.stdout.trim(), "Already writable. Worktree kept.")
    assert.equal(registeredAfterRepair, true)
    assert.equal(resumed.status, 0, resumed.stderr)
    assert.equal(existsSync(target), false)
    assert.ok(
      !git("worktree", "list", "--porcelain", "-z").split("\0").includes(`worktree ${target}`)
    )
    assert.equal(readFileSync(sibling, "utf8"), "unrelated work")
  }
)
