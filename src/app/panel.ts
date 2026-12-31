// The panel: the task in hand, large, then what comes next and what is done.
import type { FeedState } from "../client/feed"
import type { Agent, Progress, Task } from "../model/types"
import { alerts, type Phrases } from "../phrases"
import { agentRow, count, mark, segments, words } from "./parts"
import type { Ui } from "./ui"

export interface PanelOptions {
  now: number
  /** Reduced motion: nothing moves. */
  calm: boolean
}

export function panel(ui: Ui, state: FeedState, x: Phrases, { now, calm }: PanelOptions): UiNode[] {
  if (state.status === "idle") return []
  if (state.status === "loading") return [ui.text(x.t("loading"), { size: 13, color: "text-weaker" })]
  if (state.status === "missing") return [message(ui, x.t("missing"), x.t("missing.hint"))]

  const { progress, sessionID } = state
  const moves = !calm && !state.stale
  const agents = progress.agents.filter((agent) => agent.status !== "done")
  if (progress.state === "none")
    return [message(ui, x.t("empty"), x.t("empty.hint")), ...(agents.length > 0 ? [ui.col({ w: "full", gap: 2 }, agents.map((agent) => agentRow(ui, x, agent, now, moves)))] : []), ...problems(ui, x, progress)]

  const next = progress.tasks.filter((task, index) => index !== progress.current && (task.status === "pending" || task.status === "in_progress"))
  const done = progress.tasks.filter((task) => task.status === "completed" || task.status === "cancelled")
  const going = moves && (progress.state === "working" || progress.state === "waiting-agents")
  return [
    ui.col({ w: "full", gap: 10 }, [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        ui.text(progress.title, { size: 13, color: "text-weak", truncate: true, grow: 1, shrink: true, minW: 0 }),
        count(ui, x, progress),
      ]),
      segments(ui, progress, 6, going),
    ].filter((each) => each !== null)),
    card(ui, x, progress, sessionID, agents, now, moves),
    list(ui, x, x.t("section.next"), next),
    list(ui, x, x.t("section.done"), done),
    progress.more ? ui.text(x.t("more", { count: progress.more }), { size: 12, color: "text-weaker" }) : null,
    ...problems(ui, x, progress),
  ].filter((each) => each !== null)
}

/** The parts of Headway that don't work: what to say when reporting it. */
const problems = (ui: Ui, x: Phrases, { problems = [] }: Progress): UiNode[] =>
  problems.length === 0 ? [] : [ui.col({ w: "full", gap: 5 }, [
    ui.text(x.t("problems"), { size: 12, weight: "semibold", color: "text-weak", wrap: true }),
    ...problems.map((problem) => ui.text(problem, { size: 12, mono: true, color: "text-weaker", wrap: true })),
  ])]

const message = (ui: Ui, title: string, hint: string) =>
  ui.col({ w: "full", gap: 5 }, [
    ui.text(title, { size: 15, weight: "semibold", color: "text-strong", wrap: true }),
    ui.text(hint, { size: 13, color: "text-weak", wrap: true }),
  ])

function card(ui: Ui, x: Phrases, progress: Progress, sessionID: string, agents: readonly Agent[], now: number, moves: boolean): UiNode {
  const finished = progress.state === "done"
  const detail = x.summary(progress)
  const waits = progress.waits.filter((wait) => wait.sessionID === sessionID)
  return ui.col({ w: "full", gap: 12, pad: 14, radius: 12, fill: finished ? "status-success-bg" : "surface-1", border: "border-weak" }, [
    ui.col({ w: "full", gap: 5 }, [
      ui.text(x.headline(progress), { size: 18, weight: "semibold", color: "text-strong", wrap: true, lineHeight: 24 }),
      detail ? ui.text(detail, { size: 12, mono: progress.state === "working", color: "text-weak", truncate: true }) : null,
    ].filter((each) => each !== null)),
    ...waits.map((wait, index) =>
      ui.row({ key: `wait-${index}`, w: "full", gap: 10, py: 7, px: 8, radius: 8, align: "center", fill: "status-warning-bg" }, [
        mark(ui, x, "waiting", 14, false),
        ui.text(x.waitsFor(wait.what), { size: 13, color: "text-strong", truncate: true, grow: 1, shrink: true, minW: 0 }),
      ]),
    ),
    ...(agents.length > 0 ? [ui.divider(), ui.col({ w: "full", gap: 2 }, agents.map((agent) => agentRow(ui, x, agent, now, moves)))] : []),
  ])
}

function list(ui: Ui, x: Phrases, title: string, tasks: readonly Task[]): UiNode | null {
  if (tasks.length === 0) return null
  return ui.col({ w: "full", gap: 8 }, [
    ui.row({ gap: 6, align: "center" }, [
      ui.text(title, { size: 12, weight: "semibold", color: "text-weak" }),
      ui.text(String(tasks.length), { size: 12, color: "text-weaker", tabular: true }),
    ]),
    ui.col({ w: "full", gap: 9 }, tasks.map((task, index) => {
      const facts = x.facts(task)
      return ui.row({ key: `task-${index}`, w: "full", gap: 10, align: "start" }, [
        ui.box({ pt: 2 }, [mark(ui, x, task.status, 14, false)]),
        facts === "" ? words(ui, task, 13) : ui.col({ grow: 1, shrink: true, minW: 0, gap: 2 }, [
          words(ui, task, 13),
          ui.text(facts, { size: 12, color: alerts(task) ? "status-warning" : "text-weaker", wrap: true }),
        ]),
        ...(task.ms === undefined ? [] : [ui.text(x.duration(task.ms), { size: 12, color: "text-weaker", tabular: true, noWrap: true })]),
      ])
    })),
  ])
}
