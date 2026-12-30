import { expect, test } from "vitest"
import type { FeedState } from "../src/client/feed"
import { createT } from "../src/locale"
import type { Progress } from "../src/model/types"
import { createPhrases } from "../src/phrases"
import { columns, detailLines, stripLines, type Span } from "../src/tui/lines"
import { agent, many, progress } from "./fixtures/progress"

const es = createPhrases(createT("es"))
const plain = (lines: Span[][]) => lines.map((line) => line.map((span) => span.text).join(""))
const strip = (more: Partial<Progress>, width: number) => plain(stripLines(progress(more), es, width))
const ready = (more: Partial<Progress> = {}): FeedState => ({ status: "ready", sessionID: "a", progress: progress(more), stale: false })
const detail = (state: FeedState, width = 37) => plain(detailLines(state, es, width, 61_000))
const wait = { sessionID: "a", kind: "permission" as const, what: "shell rm x" }

test("the columns a text takes", () => {
  expect([columns("abc"), columns("测试"), columns("é"), columns("e\u0301"), columns("🚀"), columns("✓●○⚠━─…")]).toEqual([3, 4, 1, 1, 2, 7])
})

test("the strip is two lines that fill the width", () => {
  const lines = strip({ waits: [wait] }, 80)
  expect(lines).toEqual([
    "Escribir y pasar las pruebas · Ejecutando npm test       ⚠ Te espera 1    4 de 6",
    "━━━━━━━━━━━━━ ━━━━━━━━━━━━━ ━━━━━━━━━━━━━ ━━━━━━━━━━━━ ━━━━━━━━━━━━ ────────────",
  ])
  expect(lines.map(columns)).toEqual([80, 80])
})

test("nothing without a plan worth a place, or without room", () => {
  expect(strip({ strip: false }, 80)).toEqual([])
  expect(strip({}, 0)).toEqual([])
})

test("cancelled tasks have no segment, and too many tasks leave only the count", () => {
  const tasks = progress().tasks.map((task, i) => (i === 5 ? { ...task, status: "cancelled" as const } : task))
  expect(strip({ tasks }, 80)[1]!.split(" ")).toHaveLength(5)
  expect(strip({ tasks: many(40), current: 0 }, 80)[1]!.split(" ")).toHaveLength(40)
  expect(strip({ tasks: many(60), total: 60, current: 0 }, 80)).toHaveLength(1)
})

test("a narrow strip keeps the count and cuts the task", () => {
  const [line] = strip({ waits: [wait] }, 30)
  expect(columns(line!)).toBe(30)
  expect(line).toMatch(/^Escribir y.*… +⚠ 1 +4\/6$/)
})

test("no line is ever wider than its place, whatever the text", () => {
  const text = "测试 una tarea muy larga\ncon saltos ".repeat(12)
  const long = { tasks: [{ text, status: "in_progress" as const }, { text, status: "pending" as const }, { text, status: "completed" as const, ms: 5_000_000 }], current: 0, title: text, action: { kind: "run" as const, detail: text }, waits: [{ ...wait, what: text }], agents: [agent({ text, name: text })] }
  for (const width of [1, 2, 5, 12, 20, 30, 37, 80, 160]) {
    expect(strip(long, width).length).toBeLessThanOrEqual(2)
    for (const line of [...strip(long, width), ...detail(ready(long), width)]) {
      expect(columns(line), `${width}: ${line}`).toBeLessThanOrEqual(width)
      expect(line).not.toMatch(/[\n\u001b]/)
    }
  }
})

test("the subagents at work are counted when nothing waits", () => {
  expect(strip({ agents: [agent()] }, 80)[0]).toMatch(/ 1 subagente +4 de 6$/)
})

test("the detail, as designed", () => {
  const agents = [agent({ status: "waiting", waitsFor: "read x" }), agent({ id: "b", text: "Mirar librerías", action: { kind: "web", detail: "example.com" } }), agent({ id: "c", text: "Acabado", status: "done" })]
  expect(detail(ready({ agents, waits: [wait, { ...wait, sessionID: "ses_kid", what: "read x" }] }))).toEqual([
    "Añadir inicio de sesión con Google",
    "━━━━━ ━━━━━ ━━━━━ ━━━━ ━━━━ ────  4/6",
    "",
    "● Escribir y pasar las pruebas",
    "  Ejecutando npm test",
    "  ⚠ Te espera: shell rm x",
    "  ⚠ Probar el acceso             1:00",
    "    general · Te espera: read x",
    "  ● Mirar librerías              1:00",
    "    general · Consultando example.com",
    "",
    "Después 1",
    "○ Actualizar la guía",
    "",
    "Hecho 4",
    "✓ Revisar el acceso actual       0:28",
    "✓ Crear la conexión              0:32",
    "✓ Guardar la sesión",
    "✓ Añadir el botón                0:05",
  ])
})

test("a long task in hand or to come goes on in more lines, a done one is cut", () => {
  const text = "Escribir las pruebas del acceso con Google y con contraseña"
  const tasks = [{ text, status: "in_progress" as const }, { text, status: "pending" as const }, { text, status: "completed" as const }]
  expect(detail(ready({ tasks, current: 0, action: undefined })).slice(3)).toEqual([
    "● Escribir las pruebas del acceso con", "  Google y con contraseña", "",
    "Después 1", "○ Escribir las pruebas del acceso con", "  Google y con contraseña", "",
    "Hecho 1", "✓ Escribir las pruebas del acceso co…",
  ])
})

test("cancelled tasks are marked and struck through, under Done", () => {
  const tasks = [{ text: "A", status: "in_progress" as const }, { text: "B", status: "cancelled" as const }]
  const lines = detailLines(ready({ tasks, current: 0 }), es, 37, 0)
  expect(plain(lines).slice(-2)).toEqual(["Hecho 1", "- B"])
  expect(lines.at(-1)!.find((span) => span.text === "B")!.strike).toBe(true)
})

test("a finished plan reads as one sentence in the strip", () => {
  expect(strip({ state: "done", done: 6, current: undefined, action: undefined, ms: 72_000 }, 80)[0]).toMatch(/^Plan terminado en 1:12 +6 de 6$/)
})

test("what became of the plan", () => {
  const tasks = progress().tasks.map((task) => ({ ...task, status: "completed" as const }))
  expect(detail(ready({ state: "done", tasks, done: 6, current: undefined, action: undefined, ms: 72_000 })).slice(3, 5)).toEqual(["✓ Plan terminado", "  6 tareas en 1:12"])
  expect(detail(ready({ state: "previous", action: undefined })).slice(3, 5)).toEqual(["○ Plan anterior", "  Escribir y pasar las pruebas"])
  expect(detail(ready({ state: "paused", action: undefined })).slice(3, 5)).toEqual(["○ Escribir y pasar las pruebas", "  En pausa"])
})

test("without a plan, without Headway and while reading", () => {
  const none = { state: "none" as const, strip: false, tasks: [], done: 0, total: 0, current: undefined, action: undefined }
  expect(detail(ready(none))[0]).toBe("Aún no hay plan")
  expect(detail(ready({ ...none, agents: [agent()] })).slice(-2)).toEqual(["● Probar el acceso               1:00", "  general · Trabajando"])
  expect(detail({ status: "missing", sessionID: "a" }).join(" ")).toContain("Headway no está en el servidor")
  expect(detail({ status: "loading", sessionID: "a" })).toEqual(["Leyendo el plan…"])
  expect(detail({ status: "idle" })).toEqual([])
})

test("a task that has just finished says so while its segment fills and glows, always as wide", () => {
  const lines = (fill: number, glow = 0) => stripLines(progress(), es, 80, { presence: 1, burst: { finished: [3], text: "Añadir el\nbotón", fill, glow } })
  expect(plain(lines(0))[0]).toMatch(/^✓ Añadir el botón +4 de 6$/)
  for (const at of [lines(0), lines(0.5), lines(1), lines(1, 1)]) expect(plain(at).map(columns)).toEqual([80, 80])
  // The fourth of six, 12 columns: from the accent to the green, then lit.
  const tones = (at: Span[][]) => at[1]!.filter((span) => span.text.trim() !== "").map((span) => `${span.tone} ${span.text.length}`)
  expect(tones(lines(0.5))).toEqual(["success 13", "success 13", "success 13", "success 6", "accent 6", "accent 12", "muted 12"])
  expect(tones(lines(1, 0.8))).toEqual(["success 13", "success 13", "success 13", "strong 12", "accent 12", "muted 12"])
  expect(tones(lines(1, 0.2))).toEqual(["success 13", "success 13", "success 13", "success 12", "accent 12", "muted 12"])
})

test("the finished plan lights up whole and then leaves", () => {
  const done = progress({ state: "done", tasks: progress().tasks.map((task) => ({ ...task, status: "completed" as const })), done: 6 })
  const lit = stripLines(done, es, 80, { presence: 1, burst: { finished: [5], text: "Actualizar la guía", fill: 1, glow: 1 } })
  expect(plain(lit)[0]).toMatch(/^Plan terminado /)
  expect(new Set(lit[1]!.filter((span) => span.text.trim() !== "").map((span) => span.tone))).toEqual(new Set(["strong"]))
  expect(stripLines(done, es, 80, { presence: 0 })).toEqual([])
})

test("tasks that don't fit are counted at the end", () => {
  expect(detail(ready({ more: 4800 })).slice(-2)).toEqual(["", "y 4800 tareas más"])
})

test("parts of Headway that don't work are named at the end", () => {
  expect(detail(ready({ problems: ["server.guide · Error"] })).slice(-3)).toEqual(["", "Una parte de Headway no funciona", "server.guide · Error"])
})

test("under a done task, what happened during it, in amber when a check failed", () => {
  const facts = { files: 2, checks: [{ name: "npm test", result: "failed" as const }], stale: true as const }
  const tasks = [{ text: "A", status: "completed" as const, ms: 5000, facts }]
  const lines = detailLines(ready({ state: "done", tasks, current: undefined }), es, 37, 0).slice(-3)
  expect(plain(lines)).toEqual(["✓ A                              0:05", "  2 archivos · npm test: con errores,", "  antes del último cambio"])
  expect(lines[1]!.at(-1)!.tone).toBe("warning")
})
