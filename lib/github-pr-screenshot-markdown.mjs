export const HEADING = "QA Screenshots"

export function appendScreenshotBatch(markdown, batch, attachments) {
  let separator = ""
  if (markdown && !markdown.endsWith("\n\n")) {
    separator = markdown.endsWith("\n") ? "\n" : "\n\n"
  }

  const slots = batch.screenshots.map(({ caption, route, alt }, index) => {
    let image = placeholder(batch, index)
    if (attachments[index]) image = `![${alt}](${attachments[index]})`
    const safeCaption = caption.replace(
      /[&<>{}[\]()*_`~\\#!|]/gu,
      (character) => `&#${character.codePointAt(0)};`
    )
    return `### ${safeCaption}\n\n\`${route}\`\n\n${image}`
  })
  return `${markdown}${separator}${batch.marker}\n\n## ${HEADING}\n\n${slots.join("\n\n")}\n`
}

export function placeholder(batch, index) {
  return `<!-- mssrt-pr-screenshot:${batch.id}:${index + 1} -->`
}
