# Immersio no Google Play: requisitos legais e de política

Levantamento de 16/12/2026, feito a partir das páginas de ajuda do Play Console ("Criar e configurar seu app" 9859152, "Preparar seu app para revisão" 9859455, "Dados do usuário" 10144311, "Segurança dos dados" 10787469, "Exclusão de contas" 13327111) e do que o código do app faz de verdade.

## Como o app trata dados (base de tudo abaixo)

| O quê | Onde fica | Sai do aparelho? |
|---|---|---|
| Nome/apelido do perfil, cor, progresso, configurações | `localStorage` (`src/lib/profiles.ts`) | Não |
| Backup exportado (.json) | Arquivo que o usuário salva | Só se o usuário compartilhar |
| Voz (atividades de fala) | Web Speech API (`src/lib/speech.ts`) | **Sim**: o Chrome/Android envia o áudio ao reconhecimento de voz do Google. A gravação local (`MediaRecorder`) fica só na memória |
| IP / dados de requisição | Logs do GitHub Pages e do Google Fonts | Sim, como em qualquer site |

Não há login, servidor próprio, analytics, anúncios nem SDKs de terceiros.

## O que já foi adequado no projeto

- **Política de Privacidade** em `public/privacidade.html`, publicada em `https://viniciusmateus.github.io/immersio/privacidade.html`. É HTML estático, público, sem login, sem PDF e com HTTPS. Cobre: identificação, cada dado e sua finalidade, terceiros (Google e GitHub), bases legais da LGPD, permissões, segurança, retenção, **exclusão (âncora `#excluir-dados`)**, direitos do art. 18, crianças, transferência internacional, alterações e contato.
- **Termos de Uso** em `public/termos.html`. Cobrem licença de uso, propriedade intelectual, conteúdo de terceiros, **procedimento para pedir remoção de foto ou correção de crédito**, nota de pronúncia como estimativa, perda de dados locais, limitação de responsabilidade dentro do CDC, compras pelo Google Play, lei brasileira e foro do consumidor.
- **Créditos** em `public/creditos.html`: autor, licença (com link) e página de origem de cada uma das 972 imagens, mais o aviso de alteração (recorte e redimensionamento) e de ShareAlike. Antes havia só um link para o `credits.json` cru, o que não atende de forma clara a exigência de atribuição das licenças CC BY e CC BY-SA, que cobrem cerca de 720 fotos.
- **Aviso em destaque antes do pedido do microfone** (`LessonPlayer.tsx`): diz o que é coletado (áudio), para onde vai (Google), para quê (nota) e o que não é guardado, com botão afirmativo e uma opção "Continuar sem fala". Atende a regra de divulgação em destaque e consentimento.
- **Aceite dos termos** na criação do perfil (`Profiles.tsx`): "Ao começar, você concorda com…".
- **Configurações › Sobre e privacidade**: links para Privacidade, Termos, Créditos e "Como apagar seus dados" (o Play exige a política acessível **dentro** do app).
- Rodapé da Home com os mesmos links.
- `sw.js`: abrir uma página legal não substitui mais a tela offline do app.

## Pendente antes de publicar (você)

1. **E-mail de contato**: por enquanto as páginas apontam para https://github.com/viniciusmateus/immersio/issues; quando o e-mail dedicado existir, coloque-o em `public/privacidade.html` e `public/termos.html` (procure "Página de contato"). Use o mesmo e-mail no Play Console, porque ele fica público na loja.
2. **Áudios gerados com `edge-tts`: maior risco jurídico do projeto.** O `edge-tts` usa um serviço interno do recurso "Ler em voz alta" do Microsoft Edge, e não uma API licenciada. Usar esses áudios num produto distribuído, principalmente pago, pode violar os termos da Microsoft. Recomendação: regerar os áudios com um serviço licenciado para uso comercial, como o Azure AI Speech, que tem as mesmas vozes neurais. O texto do curso é curto, então o custo deve ser de poucos dólares. O `scripts/audio.py` já tem o ponto de troca (`synth`).
3. **Imagens geradas por IA (105, Recraft via OpenRouter)**: confirme nos termos do Recraft e do OpenRouter que imagens geradas por API podem ser usadas comercialmente.
4. **Direito de imagem (CF art. 5º, X; Código Civil art. 20)**: fotos do Commons com pessoas identificáveis têm licença do fotógrafo, mas não necessariamente autorização da pessoa retratada para uso comercial. O risco é baixo num app educativo, e os Termos já trazem procedimento de remoção. Para reduzir mais, prefira fotos sem rosto identificável ou geradas por IA nos conceitos com pessoas, sobretudo crianças.
5. **Marca "Immersio"**: pesquise no INPI (classes 9 e 41) antes de investir no nome.
6. **Google Fonts**: carregar as fontes do servidor do Google envia o IP do usuário ao Google. Isso já está declarado na política. Hospedar as fontes no próprio app elimina esse terceiro e ajuda no modo offline.

## Respostas sugeridas no Play Console (Conteúdo do app)

**Política de Privacidade**: `https://viniciusmateus.github.io/immersio/privacidade.html`

**Anúncios**: Não, o app não contém anúncios.

**Acesso ao app**: Todas as funcionalidades estão disponíveis sem restrições de acesso (não há login).

**Público-alvo e conteúdo**: marque **13–15, 16–17 e 18+** e **não** marque faixas abaixo de 13. Marcar menores de 13 coloca o app na Política para Famílias, que restringe SDKs e serviços como o reconhecimento de voz do Google. O texto da política e dos termos já diz "a partir de 13 anos". Responda que o app não foi feito para atrair crianças.

**Classificação de conteúdo (IARC)**: categoria Educação/Referência. Responda com honestidade, inclusive sobre referências a **álcool** (vinho e cerveja aparecem em lições de comida e restaurante) e sobre o tema "Emergências". Sem violência, sexo, apostas ou interação entre usuários.

**Segurança dos dados**: abordagem conservadora. Declarar a mais não gera punição; declarar a menos gera.
- Coleta ou compartilha dados? **Sim**.
- Todos os dados são criptografados em trânsito? **Sim** (HTTPS).
- Os usuários podem pedir a exclusão dos dados? **Sim**. Link: `https://viniciusmateus.github.io/immersio/privacidade.html#excluir-dados`.
- Tipo **Áudio › Gravações de voz**: coletado = Sim; compartilhado = Não (o Google atua como prestador de serviço); **processado de forma efêmera = Sim**; coleta **opcional**; finalidade **Funcionalidade do app**.
- Nenhum outro tipo de dado: nome, progresso e configurações não saem do aparelho, e o Play não considera "coleta" o que fica só no dispositivo.

**Contas**: "O app permite criar conta?" **Não**. Perfis são locais, sem login e sem servidor, e contas criadas e operadas offline ficam fora do escopo da regra de exclusão. A política ainda assim explica como apagar tudo.

**Recursos financeiros, saúde, notícias, governo**: Não.

**Permissões**: só `RECORD_AUDIO` e `INTERNET`. Nenhuma está na lista de permissões sensíveis que exigem o formulário de declaração.

## Página da loja

- Nome do app: no máximo **30 caracteres**. "Immersio — aprenda vendo, ouvindo e falando" tem 43, então use, por exemplo, "Immersio: Idiomas por Imersão" (29).
- Descrição curta: até 80 caracteres. Descrição completa: até 4.000.
- Ícone 512×512, recurso gráfico 1024×500 e de 2 a 8 capturas de tela do celular.
- Não use nomes ou logotipos de outros apps de idiomas na descrição nem nas palavras-chave. Isso infringe marca e viola a política de metadados.

## Empacotamento (lembrete técnico)

O app é PWA. O caminho natural é uma **Trusted Web Activity** (Bubblewrap ou PWABuilder). A TWA exige `/.well-known/assetlinks.json` na **raiz do domínio**: `https://viniciusmateus.github.io/.well-known/assetlinks.json`. Em GitHub Pages de projeto (`/immersio/`), isso exige o repositório `viniciusmateus.github.io` ou um domínio próprio. Um domínio próprio também dá um endereço mais profissional para a política. Contas pessoais novas no Play precisam de teste fechado com pelo menos 12 testadores por 14 dias antes da produção, e o app deve atender ao nível de API alvo vigente.
