# OTG LP Factory — Opção B (VSL + Quiz + IA + E-mail)

Landing page de lançamento com vídeo embedado, quiz condicional, formulário
de lead, upload de print com identificação por IA e e-mail de boas-vindas
personalizado.

## Como rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha as chaves reais
npm run dev
```

Acesse `http://localhost:3000`.

## Variáveis de ambiente

Veja `.env.example`. Nenhuma chave é usada no frontend — `OPENAI_API_KEY`
e `RESEND_API_KEY` só existem nas API routes (`/api/analyze-print` e
`/api/send-email`), que rodam no servidor.

## Decisões técnicas (resumo)

- **Next.js App Router**: permite construir o front e as duas rotas de
  servidor necessárias (proxy de IA e envio de e-mail) em um único projeto,
  sem precisar manter um backend separado.
- **Vídeo**: o vídeo informado é um YouTube Short (`0J8hdnKLbhA`), embedado
  via YouTube IFrame API em vez de um simples `<iframe>` estático, porque
  precisamos detectar estado de reprodução (play / ended) para liberar o
  quiz somente após interação real.
- **Regra de liberação do quiz**: quiz libera quando o vídeo atinge o
  evento `ENDED`. Escolhida por ser um vídeo curto (Short); assistir até o
  fim é uma barreira de interação mais simples e defensável do que medir
  um percentual arbitrário. **Limitação conhecida**: um usuário pode dar
  seek até o final sem assistir de fato — trade-off aceito para o escopo
  do teste.
- **IA/OCR**: `/api/analyze-print` chama a API de vision da **OpenAI (modelo
  `gpt-4o`)**, usando `response_format: json_object` para forçar uma
  resposta estruturada (`betting_house`, `confidence`, `evidence`),
  evitando parsing frágil de texto livre. A chave (`OPENAI_API_KEY`) só
  existe no servidor.
- **E-mail**: `/api/send-email` gera o corpo do e-mail dinamicamente via
  **OpenAI (`gpt-4o`)** — o prompt recebe nome, respostas do quiz e casa
  identificada, e instrui o modelo a não repetir os dados como lista, mas
  incorporá-los num texto natural. O envio de fato é feito via **Resend**.
  Isso cumpre a exigência de "nunca template fixo com variáveis trocadas":
  o texto é gerado por completo a cada envio.
- **Tracking**: todas as chamadas de Meta Pixel e GA4 passam por
  `lib/tracking.ts`, para manter um único ponto de auditoria dos eventos.

## Correções de conformidade com o briefing

- **E-mail sempre é enviado**, mesmo quando a IA não identifica a casa de
  apostas (fallback exigido no item "Se a casa não for identificada, o
  fluxo deve ter fallback claro sem quebrar o lead"). O prompt de geração
  do e-mail já trata o caso `bettingHouse: null` sem inventar informação.
- **Limite de tamanho de upload documentado**: 5MB, validado tanto no
  componente (`UploadPrint.tsx`) quanto na API route (`analyze-print`),
  conforme exigido em "Campo de upload... com limite máximo documentado".
- **Prompt de identificação ajustado**: a primeira versão do prompt listava
  marcas famosas como exemplo (Bet365, BetMGM etc.), o que fazia o modelo
  recusar nomes genéricos ou de apps de simulação (ex: "Casa das Apostas").
  O prompt agora instrui o modelo a ler literalmente o texto/logo exibido
  na tela, em vez de validar contra uma lista de marcas conhecidas.

## Eventos de tracking implementados

| Evento | Onde dispara |
|---|---|
| `PageView` / `page_view` | Carregamento da página (`app/layout.tsx`) |
| `ViewContent` / `view_content` | Primeiro play real do vídeo |
| `Lead` / `generate_lead` | Submit validado do formulário |
| `lead_qualified` (GA4) | IA identifica a casa de apostas com sucesso |

## Pendências para produção

- Persistência de leads (hoje o fluxo é apenas client-side + chamadas
  pontuais às rotas; não há banco de dados).
- Testes automatizados dos componentes e das rotas.
- Validar custo/latência do `gpt-4o` em produção e considerar rate
  limiting nas rotas `/api/analyze-print` e `/api/send-email` (ambas
  recebem requisições diretas do usuário final).
- Validar domínio de envio no Resend (SPF/DKIM) para evitar cair em spam.
- Considerar cache ou fallback de template estático caso a chamada à
  OpenAI para gerar o e-mail falhe, para não perder o lead por completo.
