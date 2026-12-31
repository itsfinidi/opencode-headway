// Headway in OpenCode's terminal: the strip over the composer, the detail in the sidebar and
// `/headway`. The terminal compiles the built `tui/index.tsx` itself and gives it its libraries.
import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createMemo, createRoot, createSignal, Show, untrack } from "solid-js"
import { toLocal, withProblems } from "../client/clock"
import { createFeed, type Answer, type FeedState } from "../client/feed"
import { createMoments } from "../client/moments"
import { failing, guard, guardAsync } from "../guard"
import { createT, languageFrom } from "../locale"
import { createPhrases } from "../phrases"
import { Headway, type Snapshot } from "../rpc"
import { toFailure } from "./failure"
import { Detail, Strip } from "./views"

const PANEL = "headway.progress"

export default Plugin.define({
  id: "opencode-headway",
  setup: (context) => guard("tui.setup", () => setup(context), () => {}),
})

function setup(context: Plugin.Context): () => void {
  const phrases = createPhrases(createT(languageFrom(process.env)))
  const rpc = context.client.rpc(Headway)
  const delay = (seconds: number, fn: () => void) => {
    const timer = setTimeout(() => guard("tui.timer", fn, undefined), seconds * 1000)
    return { cancel: () => clearTimeout(timer) }
  }
  const feed = createFeed({
    delay,
    async snapshot({ sessionID, directory }): Promise<Answer> {
      try {
        // What the server part gives is a `Snapshot`; the contract only says it is an object.
        const answer = (await rpc.snapshot({ sessionID }, { location: { directory } })) as unknown as Snapshot
        return { ok: true, progress: withProblems(toLocal(answer, Date.now()), failing()) }
      } catch (error) {
        return toFailure(error)
      }
    },
  })
  const [state, setState] = createSignal<FeedState>(feed.state(), { equals: false })
  /** Goes up while the strip moves. */
  const [beat, setBeat] = createSignal(0)
  const moments = createMoments({ delay, now: () => Date.now(), onFrame: () => void setBeat((n) => n + 1) })
  const cleanups = [
    () => feed.close(),
    () => moments.close(),
    feed.onChange(() => {
      guard("tui.moments", () => moments.see(feed.state()), undefined)
      setState(feed.state())
    }),
  ]

  // The routed session is followed even with the sidebar hidden: the strip needs it.
  createRoot((dispose) => {
    cleanups.push(dispose)
    const sessionID = createMemo(() => guard("tui.route", () => {
      const route = context.ui.router.current()
      return route.type === "session" ? route.sessionID : undefined
    }, undefined))
    const directory = createMemo(() => guard("tui.session", () => context.data.session.get(sessionID() ?? "")?.location.directory, undefined))
    createEffect(() => {
      const [id, folder] = [sessionID(), directory()]
      untrack(() => guard("tui.open", () => feed.open(id !== undefined && folder !== undefined ? { sessionID: id, directory: folder } : undefined), undefined))
    })
  })
  cleanups.push(rpc.events.on("updated", (event) => guard("tui.event", () => feed.changed((event.data as { sessionID: string }).sessionID), undefined)))
  cleanups.push(context.data.on("server.connected", () => guard("tui.connected", () => feed.reconnected(), undefined)))

  const stateFor = (sessionID: string): FeedState => {
    const now = state()
    return now.status !== "idle" && now.sessionID === sessionID ? now : { status: "loading", sessionID }
  }
  const lookFor = (sessionID: string) => {
    beat()
    return moments.look(stateFor(sessionID))
  }
  const toggle = () =>
    guardAsync("tui.panel", () => {
      if (context.ui.panel.current()?.name === PANEL) context.ui.panel.close()
      else context.ui.panel.open(PANEL)
    })

  guard("tui.strip", () => {
    context.ui.slot({ append: "session.composer.top", render: (input) => <Strip context={context} phrases={phrases} state={() => stateFor(input.sessionID)} look={() => lookFor(input.sessionID)} onPress={toggle} /> })
  }, undefined)
  guard("tui.sidebar", () => {
    context.ui.slot({ append: "sidebar.content", render: (input) => <Detail context={context} phrases={phrases} state={() => stateFor(input.sessionID)} /> })
  }, undefined)
  guard("tui.panel", () => {
    context.ui.slot({
      append: "session.panel",
      render: (panel) => (
        <Show when={panel.name === PANEL}>
          <scrollbox flexGrow={1} minHeight={0} paddingLeft={2} paddingRight={2} paddingTop={1} paddingBottom={1}>
            <Detail context={context} phrases={phrases} state={() => stateFor(panel.sessionID)} />
          </scrollbox>
        </Show>
      ),
    })
  }, undefined)
  guard("tui.command", () => {
    context.keymap.layer(() => ({
      mode: "global",
      commands: [{ id: "headway.toggle", title: phrases.t("command.toggle"), group: phrases.t("title"), palette: true, slash: { name: "headway" }, run: toggle }],
    }))
  }, undefined)

  return () => {
    for (const fn of cleanups.splice(0)) guard("tui.cleanup", fn, undefined)
  }
}
