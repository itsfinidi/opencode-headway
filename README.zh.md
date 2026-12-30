<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>看着智能体的计划一步步推进，随时掌握进度。</strong></p>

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
> **Headway 需要 OpenCode Desktop 2.6.6 或更高版本；在终端中需要 OpenCode 2.6.6 或更高版本。**

一个非官方插件，适用于 OpenCode Desktop，也适用于终端中的 OpenCode：输入框上方的进度条会告诉你智能体正在做哪个任务、此刻在做什么、是否有事等你处理，以及还剩多少。它从不发送消息，也不会替你回应权限请求。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/zh/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop 中的示例会话。输入框上方的进度条显示当前任务、正在运行的命令、一个子智能体和 4/6，下面有六段：四段绿色、一段蓝色、一段灰色。右侧面板用大字显示同一任务，下面是它的子智能体，然后是接下来的任务和已完成的任务及用时" src="docs/screenshots/zh/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="输入框上方的进度条：当前任务、正在运行的命令、一个子智能体、4/6 和六段进度" src="docs/screenshots/zh/strip.png">

**进度条**<br>
当前任务、智能体正在做的事，每个任务对应一段。

</td>
<td width="50%">

<img width="400" alt="侧边面板：当前任务及其子智能体，然后是接下来的任务和已完成的任务及用时" src="docs/screenshots/zh/plan.png">

**完整计划**<br>
点击进度条，查看还剩什么、完成了什么以及用了多久。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="侧边面板中子智能体以琥珀色标出：它在等待读取文件的权限" src="docs/screenshots/zh/waiting.png">

**等你处理**<br>
权限请求或提问会一直标出，直到你回应，子智能体的也一样。

</td>
<td width="50%">

<img width="400" alt="计划已完成时的进度条：用时、6/6 和六段绿色" src="docs/screenshots/zh/done.png">

**结果如何**<br>
进度条消失前显示已完成及用时；已暂停，或因错误而停止。

</td>
</tr>
</table>

## 安装 · v0.1.0

**已经装过 Headway？** 通过 npm 安装的，改为运行 `opencode plugin update opencode-headway`。从 GitHub 安装的或本地副本，请先移除：把之前所用命令中的 `add` 换成 `remove` 再运行，或从 `opencode.json(c)` 中删除其路径。

```sh
opencode plugin add opencode-headway
```

OpenCode Desktop 询问时请启用它：Headway 只需要调用它自己在服务器上的部分，别无其他。如果你使用另一台电脑上的服务器，请在那里也安装它。

如要固定到此版本，可改用：

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>本地文件夹、ZIP 或手动安装</strong></summary>

1. 将 [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip) 解压到一个固定的文件夹，或克隆仓库。插件已构建好，无需用 npm 安装任何东西。

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. 在该文件夹中运行安装程序（Node.js 24 或更高版本）。查看预览并确认。

   ```sh
   node scripts/install.mjs
   ```

   它会保留你的其他插件和注释，绝不添加第二份副本，会替换其他 Headway 条目，并在所修改的文件旁保存一份 `.headway-backup-<date>` 备份。

   **手动安装，或没有 Node.js：** 将包含 `package.json` 的文件夹的绝对路径添加到 `~/.config/opencode/opencode.json` 或 `~/.config/opencode/opencode.jsonc` 的 `plugins` 中（`~` 是你的主目录）。保留已有条目，并将示例路径换成你自己的。

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. 运行 `opencode reload` 或重启 OpenCode，并在 OpenCode Desktop 询问时启用插件。升级时请替换旧路径，不要同时加载两份副本。

</details>

<details>
<summary><strong>更新或卸载</strong></summary>

一个全局条目就会把 Headway 加到每个窗口和每个终端。更新到最新版本：

```sh
opencode plugin update opencode-headway
```

要卸载，请把 `update` 换成 `remove`；如果是本地副本，请从 `opencode.json(c)` 中删除它的路径。更新后，OpenCode Desktop 可能会再次询问是否启用插件。

</details>

## 使用

- **提出一个需要多个步骤的请求。** 智能体会写出计划，进度条随即出现。
- **点击进度条**，或输入 `/headway`，即可打开或关闭完整计划。
- **命令面板**中有 **Headway：打开或关闭计划**，作用相同。

<details>
<summary><strong>完整指南：进度条、计划和用时</strong></summary>

#### 进度条

会话有计划时，它就会出现。它显示当前任务，旁边是智能体正在做的事：运行的命令、读取或编辑的文件、搜索的内容。有事等你处理时，会以琥珀色提示；它还会显示正在工作的子智能体数量。每个任务对应一段：完成的为绿色，当前的为蓝色，其余为灰色；任务太多而无法分辨时，只显示数量。如果智能体中途停下，会显示 **已暂停**；如果是错误所致，则显示 **因错误而停止**。任务完成时，对应的一段会填满并发光，进度条会短暂显示该任务的名称；在 OpenCode Desktop 中开启减少动态效果后，不会有任何动画。最后一个任务完成几秒后，进度条会消失，已完成的计划仍保留在侧边面板中。当你提出别的请求时，未完成的计划在智能体工作期间显示为 **之前的计划**，直到它继续该计划或写出新计划。

#### 完整计划

在 OpenCode Desktop 中，它在侧边面板中打开。最上面是当前任务，下面是正在工作的子智能体，以及各自在做什么或在等什么。然后是 **接下来**，即剩余的任务，以及 **已完成**，附有每个任务的用时。超过 200 个任务的计划只显示前 200 个，其余只计数。如果 Headway 的某一部分无法工作，最后几行会说明是哪一部分，方便你反馈。

#### 每个任务期间发生了什么

每个已完成的任务下方有一行，说明 Headway 在此期间看到的情况：更改了多少个文件，运行了哪些检查（`npm test`、构建、linter）以及结果如何。失败的检查显示为琥珀色。如果最后一次更改后没有运行任何命令，也会说明。这些是事实，而不是评判：任务是否完成得好由你判断。当退出码丢失时，例如 `npm test | tail`，Headway 会读取工具输出的总计；如有疑问，只说明它已运行。子智能体所做的事计入当时的任务，并会在该行注明。你或其他程序在此期间所做的更改也计算在内。如果同时有两个任务在进行，或者 Headway 没有看到任务开始，则不显示该行。

#### 用时

任务的用时是实际经过的时间，包括你回应权限请求的时间。如果 Headway 没有看到任务开始，或工作中途停下，就不显示用时：Headway 从不编造时间。

</details>

<details>
<summary><strong>它为智能体添加了什么</strong></summary>

OpenCode 有一个任务列表 `todowrite`，但默认关闭，而且没有要求时模型很少使用它。为了有计划可以显示，Headway 做两件事：

- OpenCode 关闭了 `todowrite` 时，由 Headway 添加；已开启时，使用 OpenCode 自己的。
- 在主对话中添加一条简短说明：有三个或更多步骤时，先写计划，并在每个任务完成后更新；简单的问题则不需要。子智能体不会收到这条说明。

决定权在智能体，所以它偶尔可能跳过计划，或一次完成两个任务。要关闭这两项，只查看已有的计划，请将 `guide` 设为 `false`：

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>同时出现两个列表</strong></summary>

Headway 会避免 OpenCode 重复显示计划，所以你只会看到一个进度条。如果你开启了 OpenCode 自己的 `todowrite`，OpenCode 也会显示那个列表。在终端中，你可以在 `~/.config/opencode/cli.json` 里把它从侧边栏隐藏：

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

在 OpenCode Desktop 中，关闭那个列表后，它自带的当前任务小标签就会消失：此时 Headway 会添加自己的列表。在终端中，展开更新 Headway 列表的步骤时会显示“Cleared todos”：计划仍然在。

</details>

<details>
<summary><strong>Headway 不做什么</strong></summary>

- 它从不发送消息、回应权限请求或更改计划。它为智能体添加的内容见上文，你可以将其关闭。
- 智能体没有说完成的任务，它绝不会说已完成。
- 它只连接会话自己的服务器，不会在任何地方保存任务或消息。
- 对于命令，它只显示名称，例如 `npm test`；对于网址，只显示站点：其余部分可能含有密钥。

</details>

<details>
<summary><strong>兼容性、限制与检查情况</strong></summary>

已在 Linux 上用 OpenCode Desktop 2.7.0 和终端中的 OpenCode 2.7.0 检查，以无界面方式在一次性配置中运行，并使用模拟模型：智能体工作时的进度条和计划、子智能体的权限请求、暂停、错误、压缩、60 个任务的计划、2,000 条消息的对话、快速切换会话、服务器停止后恢复，以及浅色和深色主题。操作均为模拟。

未检查：长期日常使用、付费模型、Windows、macOS、另一台电脑上的服务器和屏幕阅读器。在 Windows 和 macOS 上只运行自动测试。

OpenCode 不会说明子智能体在为哪个任务工作：Headway 将它们显示在当前任务下面。如果 OpenCode 压缩了对话，之后又重启，计划会隐藏，直到智能体更新它。

OpenCode 的插件接口仍是实验性的。OpenCode 更新后，Headway 的某一部分可能停止工作：该部分会隐藏，OpenCode 继续运行。界面提供英语、西班牙语、法语、德语、意大利语、葡萄牙语（巴西）、简体中文、日语和韩语。其他语言的指南和文字未经母语者审校；欢迎指正。

</details>

## 在终端中

OpenCode 的终端显示同样的内容：输入框上方的进度条，以及侧边栏中的完整计划。上面的安装步骤已包含终端部分。

<img width="100%" alt="OpenCode 终端中的同一示例会话：输入框上方的进度条，以及右侧侧边栏中的计划" src="docs/screenshots/zh/terminal.png">

- **点击**进度条，或输入 `/headway`，即可在单独的面板中打开计划；再做一次即可关闭。
- **Ctrl+P** 会列出 **Headway：打开或关闭计划**。
- 终端宽度为 120 列或更窄时，会隐藏侧边栏，计划也随之隐藏。进度条和 `/headway` 仍然可用。
- 文字使用系统设置的语言（`LC_ALL`、`LC_MESSAGES` 或 `LANG`）。

## 项目

[更新日志](CHANGELOG.md) · [版本](https://github.com/itsfinidi/opencode-headway/releases) · [问题反馈](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [讨论](https://github.com/itsfinidi/opencode-headway/discussions) · [参与贡献](CONTRIBUTING.md) · [安全](SECURITY.md) · [MIT 许可证](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>动态</strong></summary>

[提交记录](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
