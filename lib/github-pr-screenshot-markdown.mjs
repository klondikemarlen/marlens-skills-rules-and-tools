import { lexer } from "marked"

export const HEADING = "QA Screenshots"

export function screenshotPlacement(markdown) {
  let section
  let offset = 0
  for (const token of lexer(markdown)) {
    if (token.type === "heading") {
      if (section && token.depth <= section.depth) {
        // Marked offsets count CRLF as one character; slice the original PR body.
        for (let crlf = markdown.indexOf("\r\n"); crlf !== -1 && crlf < offset; crlf = markdown.indexOf("\r\n", crlf + 2)) {
          offset++
        }
        return { ...section, offset }
      }
      if (!section && /^(?:QA )?Screenshots$/iu.test(token.text)) {
        section = { title: token.text, depth: token.depth, existing: true }
      }
    }
    offset += token.raw.length
  }
  return { ...(section ?? { title: HEADING, depth: 2, existing: false }), offset: markdown.length }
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
