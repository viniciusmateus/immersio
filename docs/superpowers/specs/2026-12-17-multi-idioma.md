# Vários idiomas: curso neutro + frases por idioma

Data: 17/12/2026. O usuário pediu: decidir tudo, curso ligado à foto e ao significado (não tradução do italiano), primeira tela de idioma salva no navegador, pensando no usuário final, logo melhor.

## Decisões

**Conteúdo**
- `content/course.json`: a parte neutra. Unidades, lições, conceitos (`id`, `pt` = significado, `query`/`prompt`/`center` da foto, `speaker` f/m quando a frase é dita na 1ª pessoa por quem aparece na foto) e `confusable` (fotos que servem a duas frases).
- `content/phrases/<lang>.json`: um arquivo por idioma: `language`, `locale`, `name`, `voices`, `phrases` (id → frase), `chunk` (frases ensinadas como bloco), `say` (como a voz deve ler um empréstimo), `voice` (voz fixa de uma frase).
- Cada frase é escrita a partir da foto e do significado em português, no jeito natural do idioma. Não se traduz do italiano.
- Para impedir que duas alternativas sirvam para a mesma foto, vale a regra automática de "mesma coisa" (substantivo em comum), calculada sobre a frase do idioma de referência (italiano, `ref` no conceito). Assim a pergunta é a mesma em todos os idiomas, e um idioma novo não precisa de regras gramaticais próprias. Os grupos `confusable` são por conceito.
- Fotos: uma só pasta (`public/img/it/`, nome mantido para não invalidar caches e créditos) para todos os idiomas. Áudio: `public/audio/<lang>/`.

**App, para o usuário final**
- Primeira visita: tela "Qual idioma você quer aprender?" com cartões grandes (bandeira, nome, uma frase de exemplo no idioma). A escolha fica salva no navegador (`immersio.lang`), e depois vem a criação do perfil (só nome e cor).
- O perfil guarda o idioma atual e o progresso de cada idioma separado (o italiano continua nas chaves antigas, ninguém perde progresso).
- A pílula do idioma no topo abre a mesma tela de idiomas (`#/idiomas`), que mostra o progresso de cada um. Trocar de idioma não apaga nada.
- O app só oferece um idioma depois que ele tem todas as frases e os áudios (teste `languages.test.ts`).

**Logo**: marca nova em SVG (balão de fala com olho e onda de som: ver, ouvir, falar) nas cores da marca. Ícones PWA regerados a partir dela.
