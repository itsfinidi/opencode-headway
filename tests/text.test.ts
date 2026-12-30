import { expect, test } from "vitest"
import { oneLine } from "../src/model/text"

test("characters that can't be seen, such as those that turn the order of a text round, are left out", () => {
  expect(oneLine("rm \u202etxt.exe\u2066 a\u200bb\u00ad\ufeff")).toBe("rm txt.exe ab")
  expect(oneLine("a\u0000\n\u2028b")).toBe("a b")
})

test("the ones that join letters and emoji stay", () => {
  expect(oneLine("می\u200cخواهم 👩\u200d💻")).toBe("می\u200cخواهم 👩\u200d💻")
})
