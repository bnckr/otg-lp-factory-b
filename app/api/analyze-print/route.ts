import { NextRequest, NextResponse } from 'next/server';

// Esta rota existe só para proteger a chave da API de IA/OCR.
// Ela nunca deve ser exposta ao navegador (por isso mora no servidor,
// não no componente de upload).

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();

    if (!image || typeof image !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Imagem não enviada corretamente.' },
        { status: 400 }
      );
    }

    // Limite documentado no briefing ("com limite máximo documentado").
    // Base64 infla ~33% o tamanho original; 7MB de string cobre ~5MB de imagem.
    const MAX_BASE64_LENGTH = 7 * 1024 * 1024;
    if (image.length > MAX_BASE64_LENGTH) {
      return NextResponse.json(
        { success: false, message: 'Imagem muito grande. Envie um arquivo de até 5MB.' },
        { status: 413 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: 'Serviço de análise indisponível no momento.' },
        { status: 500 }
      );
    }

    const aiData = await callVisionAPI(image, apiKey);

    if (!aiData.betting_house) {
      return NextResponse.json({
        success: false,
        message: 'Não foi possível identificar a casa de apostas no print.',
      });
    }

    return NextResponse.json({
      success: true,
      betting_house: aiData.betting_house,
      confidence: aiData.confidence,
      evidence: aiData.evidence,
    });
  } catch (error) {
    console.error('Erro ao chamar a API de visão:', error);
    return NextResponse.json(
      { success: false, message: 'Erro ao processar a imagem.' },
      { status: 500 }
    );
  }
}

interface VisionResult {
  betting_house: string | null;
  confidence: number;
  evidence: string;
}

// Chamada real à API de vision da OpenAI (modelo gpt-4o, que aceita imagem).
// A chave nunca sai do servidor - o front só fala com /api/analyze-print.
async function callVisionAPI(
  imageBase64: string,
  apiKey: string
): Promise<VisionResult> {
  const prompt = `Você recebe o print de uma tela de um app/site de apostas
onde o usuário já está logado (home, saldo, perfil ou histórico de apostas).

Sua tarefa é identificar o NOME da casa de apostas exibido na tela — geralmente
aparece no topo (header/app bar), no logo, ou em textos como "bem-vindo a...".

IMPORTANTE:
- Leia literalmente o texto/logo visível na tela, mesmo que o nome não seja
  uma marca famosa ou não esteja na sua base de conhecimento prévio. Se o
  cabeçalho do app mostra um nome (ex: "Casa das Apostas", "Bet365", "app
  genérico X"), retorne exatamente esse nome como aparece.
- Só retorne null se realmente não houver NENHUM nome ou logo de casa de
  apostas visível na imagem (ex: print cortado, tela em branco, imagem não
  relacionada a apostas).
- Não deixe de reconhecer um nome só por parecer genérico, fictício ou de
  simulação — o objetivo é ler o que está escrito, não validar se é uma
  marca real de mercado.

Responda ESTRITAMENTE em JSON, sem texto fora do JSON, no formato:
{"betting_house": string ou null, "confidence": número entre 0 e 1, "evidence": string curta citando o texto/elemento visual exato que levou à identificação}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageBase64, detail: 'high' } },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API respondeu ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  const rawContent: string | undefined = data?.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw new Error('Resposta da OpenAI sem conteúdo.');
  }

  let parsed: VisionResult;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    throw new Error('Resposta da OpenAI não é um JSON válido.');
  }

  return {
    betting_house: parsed.betting_house ?? null,
    confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0,
    evidence: parsed.evidence ?? '',
  };
}
