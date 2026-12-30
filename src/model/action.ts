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

/** An address's site, when it is clear which part of it that is. */
function site(address: string): string | undefined {
  const [, host = "", rest = ""] = /^\s*(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^/?#\s]*@)?([^/?#\s]*)(.*)/is.exec(address) ?? []
  if (!/^(?:localhost|[\w-]+(?:\.[\w-]+)+)(?::\d{1,5})?$/.test(host)) return undefined
  // A password with a slash in it looks like a site: the real one comes after the "@".
  return rest.includes("@") && (host.includes(":") || !host.includes(".")) ? undefined : host
}

/** What a permission is asked for, as short as an action. */
export function describeRequest(action: string, resource = ""): string {
  const what =
    action === "shell" || action === "bash" ? commandName(resource)
    : action === "webfetch" || resource.includes("://") ? (site(resource) ?? "")
    // What follows may be an address's values.
    : resource.split("?")[0]!
  return oneLine(`${action} ${what}`, MAX_DETAIL)
}
