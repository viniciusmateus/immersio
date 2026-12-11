# Curso completo, escrita, perfis e barra de progresso — design

Pedido (2026-12-11): curso completo estilo imersão com Lição introdutória + Unidades 1–20 (temas fixados pelo usuário),
lições de escrita progressivas, correção do quiz de imagens, cadastro por usuário com progresso salvo,
barra de progresso sem scroll, publicar no GitHub Pages. O usuário delegou todas as decisões.

## Objetivos
- Conteúdo de todas as unidades, cada lição com foto real + voz nativa por conceito.
- Modo **Escrita** que aumenta a dificuldade aos poucos e intercala os estágios.
- Depois de aprender um bloco de palavras, o quiz pergunta por **todas** elas.
- Perfis separados (progresso e configurações por pessoa), com backup do progresso.
- Player cabe na tela: nada de scroll causado pela barra de progresso.

## Não-objetivos
- Servidor próprio / login com senha (o site é estático no GitHub Pages).
- Gramática explícita ou tradução durante a lição (o método é imersão; a tradução fica escondida).

## Abordagens consideradas
**Cadastro**
1. *Perfis locais no navegador + exportar/importar JSON* — **escolhida**. Funciona no GitHub Pages sem conta em
   serviço externo; o armazenamento fica atrás de um módulo (`lib/profiles.ts`) para trocar por nuvem depois.
2. Supabase/Firebase com login — sincroniza entre aparelhos, mas exige criar e administrar uma conta externa
   e chaves; fica como evolução.
3. Login por GitHub OAuth — precisa de backend para trocar o token; descartado.

**Conteúdo**
1. *Fotos do Wikimedia Commons escolhidas por folha de contato + vozes edge-tts* — **escolhida** (pipeline atual).
2. Imagens geradas por IA — consistentes, mas fogem da proposta de "fotos reais" e precisam de chave paga.

## Estrutura do curso
- Unidade 0 "Lição introdutória": 1 lição (pessoas e ações, 12 conceitos).
- Unidades 1–20: 4 lições × 8 conceitos. Cada conceito = frase curta + foto + áudio normal/lento.
- Conceitos são escolhidos para serem **fotografáveis** e visualmente distintos dentro da lição
  (o quiz mostra 4 fotos). Temas abstratos (passado/futuro) usam fotos de resultado/intenção
  ("prato vazio" = *Ha mangiato tutto*, "nuvens escuras" = *Pioverà*).

## Lição principal (correção)
Blocos de até 4 conceitos: apresentação 2+2 → repetir em voz alta → **quiz com cada um dos 4** (opções = o bloco) →
a partir do 2º bloco, 2 perguntas mistas com tudo já visto. No fim: revisão mista (só áudio, leitura, fala, escrita).

## Escrita (novo modo)
Estágios por conceito, nesta ordem:
1. **Completar** — frase com letras faltando (caixinhas), com foto e áudio.
2. **Ver e ouvir** — foto + áudio, digita a frase inteira.
3. **Só ver** — só a foto.
4. **Só ouvir** — ditado, sem foto.

Intercalação em "escada": na rodada *r* entram os conceitos *i* com estágio *r−i*; assim cada tela mistura
conceitos em estágios diferentes e ninguém faz o mesmo estágio duas vezes seguidas.
Correção: ignora maiúsculas e pontuação; acento faltando é aceito com aviso (exceto no nível Perfeccionista);
erro mostra letra a letra e deixa tentar de novo; após 3 erros mostra a resposta. Botões para à è é ì ò ù.

## Perfis
- Tela "Quem está estudando?" na primeira visita; criar perfil = nome + cor.
- Progresso e configurações ficam sob a chave do perfil; o progresso antigo migra para o primeiro perfil criado.
- Menu do perfil: trocar, exportar progresso (.json), importar, excluir (com confirmação na própria tela).

## Barra de progresso
Uma barra segmentada de uma linha (um segmento por tela; verde/amarelo/vermelho; atual destacada; clicável)
+ contador "12 / 40". Substitui as bolinhas que quebravam linha e geravam scroll.

## Decisões deixadas para a execução
Textos exatos de cada conceito, escolha de fotos, cores das unidades, detalhes visuais.
