import { expect, test } from "vitest"
import { panel } from "../src/app/panel"
import type { FeedState } from "../src/client/feed"
import { createT } from "../src/locale"
import type { Progress } from "../src/model/types"
import { createPhrases } from "../src/phrases"
import { agent, progress } from "./fixtures/progress"
import { fakeUi, moving, node, texts, walk } from "./fixtures/ui"

const es = createPhrases(createT("es"))
const ready = (more: Partial<Progress> = {}, stale = false): FeedState => ({ status: "ready", sessionID: "a", progress: progress(more), stale })
const draw = (state: FeedState, calm = false) => node({ type: "root", props: {}, children: panel(fakeUi, state, es, { now: 61_000, calm }) })

test("the title, the task in hand, what comes next and what is done", () => {
  expect(texts(draw(ready()))).toEqual([
    "Añadir inicio de sesión con Google", "4 de 6",
    "Escribir y pasar las pruebas", "Ejecutando npm test",
    "Después", "1", "Actualizar la guía",
    "Hecho", "4", "Revisar el acceso actual", "0:28", "Crear la conexión", "0:32", "Guardar la sesión", "Añadir el botón", "0:05",
  ])
})

test("done and cancelled tasks are struck through, under Done", () => {
  const tasks = [...progress().tasks.slice(0, 5), { text: "Actualizar la guía", status: "cancelled" as const }]
  const root = draw(ready({ tasks, total: 5 }))
  expect(texts(root)).not.toContain("Después")
  expect(walk(root).filter((each) => each.type === "rich").map((each) => each.props.spans[0].strike)).toEqual(Array(5).fill(true))
  expect(walk(root).filter((each) => each.type === "canvas").map((each) => each.props.label)).toContain("Cancelada")
})

test("subagents at work or waiting are under the task in hand, with their time; finished ones are not", () => {
  const agents = [agent({ action: { kind: "web", detail: "example.com" } }), agent({ id: "b", text: "Otro", status: "waiting", waitsFor: "read sample.env" }), agent({ id: "c", text: "Acabado", status: "done" })]
  const shown = texts(draw(ready({ agents, waits: [{ sessionID: "b", kind: "permission", what: "read sample.env" }] })))
  expect(shown).toContain("general · Consultando example.com")
  expect(shown).toContain("general · Te espera: read sample.env")
  expect(shown).toContain("1:00")
  expect(shown).not.toContain("Acabado")
})

test("what the session itself waits for is said once", () => {
  const shown = texts(draw(ready({ waits: [{ sessionID: "a", kind: "permission", what: "shell rm x" }, { sessionID: "a", kind: "question", what: "" }] })))
  expect(shown).toContain("Te espera: shell rm x")
  expect(shown).toContain("Te espera: una pregunta")
})

test("a next pending task in hand is not repeated under Next", () => {
  const tasks = progress().tasks.map((task) => (task.status === "in_progress" ? { ...task, status: "pending" as const } : task))
  expect(texts(draw(ready({ tasks }))).filter((text) => text === "Escribir y pasar las pruebas")).toHaveLength(1)
})

test("a finished plan says how many tasks it had and how long it took", () => {
  const tasks = progress().tasks.map((task) => ({ ...task, status: "completed" as const }))
  const done = { state: "done" as const, tasks, done: 6, current: undefined, action: undefined }
  expect(texts(draw(ready({ ...done, ms: 72_000 })))).toEqual(expect.arrayContaining(["Plan terminado", "6 tareas en 1:12"]))
  expect(texts(draw(ready(done)))).toContain("6 tareas")
})

test("a previous plan names the task it was on", () => {
  expect(texts(draw(ready({ state: "previous", action: undefined }))).slice(2, 4)).toEqual(["Plan anterior", "Escribir y pasar las pruebas"])
})

test("without a plan it says so, and still shows the subagents at work", () => {
  const root = draw(ready({ state: "none", strip: false, tasks: [], done: 0, total: 0, current: undefined, action: undefined, agents: [agent()] }))
  expect(texts(root)[0]).toBe("Aún no hay plan")
  expect(texts(root)).toContain("general · Trabajando")
})

test("a server without Headway, and the first read", () => {
  expect(texts(draw({ status: "missing", sessionID: "a" }))[0]).toBe("Headway no está en el servidor de esta sesión")
  expect(texts(draw({ status: "loading", sessionID: "a" }))).toEqual(["Leyendo el plan…"])
  expect(draw({ status: "idle" }).children).toEqual([])
})

test("nothing moves with reduced motion, nor in what may be out of date", () => {
  const agents = [agent()]
  expect(moving(draw(ready({ agents }))).length).toBeGreaterThan(0)
  expect(moving(draw(ready({ agents }), true))).toEqual([])
  expect(moving(draw(ready({ agents }, true)))).toEqual([])
})

test("tasks that don't fit are counted at the end", () => {
  expect(texts(draw(ready({ more: 1 }))).at(-1)).toBe("y 1 tarea más")
  expect(texts(draw(ready({ more: 4800 }))).at(-1)).toBe("y 4800 tareas más")
})

test("when the task in hand is one of those, the card says how many tasks there are", () => {
  expect(texts(draw(ready({ current: undefined, action: undefined, total: 5000, more: 4800 })))).toContain("5000 tareas")
})

test("parts of Headway that don't work are named at the end, with a plan or without one", () => {
  const problems = ["server.guide · Error", "strip.render · TypeError"]
  expect(texts(draw(ready({ problems }))).slice(-3)).toEqual(["Una parte de Headway no funciona", ...problems])
  expect(texts(draw(ready({ state: "none", strip: false, tasks: [], problems })))).toContain("server.guide · Error")
  expect(texts(draw(ready({ problems: [] })))).not.toContain("Una parte de Headway no funciona")
})

test("under a done task, what happened during it; in amber when a check failed", () => {
  const [first, second, ...others] = progress().tasks
  const tasks = [{ ...first!, facts: { files: 2, checks: [{ name: "npm test", result: "ok" as const }] } }, { ...second!, facts: { files: 0, checks: [{ name: "npm test", result: "failed" as const }] } }, ...others]
  const root = draw(ready({ tasks }))
  const line = (text: string) => walk(root).find((each) => each.text === text)
  expect(line("2 archivos · npm test: correcto")!.props.color).toBe("text-weaker")
  expect(line("npm test: con errores")!.props.color).toBe("status-warning")
})
