import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { lexer } from "marked"

const checkoutRoot = fileURLToPath(new URL("../../", import.meta.url))
const guidanceDirectories = /^(?:\.github|bin|docs|examples|knowledge|omp-plugin|rules|skills)\//u
const excludedDocuments = /^(?:CHANGELOG\.md$|rules\/README\.md$|docs\/(?:assets|plans)\/)/u
const frontMatter = /^---\r?\n(?=[\w-]+:)[\s\S]*?\r?\n---(?:\r?\n|$)/u
const word = /[\p{L}\p{N}]{3,}/gu

export function loadCorpus(root = checkoutRoot) {
  const revision = git(root, ["rev-parse", "--verify", "HEAD^{commit}"]).trim()
  const documents = guidanceDocuments(root, revision)
  const items = []

  for (const { path, markdown } of documents) {
    if (/^rules\/[^/]+\.md$/u.test(path)) {
      items.push({ id: path, text: markdown })
    } else {
      items.push(...headingItems(path, markdown))
    }
  }

  return { revision, items }
}

export function selectContext(items, prompt, budget) {
  let remaining = budget - 2 // Array brackets; each selected item also pays for its separator.
  if (remaining <= 0 || items.length === 0) return []

  const queryTerms = new Set(prompt.toLowerCase().match(word))
  const ranked = []

  for (const item of items) {
    if (item.id.length + item.text.length > remaining) continue

    ranked.push({
      item,
      score: 2 * termMatches(item.id, queryTerms) + termMatches(item.text, queryTerms),
    })
  }
  ranked.sort((left, right) => right.score - left.score || compareIds(left.item.id, right.item.id))

  const selected = []

  for (const { item } of ranked) {
    const separator = selected.length === 0 ? 0 : 1
    if (item.id.length + item.text.length + separator > remaining) continue

    const size = JSON.stringify(item).length + separator
    if (size > remaining) continue

    selected.push(item)
    remaining -= size
  }

  return selected
}

function git(root, args, options = {}) {
  return execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    ...options,
  })
}

function guidanceDocuments(root, revision) {
  const entries = git(root, ["ls-tree", "-rz", "--full-tree", revision]).split("\0")
  const documents = []

  for (const entry of entries) {
    if (!entry) continue

    const separator = entry.indexOf("\t")
    const path = entry.slice(separator + 1)
    if (!path.endsWith(".md") || excludedDocuments.test(path)) continue
    if (path.includes("/") && !guidanceDirectories.test(path)) continue

    const [mode, , blob] = entry.slice(0, separator).split(" ")
    if (mode !== "100644" && mode !== "100755") continue

    documents.push({ path, blob })
  }

  const canonicalBlobs = new Set(
    documents.filter(({ path }) => !path.startsWith("skills/")).map(({ blob }) => blob),
  )
  const retained = documents.filter(
    ({ path, blob }) => !path.startsWith("skills/") || !canonicalBlobs.has(blob),
  )
  if (retained.length === 0) return []

  readDocumentBlobs(root, retained)

  // The packaged commit guide only rebases its documentation links. Keep it if it diverges.
  const committing = retained.find(({ path }) => path === "COMMITTING.md")
  return retained.filter(
    ({ path, markdown }) =>
      path !== "skills/commit/COMMITTING.md" ||
      markdown.replaceAll("](../../docs/", "](docs/") !== committing?.markdown,
  )
}

function readDocumentBlobs(root, documents) {
  const output = git(root, ["cat-file", "--batch"], {
    encoding: null,
    input: documents.map(({ blob }) => `${blob}\n`).join(""),
  })
  let offset = 0

  for (const document of documents) {
    // Each header is followed by exactly the advertised byte count, then one delimiter LF.
    const headerEnd = output.indexOf(10, offset)
    const [, , byteCount] = output.toString("ascii", offset, headerEnd).split(" ")
    const contentEnd = headerEnd + 1 + Number(byteCount)
    document.markdown = output.toString("utf8", headerEnd + 1, contentEnd)
    offset = contentEnd + 1
  }
}

function headingItems(path, markdown) {
  const preamble = markdown.match(frontMatter)?.[0] ?? ""
  const sections = [{ heading: null, text: preamble }]
  const headingCounts = new Map()
  let section = sections[0]

  for (const token of lexer(markdown.slice(preamble.length))) {
    if (token.type === "heading") {
      section = { heading: token.text, text: "" }
      sections.push(section)
      headingCounts.set(section.heading, (headingCounts.get(section.heading) ?? 0) + 1)
    }
    section.text += token.raw
  }

  const occurrences = new Map()
  const usedHeadings = new Set(headingCounts.keys())
  const items = []

  for (const { heading, text } of sections) {
    if (!text.trim()) continue

    if (heading === null) {
      items.push({ id: path, text })
      continue
    }

    let key = heading
    if (headingCounts.get(heading) > 1) {
      const occurrence = (occurrences.get(heading) ?? 0) + 1
      occurrences.set(heading, occurrence)
      key = `${heading}#${occurrence}`
      while (usedHeadings.has(key)) key += "#"
      usedHeadings.add(key)
    }
    items.push({ id: `${path}#${key}`, text })
  }

  return items
}

function termMatches(text, queryTerms) {
  if (queryTerms.size === 0) return 0

  const matchingTerms = new Set()

  for (const [term] of text.toLowerCase().matchAll(word)) {
    if (queryTerms.has(term)) matchingTerms.add(term)
    if (matchingTerms.size === queryTerms.size) break
  }

  return matchingTerms.size
}

function compareIds(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}
