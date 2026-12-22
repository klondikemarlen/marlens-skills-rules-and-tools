import assert from "node:assert/strict"
import { execFileSync, spawn, spawnSync } from "node:child_process"
import { once } from "node:events"
import {
  chmodSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { userInfo } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const command = fileURLToPath(new URL("../../bin/retire-merged-worktree", import.meta.url))
const skip = process.platform !== "linux" || process.getuid() === 0

function fixture(t, { ignore = true, compose = false } = {}) {
  const root = mkdtempSync(join(realpathSync(userInfo().homedir), ".mssrt-artifact-cleanup-test-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const primary = join(root, "project")
  const worktree = join(root, "project-worktrees", "topic")
  function git(cwd, ...args) {
    return execFileSync(
      "/usr/bin/git",
      [
        "-c",
        "core.hooksPath=/dev/null",
        "-c",
        "user.name=QA",
        "-c",
        "user.email=qa@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    )
  }
  git(root, "init", "-q", "-b", "main", "--template=", primary)
  writeFileSync(
    join(primary, ".gitignore"),
    ignore ? "node_modules/\n" : "# no ignored artifacts\n"
  )
  writeFileSync(join(primary, "keep.txt"), "retained data\n")
  if (compose) writeFileSync(join(primary, "compose.yml"), "services: {}\n")
  git(primary, "add", "--all")
  git(primary, "commit", "-qm", "fixture")
  git(primary, "worktree", "add", "-qb", "topic", worktree)
  const artifact = join(worktree, "web", "node_modules")
  mkdirSync(artifact, { recursive: true })
  writeFileSync(join(artifact, "package.txt"), "generated\n")
  function run(mode, path, ...options) {
    return spawnSync(process.execPath, [command, mode, path, ...options], {
      cwd: primary,
      encoding: "utf8",
    })
  }
  return { primary, worktree, artifact, git, run }
}

test(
  "when a disposable dependency install is writable, removal keeps the checkout and shared file destinations",
  { skip },
  (t) => {
    // Arrange
    const { primary, worktree, artifact, git, run } = fixture(t)
    const retained = join(worktree, "keep.txt")
    symlinkSync(retained, join(artifact, "symlink"))
    linkSync(retained, join(artifact, "hard-link"))

    // Act
    const result = run("remove-artifact", artifact, "--disposable")

    // Assert
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(
      {
        response: JSON.parse(result.stdout),
        present: existsSync(artifact),
        registration: git(primary, "worktree", "list", "--porcelain", "-z")
          .split("\0")
          .includes(`worktree ${worktree}`),
        retained: readFileSync(retained, "utf8"),
      },
      {
        response: { target: artifact, result: "removed" },
        present: false,
        registration: true,
        retained: "retained data\n",
      }
    )
  }
)

test(
  "when a nested directory blocks removal, inspect identifies it and no sibling is partially deleted",
  { skip },
  (t) => {
    // Arrange
    const { artifact, run } = fixture(t)
    const blocker = join(artifact, "cache")
    mkdirSync(blocker)
    writeFileSync(join(blocker, "compiled.txt"), "cache\n")
    chmodSync(blocker, 0o555)

    // Act
    let inspected
    let denied
    try {
      inspected = run("inspect-artifact", artifact)
      denied = run("remove-artifact", artifact, "--disposable")
    } finally {
      chmodSync(blocker, 0o755)
    }

    // Assert
    assert.equal(inspected.status, 0, inspected.stderr)
    assert.deepEqual(JSON.parse(inspected.stdout), {
      target: artifact,
      result: "needs-repair",
      blockers: [blocker],
    })
    assert.equal(denied.status, 1, denied.stderr)
    assert.equal(readFileSync(join(artifact, "package.txt"), "utf8"), "generated\n")
  }
)

test(
  "when an empty nested directory is not writable, ordinary removal does not require repair",
  { skip },
  (t) => {
    // Arrange
    const { artifact, run } = fixture(t)
    mkdirSync(join(artifact, "empty"), { mode: 0o555 })

    // Act
    const result = run("remove-artifact", artifact, "--disposable")

    // Assert
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(JSON.parse(result.stdout), { target: artifact, result: "removed" })
  }
)

test(
  "when a dependency install is tracked or unignored, cleanup leaves its contents intact",
  { skip },
  (t) => {
    // Arrange
    const { worktree, artifact, git, run } = fixture(t, { ignore: false })
    const untracked = run("remove-artifact", artifact, "--disposable")
    git(worktree, "add", "--", "web/node_modules/package.txt")

    // Act
    const tracked = run("remove-artifact", artifact, "--disposable")

    // Assert
    assert.deepEqual(
      [untracked.status, tracked.status, readFileSync(join(artifact, "package.txt"), "utf8")],
      [1, 1, "generated\n"]
    )
  }
)

test(
  "when a target is symlinked, cleanup preserves the symlink and its destination",
  { skip },
  (t) => {
    // Arrange
    const { worktree, artifact, run } = fixture(t)
    const symlink = join(worktree, "node_modules")
    symlinkSync(artifact, symlink)

    // Act
    const result = run("remove-artifact", symlink, "--disposable")

    // Assert
    assert.equal(result.status, 1, result.stderr)
    assert.equal(readFileSync(join(symlink, "package.txt"), "utf8"), "generated\n")
  }
)

test("when a task checkout is still in use, cleanup retains its install", { skip }, async (t) => {
  // Arrange
  const { worktree, artifact, run } = fixture(t)
  const consumer = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
    cwd: worktree,
    stdio: "ignore",
  })
  const exited = once(consumer, "exit")
  await once(consumer, "spawn")

  // Act
  let result
  try {
    result = run("remove-artifact", artifact, "--disposable")
  } finally {
    consumer.kill()
    await exited
  }

  // Assert
  assert.match(result.stderr, /Active local process/)
  assert.equal(readFileSync(join(artifact, "package.txt"), "utf8"), "generated\n")
})

test(
  "when Compose shutdown or explicit disposal is unconfirmed, removal keeps the install",
  { skip },
  (t) => {
    // Arrange
    const { artifact, run } = fixture(t, { compose: true })

    // Act
    const noConsent = run("remove-artifact", artifact, "--compose-clean")
    const noTeardown = run("remove-artifact", artifact, "--disposable")

    // Assert
    assert.match(noConsent.stderr, /Confirm disposal/)
    assert.match(noTeardown.stderr, /Verify scoped Compose shutdown/)
    assert.equal(readFileSync(join(artifact, "package.txt"), "utf8"), "generated\n")
  }
)

test(
  "when targeting the primary or home rather than a registered child, cleanup does not mutate the path",
  { skip },
  (t) => {
    // Arrange
    const { primary, run } = fixture(t)
    const primaryArtifact = join(primary, "node_modules")
    mkdirSync(primaryArtifact)

    // Act
    const atHome = run("remove-artifact", realpathSync(userInfo().homedir), "--disposable")
    const atPrimary = run("remove-artifact", primaryArtifact, "--disposable")

    // Assert
    assert.match(atHome.stderr, /strictly below your home/)
    assert.match(atPrimary.stderr, /never the primary/)
    assert.equal(existsSync(primaryArtifact), true)
  }
)
