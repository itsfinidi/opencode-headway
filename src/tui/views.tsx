// The strip over the composer and the detail of the sidebar and the panel.
import type { Plugin } from "@opencode/plugin/tui"
import { createEffect, createSignal, onCleanup, Show } from "solid-js"
import type { FeedState } from "../client/feed"
import type { Look } from "../client/moments"
import { guard } from "../guard"
import type { Phrases } from "../phrases"
import { Lines } from "./draw"
import { detailLines, stripLines } from "./lines"

export interface ViewProps {
  context: Plugin.Context
  phrases: Phrases
  /** What is known of the session the view is drawn for. */
  state: () => FeedState
}

export function Strip(props: ViewProps & { look: () => Look; onPress: () => void }) {
  const progress = () => {
    const state = props.state()
    return state.status === "ready" && state.progress.strip && props.look().presence > 0 ? state.progress : undefined
  }
  return (
    <Show when={progress() !== undefined}>
      <box flexShrink={0} paddingLeft={2} paddingRight={2} paddingBottom={1}>
        <Lines context={props.context} onPress={props.onPress} draw={(width) => (progress() ? stripLines(progress()!, props.phrases, width, props.look()) : [])} />
      </box>
    </Show>
  )
}

export function Detail(props: ViewProps) {
  const [now, setNow] = createSignal(Date.now())
  const working = () => {
    const state = props.state()
    return state.status === "ready" && !state.stale && state.progress.agents.some((agent) => agent.status !== "done")
  }
  // The clock of the subagents at work; still while there are none.
  createEffect(() => {
    if (!working()) return
    setNow(Date.now())
    const timer = setInterval(() => guard("tui.clock", () => void setNow(Date.now()), undefined), 1000)
    onCleanup(() => clearInterval(timer))
  })
  return <Lines context={props.context} draw={(width) => detailLines(props.state(), props.phrases, width, now())} />
}
