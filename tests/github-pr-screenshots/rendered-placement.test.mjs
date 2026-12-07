import assert from "node:assert/strict"
import { test } from "node:test"
import { runInNewContext } from "node:vm"

import { verifyPullRequestScreenshotPlacement } from "../../lib/github-pr-screenshot-upload.mjs"

const PR_URL = "https://github.com/example/project/pull/173"
const SECTION = {
  title: "sCrEeNsHoTs",
  depth: 3,
}
const BEFORE = {
  caption: "Before",
  route: "/before",
  alt: "QA Screenshot 1",
}
const AFTER = {
  caption: "After",
  route: "/after",
  alt: "QA Screenshot 2",
}

test("verifies a batch after older screenshots and before a following section", async () => {
  const page = renderedPage([
    element("h3", [element("strong", "sCrEeNsHoTs")]),
    element("div", [element("h3", "sCrEeNsHoTs")], "markdown-heading"),
    element("h4", "Earlier Evidence"),
    element("p", [element("code", "/earlier")]),
    loadedImage("Old QA"),
    element("blockquote", [element("h3", "Quoted heading")]),
    ...renderedSlot(BEFORE),
    ...renderedSlot(AFTER),
    element("h2", "Notes"),
    element("p", "Keep this section after the screenshots."),
  ])

  await verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE, AFTER])
})

test("verifies a bold caption under a sixth-level screenshot heading", async () => {
  const page = renderedPage([
    element("h6", "QA Screenshots"),
    element("p", [element("strong", "Before")]),
    element("p", [element("code", "/before")]),
    loadedImage("QA Screenshot 1"),
    element("h6", "Notes"),
  ])

  await verifyPullRequestScreenshotPlacement(page, PR_URL, { title: "QA Screenshots", depth: 6 }, [BEFORE])
})

test("rejects matching screenshots rendered in a later section with the same title", async () => {
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    element("p", "Older notes"),
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
  ])

  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("rejects matching screenshots followed by other content in the same section", async () => {
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
    element("p", "This note is still within the screenshot section."),
    element("h3", "Notes"),
  ])

  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("rejects swapped images even when both captions and routes are in order", async () => {
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE, loadedImage("QA Screenshot 2")),
    ...renderedSlot(AFTER, loadedImage("QA Screenshot 1")),
  ])

  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE, AFTER]),
    /rendered screenshot evidence did not match/u
  )
})

test("rejects a matching image that failed to load", async () => {
  const brokenImage = loadedImage("QA Screenshot 1")
  brokenImage.naturalWidth = 0
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE, brokenImage),
  ])

  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

function renderedSlot({ caption, route, alt }, image = loadedImage(alt)) {
  return [
    element("div", [element("h4", caption)], "markdown-heading"),
    element("p", [element("code", route)]),
    element("p", [element("a", [image])]),
  ]
}

function loadedImage(alt) {
  return {
    ...element("img"),
    alt,
    complete: true,
    naturalWidth: 1280,
  }
}

function element(tag, content = "", className = "") {
  const children = Array.isArray(content) ? content : []
  const textContent = Array.isArray(content) ? children.map((child) => child.textContent).join("") : content

  return {
    tagName: tag.toUpperCase(),
    children,
    textContent,
    matches(selector) {
      return selector.split(", ").some((part) => part === tag || part === `.${className}`)
    },
    querySelector(selector) {
      if (selector.startsWith(":scope > :is(")) {
        return children.find((child) => child.matches(selector.slice(13, -1))) ?? null
      }
      if (selector === ":scope > :not(a.anchor)") {
        return children.find((child) => !(child.matches("a") && child.matches(".anchor"))) ?? null
      }
      if (selector === ":scope > strong:only-child") {
        return children.length === 1 && children[0].matches("strong") ? children[0] : null
      }

      return this.querySelectorAll(selector)[0] ?? null
    },
    querySelectorAll(selector) {
      const matches = []

      for (const child of children) {
        if (child.matches(selector)) matches.push(child)

        matches.push(...child.querySelectorAll(selector))
      }

      return matches
    },
  }
}

function renderedPage(elements) {
  const document = {
    querySelectorAll(selector) {
      assert.equal(selector, '[id^="issue-"]')
      return [{ id: "issue-173" }]
    },
    querySelector(selector) {
      assert.match(selector, /^#issue-173 /u)
      return element("div", elements)
    },
  }
  const evaluate = (callback, ...args) => runInNewContext(`(${callback})(...args)`, { document, args })

  return {
    goto: async () => {},
    url: () => PR_URL,
    $: async () => null,
    evaluate,
    async waitForFunction(callback, _options, ...args) {
      if (!evaluate(callback, ...args)) throw new Error("rendered screenshot evidence did not match")
    },
  }
}
