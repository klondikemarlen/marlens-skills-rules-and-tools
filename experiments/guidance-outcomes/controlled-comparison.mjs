import { createHash } from "node:crypto"

const comparisons = {
  retrieval: [
    ["item", "none"],
    ["collection", "none"],
    ["collection", "item"],
  ],
  factorial: [
    ["first", "background"],
    ["both", "second"],
    ["second", "background"],
    ["both", "first"],
  ],
  rewrite: [["candidate", "original"]],
}

export function comparisonPairs(design = "retrieval") {
  if (!Object.hasOwn(comparisons, design)) throw new Error("Unknown comparison design")

  return comparisons[design]
}

export function prepareControlledComparison({ layout, factors, rewrite }, items, budget) {
  if (!Array.isArray(layout) || new Set(layout).size !== layout.length) {
    throw new Error("The controlled layout must list each context item once")
  }
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const baseline = layout.map((id) => {
    const item = itemsById.get(id)
    if (!item) throw new Error("The controlled layout names an unknown guidance item")

    return item
  })
  if (
    Array.isArray(factors) &&
    !rewrite &&
    factors.length === 2 &&
    new Set(factors).size === 2 &&
    factors.every((id) => layout.includes(id))
  ) {
    const [first, second] = factors
    const contexts = {
      background: baseline.filter((item) => item.id !== first && item.id !== second),
      first: baseline.filter((item) => item.id !== second),
      second: baseline.filter((item) => item.id !== first),
      both: baseline,
    }
    checkBudget(contexts, budget)
    return { design: "factorial", layout, factors, contexts }
  }

  if (
    !factors &&
    rewrite &&
    layout.includes(rewrite.target) &&
    typeof rewrite.text === "string" &&
    rewrite.text.trim()
  ) {
    if (itemsById.get(rewrite.target).text === rewrite.text)
      throw new Error("A rewrite must change the target wording")

    const identity = createHash("sha256").update(rewrite.text).digest("hex")
    const candidate = { id: rewrite.target, text: rewrite.text }
    const contexts = {
      original: baseline,
      candidate: baseline.map((item) => (item.id === rewrite.target ? candidate : item)),
    }
    checkBudget(contexts, budget)
    return {
      design: "rewrite",
      layout,
      rewrite,
      candidateIdentity: `${rewrite.target}@rewrite:${identity}`,
      contexts,
    }
  }

  throw new Error(
    "Choose two distinct factors in the layout, or one replacement for a target in the layout"
  )
}

function checkBudget(contexts, budget) {
  if (Object.values(contexts).some((items) => JSON.stringify(items).length > budget)) {
    throw new Error("Controlled context exceeds the frozen budget; no items were removed")
  }
}

export function summarizeControlledComparison(plan, rows) {
  const byBlock = plan.blocks.map(() => new Map())
  for (const row of rows) {
    const block = plan.blocks[row.block]
    const attempts = byBlock[row.block]
    if (!Number.isInteger(row.block) || !block?.order.includes(row.arm) || attempts.has(row.arm)) {
      throw new Error("Unexpected or duplicate controlled result")
    }
    if (JSON.stringify(block.contextIds[row.arm]) !== JSON.stringify(row.contextIds)) {
      throw new Error("Controlled result changed the frozen context")
    }
    if (typeof row.error === "string" && row.pass !== undefined) {
      throw new Error("An unavailable controlled attempt cannot have a score")
    }
    attempts.set(row.arm, row)
  }
  const blocks = plan.blocks.map(({ caseId, role, design, order }, index) => {
    const attempts = byBlock[index]
    const statuses = Object.fromEntries(
      order.map((arm) => {
        const row = attempts.get(arm)
        if (!row) return [arm, "missing"]
        if (typeof row.error === "string") return [arm, "error"]
        if (typeof row.pass !== "boolean") throw new Error("Missing controlled score")

        return [arm, row.pass ? "pass" : "fail"]
      })
    )
    const complete = order.every((arm) => typeof attempts.get(arm)?.pass === "boolean")
    const result = { block: index, caseId, role, statuses }
    if (!complete) return { ...result, effects: null }

    const effects = Object.fromEntries(
      comparisonPairs(design).map(([treatment, control]) => [
        `${treatment}-${control}`,
        Number(attempts.get(treatment).pass) - Number(attempts.get(control).pass),
      ])
    )
    if (design === "factorial")
      effects.interaction = effects["both-second"] - effects["first-background"]

    return { ...result, effects }
  })
  return {
    revision: plan.revision,
    design: plan.blocks[0].design,
    routes: plan.routes,
    blocks,
    errors: rows.filter((row) => typeof row.error === "string").length,
    incomplete: blocks.filter((block) => block.effects === null).length,
  }
}
