<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>エージェントの計画が一歩ずつ進む様子を見られます。</strong></p>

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
> **Headway には OpenCode Desktop 2.6.6 以降が、ターミナルでは OpenCode 2.6.6 以降が必要です。**

OpenCode Desktop と、ターミナルの OpenCode のための非公式プラグインです。入力欄の上のバーが、エージェントが今どのタスクで何をしているか、あなたの対応を待っているものがあるか、あとどれだけ残っているかを示します。メッセージを送ることも、許可に答えることもありません。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/ja/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop のサンプルセッション。入力欄の上のバーに、現在のタスク、実行中のコマンド、サブエージェント 1 件、4/6 が表示され、その下に 6 つの区切りがある。緑が 4 つ、青が 1 つ、灰色が 1 つ。右のパネルには同じタスクが大きく表示され、その下にサブエージェント、続いて残りのタスクと、完了したタスクが時間付きで並ぶ" src="docs/screenshots/ja/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="入力欄の上のバー：現在のタスク、実行中のコマンド、サブエージェント 1 件、4/6、6 つの区切り" src="docs/screenshots/ja/strip.png">

**バー**<br>
現在のタスク、エージェントの作業内容、タスクごとに 1 つの区切り。

</td>
<td width="50%">

<img width="400" alt="サイドパネル：現在のタスクとサブエージェント、続いて残りのタスクと、時間付きの完了したタスク" src="docs/screenshots/ja/plan.png">

**計画の全体**<br>
バーをクリックすると、残り、完了したもの、かかった時間が見られます。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="サブエージェントが琥珀色で示されたサイドパネル。ファイルを読む許可を待っている" src="docs/screenshots/ja/waiting.png">

**あなたの対応待ち**<br>
許可や質問は、答えるまで表示されます。サブエージェントのものも同じです。

</td>
<td width="50%">

<img width="400" alt="計画が完了したときのバー：所要時間、6/6、緑の区切り 6 つ" src="docs/screenshots/ja/done.png">

**どう終わったか**<br>
バーが消える前に完了とその所要時間。一時停止、またはエラーによる停止も。

</td>
</tr>
</table>

## インストール · v0.1.0

**すでに Headway を入れている場合：** npm で入れた場合は、代わりに `opencode plugin update opencode-headway` を実行します。GitHub から入れた場合やローカル版の場合は、先に削除してください。使用したコマンドの `add` を `remove` に置き換えて実行するか、`opencode.json(c)` からそのパスを削除します。

```sh
opencode plugin add opencode-headway
```

OpenCode Desktop に尋ねられたら有効にしてください。Headway に必要なのは、サーバーにある自分自身の部分を呼び出すことだけです。別のコンピューターのサーバーで作業する場合は、そこにもインストールしてください。

このリリースに固定する場合は、代わりに次を実行します。

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>ローカルフォルダー、ZIP、手動</strong></summary>

1. [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip) を移動しない場所に展開するか、リポジトリをクローンします。プラグインはビルド済みで、npm でのインストールは不要です。

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. そのフォルダーでインストーラーを実行します（Node.js 24 以降）。プレビューを確認して承認してください。

   ```sh
   node scripts/install.mjs
   ```

   ほかのプラグインとコメントを残し、2 つ目のコピーを追加することはなく、別の Headway の項目を置き換え、変更するファイルの隣に `.headway-backup-<date>` というコピーを保存します。

   **手動、または Node.js なしの場合：** `package.json` を含むフォルダーの絶対パスを、`~/.config/opencode/opencode.json` または `~/.config/opencode/opencode.jsonc` の `plugins` に追加します（`~` はホームフォルダーです）。既存の項目は残し、例のパスを自分のものに置き換えてください。

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. `opencode reload` を実行するか OpenCode を再起動し、OpenCode Desktop に尋ねられたらプラグインを有効にします。更新するときは、2 つのコピーを読み込まず、古いパスを置き換えてください。

</details>

<details>
<summary><strong>更新とアンインストール</strong></summary>

グローバルな項目 1 つで、すべてのウィンドウとターミナルに Headway が加わります。最新版にするには：

```sh
opencode plugin update opencode-headway
```

アンインストールするには、`update` の代わりに `remove` と書きます。ローカルのコピーの場合は、`opencode.json(c)` からそのパスを削除します。更新後、プラグインを有効にするか OpenCode Desktop がもう一度尋ねることがあります。

</details>

## 使い方

- **複数の手順がある作業を頼みます。** エージェントが計画を書き、バーが表示されます。
- **バーをクリック**するか `/headway` と入力すると、計画の全体が開閉します。
- **コマンドパレット**の **Headway: 計画を開く/閉じる** も同じ動作です。

<details>
<summary><strong>詳しいガイド：バー、計画、時間</strong></summary>

#### バー

セッションに計画があると表示されます。現在のタスクと、その横にエージェントの作業内容（実行中のコマンド、読んでいる、または編集しているファイル、検索しているもの）を示します。あなたの対応を待っているものがあれば琥珀色で知らせ、作業中のサブエージェントの数も表示します。区切りはタスクごとに 1 つで、完了は緑、現在は青、残りは灰色です。タスクが多すぎて見分けられない計画では、件数だけを表示します。エージェントが途中で止まると **一時停止中**、エラーが原因なら **エラーで停止しました** と表示されます。タスクが終わると、その区切りが満たされて光り、バーに少しの間タスク名が表示されます。OpenCode Desktop で動きを減らす設定にしていると、何も動きません。最後のタスクが終わって数秒後にバーは消え、完了した計画はサイドパネルに残ります。別のことを頼むと、未完了の計画は、エージェントが再開するか別の計画を書くまで、作業中は **前の計画** として残ります。

#### 計画の全体

OpenCode Desktop ではサイドパネルに開きます。最初に現在のタスク、その下に作業中のサブエージェントが、それぞれの作業内容や待っているものとともに並びます。続いて、残りを示す **このあと** と、各タスクの時間を示す **完了** があります。200 件を超えるタスクがあるプランでは、最初の 200 件を表示し、残りは件数だけを示します。Headway の一部が動作していないときは、最後の行にどの部分かが表示されるので、報告に使えます。

#### 各タスクの間に起きたこと

完了した各タスクの下に、その間に Headway が見たことを 1 行で示します。変更されたファイルの数、実行されたチェック（`npm test`、ビルド、リンターなど）とその結果です。失敗したチェックは琥珀色になります。最後の変更のあとに何も実行されていなければ、そう表示します。これは事実であって評価ではありません。タスクがきちんとできているかを判断するのはあなたです。`npm test | tail` のように終了コードが失われる場合は、ツールが出力した合計を読み取ります。はっきりしないときは、実行されたことだけを示します。サブエージェントの作業はその時点のタスクに含まれ、その旨が表示されます。その間にあなたやほかのプログラムが加えた変更も数えます。2 つのタスクが同時に進行中だった場合や、Headway がタスクの開始を見ていない場合、この行はありません。

#### 時間

タスクの時間は実際に経過した時間で、許可に答えるまでの時間も含みます。Headway がタスクの開始を見ていない場合や、作業が途中で止まった場合は表示しません。Headway が時間をでっち上げることはありません。

</details>

<details>
<summary><strong>エージェントに加えるもの</strong></summary>

OpenCode には `todowrite` というタスクリストがありますが、最初はオフで、頼まれなければモデルはあまり使いません。表示する計画ができるように、Headway は 2 つのことをします：

- OpenCode で `todowrite` がオフのときは追加します。オンのときは OpenCode のものが使われます。
- メインの会話に短い指示を加えます。3 つ以上の手順があれば計画から始め、タスクが終わるたびに更新する。簡単な質問では使わない。サブエージェントには渡しません。

決めるのはエージェントなので、計画を省いたり、2 つのタスクを一度に完了にしたりすることもあります。両方をオフにして、すでにある計画だけを見るには、`guide` を `false` にします：

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>2 つのリストが同時に表示される場合</strong></summary>

Headway は OpenCode が計画を重ねて表示しないようにするので、バーは 1 つだけです。OpenCode 自身の `todowrite` をオンにしている場合は、OpenCode もそのリストを表示します。ターミナルでは、`~/.config/opencode/cli.json` でサイドバーから隠せます：

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

OpenCode Desktop では、そのリストをオフにすると、現在のタスクを示す OpenCode の小さなラベルが消えます。その場合は Headway が自分のリストを追加します。ターミナルでは、Headway のリストを更新した手順を開くと「Cleared todos」と表示されますが、計画は残っています。

</details>

<details>
<summary><strong>Headway がしないこと</strong></summary>

- メッセージを送ること、許可に答えること、計画を変えることはありません。エージェントに加えるものは上に書いたとおりで、オフにできます。
- エージェントが完了と言っていないタスクを、完了と示すことはありません。
- 接続するのはセッション自身のサーバーだけで、タスクやメッセージをどこにも保存しません。
- コマンドは `npm test` のように名前だけ、アドレスはサイトだけを表示します。残りの部分には鍵が含まれることがあるためです。

</details>

<details>
<summary><strong>互換性、制限、確認した内容</strong></summary>

Linux で OpenCode Desktop 2.7.0 とターミナルの OpenCode 2.7.0 を、画面なし、使い捨てのプロファイル、模擬モデルで確認しました。エージェント作業中のバーと計画、サブエージェントの許可、一時停止、エラー、コンパクション、60 タスクの計画、2,000 件のメッセージの会話、セッションの素早い切り替え、停止して復帰するサーバー、ライトとダークのテーマです。操作は模擬です。

未確認：長期の日常利用、有料モデル、Windows、macOS、別のコンピューターのサーバー、スクリーンリーダー。Windows と macOS では自動テストだけを実行しています。

OpenCode は、サブエージェントがどのタスクのために働いているかを示しません。Headway は現在のタスクの下に表示します。OpenCode が会話をコンパクションし、その後に再起動すると、エージェントが更新するまで計画は表示されません。

OpenCode のプラグインの仕組みはまだ実験的です。OpenCode の更新後に Headway の一部が動かなくなることがあります。その部分は隠れ、OpenCode は動き続けます。表示言語は英語、スペイン語、フランス語、ドイツ語、イタリア語、ポルトガル語（ブラジル）、簡体字中国語、日本語、韓国語です。ほかの言語のガイドと文言は、母語話者の確認を受けずに翻訳しました。修正を歓迎します。

</details>

## ターミナルで

OpenCode のターミナルでも同じものが見られます。入力欄の上のバーと、サイドバーの計画の全体です。上のインストールに含まれています。

<img width="100%" alt="OpenCode のターミナルでの同じサンプルセッション：入力欄の上のバーと、右のサイドバーの計画" src="docs/screenshots/ja/terminal.png">

- バーを**クリック**するか `/headway` と入力すると、計画が専用のパネルに開きます。もう一度行うと閉じます。
- **Ctrl+P** に **Headway: 計画を開く/閉じる** が表示されます。
- 120 列以下では、ターミナルがサイドバーを隠し、計画も一緒に隠れます。バーと `/headway` はそのまま使えます。
- 文言はシステムの言語（`LC_ALL`、`LC_MESSAGES`、`LANG`）に従います。

## プロジェクト

[変更履歴](CHANGELOG.md) · [リリース](https://github.com/itsfinidi/opencode-headway/releases) · [Issues](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [ディスカッション](https://github.com/itsfinidi/opencode-headway/discussions) · [貢献](CONTRIBUTING.md) · [セキュリティ](SECURITY.md) · [MIT ライセンス](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>アクティビティ</strong></summary>

[コミット](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
