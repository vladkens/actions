// Markdown lines, each marked whether it is fenced code, the fence lines included. A fence closes
// only on its own character, repeated at least as often, with nothing after it.
export const markdownLines = (text: string): { line: string; code: boolean }[] => {
  const out: { line: string; code: boolean }[] = []
  let fence = ""
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (!fence && marker && !(marker[1][0] === "`" && marker[2].includes("`"))) {
      fence = marker[1]
      out.push({ line, code: true })
      continue
    }

    if (
      fence &&
      marker &&
      marker[1][0] === fence[0] &&
      marker[1].length >= fence.length &&
      !marker[2].trim()
    ) {
      fence = ""
      out.push({ line, code: true })
      continue
    }

    out.push({ line, code: Boolean(fence) })
  }

  return out
}
