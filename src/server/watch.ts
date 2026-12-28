// Says which sessions' progress may have changed, from OpenCode's events.
import { guard } from "../guard"
import type { ServerContext, ServerEvent } from "./context"

/** A burst of events gives one notice. A permission is also listed a moment after its event. */
const COALESCE_MS = 150
const RETRY_MS = 1000

/** Never the text being written: only what can move the plan, its action, its agents or what waits. */
const TYPES = [
  "session.execution.started", "session.execution.succeeded", "session.execution.failed", "session.execution.interrupted",
  "session.step.started", "session.tool.called", "session.tool.success", "session.tool.failed",
  "session.created", "session.deleted", "session.renamed", "session.inbox.delivered", "session.compaction.started", "session.compaction.ended",
  "session.revert.staged", "session.revert.cleared", "session.revert.committed",
  "permission.asked", "permission.replied", "form.created", "form.replied", "form.cancelled",
]
const KNOWN: ReadonlySet<string> = new Set(TYPES)

export interface WatchHandlers {
  changed(sessionID: string): void
  touch(sessionID: string): void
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

  const notify = (sessionID: string) => {
    if (signal.aborted || timers.has(sessionID)) return
    timers.set(
      sessionID,
      setTimeout(() => {
        timers.delete(sessionID)
        guard("server.notify", () => handlers.changed(sessionID), undefined)
      }, COALESCE_MS),
    )
  }

  const take = ({ type, data = {}, location }: ServerEvent) => {
    if (!KNOWN.has(type)) return
    const sessionID = text(data.sessionID) ?? text((data.form as { sessionID?: unknown } | undefined)?.sessionID)
    if (sessionID === undefined) return
    const known = handlers.above(sessionID)
    // Each folder has its own copy of this part, and all of them hear every event.
    if (location?.directory !== ctx.location.directory && known.length === 0) return
    const parent = text(data.parentID)
    const above = parent === undefined ? known : [...known, parent, ...handlers.above(parent)]
    if (type === "session.revert.committed" || type === "session.deleted") handlers.forget(sessionID)
    else if (type === "session.compaction.started") handlers.remember(sessionID)
    else if (above.length > 0) handlers.touch(sessionID)
    for (const id of new Set([sessionID, ...above])) notify(id)
  }

  void (async () => {
    for (let again = false; !signal.aborted; again = true) {
      if (again) guard("server.missed", () => handlers.missed().forEach(notify), undefined)
      try {
        for await (const event of ctx.event.subscribe({ types: TYPES, signal })) {
          if (signal.aborted) return
          guard("server.event", () => take(event), undefined)
        }
      } catch (error) {
        guard("server.events", () => {
          throw error
        }, undefined)
      }
      if (signal.aborted) return
      await new Promise<void>((resolve) => setTimeout(resolve, RETRY_MS))
    }
  })()

  return {
    close() {
      controller.abort()
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    },
  }
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : undefined)
