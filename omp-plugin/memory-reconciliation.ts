import { dirname } from "node:path"

import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent"
import { withFileLock } from "@oh-my-pi/pi-utils/file-lock"

import {
  readReconciliationReceipt,
  reconcileAuthoredGlobalMemory,
  reconciliationReceiptPath,
} from "../lib/conventions-memory/reconcile-global.js"
import {
  installedPackageMatches,
  reconciliationSetting,
} from "../lib/conventions-memory/reconciliation-setting.js"
import type { InstalledConventions } from "../lib/conventions-memory/source.js"

type Completion = {
  id: string
  revision: string
  version: string
  target: { database: string; bank: string }
}

type Reconciliation = {
  ctx: ExtensionContext
  agentDirectory: string
  packageRoot: string
  statePath: string
  captured: InstalledConventions
  completion: Completion
  assertCurrentSync: () => Promise<void>
}

export async function runGlobalReconciliation({
  ctx,
  agentDirectory,
  packageRoot,
  statePath,
  captured,
  completion,
  assertCurrentSync,
}: Reconciliation): Promise<void> {
  // Project configuration may decline, but cannot authorize a global write on its own.
  const profile = nativeOptions(agentDirectory, agentDirectory)
  const project = nativeOptions(agentDirectory, ctx.cwd)
  let optedIn = false
  try {
    optedIn = await reconciliationSetting("status", profile)
    if (!optedIn) return

    await withFileLock(statePath, async () => {
      const stateDirectory = dirname(statePath)
      const path = reconciliationReceiptPath(stateDirectory, completion)
      if ((await readReconciliationReceipt(path))?.status === "complete") return

      const recheck = async () => {
        if (!(await reconciliationSetting("status", profile)) || !(await reconciliationSetting("status", project))) {
          throw new Error("Global memory reconciliation is disabled in the active profile or project.")
        }
        if (!(await installedPackageMatches(packageRoot, completion.version, project))) {
          throw new Error("The loaded MSSRT package is not the enabled installed version.")
        }

        await assertCurrentSync()
      }
      await recheck()
      await withFileLock(completion.target.database, () =>
        reconcileAuthoredGlobalMemory({ captured, completion, stateDirectory, recheck })
      )
    })
  } catch (error) {
    if (optedIn) ctx.ui.notify(`MSSRT global memory reconciliation did not finish: ${errorMessage(error)}`, "warning")
  }
}

export async function globalReconciliationCommand(
  action: "on" | "off" | "status",
  ctx: ExtensionContext,
  agentDirectory: string,
  statePath: string,
  readCompletion: () => Promise<Completion | undefined>
): Promise<void> {
  try {
    const profile = nativeOptions(agentDirectory, agentDirectory)
    const project = nativeOptions(agentDirectory, ctx.cwd)
    const enabled = await reconciliationSetting(action, profile)
    const effective = enabled && (await reconciliationSetting("status", project))
    const setting = `MSSRT global memory reconciliation: ${effective ? "on" : "off"}${enabled && !effective ? " (disabled by project override)" : ""}.`
    if (action !== "status") {
      ctx.ui.notify(`${setting} Applies on the next eligible sync or fresh OMP start.`, "info")
      return
    }

    const completion = await readCompletion()
    if (!completion) {
      ctx.ui.notify(`${setting}\nNo successful installed guidance synchronization yet.`, "info")
      return
    }

    const path = reconciliationReceiptPath(dirname(statePath), completion)
    const receipt = await readReconciliationReceipt(path)
    if (!receipt) {
      ctx.ui.notify(`${setting}\nNo reconciliation report for the last synced revision.`, "info")
      return
    }

    if (receipt.status === "pending") {
      ctx.ui.notify(`${setting}\nReconciliation is pending; the receipt does not confirm which retirements committed.\nLocal report: ${path}`, "info")
      return
    }

    const retired = receipt.decisions.filter(({ status }) => status === "retired").length
    const retained = receipt.decisions.filter(({ status }) => status === "retained").length
    ctx.ui.notify(`${setting}\nLast synced revision: ${receipt.status}; ${retired} retired, ${retained} retained.\nLocal report: ${path}`, "info")
  } catch (error) {
    ctx.ui.notify(`MSSRT global memory reconciliation: ${errorMessage(error)}`, "error")
  }
}

function nativeOptions(agentDirectory: string, cwd: string) {
  // The native CLI inherits the named profile when OMP exported one. The
  // explicit agent directory also keeps default-profile overlays isolated.
  return { cwd, env: { ...process.env, PI_CODING_AGENT_DIR: agentDirectory } }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
