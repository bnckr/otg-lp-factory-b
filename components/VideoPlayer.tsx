'use client';

import { useEffect, useRef, useState } from 'react';

// Vídeo informado: https://youtube.com/shorts/0J8hdnKLbhA
// A URL de "shorts" é só de visualização; o embed usa sempre o formato /embed/{id}.
const VIDEO_ID = '0J8hdnKLbhA';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface VideoPlayerProps {
  onRealInteraction: () => void; // dispara ViewContent/view_content
  onVideoCompleted: () => void; // libera o quiz
}

export default function VideoPlayer({
  onRealInteraction,
  onVideoCompleted,
}: VideoPlayerProps) {
  const playerRef = useRef<any>(null);
  const hasFiredInteraction = useRef(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Evita recarregar o script se outro componente já injetou a API
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }

    const initPlayer = () => {
      playerRef.current = new window.YT.Player('yt-vsl-player', {
        videoId: VIDEO_ID,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: () => setIsReady(true),
          onStateChange: (event: any) => {
            const state = event.data;

            // PLAYING = 1. Primeira vez que o usuário efetivamente dá play
            // (não conta autoplay/load) -> interação real.
            if (
              state === window.YT.PlayerState.PLAYING &&
              !hasFiredInteraction.current
            ) {
              hasFiredInteraction.current = true;
              onRealInteraction();
            }

            // ENDED = 0. Regra de liberação do quiz escolhida: vídeo é curto
            // (Short), então exigimos ele completo em vez de um percentual.
            // Limitação: usuário que pular via seek pode disparar ENDED sem
            // assistir tudo - documentado no README como trade-off aceito.
            if (state === window.YT.PlayerState.ENDED) {
              onVideoCompleted();
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      playerRef.current?.destroy?.();
    };
  }, [onRealInteraction, onVideoCompleted]);

  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-panel shadow-xl">
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/50">
            Carregando vídeo...
          </div>
        )}
        <div id="yt-vsl-player" className="h-full w-full" />
      </div>
    </div>
  );
}
