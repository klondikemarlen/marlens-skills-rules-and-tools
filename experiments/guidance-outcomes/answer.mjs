import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const authorConfig = fileURLToPath(new URL("./author-config.yml", import.meta.url))

export const systemPrompt = "Answer the supplied task. Use relevant reference material when provided. Follow the requested output format."

const diagnosticRoles = new Set(["developer", "custom", "toolResult"])

export function extractAnswer(stdout, model) {
  let assistant
  let assistantCount = 0
  let completedCount = 0
  let firstNonAuthor
  for (const line of stdout.trim().split("\n")) {
    let event
    try {
      event = JSON.parse(line)
    } catch {
      throw new Error("Invalid JSON in author stream")
    }
    if (event?.type !== "message_end") continue
    completedCount++

    const role = event.message?.role
    if (role === "user") continue
    if (role === "assistant") {
      assistantCount++
      assistant = event.message
    } else if (!firstNonAuthor) {
      firstNonAuthor = diagnosticRoles.has(role) ? role : "unknown"
    }
  }

  if (firstNonAuthor) {
    throw new Error(`Unexpected non-author message_end: role=${firstNonAuthor}, completed=${completedCount}, assistants=${assistantCount}`)
  }
  if (assistantCount !== 1) throw new Error(`Expected one completed assistant message, got ${assistantCount}`)

  const observed = `${assistant.provider}/${assistant.model}`
  if (observed !== model) throw new Error(`Expected ${model}, got ${observed}`)
  if (assistant.stopReason !== "stop") throw new Error(`Assistant stopped with ${assistant.stopReason}`)
  return assistant.content.filter(block => block.type === "text").map(block => block.text).join("")
}

export function collectAnswer({ model, thinking }, prompt) {
  const cwd = mkdtempSync(join(tmpdir(), "guidance-outcome-"))
  const started = performance.now()
  try {
    const process = spawnSync("omp", [
      "--print", "--mode=json", "--no-session", "--no-tools", "--no-skills", "--no-rules",
      "--no-extensions", "--no-context-files", "--no-title", "--no-prewalk", "--offline",
      "--config", authorConfig,
      "--model", model, "--thinking", thinking, "--max-time=120", "--system-prompt", systemPrompt, prompt,
    ], { cwd, encoding: "utf8", timeout: 130_000, killSignal: "SIGKILL", maxBuffer: 8 * 1024 * 1024 })
    if (process.error) throw process.error
    if (process.status !== 0) throw new Error(`OMP exited ${process.status ?? process.signal}: ${process.stderr.trim().slice(-500)}`)
    return { answer: extractAnswer(process.stdout, model), elapsedMs: Math.round(performance.now() - started) }
  } catch (error) {
    return { error: error.message, elapsedMs: Math.round(performance.now() - started) }
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
