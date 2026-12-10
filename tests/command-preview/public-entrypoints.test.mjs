import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import test from "node:test"
import { fileURLToPath } from "node:url"

import claudeManifest from "../../.claude-plugin/plugin.json" with { type: "json" }
import packageLock from "../../package-lock.json" with { type: "json" }

import packageManifest from "../../package.json" with { type: "json" }

for (const name of ["command-preview", "privilege-preview"]) {
  test(`when ${name} is invoked directly, help points callers to the canonical command`, () => {
    // Arrange
    const executable = fileURLToPath(new URL(`../../bin/${name}`, import.meta.url))

    // Act
    const result = spawnSync(executable, ["--help"], {
      cwd: tmpdir(),
      encoding: "utf8",
      timeout: 5_000,
    })

    // Assert
    assert.ifError(result.error)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /^Usage: command-preview \[--demo\] \[--expires-in SECONDS\]/u)
  })

  test(`when ${name} receives an unknown option, the executable reports a usage error`, () => {
    const executable = fileURLToPath(new URL(`../../bin/${name}`, import.meta.url))
    const result = spawnSync(executable, ["--unknown"], {
      cwd: tmpdir(),
      encoding: "utf8",
      timeout: 5_000,
    })

    assert.equal(result.status, 2, result.stderr)
    assert.equal(JSON.parse(result.stdout).result, "error")
  })

  test(`when ${name} is packaged, npm can link the same executable from both manifests`, () => {
    // Arrange
    const lockRoot = packageLock.packages[""]

    // Act and Assert
    assert.deepEqual(
      [packageManifest.bin[name], lockRoot.bin[name]],
      [`./bin/${name}`, `bin/${name}`]
    )
  })
}

test("when the package is released, the npm lock and Claude manifest carry the package version", () => {
  // Arrange
  const { version } = packageManifest

  // Act
  const distributedVersions = [
    packageLock.version,
    packageLock.packages[""].version,
    claudeManifest.version,
  ]

  // Assert
  assert.deepEqual(distributedVersions, [version, version, version])
})
