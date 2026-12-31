// Says which sessions' progress may have changed, from OpenCode's events.
import { guard } from "../guard"
import { listOf } from "../model/history"
import type { ServerContext, ServerEvent } from "./context"

/** A burst of events gives one notice. A permission is also listed a moment after its event. */
const COALESCE_MS = 150
/** What happened less than this before a notice may not be stored yet: it gets another. */
const STORED_MS = 50
const RETRY_MS = 1000
/** A stream that breaks now and then is taken up again. So many times in a row, something is wrong. */
const MAX_BREAKS = 3
/** One that lasts this long works. */
const STEADY_MS = 5000

/** Never the text being written: only what can move the plan, its action, its agents or what waits. */
const TYPES = [
  "session.execution.started", "session.execution.succeeded", "session.execution.failed", "session.execution.interrupted",
  "session.step.started", "session.tool.called", "session.tool.success", "session.tool.failed",
  "session.created", "session.deleted", "session.renamed", "session.shell.started", "session.shell.ended", "session.inbox.delivered", "session.compaction.started", "session.compaction.ended",
  "session.revert.staged", "session.revert.cleared", "session.revert.committed",
  "permission.asked", "permission.replied", "form.created", "form.replied", "form.cancelled",
]
const ENDS: ReadonlySet<string> = new Set(["session.execution.succeeded", "session.execution.failed", "session.execution.interrupted"])
const KNOWN: ReadonlySet<string> = new Set(TYPES)

export interface WatchHandlers {
  changed(sessionID: string): void
  /** Something happened in this one. */
  touch(sessionID: string): void
  /** It has a new subagent. */
  born(parentID: string): void
  forget(sessionID: string): void
  /** Its messages are about to be out of reach. */
  remember(sessionID: string): void
  /** Events were lost: the sessions it may matter to. */
  missed(): string[]
  /** Every session that has this one among its subagents. */
  above(sessionID: string): string[]
}

export function startWatch(ctx: ServerContext, handlers: WatchHandlers): { close(): void } {
  const controller = new AbortController()
  const { signal } = controller
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  /** Those with news of their own, not only of a subagent, since the last notice. */
  const news = new Set<string>()

  /** When something last happened that each has yet to be told of. */
  const latest = new Map<string, number>()
  /** The parents of those just created. */
  const parents = new Map<string, string>()

  const notify = (sessionID: string) => {
    if (signal.aborted) return
    latest.set(sessionID, Date.now())
    if (!timers.has(sessionID)) wait(sessionID)
  }
  const wait = (sessionID: string) => {
    timers.set(
      sessionID,
      setTimeout(() => {
        timers.delete(sessionID)
        const since = Date.now() - (latest.get(sessionID) ?? 0)
        // Less than nothing: the clock was set back.
        const late = since >= 0 && since < STORED_MS
        if (late) wait(sessionID)
        else latest.delete(sessionID)
        guard("server.notify", () => {
          // Somebody may have read it between the event and what it tells of being stored.
          // Of any session: this one may be told of a subagent that has its own notice later.
          for (const parent of new Set(parents.values())) handlers.born(parent)
          for (const id of news) handlers.touch(id)
          if (!late) {
            parents.delete(sessionID)
            news.delete(sessionID)
          }
          handlers.changed(sessionID)
        }, undefined)
      }, COALESCE_MS),
    )
  }

  /** Calls that write a plan and have not finished. */
  const writing = new Set<string>()
  /**
   * Whether to read the session now, before a compaction puts its messages out of reach. One that
   * was prepared beforehand ends as soon as it starts: waiting for it to start would be too late.
   */
  const worthKeeping = (type: string, data: Record<string, unknown>): boolean => {
    const call = text(data.id) ?? ""
    if (type === "session.tool.called" && listOf(data.input)) writing.add(call)
    if (type === "session.tool.failed") writing.delete(call)
    return type === "session.compaction.started" || ENDS.has(type) || (type === "session.tool.success" && writing.delete(call))
  }

  const take = ({ type, data = {}, location }: ServerEvent) => {
    if (!KNOWN.has(type)) return
    const sessionID = text(data.sessionID) ?? text((data.form as { sessionID?: unknown } | undefined)?.sessionID)
    if (sessionID === undefined) return
    const known = handlers.above(sessionID)
    const parent = text(data.parentID)
    // Whatever the folder: the session may have been read here before it moved.
    if (type === "session.revert.committed" || type === "session.deleted") handlers.forget(sessionID)
    else handlers.touch(sessionID)
    if (type === "session.created" && parent !== undefined) handlers.born(parent)
    const above = parent === undefined ? known : [...known, parent, ...handlers.above(parent)]
    // Each folder has its own copy of this part, and all of them hear every event.
    if (location?.directory !== ctx.location.directory && known.length === 0 && (parent === undefined || handlers.above(parent).length === 0)) return
    news.add(sessionID)
    if (type === "session.created" && parent !== undefined) parents.set(sessionID, parent)
    if (worthKeeping(type, data)) handlers.remember(sessionID)
    for (const id of new Set([sessionID, ...above])) notify(id)
  }

  let breaks = 0
  let steady: ReturnType<typeof setTimeout> | undefined
  const works = () => {
    breaks = 0
    guard("server.events", () => {}, undefined)
  }

  void (async () => {
    for (let again = false; !signal.aborted; again = true) {
      if (again) guard("server.missed", () => handlers.missed().forEach(notify), undefined)
      steady = setTimeout(works, STEADY_MS)
      try {
        for await (const event of ctx.event.subscribe({ types: TYPES, signal })) {
          if (signal.aborted) return
          works()
          guard("server.event", () => take(event), undefined)
        }
      } catch (error) {
        if (++breaks >= MAX_BREAKS)
          guard("server.events", () => {
            throw error
          }, undefined)
      }
      clearTimeout(steady)
      if (signal.aborted) return
      await new Promise<void>((resolve) => setTimeout(resolve, RETRY_MS))
    }
  })()

  return {
    close() {
      controller.abort()
      clearTimeout(steady)
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    },
  }
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined)
