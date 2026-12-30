import { commandName } from "./command"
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

/** What a tool call does, in terms anyone can read: a file's name, a command's own name, a site. */
export function describeTool(name: string, input: unknown): Action {
  const [kind, field] = (Object.hasOwn(KINDS, name) ? KINDS[name] : undefined) ?? ["other", ""]
  if (kind === "other") return { kind, detail: oneLine(name, MAX_DETAIL) }
  const value = typeof input === "object" && input !== null ? (input as Record<string, unknown>)[field] : undefined
  const detail = typeof value === "string" ? oneLine(shorten(field, value), MAX_DETAIL) : ""
  return detail === "" ? { kind } : { kind, detail }
}

function shorten(field: string, value: string): string {
  if (field === "path") return value.split(/[\\/]/).findLast((part) => part !== "") ?? value
  // Only what it runs and only the site: the rest of a command or of an address may carry a key.
  if (field === "command") return commandName(value)
  if (field === "url") return site(value) ?? ""
  return value
}

const site = (address: string) => /^[a-z][a-z0-9+.-]*:\/\/(?:[^/?#]*@)?([^/?#@]+)/i.exec(address)?.[1]

/** What a permission is asked for, as short as an action. */
export function describeRequest(action: string, resource: string | undefined): string {
  const what = resource === undefined ? "" : action === "shell" || action === "bash" ? commandName(resource) : (site(resource) ?? resource)
  return oneLine(`${action} ${what}`, MAX_DETAIL)
}
