// Reads from OpenCode what the progress is worked out from. Nothing is written anywhere.
import { describeTool } from "../model/action"
import { parseTasks } from "../model/history"
import { oneLine } from "../model/text"
import type { Action, AgentFacts, Facts, PlanUpdate, Wait } from "../model/types"
import type { Message, ServerContext, SessionInfo } from "./context"

const MAX_SESSIONS = 50
const MAX_AGENTS = 20
const MAX_WAIT = 60
const LIST = "todowrite"

type Outcome = Facts["idles"][number]["outcome"]
type Entry = { at: number } & ({ kind: "prompt" } | { kind: "idle"; outcome: Outcome } | { kind: "said"; updates: readonly PlanUpdate[] } | { kind: "woken" | "other" })

/**
 * What is kept of a session's messages, by their id: when each came and the plans they wrote.
 * OpenCode gives plugins only the messages since the last compaction; the ones before stay here.
 */
class History {
  readonly #entries = new Map<string, Entry>()
  action: Action | undefined

  add(messages: readonly Message[]): void {
    this.action = undefined
    for (const message of messages) {
      this.#entries.set(message.id, toEntry(message))
      const running = tools(message).findLast((tool) => tool.state.status === "running" && tool.name !== LIST)
      if (running) this.action = describeTool(running.name, running.state.input)
    }
  }

  /** Oldest first, up to the message a staged revert goes back to. */
  entries(boundary?: string): Entry[] {
    // A message nobody here has seen is older than all of them.
    const until = boundary === undefined ? Infinity : (this.#entries.get(boundary)?.at ?? -Infinity)
    return [...this.#entries.values()].filter(({ at }) => at < until).sort((a, b) => a.at - b.at)
  }
}

interface Kept {
  history: History
  /** Its subagents' sessions read so far. */
  agents: Map<string, History>
}

export interface FactsReader {
  read(sessionID: string): Promise<Facts>
  /** Something happened in a subagent's session: read its messages again next time. */
  touch(sessionID: string): void
  /** Its messages are no longer what they were. */
  forget(sessionID: string): void
  parentOf(sessionID: string): string | undefined
}

export function createFacts(ctx: ServerContext): FactsReader {
  /** The session read last comes last. */
  const kept = new Map<string, Kept>()
  const parentOf = (sessionID: string) => {
    for (const [id, { agents }] of kept) if (agents.has(sessionID)) return id
    return undefined
  }
  /** Subagents whose messages have to be read again. */
  const stale = new Set<string>()

  const keep = (sessionID: string): Kept => {
    const own = kept.get(sessionID) ?? { history: new History(), agents: new Map<string, History>() }
    kept.delete(sessionID)
    kept.set(sessionID, own)
    if (kept.size > MAX_SESSIONS) {
      const [oldest, { agents }] = kept.entries().next().value!
      for (const id of agents.keys()) stale.delete(id)
      kept.delete(oldest)
    }
    return own
  }

  async function readAgent(own: Kept, session: SessionInfo): Promise<AgentFacts> {
    let history = own.agents.get(session.id)
    if (!history || stale.has(session.id)) {
      history ??= new History()
      own.agents.set(session.id, history)
      stale.delete(session.id)
      history.add(await ctx.session.context({ sessionID: session.id }))
    }
    const running = isRunning(session)
    const agent: AgentFacts = { id: session.id, name: session.agent ?? "subagent", text: oneLine(session.title ?? ""), running, runs: runsOf(history.entries(), running, session.time.created) }
    if (running && history.action) agent.action = history.action
    return agent
  }

  async function waitsOf(sessionID: string): Promise<Wait[]> {
    const [permissions, forms] = await Promise.all([ctx.permission.list({ sessionID }), ctx.session.form.list({ sessionID })])
    return [
      ...permissions.map(({ action, resources }): Wait => ({ sessionID, kind: "permission", what: oneLine(`${action} ${resources[0] ?? ""}`, MAX_WAIT) })),
      ...forms.map(({ title }): Wait => ({ sessionID, kind: "question", what: oneLine(title ?? "", MAX_WAIT) })),
    ]
  }

  return {
    parentOf,
    touch(sessionID) {
      if (parentOf(sessionID) !== undefined) stale.add(sessionID)
    },
    forget(sessionID) {
      kept.delete(sessionID)
      const parent = parentOf(sessionID)
      if (parent !== undefined) kept.get(parent)?.agents.delete(sessionID)
    },
    async read(sessionID) {
      const own = keep(sessionID)
      const [session, messages, children] = await Promise.all([
        ctx.session.get({ sessionID }),
        ctx.session.context({ sessionID }),
        ctx.session.list({ parentID: sessionID, limit: MAX_AGENTS, order: "desc" }),
      ])
      own.history.add(messages)
      const [agents, waits] = await Promise.all([
        Promise.all(children.data.map((child) => readAgent(own, child))),
        Promise.all([sessionID, ...children.data.map(({ id }) => id)].map(waitsOf)),
      ])
      const running = isRunning(session)
      const facts: Facts = { title: oneLine(session.title ?? ""), running, ...sorted(own.history.entries(session.revert?.messageID)), agents, waits: waits.flat() }
      if (running && own.history.action) facts.action = own.history.action
      return facts
    },
  }
}

const isRunning = ({ time }: SessionInfo) => time.busy !== undefined && time.busy > (time.idle ?? -1)

function sorted(entries: readonly Entry[]): Pick<Facts, "updates" | "prompts" | "idles"> {
  const updates: PlanUpdate[] = []
  const prompts: { at: number; first: boolean }[] = []
  const idles: { at: number; outcome: Outcome }[] = []
  let first = true
  for (const entry of entries) {
    if (entry.kind === "said") updates.push(...entry.updates)
    else if (entry.kind === "prompt") {
      prompts.push({ at: entry.at, first })
      first = false
    } else if (entry.kind === "idle") {
      idles.push({ at: entry.at, outcome: entry.outcome })
      first = true
    }
  }
  return { updates, prompts, idles }
}

/** From the first message after each idle mark to the next mark. */
function runsOf(entries: readonly Entry[], running: boolean, created: number): AgentFacts["runs"] {
  const runs: { from: number; to?: number }[] = []
  let open: { from: number; to?: number } | undefined
  let last = created
  for (const { kind, at } of entries) {
    if (kind === "other") continue
    last = at
    if (kind === "idle") {
      if (open) open.to = at
      open = undefined
    } else if (!open) runs.push((open = { from: at }))
  }
  if (!running && open) open.to = last
  // It was started and has written nothing yet.
  if (running && !open) runs.push({ from: last })
  return runs
}

interface ToolPart {
  id: string
  name: string
  state: { status: string; input?: unknown }
  time: { created: number; completed?: number }
}

function tools(message: Message): ToolPart[] {
  if (message.type !== "assistant" || !Array.isArray(message.content)) return []
  return (message.content as (ToolPart & { type: string })[]).filter((part) => part.type === "tool")
}

function toEntry(message: Message): Entry {
  const at = message.time.created
  if (message.type === "user") return { kind: "prompt", at }
  if (message.type === "idle") return { kind: "idle", at, outcome: message.outcome === "failed" || message.outcome === "interrupted" ? message.outcome : "succeeded" }
  if (message.type !== "assistant") return { kind: message.type === "synthetic" ? "woken" : "other", at }
  const updates = tools(message)
    .filter((tool) => tool.name === LIST && tool.state.status === "completed")
    .map((tool) => ({ id: tool.id, at: tool.time.completed ?? tool.time.created, tasks: parseTasks(tool.state.input) }))
  return { kind: "said", at, updates }
}
