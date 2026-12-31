<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Mira cómo avanza el plan de tu agente, paso a paso.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-headway/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-headway?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-headway/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-headway/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode ≥ 2.6.6" src="https://img.shields.io/badge/OpenCode-%E2%89%A5_2.6.6-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-headway/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-headway?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Headway necesita OpenCode Desktop 2.6.6 o posterior, y OpenCode 2.6.6 o posterior en la terminal.**

Un plugin no oficial para OpenCode Desktop, y también para OpenCode en la terminal: una franja encima del cuadro donde escribes dice en qué tarea está el agente, qué hace ahora mismo, si algo te espera y cuánto falta. Nunca envía mensajes ni responde a permisos.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/es/hero-dark.png">
  <img width="100%" alt="Una sesión de ejemplo en OpenCode Desktop. Encima del cuadro donde escribes, la franja muestra la tarea actual, el comando en marcha, un subagente y 4 de 6, sobre seis tramos: cuatro verdes, uno azul y uno gris. El panel de la derecha muestra esa tarea en grande, con su subagente debajo, y después lo que falta y lo hecho, con sus tiempos" src="docs/screenshots/es/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="La franja encima del cuadro donde escribes: la tarea actual, el comando en marcha, un subagente, 4 de 6 y seis tramos" src="docs/screenshots/es/strip.png">

**La franja**<br>
La tarea actual, lo que hace el agente y un tramo por tarea.

</td>
<td width="50%">

<img width="400" alt="El panel lateral: la tarea actual con su subagente, y después lo que falta y lo hecho, con sus tiempos" src="docs/screenshots/es/plan.png">

**El plan entero**<br>
Pulsa la franja para ver lo que falta, lo hecho y cuánto ha tardado.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="El panel lateral con el subagente marcado en ámbar: espera permiso para leer un archivo" src="docs/screenshots/es/waiting.png">

**Te espera**<br>
Un permiso o una pregunta quedan marcados hasta que respondes, también los de un subagente.

</td>
<td width="50%">

<img width="400" alt="La franja con el plan terminado: cuánto ha tardado, 6 de 6 y seis tramos verdes" src="docs/screenshots/es/done.png">

**Cómo ha quedado**<br>
Terminado y en cuánto tiempo, antes de que la franja se vaya; en pausa o parado por un error.

</td>
</tr>
</table>

## Instalación · v0.2.0

**¿Ya tienes Headway?** Si lo instalaste con npm, basta con `opencode plugin update opencode-headway`. Si viene de GitHub o es una copia local, quítalo antes: el comando que usaste con `remove` en lugar de `add`, o su ruta en `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Actívalo cuando OpenCode Desktop pregunte: Headway necesita llamar a su propia parte en el servidor, y nada más. Si trabajas con un servidor en otro ordenador, instálalo también allí.

O, para fijar esta versión:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.2.0
```

<details>
<summary><strong>Carpeta local, ZIP o a mano</strong></summary>

1. Extrae el [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.2.0.zip) en una carpeta permanente o clona el repositorio. El plugin ya está compilado; no hace falta instalar nada con npm.

   ```sh
   git clone --branch v0.2.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. En esa carpeta, ejecuta el instalador (Node.js 24 o posterior). Revisa la vista previa y confirma.

   ```sh
   node scripts/install.mjs
   ```

   Conserva tus otros plugins y comentarios, nunca añade una segunda copia, sustituye otra entrada de Headway y guarda una copia `.headway-backup-<date>` junto al archivo que cambia.

   **A mano, o sin Node.js:** añade la ruta absoluta de la carpeta que contiene `package.json` a `plugins` en `~/.config/opencode/opencode.json` o `~/.config/opencode/opencode.jsonc` (`~` es tu carpeta personal). Conserva las entradas que haya. Cambia la ruta de ejemplo por la tuya.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Ejecuta `opencode reload`, o reinicia OpenCode, y activa el plugin cuando OpenCode Desktop pregunte. Para actualizar, sustituye la ruta antigua en vez de cargar dos copias.

</details>

<details>
<summary><strong>Actualizar o desinstalar</strong></summary>

Una sola entrada global añade Headway a todas las ventanas y terminales. Para pasar a la última versión:

```sh
opencode plugin update opencode-headway
```

Para desinstalarlo, escribe `remove` en vez de `update`; si es una copia local, quita su ruta de `opencode.json(c)`. Tras una actualización, OpenCode Desktop puede volver a preguntar si quieres activar el plugin.

</details>

## Uso

- **Pide algo con varios pasos.** El agente escribe su plan y aparece la franja.
- **Pulsa la franja**, o escribe `/headway`, para abrir o cerrar el plan entero.
- **La paleta de comandos** tiene **Headway: abrir o cerrar el plan**, que hace lo mismo.

<details>
<summary><strong>Guía completa: franja, plan y tiempos</strong></summary>

#### La franja

Aparece cuando la sesión tiene un plan. Muestra la tarea actual y, a su lado, lo que hace el agente: el comando que ejecuta, el archivo que lee o edita, lo que busca. Cuando algo te espera lo dice en ámbar, y cuenta los subagentes que trabajan. Hay un tramo por tarea: verde si está hecha, azul la actual y gris las demás; un plan con demasiadas tareas para distinguirlas muestra solo la cuenta. Si el agente se detiene a medias verás **En pausa**, o **Se ha parado por un error** si ese fue el motivo. Cuando termina una tarea, su tramo se rellena y brilla mientras la franja la nombra un momento; con el movimiento reducido en OpenCode Desktop, no se mueve nada. Unos segundos después de la última, la franja se va, y el plan terminado sigue en el panel lateral. Cuando pides otra cosa, un plan sin terminar se queda como **Plan anterior** mientras el agente trabaja, hasta que lo retome o escriba otro.

#### El plan entero

En OpenCode Desktop se abre en el panel lateral. Primero va la tarea actual, con los subagentes que trabajan debajo, cada uno con lo que hace o lo que espera. Después viene **Después**, con lo que falta, y **Hecho**, con lo que ha tardado cada tarea. Un plan de más de 200 tareas muestra las 200 primeras y cuenta el resto. Si una parte de Headway no funciona, las últimas líneas dicen cuál, para que puedas avisar.

#### Qué pasó en cada tarea

Debajo de cada tarea terminada, una línea dice lo que Headway vio mientras tanto: cuántos archivos cambiaron, qué comprobaciones se ejecutaron (`npm test`, una compilación, un linter) y cómo fueron. Una comprobación con errores sale en ámbar. Si no se ejecutó nada después del último cambio, lo dice. Son hechos, no un veredicto: si la tarea está bien lo decides tú. Cuando se pierde el código de salida, como en `npm test | tail`, Headway lee el total que escribe la herramienta; ante la duda, solo dice que se ejecutó. Lo que hace un subagente va a la tarea de ese momento, y la línea lo indica. Lo que cambies tú u otro programa mientras tanto también cuenta. No hay línea si había dos tareas en curso a la vez o si Headway no vio empezar la tarea.

#### Tiempos

El tiempo de una tarea es el que ha pasado, con tus respuestas a los permisos incluidas. No aparece si Headway no vio empezar la tarea o si el trabajo se paró a medias: Headway nunca se inventa un tiempo.

</details>

<details>
<summary><strong>Qué le añade al agente</strong></summary>

OpenCode tiene una lista de tareas, `todowrite`, pero viene apagada, y los modelos casi no la usan si nadie se lo pide. Para que haya un plan que mostrar, Headway hace dos cosas:

- Añade `todowrite` si OpenCode la tiene apagada. Si está encendida, se usa la de OpenCode.
- Añade una instrucción corta a la conversación principal: con tres pasos o más, empezar por un plan y actualizarlo al acabar cada tarea; en preguntas simples, no. Los subagentes no la reciben.

El agente decide, así que alguna vez puede saltarse el plan o dar dos tareas por hechas a la vez. Para apagar las dos cosas y ver solo los planes que ya haya, pon `guide` a `false`:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Dos listas a la vez</strong></summary>

Headway evita que OpenCode repita el plan, así que ves una sola barra. Si has encendido la `todowrite` propia de OpenCode, OpenCode también muestra esa lista. En la terminal puedes ocultarla de la barra lateral, en `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

En OpenCode Desktop, su etiqueta pequeña con la tarea actual desaparece si apagas esa lista: entonces Headway añade la suya. En la terminal, un paso en el que se actualiza la lista de Headway dice «Cleared todos» al abrirlo: el plan sigue ahí.

</details>

<details>
<summary><strong>Qué no hace Headway</strong></summary>

- Nunca envía mensajes, responde a permisos ni cambia el plan. Lo que le añade al agente está arriba, y puedes apagarlo.
- Nunca dice que una tarea está hecha si el agente no lo ha dicho.
- Solo se conecta al servidor de la propia sesión, y no guarda tareas ni mensajes en ningún sitio.
- De un comando solo muestra el nombre, como `npm test`, y de una dirección solo el sitio: el resto puede llevar una clave.

</details>

<details>
<summary><strong>Compatibilidad, límites y qué se ha comprobado</strong></summary>

Comprobado en Linux con OpenCode Desktop 2.7.0 y OpenCode 2.7.0 en la terminal, sin pantalla, en un perfil desechable y con un modelo simulado: la franja y el plan mientras trabaja el agente, el permiso de un subagente, pausas, errores, compactación, un plan de 60 tareas, una conversación de 2.000 mensajes, cambios rápidos de sesión, un servidor que se para y vuelve, y los temas claro y oscuro. Los gestos fueron simulados.

Sin comprobar: el uso diario prolongado, los modelos de pago, Windows, macOS, un servidor en otro ordenador y un lector de pantalla. En Windows y macOS solo se ejecutan las pruebas automáticas.

OpenCode no dice para qué tarea trabaja un subagente: Headway los muestra debajo de la tarea actual. Si OpenCode compacta una conversación y después se reinicia, el plan no se ve hasta que el agente lo actualice.

La interfaz de plugins de OpenCode aún es experimental. Tras una actualización de OpenCode, una parte de Headway puede dejar de funcionar: esa parte se oculta y OpenCode sigue. La interfaz está en inglés, español, francés, alemán, italiano, portugués (Brasil), chino simplificado, japonés y coreano. Las guías y los textos en otros idiomas se tradujeron sin la revisión de un hablante nativo; se agradecen las correcciones.

</details>

## En la terminal

La terminal de OpenCode muestra lo mismo: la franja encima del cuadro donde escribes y el plan entero en la barra lateral. La instalación de arriba ya la incluye.

<img width="100%" alt="La misma sesión de ejemplo en la terminal de OpenCode: la franja encima del cuadro donde escribes y el plan en la barra lateral de la derecha" src="docs/screenshots/es/terminal.png">

- **Haz clic** en la franja, o escribe `/headway`, para abrir el plan en su propio panel; repítelo para cerrarlo.
- **Ctrl+P** muestra **Headway: abrir o cerrar el plan**.
- Con 120 columnas o menos, la terminal oculta su barra lateral, y el plan con ella. La franja y `/headway` siguen funcionando.
- Los textos siguen el idioma de tu sistema (`LC_ALL`, `LC_MESSAGES` o `LANG`).

## Proyecto

[Cambios](CHANGELOG.md) · [Versiones](https://github.com/itsfinidi/opencode-headway/releases) · [Incidencias](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Conversaciones](https://github.com/itsfinidi/opencode-headway/discussions) · [Colaborar](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · [Licencia MIT](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Actividad</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulso](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
