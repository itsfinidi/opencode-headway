// What a message did: the files it changed and the commands it ran.
import { checksOf, totalsIn } from "../model/command"
import { summaryOf } from "../model/summary"
import type { Check, Deed } from "../model/types"
import { toolsOf, type Message, type ToolPart } from "./context"

const EDITS: ReadonlySet<string> = new Set(["edit", "write", "patch"])
/** They only look, ask or keep the list; a subagent's own messages say what it did. Any other tool may run something. */
const QUIET: ReadonlySet<string> = new Set([...EDITS, "read", "glob", "grep", "list", "todowrite", "webfetch", "websearch", "skill", "question", "subagent"])
/** A finished command, as the agent's tool says it and as a command of the user's own does. */
const ENDED: ReadonlySet<unknown> = new Set(["completed", "exited"])

export function deedsOf(message: Message): Deed[] {
  const { created } = message.time
  // A command of the user's own.
  const { output, truncated } = message.output ?? {}
  const written = typeof output === "string" && truncated !== true ? output : undefined
  if (message.type === "shell") return [{ kind: "run", at: created, checks: checks(message.command, message, written) }]
  const tools = toolsOf(message)
  const edits = tools.filter((tool) => EDITS.has(tool.name) && tool.state.status === "completed")
  // One that goes on or was interrupted has checked nothing yet, but something was run.
  const runs = tools.filter((tool) => !QUIET.has(tool.name) && STARTED.has(tool.state.status)).map((tool) => ({
    kind: "run" as const,
    at: startOf(tool),
    checks: tool.name === "shell" && tool.state.status === "completed" ? checks(tool.state.input?.command, tool.state.metadata, said(tool)) : [],
  }))
  // OpenCode's own count of a step has also what its commands changed.
  const seen = strings(message.snapshot?.files)
  const changed = edits.flatMap(edited)
  const files = seen.length > 0 ? seen : changed
  if (files.length === 0) return runs
  const at = Math.max(created, ...edits.map(startOf))
  // A command that changed some may have done it before, between or after anything else. A check is taken to come after.
  const others = seen.every((file) => changed.some((each) => isSame(file, each))) ? [] : runs.filter((run) => run.checks.length === 0)
  if (others.length === 0) return [{ kind: "change", at, files }, ...runs]
  return [{ kind: "change", at: Math.max(at, ...others.map((run) => run.at)), files, loose: true }, ...runs]
}

const STARTED: ReadonlySet<unknown> = new Set(["completed", "running", "error"])

const startOf = ({ time }: ToolPart) => time.ran ?? time.created

/** One may come with its whole path and the other from the project's folder. */
function isSame(file: string, other: string): boolean {
  const [a, b] = [file, other].map((each) => each.replaceAll("\\", "/").replace(/^\.\//, "")) as [string, string]
  return a === b || b.endsWith(`/${a}`) || a.endsWith(`/${b}`)
}

function checks(command: unknown, ended: { status?: unknown; exit?: unknown } | undefined, output?: string): Check[] {
  if (typeof command !== "string") return []
  // One that was stopped or goes on has no exit code of its own.
  const exit = ENDED.has(ended?.status) && typeof ended?.exit === "number" ? ended.exit : undefined
  const found = checksOf(command, exit, output)
  if (output === undefined || (found.length > 0 && found.every((check) => check.result !== "ran"))) return found
  const told = new Map<string, Check>()
  for (const { name, cut } of totalsIn(command)) {
    const result = summaryOf(output, name, cut)
    if (result === "failed" || (result === "ok" && exit === 0)) told.set(name, { name, result })
  }
  // Its own exit code goes first. That there is a total also says that it ran.
  const checks = found.map((check) => (check.result === "ran" ? (told.get(check.name) ?? check) : check))
  return [...checks, ...[...told.values()].filter(({ name }) => found.every((check) => check.name !== name))]
}

/** What it wrote. Only how a check went is taken from it. */
const said = ({ state }: ToolPart) => (Array.isArray(state.content) ? state.content.map((part: { text?: unknown } | null) => (typeof part?.text === "string" ? part.text : "")).join("\n") : "")

function edited({ state }: ToolPart): string[] {
  const listed = Array.isArray(state.metadata?.files) ? strings(state.metadata.files.map((each: { file?: unknown } | null) => each?.file)) : []
  return listed.length > 0 ? listed : strings([state.input?.path])
}

const strings = (values: unknown) => (Array.isArray(values) ? values.filter((value): value is string => typeof value === "string" && value !== "") : [])
