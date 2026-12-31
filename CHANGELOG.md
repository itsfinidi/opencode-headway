# Changelog

## [0.2.0](https://github.com/itsfinidi/opencode-headway/releases/tag/v0.2.0) — What happened during each task

- Under each finished task, one line says what Headway saw in the meantime: how
  many files changed, which checks ran and how they went, or that nothing was run
  after the last change. They are facts, not a verdict.
- How a check went is said only when it is certain. When its exit code is lost,
  as in `npx vitest | tail`, Headway reads the total the tool prints; in doubt it
  only says that it ran.
- Security: of a command only its name is shown, such as `npm test`, and of an
  address only the site, because the rest may carry a key. Characters that can't
  be seen are left out.
- A plan of more than 200 tasks shows the first 200 and counts the rest, so that
  it no longer slows the apps down.
- A session is read again only when something happens in it.
- When a part of Headway doesn't work, the end of the plan says which one.
- Asking for sessions that don't exist no longer makes Headway forget the plans
  of the ones that do.
- Releases are published to npm from GitHub, with the maintainer's approval and a
  record of the commit they come from.

## [0.1.0](https://github.com/itsfinidi/opencode-headway/releases/tag/v0.1.0) — Your agent's plan, live

- A strip over the box where you type, in OpenCode Desktop and in the terminal:
  the task in hand, what the agent is doing, what waits for you and one segment
  per task.
- Each task that finishes fills its segment, shines and is named for a moment. A
  few seconds after the last one the strip leaves; the plan stays in the panel.
- One bar: OpenCode no longer draws a second one from the same plan, unless its
  own task list is on.
- The whole plan in OpenCode Desktop's side panel, in the terminal's sidebar and
  with `/headway`: the task in hand with its subagents, what comes next and what
  is done, with times.
- The agent is asked to keep a plan when the work has three steps or more, and
  gets the tool for it when OpenCode has it turned off. `guide: false` turns
  both off.
- In English, Spanish, French, German, Italian, Portuguese (Brazil), Simplified
  Chinese, Japanese and Korean, translated without a native speaker's review.
