# Lições de 12 frases, fala livre e áudio companion — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** lições com 12 frases e sem repetição de tipo, exercício de fala sem modelo, e um companion de áudio por unidade que toca em laço e funciona offline.

**Architecture:** o montador de lições (`src/lib/plan.ts`) passa a dar a cada frase uma escada de degraus (reconhecer → ler → produzir). O conteúdo cresce em `content/it.json`, usando o pipeline de mídia que já existe. O companion é um MP3 por unidade, montado no build por `scripts/companion.py`, tocado por uma tela nova. Um service worker próprio guarda o app e as mídias para uso offline.

**Tech Stack:** React 19 + Vite + TypeScript; testes com `node --test`; scripts Python (edge-tts, Pillow, PyAV).

**Spec:** `docs/superpowers/specs/2026-12-13-licoes-12-frases-fala-livre-companion-design.md`

## Global Constraints

- 12 conceitos por lição, em todas as lições.
- Cada frase é pergunta no máximo 3 vezes na lição principal, e nunca duas vezes no mesmo degrau.
- 4 opções sempre, sem conflito, sem repetir a frase nas 2 telas seguintes (`tests/course.test.ts` continua passando).
- Uma palavra nova por frase (teste existente).
- Sem tradução no companion. Sem dependências npm novas.

## Review Focus

- Sem microfone, o degrau "produzir" vira escrever (`write` / `see`) e a lição continua completa. Teste no Task 1.
- Uma lição concluída pela metade com o plano antigo é retomada: o tamanho do plano muda e ela recomeça, sem travar (comportamento de `loadRun` por tamanho; verificação manual no Task 2).
- O companion continua tocando com a tela apagada: arquivo único com `loop` (verificação manual no Task 5).
- Offline: a lista de unidades e o companion baixado abrem sem rede (verificação manual no Task 6).
- Uma foto nova pode não mostrar o conceito: revisão visual das folhas de contato no Task 4, mais o teste de foto duplicada.

---

### Task 0: Fechar o trabalho anterior
- [ ] Terminar `python scripts/images.py build it` e restaurar as 4 fotos mantidas (esce-di-casa, apre-finestra, porta-borse, dietro-albero) e os créditos delas.
- [ ] `npm test` todo verde (inclui fotos não duplicadas); `npm run build` ok.
- [ ] Revisar visualmente as fotos trocadas e ajustar o `focus` delas.
- [ ] Commit.

### Task 1: Escada de degraus no modo principal
**Files:** Modify `src/lib/plan.ts`, `src/types.ts`; Test `tests/course.test.ts`, `tests/core.test.ts`
**Produces:** `SpeakScreen.free?: boolean`; no modo main, cada alvo é perguntado ≤ 3 vezes, com degraus 1 = pick-image com áudio, 2 = pick-text ou pick-image `silent`, 3 = speak `free` (ou write `see` quando `speech === false`).
- [ ] Testes: em todas as lições (main, `speech` true e false), cada frase tem ≤ 3 perguntas, os tipos (degraus) são distintos e estão em ordem crescente, toda frase chega ao degrau 3, e não há `speak` logo depois de um `intro`.
- [ ] Implementar e rodar os testes antigos (ajustando os que descrevem o comportamento antigo).
- [ ] Commit.

### Task 2: Exercício de fala livre
**Files:** Modify `src/exercises/Speak.tsx`, `src/components/LessonPlayer.tsx` (o filtro `NEEDS_MIC` agora troca `speak` por `write`/`see`, em vez de remover)
- [ ] Com `free`: sem áudio inicial e sem texto ("Diga o que vê"); o botão Dica toca o áudio e conta como ajuda; depois da avaliação, mostra o texto e toca o nativo.
- [ ] Testar no navegador (dev server).
- [ ] Commit.

### Task 3: Modos de reforço sem repetir o tipo
**Files:** `src/lib/plan.ts`, `tests/course.test.ts`
- [ ] Escutar: rodada 1 = pick-image `hideText`; rodada 2 = pick-text com áudio e frases escondidas (`listen`: o texto das opções aparece, a pergunta é só áudio). Pronúncia: 1ª passada com modelo, 2ª passada `free`.
- [ ] Testes: no Escutar, nenhuma frase repete o mesmo tipo; atualizar o teste de "evenly".
- [ ] Commit.

### Task 4: Vocabulário novo (+4 por lição)
**Files:** `content/it.json`, `content/picks-it.json`, `public/img/it/*`, `public/audio/it/*`
- [ ] Escrever os conceitos novos por unidade (id, text, pt, query), obedecendo ao teste de uma palavra nova por frase.
- [ ] `candidates` → folhas → escolher → `focus` → `build` → revisão final; `audio.py` + checagem do primeiro som.
- [ ] Testes de curso verdes (incluir: toda lição tem 12).
- [ ] Commits por bloco de unidades.

### Task 5: Companion — montagem dos áudios
**Files:** Create `scripts/companion.py`; output `public/audio/it/unit-<id>.mp3` + `public/audio/it/unit-<id>.json` (`[{id, start}]`)
- [ ] Cada frase: normal, 2,5 s de silêncio, normal, 3 s de silêncio. Mono, 24 kHz.
- [ ] Verificar a duração e as marcações.
- [ ] Commit.

### Task 6: Companion — tela + offline
**Files:** Create `src/components/Companion.tsx`, `public/sw.js`, `public/manifest.webmanifest`; Modify `src/App.tsx`, `src/components/Units.tsx`, `index.html`, `src/main.tsx`
- [ ] Tela: foto e frase atuais (pelo tempo), play/pausa, `loop`, Media Session, botão "Baixar para ouvir offline" (status salvo).
- [ ] SW: cache-first para `assets/img/audio`, app shell para a navegação.
- [ ] Testar no navegador, incluindo offline pelo DevTools.
- [ ] Commit.
