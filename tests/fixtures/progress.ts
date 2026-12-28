import type { Agent, Progress, Task } from "../../src/model/types"

/** The made-up plan of the design: four tasks done, one in hand, one to go. */
export const TASKS: Task[] = [
  { text: "Revisar el acceso actual", status: "completed", ms: 28_000 },
  { text: "Crear la conexión", status: "completed", ms: 32_000 },
  { text: "Guardar la sesión", status: "completed" },
  { text: "Añadir el botón", status: "completed", ms: 5_000 },
  { text: "Escribir y pasar las pruebas", status: "in_progress" },
  { text: "Actualizar la guía", status: "pending" },
]
export const agent = (more: Partial<Agent> = {}): Agent => ({ id: "ses_kid", name: "general", text: "Probar el acceso", status: "running", startedAt: 1_000, ...more })
export const progress = (more: Partial<Progress> = {}): Progress => ({
  state: "working",
  strip: true,
  title: "Añadir inicio de sesión con Google",
  tasks: TASKS,
  done: 4,
  total: 6,
  current: 4,
  action: { kind: "run", detail: "npm test" },
  agents: [],
  waits: [],
  ...more,
})
export const many = (count: number): Task[] => Array.from({ length: count }, (_, i) => ({ text: `Tarea ${i + 1}`, status: i === 0 ? "in_progress" : "pending" }))
