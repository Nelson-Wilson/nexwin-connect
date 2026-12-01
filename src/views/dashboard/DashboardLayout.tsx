'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Image,
  MessageSquareQuote,
  Tag,
  Palette,
  Store,
  Settings,
  LogOut,
  Loader2,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { PLATFORM_NAME } from '@/config/platform';

const NAV_ITEMS = [
  { to: '/painel', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/painel/produtos', label: 'Produtos', icon: Package },
  { to: '/painel/categorias', label: 'Categorias', icon: FolderTree },
  { to: '/painel/banners', label: 'Banners', icon: Image },
  { to: '/painel/promocoes', label: 'Promoções', icon: Tag },
  { to: '/painel/depoimentos', label: 'Depoimentos', icon: MessageSquareQuote },
  { to: '/painel/personalizacao', label: 'Personalização', icon: Palette },
  { to: '/painel/minha-loja', label: 'Minha Loja', icon: Store },
  { to: '/painel/configuracoes', label: 'Configurações', icon: Settings },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { logOut } = useAuth();
  const { business, loading, error } = useBusiness();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && business?.status === 'onboarding') {
      router.replace('/onboarding');
    }
  }, [loading, business, router]);

  if (loading || business?.status === 'onboarding') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-blue-600" size={28} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
        <AlertTriangle className="text-amber-500" size={28} />
        <p className="text-sm text-slate-600">
          {error ?? 'Não foi possível carregar a sua loja.'}
        </p>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const handleLogout = async () => {
    await logOut();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 lg:flex">
      <header className="lg:hidden h-16 flex items-center justify-between px-4 border-b border-slate-200 sticky top-0 z-30 bg-slate-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Store size={16} className="text-slate-900" />
          </div>
          <span className="font-display font-bold text-slate-900">{PLATFORM_NAME}</span>
        </div>
        <button
          onClick={() => setSidebarOpen(true)}
          aria-label="Abrir menu"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
        >
          <Menu size={22} />
        </button>
      </header>

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-slate-200 flex flex-col bg-slate-50 transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:static lg:translate-x-0 lg:z-auto`}
      >
        <div className="h-16 flex items-center justify-between gap-2 px-6 border-b border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <Store size={16} className="text-slate-900" />
            </div>
            <span className="font-display font-bold text-slate-900 truncate">{PLATFORM_NAME}</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Fechar menu"
            className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
            const isActive = end ? pathname === to : (pathname ?? '').startsWith(to);
            return (
              <Link
                key={to}
                href={to}
                onClick={() => setSidebarOpen(false)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border border-blue-100'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                }`}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{business.name}</p>
            <p className="text-xs text-slate-500">Plano {business.plan === 'pro' ? 'Pro' : 'Grátis'}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={17} />
            Sair
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto min-w-0">{children}</main>
    </div>
  );
}
