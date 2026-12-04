const contrasts = [["item", "none"], ["collection", "none"], ["collection", "item"]]

function compare(blocks, treatment, control) {
  let wins = 0, losses = 0, bothPassed = 0, bothFailed = 0, unavailable = 0
  for (const block of blocks) {
    const a = block[treatment]?.pass
    const b = block[control]?.pass
    if (typeof a !== "boolean" || typeof b !== "boolean") unavailable++
    else if (a && !b) wins++
    else if (b && !a) losses++
    else if (a) bothPassed++
    else bothFailed++
  }
  const completed = wins + losses + bothPassed + bothFailed
  return { treatment, control, completed, unavailable, wins, losses, bothPassed, bothFailed,
    pairedDifference: completed ? (wins - losses) / completed : null }
}

export function summarize(plan, results) {
  const blocks = plan.blocks.map(() => ({}))
  const observedTargets = new Set()
  let errors = 0
  for (const row of results) {
    const planned = plan.blocks[row.block]
    if (!planned?.order.includes(row.arm) || Object.hasOwn(blocks[row.block], row.arm)) {
      throw new Error("Unexpected or duplicate result")
    }
    if (typeof row.error === "string") {
      if (row.pass !== undefined) throw new Error("Error result cannot have a score")
      errors++
    } else if (typeof row.pass !== "boolean") {
      throw new Error("Missing score")
    }
    blocks[row.block][row.arm] = row
    if (typeof blocks[row.block].none?.pass === "boolean" && typeof blocks[row.block].item?.pass === "boolean") {
      observedTargets.add(planned.target)
    }
  }
  const compareAll = subset => contrasts.map(([a, b]) => compare(subset, a, b))
  const perCase = [...new Set(plan.blocks.map(block => block.caseId))].map(caseId => {
    const subset = blocks.filter((_, i) => plan.blocks[i].caseId === caseId)
    return { caseId, target: plan.blocks.find(block => block.caseId === caseId).target, contrasts: compareAll(subset) }
  })
  return { revision: plan.revision, model: plan.model, itemsInCorpus: plan.itemCount,
    itemsWithScoredComparison: observedTargets.size, itemsWithoutScoredComparison: plan.itemCount - observedTargets.size,
    errors, missing: blocks.length * 3 - results.length, contrasts: compareAll(blocks), perCase }
}
