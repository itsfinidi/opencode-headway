// Draws lines of coloured text as wide as the place they are put in.
import type { Plugin } from "@opencode/plugin/tui"
import { TextAttributes, type BoxRenderable, type MouseEvent, type RGBA } from "@opentui/core"
import { createMemo, createSignal, For } from "solid-js"
import { guard } from "../guard"
import type { Span, Tone } from "./lines"

/** Greys and colours readable on dark and light, for a theme that can't give its own. */
const FALLBACK: Record<Tone, string> = { strong: "#a8a8a8", text: "#a8a8a8", muted: "#8a8a8a", accent: "#4f8fe0", success: "#4a9e5c", warning: "#c08a00" }
const LEFT = 0

export function Lines(props: { context: Plugin.Context; draw: (width: number) => Span[][]; onPress?: () => void }) {
  const [width, setWidth] = createSignal(0)
  const lines = createMemo(() => guard("tui.lines", () => props.draw(width()), []))

  const color = (tone: Tone) =>
    guard<RGBA | string>(
      "tui.color",
      () => {
        const { text } = props.context.theme
        const colors = { strong: text.base, text: text.base, muted: text.muted, accent: text.feedback.info.base, success: text.feedback.success.base, warning: text.feedback.warning.base }
        return colors[tone] ?? FALLBACK[tone]
      },
      FALLBACK[tone],
    )
  const attributes = ({ bold, strike }: Span) => (bold ? TextAttributes.BOLD : 0) | (strike ? TextAttributes.STRIKETHROUGH : 0)
  const measure = (box: BoxRenderable) => guard("tui.size", () => void setWidth(Math.max(0, Math.trunc(box.width))), undefined)

  return (
    <box
      width="100%"
      flexDirection="column"
      flexShrink={0}
      onSizeChange={function (this: BoxRenderable) {
        measure(this)
      }}
      onMouseUp={(event: MouseEvent) => guard("tui.click", () => void (event.button === LEFT && props.onPress?.()), undefined)}
    >
      <For each={lines()}>
        {(line) => (
          <box flexDirection="row" height={1} flexShrink={0}>
            <For each={line}>
              {(span) => (
                <text fg={color(span.tone)} attributes={attributes(span)} wrapMode="none" flexShrink={0} selectable={false}>
                  {span.text}
                </text>
              )}
            </For>
          </box>
        )}
      </For>
    </box>
  )
}
