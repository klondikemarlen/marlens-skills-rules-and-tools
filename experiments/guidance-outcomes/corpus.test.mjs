import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { test } from "node:test"

import { loadCorpus, selectContext } from "./corpus.mjs"

function committedCheckout(context, documents) {
  const root = mkdtempSync(join(tmpdir(), "guidance-corpus-"))
  context.after(() => rmSync(root, { recursive: true, force: true }))

  function git(...args) {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim()
  }

  for (const [path, markdown] of Object.entries(documents)) {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    if (markdown === null) {
      symlinkSync("policy.md", file)
    } else {
      writeFileSync(file, markdown)
    }
  }

  git("init", "--quiet")
  git("add", ".")
  git(
    "-c",
    "user.name=Corpus Test",
    "-c",
    "user.email=corpus@example.test",
    "-c",
    "commit.gpgSign=false",
    "-c",
    "core.hooksPath=/dev/null",
    "commit",
    "--quiet",
    "-m",
    "Commit fixture guidance",
  )
  return { root, git }
}

test("inventories committed reusable guidance, preserving whole rules and omitting mirrors", (t) => {
  const rule = "---\nname: policy\n---\n\n# Policy\n\nKeep café text.\n\n## Exception\n\nKeep exceptions too.\n"
  const workflow = "# Receipt Processing\n\nReconcile the accepted receipt.\n"
  const commitGuide = "# Commits\n\nRead [the workflow](docs/workflows/receipt.md).\n"
  const { root, git } = committedCheckout(t, {
    "AGENTS.md": "# Project Guide\n\nRead project rules first.\n",
    "CHANGELOG.md": "# Release chronology\n",
    "COMMITTING.md": commitGuide,
    "docs/plans/work.md": "# Draft plan\n",
    "docs/workflows/receipt.md": workflow,
    "examples/receipt.md": "# Example\n\nA receipt was accepted.\n",
    "knowledge/glossary.md": "A receipt acknowledges a payment.\n",
    "rules/README.md": "# Rule Directory\n",
    "rules/alias.md": null,
    "rules/policy.md": rule,
    "skills/commit/COMMITTING.md": commitGuide.replace("](docs/", "](../../docs/"),
    "skills/receipt/SKILL.md": "---\nname: receipt\n---\n\n# Receipt Skill\n\nUse the workflow.\n",
    "skills/receipt/workflow.md": workflow,
    "skills/recovery/workflow.md": "# Receipt Processing\n\nRecover the lost receipt.\n",
    "tests/receipt.md": "# Test input\n",
  })
  const revision = git("rev-parse", "HEAD")
  writeFileSync(join(root, "rules/policy.md"), "Staged replacement.\n")
  git("add", "rules/policy.md")
  writeFileSync(join(root, "rules/policy.md"), "Unstaged replacement.\n")
  writeFileSync(join(root, "rules/untracked.md"), "Untracked guidance.\n")

  const corpus = loadCorpus(root)

  assert.equal(corpus.revision, revision)
  assert.deepEqual(corpus.items.map(({ id }) => id), [
    "AGENTS.md#Project Guide",
    "COMMITTING.md#Commits",
    "docs/workflows/receipt.md#Receipt Processing",
    "examples/receipt.md#Example",
    "knowledge/glossary.md",
    "rules/policy.md",
    "skills/receipt/SKILL.md",
    "skills/receipt/SKILL.md#Receipt Skill",
    "skills/recovery/workflow.md#Receipt Processing",
  ])
  assert.equal(corpus.items.find(({ id }) => id === "rules/policy.md").text, rule)
  assert.equal(
    corpus.items.find(({ id }) => id === "docs/workflows/receipt.md#Receipt Processing").text,
    workflow,
  )
})

test("creates disjoint blocks with exact unique headings despite repeats and fenced Markdown", (t) => {
  const { root } = committedCheckout(t, {
    "docs/reference.md": [
      "---\n\nPreface.\n",
      "# Intent\n\nOuter text.\n\n~~~markdown\n## Not a Section\n~~~\n\n---\n",
      "## Queue\n\nFirst.\n",
      "### Retry `once` ###", "", "Repeat after timeout.", "", "## Queue", "", "Second.", "",
      "## Queue#1", "", "A distinct heading.", "", "Setext", "------", "", "Last.", "",
    ].join("\n"),
  })

  const { items } = loadCorpus(root)

  assert.deepEqual(items.map(({ id, text }) => [id, text.trimEnd()]), [
    ["docs/reference.md", "---\n\nPreface."],
    ["docs/reference.md#Intent", "# Intent\n\nOuter text.\n\n~~~markdown\n## Not a Section\n~~~\n\n---"],
    ["docs/reference.md#Queue#1#", "## Queue\n\nFirst."],
    ["docs/reference.md#Retry `once`", "### Retry `once` ###\n\nRepeat after timeout."],
    ["docs/reference.md#Queue#2", "## Queue\n\nSecond."],
    ["docs/reference.md#Queue#1", "## Queue#1\n\nA distinct heading."],
    ["docs/reference.md#Setext", "Setext\n------\n\nLast."],
  ])
})

test("lets a smaller lexical hit through when a higher-ranked item will not fit", () => {
  const large = { id: "a.md#Receipts", text: "receipts ".repeat(40) }
  const relevant = { id: "z.md#Billing", text: "Match receipts to payments." }
  const unrelated = { id: "b.md#Approvals", text: "Check approvals." }
  const budget = JSON.stringify([relevant]).length

  const selected = selectContext([unrelated, large, relevant], "Process RECEIPTS", budget)

  assert.deepEqual(selected, [relevant])
})

test("uses stable ties and pays for array separators and JSON escaping", () => {
  const first = { id: "a.md", text: 'Say "yes"\n\t👍' }
  const second = { id: "b.md", text: "Continue." }
  const budget = JSON.stringify([first, second]).length
  const items = [second, first]

  assert.deepEqual(selectContext(items, "unmatched", budget), [first, second])
  assert.deepEqual(selectContext(items, "unmatched", budget - 1), [first])
  assert.deepEqual(selectContext([first], "unmatched", JSON.stringify([first]).length - 1), [])
})
