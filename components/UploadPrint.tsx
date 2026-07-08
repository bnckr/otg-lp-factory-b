'use client';

import { ChangeEvent, useState } from 'react';

export interface AnalyzeResult {
  success: boolean;
  betting_house?: string;
  confidence?: number;
  message?: string;
}

interface UploadPrintProps {
  onAnalyzed: (result: AnalyzeResult) => void;
}

export default function UploadPrint({ onAnalyzed }: UploadPrintProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAX_FILE_SIZE_MB = 5;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`Arquivo muito grande. Envie uma imagem de até ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }

    setPreview(URL.createObjectURL(file));
    setLoading(true);

    try {
      const base64 = await fileToBase64(file);

      const res = await fetch('/api/analyze-print', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 }),
      });

      const data: AnalyzeResult = await res.json();

      if (!data.success) {
        setError(
          data.message ||
            'Não conseguimos identificar a casa automaticamente. Vamos continuar mesmo assim.'
        );
      }

      onAnalyzed(data);
    } catch (err) {
      setError('Falha ao processar a imagem. Tente novamente.');
      onAnalyzed({ success: false, message: 'upload_failed' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-[380px] flex-col gap-3 rounded-2xl border border-white/10 bg-panel p-6">
      <label className="focus-ring cursor-pointer rounded-xl border border-dashed border-white/20 px-4 py-6 text-center text-sm text-white/60 transition hover:border-accent">
        {preview ? 'Trocar imagem' : 'Enviar print da casa de apostas'}
        <span className="mt-1 block text-xs text-white/30">
          JPG, PNG ou WEBP, até {MAX_FILE_SIZE_MB}MB
        </span>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={handleFileChange}
        />
      </label>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Preview do print enviado"
          className="max-h-64 w-full rounded-xl object-contain"
        />
      )}

      {loading && (
        <p className="text-center text-sm text-accent">Analisando imagem...</p>
      )}

      {error && <p className="text-center text-sm text-warn">{error}</p>}
    </div>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
