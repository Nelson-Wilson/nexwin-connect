import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  IS_PROD,
  IS_SUPABASE_CONFIGURED,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from '../config/env';

export const isSupabaseConfigured = IS_SUPABASE_CONFIGURED;

let supabase: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    if (!IS_PROD) console.log('✅ Supabase inicializado com sucesso.');
  } catch (error) {
    console.error('❌ Falha ao inicializar o Supabase:', error);
  }
} else if (IS_PROD) {
  console.error('❌ CRÍTICO: Variáveis de ambiente do Supabase não configuradas em produção!');
} else {
  console.warn(
    '⚠️ Supabase não configurado. A usar dados em memória e uploads locais apenas em desenvolvimento.'
  );
}

export { supabase };
