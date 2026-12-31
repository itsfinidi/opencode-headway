// OpenCode Desktop and the terminal, both headless, in a disposable profile with a made-up model
// and this checkout's built Headway. dev/check.mjs and dev/pictures.mjs run on it.
//
// Needs Linux with gnome-shell, OpenCode Desktop 2.6.6 or later and Python with pyte and Pillow
// (HEADWAY_PYTHON names it). Your own OpenCode is compared before and after: it must not change.
import { spawn } from "node:child_process"
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"
import { startProvider } from "./provider.mjs"
import { focusWindow, inProfile, launchApp, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { connectInspector } from "./real/inspect.mjs"
import { CLI, writeConfig } from "./real/profile.mjs"

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
export const python = process.env.HEADWAY_PYTHON ?? "/tmp/opencode/headway-tui-venv/bin/python"
/** Headway's texts in one of its languages. */
export const texts = (language) => JSON.parse(readFileSync(join(repo, `gui/locales/${language}.json`), "utf8"))
/** The strip's accessible name, in any language. */
const names = readdirSync(join(repo, "gui/locales")).map((file) => texts(file.replace(".json", ""))["strip.label"])
export const STRIP = { test: (name) => names.includes(name) }
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/** Waits until `read` gives something `test` accepts; the last value goes in the error. */
export async function until(what, read, test, seconds = 15) {
  let value
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(100)) {
    value = await read()
    if (test(value)) return value
  }
  throw new Error(`${what}; there was: ${JSON.stringify(value)?.slice(0, 700)}`)
}
export const has = (...parts) => (texts) => parts.every((part) => (part instanceof RegExp ? texts.some((text) => part.test(text)) : texts.includes(part)))

/** A plugin of Desktop that gives the check a button to open each session and to change the colours. */
export function helper(dir, ids) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, "plugin.toml"), 'id = "headway-check"\nname = "Check"\nversion = "0.0.1"\ncontract = "1.22"\ndescription = "Opens sessions"\ncapabilities = []\n')
  writeFileSync(join(dir, "init.js"), `const plugin = require("@opencode/plugin"), ui = require("@opencode/ui")
module.exports = plugin.defineWindow((ctx) => {
  const Tabs = ctx.GetService("Tabs"), Theme = ctx.GetService("Theme")
  ctx.AddSlot({ id: "open", at: "titlebar.end", render: () => ui.row({ gap: 1 }, ${JSON.stringify(ids)}.map((id) => ui.box({ key: "open-" + id, w: 2, h: 2, role: "button", label: id, onPress: () => Tabs.Open({ sessionId: id }) })).concat(["dark", "light"].map((name) => ui.box({ key: "open-" + name, w: 2, h: 2, role: "button", label: name, onPress: () => Theme.SetScheme(name) })))) })
})
`)
}

export function desktop(ins, profile, compositor, shots) {
  const texts = async (inside) => (await ins.elements()).filter((each) => each.path.includes("opencode-headway") && each.path.includes("composer.before") === inside && typeof each.text === "string").map((each) => each.text)
  /** The mouse and keyboard of the compositor. The window starts 32 points down. */
  const input = (...args) => tool(profile, compositor, "input.py", ...args)
  return {
    ins,
    strip: () => texts(true),
    /** The app keeps what a closed panel last had: only what is on screen counts. */
    panel: () => texts(false),
    /** What OpenCode itself says with these words, out of Headway: its label over the composer. */
    outside: async (words) => (await ins.elements()).filter((each) => !each.path.includes("opencode-headway") && [each.text, each.label].some((said) => said?.includes(words))).map((each) => each.path),
    panelOpen: async () => (await texts(false)).some((text) => /^(Después|Hecho|Aún no hay plan|Headway no está.*|Leyendo el plan…)$/.test(text)),
    async open(id) {
      const button = (await ins.elements()).find((each) => (each.key ?? "").endsWith(`open-${id}`))
      await ins.action(button.key, "click")
    },
    async pressStrip() {
      const place = async () => (await ins.elements()).find((each) => each.path.includes("opencode-headway") && STRIP.test(each.label ?? "")).rect
      // OpenCode slides it into place when a conversation starts and when the panel opens: a click meanwhile falls where it was.
      let rect = await place()
      for (let still = 0; still < 5; ) {
        await sleep(50)
        const now = await place()
        still = now.every((each, i) => Math.abs(each - rect[i]) < 0.5) ? still + 1 : 0
        rect = now
      }
      const [x, y, w, h] = rect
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
      const file = join(profile.root, `picture.png`)
      await ins.snap(file)
      cpSync(file, join(shots, `desktop${name}.png`))
      rmSync(file)
    },
  }
}

export function terminal(profile, { lang, shots, env = {} }) {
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
      await call("start", { argv: [CLI, "-s", sessionID], cwd: join(profile.root, "work/sandbox"), env: { ...profile.env, LANG: lang }, cols, rows: 45 })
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
    shot: (name) => call("shot", { path: join(shots, `terminal${name}.png`) }),
    async close() {
      await stop()
      child.kill()
    },
  }
}

export function server(profile) {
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

/**
 * Runs `body` with both apps open. `titles` names the sessions to create: `ids` has the id of each.
 * `lang` is a locale, `shots` the folder of the pictures and `monitor` what startCompositor takes.
 */
export async function withApps({ lang, shots, titles, monitor }, body) {
  if (!existsSync(python)) throw new Error(`No Python with pyte and Pillow at ${python}: python3 -m venv /tmp/opencode/headway-tui-venv, then its bin/pip install pyte pillow`)
  mkdirSync(shots, { recursive: true })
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
    const config = async ({ plugins = [pkg], cli, experimental }) => {
      await writeConfig(profile, { plugins, ...(experimental ? { experimental } : {}) })
      const file = join(profile.env.XDG_CONFIG_HOME, "opencode/cli.json")
      if (cli) writeFileSync(file, JSON.stringify(cli))
      else rmSync(file, { force: true })
      await profile.exec(CLI, ["reload"], { timeout: 60_000 })
      await sleep(2000)
    }

    const create = async (title) => (await api.post("/api/session", { title, location: { directory: work } })).id
    const ids = {}
    for (const [id, title] of Object.entries(titles)) ids[id] = await create(title)

    const guis = join(profile.root, "guis")
    cpSync(join(repo, "gui"), join(guis, "headway"), { recursive: true })
    helper(join(guis, "check"), Object.values(ids))
    const compositor = await startCompositor(profile, monitor)
    const socket = join(profile.root, "run/inspect.sock")
    const app = await launchApp(profile, compositor, { pluginDirs: [guis], args: ["--inspect-socket", socket], env: { LANG: lang }, service: false })
    const ins = await connectInspector(socket)
    const desk = desktop(ins, profile, compositor, shots)
    const term = terminal(profile, { lang, shots, env: { HEADWAY_SHOT_CJK: { ja: "JP", ko: "KR" }[lang.slice(0, 2)] ?? "SC" } })
    try {
      await until("the helper's buttons", ins.elements, (all) => all.some((each) => (each.key ?? "").includes("open-")), 60)
      // The first click leaves the desktop's overview and the second one gives the window the focus.
      for (let i = 0; i < 2; i++) await focusWindow(profile, compositor).then(() => sleep(700))
      const context = {
        profile, mock, api, desk, term, ids, pkg, config, create, log: app.log,
        gate: (which) => writeFileSync(join(gates, which), ""),
        say: (id, text) => api.post(`/api/session/${id}/prompt`, { text }),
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
          await desk.shot(`-${name}`)
          await term.shot(`-${name}`)
        },
        async allow(id) {
          const below = async (parent) => (await Promise.all((await api.get(`/api/session?parentID=${parent}`)).map(async (each) => [each.id, ...(await below(each.id))]))).flat()
          for (const session of [id, ...(await below(id))])
            for (const request of await api.get(`/api/session/${session}/permission`)) await api.post(`/api/session/${session}/permission/${request.id}/reply`, { decision: "once" })
        },
      }
      await body(context)
    } finally {
      await term.close().catch(() => {})
      ins.close()
      await mock.close()
    }
  })
}
