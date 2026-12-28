---
name: git-github
description: Use when working on OpenCode Headway branches, commits, GitHub issues, pull requests, CI failures, tags, changelog updates or releases, including requests to subir cambios or publicar una versión.
---

# Git and GitHub · OpenCode Headway

Users install from this repository (`opencode plugin add github:itsfinidi/opencode-headway`) or with the local installer (`node scripts/install.mjs` from the source ZIP or a clone). There is no tag and nothing on npm yet. The checkout stays private (`private: true`). **What is on `main` is what users get**: the source, the generated `server/index.js`, `gui/init.js`, `gui/locales/*.json` and `tui/index.tsx`, and the ten guides must always describe the same build.

| Work | Branch from `main` | Example commit |
| --- | --- | --- |
| Bug | `fix/time-after-pause` | `fix(model): leave out the time of a task that was paused` |
| Feature | `feat/comment-plan` | `feat(app): comment on a task` |
| Documentation | `docs/install` | `docs(readme): clarify Windows paths` |
| Automation | `ci/test-matrix` | `ci: check the generated bundles` |
| Release | `release/0.1.1` | `chore(release): prepare 0.1.1` |

## From change to pull request

1. Check `git status -sb`, `git remote -v`, `git diff` and `git diff --cached`. Confirm the intended remote (a fork may differ from `itsfinidi/opencode-headway`). Preserve unrelated edits and the contributor's identity.
2. Use a short-lived branch. Edit `src/`, add a regression test for fixes and run `npm ci --ignore-scripts`, `npm test` and `npm run typecheck` on Node 24. Stage the rebuilt files with their source, not in a separate build commit. For a change to what is read or drawn, also run `node dev/check.mjs` (both real apps, headless, in a disposable profile; Linux with gnome-shell) and report its result separately.
3. Check `git diff --cached --check` and read the staged patch. Exclude real project paths, session text, tokens, logs and unrelated files. Review screenshots too: sample sessions only. After committing, rebuild and require `git diff --exit-code -- server/ gui/ tui/` and an empty `git status --porcelain -- server/ gui/ tui/` to pass.
4. With push authorization, open a PR against `main` using `.github/pull_request_template.md`. Link the issue if there is one. Report the OpenCode version, OS, language, checks and limitations. Use the scoped title for a squash merge. Wait for review and passing CI.

## The first release

Until then the guides lead with the repository, without a version, and `released` is `false` in `tests/guides.test.mjs`. On the branch `release/<version>`:

- Set the version in `package.json`, both root version fields of `package-lock.json`, `gui/plugin.toml` and `CHANGELOG.md` (`## [<version>](…/releases/tag/v<version>) — title`).
- In all ten guides: the `Install · v<version>` heading, the pin `github:itsfinidi/opencode-headway#v<version>`, the ZIP of that tag, `git clone --branch v<version>`, the note at the top without "no numbered release yet", and the Release badge of Waypoints' guides. Set `released` to `true`: the tests then require every one of these.
- Keep `private: true`. Prepare the notes from this version's changelog section.

## Any release

- After merge, check out the exact `origin/main` commit that passed all three CI jobs. In a clean checkout run the install and test commands above, require a clean working tree and run `node dev/check.mjs`. Record what was actually tested and what was not.
- Verify the target SHA, remote and version with the maintainer. Pending CI or missing authorization means **stop before tagging**. Check for an existing local or remote tag; investigate any collision without moving it.
- From the verified checkout, with release authorization and reviewed notes saved outside the checkout:

```sh
git tag -a v0.1.1 HEAD -m "OpenCode Headway 0.1.1"
git push origin refs/tags/v0.1.1
git ls-remote origin 'refs/tags/v0.1.1^{}'
```

Compare the returned commit with `git rev-parse HEAD`. Only if identical, run `gh release create v0.1.1 --repo itsfinidi/opencode-headway --verify-tag --title "OpenCode Headway 0.1.1" --notes-file ../release-notes.md`. Check that the source ZIP includes `package.json`, `server/`, `gui/`, `tui/` and `scripts/install.mjs`. In a disposable profile, install `github:itsfinidi/opencode-headway#v0.1.1` and check that the strip appears in both apps. Verify badges and links; report the URL and SHA.

With separate npm authorization, build the archive with `npm run pack:plugin`, inspect its file list, record its SHA-256 and publish only that archive, from a neutral folder such as `/tmp/opencode-headway-release/`, because npm records the path of the published file in the public metadata: `npm publish ./opencode-headway-0.1.1.tgz --access public --ignore-scripts`. The maintainer completes any login or 2FA themselves; never ask for codes in chat. Afterwards verify `latest`, compare the registry tarball byte for byte with the local one, and install it in a disposable profile.

**Common mistakes:** An annotated tag object is not the commit it points to. Local tests do not establish remote CI success. Never `npm publish` the checkout or a tarball you did not inspect. `gh` may label the account with an old user name: check `gh api user --jq .login` before creating or pushing anything.
