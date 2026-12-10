import assert from "node:assert/strict"
import { test } from "node:test"
import { appendScreenshotBatch } from "../../lib/github-pr-screenshot-markdown.mjs"

const batch = {
  marker: "<!-- batch -->",
  screenshots: [{ caption: "Month view", route: "/calendar", alt: "Month" }],
}

test("the batch follows existing captures and subsections but precedes testing instructions", () => {
  const prefix = [
    "# Overview",
    "```md",
    "# Screenshots",
    "```",
    "# Screenshots",
    "Reviewer notes.  ",
    "## Previous view",
    "![Old](old.png)",
    "",
  ].join("\r\n")
  const suffix = "# Testing Instructions\r\n\r\n1. Open Calendar.\r\n"

  const body = appendScreenshotBatch(prefix + suffix, batch, ["month.png"])

  assert.equal(body, prefix + "\n<!-- batch -->\n\n## Month view\n\n`/calendar`\n\n![Month](month.png)\n\n" + suffix)
})

test("a repeated link definition does not shift the batch into existing screenshot notes", () => {
  const prefix = [
    "## Overview",
    "",
    "See the [calendar guide][guide].",
    "",
    "[guide]: https://example.com/calendar",
    "",
    "## Screenshots",
    "",
    "The previous capture follows the [calendar guide][guide].",
    "",
    "![Old](old.png)",
    "",
    "```md",
    "[guide]: https://example.com/example",
    "Testing Instructions",
    "--------------------",
    "```",
    "",
    "[GUIDE]: https://example.com/calendar",
    "",
    "Keep this note with the existing captures.",
    "",
    "",
  ].join("\r\n")
  const suffix = "Testing Instructions\r\n--------------------\r\n\r\n1. Open Calendar.\r\n"

  const body = appendScreenshotBatch(prefix + suffix, batch, ["month.png"])

  assert.equal(body, prefix + "\n<!-- batch -->\n\n### Month view\n\n`/calendar`\n\n![Month](month.png)\n\n" + suffix)
})

test("a fenced example is not a screenshot section", () => {
  const body = "# Setup\n\n~~~md\n## Screenshots\n~~~\n"

  const saved = appendScreenshotBatch(body, batch, ["month.png"])

  assert.equal(saved, body + "\n<!-- batch -->\n\n## QA Screenshots\n\n### Month view\n\n`/calendar`\n\n![Month](month.png)\n")
})
