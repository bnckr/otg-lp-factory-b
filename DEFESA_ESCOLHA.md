# Defesa da escolha: Opção B (VSL + Quiz + IA + E-mail)

## Por que escolhi a Opção B e não a A

Escolhi a Opção B — VSL com vídeo embedado, quiz, upload de print, IA para
identificar a casa de apostas e e-mail de boas-vindas personalizado — em vez
da Opção A (LP de Grupo VIP com validação de Pix por IA/OCR).

O motivo principal é honesto e estratégico: meu ponto forte é front-end —
construção de interface, estado de UI, UX de funil e responsividade — e não
tenho a mesma confiança em backend robusto. A Opção A exige lidar com dados
financeiros sensíveis (comprovantes de Pix, valores, bancos), o que pede um
nível de rigor em segurança e tratamento de erros que eu não entregaria com
a mesma qualidade que entrego em UI. A Opção B, por outro lado, tem uma
superfície de "backend" muito menor: as únicas peças de servidor necessárias
são duas rotas finas que fazem proxy para APIs externas (IA de visão e envio
de e-mail) — o restante do valor da entrega está em orquestrar um funil
completo (vídeo → quiz → formulário → upload → confirmação), que é
exatamente onde consigo entregar mais profundidade.

## O que a Opção A teria de diferente

- Fluxo mais linear e objetivo (upload → validação → liberação de CTA),
  com menos estados de UI para gerenciar.
- Maior exigência de segurança e privacidade, por lidar com comprovantes
  de pagamento (dado financeiro sensível).
- Tracking mais simples: `PageView → InitiateCheckout → Purchase`.
- Menor superfície de integração externa (só a API de OCR).

Ou seja, a Opção A é "mais estreita e mais profunda" em um único eixo
(processamento de documento financeiro), enquanto a B é "mais larga",
exigindo orquestrar múltiplas peças (vídeo, quiz, formulário, upload, IA
generativa de texto, e-mail transacional).

## Riscos técnicos que identifiquei na Opção B

1. **Dependência de disponibilidade de APIs de terceiros**: se a OpenAI ou o
   Resend estiverem fora do ar, uma parte do fluxo trava. Mitiguei isso
   garantindo que a IA de identificação da casa tem fallback (o lead não é
   perdido se a IA não identificar), mas o envio de e-mail em si ainda
   depende de o Resend estar disponível.
2. **Regra de "interação real" com o vídeo é aproximada, não perfeita**:
   uso o evento `ENDED` do player do YouTube como critério de liberação do
   quiz. Um usuário pode arrastar a barra de progresso até o final sem
   assistir de fato — um trade-off aceito dado o escopo do teste, mas que
   eu documentaria como limitação conhecida em produção.
3. **Geração de e-mail por IA tem menos previsibilidade que um template
   fixo**: ganhar personalização real custa controle total sobre o texto
   final. Mitiguei com um prompt bem restritivo (tom, tamanho, aviso
   obrigatório de 18+), mas ainda existe uma margem de variação que um
   template estático não teria.

## Compromissos assumidos

- Priorizei profundidade na experiência de front-end (vídeo, quiz, estados
  de loading, validação, feedback de erro) em vez de tentar abraçar as duas
  opções superficialmente.
- Aceitei uma superfície pequena de backend (duas API routes) para poder
  entregar as integrações externas com segurança (chaves nunca expostas no
  cliente), sem precisar construir uma arquitetura de servidor completa.
- Optei por usar a mesma API (OpenAI) tanto para visão computacional quanto
  para geração de texto do e-mail, simplificando a gestão de chaves e
  credenciais, ao custo de ficar mais dependente de um único provedor.

## Como eu evoluiria para produção

- Adicionar persistência de leads (hoje o fluxo é client-side + chamadas
  pontuais, sem banco de dados).
- Implementar rate limiting nas rotas `/api/analyze-print` e
  `/api/send-email`, já que ambas recebem requisições diretas do usuário
  final e envolvem custo de API por chamada.
- Adicionar um fallback de template estático para o e-mail, caso a chamada
  à OpenAI falhe, para nunca perder o lead por completo.
- Rever a regra de liberação do quiz com uma métrica mais robusta que o
  simples evento `ENDED` (ex: tempo mínimo assistido combinado com eventos
  de foco na aba).
