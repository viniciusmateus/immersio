# Graph Report - immersio  (2026-12-17)

## Corpus Check
- 69 files · ~60,826 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .css 1)

## Summary
- 479 nodes · 1223 edges · 21 communities (18 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `015a314b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Exercícios e Conteúdo
- Navegação e Estudo
- course.test.ts
- Scripts de Mídia (Python)
- core.test.ts
- App.tsx
- Dependências npm
- Specs de Design e Deploy
- course.ts
- Config TypeScript
- Barra de Progresso
- vite-env.d.ts
- Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design
- Review Focus
- CLAUDE.md
- similar.ts
- LessonPlayer.tsx
- settings.ts
- Imagens da Unidade 2: Cumprimentos e apresentações
- plan.ts
- install.ts

## God Nodes (most connected - your core abstractions)
1. `LessonPlayer()` - 26 edges
2. `react` - 19 edges
3. `say()` - 18 edges
4. `Speak()` - 16 edges
5. `PhotoCard()` - 15 edges
6. `Study()` - 15 edges
7. `compilerOptions` - 15 edges
8. `SpeakerButton()` - 13 edges
9. `imageUrl()` - 13 edges
10. `App()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Fala livre` --references--> `say()`  [INFERRED]
  docs/superpowers/specs/2026-12-13-licoes-12-frases-fala-livre-companion-design.md → src/lib/audio.ts
- `Task 3: Modos de reforço sem repetir o tipo` --references--> `listen()`  [INFERRED]
  docs/superpowers/plans/2026-12-13-licoes-12-frases-fala-livre-companion.md → src/lib/speech.ts
- `Plano da lição principal (`planScreens`, modo main)` --references--> `planScreens()`  [INFERRED]
  docs/superpowers/specs/2026-12-13-licoes-12-frases-fala-livre-companion-design.md → src/lib/plan.ts
- `Review Focus` --references--> `loadRun()`  [INFERRED]
  docs/superpowers/plans/2026-12-13-licoes-12-frases-fala-livre-companion.md → src/lib/progress.ts
- `Pendente antes de publicar (você)` --references--> `synth()`  [INFERRED]
  docs/play-store/README.md → scripts/audio.py

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Word-order enforcement: one-new-word rule, chunk flag, test, content** — docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_rule, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_chunk_flag, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_test, readme_content_it_json [EXTRACTED 1.00]
- **CI deploy pipeline: test, build SPA, publish to GitHub Pages** — _github_workflows_deploy_deploy_to_github_pages, _github_workflows_deploy_build, _github_workflows_deploy_deploy, index_root [INFERRED 0.85]
- **Progressive lesson design across modes** — readme_lesson_modes, docs_superpowers_specs_2026_12_11_curso_completo_design_licao_principal_blocos, docs_superpowers_specs_2026_12_11_curso_completo_design_escrita_staircase, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_mode_locking [INFERRED 0.85]

## Communities (21 total, 3 thin omitted)

### Community 0 - "Exercícios e Conteúdo"
Cohesion: 0.11
Nodes (48): react, Intro(), PickImage(), PickText(), NEEDS_MIC, ExerciseProps, Mark, MicIcon() (+40 more)

### Community 1 - "Navegação e Estudo"
Cohesion: 0.09
Nodes (41): BottomNav(), ITEMS, Home(), ICONS, nextLesson(), trailStep(), ORDER, GROUPS (+33 more)

### Community 2 - "course.test.ts"
Cohesion: 0.09
Nodes (13): vite, @vitejs/plugin-react, byId, conflicts, course, ctx(), lessons, MODES (+5 more)

### Community 3 - "Scripts de Mídia (Python)"
Cohesion: 0.06
Nodes (35): Como o app trata dados (base de tudo abaixo), Empacotamento (lembrete técnico), Immersio no Google Play: requisitos legais e de política, O que já foi adequado no projeto, Pendente antes de publicar (você), Página da loja, Respostas sugeridas no Play Console (Conteúdo do app), main() (+27 more)

### Community 4 - "core.test.ts"
Cohesion: 0.41
Nodes (9): Companion(), Mark, markAt(), marksUrl(), MEDIA_CACHE, offlineUrls(), randomStart(), trackUrl() (+1 more)

### Community 5 - "App.tsx"
Cohesion: 0.16
Nodes (29): react-dom, App(), parse(), Avatar(), Profiles(), GearIcon(), ProfileMenu(), Topbar() (+21 more)

### Community 6 - "Dependências npm"
Cohesion: 0.08
Nodes (24): dependencies, react, react-dom, devDependencies, @types/react, @types/react-dom, typescript, vite (+16 more)

### Community 7 - "Specs de Design e Deploy"
Cohesion: 0.10
Nodes (20): build job (npm ci, test, build, upload dist), deploy job (actions/deploy-pages), Deploy to GitHub Pages workflow, Curso completo, escrita, perfis e barra de progresso — design, Escrita mode: 4 stages with staircase interleaving (stage r−i), Main lesson blocks of 4 (present 2+2, repeat, quiz each of 4, mixed questions), "chunk": true fixed expressions in content/it.json, Reinforcement modes locked until main lesson completed (+12 more)

### Community 8 - "course.ts"
Cohesion: 0.11
Nodes (19): byId, conflicts, COURSE, lessons, translations, translateCourse(), Course, IntroScreen (+11 more)

### Community 9 - "Config TypeScript"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 12 - "Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design"
Cohesion: 0.17
Nodes (11): Abordagens consideradas, Companion, Conteúdo, Deixado ao construtor, Desenho, Fala livre, Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design, Não-objetivos / anti-objetivos (+3 more)

### Community 13 - "Review Focus"
Cohesion: 0.18
Nodes (10): Global Constraints, Lições de 12 frases, fala livre e áudio companion — plano, Review Focus, Task 0: Fechar o trabalho anterior, Task 1: Escada de degraus no modo principal, Task 2: Exercício de fala livre, Task 3: Modos de reforço sem repetir o tipo, Task 4: Vocabulário novo (+4 por lição) (+2 more)

### Community 15 - "similar.ts"
Cohesion: 0.24
Nodes (13): ARTICLES, base(), BEFORE_NOUN, conflictRule(), IRREGULAR, MANY, minimalPair(), nouns() (+5 more)

### Community 16 - "LessonPlayer.tsx"
Cohesion: 0.11
Nodes (40): KIND_LABEL, LessonPlayer(), resume(), SettingsPanel(), EXERCISES, CheckIcon(), CrossIcon(), findLesson() (+32 more)

### Community 17 - "settings.ts"
Cohesion: 0.21
Nodes (11): profileKey(), Difficulty, LEVELS, ADVANCE_DELAY, current, DEFAULTS, listeners, load() (+3 more)

### Community 18 - "Imagens da Unidade 2: Cumprimentos e apresentações"
Cohesion: 0.29
Nodes (6): Imagens da Unidade 2: Cumprimentos e apresentações, Lição 1: Cumprimentos, Lição 2: Quem é quem, Lição 3: Sim, não e como me sinto, Lição 4: Dia, noite e datas, Regras para todas as imagens

### Community 19 - "plan.ts"
Cohesion: 0.27
Nodes (12): buildPlan(), chunk(), MODES, PlanContext, planScreens(), shuffle(), spaced(), spreadAnswers() (+4 more)

### Community 20 - "install.ts"
Cohesion: 0.29
Nodes (8): changed(), install(), InstallPrompt, listeners, snapshot(), standalone(), useInstall(), installState

## Knowledge Gaps
- **7 isolated node(s):** `@types/react`, `@types/react-dom`, `typescript`, `One-line segmented progress bar replacing wrapping dots`, `Segmented progress bar (green/yellow/red, clickable)` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 153 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Exercícios e Conteúdo` to `Navegação e Estudo`, `core.test.ts`, `App.tsx`, `Dependências npm`, `LessonPlayer.tsx`, `settings.ts`, `install.ts`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **What connects `@types/react`, `@types/react-dom`, `typescript` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Exercícios e Conteúdo` be split into smaller, more focused modules?**
  _Cohesion score 0.10902255639097744 - nodes in this community are weakly interconnected._
- **Why does `loadRun()` connect `LessonPlayer.tsx` to `Review Focus`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `Navegação e Estudo` be split into smaller, more focused modules?**
  _Cohesion score 0.09351432880844646 - nodes in this community are weakly interconnected._
- **Why does `Review Focus` connect `Review Focus` to `LessonPlayer.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `course.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09333333333333334 - nodes in this community are weakly interconnected._