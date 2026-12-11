# Immersio — aprenda vendo, ouvindo e falando

[![Deploy](https://github.com/viniciusmateus/immersio/actions/workflows/deploy.yml/badge.svg)](https://github.com/viniciusmateus/immersio/actions/workflows/deploy.yml)

**▶ Experimente:** https://viniciusmateus.github.io/immersio/

Curso de italiano por imersão: nada de tradução. Você vê fotos reais, ouve uma voz nativa e associa, depois repete em voz alta e recebe uma nota de pronúncia palavra por palavra.

## Conteúdo atual

Unidade **Primeiros passos** — 4 lições, 33 conceitos:

| Lição | Conceitos |
|---|---|
| Pessoas e ações | 12 |
| Comida e bebida | 8 |
| Animais e cores | 8 |
| Cumprimentos | 5 |

## Stack

React 19 · TypeScript · Vite · Web Speech API · testes com `node --test`. Mídia gerada por scripts Python (`edge-tts`, Pillow) a partir do Wikimedia Commons.

## Rodar

```
npm install
npm run dev        # http://localhost:5173 — use Chrome ou Edge (reconhecimento de voz)
npm test           # nota de pronúncia + gerador de lições
npm run build      # gera dist/ (base /immersio/ para o GitHub Pages)
```

## Deploy

Todo push na `main` roda testes, build e publica no GitHub Pages via `.github/workflows/deploy.yml`. Para servir em outro caminho, ajuste o `base` em `vite.config.ts`.

## Como uma lição funciona

Cada lição tem ~8–10 **conceitos** (foto + frase + áudio) e quatro modos:

| Modo | O que faz |
|---|---|
| **Lição principal** | Apresenta 2 fotos novas narradas → você repete cada uma → escolhe a foto certa entre as já vistas. No fim, revisão mista (só áudio, leitura, fala). |
| **Escutar** | Só áudio, texto escondido: escolha a foto. |
| **Ler** | Uma foto, quatro frases: escolha a certa; depois o inverso. |
| **Pronúncia** | Só fala, frase por frase. |

Erro conta no placar mas você continua tentando até acertar (o certo sempre aparece). Barra de bolinhas embaixo: verde = de primeira, amarelo = acertou depois de errar, vermelho = pulou/falhou; clique para voltar a qualquer tela. O progresso fica no navegador.

**Teclado:** `1–4` escolhem · `Espaço` fala · `Enter` continua · `P` pausa · `Esc` sai.

## Fala e pronúncia

- Reconhecimento: Web Speech API (`it-IT`, 5 alternativas). Aprova pela similaridade mínima do nível escolhido (75% no Normal; Levenshtein normalizado, sem acentos/pontuação) contra a melhor alternativa; cada palavra fica verde ou vermelha.
- Medidor de volume ao vivo no microfone e **"ouvir minha voz"**: a sua tentativa é gravada para comparar com o nativo.
- Quando o nativo termina de falar, toca um aviso e o microfone pulsa em amarelo ("Sua vez!"). Com **microfone automático** ligado, ele já começa a ouvir sozinho; se errar, ouve o nativo de novo e tenta outra vez.
- No celular o reconhecedor usa o microfone sozinho (Android não divide o mic); sem medidor nem "ouvir minha voz". Sem microfone → "Continuar sem fala" remove as telas de fala.

## Configurações (⚙)

Na tela inicial ou durante a lição. Salvas no navegador.

| Exigência | Mín. | Regras |
|---|---|---|
| Fácil | 60% | artigos curtos (il, la, un…) não contam · 5 tentativas |
| Normal | 75% | pequenos deslizes passam · 3 tentativas |
| Difícil | 85% | todas as palavras precisam estar verdes · 3 tentativas |
| Perfeccionista | 95% | praticamente idêntico ao nativo · 3 tentativas |

Os níveis ficam em `LEVELS` (`src/lib/score.ts`).

## Mídia (gerada uma vez, servida de `public/`)

```
pip install edge-tts pillow   # uma vez
npm run media:audio     # edge-tts: vozes neurais it-IT (Elsa, Diego, Isabella, Giuseppe), normal + lenta
npm run media:images    # Wikimedia Commons ("Quality images" primeiro): 8 candidatas por conceito + folha de contato em media-src/
npm run media:build     # baixa as escolhidas em content/picks-it.json → public/img/it/<id>.jpg (960×720) + credits.json
```

Foto ruim? Troque o índice em `content/picks-it.json` (veja `media-src/sheet-<lição>.jpg`) ou mude o `query` do conceito em `content/it.json` e rode `media:images` de novo.

## Adicionar conteúdo

Edite `content/it.json` (unidades → lições → conceitos `{ id, text, pt, query }`) e rode os três comandos de mídia. Outro idioma: crie `content/<lang>.json` e passe o idioma aos scripts.

## Adicionar um novo tipo de aula

1. `src/types.ts` — declare a tela (`interface MinhaTela { kind: 'minha-tela'; ... }`) e inclua em `Screen`.
2. `src/exercises/MinhaTela.tsx` — componente que recebe `ExerciseProps` e chama `onDone({ correct, wrong })`.
3. `src/exercises/registry.ts` — registre em `EXERCISES` (o TypeScript reclama se faltar).
4. `src/lib/plan.ts` — gere a tela num modo existente ou crie um modo novo em `MODES`.

O player (progresso, pausa, pular, placar, retomar) funciona igual para qualquer tipo.

## Estrutura

```
content/          curso (it.json) e escolha de fotos (picks-it.json)
public/           imagens e áudios gerados, servidos estáticos
scripts/          geração de mídia (Python)
src/components/   Home e LessonPlayer
src/exercises/    tipos de tela (Intro, PickImage, PickText, Speak) + registry
src/lib/          plano da lição, nota de pronúncia, fala, áudio, progresso
tests/            testes de núcleo
```

## Créditos

Fotos do [Wikimedia Commons](https://commons.wikimedia.org/) sob licenças livres — autores e licenças em `public/img/it/credits.json`. Vozes neurais geradas com `edge-tts`.
