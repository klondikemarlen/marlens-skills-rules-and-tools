import { homedir } from "node:os"
import { fileURLToPath } from "node:url"

import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent"
import { withFileLock } from "@oh-my-pi/pi-utils/file-lock"

import { captureInstalledConventions } from "../lib/conventions-memory/source.js"
import { synchronizeDerivedMemory } from "../lib/conventions-memory/sync.js"
import {
  existingBankDatabase,
  inventoryAuthoredMemory,
  previewIndexedSources,
  retireAuthoredMemory,
} from "../lib/project-memory/reconciliation.js"
import { captureProjectKnowledge, requireReviewedHead } from "../lib/project-memory/source.js"

const help =
  "Usage: /project-memory preview <reviewed SHA> | sync <reviewed SHA> | scan <exact source bank> | retire <reviewed JSON receipt>"
const projectBank = { projectOnly: true }
const packageRoot = fileURLToPath(new URL("../", import.meta.url))

type IndexResult = {
  repository: string
  revision: string
  paths: string[]
  removedPaths: string[]
  bank: string
  database: string
  sections: number
} & (
  | { outcome: "preview"; sourceChanges: { added: string[]; retired: string[] } }
  | {
      outcome: "synchronized"
      inserted: number
      updated: number
      retired: number
      unchanged: number
    }
)

type RetainBank = { bank: string; database: string; fileIdentity: string }
type RetirementReceipt = {
  source: RetainBank
  record: { id: string; store: "working" | "episodic"; version: string }
  replacement: { repository: string; revision: string; path: string; line: number }
  review: {
    ownership: "verified" | "ambiguous"
    visibility: "authorized" | "ambiguous"
    externalization: "reviewed" | "draft" | "rejected"
    shared: "project-only" | "covered" | "missing" | "conflict"
    sharedSources?: { revision: string; path: string; line: number }[]
  }
}

export function registerProjectMemory(pi: ExtensionAPI): void {
  const { z } = pi.zod
  const retirementReceipt = z.object({
    source: z.object({
      bank: z.string().min(1),
      database: z.string().min(1),
      fileIdentity: z.string().regex(/^\d+:\d+$/u),
    }),
    record: z.object({
      id: z.string().min(1),
      store: z.enum(["working", "episodic"]),
      version: z.string().regex(/^[a-f0-9]{64}$/u),
    }),
    replacement: z.object({
      repository: z.string().min(1),
      revision: z.string().min(1),
      path: z.string().min(1),
      line: z.number().int().positive(),
    }),
    review: z.object({
      ownership: z.enum(["verified", "ambiguous"]),
      visibility: z.enum(["authorized", "ambiguous"]),
      externalization: z.enum(["reviewed", "draft", "rejected"]),
      shared: z.enum(["project-only", "covered", "missing", "conflict"]),
      sharedSources: z
        .array(
          z.object({
            revision: z.string().min(1),
            path: z.string().min(1),
            line: z.number().int().positive(),
          })
        )
        .optional(),
    }),
  })

  pi.registerCommand("project-memory", {
    description: "Index reviewed Git sources or reconcile a reviewed wrong-bank memory",
    getArgumentCompletions(prefix) {
      const matches = ["preview", "sync", "scan", "retire"]
        .filter((action) => action.startsWith(prefix))
        .map((action) => ({ value: action, label: action }))
      return matches.length ? matches : null
    },
    async handler(args, ctx) {
      const match = /^(preview|sync|scan|retire)\s+([\s\S]+)$/u.exec(args.trim())
      if (!match) {
        ctx.ui.notify(help, "info")
        return
      }
      try {
        const [, action, input] = match
        if (action === "scan") {
          const inventory = await scanAuthoredMemory(ctx, input)
          ctx.ui.notify(JSON.stringify(inventory, null, 2), "info")
        } else if (action === "retire") {
          let receipt
          try {
            receipt = retirementReceipt.parse(JSON.parse(input))
          } catch {
            throw new Error(
              "Supply a valid private reconciliation receipt. See the project-docs workflow."
            )
          }
          const result = await reconcileProjectMemory(ctx, receipt)
          ctx.ui.notify(formatRetirement(result), "info")
        } else {
          const result = await indexProjectMemory(
            ctx,
            action === "preview" ? "preview" : "sync",
            input
          )
          ctx.ui.notify(formatResult(result), "info")
        }
      } catch (error) {
        ctx.ui.notify(
          `Project memory: ${error instanceof Error ? error.message : String(error)}`,
          "error"
        )
      }
    },
  })

  pi.registerTool({
    name: "mssrt_project_memory",
    label: "Index Reviewed Project Knowledge",
    description:
      "Preview committed Git sources or, only when the user explicitly requests indexing, sync their exact reviewed revision into the current OMP project bank. Requires a committed .mssrt/project-memory.yaml selection (legacy .json is also accepted) and a full Git SHA matching HEAD. Never enables memory, changes settings, or retires authored records.",
    parameters: z.object({ action: z.enum(["preview", "sync"]), revision: z.string() }),
    approval: (input) =>
      input && typeof input === "object" && "action" in input && input.action === "preview"
        ? "read"
        : "write",
    async execute(_id, { action, revision }, _signal, _onUpdate, ctx) {
      const result = await indexProjectMemory(ctx, action, revision)
      return { content: [{ type: "text", text: formatResult(result) }], details: result }
    },
  })

  pi.registerTool({
    name: "mssrt_reconcile_project_memory",
    label: "Reconcile Reviewed Wrong-Bank Memory",
    description:
      "Scan only the explicitly selected active OMP source bank for authored IDs and versions. After the user authorizes exact retirement and complete replacement is reviewed in Git, retire one unchanged authored record from its original bank while in the owning project's OMP session. Verify ownership, visibility, and every shared clause before approving a private receipt; keep ambiguous, rejected, draft, missing, or conflicting evidence active. Never report raw memory text.",
    parameters: z.object({
      action: z.enum(["scan", "retire"]),
      bank: z.string().min(1).optional(),
      receipt: retirementReceipt.optional(),
    }),
    approval: (input) =>
      input && typeof input === "object" && "action" in input && input.action === "scan"
        ? "read"
        : "write",
    async execute(_id, request, _signal, _onUpdate, ctx) {
      if (request.action === "scan") {
        if (!request.bank) throw new Error("Supply the exact OMP source bank name before scanning.")

        const inventory = await scanAuthoredMemory(ctx, request.bank)
        return {
          content: [{ type: "text", text: JSON.stringify(inventory, null, 2) }],
          details: inventory,
        }
      }
      if (!request.receipt) throw new Error("Supply the private reviewed receipt before retiring.")

      const result = await reconcileProjectMemory(ctx, request.receipt)
      return { content: [{ type: "text", text: formatRetirement(result) }], details: result }
    },
  })
}

async function indexProjectMemory(
  ctx: ExtensionContext,
  action: "preview" | "sync",
  revision: string
): Promise<IndexResult> {
  const captured = captureProjectKnowledge(ctx.cwd, revision)
  const destination = await resolveRetainBank(ctx, projectBank)
  const source = {
    repository: captured.repository,
    revision: captured.revision,
    paths: captured.paths,
    removedPaths: captured.removedPaths,
    bank: destination.bank,
    database: destination.database,
  }
  if (action === "preview") {
    const sourceChanges = previewIndexedSources(destination, captured.owner, captured.indexedPaths)
    return { ...source, outcome: "preview", sections: captured.records.length, sourceChanges }
  }
  return withFileLock(destination.database, async () => {
    await requireSameRetainBank(ctx, destination)
    requireReviewedHead(captured.root, captured.revision)
    const imported = synchronizeDerivedMemory(destination.database, captured, captured.owner)
    return { ...source, ...imported, outcome: "synchronized" } as const
  })
}

async function scanAuthoredMemory(ctx: ExtensionContext, selectedBank: string) {
  const source = await resolveRetainBank(ctx, { projectOnly: false })
  if (source.bank !== selectedBank) {
    throw new Error(
      `OMP reports ${source.bank}, not the selected source ${selectedBank}. Nothing was scanned.`
    )
  }
  return {
    source,
    checkedAt: new Date().toISOString(),
    records: inventoryAuthoredMemory(source),
  }
}

async function reconcileProjectMemory(
  ctx: ExtensionContext,
  receipt: RetirementReceipt
): Promise<RetirementResult> {
  const { source, record, replacement, review } = receipt
  if (
    review.ownership !== "verified" ||
    review.visibility !== "authorized" ||
    review.externalization !== "reviewed"
  ) {
    throw new Error(
      "Project ownership, visibility, or reviewed externalization is unresolved. Source retained."
    )
  }
  if (review.shared !== "project-only") {
    if (review.shared !== "covered" || !review.sharedSources?.length) {
      throw new Error("Shared guidance does not yet cover all shared clauses. Source retained.")
    }
    const installed = captureInstalledConventions(packageRoot)
    const allInstalled = review.sharedSources.every(
      ({ revision, path, line }) =>
        installed.revision === revision && containsSource(installed.records, path, line)
    )
    if (!allInstalled) {
      throw new Error(
        "The cited shared coverage is not at that location in the installed MSSRT revision. Source retained."
      )
    }
  }

  const captured = captureProjectKnowledge(ctx.cwd, replacement.revision)
  if (captured.repository !== replacement.repository) {
    throw new Error("The canonical replacement belongs to another repository. Source retained.")
  }
  const replacementId = containsSource(captured.records, replacement.path, replacement.line)?.id
  if (!replacementId) {
    throw new Error(
      "The reviewed Git location is not in the selected project sources. Source retained."
    )
  }

  const destination = await resolveRetainBank(ctx, projectBank)
  if (destination.bank === source.bank || destination.fileIdentity === source.fileIdentity) {
    throw new Error("The source and destination must be separate OMP banks. Source retained.")
  }
  await requireSameRetainBank(ctx, destination)
  requireReviewedHead(captured.root, captured.revision)
  const outcome = retireAuthoredMemory(source, record, replacementId)
  return {
    outcome,
    sourceBank: source.bank,
    id: record.id,
    replacement,
    replacementId,
    destinationBank: destination.bank,
  }
}

function containsSource(
  records: { id: string; metadata_json: string }[],
  sourcePath: string,
  sourceLine: number
) {
  return records.find((record) => {
    const { path, line } = JSON.parse(record.metadata_json)
    return path === sourcePath && line === sourceLine
  })
}

type RetirementResult = {
  outcome: "retired" | "already-retired"
  sourceBank: string
  id: string
  replacement: RetirementReceipt["replacement"]
  replacementId: string
  destinationBank: string
}

function formatRetirement(result: RetirementResult): string {
  const { repository, revision, path, line } = result.replacement
  return [
    `Source ${result.outcome}: ${result.sourceBank} / ${result.id}`,
    `Git replacement: ${repository} @ ${revision}:${path} (line ${line})`,
    `Index not verified in ${result.destinationBank}. Run /project-memory sync ${revision}, then check fresh recall.`,
  ].join("\n")
}

type BankScope = { projectOnly: boolean }

async function resolveRetainBank(
  ctx: ExtensionContext,
  { projectOnly }: BankScope
): Promise<RetainBank> {
  const status = await ctx.memory?.status()
  if (
    status?.backend !== "mnemopi" ||
    !status.active ||
    !status.writable ||
    !status.searchable ||
    !status.retainBank ||
    status.recallBanks?.[0] !== status.retainBank ||
    !status.database
  ) {
    throw new Error(
      "OMP did not report an active Mnemopi retain bank and database. Check /memory diagnose."
    )
  }
  if (
    projectOnly &&
    (status.retainBank === "default" ||
      !["per-project", "per-project-tagged"].includes(status.scope ?? "") ||
      (status.scope === "per-project-tagged" && status.recallBanks.length < 2))
  ) {
    throw new Error(
      "OMP did not resolve a separate project bank. Nothing was written to shared memory."
    )
  }

  const database = status.database.replace(/^~(?=$|[/\\])/u, homedir())
  return { bank: status.retainBank, database, fileIdentity: existingBankDatabase(database) }
}

async function requireSameRetainBank(ctx: ExtensionContext, expected: RetainBank) {
  const current = await resolveRetainBank(ctx, projectBank)
  if (
    current.bank !== expected.bank ||
    current.database !== expected.database ||
    current.fileIdentity !== expected.fileIdentity
  ) {
    throw new Error("The active OMP bank changed; nothing was written. Preview again.")
  }
}

function formatResult(result: IndexResult): string {
  const summary = [
    `Project memory ${result.outcome}: ${result.repository} @ ${result.revision}`,
    `Destination: ${result.bank} (${result.database})`,
    `${result.sections} sections from ${result.paths.length - result.removedPaths.length} selected files`,
  ]
  if (result.removedPaths.length)
    summary.push(`Missing at this revision: ${result.removedPaths.join(", ")}`)
  if (result.outcome === "synchronized") {
    summary.push(
      `${result.inserted} added; ${result.updated} updated; ${result.retired} retired; ${result.unchanged} unchanged.`
    )
  } else {
    summary.push(`Selected files: ${result.paths.join(", ") || "none"}`)
    summary.push(`Sources to add: ${result.sourceChanges.added.join(", ") || "none"}`)
    summary.push(`Sources to retire: ${result.sourceChanges.retired.join(", ") || "none"}`)
    summary.push("Preview only; no memory records changed.")
  }
  return summary.join("\n")
}
