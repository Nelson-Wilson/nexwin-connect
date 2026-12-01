'use client';

import { useEffect, useState } from 'react';
import { Pencil, Trash2, Tag, Loader2 } from 'lucide-react';
import { useBusiness } from '../../../hooks/useBusiness';
import { promotionService } from '../../../services/storeServices';
import type { StorePromotion } from '../../../models/marketing.model';
import { PageHeader, EmptyState } from '../components/PageHeader';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import ImageUploader from '../components/ImageUploader';
import { FormField, inputClass } from '../components/FormField';

export default function PromotionsPage() {
  const { business } = useBusiness();
  const [promotions, setPromotions] = useState<StorePromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<StorePromotion | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<StorePromotion | null>(null);

  const load = async () => {
    if (!business) return;
    setLoading(true);
    try {
      const list = await promotionService.listByBusiness(business.id);
      setPromotions(list);
    } catch (err) {
      console.error('Falha ao carregar promoções:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business]);

  if (!business) return null;

  const handleDelete = async () => {
    if (!toDelete) return;
    await promotionService.remove(toDelete.id);
    setToDelete(null);
    load();
  };

  const toggleActive = async (promotion: StorePromotion) => {
    await promotionService.update(promotion.id, { active: !promotion.active });
    load();
  };

  return (
    <div className="p-8 max-w-4xl">
      <PageHeader
        title="Promoções"
        description="Campanhas e descontos que aparecem na tua loja."
        actionLabel="Nova promoção"
        onAction={() => setEditing('new')}
      />

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-blue-600" size={24} />
        </div>
      ) : promotions.length === 0 ? (
        <EmptyState
          icon={<Tag size={32} />}
          title="Ainda não tens promoções"
          description="Cria a primeira campanha para destacar os teus produtos."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {promotions.map((promotion) => (
            <div key={promotion.id} className="ui-card rounded-xl overflow-hidden">
              <div className="aspect-video bg-slate-50">
                {promotion.bannerImage && (
                  <img
                    src={promotion.bannerImage}
                    alt={promotion.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-sm font-semibold text-slate-900">{promotion.title}</p>
                  <button
                    onClick={() => toggleActive(promotion)}
                    className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full shrink-0 ${
                      promotion.active
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-slate-500/10 text-slate-500'
                    }`}
                  >
                    {promotion.active ? 'Ativa' : 'Inativa'}
                  </button>
                </div>
                <p className="text-xs font-bold text-blue-600 mb-1">{promotion.discount}</p>
                <p className="text-xs text-slate-500 line-clamp-2 mb-3">{promotion.description}</p>
                {promotion.code && (
                  <p className="text-[11px] text-slate-500 mb-3">
                    Código: <span className="font-mono font-semibold text-slate-900">{promotion.code}</span>
                  </p>
                )}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditing(promotion)}
                    className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                    aria-label="Editar promoção"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => setToDelete(promotion)}
                    className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-500/10 transition-colors"
                    aria-label="Eliminar promoção"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <PromotionFormModal
          businessId={business.id}
          promotion={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Eliminar promoção"
          message={`Tens a certeza que queres eliminar "${toDelete.title}"?`}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}

function PromotionFormModal({
  businessId,
  promotion,
  onClose,
  onSaved,
}: {
  businessId: string;
  promotion: StorePromotion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [id] = useState(promotion?.id ?? promotionService.newId());
  const [title, setTitle] = useState(promotion?.title ?? '');
  const [discount, setDiscount] = useState(promotion?.discount ?? '');
  const [description, setDescription] = useState(promotion?.description ?? '');
  const [code, setCode] = useState(promotion?.code ?? '');
  const [images, setImages] = useState<string[]>(
    promotion?.bannerImage ? [promotion.bannerImage] : []
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!title.trim()) return setError('Indica o título da promoção.');
    if (!discount.trim()) return setError('Indica o desconto (ex: 20% ou 500 MT).');
    if (!description.trim()) return setError('Adiciona uma descrição.');
    if (images.length === 0) return setError('Adiciona uma imagem para a promoção.');

    setSaving(true);
    setError('');
    try {
      if (promotion) {
        await promotionService.update(id, {
          title: title.trim(),
          discount: discount.trim(),
          description: description.trim(),
          code: code.trim() || null,
          bannerImage: images[0],
        });
      } else {
        await promotionService.create({
          id,
          businessId,
          title: title.trim(),
          discount: discount.trim(),
          description: description.trim(),
          code: code.trim() || null,
          bannerImage: images[0],
          active: true,
          createdAt: new Date().toISOString(),
        });
      }
      onSaved();
    } catch (err: any) {
      setError(err.message ?? 'Não foi possível guardar.');
      setSaving(false);
    }
  };

  return (
    <Modal title={promotion ? 'Editar promoção' : 'Nova promoção'} onClose={onClose}>
      <div className="space-y-4">
        <FormField label="Imagem" hint="Formato paisagem (16:9) fica melhor.">
          <ImageUploader
            businessId={businessId}
            context={`promotions/${id}`}
            images={images}
            onChange={setImages}
            maxImages={1}
            aspect="aspect-video"
          />
        </FormField>
        <FormField label="Título">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Semana do Cliente"
            className={inputClass}
          />
        </FormField>
        <FormField label="Desconto">
          <input
            type="text"
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="Ex: 20% em toda a loja"
            className={inputClass}
          />
        </FormField>
        <FormField label="Descrição">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descreve a promoção e as condições."
            rows={3}
            className={inputClass}
          />
        </FormField>
        <FormField label="Código (opcional)">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Ex: NEXWIN20"
            className={inputClass}
          />
        </FormField>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center gap-2"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Guardar
          </button>
        </div>
      </div>
    </Modal>
  );
}
