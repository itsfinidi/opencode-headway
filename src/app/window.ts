// Puts Headway together in one Desktop window. `index.ts` hands it the app's `ui` and `task`; a test, stand-ins.
import { toLocal, withProblems } from "../client/clock"
import { createFeed, type Answer, type FeedState, type Target } from "../client/feed"
import { createMoments } from "../client/moments"
import { failing, guard, guardAsync } from "../guard"
import { createPhrases } from "../phrases"
import { Headway, type Snapshot } from "../rpc"
import { panel } from "./panel"
import { strip } from "./strip"
import type { Ui } from "./ui"

const PANEL = "progress"

export interface Host {
  ui: Ui
  task: Pick<TaskLibrary, "delay">
}

export function startWindow(ctx: WindowContext, { ui, task }: Host): void {
  guard("setup", () => start(ctx, ui, task), undefined)
}

function start(ctx: WindowContext, ui: Ui, task: Host["task"]): void {
  const server = ctx.GetService("Server")
  const sessions = ctx.GetService("Sessions")
  const layout = ctx.GetService("Layout")
  const i18n = ctx.GetService("I18n")
  const phrases = createPhrases((key, args) => i18n.T(key, args))
  const redraw = ctx.CreateSignal()
  /** Only the strip: the panel stays as it is while the strip moves. */
  const beat = ctx.CreateSignal()
  let closed = false

  const delay = (seconds: number, fn: () => void) => {
    const timer = task.delay(seconds, () => guard("timer", fn, undefined))
    return { cancel: () => void guard("timer", () => timer.cancel(), undefined) }
  }
  const feed = createFeed({
    delay,
    async snapshot({ sessionID, directory, server: key }) {
      const response = await server.RpcAsync(Headway.id, "snapshot", { sessionID }, { directory, ...(key === undefined ? {} : { server: key }) })
      return toAnswer(response)
    },
  })
  const moments = createMoments({ delay, now: () => Date.now(), onFrame: () => beat.Fire() })
  feed.onChange(() => {
    guard("moments", () => moments.see(feed.state()), undefined)
    redraw.Fire()
  })

  const follow = () => guard("session", () => feed.open(toTarget(sessions.Routed())), undefined)
  sessions.RoutedChanged.Connect(follow)
  // The same session may move to another folder.
  sessions.Changed.Connect(follow)
  server.OnEvent(`rpc.${Headway.id}`).Connect((event) =>
    guard("event", () => {
      const { sessionID } = (event.data ?? {}) as { sessionID?: unknown }
      if (typeof sessionID === "string") feed.changed(sessionID)
    }, undefined),
  )
  server.Connected.Connect((connected) => guard("connected", () => void (connected && feed.reconnected()), undefined))
  ctx.Disposing.Connect(() => {
    closed = true
    feed.close()
    moments.close()
  })

  /** What is known of the session a view is drawn for. */
  const stateFor = (sessionID: string | undefined): FeedState => {
    const state = feed.state()
    if (!sessionID) return { status: "idle" }
    return state.status !== "idle" && state.sessionID === sessionID ? state : { status: "loading", sessionID }
  }
  const toggle = () => guardAsync("panel", () => layout.TogglePanel(PANEL))

  // The subagents' times move only while somebody can see them.
  let ticking = false
  const tick = (state: FeedState) => {
    const live = () => layout.PanelState(PANEL) === "visible"
    if (ticking || closed || state.status !== "ready" || state.stale || !state.progress.agents.some((agent) => agent.status !== "done") || !live()) return
    ticking = true
    delay(1, () => {
      ticking = false
      if (!closed) redraw.Fire()
    })
  }

  guard("strip", () => {
    ctx.AddSlot({
      id: "strip",
      at: "composer.before",
      order: 5,
      render: (view, props) =>
        guard("strip.render", () => {
          const state = stateFor((props as { sessionId?: string }).sessionId)
          if (state.status !== "ready" || !state.progress.strip) return null
          const calm = view.reducedMotion
          return view.Memo("strip", `${state.sessionID}:${redraw.Version()}:${beat.Version()}:${calm}`, () => {
            const drawn = strip(ui, state.progress, phrases, { onPress: toggle, calm, stale: state.stale, look: moments.look(state) })
            return drawn && ui.col({ w: "full", pb: 6 }, [drawn])
          })
        }, null),
    })
  }, undefined)

  guard("panel", () => {
    ctx.AddPanel({
      id: PANEL,
      title: phrases.t("title"),
      description: phrases.t("panel.description"),
      icon: "checklist",
      width: 420,
      mobile: { title: phrases.t("title"), order: 60, kind: "drawer", icon: "checklist" },
      render: (view, { sessionId }) =>
        guard("panel.render", () => {
          const state = stateFor(sessionId)
          tick(state)
          const calm = view.reducedMotion
          return view.Memo("panel", `${sessionId}:${state.status}:${redraw.Version()}:${calm}`, () =>
            ui.col({ w: "full", h: "full", fill: "bg-base", scrollY: true, pad: 16, gap: 20 }, panel(ui, state, phrases, { now: Date.now(), calm })),
          )
        }, null),
    })
  }, undefined)

  guard("command", () => {
    ctx.AddCommand({ id: "toggle", title: phrases.t("command.toggle"), slash: { name: "headway" }, requiresSession: true, run: toggle })
  }, undefined)

  follow()
}

const toTarget = (session: { id: string; directory: string; serverId: string } | null | undefined): Target | undefined =>
  session ? { sessionID: session.id, directory: session.directory, server: session.serverId } : undefined

/** The answer of `Server.RpcAsync`: what the method gave is under `output`. */
function toAnswer({ ok, json, error }: { ok: boolean; json?: unknown; error?: string | undefined }): Answer {
  const body = (typeof json === "object" && json !== null ? json : {}) as { output?: unknown; type?: unknown }
  if (!ok) return { ok: false, missing: body.type === "rpc.unavailable" || (error ?? "").includes(`RPC is unavailable: ${Headway.id}`) }
  return isSnapshot(body.output) ? { ok: true, progress: withProblems(toLocal(body.output, Date.now()), failing()) } : { ok: false, missing: false }
}

const isSnapshot = (value: unknown): value is Snapshot => {
  const { state, tasks, agents, waits } = (value ?? {}) as Partial<Snapshot>
  return typeof state === "string" && Array.isArray(tasks) && Array.isArray(agents) && Array.isArray(waits)
}
