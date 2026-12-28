/** `text` on one line and without control characters, cut to `max` characters with an ellipsis. */
export function oneLine(text: string, max = Infinity): string {
  const line = text.replace(/[\s\p{Cc}]+/gu, " ").trim()
  const letters = [...line]
  return letters.length > max ? `${letters.slice(0, max - 1).join("").trimEnd()}…` : line
}
