# Contributing

Questions belong in [Discussions](https://github.com/itsfinidi/opencode-headway/discussions).
For a reproducible problem or a proposal, [open an issue](https://github.com/itsfinidi/opencode-headway/issues/new/choose).
Report vulnerabilities [privately](SECURITY.md). Follow the [code of conduct](CODE_OF_CONDUCT.md).

## Development

Fork the repository and create a short branch from `main`, such as
`fix/time-after-pause`. Keep changes focused. Agree on changes to what the agent
is told, or to when a task counts as done, in an issue before implementation.

Use Node.js 24 and run `npm ci --ignore-scripts`, then `npm test` and
`npm run typecheck`. Edit `src/`. `npm test` rebuilds `server/index.js`,
`gui/init.js`, `gui/locales/*.json` and `tui/index.tsx` from it first: commit
them alongside the source they were built from, never edit them by hand.
`gui/plugin.toml` is written by hand. The build bundles only local modules. In
`gui/init.js`, `@opencode/plugin` and `@opencode/ui` come from the app; in
`tui/index.tsx`, `@opencode/plugin/tui`, `@opentui/*` and `solid-js` come from
the terminal. Use `npm run build:plugin` to rebuild without tests. A script named
`build` would trigger npm's Git dependency preparation inside OpenCode.

### Where things live

| Folder | What it holds | May depend on |
| --- | --- | --- |
| `src/model` | The plan, its times and its state, worked out from the messages. Pure functions | Nothing: no app, no `@opencode/*`, no clock |
| `src/server` | The part in the server: reads OpenCode, says when something changed, answers the apps and helps the agent keep a plan | `model`, `src/rpc.ts`, `src/guard.ts` |
| `src/client` | The progress of the open session, kept current, with retries, and what the strip does for a moment when a task or the plan is finished | `model`'s types; never an app |
| `src/app` | Everything that uses OpenCode Desktop's plugin API | `client`, `model`, the shared files below; never `src/tui` |
| `src/tui` | Everything that uses the terminal's plugin API and OpenTUI | `client`, `model`, the shared files below; never `src/app` |
| `src/phrases.ts`, `src/locale.ts`, `src/i18n.ts` | What both apps write, the terminal's language and every text, in nine languages | `model`'s types |
| `src/guard.ts` | `guard` and `guardAsync`, which keep a failure from reaching OpenCode | Nothing |

Rules the code must keep:

- Headway never says a task is done when the agent hasn't, and never makes up a
  time: when it isn't known, it is left out.
- It sends no messages, answers no permissions and edits no session. It stores
  nothing and never logs the text of a task or a message.
- Nothing may throw or reject into OpenCode. Every callback it calls goes
  through `guard` or `guardAsync`: a part that fails hides, and OpenCode goes on.
- OpenCode Desktop is asked for `server-rpc` only.
- The list Headway adds keeps its tasks under `tasks`, not `todos` as OpenCode's
  own does: from `todos` OpenCode draws a second bar. Both are read.
- Of a command only its name is shown (`npm test`), and of an address only the
  site: the rest may carry a key. `src/model/command.ts` takes only words known to
  be harmless, and says nothing when in doubt.
- When OpenCode's own `todowrite` is on, it is used. `guide: false` turns off
  everything Headway adds to the agent.

### Translations

The interface has nine dictionaries in `src/i18n.ts`, keyed by OpenCode's own
language codes (`br` is Brazilian Portuguese, `zh` is Simplified Chinese). The
ten guides (`README.md` and `README.<code>.md`) must stay aligned: same
structure, same commands, same links, and the interface labels they quote must
match the dictionary. OpenCode has no European Portuguese interface, so
`README.pt.md` quotes the Brazilian labels and shows its pictures. `npm test`
checks all of this.

## Checks in the real apps

`node dev/check.mjs` runs OpenCode Desktop and OpenCode's terminal headless, in a
disposable profile with a made-up model, and checks Headway in both. Nothing
touches your own profile: the profile has its own home, configuration, database
and server on a free port, and your own OpenCode folders are compared before and
after. It prints `PASS` or `FAIL` per check, then the totals; `--only plan,crash`
runs some of them.

- `dev/apps.mjs` starts both apps and drives them; what it needs is at its top.
- `dev/provider.mjs` is the made-up model, on loopback, and its scripts.
- `dev/real/` and `dev/tui/` start Desktop on a private gnome-shell that never
  shows on your screen, and the terminal in a pseudo-terminal.
- `dev/pictures.mjs` takes the pictures of the guides with the conversation of
  `dev/demo.mjs`, in each language (`--only en,es` for some), into
  `docs/screenshots/<language>/`.

Run `node dev/check.mjs` for any change to what is read or drawn, and again after
upgrading OpenCode. Report its result separately from the simulated tests, and
say what was not checked.

## Native packages

`npm run pack:plugin` builds Headway and packs a temporary folder, leaving the
checkout private. Inspect `opencode-headway-<version>.tgz`: only `package.json`,
`README.md`, `LICENSE` and the files of `server/`, `gui/` and `tui/` belong there.
Creating the archive does not publish it. Never publish the checkout. A GitHub
release starts `.github/workflows/publish.yml`, which packs its tag and waits for
the maintainer's approval. Actions are pinned to a commit; Dependabot updates them.

`node dev/check-install.mjs` installs that archive with `opencode plugin add` from
a throwaway registry, in a disposable profile: it checks the single entry, the
installed files, what OpenCode Desktop asks, the strip in both apps and the
removal. Give it a specifier to try what is published:
`node dev/check-install.mjs github:itsfinidi/opencode-headway#v0.2.0`.

Test the local installer in a fresh profile too: run `node scripts/install.mjs` with comments and another plugin in the
config: check the preview, cancel and verify that nothing changed; confirm and
verify the backup and the preserved entries; run it again and check that no file
changes. Use a free service port, never the default one, and stop the service
afterwards.
