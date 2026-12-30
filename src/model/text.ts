/**
 * Format characters: they are not seen, and some turn round the order of the text after them. The
 * two that join or part letters are left: Persian and many emoji need them.
 */
const UNSEEN = /(?![\u200c\u200d])\p{Cf}/gu

/** `text` on one line and without control or unseen characters, cut to `max` characters with an ellipsis. */
export function oneLine(text: string, max = Infinity): string {
  const line = text.replace(UNSEEN, "").replace(/[\s\p{Cc}]+/gu, " ").trim()
  const letters = [...line]
  return letters.length > max ? `${letters.slice(0, max - 1).join("").trimEnd()}…` : line
}
