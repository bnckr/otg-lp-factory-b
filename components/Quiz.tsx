'use client';

import { useState } from 'react';

export interface QuizAnswers {
  experience_level: string;
  main_goal: string;
  watch_frequency: string;
}

interface QuizProps {
  unlocked: boolean;
  onComplete: (answers: QuizAnswers) => void;
}

const QUESTIONS: {
  key: keyof QuizAnswers;
  question: string;
  options: string[];
}[] = [
  {
    key: 'experience_level',
    question: 'Qual seu nível de experiência?',
    options: ['Iniciante', 'Intermediário', 'Avançado'],
  },
  {
    key: 'main_goal',
    question: 'Qual seu principal objetivo?',
    options: ['Receber dicas', 'Aprender estratégia', 'Entrar em grupo VIP'],
  },
  {
    key: 'watch_frequency',
    question: 'Com que frequência você acompanha?',
    options: ['Diariamente', 'Algumas vezes por semana', 'Finais de semana'],
  },
];

export default function Quiz({ unlocked, onComplete }: QuizProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-[380px] rounded-2xl border border-white/10 bg-panel/50 p-6 text-center text-sm text-white/40">
        Assista o vídeo até o final para liberar as perguntas.
      </div>
    );
  }

  const current = QUESTIONS[step];
  const isLast = step === QUESTIONS.length - 1;

  function handleSelect(option: string) {
    const updated = { ...answers, [current.key]: option };
    setAnswers(updated);

    if (isLast) {
      onComplete(updated as QuizAnswers);
    } else {
      setStep((s) => s + 1);
    }
  }

  return (
    <div className="mx-auto max-w-[380px] rounded-2xl border border-white/10 bg-panel p-6">
      <p className="mb-1 text-xs uppercase tracking-wide text-accent">
        Pergunta {step + 1} de {QUESTIONS.length}
      </p>
      <h3 className="mb-4 text-lg font-semibold text-white">
        {current.question}
      </h3>
      <div className="flex flex-col gap-2">
        {current.options.map((option) => (
          <button
            key={option}
            onClick={() => handleSelect(option)}
            className="focus-ring rounded-xl border border-white/10 bg-ink px-4 py-3 text-left text-sm text-white/90 transition hover:border-accent hover:bg-white/5"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
