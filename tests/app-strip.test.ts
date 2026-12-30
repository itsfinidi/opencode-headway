import { expect, test } from "vitest"
import { strip } from "../src/app/strip"
import { createT } from "../src/locale"
import type { Progress } from "../src/model/types"
import { createPhrases } from "../src/phrases"
import type { Look } from "../src/client/moments"
import { agent, many, progress } from "./fixtures/progress"
import { fakeUi, keyed, moving, node, texts, walk } from "./fixtures/ui"

const es = createPhrases(createT("es"))
const draw = (p: Progress, more: { calm?: boolean; stale?: boolean; look?: Look } = {}) => node(strip(fakeUi, p, es, { onPress: () => {}, calm: false, stale: false, look: { presence: 1 }, ...more }))

test("nothing when there is nothing worth a place", () => {
  expect(draw(progress({ strip: false }))).toBeNull()
  expect(draw(progress({ state: "none", strip: false, tasks: [], total: 0 }))).toBeNull()
})

test("the task in hand, the action, the count and a segment per task", () => {
  const root = draw(progress())
  expect(texts(root)).toEqual(["Escribir y pasar las pruebas", "Ejecutando npm test", "4 de 6"])
  expect(keyed(root, "segment-").map((each) => each.props.fill)).toEqual([...Array(4).fill("status-success"), "text-interactive", "surface-3"])
  expect(root.props).toMatchObject({ role: "button", focusable: true, label: "Abrir o cerrar el plan" })
})

test("cancelled tasks have no segment", () => {
  const tasks = progress().tasks.map((task, i) => (i === 1 ? { ...task, status: "cancelled" as const } : task))
  expect(keyed(draw(progress({ tasks })), "segment-")).toHaveLength(5)
})

test("what waits for the user comes before the subagents at work", () => {
  expect(texts(draw(progress({ agents: [agent()] })))).toContain("1 subagente")
  const waits = [{ sessionID: "ses_kid", kind: "permission" as const, what: "read x" }]
  const shown = texts(draw(progress({ agents: [agent({ status: "waiting" })], waits })))
  expect(shown).toContain("Te espera 1")
  expect(shown).not.toContain("1 subagente")
  expect(texts(draw(progress({ agents: [agent({ status: "done" })] })))).not.toContain("1 subagente")
})

test("the strip keeps its height whatever the plan", () => {
  const root = draw(progress({ tasks: [{ text: "muy larga\n".repeat(30), status: "in_progress" }], current: 0, done: 0, total: 1 }))
  for (const each of [root, ...root.children[0]!.children].filter((each) => each.type === "text")) {
    expect(each.text).not.toContain("\n")
    expect(each.props.noWrap || each.props.truncate).toBe(true)
  }
  expect(keyed(draw(progress({ tasks: many(60), total: 60, current: 0 })), "segment-")).toHaveLength(60)
  const long = draw(progress({ tasks: many(61), total: 61, current: 0 }))
  expect(keyed(long, "segment-")).toHaveLength(0)
  expect(texts(long)).toContain("4 de 61")
})

test("only the work going on moves, and never with reduced motion", () => {
  expect(moving(draw(progress()))).toHaveLength(1)
  expect(moving(draw(progress({ state: "waiting-agents", agents: [agent()] })))).toHaveLength(1)
  expect(moving(draw(progress(), { calm: true }))).toEqual([])
  expect(moving(draw(progress(), { stale: true }))).toEqual([])
  for (const state of ["paused", "failed", "previous"] as const) expect(moving(draw(progress({ state }))), state).toEqual([])
})

const burst = { finished: [3], text: "Añadir el\nbotón", fill: 0.5, glow: 0 }

test("a task that has just finished says so and fills its segment from the left", () => {
  const root = draw(progress(), { look: { presence: 1, burst } })
  expect(texts(root)).toEqual(["Añadir el botón", "4 de 6"])
  expect(walk(root).filter((each) => each.type === "canvas").map((each) => each.props.label)).toEqual(["Hecha"])
  const [, , , segment] = keyed(root, "segment-")
  expect(segment!.props.fill).toBe("text-interactive")
  expect(segment!.children.map((each) => each.props)).toMatchObject([{ w: "50%", fill: "status-success" }])
})

test("then it glows, and with the plan finished so do all", () => {
  const glowing = (p: Progress, calm = false) => keyed(draw(p, { calm, look: { presence: 1, burst: { ...burst, fill: 1, glow: 0.5 } } }), "segment-").map((each) => each.children.length)
  expect(glowing(progress())).toEqual([0, 0, 0, 1, 0, 0])
  const all = progress().tasks.map((task) => ({ ...task, status: "completed" as const }))
  const done = progress({ state: "done", tasks: all, done: 6 })
  expect(glowing(done)).toEqual([1, 1, 1, 1, 1, 1])
  expect(glowing(done, true)).toEqual([0, 0, 0, 0, 0, 0])
  expect(texts(draw(done, { look: { presence: 1, burst } }))[0]).toBe("Plan terminado")
})

test("with reduced motion the finished task is named, and nothing moves", () => {
  const root = draw(progress(), { calm: true, look: { presence: 1, burst } })
  expect(texts(root)[0]).toBe("Añadir el botón")
  expect(keyed(root, "segment-").map((each) => [each.props.fill, each.children.length])[3]).toEqual(["status-success", 0])
  expect(draw(progress(), { calm: true, look: { presence: 0.4 } }).props.opacity).toBe(1)
})

test("it fades and leaves", () => {
  expect(draw(progress(), { look: { presence: 0.4 } }).props.opacity).toBe(0.4)
  expect(draw(progress(), { look: { presence: 0 } })).toBeNull()
})
