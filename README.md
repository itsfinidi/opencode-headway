<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Watch your agent's plan move forward, step by step.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-headway/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-headway?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-headway/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-headway/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode ≥ 2.6.6" src="https://img.shields.io/badge/OpenCode-%E2%89%A5_2.6.6-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-headway/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-headway?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Headway needs OpenCode Desktop 2.6.6 or later, and OpenCode 2.6.6 or later in the terminal.**

An unofficial plugin for OpenCode Desktop, and for OpenCode in the terminal too: a strip over the box where you type says which task the agent is on, what it is doing right now, whether something waits for you and how much is left. It never sends a message or answers a permission.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/hero-dark.png">
  <img width="100%" alt="A sample session in OpenCode Desktop. Over the box where you type, the strip shows the task in hand, the command that is running, one subagent and 4 of 6, over six segments: four green, one blue and one grey. The panel on the right shows the same task large, with its subagent under it, then what comes next and what is done, with times" src="docs/screenshots/en/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="The strip over the box where you type: the task in hand, the command that is running, one subagent, 4 of 6 and six segments" src="docs/screenshots/en/strip.png">

**The strip**<br>
The task in hand, what the agent is doing and one segment per task.

</td>
<td width="50%">

<img width="400" alt="The side panel: the task in hand with its subagent, then what comes next and what is done, with times" src="docs/screenshots/en/plan.png">

**The whole plan**<br>
Press the strip to see what comes next, what is done and how long it took.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="The side panel with the subagent marked in amber: it waits for permission to read a file" src="docs/screenshots/en/waiting.png">

**Waiting for you**<br>
A permission or a question stays marked until you answer, a subagent's too.

</td>
<td width="50%">

<img width="400" alt="The strip with the plan finished: how long it took, 6 of 6 and six green segments" src="docs/screenshots/en/done.png">

**How it ended**<br>
Finished and in how long, before the strip leaves; paused, or stopped by an error.

</td>
</tr>
</table>

## Install · v0.2.0

**Already have Headway?** For npm, run `opencode plugin update opencode-headway` instead. For a GitHub entry or a local copy, first remove it: your command with `remove` instead of `add`, or its path in `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Enable it when OpenCode Desktop asks: Headway needs to call its own part in the server, and nothing else. If you work with a server on another computer, install it there too.

To pin this release instead:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.2.0
```

<details>
<summary><strong>Local folder, ZIP or by hand</strong></summary>

1. Extract the [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.2.0.zip) to a permanent folder or clone the repository. The built plugin is included; no npm install is needed.

   ```sh
   git clone --branch v0.2.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. In that folder, run the installer (Node.js 24 or newer). Review the preview and confirm.

   ```sh
   node scripts/install.mjs
   ```

   It keeps your other plugins and comments, never adds a second copy, replaces another Headway entry and saves a `.headway-backup-<date>` copy next to the file it changes.

   **By hand, or without Node.js:** Add the absolute path of the folder containing `package.json` to `plugins` in `~/.config/opencode/opencode.json` or `~/.config/opencode/opencode.jsonc` (`~` denotes your home directory). Keep existing entries. Replace the sample path with yours.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Run `opencode reload`, or restart OpenCode, and enable the plugin when OpenCode Desktop asks. To upgrade, replace the old path instead of loading two copies.

</details>

<details>
<summary><strong>Update or uninstall</strong></summary>

One global entry adds Headway to every window and every terminal. To move it to the latest version:

```sh
opencode plugin update opencode-headway
```

To uninstall, write `remove` instead of `update`; for a local copy, remove its path from `opencode.json(c)`. After an update, OpenCode Desktop may ask again whether to enable the plugin.

</details>

## Use

- **Ask for something with several steps.** The agent writes its plan and the strip appears.
- **Press the strip**, or type `/headway`, to open or close the whole plan.
- **The command palette** has **Headway: open or close the plan**, which does the same.

<details>
<summary><strong>Full guide: strip, plan and times</strong></summary>

#### The strip

It appears when the session has a plan. It shows the task in hand and, beside it, what the agent is doing: the command it runs, the file it reads or edits, what it searches for. When something waits for you it says so in amber, and it counts the subagents at work. There is one segment per task: green when it is done, blue for the one in hand and grey for the rest; a plan with too many tasks to tell apart shows only the count. If the agent stops halfway you read **Paused**, or **Stopped by an error** when that was the reason. When a task is finished, its segment fills and shines while the strip names it for a moment; with reduced motion in OpenCode Desktop, nothing moves. A few seconds after the last one the strip leaves, and the finished plan is still in the side panel. When you ask for something else, an unfinished plan stays as **Previous plan** while the agent works, until it goes back to it or writes another.

#### The whole plan

In OpenCode Desktop it opens in the side panel. The task in hand comes first, with the subagents at work under it, each with what it is doing or what it waits for. Then comes **Next**, with what is left, and **Done**, with how long each task took. A plan of more than 200 tasks shows the first 200 and counts the rest. If a part of Headway doesn't work, the last lines say which one, so that you can report it.

#### What happened during each task

Under each finished task, one line says what Headway saw in the meantime: how many files changed, which checks ran (`npm test`, a build, a linter) and how they went. A failed check is in amber. If nothing was run after the last change, it says so. These are facts, not a verdict: whether the task is well done is for you to say. When the exit code is lost, as in `npm test | tail`, Headway reads the total the tool prints; in doubt, it only says that it ran. What a subagent did goes to the task of that moment, and the line says so. What you or another program change meanwhile counts too. There is no line when two tasks were in progress at once or Headway did not see the task start.

#### Times

A task's time is the time that went by, with your answers to permissions included. It is left out when Headway did not see the task start or when the work stopped halfway: Headway never makes up a time.

</details>

<details>
<summary><strong>What it adds to the agent</strong></summary>

OpenCode has a task list, `todowrite`, but it comes turned off, and models seldom use it unless asked. Headway does two things so that there is a plan to show:

- It adds `todowrite` when OpenCode has it turned off. When it is on, OpenCode's own is used.
- It adds a short instruction to the main conversation: with three steps or more, start with a plan and update it after each task; for simple questions, don't. Subagents don't get it.

The agent decides, so now and then it may skip the plan or finish two tasks at once. To turn both things off and only see the plans that are already there, set `guide` to `false`:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Two lists at once</strong></summary>

Headway keeps OpenCode from repeating the plan, so you see one bar. If you have turned on OpenCode's own `todowrite`, OpenCode shows that list too. In the terminal you can hide it from the sidebar, in `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

In OpenCode Desktop, its small label with the task in hand goes away when you turn that list off: Headway then adds its own. In the terminal, a step where Headway's list is updated says "Cleared todos" when you open it: the plan is still there.

</details>

<details>
<summary><strong>What Headway does not do</strong></summary>

- It never sends messages, answers permissions or changes the plan. What it adds to the agent is above, and you can turn it off.
- It never says a task is done when the agent hasn't.
- It connects only to the session's own server, and writes no task or message anywhere.
- Of a command it shows only the name, such as `npm test`, and of an address only the site: the rest may carry a key.

</details>

<details>
<summary><strong>Compatibility, limits and what was checked</strong></summary>

Checked on Linux with OpenCode Desktop 2.7.0 and OpenCode 2.7.0 in the terminal, run headless in a disposable profile with a made-up model: the strip and the plan while the agent works, a subagent's permission, pauses, errors, compaction, a plan of 60 tasks, a conversation of 2,000 messages, switching sessions quickly, a server that stops and comes back, and the light and dark themes. The gestures were simulated.

Not checked: long everyday use, paid models, Windows, macOS, a server on another computer and a screen reader. On Windows and macOS only the automated tests run.

OpenCode doesn't say which task a subagent works for: Headway shows them under the task in hand. After OpenCode compacts a conversation and is then restarted, the plan is hidden until the agent updates it.

OpenCode's plugin interface is still experimental. After an OpenCode update a part of Headway may stop working: that part hides and OpenCode goes on. The interface is in English, Spanish, French, German, Italian, Portuguese (Brazil), Simplified Chinese, Japanese and Korean. The guides and texts in other languages were translated without a native speaker's review; corrections are welcome.

</details>

## In the terminal

OpenCode's terminal shows the same: the strip over the box where you type and the whole plan in the sidebar. The install above covers it.

<img width="100%" alt="The same sample session in OpenCode's terminal: the strip over the box where you type, and the plan in the sidebar on the right" src="docs/screenshots/en/terminal.png">

- **Click** the strip, or type `/headway`, to open the plan in a panel of its own; do it again to close it.
- **Ctrl+P** lists **Headway: open or close the plan**.
- At 120 columns or less the terminal hides its sidebar, and the plan with it. The strip and `/headway` still work.
- The texts follow the language your system sets (`LC_ALL`, `LC_MESSAGES` or `LANG`).

## Project

[Changelog](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-headway/releases) · [Issues](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-headway/discussions) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Activity</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
