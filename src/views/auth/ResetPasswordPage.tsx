'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import AuthLayout from '../shared/AuthLayout';
import { authService } from '../../services/authService';
import { supabase } from '../../supabase/client';

type SessionState = 'checking' | 'ready' | 'missing';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [sessionState, setSessionState] = useState<SessionState>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      setSessionState('missing');
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      // Não sobrepor um estado 'ready' definido pelo evento de recuperação.
      setSessionState((current) =>
        current === 'checking' ? (data.session ? 'ready' : 'missing') : current
      );
    });

    // Supabase parses the recovery tokens from the URL hash and emits a
    // SIGNED_IN/PASSWORD_RECOVERY event shortly after mount.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setSessionState('ready');
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.updatePassword(password);
      setDone(true);
      setTimeout(() => router.replace('/painel'), 1800);
    } catch (err: any) {
      setError(err.message ?? 'Não foi possível actualizar a senha.');
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Definir nova senha" subtitle="Escolha uma senha nova para a sua conta.">
      {sessionState === 'checking' ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin text-blue-600" size={24} />
        </div>
      ) : sessionState === 'missing' ? (
        <div className="text-center py-4">
          <AlertTriangle className="mx-auto text-amber-500 mb-3" size={30} />
          <p className="text-sm text-slate-600">
            Este link de recuperação é inválido ou já expirou. Pede um novo email de recuperação.
          </p>
          <Link
            href="/recuperar-senha"
            className="inline-block mt-4 text-blue-600 hover:text-blue-700 font-semibold text-sm"
          >
            Pedir novo link
          </Link>
        </div>
      ) : done ? (
        <div className="text-center py-4">
          <CheckCircle2 className="mx-auto text-emerald-600 mb-3" size={32} />
          <p className="text-sm text-slate-600">
            Senha actualizada com sucesso. A redireccionar para o painel…
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
              Nova senha
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
              Confirmar senha
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Repete a nova senha"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm rounded-lg py-2.5 transition-colors flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Actualizar senha
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
