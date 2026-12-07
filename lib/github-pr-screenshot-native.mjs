import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { constants, createReadStream, createWriteStream } from "node:fs"
import { mkdtemp, open, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { extname, join } from "node:path"
import { pipeline } from "node:stream/promises"
import { setTimeout as delay } from "node:timers/promises"
import { promisify } from "node:util"

import {
  auditScreenshotHistory,
  readScreenshotPullRequest,
  requireFreshScreenshotBody,
  screenshotBodyVersion,
} from "./github-pr-screenshot-history.mjs"
import {
  appendScreenshotBatch,
  screenshotBatchBlock,
  screenshotPlacement,
} from "./github-pr-screenshot-markdown.mjs"

const run = promisify(execFile)
const ATTACHMENT_URL = /^https:\/\/github\.com\/user-attachments\/assets\/[\w-]+$/u
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"])
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const FALLBACK_PLACEMENT = screenshotPlacement("")

export async function publishNativeScreenshots(batch, state, checkpoint, github) {
  let editFailure
  if (!state.native) {
    await github.checkCapability()
    const pullRequest = await github.readPullRequest()
    requireNativeAccess(pullRequest)
    const before = nativeBodyVersion(pullRequest)
    const baseline = rawBody(pullRequest)
    const files = nativeFiles(batch)

    if (baseline.includes(batch.marker)) {
      throw new Error("The PR already contains this batch. Inspect its description before publishing.")
    }

    // gh also resolves escaped punctuation and percent-encoded attachment destinations.
    const aliasSpellings = baseline.replace(/\\([^\w\s])/gu, "$1")
      .replace(/%([0-9a-f]{2})/giu, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    if (files.some(({ reference }) => aliasSpellings.includes(reference.slice(2)))) {
      throw new Error("The PR already uses a native staging alias. No screenshots were uploaded.")
    }

    const placement = screenshotPlacement(baseline)
    const body = appendScreenshotBatch(baseline, batch, files.map(({ reference }) => reference), placement)
    state.native = { before, baselineHash: bodyHash(baseline), recoveredSlots: [] }
    if (placement.existing) {
      state.native.sectionSuffixLength = baseline.length - placement.offset
    }

    await checkpoint()

    try {
      const fresh = await github.readPullRequest()
      requireNativeFreshness(fresh, before, state.native.baselineHash)
    } catch (error) {
      delete state.native
      await checkpoint()
      throw error
    }

    try {
      await github.edit(body, files)
    } catch (error) {
      if (error instanceof NativePreflightError) {
        delete state.native
        await checkpoint()
        throw error
      }

      // A failed or interrupted command can leave uploaded assets or a partially saved body.
      editFailure = error
    }
  }

  return reconcileNativeEdit(batch, state, checkpoint, github, editFailure)
}

export function createNativeScreenshotClient(batch) {
  const target = { owner: batch.owner, repo: batch.repo, number: batch.number, prUrl: batch.prUrl }
  let checkedActor
  let lastRead

  return {
    async checkCapability() {
      let help
      try {
        const { stdout } = await runGh(["pr", "edit", "--help"])
        help = stdout
      } catch {
        throw new Error("Could not inspect `gh pr edit`. Native screenshots require an attachment-capable GitHub CLI.")
      }

      if (!/^\s+--attach\s/mu.test(help)) {
        throw new Error("This GitHub CLI lacks `gh pr edit --attach`. Use an attachment-capable gh (2.99.0 or later).")
      }

      try {
        const { stdout } = await runGh(["api", "user", "--hostname", "github.com", "--jq", ".login"])
        checkedActor = stdout.trim()
        if (!/^[\w-]+$/u.test(checkedActor)) {
          throw new Error("No GitHub user login")
        }
      } catch {
        throw new Error("Native attachments require a supported GitHub.com user login; GitHub App installation and Actions tokens are not supported. Check `gh auth status --hostname github.com`.")
      }
    },

    async readPullRequest() {
      lastRead = await readScreenshotPullRequest(target)
      if (checkedActor && lastRead.actor !== checkedActor) {
        throw new Error("The GitHub CLI account changed during publication. Confirm the active github.com login.")
      }

      return lastRead
    },

    async edit(body, files) {
      const pinned = lastRead
      if (!checkedActor || !pinned || pinned.actor !== checkedActor) {
        throw new NativePreflightError("The PR and GitHub CLI login must be checked before native publication.")
      }

      const directory = await makeStageDirectory()
      try {
        const args = ["pr", "edit", pinned.url, "--body-file", "body.md"]
        try {
          for (const [index, file] of files.entries()) {
            const expectedAlias = `./slot-${index + 1}${extname(file.filePath).toLowerCase()}`
            if (file.reference !== expectedAlias || !IMAGE_EXTENSIONS.has(extname(expectedAlias))) {
              throw new NativePreflightError(`Screenshot ${index + 1} has an invalid staging alias.`)
            }

            await stageScreenshot(file, index, directory)
            args.push("--attach", file.reference)
          }

          await writeFile(join(directory, "body.md"), body, { flag: "wx", mode: 0o600 })
          for (const [index, file] of files.entries()) {
            await requireApprovedHash(join(directory, file.reference), file.hash, index)
          }

          const fresh = await readScreenshotPullRequest(target)
          requireNativeFreshness(fresh, nativeBodyVersion(pinned), bodyHash(rawBody(pinned)))
        } catch (error) {
          if (error instanceof NativePreflightError) {
            throw error
          }

          throw new NativePreflightError("Could not stage or recheck the exact PR and GitHub account. No write was attempted.")
        }

        await runGh(args, { cwd: directory, timeout: 120_000 })
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
    },
  }
}

function nativeFiles(batch) {
  if (batch.screenshots.length > 50) {
    throw new Error("Native gh can attach at most 50 screenshots per approved batch.")
  }

  return batch.screenshots.map(({ filePath, hash }, index) => {
    const extension = extname(filePath).toLowerCase()
    if (!IMAGE_EXTENSIONS.has(extension)) {
      throw new Error(`Screenshot ${index + 1} needs a PNG, JPEG, GIF, WebP, or SVG file for native attachments.`)
    }

    return { filePath, hash, reference: `./slot-${index + 1}${extension}` }
  })
}

async function reconcileNativeEdit(batch, state, checkpoint, github, editFailure) {
  const receipt = state.native
  let observed
  try {
    observed = await github.readPullRequest()
    if (editFailure && bodyHash(rawBody(observed)) === receipt.baselineHash) {
      await delay(250)
      observed = await github.readPullRequest()
    }
  } catch {
    throw new Error("The native edit may have written, but read-back failed. Use `resume` to inspect it without uploading again.")
  }

  if (observed.id !== receipt.before.id || observed.actor !== receipt.before.actor) {
    throw new Error("Read-back resolved a different PR or GitHub account. Restore the original login and use `resume`; do not upload again.")
  }

  const references = nativeFiles(batch).map(({ reference }) => reference)
  const savedBody = rawBody(observed)
  const { baseline, placement, recoveredSlots } = readNativeSlots(savedBody, batch, references, receipt)
  if (recoveredSlots.length) {
    receipt.recoveredSlots = recoveredSlots
  }

  const destinations = [...references]
  for (const { slot, attachmentUrl } of recoveredSlots) {
    destinations[slot - 1] = attachmentUrl
  }

  let history
  if (baseline !== undefined) {
    const expectedBody = appendScreenshotBatch(baseline, batch, destinations, placement)
    if (withoutTerminalNewline(savedBody) === withoutTerminalNewline(expectedBody)) {
      history = auditNativeEdit(observed, receipt.before, batch.marker)
    }
  }

  if (
    history?.status === "repairable" &&
    observed.history.nodes[1].diff.startsWith(baseline) &&
    bodyHash(observed.history.nodes[2].diff) === receipt.baselineHash
  ) {
    receipt.concurrentEditId = observed.history.nodes[1].id
  }

  if (history?.status === "verified" && recoveredSlots.length === references.length) {
    state.attachments = destinations
    await checkpoint()
    return {
      status: "saved",
      prUrl: observed.url,
      attachments: batch.screenshots.map(({ caption, route }, index) => ({
        caption,
        route,
        attachmentUrl: destinations[index],
        saved: true,
        rendered: false,
      })),
    }
  }

  state.attachments = []
  await checkpoint()
  if (receipt.concurrentEditId) {
    throw new Error(`A concurrent append is recoverable from PR history revision ${receipt.concurrentEditId}. Review that revision and the receipt before repairing the description manually; no retry was attempted.`)
  }

  const failure = nativeFailureMessage(editFailure)
  throw new Error(`${failure} Recovered ${receipt.recoveredSlots.length} of ${references.length} screenshot slots in the private receipt. Inspect the PR description and its edit history; do not upload again.`)
}

function readNativeSlots(savedBody, batch, references, receipt) {
  const markerIndex = savedBody.indexOf(batch.marker)
  if (
    markerIndex === -1 ||
    (markerIndex > 0 && savedBody[markerIndex - 1] !== "\n") ||
    savedBody.indexOf(batch.marker, markerIndex + batch.marker.length) !== -1
  ) {
    return { recoveredSlots: [] }
  }

  const suffixStart = savedBody.length - (receipt.sectionSuffixLength ?? 0)
  if (suffixStart < markerIndex + batch.marker.length) return { recoveredSlots: [] }

  const prefix = savedBody.slice(0, markerIndex)
  const suffix = savedBody.slice(suffixStart)
  const baseline = recoverNativeBaseline(prefix, suffix, receipt.baselineHash)
  let placement = { ...FALLBACK_PLACEMENT, offset: baseline?.length }

  // Receipts without a section boundary used the original append-only layout.
  if (receipt.sectionSuffixLength !== undefined) {
    if (baseline === undefined) return { recoveredSlots: [] }

    placement = screenshotPlacement(baseline)
    if (!placement.existing || placement.offset !== baseline.length - suffix.length) {
      return { recoveredSlots: [] }
    }
  }

  const expectedLines = screenshotBatchBlock(batch, references, placement).split("\n")
  const savedLines = savedBody.slice(markerIndex, suffixStart).split("\n")
  const slots = []

  for (const [index, { alt }] of batch.screenshots.entries()) {
    const imagePrefix = `![${alt}](`
    const imageLine = expectedLines.indexOf(`${imagePrefix}${references[index]})`)
    // A partial result retains its intended slot only when its caption and route still match.
    const context = expectedLines.slice(imageLine - 4, imageLine)
    const line = savedLines[imageLine]
    if (
      !line?.startsWith(imagePrefix) ||
      !line.endsWith(")") ||
      !context.every((expected, offset) => savedLines[imageLine - 4 + offset] === expected)
    ) {
      continue
    }

    const attachmentUrl = line.slice(imagePrefix.length, -1)
    if (ATTACHMENT_URL.test(attachmentUrl) && !prefix.includes(attachmentUrl) && !suffix.includes(attachmentUrl)) {
      slots.push({ slot: index + 1, attachmentUrl })
    }
  }

  const recoveredSlots = slots.filter(({ attachmentUrl }) =>
    slots.findIndex((slot) => slot.attachmentUrl === attachmentUrl) ===
    slots.findLastIndex((slot) => slot.attachmentUrl === attachmentUrl)
  )
  return { baseline, placement, recoveredSlots }
}

function recoverNativeBaseline(prefix, suffix, baselineHash) {
  // Only the zero to two newlines inserted before the marker can belong to the batch.
  for (let padding = 0; padding <= 2; padding += 1) {
    const candidate = prefix + suffix
    if (bodyHash(candidate) === baselineHash) return candidate
    if (!prefix.endsWith("\n")) break

    prefix = prefix.slice(0, -1)
  }
}

function auditNativeEdit(observed, before, marker) {
  let baseline = before
  if (before.editId === null) {
    // On the first edit GitHub materializes both the creation snapshot and the new revision.
    const original = observed.history?.nodes?.at(-1)
    if (observed.history?.pageInfo?.hasNextPage !== false || !original?.id) {
      return { status: "ambiguous" }
    }
    baseline = { ...before, editId: original.id }
  }

  try {
    return auditScreenshotHistory(observed, baseline, observed.hash, marker)
  } catch {
    return { status: "ambiguous" }
  }
}

function nativeBodyVersion(pullRequest) {
  if (
    pullRequest.history?.pageInfo?.hasNextPage === false &&
    pullRequest.history.nodes?.length === 0 &&
    pullRequest.latestEditedAt === null
  ) {
    return { id: pullRequest.id, actor: pullRequest.actor, hash: pullRequest.hash, editId: null }
  }

  return screenshotBodyVersion(pullRequest)
}

function requireNativeAccess(pullRequest) {
  if (!pullRequest.writable || pullRequest.canPush !== true) {
    throw new NativePreflightError("Native attachments require an open, editable PR and push access to its GitHub repository.")
  }
}

function requireNativeFreshness(pullRequest, before, baselineHash) {
  requireNativeAccess(pullRequest)
  if (bodyHash(rawBody(pullRequest)) !== baselineHash) {
    throw new NativePreflightError("The PR body or its edit revision changed. No write was attempted; inspect the description before resuming.")
  }

  if (before.editId !== null) {
    requireFreshScreenshotBody(pullRequest, before)
    return
  }

  const now = nativeBodyVersion(pullRequest)
  if (now.id !== before.id || now.actor !== before.actor || now.editId !== null) {
    throw new NativePreflightError("The PR edit revision changed or the GitHub account no longer matches. No write was attempted; inspect the description before resuming.")
  }
}

class NativePreflightError extends Error {}

async function makeStageDirectory() {
  try {
    return await mkdtemp(join(tmpdir(), "mssrt-pr-screenshots-"))
  } catch {
    throw new NativePreflightError("Could not create a private native staging directory. No write was attempted.")
  }
}

async function stageScreenshot(file, index, directory) {
  const capture = await open(file.filePath, constants.O_RDONLY | constants.O_NONBLOCK)
  try {
    const info = await capture.stat()
    if (!info.isFile() || info.size === 0 || info.size > MAX_IMAGE_BYTES) {
      throw new NativePreflightError(`Screenshot ${index + 1} must be a non-empty image no larger than 10 MiB.`)
    }

    await pipeline(
      capture.createReadStream(),
      createWriteStream(join(directory, file.reference), { flags: "wx", mode: 0o600 })
    )
  } finally {
    await capture.close()
  }
}

async function requireApprovedHash(stagedPath, approvedHash, index) {
  const hash = createHash("sha256")
  for await (const chunk of createReadStream(stagedPath)) {
    hash.update(chunk)
  }

  if (hash.digest("hex") !== approvedHash) {
    throw new NativePreflightError(`Screenshot ${index + 1} changed after preview. Restore the approved capture before continuing.`)
  }
}

function runGh(args, options) {
  return run("gh", args, {
    env: { ...process.env, GH_PROMPT_DISABLED: "1", GH_NO_UPDATE_NOTIFIER: "1", GH_DEBUG: "", NO_COLOR: "1" },
    timeout: 15_000,
    ...options,
  })
}

function nativeFailureMessage(error) {
  const detail = error?.stderr
  if (typeof detail === "string") {
    if (/unsupported authentication|attaching files requires (?:write|push) access/iu.test(detail)) {
      return "GitHub refused native attachments for this credential or repository permission."
    }
  }

  return "The native edit could not be reconciled safely."
}

function bodyHash(body) {
  return createHash("sha256").update(body).digest("hex")
}

function rawBody(pullRequest) {
  return pullRequest.rawMarkdown ?? pullRequest.markdown
}

function withoutTerminalNewline(body) {
  return body.endsWith("\n") ? body.slice(0, -1) : body
}
