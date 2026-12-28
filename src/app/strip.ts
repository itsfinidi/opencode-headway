// The strip over the composer.
import type { Progress } from "../model/types"
import type { Phrases } from "../phrases"
import { count, notice, segments } from "./parts"
import type { Ui } from "./ui"

export interface StripOptions {
  onPress: () => void
  /** Reduced motion: nothing moves. */
  calm: boolean
  /** The last read failed: what is shown may be out of date. */
  stale: boolean
}

export function strip(ui: Ui, progress: Progress, x: Phrases, { onPress, calm, stale }: StripOptions): UiNode | null {
  if (!progress.strip) return null
  const moves = !calm && !stale && (progress.state === "working" || progress.state === "waiting-agents")
  const detail = x.detail(progress)
  const rows = [
    ui.row({ w: "full", gap: 10, align: "center" }, [
      ui.text(x.headline(progress), { size: 13, weight: "semibold", color: "text-strong", truncate: true, shrink: true, minW: 0 }),
      // Takes the room left even when it says nothing, so the count stays at the end.
      detail ? ui.text(detail, { size: 12, color: "text-weaker", truncate: true, grow: 1, shrink: true, minW: 0 }) : ui.box({ grow: 1 }),
      notice(ui, x, progress),
      count(ui, x, progress),
    ].filter((each) => each !== null)),
    segments(ui, progress, 4, moves),
  ]
  return ui.col({
    w: "full", px: 12, py: 9, gap: 8, radius: 10, fill: "surface-1", border: "border-weak", hover: "surface-hover",
    role: "button", focusable: true, label: x.t("strip.label"), onPress,
  }, rows.filter((each) => each !== null))
}
