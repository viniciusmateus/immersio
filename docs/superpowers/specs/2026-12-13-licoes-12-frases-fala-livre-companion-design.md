# Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design

Data: 2026-12-13. Decisões tomadas por Claude a pedido do usuário ("pode tomar todas as decisões a partir daqui").

## Por quê

Testando a unidade 1, o usuário sentiu que a lição principal é longa e repete demais (o mesmo exercício para a mesma frase,
várias vezes) para pouco conteúdo novo (8 frases). Falta um exercício que obrigue a lembrar e falar sem ouvir o modelo antes.
E quer um modo de escuta contínua (como o "Audio Companion" do Rosetta Stone, mas sem precisar dar play a cada faixa),
por unidade, que funcione offline.

## Objetivos

1. **Vocabulário novo:** 12 frases por lição (hoje 8; u1l2 tem 11, u1l3 7, u0l1 12) em todas as 20 unidades + introdutória.
2. **Lição principal sem repetição:** cada frase é perguntada no máximo 3 vezes, cada vez num tipo diferente e mais difícil:
   reconhecer (ouvir → foto) → ler (foto → frase, ou frase → foto em silêncio) → produzir (foto → falar sem modelo; sem microfone: escrever).
3. **Exercício "fala livre":** só a foto; a pessoa fala; o app avalia e só então toca o nativo. Botão "Dica" toca o áudio (conta como ajuda).
4. **Modos de reforço** seguem a mesma regra: Escutar = 1 rodada ouvir→foto + 1 rodada ouvir→frase escrita; Pronúncia ganha fala livre.
5. **Áudio companion por unidade:** toca as frases da unidade em laço infinito, com pausas para repetir, com a tela apagada; offline.

## Não-objetivos / anti-objetivos

- Nada de tradução no companion nem nas lições (método de imersão).
- Não pode voltar a acontecer: duas opções que servem para a mesma foto, menos de 4 opções, a mesma pergunta em telas seguidas
  (já cobertos por `tests/course.test.ts`, que continuam valendo com 12 frases).
- Nada de fotos geradas por IA nem bancos pagos (spec de 2026-12-11).

## Abordagens consideradas

- **Lição:** (a) degraus por frase no montador atual (`src/lib/plan.ts`) — **escolhida**: determinístico, encaixa no código;
  (b) sortear tipos — descartada, é o que dá a sensação de aleatório; (c) roteiro fixo escrito à mão por lição — caro e rígido.
- **Companion:** (a) um MP3 por unidade, montado no build (frases + silêncios), tocado com `<audio loop>` — **escolhida**:
  um único arquivo toca com a tela apagada sem depender de timers do navegador (que são congelados em segundo plano);
  (b) playlist em JS trocando de faixa — descartada, as pausas e trocas falham em segundo plano no celular.
- **Offline:** (a) service worker próprio (`public/sw.js`) + manifest (PWA instalável), com botão "Baixar para ouvir offline" —
  **escolhida**, sem dependência nova; (b) vite-plugin-pwa — dependência e configuração a mais para um caso simples.

## Desenho

### Conteúdo
- +4 conceitos em cada lição (as que têm 11/7 vão a 12). Substantivos fotografáveis antes de frases que os usam
  (regra "uma palavra nova por frase", testada). Mesmo pipeline: `query` → `scripts/images.py candidates` → revisão das folhas
  de contato → `picks-it.json` + `focus` → `build`; `scripts/audio.py` + checagem acústica do primeiro som ("un").
- Grupos `confusable` novos quando fotos se parecem.

### Plano da lição principal (`planScreens`, modo main)
- Blocos de 4: `intro` (2) → `intro` (2) → as 4 em **reconhecer** (pick-image com áudio), ordem espaçada.
- Após cada bloco (exceto o 1º): até 2 frases anteriores sobem um degrau (ler, ou produzir se já leram).
- Final: toda frase que ainda não chegou ao degrau 3 faz os degraus que faltam, intercalados (espaçamento atual).
- Sai o `speak` logo após cada `intro`. Degrau "ler" alterna pick-text e pick-image silencioso.
- Produzir = `speak` com `free: true` (com microfone) ou `write` estágio `see` (sem microfone).
- Meta: ~36–42 telas para 12 frases.

### Fala livre
- `SpeakScreen.free?: boolean`. Em `Speak.tsx`: sem `say()` inicial nem texto; mostra foto + "Diga o que vê";
  após avaliar (ou após "Dica"), mostra o texto e toca o nativo. Dica marca a tela como `wrong ≥ 1` (com ajuda).

### Companion
- `scripts/companion.py <lang>`: para cada unidade, concatena (PyAV) cada frase: normal, pausa 2,5 s, normal, pausa 3 s → `public/audio/<lang>/unit-<id>.mp3`.
- Tela "Ouvir a unidade" (a partir da lista de unidades): foto e texto da frase atual (sincronizados pelo tempo, a partir de um JSON de marcações gerado junto), play/pause, `loop`, Media Session (controles na tela de bloqueio).
- `public/sw.js`: cache-first para `/assets`, `/img`, `/audio`; rede-primeiro para a navegação, com o app em cache para abrir offline.
  Botão "Baixar para ouvir offline" pré-carrega o MP3 e as fotos da unidade. `manifest.webmanifest` para instalar.

## Deixado ao construtor
Textos de interface, valores exatos de pausas e tempo de tela, ordem fina dos degraus no final da lição.
