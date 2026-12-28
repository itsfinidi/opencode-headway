// A stand-in for Desktop's `@opencode/ui`: every constructor gives a plain object to look at.
import type { Ui } from "../../src/app/ui"

export interface FakeNode {
  type: string
  props: Record<string, any>
  children: FakeNode[]
  /** What a text node says. */
  text?: string
}

const container = (type: string) => (props: Record<string, any> = {}, children: unknown[] = []) => ({ type, props, children: children.filter(Boolean) })
export const fakeUi = {
  row: container("row"),
  col: container("col"),
  box: container("box"),
  text: (text: string, props = {}) => ({ type: "text", props, children: [], text }),
  rich: (spans: { text: string }[], props = {}) => ({ type: "rich", props: { ...props, spans }, children: [], text: spans.map((span) => span.text).join("") }),
  canvas: (props: object) => ({ type: "canvas", props, children: [] }),
  divider: (props = {}) => ({ type: "divider", props, children: [] }),
} as unknown as Ui

export const node = (value: unknown) => value as FakeNode
export const walk = (root: FakeNode): FakeNode[] => [root, ...root.children.flatMap(walk)]
export const texts = (root: FakeNode) => walk(root).flatMap((each) => (each.text ? [each.text] : []))
export const keyed = (root: FakeNode, prefix: string) => walk(root).filter((each) => String(each.props.key ?? "").startsWith(prefix))
export const moving = (root: FakeNode) => walk(root).filter((each) => each.props.loop !== undefined)
