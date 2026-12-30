import { expect, test, vi } from "vitest"
import { startWindow } from "../src/app/window"
import { createT } from "../src/locale"
import { agent, progress } from "./fixtures/progress"
import { fakeUi, node, texts } from "./fixtures/ui"

type Listener = (...args: any[]) => void
function signal() {
  const listeners: Listener[] = []
  return { Connect: (fn: Listener) => void listeners.push(fn), emit: (...args: any[]) => listeners.forEach((fn) => fn(...args)) }
}
const view = { reducedMotion: false, Memo: (_key: string, _version: unknown, build: () => unknown) => build(), Handler: (fn: unknown) => fn }

function world({ routed = { id: "a", serverId: "local", directory: "/work" } as any, brokenPanel = false, answer = async (_id: string): Promise<any> => ({ ok: true, status: 200, json: { output: progress() } }) } = {}) {
  const specs: Record<string, any> = {}
  const calls: any[] = []
  const toggled: string[] = []
  const ticks: (() => void)[] = []
  const [routedChanged, changed, connected, events, disposing] = [signal(), signal(), signal(), signal(), signal()]
  let panelState = "closed"
  let version = 0
  const services: Record<string, any> = {
    Server: {
      RpcAsync: (...args: any[]) => (calls.push(args), answer(args[2].sessionID)),
      OnEvent: (prefix: string) => (expect(prefix).toBe("rpc.headway"), events),
      Connected: connected,
    },
    Sessions: { Routed: () => routed, RoutedChanged: routedChanged, Changed: changed },
    Layout: { TogglePanel: (id: string) => toggled.push(id), PanelState: () => panelState },
    I18n: { T: createT("es"), Changed: signal() },
  }
  const add = (kind: string) => (spec: any) => ((specs[kind] = spec), { Withdraw() {} })
  const ctx = {
    GetService: (name: string) => services[name],
    CreateSignal: () => ({ Fire: () => version++, Version: () => version }),
    AddSlot: add("slot"), AddPanel: brokenPanel ? () => { throw new Error("no") } : add("panel"), AddCommand: add("command"),
    Disposing: disposing,
  } as unknown as WindowContext
  startWindow(ctx, { ui: fakeUi, task: { delay: (_: number, fn: () => void) => (ticks.push(fn), { cancel: () => void ticks.splice(ticks.indexOf(fn), 1) }) } as never })
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  return {
    specs, calls, toggled, ticks, settle, events, connected, disposing, version: () => version,
    route: (next: any) => ((routed = next), routedChanged.emit(next)),
    show: (state: string) => (panelState = state),
    strip: (props: object = { sessionId: "a" }) => node(specs.slot.render(view, props)),
    panel: (props: object = { sessionId: "a" }) => node(specs.panel.render(view, props)),
  }
}

test("the open session's progress is asked for in its own folder and server, and drawn", async () => {
  const w = world()
  await w.settle()
  expect(w.calls).toEqual([["headway", "snapshot", { sessionID: "a" }, { directory: "/work", server: "local" }]])
  expect(w.specs.slot.at).toBe("composer.before")
  expect(texts(w.strip())).toContain("4 de 6")
  expect(texts(w.panel())).toContain("Después")
})

test("nothing is drawn for a session other than the one read, nor in a new draft", async () => {
  const w = world()
  await w.settle()
  expect(w.strip({ sessionId: "b" })).toBeNull()
  expect(w.strip({})).toBeNull()
  expect(texts(w.panel({ sessionId: "b" }))).toEqual(["Leyendo el plan…"])
})

test("its events, a new connection and another session read again", async () => {
  const w = world()
  await w.settle()
  w.events.emit({ type: "rpc.headway.updated", data: { sessionID: "a" } })
  await w.settle()
  w.events.emit({ type: "rpc.headway.updated", data: { sessionID: "z" } })
  w.connected.emit(false)
  await w.settle()
  expect(w.calls).toHaveLength(2)
  w.connected.emit(true)
  await w.settle()
  expect(w.calls).toHaveLength(3)
  w.route({ id: "b", serverId: "other", directory: "/b" })
  await w.settle()
  expect(w.calls.at(-1)).toEqual(["headway", "snapshot", { sessionID: "b" }, { directory: "/b", server: "other" }])
  w.route(null)
  expect(w.strip()).toBeNull()
})

test("a server without Headway: no strip, and the panel says it", async () => {
  for (const answer of [{ ok: false, status: 400, json: { type: "rpc.unavailable" } }, { ok: false, status: 0, error: "http: RPC is unavailable: headway: status 400" }]) {
    const w = world({ answer: async () => answer })
    await w.settle()
    expect(w.strip()).toBeNull()
    expect(texts(w.panel())[0]).toBe("Headway no está en el servidor de esta sesión")
    // It may still be loading.
    expect(w.ticks).toHaveLength(1)
  }
})

test("any other failure, or an answer that is no progress, is tried again", async () => {
  for (const answer of [{ ok: false, status: 0, error: "timeout" }, { ok: true, status: 200, json: { output: { hello: 1 } } }, { ok: true, status: 200 }]) {
    const w = world({ answer: async () => answer })
    await w.settle()
    expect(w.strip()).toBeNull()
    expect(w.ticks).toHaveLength(1)
  }
})

test("the strip and the command open and close the panel", async () => {
  const w = world()
  await w.settle()
  w.strip().children[0]!.props.onPress()
  w.specs.command.run()
  expect(w.toggled).toEqual(["progress", "progress"])
  expect(w.specs.command).toMatchObject({ slash: { name: "headway" }, requiresSession: true, title: "Headway: abrir o cerrar el plan" })
})

test("the clock runs only while the panel is on screen and a subagent works", async () => {
  const w = world({ answer: async () => ({ ok: true, json: { output: progress({ agents: [agent()] }) } }) })
  await w.settle()
  w.panel()
  expect(w.ticks).toHaveLength(0)
  w.show("visible")
  w.panel()
  w.panel()
  expect(w.ticks).toHaveLength(1)
  const before = w.version()
  w.ticks.shift()!()
  expect(w.version()).toBe(before + 1)
  w.disposing.emit("quit")
})

test("a task that finishes on screen moves only the strip, and the finished plan leaves it", async () => {
  let now = progress()
  const w = world({ answer: async () => ({ ok: true, json: { output: now } }) })
  const update = async (state: typeof now) => {
    now = state
    w.events.emit({ type: "rpc.headway.updated", data: { sessionID: "a" } })
    await w.settle()
  }
  await w.settle()
  expect(w.ticks).toHaveLength(0)
  const finish = (count: number) => now.tasks.map((task, i) => (i < count ? { ...task, status: "completed" as const } : task))
  await update(progress({ tasks: finish(5), done: 5, current: 5 }))
  expect(texts(w.strip())).toEqual(["Escribir y pasar las pruebas", "5 de 6"])
  expect(w.ticks).toHaveLength(1)
  await update(progress({ state: "done", tasks: finish(6), done: 6 }))
  expect(texts(w.strip())[0]).toBe("Plan terminado")
  expect(w.ticks).toHaveLength(1)
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000)
  try {
    expect(w.strip()).toBeNull()
    expect(texts(w.panel())).toContain("Plan terminado")
    w.ticks.shift()!()
    expect(w.ticks).toHaveLength(0)
  } finally {
    clock.mockRestore()
  }
})

test("a part that can't be added doesn't stop the others", () => {
  expect(Object.keys(world({ brokenPanel: true }).specs).sort()).toEqual(["command", "slot"])
})
