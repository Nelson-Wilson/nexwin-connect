import { supabase, isSupabaseConfigured } from './client';

/**
 * Legacy catalogue admin auth — always Supabase Auth.
 *
 * There is no local/simulated login: the legacy `/catalogo` admin panel uses
 * the same Supabase project as the multi-tenant platform. Without the
 * `NEXT_PUBLIC_SUPABASE_*` variables, the catalogue can still render its
 * in-memory development seed, but admin login stays disabled.
 */
function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase não está configurado. Define NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

export const loginUser = async (email: string, pass: string): Promise<boolean> => {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({ email, password: pass });

  if (error) {
    console.error('Supabase authentication failed:', error);
    const code = (error as any).code as string | undefined;
    if (
      code === 'invalid_credentials' ||
      error.message?.toLowerCase().includes('invalid login credentials')
    ) {
      throw new Error('Email ou senha inválidos.');
    }
    if (code === 'over_request_rate_limit' || error.status === 429) {
      throw new Error('Muitas tentativas. Tente novamente mais tarde.');
    }
    throw new Error('Erro de autenticação. Verifique a sua ligação.');
  }

  return true;
};

export const logoutUser = async (): Promise<void> => {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
};

export const subscribeToAuthChanges = (
  callback: (user: { email: string | null } | null) => void
) => {
  if (!isSupabaseConfigured || !supabase) {
    callback(null);
    return () => {};
  }

  // Emite o estado inicial imediatamente, para a sessão já persistida não
  // ficar à espera do primeiro evento do Supabase.
  supabase.auth.getSession().then(({ data }) => {
    const user = data.session?.user ?? null;
    callback(user ? { email: user.email ?? null } : null);
  });

  const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    callback(user ? { email: user.email ?? null } : null);
  });

  return () => subscription.subscription.unsubscribe();
};

export { isSupabaseConfigured };
