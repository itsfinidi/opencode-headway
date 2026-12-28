// Runs OpenCode Desktop in a disposable profile on a private headless gnome-shell. dev/check.mjs uses it.
import { existsSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { startCompositor } from "./compositor.mjs"
import { APP, CLI, assertRealHomeUnchanged, createProfile, snapshotRealHome } from "./profile.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/**
 * Starts the profile's background service (unless `service: false`), then the app with one
 * --plugin-dir per folder and any other `args`. OpenCode Desktop 2.6.1 honours only the first
 * --plugin-dir; a folder whose subfolders are plugins loads them all.
 */
export async function launchApp(profile, compositor, { pluginDirs = [], args: extra = [], env = {}, name = "app", service = true } = {}) {
  if (service) await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
  const args = [...pluginDirs.flatMap((dir) => ["--plugin-dir", resolve(dir)]), ...extra]
  const app = profile.spawn(name, APP, args, { env: { ...compositor.env, ...env } })
  await sleep(500)
  if (app.child.exitCode !== null) throw new Error(`The app exited at once (${app.child.exitCode}); see ${app.log}`)
  return { log: app.log, child: app.child, stop: app.stop }
}

/** Runs python3 -I with one of the tools of this folder against the compositor's bus. */
export async function tool(profile, compositor, script, ...args) {
  const { stdout } = await profile.exec("python3", ["-I", join(here, script), ...args.map(String)], { env: compositor.env, timeout: 60_000 })
  return stdout.trim()
}

/** gnome-shell starts in the overview. A click on the app's window leaves it and gives the window focus. */
export async function focusWindow(profile, compositor) {
  return tool(profile, compositor, "input.py", "click", ...(compositor.focus ?? [700, 300]))
}

const SIGNALS = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 }

/** Marks an error as one about keeping the profile apart from the real one. */
function profileCheck(error) {
  const tagged = error instanceof Error ? error : new Error(String(error))
  tagged.profileCheck = true
  return tagged
}

/**
 * Runs `body(profile, untilStopped)` in a new disposable profile. However the run ends (the body returns
 * or throws, an error escapes it, or SIGINT, SIGTERM or SIGHUP arrives), the profile is closed and
 * deleted and the real profile is compared with a snapshot taken before the profile existed.
 * `untilStopped(file)` waits for a signal or for `file` to appear; a signal while waiting is a normal stop.
 * An error about keeping the profile apart (it could not be made or deleted, or the real profile
 * changed) carries `profileCheck: true`, so a caller running several profiles can stop at once.
 */
export async function inProfile(body, { keep = false } = {}) {
  const before = await snapshotRealHome().catch((caught) => {
    throw profileCheck(caught)
  })
  const creating = createProfile()
  let creationFailed = false
  let profile = null
  let waiting = false
  let signalled = null
  let stop
  const stopped = new Promise((done) => (stop = done))
  let ending = null
  const end = (error) => (ending ??= finish(error))

  async function finish(error) {
    const problems = error ? [error] : []
    // What went wrong keeping the profile apart, as opposed to what went wrong in the body.
    const apart = []
    profile ??= await creating.catch(() => null) // a profile that failed to build has removed itself
    try {
      await profile?.close({ keep })
    } catch (caught) {
      apart.push(caught)
    }
    if (profile && keep) console.log(`profile stopped and kept for inspection: ${profile.root} (delete it with rm -rf when done)`)
    else if (profile && existsSync(profile.root)) apart.push(new Error(`Profile still there: ${profile.root}`))
    else if (profile) console.log(`profile closed and removed: ${profile.root}`)
    try {
      await assertRealHomeUnchanged(before)
    } catch (caught) {
      apart.push(caught)
    }
    problems.push(...apart)
    if (!problems.length) return
    const thrown = new Error(problems.map((problem) => problem?.message ?? String(problem)).join("\n"))
    throw apart.length || creationFailed ? profileCheck(thrown) : thrown
  }

  const onSignal = (signal) => {
    if (waiting) return stop(signal)
    if (signalled) return // already closing; a second Ctrl+C must not cut the cleanup short
    signalled = signal
    console.error(`${signal}: closing the profile`)
    end(null)
      .catch((caught) => console.error(caught.message))
      .finally(() => process.exit(SIGNALS[signal]))
  }
  const onCrash = (caught) => {
    console.error(caught?.stack ?? String(caught))
    end(caught)
      .catch((problem) => console.error(problem.message))
      .finally(() => process.exit(1))
  }
  const untilStopped = (file) =>
    new Promise((done) => {
      waiting = true
      const timer = setInterval(() => existsSync(file) && stop("stop file"), 500)
      stopped.then((why) => {
        clearInterval(timer)
        done(why)
      })
    })

  for (const signal of Object.keys(SIGNALS)) process.on(signal, onSignal)
  process.on("uncaughtException", onCrash)
  process.on("unhandledRejection", onCrash)
  let error = null
  try {
    profile = await creating.catch((caught) => {
      creationFailed = true
      throw caught
    })
    await body(profile, untilStopped)
  } catch (caught) {
    error = caught
  }
  // After an interrupt the signal handler finishes the cleanup and exits.
  if (signalled) return new Promise(() => {})
  try {
    await end(error)
  } finally {
    for (const signal of Object.keys(SIGNALS)) process.off(signal, onSignal)
    process.off("uncaughtException", onCrash)
    process.off("unhandledRejection", onCrash)
  }
}
