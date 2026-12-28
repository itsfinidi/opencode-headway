/** `text` on one line, cut to `max` characters with an ellipsis. */
export function oneLine(text: string, max = Infinity): string {
  const line = text.replace(/\s+/g, " ").trim()
  const letters = [...line]
  return letters.length > max ? `${letters.slice(0, max - 1).join("").trimEnd()}…` : line
}
