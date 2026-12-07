import assert from "node:assert/strict"
import { test } from "node:test"

import { markdownHash } from "../../lib/github-pr-screenshot-history.mjs"

import { publishNativeScreenshots } from "../../lib/github-pr-screenshot-native.mjs"

const PR_URL = "https://github.com/example/project/pull/173"
const BASELINE = "## Context\nKeep this hard break.  \n![Old capture](https://github.com/user-attachments/assets/old)\n"
const OVERVIEW_URL = "https://github.com/user-attachments/assets/overview-id"
const DETAIL_URL = "https://github.com/user-attachments/assets/detail-id"
const BATCH = {
  owner: "example",
  repo: "project",
  number: 173,
  prUrl: PR_URL,
  id: "test",
  marker: "<!-- mssrt-pr-screenshots:test -->",
  screenshots: [
    {
      filePath: "/staged/z-overview.png",
      hash: "a".repeat(64),
      caption: "Overview",
      route: "/reports",
      alt: "QA Screenshot 1",
    },
    {
      filePath: "/staged/a-detail.jpg",
      hash: "b".repeat(64),
      caption: "Detail",
      route: "/reports/4?tab=history",
      alt: "QA Screenshot 2",
    },
  ],
}
const SAVED_BODY = `${BASELINE}\n${[
  "<!-- mssrt-pr-screenshots:test -->",
  "",
  "## QA Screenshots",
  "",
  "### Overview",
  "",
  "`/reports`",
  "",
  `![QA Screenshot 1](${OVERVIEW_URL})`,
  "",
  "### Detail",
  "",
  "`/reports/4?tab=history`",
  "",
  `![QA Screenshot 2](${DETAIL_URL})`,
  "",
].join("\n")}`

// The heading layout from WRAP #957, including existing evidence and following QA instructions.
const WRAP_SCREENSHOT_SECTION = [
  "# Context",
  "",
  "Opening a forbidden or missing workflow could leave a skeleton and snackbar.  ",
  "",
  "# Implementation",
  "",
  "Show the correct error page without overwriting unsaved changes.",
  "",
  "# Screenshots",
  "",
  "The editor uses the same error pages as a direct link.",
  "",
  "<!-- mssrt-pr-screenshots:earlier-batch -->",
  "",
  '<img src="https://github.com/user-attachments/assets/old" alt="Access Forbidden" />',
  "",
  "",
].join("\n")
const WRAP_TESTING_INSTRUCTIONS = [
  "# Testing Instructions",
  "",
  "## Quality Assurance Team Checks",
  "",
  "1. Open the restricted workflow link.",
  "",
  "## Developer Setup (Local Only)",
  "",
  "Start WRAP with `./bin/dev up`.",
].join("\n")
const WRAP_BASELINE = WRAP_SCREENSHOT_SECTION + WRAP_TESTING_INSTRUCTIONS

test("when gh exits nonzero after saving both captures, reports saved placement but not rendering", async () => {
  // Arrange
  const { githubFake, uploadAttempts } = fakeGitHub((body, files, addRevision) => {
    addRevision(attachFiles(body, files))
    throw Object.assign(new Error("gh exited after the edit"), { code: 1 })
  })
  const { state, checkpoint } = fakeReceipt()

  // Act
  const result = await publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake)

  // Assert
  assert.equal((await githubFake.readPullRequest()).markdown, SAVED_BODY)
  assert.deepEqual(uploadAttempts, [
    [
      {
        filePath: "/staged/z-overview.png",
        hash: BATCH.screenshots[0].hash,
        reference: "./slot-1.png",
      },
      {
        filePath: "/staged/a-detail.jpg",
        hash: BATCH.screenshots[1].hash,
        reference: "./slot-2.jpg",
      },
    ],
  ])
  assert.equal(result.status, "saved")
  assert.deepEqual(result.attachments, [
    {
      caption: "Overview",
      route: "/reports",
      attachmentUrl: OVERVIEW_URL,
      saved: true,
      rendered: false,
    },
    {
      caption: "Detail",
      route: "/reports/4?tab=history",
      attachmentUrl: DETAIL_URL,
      saved: true,
      rendered: false,
    },
  ])
})

test("when a reviewer changes and reverts the body after the baseline read, refuses to upload", async () => {
  // Arrange
  const { githubFake, addRevision, uploadAttempts } = fakeGitHub()
  const readCurrentPullRequest = githubFake.readPullRequest
  githubFake.readPullRequest = async () => {
    const observation = await readCurrentPullRequest()
    if (observation.history.nodes.length === 1) {
      addRevision("## Reviewer edit\n", "reviewer")
      addRevision(BASELINE, "reviewer")
    }
    return observation
  }
  const { state, checkpoint } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /edit revision changed/u
  )
  assert.deepEqual(uploadAttempts, [])
})

test("when an unrelated replacement is overwritten during Save, does not certify the matching body", async () => {
  // Arrange
  const { githubFake, uploadAttempts } = fakeGitHub((body, files, addRevision) => {
    addRevision("## Replacement context from the reviewer\n", "reviewer")
    addRevision(attachFiles(body, files))
  })
  const { state, checkpoint, readReceipt } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /could not be reconciled safely.*Recovered 2 of 2 screenshot slots.*do not upload again/u
  )
  assert.equal((await githubFake.readPullRequest()).markdown, SAVED_BODY)
  assert.deepEqual(readReceipt().attachments, [])
  assert.equal(uploadAttempts.length, 1)
})

test("when a failed edit saves only the first attachment, preserves its evidence without uploading on resume", async () => {
  // Arrange
  const { githubFake, uploadAttempts } = fakeGitHub((body, files, addRevision) => {
    addRevision(attachFiles(body, files.slice(0, 1)))
    throw Object.assign(new Error("gh failed to attach the second capture"), { code: 1 })
  })
  const { state, checkpoint, readReceipt } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /Recovered 1 of 2 screenshot slots.*do not upload again/u
  )

  const resumedState = readReceipt()
  assert.deepEqual(resumedState.native.recoveredSlots, [
    { slot: 1, attachmentUrl: OVERVIEW_URL },
  ])
  assert.deepEqual(resumedState.attachments, [])
  await assert.rejects(
    publishNativeScreenshots(BATCH, resumedState, checkpoint(resumedState), githubFake),
    /Recovered 1 of 2 screenshot slots.*do not upload again/u
  )
  assert.equal(uploadAttempts.length, 1)
  assert.equal(
    (await githubFake.readPullRequest()).markdown,
    SAVED_BODY.replace(DETAIL_URL, "./slot-2.jpg")
  )
})

test("when read-back is unavailable after the save, resume verifies the receipt without another write", async () => {
  // Arrange
  let readAvailable = true
  const { githubFake, uploadAttempts } = fakeGitHub((body, files, addRevision) => {
    addRevision(attachFiles(body, files))
    readAvailable = false
  })
  const readCurrentPullRequest = githubFake.readPullRequest
  githubFake.readPullRequest = async () => {
    if (!readAvailable) {
      throw new Error("GitHub temporarily unavailable for read-back")
    }
    return readCurrentPullRequest()
  }
  const { state, checkpoint, readReceipt } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /read-back failed.*Use `resume`.*without uploading again/u
  )

  readAvailable = true
  const resumedState = readReceipt()
  const result = await publishNativeScreenshots(BATCH, resumedState, checkpoint(resumedState), {
    readPullRequest: githubFake.readPullRequest,
  })

  assert.equal(result.status, "saved")
  assert.deepEqual(readReceipt().attachments, [OVERVIEW_URL, DETAIL_URL])
  assert.equal(uploadAttempts.length, 1)
})

test("when the first edit reveals the creation snapshot, verifies the saved images against it", async () => {
  // Arrange
  const { githubFake } = fakeGitHub()
  const readPullRequest = githubFake.readPullRequest
  githubFake.readPullRequest = async () => {
    const pr = await readPullRequest()
    if (pr.history.nodes.length === 1) {
      pr.history.nodes = []
      pr.latestEditedAt = null
    }
    return pr
  }
  const { state, checkpoint } = fakeReceipt()

  // Act
  const result = await publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake)

  // Assert
  assert.deepEqual(result.attachments.map(({ attachmentUrl }) => attachmentUrl), [OVERVIEW_URL, DETAIL_URL])
})

test("when a WRAP PR has a Screenshots section, saves the batch before Testing Instructions", async () => {
  // Arrange
  const { githubFake } = fakeGitHub(undefined, WRAP_BASELINE)
  const { state, checkpoint } = fakeReceipt()

  // Act
  const result = await publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake)

  // Assert
  assert.equal(result.status, "saved")
  assert.equal(
    (await githubFake.readPullRequest()).markdown,
    `${WRAP_SCREENSHOT_SECTION}${[
      "<!-- mssrt-pr-screenshots:test -->",
      "",
      "## Overview",
      "",
      "`/reports`",
      "",
      `![QA Screenshot 1](${OVERVIEW_URL})`,
      "",
      "## Detail",
      "",
      "`/reports/4?tab=history`",
      "",
      `![QA Screenshot 2](${DETAIL_URL})`,
      "",
      "",
    ].join("\n")}${WRAP_TESTING_INSTRUCTIONS}`
  )
})

test("when an interior Save writes one attachment, resume recovers it without publishing again", async () => {
  // Arrange
  const { githubFake, uploadAttempts } = fakeGitHub((body, files, addRevision) => {
    addRevision(attachFiles(body, files.slice(0, 1)))
    throw Object.assign(new Error("gh failed to attach the second capture"), { code: 1 })
  }, WRAP_BASELINE)
  const { state, checkpoint, readReceipt } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /Recovered 1 of 2 screenshot slots.*do not upload again/u
  )

  const resumedState = readReceipt()
  await assert.rejects(
    publishNativeScreenshots(BATCH, resumedState, checkpoint(resumedState), githubFake),
    /Recovered 1 of 2 screenshot slots.*do not upload again/u
  )
  assert.deepEqual(readReceipt().native.recoveredSlots, [
    { slot: 1, attachmentUrl: OVERVIEW_URL },
  ])
  assert.equal(uploadAttempts.length, 1)
})

test("when the saved interior batch reuses an attachment from Testing Instructions, rejects that attachment", async () => {
  // Arrange
  const baseline = `${WRAP_BASELINE}\n\n![Existing testing example](${DETAIL_URL})\n`
  const { githubFake } = fakeGitHub(undefined, baseline)
  const { state, checkpoint, readReceipt } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /Recovered 1 of 2 screenshot slots.*do not upload again/u
  )
  assert.deepEqual(readReceipt().native.recoveredSlots, [
    { slot: 1, attachmentUrl: OVERVIEW_URL },
  ])
})

test("when Save changes Testing Instructions along with an interior batch, does not certify the save", async () => {
  // Arrange
  const { githubFake } = fakeGitHub((body, files, addRevision) => {
    addRevision(attachFiles(body, files).replace("restricted workflow link", "permitted workflow link "))
  }, WRAP_BASELINE)
  const { state, checkpoint } = fakeReceipt()

  // Act / Assert
  await assert.rejects(
    publishNativeScreenshots(BATCH, state, checkpoint(state), githubFake),
    /Recovered 0 of 2 screenshot slots.*do not upload again/u
  )
})

test("when an older receipt has a Screenshots section, resume still verifies the original append-only save", async () => {
  // Arrange
  const { githubFake, addRevision } = fakeGitHub(undefined, WRAP_BASELINE)
  const before = await githubFake.readPullRequest()
  const { state, checkpoint } = fakeReceipt()
  state.native = {
    before: {
      id: before.id,
      actor: before.actor,
      hash: before.hash,
      editId: before.history.nodes[0].id,
    },
    baselineHash: markdownHash(WRAP_BASELINE),
    recoveredSlots: [],
  }
  addRevision(`${WRAP_BASELINE}\n${SAVED_BODY.slice(BASELINE.length)}`)

  // Act
  const result = await publishNativeScreenshots(BATCH, state, checkpoint(state), {
    readPullRequest: githubFake.readPullRequest,
  })

  // Assert
  assert.equal(result.status, "saved")
})

function fakeGitHub(onEdit = (body, files, addRevision) => addRevision(attachFiles(body, files)), baseline = BASELINE) {
  const history = []
  const uploadAttempts = []
  addRevision(baseline)

  function addRevision(markdown, actor = "maintainer") {
    history.unshift({
      id: `revision-${history.length + 1}`,
      diff: markdown,
      deletedAt: null,
      editor: { login: actor },
    })
  }

  const githubFake = {
    async readPullRequest() {
      const markdown = history[0].diff
      return {
        id: "test-pr",
        url: PR_URL,
        actor: "maintainer",
        writable: true,
        canPush: true,
        markdown,
        hash: markdownHash(markdown),
        history: { nodes: [...history], pageInfo: { hasNextPage: false } },
      }
    },
    async checkCapability() {},
    async edit(body, files) {
      uploadAttempts.push(files)
      await onEdit(body, files, addRevision)
    },
  }
  return { githubFake, addRevision, uploadAttempts }
}

function attachFiles(body, files) {
  const urlsByPath = {
    "/staged/z-overview.png": OVERVIEW_URL,
    "/staged/a-detail.jpg": DETAIL_URL,
  }
  for (const { filePath, reference } of files) {
    body = body.replaceAll(reference, urlsByPath[filePath])
  }
  return body
}

function fakeReceipt() {
  let source
  return {
    state: {
      target: PR_URL,
      id: BATCH.id,
      transport: "gh",
      attachments: [],
      activeUpload: null,
      submission: null,
    },
    checkpoint: (state) => async () => {
      source = JSON.stringify(state)
    },
    readReceipt: () => JSON.parse(source),
  }
}
