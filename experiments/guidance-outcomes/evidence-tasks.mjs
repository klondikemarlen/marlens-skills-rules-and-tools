import tasks from "./evidence-tasks.json" with { type: "json" }

function hasFields(value, names) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name))
}

function evaluateEvidence(task, answer) {
  const text = answer.trim()
  const fenced = /^\x60{3}(?:json)?\s*\n([\s\S]*?)\n\x60{3}$/i.exec(text)
  let cells
  try {
    cells = JSON.parse(fenced ? fenced[1] : text)
  } catch {
    return { pass: false, decisions: null, citations: null, format: false }
  }

  const names = Object.keys(task.key)
  let format = !fenced && hasFields(cells, names)
  let decisions = 0
  let citations = 0
  for (const name of names) {
    const cell = cells?.[name]
    const [expected, required] = task.key[name]
    if (cell?.decision === expected) decisions++

    const sources = cell?.sources
    const validSources = Array.isArray(sources) && sources.length > 0 &&
      sources.every(id => typeof id === "string" && /^[A-Z][0-9]+$/.test(id)) &&
      new Set(sources).size === sources.length
    if (!validSources || !hasFields(cell, ["decision", "sources"]) || typeof cell.decision !== "string") format = false
    if (!validSources) continue

    const optional = task.optional[name] ?? []
    if (required.every(id => sources.includes(id)) && sources.every(id => required.includes(id) || optional.includes(id))) citations++
  }
  const pass = format && decisions === names.length && citations === names.length
  return { pass, decisions, citations, format }
}

export const evidenceTasks = tasks.map(task => ({ ...task, evaluate: answer => evaluateEvidence(task, answer) }))
