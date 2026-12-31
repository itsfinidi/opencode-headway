export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled"

export interface ListedTask {
  text: string
  status: TaskStatus
}

/** The tasks of a list too long to show, only counted. Cancelled ones are in `hidden` alone. */
export interface Rest {
  hidden: number
  done: number
  /** Those in progress. */
  active: number
  total: number
}

/** One finished `todowrite` call: the whole list as the agent left it. */
export interface PlanUpdate {
  /** The call's id. */
  id: string
  /** When it finished, in milliseconds. */
  at: number
  tasks: readonly ListedTask[]
  rest?: Rest
}

/** A command that checks something, such as `npm test`. `ran`: how it ended is not known. */
export interface Check {
  name: string
  result: "ok" | "failed" | "ran"
}

/** Something that was done: files that changed, or anything that was run, with the checks in it. */
export type Deed = { at: number; /** A subagent did it. */ agent?: true } & ({ kind: "change"; files: readonly string[]; loose?: true } | { kind: "run"; checks: readonly Check[] })

/** What was seen to happen while a task was in hand. It is no judgement of the task. */
export interface TaskFacts {
  /** How many files changed. */
  files: number
  /** The last time of each check. */
  checks: readonly Check[]
  /** They are all from before the last change, and no other came after it. */
  stale?: true
  /** Nothing at all was run after the last change. */
  untried?: true
  /** Subagents did part of it. */
  agents?: true
}

export interface Task extends ListedTask {
  /** When it was last seen going from anything else to in progress. */
  start?: number
  end?: number
  /** How long it took. Absent when it was never seen in progress or the work stopped halfway. */
  ms?: number
  facts?: TaskFacts
}

export interface Plan {
  startedAt: number
  updatedAt: number
  tasks: readonly Task[]
  rest?: Rest
  /** When more than one task was in hand. */
  shared: readonly { from: number; to: number }[]
}

/** What a session is doing now. `detail` is short text of its own: a file's name, a command. */
export interface Action {
  kind: "read" | "edit" | "run" | "search" | "web" | "delegate" | "other"
  detail?: string
}

/** What the server knows of a subagent's session. */
export interface AgentFacts {
  id: string
  name: string
  /** What it was asked for, in a few words. */
  text: string
  running: boolean
  /** Each stretch of work, oldest first. Without `to` it goes on. */
  runs: readonly { from: number; to?: number }[]
  action?: Action
}

/** Something only the user can answer, in the session or in one of its subagents'. */
export interface Wait {
  sessionID: string
  kind: "permission" | "question"
  what: string
}

/** Everything the progress is worked out from. */
export interface Facts {
  title: string
  running: boolean
  updates: readonly PlanUpdate[]
  /** The user's messages. `first`: the first one since the session last went idle. */
  prompts: readonly { at: number; first: boolean }[]
  /** Each time the session went idle. */
  idles: readonly { at: number; outcome: "succeeded" | "failed" | "interrupted" }[]
  action?: Action
  agents: readonly AgentFacts[]
  waits: readonly Wait[]
  /** What was done in the session and by its subagents, in any order. */
  deeds: readonly Deed[]
  /** There may be more subagents than the ones read. */
  partial?: true
}

export type ProgressState = "none" | "working" | "waiting-agents" | "previous" | "paused" | "failed" | "done"

export interface Agent {
  id: string
  name: string
  text: string
  status: "running" | "waiting" | "done"
  startedAt: number
  endedAt?: number
  action?: Action
  waitsFor?: string
}

/** What the apps draw. */
export interface Progress {
  state: ProgressState
  /** Whether it is worth a place over the composer. */
  strip: boolean
  title: string
  tasks: readonly Task[]
  /** Finished tasks and all of them, cancelled ones left out. */
  done: number
  total: number
  /** How many tasks are not in `tasks`: only the first ones are. */
  more?: number
  /** The task in hand, as an index of `tasks`. Absent when it is not among them. */
  current?: number
  action?: Action
  agents: readonly Agent[]
  waits: readonly Wait[]
  /** How long the whole plan took, once done. */
  ms?: number
  /** The parts of Headway that don't work now, each with its kind of error. */
  problems?: readonly string[]
}
