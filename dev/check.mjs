// Checks Headway in the real OpenCode Desktop and terminal, both headless, in a disposable profile
// with a made-up model (dev/provider.mjs). One line per check: `PASS <id>` or `FAIL <id>: why`.
//
// Usage: node dev/check.mjs [--only ID[,ID...]] [--shots DIR], by default /tmp/opencode/headway-check
//
// What it needs is at the top of dev/apps.mjs.
import { cpSync, readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { has, sleep, STRIP, terminal, until, withApps } from "./apps.mjs"
import { SCRIPTS, TASKS } from "./provider.mjs"
import { CLI } from "./real/profile.mjs"

const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)
const only = option("--only")?.split(",")
const shots = resolve(option("--shots") ?? "/tmp/opencode/headway-check")
const lang = "es_ES.UTF-8"

// ---- The checks. Each has a session of its own, so any can run alone.

const CHECKS = {
  async plan({ desk, term, open, say, gate, allow, both, shot }) {
    const id = await open("plan")
    await say(id, "plan")
    await both(TASKS[0], "Ejecutando npm test", "0 de 6")
    if (!(await desk.panelOpen())) await desk.pressStrip()
    await until("Desktop's panel opens", desk.panel, has(TASKS[0], "Después", TASKS[5]))
    await until("the sidebar has the detail", term.side, has(`● ${TASKS[0]}`, "Ejecutando npm test", "Después 5"))
    // One plan, said once in each app: OpenCode draws nothing of its own from it.
    const twice = await desk.outside(TASKS[0])
    if (twice.length > 0) throw new Error(`OpenCode shows the task too: ${twice}`)
    if ((await term.side()).some((line) => /Todo/.test(line))) throw new Error("the terminal has a second list")
    await shot("working")
    gate("test")
    await both(TASKS[1], "1 de 6", "1 subagente")
    gate("child")
    await both(TASKS[1], "Te espera 1")
    await until("the panel says what waits", desk.panel, has("general · Te espera: read sample.env"))
    await shot("waiting")
    await allow(id)
    await both("1 subagente")
    gate("child")
    await until("the subagent leaves", desk.strip, (texts) => !texts.includes("1 subagente"))
    gate("test")
    await both(TASKS[4], "4 de 6")
    await shot("two-at-once")
    await desk.open("dark")
    await sleep(800)
    await desk.shot("-dark")
    await desk.open("light")
    gate("test")
    await both("Plan terminado", "6 de 6")
    await until("the panel has the total time", desk.panel, has(/^6 tareas en \d+:\d\d$/))
    await shot("done")
    await until("the finished plan leaves the strip by itself", desk.strip, (texts) => texts.length === 0, 6)
    await until("and the terminal's", term.left, (lines) => !lines.some((line) => line.includes("Plan terminado")), 2)
    await until("it is still in the panel", desk.panel, has("Plan terminado"))
    await until("and in the sidebar", term.side, has(/Plan terminado/))
    await shot("left")
  },
  /** What happened during each task, and nothing of a command but its name. */
  async facts({ desk, term, open, say, gate, both, shot }) {
    await say(await open("facts"), "facts")
    await both(TASKS[0], "Ejecutando npm test", "0 de 4")
    if ([...(await desk.strip()), ...(await desk.panel())].some((text) => text.includes("EXAMPLE-KEY"))) throw new Error("Desktop shows a key")
    if ((await term.left()).some((line) => /EXAMPLE-KEY.*0 de 4/.test(line)) || (await term.side()).some((line) => line.includes("EXAMPLE-KEY"))) throw new Error("the terminal shows a key")
    if (!(await desk.panelOpen())) await desk.slash("/headway")
    gate("test")
    await until("the first task's facts", desk.panel, has("2 archivos · npm test: correcto"))
    gate("test")
    const all = ["2 archivos · npm test: correcto", "1 archivo · npm test: ejecutado", "1 archivo · make check: con errores", "1 archivo · nada ejecutado después del último cambio"]
    await until("everyone's facts", desk.panel, has(...all))
    await until("and in the terminal", async () => [(await term.side()).join(" ").replace(/ +/g, " ")], ([side]) => all.every((each) => side.includes(each)))
    await shot("facts")
  },
  /** Pictures of a task finishing and of the plan leaving, one after another: effect-*.png. */
  async effects({ desk, term, open, say, gate, both }) {
    await say(await open("effects"), "effects")
    await both(TASKS[0], "0 de 3")
    const film = async (name, test, ms) => {
      const seen = []
      const start = Date.now()
      gate("test")
      for (let i = 0; Date.now() - start < ms; i++) {
        const [texts, lines] = await Promise.all([desk.strip(), term.left()])
        seen.push({ at: Date.now() - start, desk: texts[0] ?? "", term: lines.find((line) => test.test(line)) ?? "" })
        await Promise.all([desk.shot(`-effect-${name}-${String(i).padStart(2, "0")}`), term.shot(`-effect-${name}-${String(i).padStart(2, "0")}`)])
      }
      return seen
    }
    const one = await film("task", /de 3/, 2500)
    console.log(one.map((each) => `     ${each.at} ms · ${each.desk} · ${each.term.replace(/ +/g, " ")}`).join("\n"))
    if (!one.some((each) => each.desk === TASKS[0]) || !one.some((each) => each.term.startsWith(`✓ ${TASKS[0]}`))) throw new Error("the finished task was not named")
    if (one.at(-1).desk !== TASKS[1] || !one.at(-1).term.startsWith(TASKS[1])) throw new Error("the next task did not take its place")
    await desk.open("dark")
    await sleep(800)
    const end = await film("end", /de 3/, 6000)
    console.log(end.map((each) => `     ${each.at} ms · ${each.desk} · ${each.term.replace(/ +/g, " ")}`).join("\n"))
    const last = (part) => end.findLast((each) => each[part].startsWith("Plan terminado"))?.at
    const first = (part) => end.find((each) => each[part].startsWith("Plan terminado"))?.at
    await desk.open("light")
    for (const part of ["desk", "term"]) if (!(last(part) - first(part) > 2800 && last(part) - first(part) < 4600) || end.at(-1)[part] !== "") throw new Error(`${part}: the finished plan stayed from ${first(part)} to ${last(part)} ms`)
  },
  async open({ desk, term, open, say, gate, both, shot }) {
    const id = await open("open")
    await say(id, "more")
    await both(TASKS[2], "2 de 4")
    const was = await desk.panelOpen()
    for (const [press, open] of [["pressStrip", !was], ["pressStrip", was], ["slash", !was], ["slash", was]]) {
      await desk[press]("/headway")
      await until(`${press}: the panel ${open ? "opens" : "closes"}`, desk.panelOpen, (now) => now === open)
      await sleep(500)
    }
    await term.open(id, 80)
    await until("the strip at 80 columns", term.left, has(new RegExp(`^${TASKS[2]}.*2 de 4$`)))
    await term.shot("-80")
    await term.slash("/headway")
    await until("/headway opens the detail", term.left, has("Después 1", "Hecho 2"))
    await term.shot("-80-panel")
    await term.slash("/headway").catch(() => {})
    await term.open(id, 160)
    await until("the strip is back", term.left, has(/2 de 4$/))
    await term.press(/Guardar la sesión · /)
    await until("a click on the strip opens the panel", term.lines, (lines) => lines.filter((line) => line.includes("Después 1")).length > 0 && !lines.some((line) => line.includes("Context")))
    await term.shot("-panel")
    gate("test")
  },
  async pause({ desk, term, api, mock, open, say, both, shot }) {
    const id = await open("pause")
    await say(id, "pause")
    await both(TASKS[1], "En pausa", "1 de 4")
    await shot("paused")
    await api.post(`/api/session/${id}/compact`)
    await api.post(`/api/experimental/session/${id}/wait`)
    const compaction = (await api.get(`/api/session/${id}/context`)).find((message) => message.type === "compaction")
    if (compaction?.status !== "completed") throw new Error("the conversation was not compacted")
    await sleep(1000)
    await both(TASKS[1], "En pausa", "1 de 4")
    await say(id, "simple")
    await both("Plan anterior", "1 de 4")
    await shot("previous")
    mock.release()
    await api.post(`/api/experimental/session/${id}/wait`)
  },
  async fail({ open, say, both, shot }) {
    await say(await open("fail"), "fail")
    await both("Se ha parado por un error", "1 de 3")
    await shot("failed")
  },
  async agents({ open, say, gate, both, shot }) {
    await say(await open("agents"), "agents")
    await both(TASKS[1], "Esperando a 1 subagente", "1 de 3")
    await shot("agents")
    gate("child")
  },
  /** The plan ends and the conversation is compacted while another session is on screen. */
  async away({ desk, term, open, say, gate, api, both }) {
    const id = await open("away")
    await say(id, "away")
    await both(TASKS[0], "0 de 2")
    await open("empty")
    gate("test")
    await api.post(`/api/experimental/session/${id}/wait`)
    await api.post(`/api/session/${id}/compact`)
    await api.post(`/api/experimental/session/${id}/wait`)
    await open("away")
    if (!(await desk.panelOpen())) await desk.slash("/headway")
    await until("the panel has the finished plan", desk.panel, has("Plan terminado"))
    await until("and the sidebar", term.side, has(/Plan terminado/))
    if ((await desk.strip()).length > 0) throw new Error("a plan finished before has a strip")
  },
  /** A subagent's own subagent asks for permission. */
  async nested({ open, say, both, allow }) {
    const id = await open("nested")
    await say(id, "nested")
    await both(TASKS[0], "Te espera 1", "0 de 2")
    await allow(id)
    await both("En pausa", "0 de 2")
  },
  async long({ desk, term, open, say, gate, both, shot }) {
    await say(await open("long"), "long")
    await both(/^Tarea larga con mucho texto/, "2 de 60")
    await shot("long")
    const strip = (await desk.ins.elements()).find((each) => each.path.includes("opencode-headway") && STRIP.test(each.label ?? ""))
    if (strip.rect[3] > 60) throw new Error(`the strip is ${strip.rect[3]} high`)
    if ((await term.left()).filter((line) => /Tarea larga.*2 de 60/.test(line)).length !== 1) throw new Error("the terminal's strip takes more lines")
    gate("test")
  },
  async empty({ desk, term, open, say, api }) {
    const id = await open("empty")
    await say(id, "empty")
    await api.post(`/api/experimental/session/${id}/wait`)
    await sleep(1500)
    if ((await desk.strip()).length > 0) throw new Error("an empty list has a strip")
    await until("the sidebar says there is no plan", term.side, has("Aún no hay plan"))
    await term.shot("-empty")
  },
  async switch({ desk, open, say, gate, ids }) {
    const other = await open("switch")
    await say(other, "more")
    await until("its plan", desk.strip, has("2 de 4"))
    for (let round = 0; round < 6; round++) {
      await desk.open(ids.empty)
      for (let i = 0; i < 5; i++) if ((await desk.strip()).length > 0 && i > 0) throw new Error("the plan of another session is shown")
      await desk.open(other)
      await until("its plan again", desk.strip, has("2 de 4"), 5)
    }
    gate("test")
  },
  async big({ profile, api, ids, open, say, both, gate }) {
    await say(await open("big"), "more")
    await both("2 de 4")
    gate("test")
    await api.post(`/api/experimental/session/${ids.big}/wait`)
    // The same conversation over and over, up to 2,000 messages, with long outputs in between.
    const data = await api.get(`/api/experimental/session/${ids.big}/export`)
    const once = data.messages
    const [first, last] = [once[0].time.created, once.at(-1).time.created]
    data.messages = Array.from({ length: 2000 }, (_, i) => {
      const message = structuredClone(once[i % once.length])
      const later = Math.floor(i / once.length) * (last - first + 10)
      message.id = `${message.id.slice(0, -6)}${String(i).padStart(6, "0")}`
      for (const part of [message, ...(Array.isArray(message.content) ? message.content : [])]) {
        for (const key of Object.keys(part.time ?? {})) part.time[key] += later
        if (part.type === "tool" && part.name === "shell") part.state.content = [{ type: "text", text: "x".repeat(20_000) }]
      }
      return message
    })
    data.info.id = `${data.info.id.slice(0, -4)}0big`
    const { id } = await api.post("/api/experimental/session/import", data)
    const at = `/api/rpc/headway/snapshot?location[directory]=${encodeURIComponent(join(profile.root, "work/sandbox"))}`
    const times = []
    for (let i = 0; i < 15; i++) {
      const start = performance.now()
      const answer = await api.post(at, { input: { sessionID: id } })
      times.push(performance.now() - start)
      if ((answer.output ?? answer).total !== 4) throw new Error(`the plan: ${JSON.stringify(answer).slice(0, 300)}`)
    }
    // Its messages are read whole the first time, and then only when something happens in it.
    const [whole, middle] = [times[0], times.toSorted((a, b) => a - b)[7]].map(Math.round)
    console.log(`     2,000 messages, ${Math.round(JSON.stringify(data).length / 1e6)} MB: ${whole} ms whole, then ${middle} ms`)
    if (whole > 150 || middle > 30) throw new Error("reading a long session is slow")
  },
}

/** These change the profile's settings: they come last. They use the sessions of the checks before. */
const SETTINGS = {
  async light({ profile, ids }) {
    const term = terminal(profile, { lang, shots, env: { HEADWAY_TUI_LIGHT: "1" } })
    try {
      await term.open(ids.pause)
      await until("the plan", term.side, has(/1\/4$/))
      await term.shot("-light")
    } finally {
      await term.close()
    }
  },
  /** With OpenCode's own list turned on there are two again, and the terminal's can be hidden. */
  async repeated({ term, config, create, say, api }) {
    const experimental = { todo: true }
    await config({ experimental })
    const id = await create("repeated")
    await say(id, "fail")
    await api.post(`/api/experimental/session/${id}/wait`)
    await term.open(id)
    await until("OpenCode's own list is there", term.side, has(/Todo/))
    await config({ experimental, cli: { plugins: ["-opencode.sidebar.todo"] } })
    await term.open(id)
    await until("Headway's is there", term.side, has(/1\/3$/))
    if ((await term.side()).some((line) => /Todo/.test(line))) throw new Error("the list of OpenCode is still there")
    await term.shot("-no-repeat")
    await config({})
  },
  async crash({ profile, desk, ids, say }) {
    await desk.open(ids.empty)
    await say(ids.empty, "more")
    await until("it works", desk.strip, has("2 de 4", "Ejecutando npm test"))
    // The profile's own server only: its environment names the profile.
    for (const pid of readdirSync("/proc").filter((name) => /^\d+$/.test(name))) {
      try {
        if (readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("\0serve\0") && readFileSync(`/proc/${pid}/environ`, "utf8").includes(`HOME=${profile.root}\0`)) process.kill(Number(pid), "SIGKILL")
      } catch {}
    }
    await sleep(1500)
    await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
    await until("after the server dies, the work is said to have stopped", desk.strip, has("2 de 4", "En pausa"), 40)
  },
  async guide({ api, mock, config, pkg, create, say }) {
    const offered = async () => {
      const id = await create("guide")
      mock.requests.length = 0
      await say(id, "none")
      await api.post(`/api/experimental/session/${id}/wait`)
      const asked = mock.requests.find((each) => each.tools?.length > 0)
      return { tool: asked.tools.some((each) => each.function.name === "todowrite"), text: JSON.stringify(asked.messages).includes("todowrite") }
    }
    const on = await offered()
    if (!on.tool || !on.text) throw new Error(`by default: ${JSON.stringify(on)}`)
    await config({ plugins: [{ package: pkg, options: { guide: false } }] })
    const off = await offered()
    if (off.tool || off.text) throw new Error(`with guide: false: ${JSON.stringify(off)}`)
  },
  async missing({ desk, ids, config }) {
    await config({ plugins: [] })
    await desk.open(ids.empty)
    await desk.open(ids.pause)
    await until("no strip", desk.strip, (texts) => texts.length === 0)
    if (!(await desk.panelOpen())) await desk.slash("/headway")
    await until("the panel says why", desk.panel, has("Headway no está en el servidor de esta sesión"))
    await desk.shot("-missing")
  },
}

// ---- The run.

const results = []
const titles = Object.fromEntries(Object.keys(CHECKS).map((id) => [id, id === "plan" ? "Añadir inicio de sesión con Google" : `Prueba ${id}`]))
await withApps({ lang, shots, titles }, async (apps) => {
  const { desk, term, mock, log } = apps
  const context = { ...apps, say: (id, script) => apps.say(id, script in SCRIPTS ? `Sigue, por favor. HW:${script}` : "Hola") }
  for (const [id, check] of Object.entries({ ...CHECKS, ...SETTINGS })) {
    if (only && !only.includes(id)) continue
    try {
      await check(context)
      results.push(true)
      console.log(`PASS ${id}`)
    } catch (error) {
      results.push(false)
      console.log(`FAIL ${id}: ${error.message}`)
      cpSync(log, join(shots, "desktop.log"))
      await desk.shot(`-FAIL-${id}`).catch(() => {})
      await term.shot(`-FAIL-${id}`).catch(() => {})
    }
    // Nothing of this one goes on into the next.
    mock.release()
  }
})
console.log(`${results.filter(Boolean).length} of ${results.length} passed`)
if (results.includes(false)) process.exitCode = 1
