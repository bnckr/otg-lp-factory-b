# Defesa da stack

## Linguagem, framework e hospedagem

Escolhi **Next.js (App Router)** com **TypeScript** e **Tailwind CSS**,
hospedado na **Vercel**.

**Por quê Next.js**: como meu ponto forte é front-end e minha confiança em
backend é menor, precisava de uma stack que me desse UI rica sem me obrigar
a manter um servidor separado. O App Router do Next.js resolve isso: o
mesmo projeto contém tanto a página (`app/page.tsx`) quanto as duas rotas
de servidor que o teste exige (`app/api/analyze-print` e
`app/api/send-email`), como **API Routes** — funções isoladas que rodam no
servidor da Vercel, sem eu precisar provisionar ou administrar
infraestrutura.

**Por quê TypeScript**: tipagem estática pega erros de contrato entre
componentes (por exemplo, entre o que `UploadPrint` espera receber da API e
o que a API de fato retorna) antes de virar bug em produção. Custou alguns
ajustes de tipagem ao longo do desenvolvimento (ex: compatibilizar o tipo
`QuizAnswers` com o tipo genérico esperado pela função de tracking), mas
esse é exatamente o tipo de erro que prefiro descobrir em tempo de build,
não em produção.

**Por quê Tailwind CSS**: agilidade para estilizar de forma consistente sem
sair escrevendo CSS solto — importante para manter a responsividade
(exigida explicitamente no teste) sem gastar tempo desproporcional nisso.

**Por quê Vercel**: é a plataforma de deploy com integração nativa ao
Next.js, oferece HTTPS, variáveis de ambiente seguras e link público
gratuito em minutos — resolvendo diretamente o requisito de entrega de "link
público acessível para teste em desktop e mobile".

## Serviços externos

**OpenAI (`gpt-4o`)** para dois usos:
1. **Visão computacional**, em `/api/analyze-print`, para identificar a
   casa de apostas a partir do print enviado.
2. **Geração de texto**, em `/api/send-email`, para compor o corpo do
   e-mail de boas-vindas de forma realmente personalizada — não um
   template com variáveis trocadas.

Optei por usar o mesmo provedor para as duas tarefas por simplicidade de
gestão de credenciais (uma única `OPENAI_API_KEY`), assumindo o trade-off de
ficar mais dependente de um único provedor externo.

**Resend** para envio transacional de e-mail. Escolhido pela simplicidade de
integração com Next.js (SDK oficial, poucas linhas de código) e por ter um
plano gratuito suficiente para o escopo do teste.

**YouTube IFrame API** para o vídeo informado (um YouTube Short). Optei por
usar a API de eventos do player, em vez de um `<iframe>` estático, porque
o teste exige detectar quando o usuário teve uma "interação real" com o
vídeo antes de liberar o quiz — isso só é possível monitorando o estado do
player (`PLAYING`, `ENDED`), não apenas embedando o vídeo.

## Organização e segurança

- **Separação de responsabilidades**: componentes de UI (`/components`),
  lógica de tracking centralizada (`/lib/tracking.ts`), e integrações
  externas isoladas em API routes (`/app/api`). Isso facilita auditoria —
  qualquer disparo de evento de Pixel/GA4 passa por um único arquivo.
- **Nenhuma chave exposta no frontend**: `OPENAI_API_KEY` e
  `RESEND_API_KEY` só existem nas API routes, nunca em componentes React.
  Variáveis com prefixo `NEXT_PUBLIC_` (Pixel ID, GA4 ID) são as únicas
  expostas ao navegador — o que é esperado e não representa risco, já que
  esses IDs são públicos por natureza (aparecem no HTML de qualquer site
  que os usa).
- **`.env.example`** documenta todas as variáveis necessárias sem expor
  valores reais.
- **Tratamento de erros em camadas**: cada API route tem try/catch e
  retorna mensagens amigáveis; o frontend trata tanto sucesso quanto
  falha de forma explícita (ex: tela de sucesso com mensagem diferente
  caso o envio de e-mail falhe).
- **Validações**: limite de tamanho de upload (5MB) documentado e
  validado tanto no componente quanto na API route; validação de
  e-mail/telefone no formulário; proteção contra reenvio duplicado do
  lead.

## Uma decisão que valeu a pena documentar

Durante os testes, percebi que a IA não identificava corretamente um app
chamado "Casa das Apostas" porque o prompt original citava marcas famosas
como exemplo (Bet365, BetMGM etc.), e isso enviesava o modelo a rejeitar
nomes genéricos ou de simulação. Ajustei o prompt para instruir a IA a ler
literalmente o texto/logo visível na tela, em vez de validar contra uma
lista de marcas conhecidas. Isso me pareceu importante registrar porque
mostra que a stack (e o uso de IA em particular) não é só "plugar uma API",
mas também iterar sobre como ela é instruída até cobrir casos reais.

## O que eu faria diferente com mais tempo

- Testes automatizados (unitários para os componentes, e2e para o funil
  completo).
- Rate limiting nas rotas que envolvem custo por chamada de API.
- Fallback de template estático para o e-mail, caso a geração via IA falhe.
- Persistência de leads em banco de dados, em vez de apenas repassar os
  dados adiante nas chamadas de API.
