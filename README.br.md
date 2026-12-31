<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Headway" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Veja o plano do seu agente avançar, passo a passo.</strong></p>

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
> **O Headway precisa do OpenCode Desktop 2.6.6 ou posterior, e do OpenCode 2.6.6 ou posterior no terminal.**

Um plugin não oficial para o OpenCode Desktop, e também para o OpenCode no terminal: uma faixa acima da caixa onde você digita diz em qual tarefa o agente está, o que ele faz agora, se algo espera você e quanto falta. Ele nunca envia mensagens nem responde a permissões.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/br/hero-dark.png">
  <img width="100%" alt="Uma sessão de exemplo no OpenCode Desktop. Acima da caixa onde você digita, a faixa mostra a tarefa atual, o comando em execução, um subagente e 4 de 6, sobre seis segmentos: quatro verdes, um azul e um cinza. O painel à direita mostra a mesma tarefa em tamanho grande, com o subagente abaixo, e depois o que falta e o que está feito, com os tempos" src="docs/screenshots/br/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="A faixa acima da caixa onde você digita: a tarefa atual, o comando em execução, um subagente, 4 de 6 e seis segmentos" src="docs/screenshots/br/strip.png">

**A faixa**<br>
A tarefa atual, o que o agente faz e um segmento por tarefa.

</td>
<td width="50%">

<img width="400" alt="O painel lateral: a tarefa atual com seu subagente, e depois o que falta e o que está feito, com os tempos" src="docs/screenshots/br/plan.png">

**O plano inteiro**<br>
Clique na faixa para ver o que falta, o que está feito e quanto demorou.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="O painel lateral com o subagente marcado em âmbar: ele espera permissão para ler um arquivo" src="docs/screenshots/br/waiting.png">

**Esperando você**<br>
Uma permissão ou pergunta fica marcada até você responder, mesmo a de um subagente.

</td>
<td width="50%">

<img width="400" alt="A faixa com o plano concluído: quanto demorou, 6 de 6 e seis segmentos verdes" src="docs/screenshots/br/done.png">

**Como terminou**<br>
Concluído e em quanto tempo, antes de a faixa sair; em pausa ou parado por causa de um erro.

</td>
</tr>
</table>

## Instalação · v0.2.0

**Já tem o Headway?** Se veio do npm, basta rodar `opencode plugin update opencode-headway`. Se veio do GitHub ou de uma cópia local, remova-o primeiro: o comando que você usou com `remove` no lugar de `add`, ou o caminho dele em `opencode.json(c)`.

```sh
opencode plugin add opencode-headway
```

Ative-o quando o OpenCode Desktop perguntar: o Headway precisa chamar a própria parte no servidor, e nada mais. Se você trabalha com um servidor em outro computador, instale-o lá também.

Ou, para fixar esta versão:

```sh
opencode plugin add github:itsfinidi/opencode-headway#v0.2.0
```

<details>
<summary><strong>Pasta local, ZIP ou à mão</strong></summary>

1. Extraia o [ZIP](https://github.com/itsfinidi/opencode-headway/archive/refs/tags/v0.2.0.zip) em uma pasta permanente ou clone o repositório. O plugin já vem compilado; não é preciso instalar nada com o npm.

   ```sh
   git clone --branch v0.2.0 https://github.com/itsfinidi/opencode-headway.git
   ```

2. Nessa pasta, execute o instalador (Node.js 24 ou mais recente). Revise a prévia e confirme.

   ```sh
   node scripts/install.mjs
   ```

   Ele mantém seus outros plugins e comentários, nunca adiciona uma segunda cópia, substitui outra entrada do Headway e salva uma cópia `.headway-backup-<date>` ao lado do arquivo que altera.

   **À mão, ou sem Node.js:** adicione o caminho absoluto da pasta que contém `package.json` a `plugins` em `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` é a sua pasta pessoal). Mantenha as entradas existentes. Troque o caminho de exemplo pelo seu.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-headway"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-headway` | `/Users/alex/tools/opencode-headway` | `C:/tools/opencode-headway` |

3. Execute `opencode reload`, ou reinicie o OpenCode, e ative o plugin quando o OpenCode Desktop perguntar. Para atualizar, substitua o caminho antigo em vez de carregar duas cópias.

</details>

<details>
<summary><strong>Atualizar ou desinstalar</strong></summary>

Uma única entrada global adiciona o Headway a todas as janelas e a todos os terminais. Para passar à versão mais recente:

```sh
opencode plugin update opencode-headway
```

Para desinstalar, escreva `remove` no lugar de `update`; se for uma cópia local, remova o caminho dela de `opencode.json(c)`. Depois de uma atualização, o OpenCode Desktop pode perguntar de novo se deve ativar o plugin.

</details>

## Uso

- **Peça algo com várias etapas.** O agente escreve o plano e a faixa aparece.
- **Clique na faixa**, ou digite `/headway`, para abrir ou fechar o plano inteiro.
- **A paleta de comandos** tem **Headway: abrir ou fechar o plano**, que faz o mesmo.

<details>
<summary><strong>Guia completo: faixa, plano e tempos</strong></summary>

#### A faixa

Ela aparece quando a sessão tem um plano. Mostra a tarefa atual e, ao lado, o que o agente faz: o comando que executa, o arquivo que lê ou edita, o que procura. Quando algo espera você, ela diz isso em âmbar, e conta os subagentes trabalhando. Há um segmento por tarefa: verde quando está feita, azul para a atual e cinza para as demais; um plano com tarefas demais para distingui-las mostra só a contagem. Se o agente para no meio, você lê **Em pausa**, ou **Parou por causa de um erro** se esse foi o motivo. Quando uma tarefa termina, o segmento dela se enche e brilha enquanto a faixa a nomeia por um momento; com o movimento reduzido no OpenCode Desktop, nada se mexe. Alguns segundos depois da última, a faixa sai, e o plano concluído continua no painel lateral. Quando você pede outra coisa, um plano inacabado fica como **Plano anterior** enquanto o agente trabalha, até ele o retomar ou escrever outro.

#### O plano inteiro

No OpenCode Desktop, ele abre no painel lateral. Primeiro vem a tarefa atual, com os subagentes trabalhando abaixo, cada um com o que faz ou o que espera. Depois vêm **A seguir**, com o que falta, e **Concluído**, com o tempo de cada tarefa. Um plano com mais de 200 tarefas mostra as primeiras 200 e conta as demais. Se uma parte do Headway não funcionar, as últimas linhas dizem qual, para que você possa relatar.

#### O que aconteceu em cada tarefa

Embaixo de cada tarefa concluída, uma linha diz o que o Headway viu enquanto isso: quantos arquivos mudaram, quais verificações foram executadas (`npm test`, uma compilação, um linter) e como foram. Uma verificação que falhou aparece em âmbar. Se nada foi executado depois da última alteração, a linha avisa. São fatos, não um veredito: se a tarefa está bem feita, quem decide é você. Quando o código de saída se perde, como em `npm test | tail`, o Headway lê o total que a ferramenta escreve; na dúvida, diz apenas que foi executada. O que um subagente faz vai para a tarefa daquele momento, e a linha indica isso. O que você ou outro programa alterar enquanto isso também conta. Não há linha se duas tarefas estavam em andamento ao mesmo tempo ou se o Headway não viu a tarefa começar.

#### Tempos

O tempo de uma tarefa é o que passou, incluindo suas respostas às permissões. Ele não aparece se o Headway não viu a tarefa começar ou se o trabalho parou no meio: o Headway nunca inventa um tempo.

</details>

<details>
<summary><strong>O que ele acrescenta ao agente</strong></summary>

O OpenCode tem uma lista de tarefas, `todowrite`, mas ela vem desligada, e os modelos raramente a usam se ninguém pedir. Para que haja um plano a mostrar, o Headway faz duas coisas:

- Adiciona `todowrite` quando ela está desligada no OpenCode. Quando está ligada, usa-se a do OpenCode.
- Adiciona uma instrução curta à conversa principal: com três etapas ou mais, começar por um plano e atualizá-lo depois de cada tarefa; para perguntas simples, não. Os subagentes não a recebem.

Quem decide é o agente, então às vezes ele pode pular o plano ou concluir duas tarefas de uma vez. Para desligar as duas coisas e ver só os planos que já existirem, defina `guide` como `false`:

```json
{
  "plugins": [{ "package": "github:itsfinidi/opencode-headway", "options": { "guide": false } }]
}
```

</details>

<details>
<summary><strong>Duas listas ao mesmo tempo</strong></summary>

O Headway evita que o OpenCode repita o plano, então você vê uma só barra. Se você ligou a `todowrite` do próprio OpenCode, o OpenCode também mostra essa lista. No terminal, você pode ocultá-la da barra lateral, em `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["-opencode.sidebar.todo"]
}
```

No OpenCode Desktop, a pequena etiqueta dele com a tarefa atual some se você desligar essa lista: o Headway então adiciona a sua. No terminal, uma etapa em que a lista do Headway é atualizada diz “Cleared todos” quando você a abre: o plano continua lá.

</details>

<details>
<summary><strong>O que o Headway não faz</strong></summary>

- Ele nunca envia mensagens, responde a permissões nem altera o plano. O que ele acrescenta ao agente está acima, e você pode desligar.
- Ele nunca diz que uma tarefa está feita se o agente não disse.
- Ele só se conecta ao servidor da própria sessão e não grava tarefas nem mensagens em lugar nenhum.
- De um comando ele mostra só o nome, como `npm test`, e de um endereço só o site: o resto pode conter uma chave.

</details>

<details>
<summary><strong>Compatibilidade, limites e o que foi verificado</strong></summary>

Verificado no Linux com o OpenCode Desktop 2.7.0 e o OpenCode 2.7.0 no terminal, sem tela, em um perfil descartável e com um modelo simulado: a faixa e o plano enquanto o agente trabalha, a permissão de um subagente, pausas, erros, compactação, um plano de 60 tarefas, uma conversa de 2.000 mensagens, trocas rápidas de sessão, um servidor que para e volta, e os temas claro e escuro. Os gestos foram simulados.

Não verificado: o uso diário prolongado, modelos pagos, Windows, macOS, um servidor em outro computador e um leitor de tela. No Windows e no macOS só rodam os testes automáticos.

O OpenCode não diz para qual tarefa um subagente trabalha: o Headway os mostra abaixo da tarefa atual. Se o OpenCode compacta uma conversa e depois é reiniciado, o plano fica oculto até o agente atualizá-lo.

A interface de plugins do OpenCode ainda é experimental. Depois de uma atualização do OpenCode, uma parte do Headway pode deixar de funcionar: essa parte se oculta e o OpenCode continua. A interface está em inglês, espanhol, francês, alemão, italiano, português (Brasil), chinês simplificado, japonês e coreano. Os guias e os textos em outros idiomas foram traduzidos sem a revisão de um falante nativo; correções são bem-vindas.

</details>

## No terminal

O terminal do OpenCode mostra o mesmo: a faixa acima da caixa onde você digita e o plano inteiro na barra lateral. A instalação acima já o inclui.

<img width="100%" alt="A mesma sessão de exemplo no terminal do OpenCode: a faixa acima da caixa onde você digita e o plano na barra lateral à direita" src="docs/screenshots/br/terminal.png">

- **Clique** na faixa, ou digite `/headway`, para abrir o plano em um painel próprio; repita para fechá-lo.
- **Ctrl+P** mostra **Headway: abrir ou fechar o plano**.
- Com 120 colunas ou menos, o terminal oculta a barra lateral, e o plano com ela. A faixa e `/headway` continuam funcionando.
- Os textos seguem o idioma do seu sistema (`LC_ALL`, `LC_MESSAGES` ou `LANG`).

## Projeto

[Mudanças](CHANGELOG.md) · [Versões](https://github.com/itsfinidi/opencode-headway/releases) · [Issues](https://github.com/itsfinidi/opencode-headway/issues/new/choose) · [Discussões](https://github.com/itsfinidi/opencode-headway/discussions) · [Contribuir](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Licença MIT](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-headway)](https://github.com/itsfinidi/opencode-headway/graphs/contributors)

<details>
<summary><strong>Atividade</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-headway/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-headway/pulse) · [★](https://github.com/itsfinidi/opencode-headway/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-headway&type=Date)](https://star-history.com/#itsfinidi/opencode-headway&Date)

</details>
