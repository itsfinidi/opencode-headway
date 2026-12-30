// What the strip does for a moment, for either app: a task that has just finished fills its segment
// and glows, and a finished plan stays a little and leaves. It only looks at what the feed gives.
import type { Progress } from "../model/types"
import type { FeedState } from "./feed"

/** In milliseconds. The two of a finished task together are under a second. */
export const FILL = 400
export const GLOW = 500
/** How long a finished plan stays, its fading included. */
export const FAREWELL = 4000
const FADE = 300
const FRAME = 33

export interface Burst {
  /** The tasks that have just finished, as indexes of `tasks`. */
  finished: readonly number[]
  /** The last of them. */
  text: string
  /** How much of their segments is filled, from 0 to 1. */
  fill: number
  /** How much they shine, from 0 to 1. */
  glow: number
}

export interface Look {
  /** From 1, there, to 0, gone. */
  presence: number
  burst?: Burst
}

export interface Moments {
  /** Everything the feed gives goes through here, in order. */
  see(state: FeedState): void
  look(state: FeedState): Look
  close(): void
}

export interface MomentsDeps {
  delay(seconds: number, fn: () => void): { cancel(): void }
  now(): number
  /** Something moved: draw again. */
  onFrame(): void
}

const GONE: Look = { presence: 0 }

export function createMoments({ delay, now, onFrame }: MomentsDeps): Moments {
  let last: { sessionID: string; progress: Progress } | undefined
  let burst: { at: number; finished: readonly number[]; text: string } | undefined
  /** When the plan was seen to finish. */
  let ended: number | undefined
  let timer: { cancel(): void } | undefined

  /** The time since `at`. A clock that went back counts as over. */
  const since = (at: number | undefined) => {
    const passed = at === undefined ? Infinity : now() - at
    return passed < 0 ? Infinity : passed
  }
  /** Until something has to be drawn again; nothing when all is still. */
  const wait = () => {
    if (since(burst?.at) < FILL + GLOW) return FRAME
    const passed = since(ended)
    return passed < FAREWELL ? Math.max(FRAME, FAREWELL - FADE - passed) : undefined
  }
  const run = () => {
    timer?.cancel()
    timer = undefined
    const ms = wait()
    if (ms === undefined) return
    timer = delay(ms / 1000, () => {
      // It has run: it must not be cancelled any more.
      timer = undefined
      onFrame()
      run()
    })
  }

  return {
    see(state) {
      if (state.status === "idle" || state.sessionID !== last?.sessionID) last = burst = ended = undefined
      if (state.status === "ready") {
        const { sessionID, progress } = state
        const finished = last ? justFinished(last.progress, progress) : []
        if (finished.length > 0 && progress.strip) burst = { at: now(), finished, text: progress.tasks[finished.at(-1)!]!.text }
        if (progress.state !== "done") ended = undefined
        else if (last && last.progress.state !== "done") ended = now()
        last = { sessionID, progress }
      }
      run()
    },
    look(state) {
      if (state.status !== "ready" || !state.progress.strip) return GONE
      const leaving = state.progress.state === "done" ? FAREWELL - since(ended) : Infinity
      if (leaving <= 0) return GONE
      const look: Look = { presence: Math.min(1, leaving / FADE) }
      const passed = since(burst?.at)
      // The list may have changed since.
      if (burst && passed < FILL + GLOW && burst.finished.every((index) => state.progress.tasks[index]?.status === "completed")) {
        const { finished, text } = burst
        look.burst = { finished, text, fill: 1 - (1 - Math.min(1, passed / FILL)) ** 2, glow: passed < FILL ? 0 : 1 - (passed - FILL) / GLOW }
      }
      return look
    },
    close() {
      timer?.cancel()
      timer = last = burst = ended = undefined
    },
  }
}

/** The tasks finished in `after` that were in `before`, by their text, and not finished. */
function justFinished(before: Progress, after: Progress): number[] {
  return after.tasks.flatMap((task, index) => {
    if (task.status !== "completed") return []
    const same = before.tasks[index]
    const was = same?.text === task.text ? same : before.tasks.find((each) => each.text === task.text)
    return was && was.status !== "completed" ? [index] : []
  })
}
