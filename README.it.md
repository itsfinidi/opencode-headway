<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Guarda avanzare il piano del tuo agente, passo dopo passo.</strong></p>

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
> **Headway richiede OpenCode Desktop 2.6.6 o successivo, e OpenCode 2.6.6 o successivo nel terminale.**

Un plugin non ufficiale per OpenCode Desktop, e anche per OpenCode nel terminale: una striscia sopra la casella in cui scrivi dice a quale attività lavora l’agente, che cosa sta facendo, se qualcosa ti aspetta e quanto manca. Non invia mai messaggi e non risponde alle autorizzazioni.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/it/hero-dark.png">
  <img width="100%" alt="Una sessione di esempio in OpenCode Desktop. Sopra la casella in cui scrivi, la striscia mostra l’attività in corso, il comando in esecuzione, un subagente e 4 di 6, sopra sei segmenti: quattro verdi, uno blu e uno grigio. Il pannello a destra mostra la stessa attività in grande, con il suo subagente sotto, poi ciò che manca e ciò che è fatto, con i tempi" src="docs/screenshots/it/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="La striscia sopra la casella in cui scrivi: l’attività in corso, il comando in esecuzione, un subagente, 4 di 6 e sei segmenti" src="docs/screenshots/it/strip.png">

**La striscia**<br>
L’attività in corso, che cosa fa l’agente e un segmento per attività.

</td>
<td width="50%">

<img width="400" alt="Il pannello laterale: l’attività in corso con il suo subagente, poi ciò che manca e ciò che è fatto, con i tempi" src="docs/screenshots/it/plan.png">

**Il piano intero**<br>
Fai clic sulla striscia per vedere che cosa manca, che cosa è fatto e in quanto tempo.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Il pannello laterale con il subagente segnato in ambra: aspetta l’autorizzazione a leggere un file" src="docs/screenshots/it/waiting.png">

**In attesa di te**<br>
Un’autorizzazione o una domanda resta segnalata finché non rispondi, anche se è di un subagente.

</td>
<td width="50%">

<img width="400" alt="La striscia con il piano completato: la durata, 6 di 6 e sei segmenti verdi" src="docs/screenshots/it/done.png">

**Com’è andata**<br>
Completato e in quanto tempo, prima che la striscia se ne vada; in pausa o fermato da un errore.

</td>
</tr>
</table>

## Installazione · v0.1.0

**Hai già Headway?** Se viene da npm, basta eseguire `opencode plugin update opencode-headway`. Se viene da GitHub o da una copia locale, prima rimuovilo: il comando che hai usato con `remove` al posto di `add`, oppure il suo percorso in `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Attivalo quando OpenCode Desktop lo chiede: Headway deve chiamare la propria parte sul server, e nient’altro. Se lavori con un server su un altro computer, installalo anche lì.

Oppure, per fissare questa versione:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>Cartella locale, ZIP o a mano</strong></summary>

1. Estrai lo [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip) in una cartella permanente o clona il repository. Il plugin è già compilato; non serve installare nulla con npm.

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. In quella cartella, esegui il programma di installazione (Node.js 24 o successivo). Controlla l’anteprima e conferma.

   ```sh
   node scripts/install.mjs
   ```

   Mantiene gli altri plugin e i commenti, non aggiunge mai una seconda copia, sostituisce un’altra voce di Headway e salva una copia `.headway-backup-<date>` accanto al file che modifica.

   **A mano, o senza Node.js:** aggiungi il percorso assoluto della cartella che contiene `package.json` a `plugins` in `~/.config/opencode/opencode.json` o `~/.config/opencode/opencode.jsonc` (`~` è la tua cartella personale). Mantieni le voci esistenti. Sostituisci il percorso di esempio con il tuo.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Esegui `opencode reload`, o riavvia OpenCode, e attiva il plugin quando OpenCode Desktop lo chiede. Per aggiornare, sostituisci il vecchio percorso invece di caricare due copie.

</details>

<details>
<summary><strong>Aggiornare o disinstallare</strong></summary>

Una sola voce globale aggiunge Headway a ogni finestra e a ogni terminale. Per passare all’ultima versione:

```sh
opencode plugin update opencode-headway
```

Per disinstallare, scrivi `remove` al posto di `update`; per una copia locale, togli il suo percorso da `opencode.json(c)`. Dopo un aggiornamento, OpenCode Desktop può chiedere di nuovo se attivare il plugin.

</details>

## Uso

- **Chiedi qualcosa in più passaggi.** L’agente scrive il suo piano e la striscia appare.
- **Fai clic sulla striscia**, o scrivi `/headway`, per aprire o chiudere il piano intero.
- **La tavolozza dei comandi** contiene **Headway: apri o chiudi il piano**, che fa lo stesso.

<details>
<summary><strong>Guida completa: striscia, piano e tempi</strong></summary>

#### La striscia

Appare quando la sessione ha un piano. Mostra l’attività in corso e, accanto, che cosa fa l’agente: il comando che esegue, il file che legge o modifica, ciò che cerca. Quando qualcosa ti aspetta lo dice in ambra, e conta i subagenti al lavoro. C’è un segmento per attività: verde se è fatta, blu per quella in corso e grigio per le altre; un piano con troppe attività per distinguerle mostra solo il conteggio. Se l’agente si ferma a metà leggi **In pausa**, o **Fermato da un errore** se il motivo è quello. Quando un’attività è finita, il suo segmento si riempie e brilla mentre la striscia la nomina per un momento; con il movimento ridotto in OpenCode Desktop, non si muove nulla. Qualche secondo dopo l’ultima, la striscia se ne va, e il piano completato resta nel pannello laterale. Quando chiedi altro, un piano incompleto resta come **Piano precedente** mentre l’agente lavora, finché non lo riprende o ne scrive un altro.

#### Il piano intero

In OpenCode Desktop si apre nel pannello laterale. Prima viene l’attività in corso, con sotto i subagenti al lavoro, ciascuno con ciò che fa o ciò che aspetta. Poi vengono **Da fare**, con ciò che manca, e **Fatto**, con la durata di ogni attività. Un piano con più di 200 attività mostra le prime 200 e conta le altre. Se una parte di Headway non funziona, le ultime righe dicono quale, così puoi segnalarlo.

#### Che cosa è successo in ogni attività

Sotto ogni attività completata, una riga dice che cosa ha visto Headway nel frattempo: quanti file sono cambiati, quali controlli sono stati eseguiti (`npm test`, una compilazione, un linter) e com’è andata. Un controllo fallito è in ambra. Se dopo l’ultima modifica non è stato eseguito niente, la riga lo dice. Sono fatti, non un giudizio: se l’attività è fatta bene lo decidi tu. Quando il codice di uscita si perde, come in `npm test | tail`, Headway legge il totale scritto dallo strumento; nel dubbio, dice solo che è stato eseguito. Quello che fa un subagente va all’attività di quel momento, e la riga lo indica. Conta anche quello che modifichi tu o un altro programma nel frattempo. Non c’è nessuna riga se due attività erano in corso insieme o se Headway non ha visto iniziare l’attività.

#### Tempi

Il tempo di un’attività è quello trascorso, comprese le tue risposte alle autorizzazioni. Non appare se Headway non ha visto iniziare l’attività o se il lavoro si è fermato a metà: Headway non inventa mai un tempo.

</details>

<details>
<summary><strong>Che cosa aggiunge all’agente</strong></summary>

OpenCode ha un elenco di attività, `todowrite`, ma all’inizio è disattivato, e i modelli lo usano di rado se nessuno lo chiede. Perché ci sia un piano da mostrare, Headway fa due cose:

- Aggiunge `todowrite` quando OpenCode lo ha disattivato. Quando è attivo, si usa quello di OpenCode.
- Aggiunge una breve istruzione alla conversazione principale: da tre passaggi in su, iniziare con un piano e aggiornarlo dopo ogni attività; per le domande semplici, no. I subagenti non la ricevono.

Decide l’agente, quindi ogni tanto può saltare il piano o chiudere due attività insieme. Per disattivare entrambe le cose e vedere solo i piani già presenti, imposta `guide` su `false`:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Due elenchi insieme</strong></summary>

Headway evita che OpenCode ripeta il piano, quindi vedi una sola barra. Se hai attivato il `todowrite` di OpenCode, OpenCode mostra anche quell’elenco. Nel terminale puoi nasconderlo dalla barra laterale, in `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

In OpenCode Desktop, la sua piccola etichetta con l’attività in corso scompare se disattivi quell’elenco: Headway aggiunge allora il proprio. Nel terminale, un passaggio in cui l’elenco di Headway viene aggiornato dice “Cleared todos” quando lo apri: il piano c’è ancora.

</details>

<details>
<summary><strong>Che cosa non fa Headway</strong></summary>

- Non invia mai messaggi, non risponde alle autorizzazioni e non modifica il piano. Ciò che aggiunge all’agente è descritto sopra, e puoi disattivarlo.
- Non dice mai che un’attività è fatta se l’agente non l’ha detto.
- Si collega solo al server della sessione e non salva attività né messaggi da nessuna parte.
- Di un comando mostra solo il nome, come `npm test`, e di un indirizzo solo il sito: il resto può contenere una chiave.

</details>

<details>
<summary><strong>Compatibilità, limiti e verifiche</strong></summary>

Verificato su Linux con OpenCode Desktop 2.7.0 e OpenCode 2.7.0 nel terminale, senza schermo, in un profilo usa e getta e con un modello simulato: la striscia e il piano mentre l’agente lavora, l’autorizzazione di un subagente, pause, errori, compattazione, un piano di 60 attività, una conversazione di 2.000 messaggi, cambi rapidi di sessione, un server che si ferma e torna, e i temi chiaro e scuro. I gesti erano simulati.

Non verificato: l’uso quotidiano prolungato, i modelli a pagamento, Windows, macOS, un server su un altro computer e un lettore di schermo. Su Windows e macOS girano solo i test automatici.

OpenCode non dice per quale attività lavora un subagente: Headway li mostra sotto l’attività in corso. Se OpenCode compatta una conversazione e poi viene riavviato, il piano resta nascosto finché l’agente non lo aggiorna.

L’interfaccia dei plugin di OpenCode è ancora sperimentale. Dopo un aggiornamento di OpenCode una parte di Headway può smettere di funzionare: quella parte si nasconde e OpenCode continua. L’interfaccia è in inglese, spagnolo, francese, tedesco, italiano, portoghese (Brasile), cinese semplificato, giapponese e coreano. Le guide e i testi nelle altre lingue sono stati tradotti senza la revisione di un madrelingua; le correzioni sono benvenute.

</details>

## Nel terminale

Il terminale di OpenCode mostra lo stesso: la striscia sopra la casella in cui scrivi e il piano intero nella barra laterale. L’installazione qui sopra lo comprende.

<img width="100%" alt="La stessa sessione di esempio nel terminale di OpenCode: la striscia sopra la casella in cui scrivi e il piano nella barra laterale a destra" src="docs/screenshots/it/terminal.png">

- **Fai clic** sulla striscia, o scrivi `/headway`, per aprire il piano in un pannello tutto suo; ripeti per chiuderlo.
- **Ctrl+P** mostra **Headway: apri o chiudi il piano**.
- Con 120 colonne o meno il terminale nasconde la sua barra laterale, e il piano con essa. La striscia e `/headway` funzionano comunque.
- I testi seguono la lingua del tuo sistema (`LC_ALL`, `LC_MESSAGES` o `LANG`).

## Progetto

[Modifiche](CHANGELOG.md) · [Versioni](https://github.com/itsfinidi/opencode-headway/releases) · [Segnalazioni](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Discussioni](https://github.com/itsfinidi/opencode-headway/discussions) · [Contribuire](CONTRIBUTING.md) · [Sicurezza](SECURITY.md) · [Licenza MIT](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Attività</strong></summary>

[Commit](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
