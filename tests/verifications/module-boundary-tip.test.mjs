import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const predicate = fileURLToPath(new URL("../../verifications/module-boundary-tip.mjs", import.meta.url))

for (const [label, extra, expected] of [
  ["isolated fixture skips optional review", "", "N/A"],
  ["spread can override the asserted property", ", ...defaults", "BLOCKED"],
]) {
  test(label, t => {
    const cwd = mkdtempSync(join(tmpdir(), "fixture-tip-"))
    t.after(() => rmSync(cwd, { recursive: true, force: true }))
    const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim()
    git("init", "--quiet")
    const path = "invoice.test.ts"
    function snapshot(amount) {
      writeFileSync(join(cwd, path), `test('invoice', () => { const invoice = { amount: ${amount}${extra} }; assert.equal(invoice.amount, ${amount}); });\n`)
      git("add", "--", path)
      return git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit-tree", git("write-tree"), "-m", "fixture")
    }

    const comparisonCommit = snapshot(100)
    const headCommit = snapshot(125)
    const scope = { reviewScope: "commit", changedPaths: [path], comparisonCommit, headCommit }
    const output = execFileSync(process.execPath, [predicate], { cwd, encoding: "utf8", env: {
      ...process.env, OMP_VERIFIER_CHANGED_PATHS: JSON.stringify([path]), OMP_VERIFIER_PR_SCOPE: JSON.stringify(scope),
    } })
    assert.equal(JSON.parse(output).status, expected)
  })
}
