// Keeps the progress of the open session current, for either app.
import type { Progress } from "../model/types"

/** The waits before each retry; the last one repeats. */
const RETRY_SECONDS = [1, 2, 4, 8, 16, 30] as const
const MISSING_RETRIES = 3

export interface Target {
  sessionID: string
  /** Its folder: the server part has one copy per folder, and only that one knows its permissions. */
  directory: string
  /** Desktop works with several; the terminal with one. */
  server?: string
}

/** `missing`: that server doesn't have Headway. */
export type Answer = { ok: true; progress: Progress } | { ok: false; missing: boolean }

export type FeedState =
  | { status: "idle" }
  | { status: "loading"; sessionID: string }
  /** `stale`: the last read failed, so this is what was last known. */
  | { status: "ready"; sessionID: string; progress: Progress; stale: boolean }
  | { status: "missing"; sessionID: string }

export interface Feed {
  /** Follow this session, or none. */
  open(target?: Target): void
  /** The server says this session's progress may have changed. */
  changed(sessionID: string): void
  /** The connection is back: events may have been missed. */
  reconnected(): void
  state(): FeedState
  onChange(fn: () => void): () => void
  close(): void
}

export interface FeedDeps {
  snapshot(target: Target): Promise<Answer>
  delay(seconds: number, fn: () => void): { cancel(): void }
}

const IDLE: FeedState = { status: "idle" }

export function createFeed({ snapshot, delay }: FeedDeps): Feed {
  let state: FeedState = IDLE
  let target: Target | undefined
  /** Goes up with every session opened and every new connection: an answer from before is dropped. */
  let generation = 0
  let reading = false
  let again = false
  let failures = 0
  let retry: { cancel(): void } | undefined
  let closed = false
  const listeners = new Set<() => void>()

  const set = (next: FeedState) => {
    state = next
    for (const listener of [...listeners])
      try {
        listener()
      } catch {
        // Its own problem: the others still hear the change.
      }
  }
  const stopRetry = () => {
    retry?.cancel()
    retry = undefined
  }

  const retryLater = () => {
    retry = delay(RETRY_SECONDS[Math.min(failures++, RETRY_SECONDS.length - 1)]!, () => {
      // It has run: cancelling it now would make Desktop drop the request it is about to send, for good.
      retry = undefined
      void read()
    })
  }

  async function read(): Promise<void> {
    if (!target) return
    if (reading) {
      again = true
      return
    }
    stopRetry()
    reading = true
    again = false
    const [mine, asked] = [generation, target]
    const answer = await snapshot(asked).catch((): Answer => ({ ok: false, missing: false }))
    if (mine !== generation) return
    reading = false
    if (answer.ok) {
      failures = 0
      set({ status: "ready", sessionID: asked.sessionID, progress: answer.progress, stale: false })
    } else if (answer.missing) set({ status: "missing", sessionID: asked.sessionID })
    else if (state.status === "ready" && !state.stale) set({ ...state, stale: true })
    if (mine !== generation) return
    // A change was heard while asking: what came back may be from before it.
    if ((answer.ok || answer.missing) && again) void read()
    // A folder just opened answers before its plugins have loaded, so `missing` is asked again, but not for ever.
    else if (!answer.ok && (!answer.missing || failures < MISSING_RETRIES)) retryLater()
  }

  return {
    open(next) {
      if (closed || (next?.sessionID === target?.sessionID && next?.directory === target?.directory && next?.server === target?.server)) return
      generation++
      stopRetry()
      reading = false
      failures = 0
      target = next
      set(next ? { status: "loading", sessionID: next.sessionID } : IDLE)
      void read()
    },
    changed(sessionID) {
      if (sessionID === target?.sessionID) void read()
    },
    reconnected() {
      // What was asked over the old connection may never be answered.
      generation++
      reading = false
      void read()
    },
    state: () => state,
    onChange(fn) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    close() {
      closed = true
      generation++
      stopRetry()
      target = undefined
      listeners.clear()
      state = IDLE
    },
  }
}
