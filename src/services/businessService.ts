import { supabase, isSupabaseConfigured } from '../supabase/client';
import { toRow, fromRow } from '../supabase/caseMapping';
import { TABLES } from '../supabase/tables';
import { generateUUID } from '../utils/uuid';
import type { Business, BusinessStatus } from '../models/business.model';
import { slugify } from '../utils/slugify';

export { slugify };

function assertConfigured() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não está configurado.');
  }
}

export const businessService = {
  async isSlugAvailable(slug: string, ignoreBusinessId?: string): Promise<boolean> {
    assertConfigured();
    const { data, error } = await supabase!
      .from(TABLES.BUSINESSES)
      .select('id')
      .eq('slug', slug)
      .is('deleted_at', null)
      .limit(1);
    if (error) throw error;
    if (!data || data.length === 0) return true;
    return data[0].id === ignoreBusinessId;
  },

  /** Generates a unique slug from a base name, appending -2, -3... if taken. */
  async generateUniqueSlug(name: string): Promise<string> {
    const base = slugify(name) || 'loja';
    let candidate = base;
    let attempt = 1;
    while (!(await this.isSlugAvailable(candidate))) {
      attempt += 1;
      candidate = `${base}-${attempt}`;
    }
    return candidate;
  },

  /**
   * Auto-creates a draft business right after sign-up (called from
   * AuthContext). Idempotente ao nível da base de dados: se já existir uma
   * loja para este owner (ver índice único da migração 0006), o INSERT
   * falha com "duplicate key" e devolvemos a loja já existente em vez de
   * criar uma segunda — é o que evita órfãos mesmo que ensureProfile()
   * seja chamado duas vezes em paralelo.
   */
  async createDraftForOwner(ownerId: string, ownerName: string): Promise<Business> {
    assertConfigured();
    const safeName = ownerName || 'minha-loja';
    const baseSlug = slugify(safeName) || 'loja';
    let slug = await this.generateUniqueSlug(safeName);
    const now = new Date().toISOString();

    // Uma loja em onboarding de outro utilizador não é visível pela RLS de
    // leitura pública, por isso o slug pode parecer livre e o INSERT falhar
    // com 23505. Nesse caso geramos um sufixo e tentamos novamente.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const business: Business = {
        id: generateUUID(),
        ownerId,
        name: `Loja de ${safeName}`.trim(),
        slug,
        businessType: 'outros',
        theme: 'azul',
        status: 'onboarding',
        plan: 'free',
        createdAt: now,
        updatedAt: now,
      };
      const { error } = await supabase!.from(TABLES.BUSINESSES).insert(toRow(business));
      if (!error) return business;

      if (error.code === '23505') {
        // Outra chamada concorrente já criou a loja deste owner primeiro —
        // devolve-a em vez de propagar o erro.
        const existing = await this.getByOwnerId(ownerId);
        if (existing) return existing;
        slug = `${baseSlug}-${generateUUID().slice(0, 8)}`;
        continue;
      }
      throw error;
    }

    throw new Error('Não foi possível criar a loja. Tente novamente.');
  },

  async getById(businessId: string): Promise<Business | null> {
    assertConfigured();
    const { data, error } = await supabase!
      .from(TABLES.BUSINESSES)
      .select('*')
      .eq('id', businessId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw error;
    return fromRow<Business>(data);
  },

  async getBySlug(slug: string): Promise<Business | null> {
    assertConfigured();
    const { data, error } = await supabase!
      .from(TABLES.BUSINESSES)
      .select('*')
      .eq('slug', slug)
      .is('deleted_at', null)
      .limit(1);
    if (error) throw error;
    if (!data || data.length === 0) return null;
    return fromRow<Business>(data[0]);
  },

  async getByOwnerId(ownerId: string): Promise<Business | null> {
    assertConfigured();
    const { data, error } = await supabase!
      .from(TABLES.BUSINESSES)
      .select('*')
      .eq('owner_id', ownerId)
      .is('deleted_at', null)
      .limit(1);
    if (error) throw error;
    if (!data || data.length === 0) return null;
    return fromRow<Business>(data[0]);
  },

  async update(businessId: string, patch: Partial<Business>): Promise<void> {
    assertConfigured();
    const { error } = await supabase!
      .from(TABLES.BUSINESSES)
      .update(toRow({ ...patch, updatedAt: new Date().toISOString() }))
      .eq('id', businessId);
    if (error) throw error;
  },

  async setStatus(businessId: string, status: BusinessStatus): Promise<void> {
    await this.update(businessId, { status });
  },

  /**
   * Lojas activas mais recentes — usado na homepage institucional para
   * mostrar exemplos reais de lojas criadas na plataforma (secção
   * "Exemplos de Lojas"). Só devolve o mínimo necessário para um cartão
   * de vitrine; nunca falha em silêncio para o resto do site — quem chama
   * decide o que mostrar caso a consulta falhe ou a lista venha vazia.
   */
  async listActive(limitCount = 8): Promise<Business[]> {
    assertConfigured();
    const { data, error } = await supabase!
      .from(TABLES.BUSINESSES)
      .select('*')
      .eq('status', 'active')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(limitCount);
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Business>(row)).filter((b): b is Business => b !== null);
  },
};
