# Immersio — aprenda vendo, ouvindo e falando

[![Deploy](https://github.com/viniciusmateus/immersio/actions/workflows/deploy.yml/badge.svg)](https://github.com/viniciusmateus/immersio/actions/workflows/deploy.yml)

**▶ Experimente:** https://viniciusmateus.github.io/immersio/

Curso de idiomas por imersão — **italiano, inglês, espanhol, francês e alemão** — nada de tradução. Você vê fotos reais, ouve uma voz nativa e associa, depois repete em voz alta e recebe uma nota de pronúncia palavra por palavra.

## Curso

Lição introdutória + 20 unidades × 4 lições · **972 conceitos**, cada um com foto real e voz nativa (normal e lenta), nos 5 idiomas.

Na primeira visita o app pergunta qual idioma a pessoa quer aprender e guarda a escolha no navegador (`immersio.lang`). Cada perfil tem seu idioma e progresso separado por idioma; trocar é pelo selo de idioma no topo.

| | Unidade | Lições |
|---|---|---|
| Introdução | Lição introdutória | Pessoas e ações |
| Unidade 1 | Conceitos básicos do idioma | Comida e bebida · Animais e cores · Números e quantidades · Grande, pequeno e como está |
| Unidade 2 | Cumprimentos e apresentações | Cumprimentos · Quem é quem · Sim, não e como me sinto · Dia, noite e datas |
| Unidade 3 | Trabalho e escola | Na escola · Estudando · No trabalho · Trabalhando |
| Unidade 4 | Compras | Roupas · Na loja · Frutas e verduras · Comprando |
| Unidade 5 | Viagem | Transportes · Aeroporto e estação · Pela cidade · Viajando |
| Unidade 6 | Passado e futuro | O que já aconteceu · O que vai acontecer · Estações e clima · Festas e datas |
| Unidade 7 | Amigos e vida social | Com os amigos · Programas · Esportes · Emoções |
| Unidade 8 | Refeições e férias | Pratos · À mesa · No restaurante · Férias |
| Unidade 9 | Casa e saúde | Cômodos · Móveis · O corpo · Saúde |
| Unidade 10 | Vida e mundo | Natureza · Animais selvagens · O mundo · Ciclo da vida |
| Unidade 11 | Coisas do dia a dia | De manhã · Objetos do dia a dia · Tarefas de casa · À noite |
| Unidade 12 | Lugares e eventos | Lugares da cidade · Eventos · Onde está? · Banco e correios |
| Unidade 13 | Turismo e recreação | Pontos turísticos · Passeando · Lazer ao ar livre · No hotel |
| Unidade 14 | Profissões e passatempos | Profissões · Mais profissões · Passatempos · Música |
| Unidade 15 | Em casa e na cidade | A cidade · No campo · Ferramentas e consertos · Vizinhança |
| Unidade 16 | Estilo e bem-estar pessoal | Acessórios · Cuidados pessoais · Bem-estar · Descrevendo pessoas |
| Unidade 17 | Comércio e indústria | A indústria · Negócios · Agricultura e energia · Comércio |
| Unidade 18 | Artes e estudos acadêmicos | Artes visuais · Ciências · Universidade · Palco e letras |
| Unidade 19 | Situações de emergência | Emergências · Primeiros socorros · Clima extremo · Pedindo ajuda |
| Unidade 20 | Família e comunidade | A família · Comunidade · Momentos em família · Animais de estimação |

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

Cada lição tem 8 **conceitos** (foto + frase + áudio) e cinco modos:

| Modo | O que faz |
|---|---|
| **Lição principal** | Blocos de 4: apresenta 2 + 2 fotos narradas → você repete cada uma → escolhe a foto de **cada uma das 4** → perguntas mistas com blocos anteriores. No fim, revisão mista (só áudio, leitura, escrita, fala). |
| **Escutar** | Só áudio, texto escondido: escolha a foto. |
| **Ler** | Uma foto, quatro frases: escolha a certa; depois o inverso. |
| **Escrita** | Cada frase sobe 4 degraus — completar letras (foto + áudio) → ver e ouvir → só ver → só ouvir (ditado) — intercalados com as outras frases. Botões para à è é ì ò ù; acento faltando vira aviso (erro no Perfeccionista). |
| **Pronúncia** | Só fala, frase por frase. |

Erro conta no placar mas você continua tentando até acertar (o certo sempre aparece). Barra de progresso embaixo (um segmento por tela, sempre numa linha): verde = de primeira, amarelo = acertou depois de errar, vermelho = pulou/falhou; clique para voltar a qualquer tela.

**Teclado:** `1–4` escolhem · `Espaço` fala · `Enter` continua · `P` pausa · `Esc` sai.

## Perfis

Na primeira visita você cria um perfil (nome + cor). Cada perfil tem seu próprio progresso e configurações, guardados **neste navegador** (o site é estático, sem servidor). No menu do avatar: trocar de perfil, **exportar progresso** (arquivo .json) e excluir; na tela de perfis, **restaurar de um arquivo** — é assim que se leva o progresso para outro aparelho. Para sincronizar pela nuvem, troque a implementação de `src/lib/profiles.ts`.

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
python scripts/audio.py <lang>   # edge-tts: vozes neurais do idioma (lista em content/phrases/<lang>.json), normal + lenta
npm run media:images    # Wikimedia Commons ("Quality images" primeiro): 8 candidatas por conceito + folha de contato em media-src/
npm run media:build     # baixa as escolhidas em content/picks-it.json → public/img/it/<id>.jpg (960×720) + credits.json
```

Foto ruim? Troque o índice em `content/picks-it.json` (veja `media-src/sheet-<lição>.jpg`) ou mude o `query` do conceito em `content/course.json` e rode `media:images` de novo.

## Adicionar conteúdo

O curso é centrado no conceito, não na tradução:

- `content/course.json` — unidades → lições → conceitos `{ id, pt, query, speaker? }`: a foto e o significado, iguais para todos os idiomas.
- `content/phrases/<lang>.json` — a frase de cada conceito naquele idioma (`phrases`), vozes, `say` (como a voz deve ler) e `chunk`.

Novo conceito: acrescente em `course.json` e a frase em cada `phrases/<lang>.json` (os testes acusam o que faltar). Novo idioma: crie `phrases/<lang>.json`, registre em `src/lib/languages.ts` e rode `python scripts/audio.py <lang>` e `python scripts/companion.py <lang>`. As fotos são compartilhadas (`public/img/it/`).

## Adicionar um novo tipo de aula

1. `src/types.ts` — declare a tela (`interface MinhaTela { kind: 'minha-tela'; ... }`) e inclua em `Screen`.
2. `src/exercises/MinhaTela.tsx` — componente que recebe `ExerciseProps` e chama `onDone({ correct, wrong })`.
3. `src/exercises/registry.ts` — registre em `EXERCISES` (o TypeScript reclama se faltar).
4. `src/lib/plan.ts` — gere a tela num modo existente ou crie um modo novo em `MODES`.

O player (progresso, pausa, pular, placar, retomar) funciona igual para qualquer tipo.

## Estrutura

```
content/          curso (course.json), frases por idioma (phrases/) e escolha de fotos (picks-it.json)
public/           imagens e áudios gerados, servidos estáticos
scripts/          geração de mídia (Python)
src/components/   Home (unidades), LessonPlayer, Profiles, SettingsPanel
src/exercises/    tipos de tela (Intro, PickImage, PickText, Speak, Write) + registry
src/lib/          plano da lição, notas de pronúncia/escrita, fala, áudio, progresso, perfis
docs/             design do curso
tests/            testes de núcleo
```

## Créditos

Fotos do [Wikimedia Commons](https://commons.wikimedia.org/) sob licenças livres — autores e licenças em `public/img/it/credits.json`. Vozes neurais geradas com `edge-tts`.
