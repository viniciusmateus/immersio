# Graph Report - immersio  (2026-12-17)

## Corpus Check
- 75 files · ~74,340 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .css 1)

## Summary
- 505 nodes · 1311 edges · 16 communities (13 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `015a314b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Exercícios e Conteúdo
- Navegação e Estudo
- plan.ts
- Scripts de Mídia (Python)
- core.test.ts
- App.tsx
- Dependências npm
- Specs de Design e Deploy
- Config TypeScript
- Barra de Progresso
- vite-env.d.ts
- Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design
- Review Focus
- CLAUDE.md
- LessonPlayer.tsx
- Imagens da Unidade 2: Cumprimentos e apresentações

## God Nodes (most connected - your core abstractions)
1. `LessonPlayer()` - 27 edges
2. `react` - 19 edges
3. `say()` - 19 edges
4. `App()` - 16 edges
5. `Study()` - 16 edges
6. `Speak()` - 16 edges
7. `PhotoCard()` - 15 edges
8. `compilerOptions` - 15 edges
9. `SpeakerButton()` - 13 edges
10. `imageUrl()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Fala livre` --references--> `say()`  [INFERRED]
  docs/superpowers/specs/2026-12-13-licoes-12-frases-fala-livre-companion-design.md → src/lib/audio.ts
- `Plano da lição principal (`planScreens`, modo main)` --references--> `planScreens()`  [INFERRED]
  docs/superpowers/specs/2026-12-13-licoes-12-frases-fala-livre-companion-design.md → src/lib/plan.ts
- `Task 3: Modos de reforço sem repetir o tipo` --references--> `listen()`  [INFERRED]
  docs/superpowers/plans/2026-12-13-licoes-12-frases-fala-livre-companion.md → src/lib/speech.ts
- `Decisões` --references--> `say()`  [INFERRED]
  docs/superpowers/specs/2026-12-17-multi-idioma.md → src/lib/audio.ts
- `Decisões` --references--> `chunk()`  [INFERRED]
  docs/superpowers/specs/2026-12-17-multi-idioma.md → src/lib/plan.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Word-order enforcement: one-new-word rule, chunk flag, test, content** — docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_rule, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_chunk_flag, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_test, readme_content_it_json [EXTRACTED 1.00]
- **CI deploy pipeline: test, build SPA, publish to GitHub Pages** — _github_workflows_deploy_deploy_to_github_pages, _github_workflows_deploy_build, _github_workflows_deploy_deploy, index_root [INFERRED 0.85]
- **Progressive lesson design across modes** — readme_lesson_modes, docs_superpowers_specs_2026_12_11_curso_completo_design_licao_principal_blocos, docs_superpowers_specs_2026_12_11_curso_completo_design_escrita_staircase, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_mode_locking [INFERRED 0.85]

## Communities (16 total, 3 thin omitted)

### Community 0 - "Exercícios e Conteúdo"
Cohesion: 0.09
Nodes (55): react, Intro(), PickImage(), PickText(), NEEDS_MIC, ExerciseProps, Mark, MicIcon() (+47 more)

### Community 1 - "Navegação e Estudo"
Cohesion: 0.09
Nodes (46): BottomNav(), ITEMS, Home(), ICONS, nextLesson(), trailStep(), GROUPS, LESSONS (+38 more)

### Community 2 - "plan.ts"
Cohesion: 0.06
Nodes (49): buildCourse(), buildPlan(), chunk(), lessonPlan(), PlanContext, planScreens(), rng(), shuffle() (+41 more)

### Community 3 - "Scripts de Mídia (Python)"
Cohesion: 0.06
Nodes (34): Como o app trata dados (base de tudo abaixo), Empacotamento (lembrete técnico), Immersio no Google Play: requisitos legais e de política, O que já foi adequado no projeto, Pendente antes de publicar (você), Página da loja, Respostas sugeridas no Play Console (Conteúdo do app), main() (+26 more)

### Community 4 - "core.test.ts"
Cohesion: 0.15
Nodes (19): Decisões, Vários idiomas: curso neutro + frases por idioma, Companion(), Mark, markAt(), marksUrl(), MEDIA_CACHE, offlineUrls() (+11 more)

### Community 5 - "App.tsx"
Cohesion: 0.14
Nodes (38): react-dom, App(), parse(), Flag(), STRIPES, Languages(), Logo(), LogoMark() (+30 more)

### Community 6 - "Dependências npm"
Cohesion: 0.06
Nodes (27): dependencies, react, react-dom, devDependencies, @types/react, @types/react-dom, typescript, vite (+19 more)

### Community 7 - "Specs de Design e Deploy"
Cohesion: 0.10
Nodes (20): build job (npm ci, test, build, upload dist), deploy job (actions/deploy-pages), Deploy to GitHub Pages workflow, Curso completo, escrita, perfis e barra de progresso — design, Escrita mode: 4 stages with staircase interleaving (stage r−i), Main lesson blocks of 4 (present 2+2, repeat, quiz each of 4, mixed questions), "chunk": true fixed expressions in content/it.json, Reinforcement modes locked until main lesson completed (+12 more)

### Community 9 - "Config TypeScript"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 12 - "Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design"
Cohesion: 0.17
Nodes (11): Abordagens consideradas, Companion, Conteúdo, Deixado ao construtor, Desenho, Fala livre, Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design, Não-objetivos / anti-objetivos (+3 more)

### Community 13 - "Review Focus"
Cohesion: 0.18
Nodes (10): Global Constraints, Lições de 12 frases, fala livre e áudio companion — plano, Review Focus, Task 0: Fechar o trabalho anterior, Task 1: Escada de degraus no modo principal, Task 2: Exercício de fala livre, Task 3: Modos de reforço sem repetir o tipo, Task 4: Vocabulário novo (+4 por lição) (+2 more)

### Community 16 - "LessonPlayer.tsx"
Cohesion: 0.07
Nodes (53): KIND_LABEL, LessonPlayer(), resume(), GearIcon(), ORDER, SettingsPanel(), EXERCISES, CheckIcon() (+45 more)

### Community 18 - "Imagens da Unidade 2: Cumprimentos e apresentações"
Cohesion: 0.29
Nodes (6): Imagens da Unidade 2: Cumprimentos e apresentações, Lição 1: Cumprimentos, Lição 2: Quem é quem, Lição 3: Sim, não e como me sinto, Lição 4: Dia, noite e datas, Regras para todas as imagens

## Knowledge Gaps
- **7 isolated node(s):** `@types/react`, `@types/react-dom`, `typescript`, `One-line segmented progress bar replacing wrapping dots`, `Segmented progress bar (green/yellow/red, clickable)` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 160 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Exercícios e Conteúdo` to `Navegação e Estudo`, `core.test.ts`, `App.tsx`, `Dependências npm`, `LessonPlayer.tsx`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `say()` (e.g. with `Fala livre` and `Decisões`) actually correct?**
  _`say()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@types/react`, `@types/react-dom`, `typescript` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Exercícios e Conteúdo` be split into smaller, more focused modules?**
  _Cohesion score 0.0877431026684758 - nodes in this community are weakly interconnected._
- **Why does `say()` connect `Exercícios e Conteúdo` to `Lições de 12 frases sem repetição, fala sem modelo e áudio companion — design`, `core.test.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `App()` (e.g. with `parse()` and `currentProfile()`) actually correct?**
  _`App()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Navegação e Estudo` be split into smaller, more focused modules?**
  _Cohesion score 0.08583959899749373 - nodes in this community are weakly interconnected._