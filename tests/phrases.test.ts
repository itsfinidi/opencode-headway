import { expect, test } from "vitest"
import { createT } from "../src/locale"
import { describeTool } from "../src/model/action"
import type { Agent, Progress } from "../src/model/types"
import { createPhrases } from "../src/phrases"

const es = createPhrases(createT("es"))
const en = createPhrases(createT("en"))
const agent = (more: Partial<Agent> = {}): Agent => ({ id: "a", name: "general", text: "Mirar librerías", status: "running", startedAt: 0, ...more })
const progress = (more: Partial<Progress> = {}): Progress => ({
  state: "working",
  strip: true,
  title: "Acceso",
  tasks: [{ text: "Leer", status: "completed" }, { text: "Pasar las\npruebas", status: "in_progress" }],
  done: 4,
  total: 6,
  current: 1,
  action: { kind: "run", detail: "npm test" },
  agents: [],
  waits: [],
  ...more,
})

test("a tool call becomes an action with a short detail", () => {
  expect(describeTool("read", { path: "/a/b/login.ts" })).toEqual({ kind: "read", detail: "login.ts" })
  expect(describeTool("read", { path: "C:\\a\\login.ts" })).toEqual({ kind: "read", detail: "login.ts" })
  expect(describeTool("read", { path: "." })).toEqual({ kind: "read", detail: "." })
  expect(describeTool("write", { path: "src/a.ts" })).toEqual({ kind: "edit", detail: "a.ts" })
  expect(describeTool("patch", { patchText: "*** x" })).toEqual({ kind: "edit" })
  expect(describeTool("shell", { command: "npm test\nrm x" })).toEqual({ kind: "run", detail: "npm test" })
  expect(describeTool("grep", { pattern: "session" })).toEqual({ kind: "search", detail: "session" })
  expect(describeTool("websearch", { query: "google oauth" })).toEqual({ kind: "search", detail: "google oauth" })
  expect(describeTool("webfetch", { url: "https://example.com/a?token=1" })).toEqual({ kind: "web", detail: "example.com" })
  expect(describeTool("subagent", { description: "Mirar librerías" })).toEqual({ kind: "delegate", detail: "Mirar librerías" })
  expect(describeTool("raro", null)).toEqual({ kind: "other", detail: "raro" })
})

test("a long detail is cut at 60 characters, and a missing one is left out", () => {
  const { detail } = describeTool("shell", { command: "x".repeat(90) })
  expect(detail).toHaveLength(60)
  expect(detail!.endsWith("…")).toBe(true)
  expect(describeTool("shell", {})).toEqual({ kind: "run" })
  expect(describeTool("read", { path: 3 })).toEqual({ kind: "read" })
})

test("working: the task on one line and what the agent does", () => {
  expect(es.headline(progress())).toBe("Pasar las pruebas")
  expect(es.detail(progress())).toBe("Ejecutando npm test")
  expect(en.detail(progress())).toBe("Running npm test")
  expect(es.detail(progress({ action: undefined }))).toBe("")
  expect(es.action({ kind: "edit" })).toBe("Editando archivos")
  expect(es.action({ kind: "other", detail: "skill" })).toBe("Usando skill")
})

test("the other states say what is going on", () => {
  const agents = [agent(), agent({ id: "b", status: "waiting" }), agent({ id: "c", status: "done" })]
  expect(es.detail(progress({ state: "waiting-agents", agents }))).toBe("Esperando a 2 subagentes")
  expect(es.detail(progress({ state: "waiting-agents", agents: [agent()] }))).toBe("Esperando a 1 subagente")
  expect(es.headline(progress({ state: "previous" }))).toBe("Plan anterior")
  expect(es.detail(progress({ state: "previous" }))).toBe("")
  expect(es.headline(progress({ state: "paused" }))).toBe("Pasar las pruebas")
  expect(es.detail(progress({ state: "paused" }))).toBe("En pausa")
  expect(es.detail(progress({ state: "failed" }))).toBe("Se ha parado por un error")
  expect(es.headline(progress({ state: "done", current: undefined, ms: 72_000 }))).toBe("Plan terminado")
  expect(es.detail(progress({ state: "done", ms: 72_000 }))).toBe("en 1:12")
  expect(es.detail(progress({ state: "done" }))).toBe("")
})

test("counts, waits and times", () => {
  expect(es.count(progress())).toBe("4 de 6")
  expect(en.count(progress())).toBe("4 of 6")
  expect(es.count(progress(), true)).toBe("4/6")
  expect(es.waits(1)).toBe("Te espera 1")
  expect(es.waits(2)).toBe("Te esperan 2")
  expect(es.agents(1)).toBe("1 subagente")
  expect(es.agents(2)).toBe("2 subagentes")
  expect(es.duration(28_000)).toBe("0:28")
  expect(es.duration(999)).toBe("0:00")
  expect(es.duration(3_725_000)).toBe("1:02:05")
  expect(es.duration(-5)).toBe("0:00")
})

test("an agent's line: who it is and what it does or needs", () => {
  expect(es.agentLine(agent({ action: { kind: "web", detail: "example.com" } }))).toBe("general · Consultando example.com")
  expect(es.agentLine(agent())).toBe("general · Trabajando")
  expect(es.agentLine(agent({ status: "waiting", waitsFor: "read sample.env" }))).toBe("general · Te espera: read sample.env")
  expect(es.agentLine(agent({ status: "done" }))).toBe("general · Terminado")
})
