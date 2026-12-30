// What a message did: the files it changed and the commands it ran.
import { checksIn, checksOf } from "../model/command"
import { hasOwnTotal, summaryOf } from "../model/summary"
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
  if (message.type === "shell") return [{ kind: "run", at: created, checks: checks(message.command, message, () => "") }]
  const tools = toolsOf(message).filter((tool) => tool.state.status === "completed")
  const edits = tools.filter((tool) => EDITS.has(tool.name))
  const runs = tools.filter((tool) => !QUIET.has(tool.name)).map((tool) => ({
    kind: "run" as const,
    at: startOf(tool),
    checks: tool.name === "shell" ? checks(tool.state.input?.command, tool.state.metadata, () => said(tool)) : [],
  }))
  // OpenCode's own count of a step has also what its commands changed.
  const seen = strings(message.snapshot?.files)
  const files = seen.length > 0 ? seen : edits.flatMap(edited)
  if (files.length === 0) return runs
  // When a command changed them it is not known at what point. A check is taken to come after.
  const at = Math.max(created, ...edits.map(startOf), ...(seen.length > 0 ? runs.filter((run) => run.checks.length === 0).map((run) => run.at) : []))
  return [{ kind: "change", at, files }, ...runs]
}

const startOf = ({ time }: ToolPart) => time.ran ?? time.created

function checks(command: unknown, ended: { status?: unknown; exit?: unknown } | undefined, output: () => string): Check[] {
  if (typeof command !== "string") return []
  // One that was stopped or goes on has no exit code of its own.
  const found = checksOf(command, ENDED.has(ended?.status) && typeof ended?.exit === "number" ? ended.exit : undefined)
  if (found.some((check) => check.result !== "ran")) return found
  const names = checksIn(command)
  // With more than one, a total is only told apart when its tool is named, and once.
  const known = names.filter((name) => names.length === 1 || (hasOwnTotal(name) && names.filter((each) => each === name).length === 1))
  if (known.length === 0) return found
  const text = output()
  const totals = new Map(known.map((name) => [name, summaryOf(text, name)]))
  // That there is a total also says that it ran.
  return names.flatMap((name): Check[] => {
    const result = totals.get(name)
    return result ? [{ name, result }] : found.filter((check) => check.name === name).slice(0, 1)
  })
}

/** What it wrote. Only how a check went is taken from it. */
const said = ({ state }: ToolPart) => (Array.isArray(state.content) ? state.content.map((part: { text?: unknown } | null) => (typeof part?.text === "string" ? part.text : "")).join("\n") : "")

function edited({ state }: ToolPart): string[] {
  const listed = Array.isArray(state.metadata?.files) ? strings(state.metadata.files.map((each: { file?: unknown } | null) => each?.file)) : []
  return listed.length > 0 ? listed : strings([state.input?.path])
}

const strings = (values: unknown) => (Array.isArray(values) ? values.filter((value): value is string => typeof value === "string" && value !== "") : [])
