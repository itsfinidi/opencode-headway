// What both apps write about the progress.
import type { Action, Agent, Progress, Task } from "./model/types"
import { oneLine } from "./model/text"

/** Text `key` in the app's language; with a number `args.count`, in its plural form. */
export type T = (key: string, args?: Record<string, string | number>) => string

export interface Phrases {
  t: T
  /** The task in hand, or what became of the plan. */
  headline(progress: Progress): string
  /** What goes on now; "" when there is nothing to add. */
  detail(progress: Progress): string
  /** The line under the headline where there is room for the whole plan. */
  summary(progress: Progress): string
  action(action: Action): string
  count(progress: Progress, short?: boolean): string
  waits(count: number): string
  /** What exactly waits; a question without a title is just that. */
  waitsFor(what: string | undefined): string
  agents(count: number): string
  agentLine(agent: Agent): string
  duration(ms: number): string
  /** What was seen to happen during a finished task; "" when nothing is known. */
  facts(task: Task): string
}

/** Whether something went wrong in it that must not be missed. */
export const alerts = ({ facts }: Task) => facts?.checks.some((check) => check.result === "failed") ?? false

export function createPhrases(t: T): Phrases {
  const action = ({ kind, detail }: Action) => (detail ? t(`action.${kind}`, { detail }) : t(`action.${kind}.none`))
  const waitsFor = (what: string | undefined) => t("waits.for", { what: what || t("wait.question") })
  const duration = (ms: number) => {
    const seconds = Math.max(0, Math.floor(ms / 1000))
    const two = (n: number) => String(n).padStart(2, "0")
    const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
  }
  const detail = (progress: Progress) => {
    switch (progress.state) {
      case "working":
        return progress.action ? action(progress.action) : ""
      case "waiting-agents":
        return t("state.waiting", { count: progress.agents.filter((agent) => agent.status !== "done").length })
      case "paused":
        return t("state.paused")
      case "failed":
        return t("state.failed")
      case "done":
        return progress.ms === undefined ? "" : t("state.done.time", { time: duration(progress.ms) })
      default:
        return ""
    }
  }
  // The one in hand may be among those that are only counted.
  const task = ({ tasks, current, total }: Progress) => (tasks[current ?? -1] ? oneLine(tasks[current!]!.text) : t("tasks", { count: total }))
  return {
    t,
    action,
    detail,
    duration,
    waitsFor,
    headline(progress) {
      if (progress.state === "done") return t("state.done")
      if (progress.state === "previous") return t("state.previous")
      return task(progress)
    },
    summary(progress) {
      if (progress.state === "done") return [t("tasks", { count: progress.done }), detail(progress)].filter(Boolean).join(" ")
      return progress.state === "previous" ? task(progress) : detail(progress)
    },
    facts({ facts }) {
      if (!facts) return ""
      const checks = facts.checks.map(({ name, result }) => t(`facts.${result}`, { name })).join(" · ")
      return [
        facts.files > 0 ? t("facts.files", { count: facts.files }) : "",
        facts.stale ? t("facts.stale", { checks }) : checks,
        facts.untried ? t("facts.untried") : "",
        facts.agents ? t("facts.agents") : "",
      ].filter(Boolean).join(" · ")
    },
    count: ({ done, total }, short) => (short ? `${done}/${total}` : t("count", { done, total })),
    waits: (count) => t("waits", { count }),
    agents: (count) => t("agents", { count }),
    agentLine(agent) {
      const what =
        agent.status === "waiting" ? waitsFor(agent.waitsFor)
        : agent.status === "done" ? t("agent.done")
        : agent.action ? action(agent.action)
        : t("agent.working")
      return `${agent.name} · ${what}`
    },
  }
}
