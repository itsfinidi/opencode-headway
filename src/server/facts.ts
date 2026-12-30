// Reads from OpenCode what the progress is worked out from. Nothing is written anywhere.
import { describeRequest, describeTool } from "../model/action"
import { parseList } from "../model/history"
import { oneLine } from "../model/text"
import type { Action, AgentFacts, Deed, Facts, PlanUpdate, Wait } from "../model/types"
import { toolsOf, type Message, type ServerContext, type SessionInfo } from "./context"
import { deedsOf } from "./deeds"

const MAX_SESSIONS = 50
const MAX_AGENTS = 20
/** How far down subagents are followed. OpenCode lets them have their own, two levels unless configured. */
const MAX_DEPTH = 3
const MAX_TITLE = 200
const MAX_NAME = 60
/** Sessions remembered as having no subagents. */
const MAX_CHILDLESS = 1000
const LIST = "todowrite"

type Outcome = Facts["idles"][number]["outcome"]
type Entry = { at: number; deeds: readonly Deed[] } & ({ kind: "prompt" } | { kind: "idle"; outcome: Outcome } | { kind: "said"; updates: readonly PlanUpdate[] } | { kind: "woken" | "other" })

/**
 * What is kept of a session's messages, by their id: when each came, the plans they wrote and what they did.
 * OpenCode gives plugins only the messages since the last compaction; the ones before stay here.
 */
class History {
  readonly #entries = new Map<string, Entry>()
  #asked = 0
  #added = 0
  action: Action | undefined

  /** An answer that comes after a newer one only adds what that one could not know. */
  async load(messages: () => Promise<readonly Message[]>): Promise<void> {
    const mine = ++this.#asked
    const answer = await messages()
    if (mine > this.#added) {
      this.#added = mine
      this.#add(answer)
    } else for (const message of answer) if (!this.#entries.has(message.id)) this.#entries.set(message.id, toEntry(message))
  }

  #add(messages: readonly Message[]): void {
    this.action = undefined
    for (const message of messages) {
      this.#entries.set(message.id, toEntry(message))
      const running = toolsOf(message).findLast((tool) => tool.state.status === "running" && tool.name !== LIST)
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

interface KeptAgent {
  history: History
  /** The read that has its latest messages. None when they have to be read again. */
  read?: Promise<void>
}

interface Kept extends KeptAgent {
  /** Its subagents seen so far, and theirs. */
  agents: Map<string, KeptAgent>
}

export interface FactsReader {
  read(sessionID: string): Promise<Facts>
  /** Something happened in a session: read its messages again next time. */
  touch(sessionID: string): void
  /** It has a new subagent. */
  born(parentID: string): void
  /** Its messages are no longer what they were. */
  forget(sessionID: string): void
  /** Its messages are about to be out of reach: keep what they say. */
  remember(sessionID: string): Promise<void>
  /** Events were lost: everything is read again next time. Gives the sessions it may matter to. */
  missed(): string[]
  /** The sessions read that have this one among their subagents. */
  above(sessionID: string): string[]
}

export function createFacts(ctx: ServerContext): FactsReader {
  /** The session read last comes last. */
  const kept = new Map<string, Kept>()
  const above = (sessionID: string) => [...kept].filter(([, { agents }]) => agents.has(sessionID)).map(([id]) => id)
  const childless = new Set<string>()
  /** Goes up with every subagent born: a list asked for before may lack it. */
  let births = 0
  const touch = (sessionID: string) => {
    delete kept.get(sessionID)?.read
    for (const { agents } of kept.values()) delete agents.get(sessionID)?.read
  }

  const keep = (sessionID: string): Kept => {
    const own = kept.get(sessionID) ?? { history: new History(), agents: new Map<string, KeptAgent>() }
    kept.delete(sessionID)
    kept.set(sessionID, own)
    if (kept.size > MAX_SESSIONS) kept.delete(kept.keys().next().value!)
    return own
  }

  /** The subagents and theirs: those at work first, then the newest. */
  async function agentsOf(sessionID: string, depth = 1): Promise<SessionInfo[]> {
    if (childless.has(sessionID)) return []
    const before = births
    const { data } = await ctx.session.list({ parentID: sessionID, limit: MAX_AGENTS, order: "desc" })
    // Most subagents have none of their own: asking each of them every time would be most of the work.
    if (depth > 1 && data.length === 0 && births === before) {
      if (childless.size >= MAX_CHILDLESS) childless.clear()
      childless.add(sessionID)
    }
    const below = depth < MAX_DEPTH ? await Promise.all(data.map(({ id }) => agentsOf(id, depth + 1))) : []
    const all = [...data, ...below.flat()]
    return all.sort((a, b) => Number(isRunning(b)) - Number(isRunning(a)) || b.time.created - a.time.created).slice(0, MAX_AGENTS)
  }

  /** Brings its history up to date. Two reads at once share the answer. One that fails is not taken for read. */
  async function refresh(known: KeptAgent, sessionID: string): Promise<void> {
    const read = (known.read ??= known.history.load(() => ctx.session.context({ sessionID })))
    await read.catch((error: unknown) => {
      if (known.read === read) delete known.read
      throw error
    })
  }

  async function readAgent({ agents }: Kept, session: SessionInfo): Promise<AgentFacts> {
    const known = agents.get(session.id) ?? { history: new History() }
    agents.set(session.id, known)
    const { history } = known
    await refresh(known, session.id)
    const running = isRunning(session)
    const agent: AgentFacts = { id: session.id, name: oneLine(session.agent ?? "subagent", MAX_NAME), text: oneLine(session.title ?? "", MAX_TITLE), running, runs: runsOf(history.entries(), running, session.time.created) }
    if (running && history.action) agent.action = history.action
    return agent
  }

  async function waitsOf(sessionID: string): Promise<Wait[]> {
    const [permissions, forms] = await Promise.all([ctx.permission.list({ sessionID }), ctx.session.form.list({ sessionID })])
    return [
      ...permissions.map(({ action, resources }): Wait => ({ sessionID, kind: "permission", what: describeRequest(action, resources[0]) })),
      ...forms.map(({ title }): Wait => ({ sessionID, kind: "question", what: oneLine(title ?? "", MAX_NAME) })),
    ]
  }

  return {
    above,
    touch,
    born(parentID) {
      births++
      childless.delete(parentID)
    },
    forget(sessionID) {
      kept.delete(sessionID)
      for (const { agents } of kept.values()) agents.delete(sessionID)
    },
    async remember(sessionID) {
      const known = above(sessionID)
      // A subagent nobody has asked about must not take the place of a session.
      const own = kept.has(sessionID) || (known.length === 0 && (await ctx.session.get({ sessionID })).parentID === undefined)
      const histories = [...(own ? [keep(sessionID).history] : []), ...known.map((id) => kept.get(id)!.agents.get(sessionID)!.history)]
      if (histories.length === 0) return
      const messages = ctx.session.context({ sessionID })
      await Promise.all(histories.map((history) => history.load(() => messages)))
    },
    missed() {
      births++
      childless.clear()
      for (const own of kept.values()) for (const each of [own, ...own.agents.values()]) delete each.read
      return [...kept.keys()]
    },
    async read(sessionID) {
      // One that doesn't exist fails here, before it takes the place of another.
      if (!kept.has(sessionID)) await ctx.session.get({ sessionID })
      const own = keep(sessionID)
      const [session, children] = await Promise.all([ctx.session.get({ sessionID }), agentsOf(sessionID), refresh(own, sessionID)])
      const [agents, waits] = await Promise.all([
        Promise.all(children.map((child) => readAgent(own, child))),
        Promise.all([sessionID, ...children.map(({ id }) => id)].map(waitsOf)),
      ])
      const running = isRunning(session)
      const entries = own.history.entries(session.revert?.messageID)
      const facts: Facts = { title: oneLine(session.title ?? "", MAX_TITLE), running, ...sorted(entries), agents, waits: waits.flat(), deeds: [...doneIn(entries), ...children.flatMap(({ id }) => doneIn(own.agents.get(id)?.history.entries() ?? [], true))] }
      if (children.length >= MAX_AGENTS) facts.partial = true
      if (running && own.history.action) facts.action = own.history.action
      return facts
    },
  }
}

const isRunning = ({ time }: SessionInfo) => time.busy !== undefined && time.busy > (time.idle ?? -1)

const doneIn = (entries: readonly Entry[], agent = false): Deed[] => entries.flatMap(({ deeds }) => (agent ? deeds.map((deed) => ({ ...deed, agent: true as const })) : deeds))

function sorted(entries: readonly Entry[]): Pick<Facts, "updates" | "prompts" | "idles"> {
  const updates: PlanUpdate[] = []
  const prompts: { at: number; first: boolean }[] = []
  const idles: { at: number; outcome: Outcome }[] = []
  /** Whether it has been idle since it last wrote: a subagent's report also sets it to work. */
  let first = true
  for (const entry of entries) {
    // A report wakes the agent, but a command of the user's own comes the same way and does not.
    if (entry.kind === "other" || entry.kind === "woken") continue
    if (entry.kind === "said") updates.push(...entry.updates)
    else if (entry.kind === "prompt") prompts.push({ at: entry.at, first })
    else if (entry.kind === "idle") idles.push({ at: entry.at, outcome: entry.outcome })
    first = entry.kind === "idle"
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

function toEntry(message: Message): Entry {
  const at = message.time.created
  const deeds = deedsOf(message)
  if (message.type === "user") return { kind: "prompt", at, deeds }
  if (message.type === "idle") return { kind: "idle", at, deeds, outcome: message.outcome === "failed" || message.outcome === "interrupted" ? message.outcome : "succeeded" }
  if (message.type !== "assistant") return { kind: message.type === "synthetic" ? "woken" : "other", at, deeds }
  const updates = toolsOf(message)
    .filter((tool) => tool.name === LIST && tool.state.status === "completed")
    .map((tool) => ({ id: tool.id, at: tool.time.completed ?? tool.time.created, ...parseList(tool.state.input) }))
  return { kind: "said", at, deeds, updates }
}
