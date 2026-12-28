// Stage only the distribution files. The checkout itself stays private.
import { execFileSync } from "node:child_process"
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import pkg from "../package.json" with { type: "json" }

const { name, version, description, keywords, license, repository, type, exports } = pkg
// npm has no copy of the pictures: they come from this version's tag, which is pushed before publishing.
const pictures = `https://raw.githubusercontent.com/itsfinidi/opencode-headway/v${version}/docs/screenshots/en`
const stage = mkdtempSync(join(tmpdir(), "headway-pack-"))
try {
  for (const file of ["server", "gui", "tui", "LICENSE"]) cpSync(new URL(`../${file}`, import.meta.url), join(stage, file), { recursive: true })
  writeFileSync(join(stage, "package.json"), JSON.stringify({ name, version, description, keywords, license, repository, type, exports }, null, 2) + "\n")
  writeFileSync(join(stage, "README.md"), `# OpenCode Headway

**Watch your agent's plan move forward, step by step.**

![A sample session in OpenCode Desktop with the strip over the box where you type and the whole plan in the side panel](${pictures}/hero-dark.png)

An unofficial plugin for OpenCode Desktop 2.6.6 or later, and for OpenCode 2.6.6 or later in the terminal.

\`\`\`sh
opencode plugin add ${name}
\`\`\`

- **The strip.** The task in hand, what the agent is doing, what waits for you and one segment per task.
- **The whole plan.** Press the strip or type \`/headway\`: the task in hand with its subagents, what comes next and what is done, with times.
- **How it ended.** Finished and in how long, paused, or stopped by an error.

![The same sample session in OpenCode's terminal, with the plan in the sidebar](${pictures}/terminal.png)

It never sends a message or answers a permission. It asks the agent to keep a plan; the option \`guide: false\` turns that off.

[Full guide in ten languages, limits and what was checked](https://github.com/itsfinidi/opencode-headway#readme) · [Changelog](https://github.com/itsfinidi/opencode-headway/blob/main/CHANGELOG.md) · [Issues](https://github.com/itsfinidi/opencode-headway/issues)
`)
  const args = ["pack", "--ignore-scripts", "--pack-destination", process.cwd()]
  if (process.env.npm_execpath) execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: stage, stdio: "inherit" })
  else execFileSync("npm", args, { cwd: stage, stdio: "inherit" })
} finally {
  rmSync(stage, { recursive: true, force: true })
}
