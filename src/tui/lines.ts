// What the terminal draws, as lines of coloured text that never go past the width they are given.
import type { FeedState } from "../client/feed"
import type { Burst, Look } from "../client/moments"
import { oneLine } from "../model/text"
import type { Agent, Progress, Task } from "../model/types"
import { alerts, type Phrases } from "../phrases"

export type Tone = "strong" | "text" | "muted" | "accent" | "success" | "warning"
export type Span = { text: string; tone: Tone; bold?: boolean; strike?: boolean }

/** Below this many columns the strip says its numbers without words. */
const NARROW = 50
/** The longest a task that is not done may be, in lines. */
const MAX_LINES = 3

/** Characters drawn two columns wide: East Asian wide and full-width ones, and emoji. */
const WIDE = /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}]|\p{Emoji_Presentation}/u
/** Characters drawn over the one before. */
const NONE = /[\p{Mn}\p{Me}\p{Cf}]/u

const charColumns = (char: string) => (NONE.test(char) ? 0 : WIDE.test(char) ? 2 : 1)
/** The columns `text` takes in a terminal. */
export const columns = (text: string) => [...text].reduce((sum, char) => sum + charColumns(char), 0)

/** The start of `text` that fits in `width`. */
function start(text: string, width: number): string {
  let out = ""
  let used = 0
  for (const char of text) {
    used += charColumns(char)
    if (used > width) break
    out += char
  }
  return out
}

/** `text` in `width` columns, ending in "…" when it doesn't fit. */
function fit(text: string, width: number): string {
  if (columns(text) <= width) return text
  return width < 1 ? "" : `${start(text, width - 1).trimEnd()}…`
}

/** `text` in lines of `width` columns, broken between words where it can be. */
function wrap(text: string, width: number, max = MAX_LINES): string[] {
  const lines: string[] = []
  let rest = oneLine(text)
  while (columns(rest) > width && lines.length < max - 1) {
    const head = start(rest, width)
    if (head === "") break
    const space = rest[head.length] === " " ? head.length : head.lastIndexOf(" ")
    const cut = space > 0 ? space : head.length
    lines.push(rest.slice(0, cut).trimEnd())
    rest = rest.slice(cut).trimStart()
  }
  return [...lines, fit(rest, width)]
}

const span = (text: string, tone: Tone, more: Omit<Span, "text" | "tone"> = {}): Span => ({ text, tone, ...more })
const width = (line: readonly Span[]) => line.reduce((sum, each) => sum + columns(each.text), 0)

/** `line` cut to `room` columns. */
function clip(line: readonly Span[], room: number): Span[] {
  const out: Span[] = []
  for (const each of line) {
    const text = fit(each.text, room)
    if (text !== "") out.push({ ...each, text })
    room -= columns(text)
    if (text !== each.text) break
  }
  return out
}

/** `left`, cut if it has to be, and `right` against the other edge. */
function spread(left: readonly Span[], right: readonly Span[], room: number): Span[] {
  const end = width(right)
  if (end === 0 || end + 2 > room) return clip(end === 0 ? left : right, room)
  const kept = clip(left, room - end - 2)
  return [...kept, span(" ".repeat(room - end - width(kept)), "muted"), ...right]
}

/** One segment per task, together as wide as `room`. None when they don't fit. `burst`: those just finished fill and light up. */
function segments({ tasks, current, state }: Progress, room: number, burst?: Burst): Span[] {
  const shown = tasks.map((task, index) => ({ task, index })).filter(({ task }) => task.status !== "cancelled")
  const free = room - (shown.length - 1)
  if (shown.length === 0 || free < shown.length) return []
  return shown.flatMap(({ task, index }, place) => {
    const size = Math.floor(free / shown.length) + (place < free % shown.length ? 1 : 0)
    const fresh = burst?.finished.includes(index) ?? false
    const full = burst && fresh ? Math.round(size * burst.fill) : size
    const lit = burst !== undefined && burst.glow > 0.5 && (fresh || state === "done")
    const own =
      task.status === "completed" ? [span("━".repeat(full), lit ? "strong" : "success"), span("━".repeat(size - full), "accent")].filter((each) => each.text !== "")
      : index === current ? [span("━".repeat(size), "accent")]
      : [span("─".repeat(size), "muted")]
    return place === 0 ? own : [span(" ", "muted"), ...own]
  })
}

const alive = ({ agents }: Progress) => agents.filter((agent) => agent.status !== "done")

export function stripLines(progress: Progress, x: Phrases, room: number, look: Look = { presence: 1 }): Span[][] {
  if (!progress.strip || look.presence <= 0 || room < 1) return []
  const short = room < NARROW
  const detail = x.detail(progress)
  // The finished plan has a headline of its own.
  const finished = progress.state === "done" ? undefined : look.burst?.text
  const left = finished !== undefined ? [span("✓ ", "success"), span(oneLine(finished), "strong", { bold: true })] : [span(x.headline(progress), "strong", { bold: true }), ...(detail ? [span(progress.state === "done" ? " " : " · ", "muted"), span(oneLine(detail), "muted")] : [])]
  const right: Span[] = []
  const waits = progress.waits.length
  const agents = alive(progress).length
  if (waits > 0) right.push(span(`⚠ ${short ? waits : x.waits(waits)}`, "warning"), span(short ? "  " : "    ", "muted"))
  else if (agents > 0 && !short) right.push(span(x.agents(agents), "muted"), span("    ", "muted"))
  right.push(span(x.count(progress, short), "text"))
  const bar = segments(progress, room, look.burst)
  return [spread(left, right, room), ...(bar.length > 0 ? [bar] : [])]
}

export function detailLines(state: FeedState, x: Phrases, room: number, now: number): Span[][] {
  if (room < 1 || state.status === "idle") return []
  const words = (text: string, tone: Tone, bold = false) => wrap(text, room).map((line) => [span(line, tone, bold ? { bold } : {})])
  if (state.status === "loading") return words(x.t("loading"), "muted")
  if (state.status === "missing") return [...words(x.t("missing"), "strong", true), ...words(x.t("missing.hint"), "muted")]

  const { progress, sessionID } = state
  const agents = alive(progress)
  const problems = progress.problems?.length ? [[], ...words(x.t("problems"), "strong"), ...progress.problems.flatMap((problem) => words(problem, "muted"))] : []
  if (progress.state === "none") {
    const running = agents.flatMap((agent) => agentLines(x, agent, room, now))
    return [...words(x.t("empty"), "strong", true), ...words(x.t("empty.hint"), "muted"), ...(running.length > 0 ? [[], ...running] : []), ...problems]
  }

  const count = span(x.count(progress, true), "text")
  const bar = segments(progress, room - columns(count.text) - 2)
  const going = progress.state === "working" || progress.state === "waiting-agents"
  const symbol = progress.state === "done" ? span("✓ ", "success") : going ? span("● ", "accent") : span("○ ", "muted")
  const headline = item(symbol, wrap(x.headline(progress), room - 2), going ? "accent" : "strong", { bold: true })
  const summary = x.summary(progress)
  const inside = [
    ...(summary ? [[span(oneLine(summary), "muted")]] : []),
    ...progress.waits.filter((wait) => wait.sessionID === sessionID).map((wait) => [span("⚠ ", "warning"), span(oneLine(x.waitsFor(wait.what)), "text")]),
    ...agents.flatMap((agent) => agentLines(x, agent, room - 2, now)),
  ]
  const next = progress.tasks.filter((task, index) => index !== progress.current && (task.status === "pending" || task.status === "in_progress"))
  const done = progress.tasks.filter((task) => task.status === "completed" || task.status === "cancelled")
  return [
    [span(fit(oneLine(progress.title), room), "strong", { bold: true })],
    bar.length > 0 ? [...bar, span("  ", "muted"), count] : clip([count], room),
    [],
    ...headline,
    ...inside.map((line) => [span("  ", "muted"), ...line]),
    ...section(x.t("section.next"), next, (task) => item(span("○ ", "muted"), wrap(task.text, room - 2), "text")),
    ...section(x.t("section.done"), done, (task) => [finished(x, task, room), ...happened(x, task, room)]),
    ...(progress.more ? [[], [span(x.t("more", { count: progress.more }), "muted")]] : []),
    ...problems,
  ].map((line) => clip(line, room))
}

/** A symbol and its text, the lines after the first under the text. */
const item = (symbol: Span, lines: readonly string[], tone: Tone, more: Omit<Span, "text" | "tone"> = {}): Span[][] =>
  lines.map((line, index) => [index === 0 ? symbol : span("  ", "muted"), span(line, tone, more)])

const section = (title: string, tasks: readonly Task[], draw: (task: Task) => Span[][]): Span[][] =>
  tasks.length === 0 ? [] : [[], [span(title, "strong"), span(` ${tasks.length}`, "muted")], ...tasks.flatMap(draw)]

function finished(x: Phrases, { text, status, ms }: Task, room: number): Span[] {
  const cancelled = status === "cancelled"
  return spread([cancelled ? span("- ", "muted") : span("✓ ", "success"), span(oneLine(text), "muted", cancelled ? { strike: true } : {})], ms === undefined ? [] : [span(x.duration(ms), "muted")], room)
}

/** Under a finished task, what was seen to happen during it. */
function happened(x: Phrases, task: Task, room: number): Span[][] {
  const facts = x.facts(task)
  return facts === "" ? [] : wrap(facts, room - 2).map((line) => [span("  ", "muted"), span(line, alerts(task) ? "warning" : "muted")])
}

/** What it was asked for and for how long it has been at it; then who it is and what it does or needs. */
function agentLines(x: Phrases, agent: Agent, room: number, now: number): Span[][] {
  const waiting = agent.status === "waiting"
  return [
    spread([waiting ? span("⚠ ", "warning") : span("● ", "accent"), span(oneLine(agent.text), "text")], [span(x.duration(now - agent.startedAt), "muted")], room),
    [span("  ", "muted"), span(oneLine(x.agentLine(agent)), waiting ? "warning" : "muted")],
  ]
}
