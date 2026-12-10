import assert from "node:assert/strict"
import { test } from "node:test"
import { runInNewContext } from "node:vm"

import { markdownHash, screenshotBodyVersion } from "../../lib/github-pr-screenshot-history.mjs"
import { verifyPullRequestScreenshotPlacement } from "../../lib/github-pr-screenshot-upload.mjs"
import { publishScreenshotBatch } from "../../lib/github-pr-screenshots.mjs"

const PR_URL = "https://github.com/example/project/pull/173"
const SECTION = {
  title: "sCrEeNsHoTs",
  depth: 3,
  occurrence: 0,
  count: 1,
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

test("when screenshots follow older evidence and precede the next section, verifies the batch", async () => {
  // Arrange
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

  // Act / Assert
  await assert.doesNotReject(verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE, AFTER]))
})

test("when the screenshots section heading is sixth-level, verifies a bold caption", async () => {
  // Arrange
  const page = renderedPage([
    element("h6", "QA Screenshots"),
    element("p", [element("strong", "Before")]),
    element("p", [element("code", "/before")]),
    loadedImage("QA Screenshot 1"),
    element("h6", "Notes"),
  ])

  // Act / Assert
  await assert.doesNotReject(
    verifyPullRequestScreenshotPlacement(
      page,
      PR_URL,
      { title: "QA Screenshots", depth: 6, occurrence: 0, count: 1 },
      [BEFORE]
    )
  )
})

test("when the first section is intended, rejects matching screenshots in a later section", async () => {
  // Arrange
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    element("p", "Older notes"),
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
  ])

  // Act / Assert
  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, { ...SECTION, count: 2 }, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("when the later section is intended, rejects matching screenshots in an earlier section", async () => {
  // Arrange
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE, loadedImage("Older Screenshot")),
  ])

  // Act / Assert
  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, { ...SECTION, occurrence: 1, count: 2 }, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("when the rendered heading count differs from the saved body, rejects the placement", async () => {
  // Arrange
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
    element("h3", "sCrEeNsHoTs"),
  ])

  // Act / Assert
  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("when resuming a legacy receipt, verifies its exact batch under the repeated heading without editing", async () => {
  // Arrange
  const marker = "<!-- mssrt-pr-screenshots:legacy -->"
  const attachmentUrl = "https://github.com/user-attachments/assets/legacy"
  const before = `## QA Screenshots

### Prior Capture

\`/earlier\`

![QA Screenshot 1](https://github.com/user-attachments/assets/prior)
`
  const savedBody = `${before}
${marker}

## QA Screenshots

### Before

\`/before\`

![QA Screenshot 1](${attachmentUrl})
`
  const baselineEdit = { id: "baseline", deletedAt: null, editor: { login: "maintainer" }, diff: before }
  const baseline = {
    id: "legacy-pr",
    actor: "maintainer",
    hash: markdownHash(before),
    history: { nodes: [baselineEdit] },
  }
  const savedEdit = { ...baselineEdit, id: "saved", diff: savedBody }
  const observed = {
    ...baseline,
    hash: markdownHash(savedBody),
    history: { nodes: [savedEdit, baselineEdit] },
    markdown: savedBody,
    url: PR_URL,
  }
  const receipt = {
    attachments: [attachmentUrl],
    submission: {
      before: screenshotBodyVersion(baseline),
      hash: observed.hash,
      repair: false,
    },
  }
  const page = renderedPage([
    element("h2", "QA Screenshots"),
    element("h3", "Prior Capture"),
    element("p", [element("code", "/earlier")]),
    loadedImage(BEFORE.alt),
    element("h2", "QA Screenshots"),
    element("h3", BEFORE.caption),
    element("p", [element("code", BEFORE.route)]),
    loadedImage(BEFORE.alt),
  ])
  const unexpectedWrite = () => assert.fail("A verified saved batch must not open an editor or update the receipt")
  const github = {
    readPullRequest: async () => observed,
    openEditor: unexpectedWrite,
    verifyPlacement: (url, section, slots) => verifyPullRequestScreenshotPlacement(page, url, section, slots),
  }

  // Act
  const result = await publishScreenshotBatch(
    { marker, screenshots: [BEFORE] },
    receipt,
    unexpectedWrite,
    github
  )

  // Assert
  assert.deepEqual(result, {
    status: "published",
    prUrl: PR_URL,
    repairedConcurrentAppend: false,
    attachments: [
      {
        caption: "Before",
        route: "/before",
        attachmentUrl,
        saved: true,
        rendered: true,
      },
    ],
  })
})

test("when matching screenshots are followed by content in the same section, rejects the placement", async () => {
  // Arrange
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE),
    element("p", "This note is still within the screenshot section."),
    element("h3", "Notes"),
  ])

  // Act / Assert
  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE]),
    /rendered screenshot evidence did not match/u
  )
})

test("when images are swapped despite ordered captions and routes, rejects the placement", async () => {
  // Arrange
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE, loadedImage("QA Screenshot 2")),
    ...renderedSlot(AFTER, loadedImage("QA Screenshot 1")),
  ])

  // Act / Assert
  await assert.rejects(
    verifyPullRequestScreenshotPlacement(page, PR_URL, SECTION, [BEFORE, AFTER]),
    /rendered screenshot evidence did not match/u
  )
})

test("when a matching image fails to load, rejects the placement", async () => {
  // Arrange
  const brokenImage = loadedImage("QA Screenshot 1")
  brokenImage.naturalWidth = 0
  const page = renderedPage([
    element("h3", "sCrEeNsHoTs"),
    ...renderedSlot(BEFORE, brokenImage),
  ])

  // Act / Assert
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
