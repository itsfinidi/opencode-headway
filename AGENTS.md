# OpenCode Headway

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing behavior. For Git or GitHub work use the project [git-github skill](.opencode/skills/git-github/SKILL.md).
- When resuming work in the maintainer's checkout, read `notas.local/` if present: the design, what was verified in the real apps and the known limits. Treat it as private context, not authorization to publish or contact anyone.
- Design notes, plans and handoff notes are private: keep them under `notas.local/`, never in `docs/`.
- `src/model` works out the progress with pure functions: it imports nothing from outside and never reads the clock. `src/server` is the only part that reads OpenCode; `src/app` and `src/tui` only draw what `src/client/feed.ts` gives them. Each touches only its own app's API.
- Nothing may throw or reject into OpenCode. Everything it calls goes through `guard` or `guardAsync`: a part that fails hides, and OpenCode goes on.
- Never say a task is done when the agent hasn't, and never make up a time.
- Never store or log the text of a task or a message. Headway sends no messages and answers no permissions. It asks OpenCode Desktop for `server-rpc` only.
- Edit translations in `src/i18n.ts`. Keep the nine dictionaries and the ten README guides aligned. Use sample sessions only in screenshots and examples.
- Node 24: `npm ci --ignore-scripts`, then `npm test` and `npm run typecheck`. Commit the rebuilt `server/index.js`, `gui/init.js`, `gui/locales/*.json` and `tui/index.tsx` together with their source. Never hand-edit them; `gui/plugin.toml` is hand-written.
- `node dev/check.mjs` checks Headway inside the real OpenCode Desktop and terminal, headless, with a disposable profile (Linux with gnome-shell). Never run the checks against a real profile, and never touch a running OpenCode you did not start.
- Report simulated tests separately from checks in the real apps. Do not publish, tag or release without maintainer approval.
