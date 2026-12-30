<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>에이전트의 계획이 한 단계씩 나아가는 모습을 지켜보세요.</strong></p>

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
> **Headway에는 OpenCode Desktop 2.6.6 이상이, 터미널에서는 OpenCode 2.6.6 이상이 필요합니다.**

OpenCode Desktop과 터미널의 OpenCode를 위한 비공식 플러그인입니다. 입력란 위의 막대가 에이전트가 어떤 작업을 하고 있는지, 지금 무엇을 하는지, 응답을 기다리는 것이 있는지, 얼마나 남았는지 알려 줍니다. 메시지를 보내거나 권한 요청에 답하는 일은 없습니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/ko/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop의 예시 세션. 입력란 위의 막대에 현재 작업, 실행 중인 명령, 서브에이전트 1개, 4/6이 표시되고 그 아래에 여섯 칸이 있다. 초록 네 칸, 파랑 한 칸, 회색 한 칸이다. 오른쪽 패널에는 같은 작업이 크게 표시되고 그 아래에 서브에이전트, 이어서 남은 작업과 완료된 작업이 시간과 함께 나온다" src="docs/screenshots/ko/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="입력란 위의 막대: 현재 작업, 실행 중인 명령, 서브에이전트 1개, 4/6, 여섯 칸" src="docs/screenshots/ko/strip.png">

**막대**<br>
현재 작업, 에이전트가 하는 일, 그리고 작업마다 한 칸.

</td>
<td width="50%">

<img width="400" alt="사이드 패널: 현재 작업과 서브에이전트, 이어서 남은 작업과 시간이 표시된 완료된 작업" src="docs/screenshots/ko/plan.png">

**전체 계획**<br>
막대를 클릭하면 남은 것, 끝난 것, 걸린 시간을 볼 수 있습니다.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="서브에이전트가 호박색으로 표시된 사이드 패널: 파일을 읽을 권한을 기다리고 있다" src="docs/screenshots/ko/waiting.png">

**응답을 기다리는 중**<br>
권한 요청이나 질문은 답할 때까지 표시됩니다. 서브에이전트의 것도 마찬가지입니다.

</td>
<td width="50%">

<img width="400" alt="계획이 완료된 막대: 소요 시간, 6/6, 초록 여섯 칸" src="docs/screenshots/ko/done.png">

**어떻게 끝났는지**<br>
막대가 사라지기 전에 완료와 소요 시간. 일시 중지, 또는 오류로 인한 중단도.

</td>
</tr>
</table>

## 설치 · v0.1.0

**이미 Headway를 쓰고 있나요?** npm으로 설치했다면 대신 `opencode plugin update opencode-headway`를 실행하세요. GitHub에서 설치했거나 로컬 사본이라면 먼저 제거하세요. 사용한 명령에서 `add`를 `remove`로 바꿔 실행하거나, `opencode.json(c)`에서 그 경로를 지우면 됩니다.

```sh
opencode plugin add opencode-headway
```

OpenCode Desktop이 물으면 활성화하세요. Headway에 필요한 것은 서버에 있는 자신의 부분을 호출하는 것뿐입니다. 다른 컴퓨터의 서버로 작업한다면 그곳에도 설치하세요.

또는 이 릴리스로 고정하려면:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>로컬 폴더, ZIP 또는 직접 설치</strong></summary>

1. [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip)을 옮기지 않을 폴더에 풀거나 저장소를 클론하세요. 플러그인은 이미 빌드되어 있어 npm 설치가 필요 없습니다.

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. 그 폴더에서 설치 프로그램을 실행하세요(Node.js 24 이상). 미리보기를 확인하고 승인하세요.

   ```sh
   node scripts/install.mjs
   ```

   다른 플러그인과 주석을 그대로 두고, 두 번째 사본을 추가하지 않으며, 다른 Headway 항목을 대체하고, 변경하는 파일 옆에 `.headway-backup-<date>` 사본을 저장합니다.

   **직접 설치하거나 Node.js가 없는 경우:** `package.json`이 있는 폴더의 절대 경로를 `~/.config/opencode/opencode.json` 또는 `~/.config/opencode/opencode.jsonc`의 `plugins`에 추가하세요(`~`는 홈 폴더입니다). 기존 항목은 유지하고 예시 경로를 자신의 경로로 바꾸세요.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. `opencode reload`를 실행하거나 OpenCode를 다시 시작하고, OpenCode Desktop이 물으면 플러그인을 활성화하세요. 업그레이드할 때는 사본 두 개를 불러오지 말고 이전 경로를 바꾸세요.

</details>

<details>
<summary><strong>업데이트 또는 제거</strong></summary>

전역 항목 하나로 모든 창과 모든 터미널에 Headway가 추가됩니다. 최신 버전으로 바꾸려면:

```sh
opencode plugin update opencode-headway
```

제거하려면 `update` 대신 `remove`를 쓰세요. 로컬 사본이라면 `opencode.json(c)`에서 그 경로를 지우세요. 업데이트 후 OpenCode Desktop이 플러그인을 활성화할지 다시 물을 수 있습니다.

</details>

## 사용

- **여러 단계가 필요한 일을 요청하세요.** 에이전트가 계획을 쓰면 막대가 나타납니다.
- **막대를 클릭**하거나 `/headway`를 입력하면 전체 계획이 열리거나 닫힙니다.
- **명령 팔레트**의 **Headway: 계획 열기 또는 닫기** 명령도 같은 일을 합니다.

<details>
<summary><strong>전체 가이드: 막대, 계획, 시간</strong></summary>

#### 막대

세션에 계획이 있으면 나타납니다. 현재 작업과 그 옆에 에이전트가 하는 일, 곧 실행하는 명령, 읽거나 편집하는 파일, 검색하는 내용을 보여 줍니다. 응답을 기다리는 것이 있으면 호박색으로 알리고, 작업 중인 서브에이전트 수도 표시합니다. 작업마다 한 칸이 있습니다. 완료된 것은 초록, 현재 작업은 파랑, 나머지는 회색입니다. 작업이 너무 많아 구분할 수 없는 계획은 개수만 표시합니다. 에이전트가 도중에 멈추면 **일시 중지됨**, 오류 때문이라면 **오류로 중단됨** 문구가 나옵니다. 작업이 끝나면 그 칸이 채워지며 빛나고, 막대에 작업 이름이 잠시 표시됩니다. OpenCode Desktop에서 동작 줄이기를 켜면 아무것도 움직이지 않습니다. 마지막 작업이 끝나고 몇 초 뒤 막대는 사라지고, 완료된 계획은 사이드 패널에 남습니다. 다른 일을 요청하면 끝나지 않은 계획은 에이전트가 일하는 동안, 그 계획을 다시 이어 가거나 새 계획을 쓸 때까지 **이전 계획** 상태로 남습니다.

#### 전체 계획

OpenCode Desktop에서는 사이드 패널에 열립니다. 먼저 현재 작업이 나오고, 그 아래에 작업 중인 서브에이전트가 각자 하는 일이나 기다리는 것과 함께 나옵니다. 이어서 남은 작업이 있는 **다음** 항목과 작업마다 걸린 시간이 있는 **완료** 항목이 나옵니다. 작업이 200개를 넘는 계획은 처음 200개를 보여 주고 나머지는 개수만 표시합니다. Headway의 일부가 작동하지 않으면 마지막 줄에 어느 부분인지 나오므로 신고할 때 쓸 수 있습니다.

#### 각 작업 동안 일어난 일

완료된 각 작업 아래에는 그동안 Headway가 본 내용이 한 줄로 나옵니다. 바뀐 파일 수, 실행된 검사(`npm test`, 빌드, 린터)와 그 결과입니다. 실패한 검사는 호박색으로 표시됩니다. 마지막 변경 후 아무것도 실행하지 않았다면 그렇게 알려 줍니다. 이것은 사실일 뿐 평가가 아닙니다. 작업이 잘되었는지는 직접 판단하세요. `npm test | tail`처럼 종료 코드가 사라지면 Headway는 도구가 출력한 합계를 읽고, 확실하지 않으면 실행했다고만 표시합니다. 서브에이전트가 한 일은 그 시점의 작업에 포함되며, 그 사실도 표시됩니다. 그동안 사용자나 다른 프로그램이 바꾼 것도 함께 셉니다. 두 작업이 동시에 진행 중이었거나 Headway가 작업의 시작을 보지 못했다면 이 줄은 나오지 않습니다.

#### 시간

작업 시간은 실제로 흐른 시간이며, 권한 요청에 답하는 데 걸린 시간도 포함합니다. Headway가 작업의 시작을 보지 못했거나 작업이 도중에 멈췄다면 표시하지 않습니다. Headway는 시간을 지어내지 않습니다.

</details>

<details>
<summary><strong>에이전트에 추가하는 것</strong></summary>

OpenCode에는 `todowrite`라는 작업 목록이 있지만 처음에는 꺼져 있고, 요청하지 않으면 모델이 잘 쓰지 않습니다. 보여 줄 계획이 있도록 Headway는 두 가지를 합니다:

- OpenCode에서 `todowrite`가 꺼져 있으면 추가합니다. 켜져 있으면 OpenCode의 것을 사용합니다.
- 주 대화에 짧은 지시를 추가합니다. 세 단계 이상이면 계획부터 세우고 작업이 끝날 때마다 업데이트하며, 간단한 질문에는 쓰지 말라는 내용입니다. 서브에이전트에는 전달되지 않습니다.

결정은 에이전트가 하므로 가끔 계획을 건너뛰거나 두 작업을 한꺼번에 끝낼 수 있습니다. 두 가지를 모두 끄고 이미 있는 계획만 보려면 `guide`를 `false`로 설정하세요:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>목록이 두 개 보일 때</strong></summary>

Headway는 OpenCode가 계획을 반복해서 보여 주지 않게 하므로 막대는 하나만 보입니다. OpenCode 자체의 `todowrite`를 켜 두었다면 OpenCode도 그 목록을 보여 줍니다. 터미널에서는 `~/.config/opencode/cli.json`에서 사이드바에 나오지 않게 숨길 수 있습니다:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

OpenCode Desktop에서는 그 목록을 끄면 현재 작업을 보여 주는 OpenCode의 작은 표시가 사라집니다. 그러면 Headway가 자기 목록을 추가합니다. 터미널에서 Headway 목록이 업데이트된 단계를 열면 “Cleared todos”라고 나오지만 계획은 그대로 있습니다.

</details>

<details>
<summary><strong>Headway가 하지 않는 일</strong></summary>

- 메시지를 보내거나 권한 요청에 답하거나 계획을 바꾸지 않습니다. 에이전트에 추가하는 것은 위에 있으며 끌 수 있습니다.
- 에이전트가 끝났다고 하지 않은 작업을 끝났다고 표시하지 않습니다.
- 세션 자체의 서버에만 연결하며 작업이나 메시지를 어디에도 저장하지 않습니다.
- 명령은 `npm test`처럼 이름만, 주소는 사이트만 보여 줍니다. 나머지 부분에는 키가 들어 있을 수 있습니다.

</details>

<details>
<summary><strong>호환성, 한계, 확인한 내용</strong></summary>

Linux에서 OpenCode Desktop 2.7.0과 터미널의 OpenCode 2.7.0을 화면 없이, 일회용 프로필과 모의 모델로 확인했습니다. 에이전트가 일하는 동안의 막대와 계획, 서브에이전트의 권한 요청, 일시 중지, 오류, 압축, 작업 60개짜리 계획, 메시지 2,000개짜리 대화, 빠른 세션 전환, 멈췄다가 돌아오는 서버, 밝은 테마와 어두운 테마입니다. 조작은 모의로 했습니다.

확인하지 않은 것: 장기간의 일상 사용, 유료 모델, Windows, macOS, 다른 컴퓨터의 서버, 화면 낭독기. Windows와 macOS에서는 자동 테스트만 실행합니다.

OpenCode는 서브에이전트가 어떤 작업을 위해 일하는지 알려 주지 않습니다. Headway는 현재 작업 아래에 표시합니다. OpenCode가 대화를 압축한 뒤 다시 시작되면 에이전트가 업데이트할 때까지 계획이 보이지 않습니다.

OpenCode의 플러그인 인터페이스는 아직 실험적입니다. OpenCode를 업데이트한 뒤 Headway의 일부가 작동하지 않을 수 있습니다. 그 부분은 숨겨지고 OpenCode는 계속 동작합니다. 인터페이스는 영어, 스페인어, 프랑스어, 독일어, 이탈리아어, 포르투갈어(브라질), 중국어 간체, 일본어, 한국어로 제공됩니다. 다른 언어의 가이드와 문구는 원어민의 검토 없이 번역했습니다. 수정 제안을 환영합니다.

</details>

## 터미널에서

OpenCode의 터미널에서도 똑같이 보입니다. 입력란 위의 막대와 사이드바의 전체 계획입니다. 위의 설치에 포함되어 있습니다.

<img width="100%" alt="OpenCode 터미널의 같은 예시 세션: 입력란 위의 막대와 오른쪽 사이드바의 계획" src="docs/screenshots/ko/terminal.png">

- 막대를 **클릭**하거나 `/headway`를 입력하면 계획이 별도 패널에 열리고, 다시 하면 닫힙니다.
- **Ctrl+P** 목록에 **Headway: 계획 열기 또는 닫기** 명령이 있습니다.
- 120열 이하에서는 터미널이 사이드바를 숨기고 계획도 함께 숨깁니다. 막대와 `/headway`는 계속 작동합니다.
- 문구는 시스템의 언어(`LC_ALL`, `LC_MESSAGES` 또는 `LANG`)를 따릅니다.

## 프로젝트

[변경 기록](CHANGELOG.md) · [릴리스](https://github.com/itsfinidi/opencode-headway/releases) · [이슈](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [토론](https://github.com/itsfinidi/opencode-headway/discussions) · [기여하기](CONTRIBUTING.md) · [보안](SECURITY.md) · [MIT 라이선스](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>활동</strong></summary>

[커밋](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
