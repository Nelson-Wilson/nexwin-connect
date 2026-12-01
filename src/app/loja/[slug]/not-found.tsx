import Link from 'next/link';
import { Store } from 'lucide-react';

export default function StoreNotFound() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="w-14 h-14 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
        <Store size={26} />
      </span>
      <p className="text-5xl font-display font-bold text-blue-600/30">404</p>
      <h1 className="text-xl font-bold text-slate-900">Loja não encontrada</h1>
      <p className="text-sm text-slate-500 max-w-md">
        Esta loja não existe ou ainda não foi publicada.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
      >
        Voltar ao início
      </Link>
    </div>
  );
}
