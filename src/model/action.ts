import { oneLine } from "./text"
import type { Action } from "./types"

const MAX_DETAIL = 60
const KINDS: Readonly<Record<string, readonly [Action["kind"], string]>> = {
  read: ["read", "path"],
  edit: ["edit", "path"],
  write: ["edit", "path"],
  patch: ["edit", "path"],
  shell: ["run", "command"],
  glob: ["search", "pattern"],
  grep: ["search", "pattern"],
  websearch: ["search", "query"],
  webfetch: ["web", "url"],
  subagent: ["delegate", "description"],
}

/** What a tool call does, in terms anyone can read: a file's name, a command's first line, a site. */
export function describeTool(name: string, input: unknown): Action {
  const [kind, field] = (Object.hasOwn(KINDS, name) ? KINDS[name] : undefined) ?? ["other", ""]
  if (kind === "other") return { kind, detail: oneLine(name, MAX_DETAIL) }
  const value = typeof input === "object" && input !== null ? (input as Record<string, unknown>)[field] : undefined
  const detail = typeof value === "string" ? oneLine(shorten(field, value), MAX_DETAIL) : ""
  return detail === "" ? { kind } : { kind, detail }
}

function shorten(field: string, value: string): string {
  if (field === "path") return value.split(/[\\/]/).findLast((part) => part !== "") ?? value
  if (field === "command") return value.trim().split("\n")[0]!
  // Only the site: the rest of an address may carry a token.
  if (field === "url") return /^[a-z]+:\/\/(?:[^/@]*@)?([^/?#]+)/i.exec(value)?.[1] ?? ""
  return value
}
