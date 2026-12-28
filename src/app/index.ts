// Headway in an OpenCode Desktop window.
import plugin = require("@opencode/plugin")
import ui = require("@opencode/ui")
import { startWindow } from "./window"

export = plugin.defineWindow((ctx) => startWindow(ctx, { ui, task }))
