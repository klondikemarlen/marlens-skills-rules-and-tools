import { execFile } from "node:child_process"
import { promisify } from "node:util"

import manifest from "../../package.json" with { type: "json" }

const execFileAsync = promisify(execFile)
const SETTING = "reconcileAuthoredGlobalMemory"
const NATIVE_CONFIG = ["plugin", "config"]

export async function reconciliationSetting(action, options) {
  if (action === "on" || action === "off") {
    await omp([...NATIVE_CONFIG, "set", manifest.name, SETTING, String(action === "on")], options)
  }

  const result = await omp([...NATIVE_CONFIG, "get", manifest.name, SETTING, "--json"], options)
  const value = result[SETTING]
  if (typeof value !== "boolean") {
    throw new Error("OMP did not return the global memory reconciliation setting. Restart with the current installed MSSRT package.")
  }

  return value
}

export async function installedPackageMatches(packageRoot, version, options) {
  const { npm } = await omp(["plugin", "list", "--json"], options)
  const installed = npm?.find(({ name }) => name === manifest.name)
  if (!installed?.enabled || installed.version !== version) return false

  const { realpath } = await import("node:fs/promises")
  return (await realpath(installed.path)) === (await realpath(packageRoot))
}

async function omp(args, options) {
  const { stdout } = await execFileAsync("omp", args, { ...options, timeout: 5_000 })
  return args.includes("--json") ? JSON.parse(stdout) : undefined
}
