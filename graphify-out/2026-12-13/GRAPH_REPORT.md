# Graph Report - immersio  (2026-12-13)

## Corpus Check
- Corpus is ~30,831 words - fits in a single context window. You may not need a graph.

## Summary
- 320 nodes · 857 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.85)
- Token cost: 59,150 input · 0 output

## Community Hubs (Navigation)
- Exercícios e Conteúdo
- Navegação e Estudo
- Player de Lição e Ajustes
- Scripts de Mídia (Python)
- Plano de Lição e Testes
- App, Perfis e Topbar
- Dependências npm
- Specs de Design e Deploy
- Fala e Pronúncia
- Config TypeScript
- Barra de Progresso

## God Nodes (most connected - your core abstractions)
1. `LessonPlayer()` - 27 edges
2. `react` - 17 edges
3. `say()` - 17 edges
4. `Study()` - 15 edges
5. `Speak()` - 15 edges
6. `PhotoCard()` - 15 edges
7. `compilerOptions` - 15 edges
8. `Home()` - 12 edges
9. `text()` - 12 edges
10. `lessonSummary()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `One-line segmented progress bar replacing wrapping dots` --semantically_similar_to--> `Segmented progress bar (green/yellow/red, clickable)`  [INFERRED] [semantically similar]
  docs/superpowers/specs/2026-12-11-curso-completo-design.md → README.md
- `build job (npm ci, test, build, upload dist)` --conceptually_related_to--> `Test 'every phrase brings at most one new word' (tests/core.test.ts)`  [INFERRED]
  .github/workflows/deploy.yml → docs/superpowers/specs/2026-12-12-ordem-das-palavras-design.md
- `build job (npm ci, test, build, upload dist)` --references--> `index.html SPA shell (#root, loads /src/main.tsx)`  [INFERRED]
  .github/workflows/deploy.yml → index.html
- `Curso completo, escrita, perfis e barra de progresso — design` --rationale_for--> `Course: intro lesson + 20 units x 4 lessons (654 concepts)`  [INFERRED]
  docs/superpowers/specs/2026-12-11-curso-completo-design.md → README.md
- `Photographable, visually distinct concepts per lesson` --rationale_for--> `Course: intro lesson + 20 units x 4 lessons (654 concepts)`  [INFERRED]
  docs/superpowers/specs/2026-12-11-curso-completo-design.md → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **CI deploy pipeline: test, build SPA, publish to GitHub Pages** — _github_workflows_deploy_deploy_to_github_pages, _github_workflows_deploy_build, _github_workflows_deploy_deploy, index_root [INFERRED 0.85]
- **Word-order enforcement: one-new-word rule, chunk flag, test, content** — docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_rule, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_chunk_flag, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_one_new_word_test, readme_content_it_json [EXTRACTED 1.00]
- **Progressive lesson design across modes** — readme_lesson_modes, docs_superpowers_specs_2026_12_11_curso_completo_design_licao_principal_blocos, docs_superpowers_specs_2026_12_11_curso_completo_design_escrita_staircase, docs_superpowers_specs_2026_12_12_ordem_das_palavras_design_mode_locking [INFERRED 0.85]

## Communities (12 total, 2 thin omitted)

### Community 0 - "Exercícios e Conteúdo"
Cohesion: 0.13
Nodes (37): react, Intro(), PickImage(), PickText(), ExerciseProps, Mark, PhotoCard(), PlayIcon() (+29 more)

### Community 1 - "Navegação e Estudo"
Cohesion: 0.12
Nodes (40): BottomNav(), ITEMS, Home(), ICONS, nextLesson(), trailStep(), GROUPS, LESSONS (+32 more)

### Community 2 - "Player de Lição e Ajustes"
Cohesion: 0.11
Nodes (35): KIND_LABEL, LessonPlayer(), resume(), ORDER, SettingsPanel(), EXERCISES, NEEDS_MIC, CheckIcon() (+27 more)

### Community 3 - "Scripts de Mídia (Python)"
Cohesion: 0.11
Nodes (14): main(), run(), synth(), api(), cmd_build(), cmd_candidates(), safe(), commons() (+6 more)

### Community 4 - "Plano de Lição e Testes"
Cohesion: 0.11
Nodes (26): buildPlan(), chunk(), options(), planScreens(), rng(), shuffle(), spreadAnswers(), WRITE_STAGES (+18 more)

### Community 5 - "App, Perfis e Topbar"
Cohesion: 0.17
Nodes (24): react-dom, App(), parse(), Avatar(), Profiles(), GearIcon(), ProfileMenu(), Topbar() (+16 more)

### Community 6 - "Dependências npm"
Cohesion: 0.07
Nodes (26): dependencies, react, react-dom, devDependencies, @types/react, @types/react-dom, typescript, vite (+18 more)

### Community 7 - "Specs de Design e Deploy"
Cohesion: 0.10
Nodes (20): build job (npm ci, test, build, upload dist), deploy job (actions/deploy-pages), Deploy to GitHub Pages workflow, Curso completo, escrita, perfis e barra de progresso — design, Escrita mode: 4 stages with staircase interleaving (stage r−i), Main lesson blocks of 4 (present 2+2, repeat, quiz each of 4, mixed questions), "chunk": true fixed expressions in content/it.json, Reinforcement modes locked until main lesson completed (+12 more)

### Community 8 - "Fala e Pronúncia"
Cohesion: 0.22
Nodes (14): MicIcon(), Phase, Speak(), wait(), getSettings(), useSettings(), isMobile(), listen() (+6 more)

### Community 9 - "Config TypeScript"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

## Knowledge Gaps
- **7 isolated node(s):** `@types/react`, `@types/react-dom`, `typescript`, `Adding a new exercise type (types.ts, exercises/, registry.ts, plan.ts)`, `Segmented progress bar (green/yellow/red, clickable)` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 89 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Exercícios e Conteúdo` to `Navegação e Estudo`, `Player de Lição e Ajustes`, `App, Perfis e Topbar`, `Dependências npm`, `Fala e Pronúncia`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **What connects `@types/react`, `@types/react-dom`, `typescript` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Exercícios e Conteúdo` be split into smaller, more focused modules?**
  _Cohesion score 0.1267345050878816 - nodes in this community are weakly interconnected._
- **Should `Navegação e Estudo` be split into smaller, more focused modules?**
  _Cohesion score 0.11840888066604996 - nodes in this community are weakly interconnected._
- **Should `Player de Lição e Ajustes` be split into smaller, more focused modules?**
  _Cohesion score 0.10661268556005399 - nodes in this community are weakly interconnected._
- **Should `Scripts de Mídia (Python)` be split into smaller, more focused modules?**
  _Cohesion score 0.11229946524064172 - nodes in this community are weakly interconnected._
- **Should `Plano de Lição e Testes` be split into smaller, more focused modules?**
  _Cohesion score 0.11491935483870967 - nodes in this community are weakly interconnected._