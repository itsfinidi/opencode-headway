// The pieces the strip and the panel share. Sizes and colours are the approved design's.
import type { Burst } from "../client/moments"
import type { Agent, Progress, Task } from "../model/types"
import { oneLine } from "../model/text"
import type { Phrases } from "../phrases"
import type { Ui } from "./ui"

/** More tasks than this don't fit as segments: the count says it all. */
const MAX_SEGMENTS = 60
/** How far a segment shines, in points. */
const HALO = 3

export type Mark = Task["status"] | "waiting"

/** A small drawing of a state: done, going on, waiting for the user, pending or cancelled. */
export function mark(ui: Ui, x: Phrases, state: Mark, size: number, moves: boolean): UiNode {
  const base = { w: size, h: size, viewBox: [16, 16] as [number, number], label: x.t(`task.${state}`) }
  switch (state) {
    case "completed":
      return ui.canvas({ ...base, shapes: [
        { kind: "circle", center: [8, 8], radius: 7, fill: "status-success" },
        { kind: "polyline", points: [[4.8, 8.2], [7.1, 10.5], [11.3, 5.9]], color: "bg-base", width: 1.8, cap: "round", join: "round" },
      ] })
    case "waiting":
      return ui.canvas({ ...base, shapes: [
        { kind: "circle", center: [8, 8], radius: 7, fill: "status-warning" },
        { kind: "line", from: [8, 4.4], to: [8, 8.8], color: "bg-base", width: 1.8, cap: "round" },
        { kind: "circle", center: [8, 11.5], radius: 1, fill: "bg-base" },
      ] })
    case "in_progress":
      return ui.canvas({ ...base, ...(moves ? { loop: "spin:1.4" } : {}), shapes: [
        { kind: "circle", center: [8, 8], radius: 6, stroke: "surface-4", strokeWidth: 2 },
        { kind: "arc", center: [8, 8], radius: 6, startAngle: -1.57, endAngle: 0.9, stroke: "text-interactive", strokeWidth: 2, cap: "round" },
      ] })
    case "cancelled":
      return ui.canvas({ ...base, shapes: [
        { kind: "circle", center: [8, 8], radius: 6, stroke: "border-strong", strokeWidth: 1.4 },
        { kind: "line", from: [5.4, 8], to: [10.6, 8], color: "border-strong", width: 1.6, cap: "round" },
      ] })
    default:
      return ui.canvas({ ...base, shapes: [{ kind: "circle", center: [8, 8], radius: 6, stroke: "border-strong", strokeWidth: 1.4 }] })
  }
}

/**
 * One segment per task, cancelled ones left out. Nothing when there are too many to tell apart.
 * With `burst`, those just finished fill from the left and then glow; the finished plan glows whole.
 */
export function segments(ui: Ui, { tasks, current, state }: Progress, height: number, moves: boolean, burst?: Burst): UiNode | null {
  const shown = tasks.map((task, index) => ({ task, index })).filter(({ task }) => task.status !== "cancelled")
  if (shown.length > MAX_SEGMENTS) return null
  const radius = height / 2
  return ui.row({ w: "full", gap: 3 }, shown.map(({ task, index }) => {
    const fresh = burst?.finished.includes(index) ?? false
    const filling = burst && fresh && burst.fill < 1
    const glow = burst && (fresh || state === "done") ? burst.glow : 0
    return ui.box({
      key: `segment-${index}`,
      h: height,
      grow: 1,
      radius,
      fill: task.status === "completed" && !filling ? "status-success" : index === current || filling ? "text-interactive" : "surface-3",
      ...(index === current && moves ? { loop: "blink:1.6:0.45" } : {}),
    }, [
      filling ? ui.box({ w: `${Math.round(burst.fill * 100)}%`, h: height, radius, fill: "status-success" }) : null,
      // A halo around it: a lighter segment would look switched off on a light theme.
      glow > 0 ? ui.box({ pin: { top: -HALO, right: -HALO, bottom: -HALO, left: -HALO }, radius: radius + HALO, fill: "status-success", opacity: glow * 0.4 }) : null,
    ].filter((each) => each !== null))
  }))
}

export const count = (ui: Ui, x: Phrases, progress: Progress) => ui.text(x.count(progress), { size: 12, color: "text-weak", tabular: true, noWrap: true })

/** What waits for the user or, with nothing waiting, how many subagents are at work. */
export function notice(ui: Ui, x: Phrases, { waits, agents }: Progress): UiNode | null {
  if (waits.length > 0)
    return ui.row({ gap: 5, px: 7, h: 20, radius: 10, align: "center", fill: "status-warning-bg" }, [
      mark(ui, x, "waiting", 12, false),
      ui.text(x.waits(waits.length), { size: 12, color: "text-strong", noWrap: true }),
    ])
  const active = agents.filter((agent) => agent.status !== "done").length
  return active > 0 ? ui.text(x.agents(active), { size: 12, color: "text-weak", noWrap: true }) : null
}

/** A finished or pending task's words. */
export function words(ui: Ui, { text, status }: Task, size: number): UiNode {
  const place = { size, grow: 1, shrink: true, minW: 0 }
  if (status === "completed" || status === "cancelled") return ui.rich([{ text: oneLine(text), strike: true }], { ...place, color: "text-weaker" })
  return ui.text(oneLine(text), { ...place, color: "text-weak", wrap: true })
}

/** A subagent at work: what it was asked for, for how long, and what it does or needs. */
export function agentRow(ui: Ui, x: Phrases, agent: Agent, now: number, moves: boolean): UiNode {
  const waiting = agent.status === "waiting"
  return ui.row({ key: `agent-${agent.id}`, w: "full", gap: 10, py: 7, px: 8, radius: 8, align: "start", ...(waiting ? { fill: "status-warning-bg" } : {}) }, [
    ui.box({ pt: 2 }, [mark(ui, x, waiting ? "waiting" : "in_progress", 14, moves)]),
    ui.col({ grow: 1, shrink: true, minW: 0, gap: 2 }, [
      ui.row({ w: "full", gap: 6, align: "center" }, [
        ui.text(agent.text, { size: 13, color: "text-strong", truncate: true, grow: 1, shrink: true, minW: 0 }),
        ui.text(x.duration(now - agent.startedAt), { size: 12, color: "text-weaker", tabular: true, noWrap: true }),
      ]),
      ui.text(x.agentLine(agent), { size: 12, color: waiting ? "text-strong" : "text-weak", truncate: true }),
    ]),
  ])
}
