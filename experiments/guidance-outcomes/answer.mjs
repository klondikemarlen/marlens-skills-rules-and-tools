import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const authorConfig = fileURLToPath(new URL("./author-config.yml", import.meta.url))

export const systemPrompt = "Answer the supplied task. Use relevant reference material when provided. Follow the requested output format."

export function extractAnswer(stdout, model) {
  const messages = []
  for (const line of stdout.trim().split("\n")) {
    const event = JSON.parse(line)
    if (event.type !== "message_end") continue

    if (event.message.role === "user") continue
    if (event.message.role !== "assistant") throw new Error("Unexpected non-author message")
    messages.push(event.message)
  }

  if (messages.length !== 1) throw new Error(`Expected one completed assistant message, got ${messages.length}`)
  const [message] = messages
  const observed = `${message.provider}/${message.model}`
  if (observed !== model) throw new Error(`Expected ${model}, got ${observed}`)
  if (message.stopReason !== "stop") throw new Error(`Assistant stopped with ${message.stopReason}`)
  return message.content.filter(block => block.type === "text").map(block => block.text).join("")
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
