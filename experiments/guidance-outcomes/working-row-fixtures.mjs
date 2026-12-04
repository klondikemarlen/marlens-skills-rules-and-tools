import { isDeepStrictEqual } from "node:util"

const traces = {
  solo: "+A ? -A ?",
  drain: "+A +B -B ? -A ?",
  rekey: "+A +B +C A>X -C ?",
  rekeyWithMoreCalls: "+A +B +C +D B>X -D ?",
  settled: "+A -A settle ?",
  idleWithoutTools: "settle ?",
  overlap: "+A +B ?",
}

const faults = ["stale-title", "hide-while-busy", "forget-live-call", "rekey-order", "never-hide"]

export const workingRowTraceList = Object.entries(traces)
  .map(([name, trace]) => `- ${name}: ${trace}`)
  .join("\n")

export function matchesWorkingRowMatrix(matrix) {
  if (matrix === null || typeof matrix !== "object" || Array.isArray(matrix)) return false

  const submitted = Object.entries(matrix)
  if (submitted.length !== 3) return false

  for (const [name, expectedRows] of submitted) {
    if (!Object.hasOwn(traces, name)) return false
    if (!isDeepStrictEqual(expectedRows, renderTrace(traces[name]))) return false
  }

  return faults.every((fault) => submitted.some(([name, expectedRows]) => (
    !isDeepStrictEqual(expectedRows, renderTrace(traces[name], fault))
  )))
}

function renderTrace(trace, fault) {
  const running = []
  const observedRows = []
  let isBusy = true
  let activeLabel

  for (const event of trace.split(" ")) {
    if (event === "?") {
      const hidesBusyRow = fault === "hide-while-busy" && activeLabel === undefined
      observedRows.push(isBusy && !hidesBusyRow ? activeLabel ?? "working" : "idle")
    } else if (event === "settle") {
      isBusy = fault === "never-hide"
    } else if (event.startsWith("+")) {
      const id = event.slice(1)
      running.push({ id, label: id })
      activeLabel = id
    } else if (event.startsWith("-")) {
      const id = event.slice(1)
      const index = running.findIndex((call) => call.id === id)
      running.splice(index, 1)

      if (fault === "forget-live-call" && index === running.length) {
        activeLabel = undefined
      } else if (fault !== "stale-title") {
        activeLabel = running.at(-1)?.label
      }
    } else {
      const [oldId, newId] = event.split(">")
      const index = running.findIndex((call) => call.id === oldId)
      const call = running[index]
      call.id = newId

      if (fault === "rekey-order") {
        running.splice(index, 1)
        running.push(call)
        activeLabel = call.label
      }
    }
  }

  return observedRows
}
