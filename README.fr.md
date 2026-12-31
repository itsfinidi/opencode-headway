<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Regardez le plan de votre agent avancer, étape par étape.</strong></p>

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
> **Headway nécessite OpenCode Desktop 2.6.6 ou ultérieur, et OpenCode 2.6.6 ou ultérieur dans le terminal.**

Un plugin non officiel pour OpenCode Desktop, et aussi pour OpenCode dans le terminal : un bandeau au-dessus de la zone de saisie indique la tâche en cours, ce que l’agent fait à l’instant, si quelque chose vous attend et ce qu’il reste. Il n’envoie jamais de message et ne répond à aucune autorisation.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/fr/hero-dark.png">
  <img width="100%" alt="Une session d’exemple dans OpenCode Desktop. Au-dessus de la zone de saisie, le bandeau montre la tâche en cours, la commande en cours d’exécution, un sous-agent et 4 sur 6, au-dessus de six segments : quatre verts, un bleu et un gris. Le panneau de droite montre cette tâche en grand, avec son sous-agent en dessous, puis ce qui reste et ce qui est fait, avec les durées" src="docs/screenshots/fr/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="Le bandeau au-dessus de la zone de saisie : la tâche en cours, la commande en cours d’exécution, un sous-agent, 4 sur 6 et six segments" src="docs/screenshots/fr/strip.png">

**Le bandeau**<br>
La tâche en cours, ce que fait l’agent et un segment par tâche.

</td>
<td width="50%">

<img width="400" alt="Le panneau latéral : la tâche en cours avec son sous-agent, puis ce qui reste et ce qui est fait, avec les durées" src="docs/screenshots/fr/plan.png">

**Le plan entier**<br>
Cliquez sur le bandeau pour voir ce qui reste, ce qui est fait et en combien de temps.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Le panneau latéral avec le sous-agent marqué en ambre : il attend l’autorisation de lire un fichier" src="docs/screenshots/fr/waiting.png">

**En attente de vous**<br>
Une autorisation ou une question reste signalée jusqu’à votre réponse, même celle d’un sous-agent.

</td>
<td width="50%">

<img width="400" alt="Le bandeau avec le plan terminé : la durée, 6 sur 6 et six segments verts" src="docs/screenshots/fr/done.png">

**Comment cela s’est terminé**<br>
Terminé et en combien de temps, avant que le bandeau disparaisse ; en pause ou arrêté par une erreur.

</td>
</tr>
</table>

## Installation · v0.1.0

**Vous avez déjà Headway ?** S’il vient de npm, lancez plutôt `opencode plugin update opencode-headway`. S’il vient de GitHub ou d’une copie locale, retirez-le d’abord : la commande utilisée avec `remove` au lieu de `add`, ou son chemin dans `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Activez-le quand OpenCode Desktop le demande : Headway a besoin d’appeler sa propre partie sur le serveur, et rien d’autre. Si vous travaillez avec un serveur sur un autre ordinateur, installez-le aussi là-bas.

Ou, pour épingler cette version :

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.1.0
```

<details>
<summary><strong>Dossier local, ZIP ou à la main</strong></summary>

1. Extrayez le [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.1.0.zip) dans un dossier permanent ou clonez le dépôt. Le plugin est déjà compilé ; aucune installation npm n’est nécessaire.

   ```sh
   git clone --branch v0.1.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. Dans ce dossier, lancez l’installateur (Node.js 24 ou plus récent). Vérifiez l’aperçu et confirmez.

   ```sh
   node scripts/install.mjs
   ```

   Il conserve vos autres plugins et vos commentaires, n’ajoute jamais une deuxième copie, remplace une autre entrée de Headway et enregistre une copie `.headway-backup-<date>` à côté du fichier qu’il modifie.

   **À la main, ou sans Node.js :** ajoutez le chemin absolu du dossier contenant `package.json` à `plugins` dans `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` désigne votre dossier personnel). Conservez les entrées existantes. Remplacez le chemin d’exemple par le vôtre.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Lancez `opencode reload`, ou redémarrez OpenCode, et activez le plugin quand OpenCode Desktop le demande. Pour mettre à jour, remplacez l’ancien chemin au lieu de charger deux copies.

</details>

<details>
<summary><strong>Mettre à jour ou désinstaller</strong></summary>

Une seule entrée globale ajoute Headway à toutes les fenêtres et à tous les terminaux. Pour passer à la dernière version :

```sh
opencode plugin update opencode-headway
```

Pour désinstaller, écrivez `remove` au lieu de `update` ; pour une copie locale, retirez son chemin de `opencode.json(c)`. Après une mise à jour, OpenCode Desktop peut demander à nouveau s’il faut activer le plugin.

</details>

## Utilisation

- **Demandez quelque chose en plusieurs étapes.** L’agent écrit son plan et le bandeau apparaît.
- **Cliquez sur le bandeau**, ou tapez `/headway`, pour ouvrir ou fermer le plan entier.
- **La palette de commandes** contient **Headway : ouvrir ou fermer le plan**, qui fait la même chose.

<details>
<summary><strong>Guide complet : bandeau, plan et durées</strong></summary>

#### Le bandeau

Il apparaît quand la session a un plan. Il montre la tâche en cours et, à côté, ce que fait l’agent : la commande qu’il exécute, le fichier qu’il lit ou modifie, ce qu’il recherche. Quand quelque chose vous attend, il le dit en ambre, et il compte les sous-agents au travail. Il y a un segment par tâche : vert quand elle est faite, bleu pour celle en cours et gris pour les autres ; un plan avec trop de tâches pour les distinguer ne montre que le compte. Si l’agent s’arrête en chemin, vous lisez **En pause**, ou **Arrêté par une erreur** si c’en est la raison. Quand une tâche est terminée, son segment se remplit et brille pendant que le bandeau la nomme un instant ; avec les animations réduites dans OpenCode Desktop, rien ne bouge. Quelques secondes après la dernière, le bandeau disparaît, et le plan terminé reste dans le panneau latéral. Quand vous demandez autre chose, un plan inachevé reste comme **Plan précédent** pendant que l’agent travaille, jusqu’à ce qu’il le reprenne ou en écrive un autre.

#### Le plan entier

Dans OpenCode Desktop, il s’ouvre dans le panneau latéral. La tâche en cours vient d’abord, avec les sous-agents au travail en dessous, chacun avec ce qu’il fait ou ce qu’il attend. Viennent ensuite **À suivre**, avec ce qui reste, et **Terminé**, avec la durée de chaque tâche. Un plan de plus de 200 tâches montre les 200 premières et compte les autres. Si une partie de Headway ne fonctionne pas, les dernières lignes disent laquelle, pour que vous puissiez le signaler.

#### Ce qui s’est passé pendant chaque tâche

Sous chaque tâche terminée, une ligne dit ce que Headway a vu pendant ce temps : combien de fichiers ont changé, quelles vérifications ont été lancées (`npm test`, une compilation, un linter) et leur résultat. Une vérification échouée est en ambre. Si rien n’a été exécuté après la dernière modification, la ligne le dit. Ce sont des faits, pas un verdict : c’est à vous de dire si la tâche est bien faite. Quand le code de sortie est perdu, comme dans `npm test | tail`, Headway lit le total écrit par l’outil ; en cas de doute, il dit seulement qu’elle a été exécutée. Ce que fait un sous-agent va à la tâche du moment, et la ligne l’indique. Ce que vous ou un autre programme modifiez pendant ce temps compte aussi. Il n’y a pas de ligne si deux tâches étaient en cours à la fois ou si Headway n’a pas vu la tâche commencer.

#### Durées

La durée d’une tâche est le temps écoulé, vos réponses aux autorisations comprises. Elle n’apparaît pas si Headway n’a pas vu la tâche commencer ou si le travail s’est arrêté en chemin : Headway n’invente jamais une durée.

</details>

<details>
<summary><strong>Ce qu’il ajoute à l’agent</strong></summary>

OpenCode a une liste de tâches, `todowrite`, mais elle est désactivée au départ, et les modèles l’utilisent rarement sans qu’on le leur demande. Pour qu’il y ait un plan à montrer, Headway fait deux choses :

- Il ajoute `todowrite` quand OpenCode l’a désactivée. Quand elle est activée, c’est celle d’OpenCode qui sert.
- Il ajoute une courte consigne à la conversation principale : à partir de trois étapes, commencer par un plan et le mettre à jour après chaque tâche ; pour les questions simples, non. Les sous-agents ne la reçoivent pas.

C’est l’agent qui décide : il peut parfois se passer de plan ou terminer deux tâches d’un coup. Pour désactiver les deux et ne voir que les plans déjà présents, mettez `guide` à `false` :

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Deux listes à la fois</strong></summary>

Headway évite qu’OpenCode répète le plan : vous voyez une seule barre. Si vous avez activé la liste `todowrite` d’OpenCode, OpenCode la montre aussi. Dans le terminal, vous pouvez la masquer dans la barre latérale, dans `~/.config/opencode/cli.json` :

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

Dans OpenCode Desktop, sa petite étiquette avec la tâche en cours disparaît si vous désactivez cette liste : Headway ajoute alors la sienne. Dans le terminal, une étape où la liste de Headway est mise à jour indique « Cleared todos » quand vous l’ouvrez : le plan est toujours là.

</details>

<details>
<summary><strong>Ce que Headway ne fait pas</strong></summary>

- Il n’envoie jamais de message, ne répond à aucune autorisation et ne modifie pas le plan. Ce qu’il ajoute à l’agent est décrit plus haut, et vous pouvez le désactiver.
- Il ne dit jamais qu’une tâche est faite si l’agent ne l’a pas dit.
- Il ne se connecte qu’au serveur de la session, et n’enregistre nulle part ni tâche ni message.
- D’une commande, il ne montre que le nom, comme `npm test`, et d’une adresse que le site : le reste peut contenir une clé.

</details>

<details>
<summary><strong>Compatibilité, limites et vérifications</strong></summary>

Vérifié sous Linux avec OpenCode Desktop 2.7.0 et OpenCode 2.7.0 dans le terminal, sans écran, dans un profil jetable et avec un modèle simulé : le bandeau et le plan pendant que l’agent travaille, l’autorisation d’un sous-agent, les pauses, les erreurs, la compaction, un plan de 60 tâches, une conversation de 2 000 messages, des changements rapides de session, un serveur qui s’arrête et revient, et les thèmes clair et sombre. Les gestes étaient simulés.

Non vérifié : l’usage quotidien prolongé, les modèles payants, Windows, macOS, un serveur sur un autre ordinateur et un lecteur d’écran. Sous Windows et macOS, seuls les tests automatiques sont exécutés.

OpenCode ne dit pas pour quelle tâche travaille un sous-agent : Headway les montre sous la tâche en cours. Si OpenCode compacte une conversation puis redémarre, le plan est masqué jusqu’à ce que l’agent le mette à jour.

L’interface de plugins d’OpenCode est encore expérimentale. Après une mise à jour d’OpenCode, une partie de Headway peut cesser de fonctionner : elle se masque et OpenCode continue. L’interface est en anglais, espagnol, français, allemand, italien, portugais (Brésil), chinois simplifié, japonais et coréen. Les guides et les textes dans les autres langues ont été traduits sans relecture par un locuteur natif ; les corrections sont les bienvenues.

</details>

## Dans le terminal

Le terminal d’OpenCode montre la même chose : le bandeau au-dessus de la zone de saisie et le plan entier dans la barre latérale. L’installation ci-dessus le comprend.

<img width="100%" alt="La même session d’exemple dans le terminal d’OpenCode : le bandeau au-dessus de la zone de saisie et le plan dans la barre latérale de droite" src="docs/screenshots/fr/terminal.png">

- **Cliquez** sur le bandeau, ou tapez `/headway`, pour ouvrir le plan dans son propre panneau ; recommencez pour le fermer.
- **Ctrl+P** affiche **Headway : ouvrir ou fermer le plan**.
- À 120 colonnes ou moins, le terminal masque sa barre latérale, et le plan avec elle. Le bandeau et `/headway` fonctionnent toujours.
- Les textes suivent la langue de votre système (`LC_ALL`, `LC_MESSAGES` ou `LANG`).

## Projet

[Journal des modifications](CHANGELOG.md) · [Versions](https://github.com/itsfinidi/opencode-headway/releases) · [Tickets](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-headway/discussions) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md) · [Licence MIT](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Activité</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
