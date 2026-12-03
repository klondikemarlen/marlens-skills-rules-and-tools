import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent"
import { withFileLock } from "@oh-my-pi/pi-utils/file-lock"
import { realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { isAbsolute, resolve } from "node:path"

import { synchronizeDerivedMemory } from "../lib/conventions-memory/sync.js"
import { captureProjectKnowledge } from "../lib/project-memory/source.js"

const help = "Usage: /project-memory preview <reviewed SHA> | sync <reviewed SHA>"

type IndexResult = {
  repository: string
  revision: string
  paths: string[]
  removedPaths: string[]
  bank: string
  database: string
  sections: number
} & (
  | { outcome: "preview" }
  | { outcome: "synchronized"; inserted: number; updated: number; retired: number; unchanged: number }
)

export function registerProjectMemory(pi: ExtensionAPI): void {
  const { z } = pi.zod

  pi.registerCommand("project-memory", {
    description: "Preview or index reviewed Git sources in the current OMP project bank",
    getArgumentCompletions(prefix) {
      const matches = ["preview", "sync"]
        .filter((action) => action.startsWith(prefix))
        .map((action) => ({ value: action, label: action }))
      return matches.length ? matches : null
    },
    async handler(args, ctx) {
      const match = /^(preview|sync)\s+(\S+)$/u.exec(args.trim())
      if (!match) {
        ctx.ui.notify(help, "info")
        return
      }
      try {
        const action = match[1] === "preview" ? "preview" : "sync"
        const result = await indexProjectMemory(ctx, action, match[2])
        ctx.ui.notify(formatResult(result), "info")
      } catch (error) {
        ctx.ui.notify(`Project memory: ${error instanceof Error ? error.message : String(error)}`, "error")
      }
    },
  })

  pi.registerTool({
    name: "mssrt_project_memory",
    label: "Index Reviewed Project Knowledge",
    description:
      "Preview committed Git sources or, only when the user explicitly requests indexing, sync their exact reviewed revision into the current OMP project bank. Requires a committed .mssrt/project-memory.json selection and a full Git SHA matching HEAD. Never enables memory, changes settings, or retires authored records.",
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
}

async function indexProjectMemory(
  ctx: ExtensionContext,
  action: "preview" | "sync",
  revision: string
): Promise<IndexResult> {
  const captured = captureProjectKnowledge(ctx.cwd, revision)
  const destination = await resolveRetainBank(ctx, { projectOnly: true })
  const source = {
    repository: captured.repository,
    revision: captured.revision,
    paths: captured.paths,
    removedPaths: captured.removedPaths,
    bank: destination.bank,
    database: destination.database,
  }
  if (action === "preview") {
    return { ...source, outcome: "preview", sections: captured.records.length }
  }
  return withFileLock(destination.database, async () => {
    await requireSameRetainBank(ctx, destination, { projectOnly: true })
    const imported = synchronizeDerivedMemory(destination.database, captured, captured.owner)
    return { ...source, ...imported, outcome: "synchronized" } as const
  })
}

type RetainBank = { bank: string; database: string }
type BankScope = { projectOnly: boolean }

async function resolveRetainBank(ctx: ExtensionContext, { projectOnly }: BankScope): Promise<RetainBank> {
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
    throw new Error("OMP did not report an active Mnemopi retain bank and database. Check /memory diagnose.")
  }
  if (
    projectOnly &&
    (status.retainBank === "default" ||
      !["per-project", "per-project-tagged"].includes(status.scope ?? "") ||
      (status.scope === "per-project-tagged" && status.recallBanks.length < 2))
  ) {
    throw new Error("OMP did not resolve a separate project bank. Nothing was written to shared memory.")
  }

  const database = status.database.replace(/^~(?=$|[/\\])/u, homedir())
  if (!isAbsolute(database) || await realpath(database) !== resolve(database)) {
    throw new Error("OMP's retain database must be an absolute, unaliased existing path.")
  }
  const file = await stat(database)
  if (!file.isFile() || file.nlink !== 1) {
    throw new Error("OMP's retain database must be a single regular file.")
  }
  return { bank: status.retainBank, database }
}

async function requireSameRetainBank(ctx: ExtensionContext, expected: RetainBank, scope: BankScope) {
  const current = await resolveRetainBank(ctx, scope)
  if (current.bank !== expected.bank || current.database !== expected.database) {
    throw new Error("The active OMP bank changed; nothing was written. Preview again.")
  }
}

function formatResult(result: IndexResult): string {
  const summary = [
    `Project memory ${result.outcome}: ${result.repository} @ ${result.revision}`,
    `Destination: ${result.bank} (${result.database})`,
    `${result.sections} sections from ${result.paths.length - result.removedPaths.length} selected files`,
  ]
  if (result.removedPaths.length) summary.push(`Missing at this revision: ${result.removedPaths.join(", ")}`)
  if (result.outcome === "synchronized") {
    summary.push(`${result.inserted} added; ${result.updated} updated; ${result.retired} retired; ${result.unchanged} unchanged.`)
  } else {
    summary.push(`Selected files: ${result.paths.join(", ") || "none"}`)
    summary.push("Preview only; no memory records changed.")
  }
  return summary.join("\n")
}
