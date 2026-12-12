# Ordem das palavras no curso (2026-12-12)

## Problema
Na lição "Animais e cores" (Unidade 1) apareciam frases como "una macchina rossa" sem que "macchina" ou "rosso"
tivessem sido ensinados antes. O mesmo acontecia em ~77 frases do curso. Também dava para abrir Escutar, Ler,
Escrita e Pronúncia de uma lição antes da lição principal, que é onde as palavras são apresentadas.

## Regra
- Cada conceito traz **no máximo uma palavra nova** (palavras gramaticais como artigos, preposições, "è", "sono"
  não contam). Ex.: primeiro "una macchina", depois "una macchina rossa" (só "rossa" é nova).
- Expressões fixas e nomes compostos ("Come stai?", "il pronto soccorso", "la Torre di Pisa") são marcados com
  `"chunk": true` em `content/it.json` e ensinados inteiros com a foto.
- O teste `every phrase brings at most one new word` (tests/core.test.ts) verifica o curso todo.
- Escutar, Ler, Escrita e Pronúncia ficam bloqueados até a lição principal daquela lição ser concluída
  (Unidades e Estudar).

## Abordagens consideradas
1. **Reordenar/ajustar conteúdo + marcar expressões fixas (escolhida):** poucas fotos novas, regra checada por teste.
2. Criar um conceito com foto para cada palavra nova (~150 fotos novas): mais fiel, mas muito mais curadoria.
3. Só bloquear os modos de reforço: não resolve frases com duas palavras novas dentro da lição principal.

## Mudanças de conteúdo
- u1l2 vira: gatto, cane, cavallo, uccello, **una macchina**, **una porta**, un fiore (veio da u1l3),
  una mela verde, una macchina rossa, un fiore giallo, una porta blu.
- Profissões (u3l4) e loja (u4l4) simplificadas: "Il contadino lavora.", "il muratore", "Lei compra la frutta." etc.
- Fotos: leite com um copo só; ovo com um ovo só.
