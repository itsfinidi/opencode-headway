<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Sieh zu, wie der Plan deines Agenten vorankommt, Schritt für Schritt.</strong></p>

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
> **Headway braucht OpenCode Desktop 2.6.6 oder neuer und im Terminal OpenCode 2.6.6 oder neuer.**

Ein inoffizielles Plugin für OpenCode Desktop und auch für OpenCode im Terminal: Ein Streifen über dem Eingabefeld sagt, an welcher Aufgabe der Agent sitzt, was er gerade tut, ob etwas auf dich wartet und wie viel noch fehlt. Es sendet nie Nachrichten und beantwortet keine Berechtigungen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/de/hero-dark.png">
  <img width="100%" alt="Eine Beispielsitzung in OpenCode Desktop. Über dem Eingabefeld zeigt der Streifen die aktuelle Aufgabe, den laufenden Befehl, einen Unteragenten und 4 von 6, darunter sechs Abschnitte: vier grüne, ein blauer und ein grauer. Das Seitenfenster rechts zeigt dieselbe Aufgabe groß, mit ihrem Unteragenten darunter, dann das Kommende und das Erledigte mit Zeiten" src="docs/screenshots/de/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="Der Streifen über dem Eingabefeld: die aktuelle Aufgabe, der laufende Befehl, ein Unteragent, 4 von 6 und sechs Abschnitte" src="docs/screenshots/de/strip.png">

**Der Streifen**<br>
Die aktuelle Aufgabe, was der Agent tut, und ein Abschnitt pro Aufgabe.

</td>
<td width="50%">

<img width="400" alt="Das Seitenfenster: die aktuelle Aufgabe mit ihrem Unteragenten, dann das Kommende und das Erledigte mit Zeiten" src="docs/screenshots/de/plan.png">

**Der ganze Plan**<br>
Klicke auf den Streifen: was noch kommt, was erledigt ist und wie lange es gedauert hat.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Das Seitenfenster mit dem Unteragenten in Bernstein: Er wartet auf die Berechtigung, eine Datei zu lesen" src="docs/screenshots/de/waiting.png">

**Wartet auf dich**<br>
Eine Berechtigung oder Frage bleibt markiert, bis du antwortest, auch die eines Unteragenten.

</td>
<td width="50%">

<img width="400" alt="Der Streifen mit dem abgeschlossenen Plan: die Dauer, 6 von 6 und sechs grüne Abschnitte" src="docs/screenshots/de/done.png">

**Wie es ausging**<br>
Abgeschlossen und in welcher Zeit, bevor der Streifen verschwindet; pausiert oder durch einen Fehler angehalten.

</td>
</tr>
</table>

## Installation · v0.1.0

**Headway schon installiert?** Bei npm genügt `opencode plugin update opencode-headway`. Bei einem GitHub-Eintrag entferne es zuerst mit dem verwendeten Befehl und `remove` statt `add`, bei einer lokalen Kopie ihren Pfad aus `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Aktiviere es, wenn OpenCode Desktop fragt: Headway muss seinen eigenen Teil auf dem Server aufrufen, sonst nichts. Wenn du mit einem Server auf einem anderen Computer arbeitest, installiere es auch dort.

Oder, um genau diese Version festzulegen:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>Lokaler Ordner, ZIP oder von Hand</strong></summary>

1. Entpacke das [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip) in einen dauerhaften Ordner oder klone das Repository. Das Plugin ist fertig gebaut; eine npm-Installation ist nicht nötig.

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. Starte in diesem Ordner das Installationsprogramm (Node.js 24 oder neuer). Prüfe die Vorschau und bestätige.

   ```sh
   node scripts/install.mjs
   ```

   Es behält deine anderen Plugins und Kommentare, fügt nie eine zweite Kopie hinzu, ersetzt einen anderen Headway-Eintrag und speichert eine Kopie `.headway-backup-<date>` neben der geänderten Datei.

   **Von Hand oder ohne Node.js:** Trage den absoluten Pfad des Ordners mit `package.json` unter `plugins` in `~/.config/opencode/opencode.json` oder `~/.config/opencode/opencode.jsonc` ein (`~` ist dein Benutzerordner). Behalte vorhandene Einträge. Ersetze den Beispielpfad durch deinen.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Führe `opencode reload` aus oder starte OpenCode neu, und aktiviere das Plugin, wenn OpenCode Desktop fragt. Ersetze beim Aktualisieren den alten Pfad, statt zwei Kopien zu laden.

</details>

<details>
<summary><strong>Aktualisieren oder deinstallieren</strong></summary>

Ein einziger globaler Eintrag bringt Headway in jedes Fenster und jedes Terminal. So kommst du auf den neuesten Stand:

```sh
opencode plugin update opencode-headway
```

Zum Deinstallieren schreibe `remove` statt `update`; bei einer lokalen Kopie entferne ihren Pfad aus `opencode.json(c)`. Nach einer Aktualisierung fragt OpenCode Desktop eventuell noch einmal, ob das Plugin aktiviert werden soll.

</details>

## Verwendung

- **Bitte um etwas mit mehreren Schritten.** Der Agent schreibt seinen Plan, und der Streifen erscheint.
- **Klicke auf den Streifen** oder tippe `/headway`, um den ganzen Plan zu öffnen oder zu schließen.
- **Die Befehlspalette** enthält **Headway: Plan öffnen oder schließen**, das dasselbe tut.

<details>
<summary><strong>Ausführliche Anleitung: Streifen, Plan und Zeiten</strong></summary>

#### Der Streifen

Er erscheint, wenn die Sitzung einen Plan hat. Er zeigt die aktuelle Aufgabe und daneben, was der Agent tut: den Befehl, den er ausführt, die Datei, die er liest oder bearbeitet, wonach er sucht. Wartet etwas auf dich, sagt er es in Bernstein, und er zählt die arbeitenden Unteragenten. Es gibt einen Abschnitt pro Aufgabe: grün, wenn sie erledigt ist, blau für die aktuelle und grau für die übrigen; ein Plan mit zu vielen Aufgaben, um sie zu unterscheiden, zeigt nur die Zahl. Hält der Agent mittendrin an, steht dort **Pausiert** oder **Durch einen Fehler angehalten**, wenn das der Grund war. Ist eine Aufgabe erledigt, füllt sich ihr Abschnitt und leuchtet, während der Streifen sie kurz nennt; mit reduzierter Bewegung in OpenCode Desktop bewegt sich nichts. Ein paar Sekunden nach der letzten verschwindet der Streifen, und der abgeschlossene Plan bleibt im Seitenfenster. Bittest du um etwas anderes, bleibt ein unfertiger Plan als **Vorheriger Plan**, solange der Agent arbeitet, bis er ihn wieder aufnimmt oder einen neuen schreibt.

#### Der ganze Plan

In OpenCode Desktop öffnet er sich im Seitenfenster. Zuerst kommt die aktuelle Aufgabe, darunter die arbeitenden Unteragenten, jeweils mit dem, was sie tun oder worauf sie warten. Dann folgen **Als Nächstes** mit dem, was noch fehlt, und **Erledigt** mit der Dauer jeder Aufgabe. Ein Plan mit mehr als 200 Aufgaben zeigt die ersten 200 und zählt die übrigen. Funktioniert ein Teil von Headway nicht, sagen die letzten Zeilen, welcher, damit du es melden kannst.

#### Was während jeder Aufgabe geschah

Unter jeder erledigten Aufgabe sagt eine Zeile, was Headway währenddessen gesehen hat: wie viele Dateien sich geändert haben, welche Prüfungen liefen (`npm test`, ein Build, ein Linter) und wie sie ausgingen. Eine fehlgeschlagene Prüfung ist bernsteinfarben. Wurde nach der letzten Änderung nichts ausgeführt, steht das da. Das sind Tatsachen, kein Urteil: Ob die Aufgabe gut gelöst ist, entscheidest du. Geht der Exit-Code verloren, wie bei `npm test | tail`, liest Headway die Summe, die das Werkzeug ausgibt; im Zweifel sagt es nur, dass die Prüfung lief. Was ein Unteragent tut, zählt zur Aufgabe dieses Moments, und die Zeile sagt es. Was du oder ein anderes Programm währenddessen ändert, zählt mit. Es gibt keine Zeile, wenn zwei Aufgaben zugleich in Arbeit waren oder Headway den Anfang der Aufgabe nicht gesehen hat.

#### Zeiten

Die Zeit einer Aufgabe ist die verstrichene Zeit, deine Antworten auf Berechtigungen eingeschlossen. Sie fehlt, wenn Headway den Beginn der Aufgabe nicht gesehen hat oder die Arbeit mittendrin anhielt: Headway erfindet nie eine Zeit.

</details>

<details>
<summary><strong>Was es dem Agenten hinzufügt</strong></summary>

OpenCode hat eine Aufgabenliste, `todowrite`, aber sie ist anfangs ausgeschaltet, und Modelle nutzen sie ungefragt selten. Damit es einen Plan zu zeigen gibt, tut Headway zwei Dinge:

- Es fügt `todowrite` hinzu, wenn es in OpenCode ausgeschaltet ist. Ist es eingeschaltet, wird das von OpenCode verwendet.
- Es fügt der Hauptunterhaltung eine kurze Anweisung hinzu: ab drei Schritten mit einem Plan beginnen und ihn nach jeder Aufgabe aktualisieren; bei einfachen Fragen nicht. Unteragenten bekommen sie nicht.

Der Agent entscheidet, daher kann er den Plan gelegentlich auslassen oder zwei Aufgaben auf einmal abschließen. Um beides auszuschalten und nur vorhandene Pläne zu sehen, setze `guide` auf `false`:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Zwei Listen zugleich</strong></summary>

Headway verhindert, dass OpenCode den Plan wiederholt: Du siehst nur eine Leiste. Hast du das eigene `todowrite` von OpenCode eingeschaltet, zeigt OpenCode auch diese Liste. Im Terminal kannst du sie in der Seitenleiste ausblenden, in `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

In OpenCode Desktop verschwindet sein kleines Etikett mit der aktuellen Aufgabe, wenn du diese Liste ausschaltest: Headway fügt dann seine eigene hinzu. Im Terminal steht bei einem Schritt, in dem die Liste von Headway aktualisiert wird, „Cleared todos“, wenn du ihn öffnest: Der Plan ist weiterhin da.

</details>

<details>
<summary><strong>Was Headway nicht tut</strong></summary>

- Es sendet nie Nachrichten, beantwortet keine Berechtigungen und ändert den Plan nicht. Was es dem Agenten hinzufügt, steht oben, und du kannst es ausschalten.
- Es nennt eine Aufgabe nie erledigt, wenn der Agent das nicht getan hat.
- Es verbindet sich nur mit dem Server der Sitzung und speichert nirgends Aufgaben oder Nachrichten.
- Von einem Befehl zeigt es nur den Namen, etwa `npm test`, und von einer Adresse nur die Website: Der Rest kann einen Schlüssel enthalten.

</details>

<details>
<summary><strong>Kompatibilität, Grenzen und was geprüft wurde</strong></summary>

Geprüft unter Linux mit OpenCode Desktop 2.7.0 und OpenCode 2.7.0 im Terminal, ohne Bildschirm, in einem Wegwerfprofil mit einem simulierten Modell: Streifen und Plan, während der Agent arbeitet, die Berechtigung eines Unteragenten, Pausen, Fehler, Komprimierung, ein Plan mit 60 Aufgaben, eine Unterhaltung mit 2.000 Nachrichten, schnelle Sitzungswechsel, ein Server, der anhält und wiederkommt, sowie das helle und das dunkle Design. Die Gesten waren simuliert.

Nicht geprüft: längerer Alltagsgebrauch, kostenpflichtige Modelle, Windows, macOS, ein Server auf einem anderen Computer und ein Screenreader. Unter Windows und macOS laufen nur die automatischen Tests.

OpenCode sagt nicht, für welche Aufgabe ein Unteragent arbeitet: Headway zeigt sie unter der aktuellen Aufgabe. Komprimiert OpenCode eine Unterhaltung und wird danach neu gestartet, bleibt der Plan verborgen, bis der Agent ihn aktualisiert.

Die Plugin-Schnittstelle von OpenCode ist noch experimentell. Nach einer Aktualisierung von OpenCode kann ein Teil von Headway ausfallen: Dieser Teil blendet sich aus, und OpenCode läuft weiter. Die Oberfläche gibt es auf Englisch, Spanisch, Französisch, Deutsch, Italienisch, Portugiesisch (Brasilien), vereinfachtem Chinesisch, Japanisch und Koreanisch. Die Anleitungen und Texte in anderen Sprachen wurden ohne Prüfung durch Muttersprachler übersetzt; Korrekturen sind willkommen.

</details>

## Im Terminal

Das Terminal von OpenCode zeigt dasselbe: den Streifen über dem Eingabefeld und den ganzen Plan in der Seitenleiste. Die Installation oben schließt es ein.

<img width="100%" alt="Dieselbe Beispielsitzung im Terminal von OpenCode: der Streifen über dem Eingabefeld und der Plan in der Seitenleiste rechts" src="docs/screenshots/de/terminal.png">

- **Klicke** auf den Streifen oder tippe `/headway`, um den Plan in einem eigenen Bereich zu öffnen; noch einmal schließt ihn.
- **Ctrl+P** zeigt **Headway: Plan öffnen oder schließen**.
- Bei 120 Spalten oder weniger blendet das Terminal seine Seitenleiste aus, und den Plan mit ihr. Der Streifen und `/headway` funktionieren weiter.
- Die Texte folgen der Sprache deines Systems (`LC_ALL`, `LC_MESSAGES` oder `LANG`).

## Projekt

[Änderungen](CHANGELOG.md) · [Versionen](https://github.com/itsfinidi/opencode-headway/releases) · [Issues](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Diskussionen](https://github.com/itsfinidi/opencode-headway/discussions) · [Mitwirken](CONTRIBUTING.md) · [Sicherheit](SECURITY.md) · [MIT-Lizenz](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Aktivität</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
