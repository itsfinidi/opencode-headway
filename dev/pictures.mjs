// Takes the pictures of the guides in the real apps, with a made-up conversation (dev/demo.mjs), in
// each of the interface's languages: docs/screenshots/<language>/, the window in the light and the
// dark theme (hero-*), four details of it and the terminal.
//
// Usage: node dev/pictures.mjs [--only en,es]. What it needs is at the top of dev/apps.mjs.
import { execFileSync } from "node:child_process"
import { mkdirSync, rmSync } from "node:fs"
import { join } from "node:path"
import { has, python, repo, sleep, texts, until, withApps } from "./apps.mjs"
import { demo } from "./demo.mjs"

const LANGUAGES = { en: "en_US.UTF-8", es: "es_ES.UTF-8", fr: "fr_FR.UTF-8", de: "de_DE.UTF-8", it: "it_IT.UTF-8", br: "pt_BR.UTF-8", zh: "zh_CN.UTF-8", ja: "ja_JP.UTF-8", ko: "ko_KR.UTF-8" }
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : Object.keys(LANGUAGES)
const SCALE = 2
const monitor = { size: "2560x1640", scale: SCALE }

for (const language of only) {
  const { title, prompt, tasks } = demo[language]
  const ui = texts(language)
  const fill = (key, values) => ui[key].replace(/\{\{(\w+)\}\}/g, (_, name) => values[name])
  const out = join(repo, "docs/screenshots", language)
  const raw = join("/tmp/opencode/headway-pictures", language)
  mkdirSync(out, { recursive: true })
  const save = (from, to, box = []) => console.log(execFileSync(python, ["-I", join(repo, "dev/crop.py"), join(raw, from), join(out, `${to}.png`), ...box.map((value) => String(value * SCALE))], { encoding: "utf8" }).trim())
  await withApps({ lang: LANGUAGES[language], shots: raw, titles: { demo: title }, monitor }, async ({ desk, term, open, say, gate, allow }) => {
    /** The rectangle, twice as wide as high, of the side panel's top or of the strip and what is under it. */
    const box = async (part) => {
      const all = await desk.ins.elements()
      const own = all.filter((each) => each.path.includes("opencode-headway") && each.rect[2] > 0 && each.path.includes("composer.before") === (part === "strip")).map((each) => each.rect)
      const x = Math.min(...own.map((rect) => rect[0])) - (part === "strip" ? 12 : 0)
      const w = Math.max(...own.map((rect) => rect[0] + rect[2])) + (part === "strip" ? 12 : 0) - x
      const y = part === "strip" ? all.find((each) => each.key === "zoom").rect[3] - 8 - w / 2 : Math.min(...own.map((rect) => rect[1]))
      return [x, y, w, w / 2]
    }
    const detail = async (name, part) => {
      await sleep(600)
      await desk.shot(`-${name}`)
      save(`desktop-${name}.png`, name, await box(part))
    }

    const id = await open("demo")
    await say(id, prompt)
    // Times a real task could have.
    for (const [at, seconds] of [11, 24, 17, 9].entries()) {
      await until(`task ${at + 1}`, desk.strip, has(tasks[at]))
      await sleep(seconds * 1000)
      gate("test")
    }
    const running = fill("action.run", { detail: "npm test" })
    await until("the tests, with a subagent", desk.strip, has(tasks[4], fill("agents.one", { count: 1 }), running))
    await desk.pressStrip()
    await until("the panel", desk.panel, has(tasks[5]))
    await sleep(14_000)
    await desk.shot("-light")
    save("desktop-light.png", "hero-light")
    await detail("strip", "strip")
    await detail("plan", "panel")
    await desk.open("dark")
    await sleep(1000)
    await desk.shot("-dark")
    save("desktop-dark.png", "hero-dark")
    await desk.open("light")
    await term.shot("")
    save("terminal.png", "terminal")

    gate("child")
    await until("the subagent waits", desk.strip, has(fill("waits.one", { count: 1 })))
    await detail("waiting", "panel")
    await allow(id)
    await sleep(500)
    gate("child")
    await until("the subagent ends", desk.strip, (shown) => !shown.includes(fill("agents.one", { count: 1 })))
    gate("test")
    await until("the last task", desk.strip, has(tasks[5]))
    await sleep(6000)
    gate("test")
    await until("the end", desk.strip, has(ui["state.done"]))
    await sleep(1500)
    await detail("done", "strip")
  })
  rmSync(raw, { recursive: true, force: true })
}
