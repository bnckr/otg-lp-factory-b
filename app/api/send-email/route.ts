import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

// Esta rota faz duas coisas no servidor (nunca no client, por causa das chaves):
// 1. Gera o texto do e-mail dinamicamente via OpenAI, usando nome, respostas
//    do quiz e casa de apostas identificada — não pode ser template fixo.
// 2. Envia o e-mail de fato via Resend.

interface QuizAnswers {
  experience_level?: string;
  main_goal?: string;
  watch_frequency?: string;
}

interface SendEmailBody {
  name: string;
  email: string;
  bettingHouse?: string | null;
  quizAnswers?: QuizAnswers;
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, bettingHouse, quizAnswers }: SendEmailBody =
      await req.json();

    if (!name || !email || !isValidEmail(email)) {
      return NextResponse.json(
        { success: false, message: 'Dados insuficientes para envio.' },
        { status: 400 }
      );
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    const emailFrom = process.env.EMAIL_FROM;
    const whatsappLink = process.env.WHATSAPP_CHANNEL_LINK;

    if (!openaiKey || !resendKey || !emailFrom || !whatsappLink) {
      return NextResponse.json(
        { success: false, message: 'Serviço de e-mail indisponível no momento.' },
        { status: 500 }
      );
    }

    const emailHtml = await generatePersonalizedEmail({
      name,
      bettingHouse: bettingHouse ?? null,
      quizAnswers: quizAnswers ?? {},
      whatsappLink,
      apiKey: openaiKey,
    });

    const resend = new Resend(resendKey);

    const { error } = await resend.emails.send({
      from: emailFrom,
      to: email,
      subject: `${name}, seu acesso ao Grupo VIP está pronto`,
      html: emailHtml,
    });

    if (error) {
      console.error('Erro ao enviar via Resend:', error);
      return NextResponse.json(
        { success: false, message: 'Falha ao enviar o e-mail.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro na rota send-email:', error);
    return NextResponse.json(
      { success: false, message: 'Erro ao enviar e-mail.' },
      { status: 500 }
    );
  }
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

interface GenerateEmailParams {
  name: string;
  bettingHouse: string | null;
  quizAnswers: QuizAnswers;
  whatsappLink: string;
  apiKey: string;
}

// Gera o corpo do e-mail via OpenAI. O prompt exige explicitamente que o
// texto varie de acordo com os dados do lead, evitando um "template fixo
// com variáveis trocadas" (que tecnicamente ainda seria um template fixo).
async function generatePersonalizedEmail({
  name,
  bettingHouse,
  quizAnswers,
  whatsappLink,
  apiKey,
}: GenerateEmailParams): Promise<string> {
  const context = `
Nome do lead: ${name}
Casa de apostas identificada no print: ${bettingHouse ?? 'não identificada'}
Nível de experiência: ${quizAnswers.experience_level ?? 'não informado'}
Principal objetivo: ${quizAnswers.main_goal ?? 'não informado'}
Frequência de acompanhamento: ${quizAnswers.watch_frequency ?? 'não informado'}
Link do Canal do WhatsApp: ${whatsappLink}
`;

  const prompt = `Escreva o corpo de um e-mail de boas-vindas em HTML simples (apenas
tags básicas: <p>, <strong>, <a>, <br>), em português do Brasil, para o lead
descrito abaixo. O e-mail deve:
- Saudar o lead pelo nome.
- Citar a casa de apostas identificada, se houver, de forma natural (se não
  houver, não invente e siga sem citar).
- Considerar as respostas do quiz (nível de experiência, objetivo, frequência)
  para adaptar o tom e o conteúdo — não repita as respostas literalmente como
  uma lista, incorpore-as na mensagem.
- Incluir uma chamada clara para entrar no Canal do WhatsApp usando o link
  fornecido.
- Ter tom próximo e direto, sem soar como um template genérico.
- Incluir, ao final, um aviso curto de "conteúdo para maiores de 18 anos,
  aposte com responsabilidade, sem garantia de ganhos".
- Ter entre 80 e 150 palavras no corpo principal (fora o aviso).

Responda APENAS com o HTML do corpo do e-mail, sem markdown, sem comentários,
sem explicações.

Dados do lead:
${context}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      temperature: 0.7,
      max_tokens: 500,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API respondeu ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  const html: string | undefined = data?.choices?.[0]?.message?.content;

  if (!html) {
    throw new Error('Resposta da OpenAI sem conteúdo para o e-mail.');
  }

  return html;
}
