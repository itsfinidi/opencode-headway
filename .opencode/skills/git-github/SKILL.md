---
name: git-github
description: Use when working on OpenCode Headway branches, commits, GitHub issues, pull requests, CI failures, tags, changelog updates or releases, including requests to subir cambios or publicar una versión.
---

# Git and GitHub · OpenCode Headway

Users install through npm (`opencode plugin add opencode-headway`), a GitHub tag or the local installer (`node scripts/install.mjs` from the release's source ZIP or a clone). The checkout stays private (`private: true`); npm receives a separately packed, allowlisted archive. The source, the generated `server/index.js`, `gui/init.js`, `gui/locales/*.json` and `tui/index.tsx`, the ten guides, the tag and the npm archive must always describe the same build.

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

## Any release

On the branch `release/<version>`:

- Set the version in `package.json`, both root version fields of `package-lock.json`, `gui/plugin.toml` and `CHANGELOG.md` (a new `## [<version>](…/releases/tag/v<version>) — title` on top).
- In all ten guides: the `Install · v<version>` heading, the pin `github:itsfinidi/opencode-headway#v<version>`, the ZIP of that tag and `git clone --branch v<version>`. `npm test` requires every one of these and no other version. Update what was checked, and with which OpenCode.
- Keep `private: true`. Prepare the notes from this version's changelog section.
- The guides name the npm command and the tag as soon as this branch merges: tag, release and publish right after, because until then those commands fail.

Then:

- After merge, check out the exact `origin/main` commit that passed all three CI jobs. In a clean checkout run the install and test commands above, require a clean working tree and run `node dev/check.mjs`. Record what was actually tested and what was not.
- Verify the target SHA, remote and version with the maintainer. Pending CI or missing authorization means **stop before tagging**. Check for an existing local or remote tag; investigate any collision without moving it.
- From the verified checkout, with release authorization and reviewed notes saved outside the checkout:

```sh
git tag -a v0.1.1 HEAD -m "OpenCode Headway 0.1.1"
git push origin refs/tags/v0.1.1
git ls-remote origin 'refs/tags/v0.1.1^{}'
```

Compare the returned commit with `git rev-parse HEAD`. Only if identical, run `gh release create v0.1.1 --repo itsfinidi/opencode-headway --verify-tag --title "OpenCode Headway 0.1.1" --notes-file ../release-notes.md`. Check that the source ZIP includes `package.json`, `server/`, `gui/`, `tui/` and `scripts/install.mjs`. Run `node dev/check-install.mjs github:itsfinidi/opencode-headway#v0.1.1`: it installs the tag in a disposable profile and checks the strip in both apps. Verify badges and links; report the URL and SHA.

Publishing the release starts `.github/workflows/publish.yml`: it tests the tag, packs the archive, prints its SHA-256 and waits in the `npm` environment. **Approving it is the maintainer's, never yours.** Before asking for it, build the archive with `npm run pack:plugin`, try it with `node dev/check-install.mjs`, inspect its file list and compare its SHA-256 with the workflow's. No key is stored: npm trusts that file and that environment, and records the commit. The trust is set once, by the maintainer, with `npm trust github opencode-headway --file publish.yml --repo itsfinidi/opencode-headway --env npm --allow-publish`. Afterwards verify `latest`, compare the registry tarball byte for byte with the local one, check that `npm view opencode-headway dist.attestations` is there and run `node dev/check-install.mjs opencode-headway`. A new version may answer 404 for a few minutes.

If the workflow can't be used, the maintainer may publish the inspected archive by hand from a neutral folder such as `/tmp/opencode-headway-release/`, because npm records its path in the public metadata: `npm publish ./opencode-headway-<version>.tgz --access public --ignore-scripts`. They complete any login or 2FA themselves; never ask for codes in chat. That version has no record of its origin.

`main` and the `v*` tags are protected on GitHub: changes to `main` go through a pull request with the three CI jobs passing, and a pushed tag can't be moved or deleted.

**Common mistakes:** An annotated tag object is not the commit it points to. Local tests do not establish remote CI success. Never `npm publish` the checkout or a tarball you did not inspect. `gh` may label the account with an old user name: check `gh api user --jq .login` before creating or pushing anything.
