// Installs Headway as a user does, `opencode plugin add`, in a disposable profile, accepts it in
// OpenCode Desktop, checks the strip in both apps and removes it.
//
// Usage: node dev/check-install.mjs [SPECIFIER] [--shots DIR]
//   without SPECIFIER    this checkout packed as for npm, from a throwaway registry on loopback
//   opencode-headway     the one published on npm
//   github:itsfinidi/opencode-headway#v0.2.0
//
// The installed files must be this checkout's build. What it needs is at the top of dev/apps.mjs.
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { desktop, has, helper, repo, server, sleep, terminal, until } from "./apps.mjs"
import { serve } from "./local-registry.mjs"
import { startProvider, TASKS } from "./provider.mjs"
import { focusWindow, inProfile, launchApp } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { connectInspector } from "./real/inspect.mjs"
import { CLI } from "./real/profile.mjs"

const args = process.argv.slice(2)
const at = args.indexOf("--shots")
const shots = resolve(at < 0 ? "/tmp/opencode/headway-install" : args.splice(at, 2)[1])
const [specifier] = args
const { name, version } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))
const lang = "es_ES.UTF-8"
const FILES = ["server/index.js", "gui/init.js", "gui/plugin.toml", "tui/index.tsx"]
mkdirSync(shots, { recursive: true })

await inProfile(async (profile) => {
  const mock = await startProvider(profile.ports.mock)
  const settings = join(profile.env.XDG_CONFIG_HOME, "opencode/opencode.json")
  const plugins = () => JSON.parse(readFileSync(settings, "utf8")).plugins ?? []
  const env = {}
  let registry
  let term
  let ins
  try {
    for (const tool of ["node", "npm"]) if (!existsSync(join(profile.root, "bin", tool))) symlinkSync(join(dirname(process.execPath), tool), join(profile.root, "bin", tool))
    if (!specifier) {
      // Packed with a cache of its own: the install must download the archive.
      await profile.exec(process.execPath, [join(repo, "scripts/pack.mjs")], { cwd: profile.root, env: { npm_execpath: "", npm_config_cache: join(profile.root, "pack-cache") } })
      registry = await serve(join(profile.root, `${name}-${version}.tgz`))
      env.NPM_CONFIG_REGISTRY = registry.url
      writeFileSync(join(profile.root, ".npmrc"), `registry=${registry.url}\n`)
    }
    await profile.exec(CLI, ["service", "start"], { env, timeout: 60_000 })
    const wanted = specifier ?? name
    const added = await profile.exec(CLI, ["plugin", "add", wanted], { env, timeout: 300_000 })
    console.log(`     opencode plugin add ${wanted}: ${(added.stdout + added.stderr).trim().split("\n").at(-1)}`)
    if (plugins().length !== 1) throw new Error(`plugins: ${JSON.stringify(plugins())}`)
    if (registry && !registry.requests.some((each) => each.endsWith(".tgz"))) throw new Error("the archive was not downloaded")
    const cache = join(profile.env.XDG_CACHE_HOME, "opencode")
    const found = readdirSync(cache, { recursive: true }).map(String).filter((path) => path.endsWith("opencode-headway/server/index.js") || (path.endsWith("server/index.js") && readFileSync(join(cache, path), "utf8").includes("headway")))
    if (found.length !== 1) throw new Error(`installed copies: ${JSON.stringify(found)}`)
    const home = join(cache, dirname(dirname(found[0])))
    for (const file of FILES) if (!readFileSync(join(home, file)).equals(readFileSync(join(repo, file)))) throw new Error(`${file} is not this checkout's`)
    console.log(`PASS add: one entry, ${JSON.stringify(plugins()[0])}, with this checkout's build`)

    await profile.exec(CLI, ["reload"], { env, timeout: 60_000 })
    const api = server(profile)
    const { id } = await api.post("/api/session", { title: "Instalación", location: { directory: join(profile.root, "work/sandbox") } })
    helper(join(profile.root, "guis/check"), [id])
    const compositor = await startCompositor(profile)
    const socket = join(profile.root, "run/inspect.sock")
    await launchApp(profile, compositor, { pluginDirs: [join(profile.root, "guis")], args: ["--inspect-socket", socket], env: { ...env, LANG: lang }, service: false })
    ins = await connectInspector(socket)
    const desk = desktop(ins, profile, compositor, shots)
    term = terminal(profile, { lang, shots, env })
    const accept = (all) => all.find((each) => each.role === "button" && /^(Enable|Activar|Habilitar)$/.test(each.label ?? each.text ?? ""))
    const asked = await until("Desktop asks whether to enable it", ins.elements, accept, 60)
    await desk.shot("-consent")
    const said = asked.map((each) => each.text).filter((text) => /headway|capabil|server|servidor/i.test(text ?? ""))
    await ins.action(accept(asked).key, "click")
    console.log(`PASS consent: ${said.join(" ¦ ").replaceAll(profile.root, "<profile>")}`)

    await until("the helper's button", ins.elements, (all) => all.some((each) => (each.key ?? "").includes("open-")), 60)
    for (let i = 0; i < 2; i++) await focusWindow(profile, compositor).then(() => sleep(700))
    await desk.open(id)
    await term.open(id)
    await api.post(`/api/session/${id}/prompt`, { text: "Sigue, por favor. HW:pause" })
    await until("Desktop's strip", desk.strip, has(TASKS[1], "En pausa", "1 de 4"), 30)
    await until("the terminal's strip", term.left, (lines) => lines.some((line) => line.includes(TASKS[1]) && line.includes("1 de 4")), 30)
    await desk.shot("-installed")
    await term.shot("-installed")
    console.log("PASS strip: in both apps")

    await profile.exec(CLI, ["plugin", "remove", wanted], { env, timeout: 60_000 })
    if (plugins().length !== 0) throw new Error(`after removing it: ${JSON.stringify(plugins())}`)
    console.log("PASS remove: no entry left")
  } catch (error) {
    if (ins) await desktop(ins, profile, null, shots).shot("-FAIL").catch(() => {})
    throw error
  } finally {
    await term?.close().catch(() => {})
    ins?.close()
    await registry?.close()
    await mock.close()
  }
})
