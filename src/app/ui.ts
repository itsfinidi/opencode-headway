// The part of Desktop's `@opencode/ui` Headway draws with. The views take it as an argument, so a
// test can hand them one that gives plain objects.
export type Ui = Pick<typeof import("@opencode/ui"), "row" | "col" | "box" | "text" | "rich" | "canvas" | "divider">
