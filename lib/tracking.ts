// lib/tracking.ts
// Centraliza os disparos de Meta Pixel e GA4 para essa LP.
// Mantém as chamadas fbq/gtag em um único lugar, facilitando auditoria
// e evitando disparos duplicados ou fora de ordem.

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

type TrackPayload = Record<string, unknown>;

function fireMetaPixel(event: string, payload?: TrackPayload) {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', event, payload);
  }
}

function fireGA4(event: string, payload?: TrackPayload) {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', event, payload);
  }
}

/** Disparado quando o usuário interage de fato com o vídeo (play real, não autoplay). */
export function trackVideoInteraction() {
  fireMetaPixel('ViewContent', { content_name: 'VSL Grupo WhatsApp' });
  fireGA4('view_content', {
    video_start: true,
    lead_source: 'vsl_landing_page',
  });
}

/** Disparado no submit validado do formulário (nome, e-mail, telefone). */
export function trackLeadSubmitted(quizAnswers: TrackPayload) {
  fireMetaPixel('Lead', {
    content_name: 'VSL Grupo WhatsApp',
    lead_source: 'vsl_landing_page',
  });
  fireGA4('generate_lead', {
    form_name: 'vsl_quiz_lead',
    lead_source: 'vsl_landing_page',
    ...quizAnswers,
  });
}

/** Disparado quando a IA identifica a casa de apostas com sucesso. */
export function trackLeadQualified(bettingHouse: string, confidence: number) {
  fireGA4('lead_qualified', {
    betting_house_detected: bettingHouse,
    ai_confidence: confidence,
  });
}
