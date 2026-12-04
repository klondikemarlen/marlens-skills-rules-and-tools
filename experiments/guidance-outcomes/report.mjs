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

function missingOutcomeBounds(blocks, treatment, control) {
  let minimum = 0
  let maximum = 0
  for (const block of blocks) {
    const a = block[treatment]?.pass
    const b = block[control]?.pass
    minimum += Number(a ?? false) - Number(b ?? true)
    maximum += Number(a ?? true) - Number(b ?? false)
  }
  return [minimum / blocks.length, maximum / blocks.length]
}

function summarizeStrata(perCase, routes) {
  const groups = new Map()
  for (const task of perCase) {
    const key = JSON.stringify([task.role, task.kind])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(task)
  }
  return Array.from(groups.values(), tasks => {
    const { role, kind } = tasks[0]
    const effects = contrasts.map(([treatment, control], i) => {
      let lower = 0
      let upper = 0
      let sum = 0
      let scoredCases = 0
      for (const task of tasks) {
        const { pairedDifference, missingBounds } = task.contrasts[i]
        lower += missingBounds[0]
        upper += missingBounds[1]
        if (pairedDifference !== null) {
          scoredCases++
          sum += pairedDifference
        }
      }
      return { treatment, control, scoredCases,
        meanCaseDifference: scoredCases === tasks.length ? sum / scoredCases : null,
        missingBounds: [lower / tasks.length, upper / tasks.length] }
    })
    return { ...routes[role], kind, distinctCases: tasks.length, effects }
  })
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
    const task = plan.blocks.find(block => block.caseId === caseId)
    const effects = compareAll(subset)
    if (!plan.routes) return { caseId, target: task.target, contrasts: effects }
    for (const effect of effects) {
      effect.missingBounds = missingOutcomeBounds(subset, effect.treatment, effect.control)
    }
    return { caseId, target: task.target, role: task.role, kind: task.kind, scheduledBlocks: subset.length, contrasts: effects }
  })
  const strata = plan.routes ? summarizeStrata(perCase, plan.routes) : null
  const author = strata ? { strata } : { model: plan.model }
  const pooled = compareAll(blocks)
  return { revision: plan.revision, ...author, itemsInCorpus: plan.itemCount,
    itemsWithScoredComparison: observedTargets.size, itemsWithoutScoredComparison: plan.itemCount - observedTargets.size,
    errors, missing: blocks.length * 3 - results.length, contrasts: pooled, perCase }
}
