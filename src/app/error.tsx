'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="w-12 h-12 rounded-full bg-red-500/10 text-red-600 flex items-center justify-center">
        <AlertTriangle size={22} />
      </span>
      <h1 className="text-xl font-bold text-slate-900">Algo correu mal</h1>
      <p className="text-sm text-slate-500 max-w-md">
        Não foi possível carregar esta página. Tenta novamente dentro de instantes.
      </p>
      {error.digest && (
        <p className="text-[10px] font-mono text-slate-400">Código: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
      >
        <RefreshCw size={15} />
        Tentar novamente
      </button>
    </div>
  );
}
