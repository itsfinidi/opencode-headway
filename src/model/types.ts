export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled"

export interface ListedTask {
  text: string
  status: TaskStatus
}

/** One finished `todowrite` call: the whole list as the agent left it. */
export interface PlanUpdate {
  /** The call's id. */
  id: string
  /** When it finished, in milliseconds. */
  at: number
  tasks: readonly ListedTask[]
}

export interface Task extends ListedTask {
  /** When it was last seen going from anything else to in progress. */
  start?: number
  end?: number
  /** How long it took. Absent when it was never seen in progress or the work stopped halfway. */
  ms?: number
}

export interface Plan {
  startedAt: number
  updatedAt: number
  tasks: readonly Task[]
}
