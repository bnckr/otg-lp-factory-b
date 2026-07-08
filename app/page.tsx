'use client';

import { useState } from 'react';
import VideoPlayer from '@/components/VideoPlayer';
import Quiz, { QuizAnswers } from '@/components/Quiz';
import LeadForm, { LeadData } from '@/components/LeadForm';
import UploadPrint, { AnalyzeResult } from '@/components/UploadPrint';
import {
  trackVideoInteraction,
  trackLeadSubmitted,
  trackLeadQualified,
} from '@/lib/tracking';

type Stage = 'video' | 'quiz' | 'form' | 'upload' | 'success';

export default function Home() {
  const [stage, setStage] = useState<Stage>('video');
  const [videoUnlocked, setVideoUnlocked] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers | null>(null);
  const [lead, setLead] = useState<LeadData | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  function handleRealInteraction() {
    trackVideoInteraction();
  }

  function handleVideoCompleted() {
    setVideoUnlocked(true);
    setStage('quiz');
  }

  function handleQuizComplete(answers: QuizAnswers) {
    setQuizAnswers(answers);
    setStage('form');
  }

  function handleLeadSubmitted(data: LeadData) {
    setLead(data);
    trackLeadSubmitted({ ...(quizAnswers ?? {}) });
    setStage('upload');
  }

  async function handleAnalyzed(result: AnalyzeResult) {
    if (result.success && result.betting_house) {
      trackLeadQualified(result.betting_house, result.confidence ?? 0);
    }

    // O e-mail deve sair mesmo que a IA não tenha identificado a casa
    // (fallback exigido no briefing) - por isso não depende de result.success.
    if (lead) {
      try {
        const res = await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: lead.name,
            email: lead.email,
            bettingHouse: result.betting_house ?? null,
            quizAnswers: quizAnswers ?? {},
          }),
        });
        const data = await res.json();
        setEmailSent(Boolean(data.success));
      } catch {
        setEmailSent(false);
      }
    }

    setStage('success');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center gap-10 px-4 py-12">
      <header className="text-center">
        <p className="mb-2 text-xs uppercase tracking-widest text-accent">
          Grupo VIP de Dicas
        </p>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Assista, responda e receba seu acesso
        </h1>
        <p className="mt-2 text-sm text-white/50">
          Em poucos minutos você recebe um e-mail personalizado com o link
          para o Canal do WhatsApp.
        </p>
      </header>

      {stage === 'video' && (
        <VideoPlayer
          onRealInteraction={handleRealInteraction}
          onVideoCompleted={handleVideoCompleted}
        />
      )}

      {stage === 'quiz' && (
        <Quiz unlocked={videoUnlocked} onComplete={handleQuizComplete} />
      )}

      {stage === 'form' && <LeadForm onSubmitted={handleLeadSubmitted} />}

      {stage === 'upload' && <UploadPrint onAnalyzed={handleAnalyzed} />}

      {stage === 'success' && (
        <div className="mx-auto max-w-[380px] rounded-2xl border border-accent/30 bg-panel p-6 text-center">
          <h2 className="mb-2 text-lg font-semibold text-white">
            Tudo certo!
          </h2>
          <p className="text-sm text-white/60">
            {emailSent
              ? 'Enviamos um e-mail personalizado para você com o acesso ao Canal do WhatsApp.'
              : 'Recebemos seus dados, mas tivemos uma instabilidade ao enviar o e-mail. Tente novamente em alguns minutos ou entre em contato pelo nosso suporte.'}
          </p>
        </div>
      )}

      <footer className="mt-auto max-w-md text-center text-xs text-white/30">
        Conteúdo destinado a maiores de 18 anos. Aposte com responsabilidade.
        Este material não garante ganhos financeiros.
      </footer>
    </main>
  );
}
