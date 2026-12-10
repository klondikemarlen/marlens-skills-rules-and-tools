import { getDefaults, Lexer, Tokenizer } from "marked"

export const HEADING = "QA Screenshots"

export function screenshotPlacement(markdown) {
  let section

  for (const { title, depth, offset } of markdownHeadings(markdown)) {
    if (section && depth <= section.depth) {
      return { ...section, offset }
    }
    if (!section && isScreenshotHeading(title)) {
      section = { title, depth, existing: true }
    }
  }
  return { ...(section ?? { title: HEADING, depth: 2, existing: false }), offset: markdown.length }
}

export function isScreenshotHeading(title) {
  return /^(?:QA )?Screenshots$/iu.test(title)
}

export function* markdownHeadings(markdown) {
  // Marked normalizes line endings before block tokenization. Keep the original
  // source for slicing and account for each CRLF when projecting offsets back.
  const normalizedMarkdown = markdown.replace(/\r\n?/gu, "\n")
  const tokenizer = new HeadingSourceTokenizer()
  const lexer = new Lexer({ ...getDefaults(), tokenizer })
  let nextCrlf = markdown.indexOf("\r\n")
  let skippedCarriageReturns = 0

  for (const token of lexer.blockTokens(normalizedMarkdown)) {
    if (token.type !== "heading") continue

    let offset = normalizedMarkdown.length - tokenizer.remainingLengths.get(token) + skippedCarriageReturns
    while (nextCrlf !== -1 && nextCrlf < offset) {
      skippedCarriageReturns++
      offset++
      nextCrlf = markdown.indexOf("\r\n", nextCrlf + 2)
    }
    yield { title: token.text, depth: token.depth, offset }
  }
}

class HeadingSourceTokenizer extends Tokenizer {
  remainingLengths = new WeakMap()

  heading(source) {
    return this.recordSource(super.heading(source), source)
  }

  lheading(source) {
    return this.recordSource(super.lheading(source), source)
  }

  recordSource(token, source) {
    // Read the lexer cursor before it advances; emitted tokens can omit consumed
    // source, such as a repeated reference definition.
    if (token) this.remainingLengths.set(token, source.length)
    return token
  }
}

export function appendScreenshotBatch(markdown, batch, attachments, placement = screenshotPlacement(markdown)) {
  const prefix = markdown.slice(0, placement.offset)
  const suffix = markdown.slice(placement.offset)
  let separator = ""
  if (prefix && !prefix.endsWith("\n\n")) {
    separator = prefix.endsWith("\n") ? "\n" : "\n\n"
  }
  const block = screenshotBatchBlock(batch, attachments, placement)
  return prefix + separator + block + (suffix ? "\n" + suffix : "")
}

export function screenshotBatchBlock(batch, attachments, placement) {
  const captionHeading = "#".repeat(placement.depth + 1)

  const slots = batch.screenshots.map(({ caption, route, alt }, index) => {
    let image = placeholder(batch, index)
    if (attachments[index]) image = `![${alt}](${attachments[index]})`
    const safeCaption = caption.replace(
      /[&<>{}[\]()*_`~\\#!|]/gu,
      (character) => `&#${character.codePointAt(0)};`
    )
    const title = placement.depth === 6 ? `**${safeCaption}**` : `${captionHeading} ${safeCaption}`
    return `${title}\n\n\`${route}\`\n\n${image}`
  })
  const heading = placement.existing ? "" : `## ${HEADING}\n\n`
  return `${batch.marker}\n\n${heading}${slots.join("\n\n")}\n`
}

export function placeholder(batch, index) {
  return `<!-- mssrt-pr-screenshot:${batch.id}:${index + 1} -->`
}
