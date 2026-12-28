// Checks Headway in the real OpenCode Desktop and terminal, both headless, in a disposable profile
// with a made-up model (dev/provider.mjs). One line per check: `PASS <id>` or `FAIL <id>: why`.
//
// Usage: node dev/check.mjs [--only ID[,ID...]] [--shots DIR]
//
// Needs Linux with gnome-shell, OpenCode Desktop 2.6.6 or later and Python with pyte and Pillow
// (HEADWAY_PYTHON names it). Your own OpenCode is compared before and after: it must not change.
import { spawn } from "node:child_process"
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"
import { SCRIPTS, startProvider, TASKS } from "./provider.mjs"
import { focusWindow, inProfile, launchApp, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { connectInspector } from "./real/inspect.mjs"
import { CLI, writeConfig } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)
const only = option("--only")?.split(",")
const shots = resolve(option("--shots") ?? join(repo, "notas.local/evidencia/2026-12-28"))
const python = process.env.HEADWAY_PYTHON ?? "/tmp/opencode/headway-tui-venv/bin/python"
const LANG = { LANG: "es_ES.UTF-8" }
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/** Waits until `read` gives something `test` accepts; the last value goes in the error. */
async function until(what, read, test, seconds = 15) {
  let value
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(100)) {
    value = await read()
    if (test(value)) return value
  }
  throw new Error(`${what}; there was: ${JSON.stringify(value)?.slice(0, 700)}`)
}
const has = (...parts) => (texts) => parts.every((part) => (part instanceof RegExp ? texts.some((text) => part.test(text)) : texts.includes(part)))

// ---- The apps.

/** A plugin of Desktop that gives the check a button to open each session and to change the colours. */
function helper(dir, ids) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, "plugin.toml"), 'id = "headway-check"\nname = "Check"\nversion = "0.0.1"\ncontract = "1.22"\ndescription = "Opens sessions"\ncapabilities = []\n')
  writeFileSync(join(dir, "init.js"), `const plugin = require("@opencode/plugin"), ui = require("@opencode/ui")
module.exports = plugin.defineWindow((ctx) => {
  const Tabs = ctx.GetService("Tabs"), Theme = ctx.GetService("Theme")
  ctx.AddSlot({ id: "open", at: "titlebar.end", render: () => ui.row({ gap: 1 }, ${JSON.stringify(ids)}.map((id) => ui.box({ key: "open-" + id, w: 2, h: 2, role: "button", label: id, onPress: () => Tabs.Open({ sessionId: id }) })).concat(["dark", "light"].map((name) => ui.box({ key: "open-" + name, w: 2, h: 2, role: "button", label: name, onPress: () => Theme.SetScheme(name) })))) })
})
`)
}

function desktop(ins, profile, compositor) {
  const texts = async (inside) => (await ins.elements()).filter((each) => each.path.includes("opencode-headway") && each.path.includes("composer.before") === inside && typeof each.text === "string").map((each) => each.text)
  /** The mouse and keyboard of the compositor. The window starts 32 points down. */
  const input = (...args) => tool(profile, compositor, "input.py", ...args)
  return {
    ins,
    strip: () => texts(true),
    /** The app keeps what a closed panel last had: only what is on screen counts. */
    panel: () => texts(false),
    panelOpen: async () => (await texts(false)).some((text) => /^(Después|Hecho|Aún no hay plan|Headway no está.*|Leyendo el plan…)$/.test(text)),
    async open(id) {
      const button = (await ins.elements()).find((each) => (each.key ?? "").endsWith(`open-${id}`))
      await ins.action(button.key, "click")
    },
    async pressStrip() {
      const strip = (await ins.elements()).find((each) => each.path.includes("opencode-headway") && each.label === "Abrir o cerrar el plan")
      const [x, y, w, h] = strip.rect
      await input("click", Math.round(x + w / 2), Math.round(y + h / 2 + 32))
    },
    async slash(command) {
      await focusWindow(profile, compositor)
      const box = (await ins.elements()).find((each) => /^(Pregunta|Ask)/.test(each.text ?? each.placeholder ?? "") || each.role === "textbox")
      await input("click", Math.round(box.rect[0] + 60), Math.round(box.rect[1] + 42))
      await input("key", ...[...command].map((letter) => letter.charCodeAt(0).toString(16)))
      await sleep(800)
      await input("key", "ff0d")
    },
    async shot(name) {
      // The app writes only inside its own folders.
      const file = join(profile.root, `${name}.png`)
      await ins.snap(file)
      cpSync(file, join(shots, `desktop-${name}.png`))
    },
  }
}

function terminal(profile, env = {}) {
  const child = spawn(python, ["-I", join(repo, "dev/tui/driver.py")], { env: { ...profile.env, ...env }, stdio: ["pipe", "pipe", "inherit"] })
  const waiting = new Map()
  let id = 0
  let cols = 160
  createInterface({ input: child.stdout }).on("line", (line) => {
    const reply = JSON.parse(line)
    waiting.get(reply.id)?.(reply)
  })
  const call = async (cmd, args = {}) => {
    const reply = await new Promise((done) => {
      waiting.set(++id, done)
      child.stdin.write(JSON.stringify({ id, cmd, ...args }) + "\n")
    })
    if (!reply.ok) throw new Error(`terminal ${cmd}: ${reply.error}`)
    return reply
  }
  const lines = async () => (await call("screen")).lines
  let running = false
  const stop = async () => {
    if (running) await call("stop")
    running = false
  }
  return {
    call,
    lines,
    stop,
    async open(sessionID, width = 160) {
      await stop()
      cols = width
      await call("start", { argv: [CLI, "-s", sessionID], cwd: join(profile.root, "work/sandbox"), env: { ...profile.env, ...LANG }, cols, rows: 45 })
      running = true
      await until("the terminal opens", lines, (all) => all.some((line) => line.includes("Echo")))
    },
    /** The conversation's side, or the sidebar's. */
    left: async () => (await lines()).map((line) => (cols > 120 ? line.slice(0, cols - 42) : line).trim()).filter(Boolean),
    side: async () => (await lines()).map((line) => line.slice(cols - 42).trim()).filter(Boolean),
    async slash(command) {
      await call("type", { text: command })
      await sleep(600)
      await call("write", { data: "\r" })
    },
    async press(pattern) {
      const all = await lines()
      const y = all.findIndex((line) => pattern.test(line))
      if (y < 0) throw new Error(`nothing to press: ${pattern}`)
      await call("click", { x: all[y].search(pattern) + 2, y: y + 1 })
    },
    shot: (name) => call("shot", { path: join(shots, `terminal-${name}.png`) }),
    async close() {
      await stop()
      child.kill()
    },
  }
}

function server(profile) {
  const { password } = JSON.parse(readFileSync(join(profile.env.XDG_CONFIG_HOME, "opencode/service.json"), "utf8"))
  const authorization = `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}`
  const call = async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${profile.ports.server}${path}`, { method, headers: { authorization, "content-type": "application/json" }, body: body && JSON.stringify(body) })
    const text = await response.text()
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text.slice(0, 200)}`)
    const json = text ? JSON.parse(text) : undefined
    return json?.data ?? json
  }
  return { get: (path) => call("GET", path), post: (path, body = {}) => call("POST", path, body) }
}

// ---- The checks. Each has a session of its own, so any can run alone.

const CHECKS = {
  async plan({ desk, term, open, say, gate, allow, both, shot }) {
    const id = await open("plan")
    await say(id, "plan")
    await both(TASKS[0], "Ejecutando npm test", "0 de 6")
    if (!(await desk.panelOpen())) await desk.pressStrip()
    await until("Desktop's panel opens", desk.panel, has(TASKS[0], "Después", TASKS[5]))
    await until("the sidebar has the detail", term.side, has(`● ${TASKS[0]}`, "Ejecutando npm test", "Después 5"))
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
    await desk.shot("dark")
    await desk.open("light")
    gate("test")
    await both("Plan terminado", "6 de 6")
    await until("the panel has the total time", desk.panel, has(/^6 tareas en \d+:\d\d$/))
    await shot("done")
    await say(id, "simple")
    await until("the finished plan leaves the strip", desk.strip, (texts) => texts.length === 0)
    await until("and the terminal's", term.left, (lines) => !lines.some((line) => line.includes("Plan terminado")))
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
    await term.shot("80")
    await term.slash("/headway")
    await until("/headway opens the detail", term.left, has("Después 1", "Hecho 2"))
    await term.shot("80-panel")
    await term.slash("/headway").catch(() => {})
    await term.open(id, 160)
    await until("the strip is back", term.left, has(/2 de 4$/))
    await term.press(/Guardar la sesión · /)
    await until("a click on the strip opens the panel", term.lines, (lines) => lines.filter((line) => line.includes("Después 1")).length > 0 && !lines.some((line) => line.includes("Context")))
    await term.shot("panel")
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
  async long({ desk, term, open, say, gate, both, shot }) {
    await say(await open("long"), "long")
    await both(/^Tarea larga con mucho texto/, "2 de 60")
    await shot("long")
    const strip = (await desk.ins.elements()).find((each) => each.path.includes("opencode-headway") && each.label === "Abrir o cerrar el plan")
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
    await term.shot("empty")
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
    const [middle, most] = [times.toSorted((a, b) => a - b)[7], Math.max(...times)].map(Math.round)
    console.log(`     2,000 messages, ${Math.round(JSON.stringify(data).length / 1e6)} MB: ${middle} ms, ${most} ms at most`)
    if (middle > 100) throw new Error("reading a long session is slow")
  },
}

/** These change the profile's settings: they come last. They use the sessions of the checks before. */
const SETTINGS = {
  async light({ profile, ids }) {
    const term = terminal(profile, { HEADWAY_TUI_LIGHT: "1" })
    try {
      await term.open(ids.pause)
      await until("the plan", term.side, has(/1\/4$/))
      await term.shot("light")
    } finally {
      await term.close()
    }
  },
  async repeated({ profile, term, ids, config }) {
    await term.open(ids.fail)
    await until("OpenCode's own list is there", term.side, has(/Todo/))
    await config({ cli: { plugins: ["-opencode.sidebar.todo"] } })
    await term.open(ids.fail)
    await until("Headway's is there", term.side, has(/1\/3$/))
    if ((await term.side()).some((line) => /Todo/.test(line))) throw new Error("the list of OpenCode is still there")
    await term.shot("no-repeat")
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
    await desk.shot("missing")
  },
}

// ---- The run.

if (!existsSync(python)) throw new Error(`No Python with pyte and Pillow at ${python}: python3 -m venv /tmp/opencode/headway-tui-venv, then its bin/pip install pyte pillow`)
mkdirSync(shots, { recursive: true })
const results = []

await inProfile(async (profile) => {
  const mock = await startProvider(profile.ports.mock)
  const work = join(profile.root, "work/sandbox")
  const gates = join(profile.root, "gates")
  mkdirSync(gates)
  // `npm test` and `npm run NAME` last until the check opens their gate.
  writeFileSync(join(profile.root, "bin/npm"), `#!/bin/sh\nn=test; [ "$1" = run ] && n=$2\nwhile ! rm "${gates}/$n" 2>/dev/null; do sleep 0.05; done\necho ok\n`)
  chmodSync(join(profile.root, "bin/npm"), 0o755)
  writeFileSync(join(work, "sample.env"), "A=1\n")

  // The built package out of the checkout, without its Desktop part: the app gets that one apart.
  const pkg = join(profile.root, "pkg/opencode-headway")
  const { name, version, exports } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))
  for (const part of ["server", "tui"]) cpSync(join(repo, part), join(pkg, part), { recursive: true })
  writeFileSync(join(pkg, "package.json"), JSON.stringify({ name, version, type: "module", exports: { "./server": exports["./server"], "./tui": exports["./tui"] } }))
  await writeConfig(profile, { plugins: [pkg] })
  await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
  const api = server(profile)
  const config = async ({ plugins = [pkg], cli }) => {
    await writeConfig(profile, { plugins })
    const file = join(profile.env.XDG_CONFIG_HOME, "opencode/cli.json")
    if (cli) writeFileSync(file, JSON.stringify(cli))
    else rmSync(file, { force: true })
    await profile.exec(CLI, ["reload"], { timeout: 60_000 })
    await sleep(2000)
  }

  const create = async (title) => (await api.post("/api/session", { title, location: { directory: work } })).id
  const ids = {}
  for (const id of Object.keys(CHECKS)) ids[id] = await create(id === "plan" ? "Añadir inicio de sesión con Google" : `Prueba ${id}`)

  const guis = join(profile.root, "guis")
  cpSync(join(repo, "gui"), join(guis, "headway"), { recursive: true })
  helper(join(guis, "check"), Object.values(ids))
  const compositor = await startCompositor(profile)
  const socket = join(profile.root, "run/inspect.sock")
  const app = await launchApp(profile, compositor, { pluginDirs: [guis], args: ["--inspect-socket", socket], env: LANG, service: false })
  const ins = await connectInspector(socket)
  const desk = desktop(ins, profile, compositor)
  const term = terminal(profile)
  try {
    await until("the helper's buttons", ins.elements, (all) => all.some((each) => (each.key ?? "").includes("open-")), 60)
    // The first click leaves the desktop's overview and the second one gives the window the focus.
    for (let i = 0; i < 2; i++) await focusWindow(profile, compositor).then(() => sleep(700))
    const context = {
      profile, mock, api, desk, term, ids, pkg, config, create,
      gate: (which) => writeFileSync(join(gates, which), ""),
      say: (id, script) => api.post(`/api/session/${id}/prompt`, { text: script in SCRIPTS ? `Sigue, por favor. HW:${script}` : "Hola" }),
      async open(which) {
        await desk.open(ids[which])
        await term.open(ids[which])
        return ids[which]
      },
      /** Both strips say all this. The terminal's is one line of the conversation's side. */
      async both(...parts) {
        await until(`Desktop's strip has ${parts}`, desk.strip, has(...parts))
        const fits = (line) => parts.every((part) => (part instanceof RegExp ? new RegExp(part.source.replace("^", "")).test(line) : line.includes(part)))
        await until(`the terminal's strip has ${parts}`, term.left, (lines) => lines.some(fits))
      },
      async shot(name) {
        await sleep(400)
        await desk.shot(name)
        await term.shot(name)
      },
      async allow(id) {
        for (const session of [id, ...(await api.get(`/api/session?parentID=${id}`)).map((each) => each.id)])
          for (const request of await api.get(`/api/session/${session}/permission`)) await api.post(`/api/session/${session}/permission/${request.id}/reply`, { decision: "once" })
      },
    }
    for (const [id, check] of Object.entries({ ...CHECKS, ...SETTINGS })) {
      if (only && !only.includes(id)) continue
      try {
        await check(context)
        results.push(true)
        console.log(`PASS ${id}`)
      } catch (error) {
        results.push(false)
        console.log(`FAIL ${id}: ${error.message}`)
        await desk.shot(`FAIL-${id}`).catch(() => {})
        await term.shot(`FAIL-${id}`).catch(() => {})
      }
      // Nothing of this one goes on into the next.
      mock.release()
    }
  } finally {
    cpSync(app.log, join(shots, "desktop.log"))
    await term.close().catch(() => {})
    ins.close()
    await mock.close()
  }
})
console.log(`${results.filter(Boolean).length} of ${results.length} passed`)
if (results.includes(false)) process.exitCode = 1
