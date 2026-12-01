# NexWin Connect

Plataforma SaaS moçambicana para criar lojas online e receber encomendas directamente pelo WhatsApp. Inclui loja pública por slug, painel de gestão, onboarding, personalização, catálogo legado em `/catalogo` e PWA.

## Stack

- **Next.js 16** (App Router, Turbopack) + React 19 + TypeScript
- **Tailwind CSS 4** via `@tailwindcss/postcss`
- **Supabase** (Auth, Postgres com RLS, Storage)
- **Vitest** + Testing Library para testes unitários (usa Vite apenas como
  motor de testes; não faz parte do runtime nem do build)
- **Vercel** para deploy

## Começar

Requisitos: Node.js **>= 20.9**.

```bash
npm install
copy .env.example .env.local   # Windows; usa `cp` em macOS/Linux
npm run dev
```

A app fica disponível em `http://localhost:3000`.

### Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Sim | URL do projecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sim | Chave anon pública do Supabase |
| `NEXT_PUBLIC_SITE_URL` | Recomendada | Domínio canónico usado em SEO, sitemap, manifest e links absolutos |

Sem Supabase configurado, o catálogo legado corre com dados em memória apenas em desenvolvimento. Login, onboarding, painel e lojas multi-tenant precisam de Supabase.

## Base de dados

As migrações estão em `supabase/migrations/` e devem ser aplicadas por ordem:

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

- `0001_schema.sql` — schema completo, RLS inicial e seed do catálogo legado
- `0002`–`0004` — bucket `product-images` e políticas de storage
- `0005_site_stats.sql` — contador de visitas da homepage
- `0006_unique_business_per_owner.sql` — uma loja não apagada por proprietário
- `0007_rls_hardening.sql` — leitura pública só de lojas activas, campos administrativos imutáveis
- `0008_grants.sql` — permissões `anon`/`authenticated`/`service_role` para as tabelas e funções

Depois de criar o utilizador de administração no Supabase Auth, associa-o ao catálogo legado:

```sql
update public.businesses
set owner_id = '<uid-do-utilizador>'
where id = '11111111-1111-1111-1111-111111111111';
```

Detalhes adicionais em [`SETUP_PLATFORM.md`](./SETUP_PLATFORM.md).

## Scripts

```bash
npm run dev        # servidor de desenvolvimento Next.js
npm run build      # build de produção
npm start          # servir o build
npm run typecheck  # tsc --noEmit
npm test           # Vitest (uma vez)
npm run test:watch # Vitest em watch
```

## Rotas principais

| Rota | Descrição |
| --- | --- |
| `/` | Landing page institucional |
| `/catalogo` | Catálogo legado single-tenant |
| `/registar`, `/login` | Criação de conta e login |
| `/recuperar-senha`, `/redefinir-senha` | Recuperação de senha |
| `/onboarding` | Assistente de configuração da loja |
| `/painel` | Dashboard (protegido) |
| `/painel/produtos`, `/painel/categorias`, … | Gestão da loja |
| `/loja/[slug]` | Loja pública renderizada no servidor |
| `/loja/[slug]/manifest` | Manifest PWA específico da loja |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` | SEO e PWA gerados pelo Next |

## Estrutura

```text
src/
  app/                 Rotas, layouts, metadata, sitemap, robots e manifest
  views/               Ecrãs e componentes de domínio (client islands)
  components/          Componentes partilhados (marketing, auth, legado)
  contexts/            AuthContext e BusinessContext
  services/            Acesso a dados e regras de negócio
  models/              Tipos do domínio
  lib/supabase/        Clientes e queries server-side
  config/              Branding, URLs e variáveis de ambiente
  supabase/            Cliente, mapeamento snake_case/camelCase e tabelas
supabase/migrations/   Schema, RLS e storage
```

### Decisões de performance

- Lojas públicas são renderizadas no servidor (`getPublicStore`) com revalidação de 60s, evitando pedidos em cascata no browser.
- Sitemap, robots e manifest são rotas nativas do Next, sem ficheiros estáticos desactualizados.
- Fontes carregadas com `next/font` e `display: swap`.
- `optimizePackageImports` para `lucide-react` e `motion`.
- Service worker só intercepta assets estáticos e nunca cacheia Supabase, API ou páginas privadas.
- Componentes interactivos ficam em ilhas client; o resto do layout é servido como Server Component.

## Segurança

- RLS activa em todas as tabelas de conteúdo; a migração `0007` restringe a leitura pública a lojas activas e impede alterações a `owner_id`, `plan`, `users.business_id` e `users.role`.
- A chave `service_role` nunca é usada no frontend.
- Rotas privadas têm `robots: noindex` e redireccionam para `/login?next=...`.
- Uploads usam o caminho `stores/{ownerId}/{businessId}/...`, validado pelas políticas do Storage.

## Estado actual

A plataforma está em **fase beta gratuita**. O plano previsto para depois da beta é de 799 MT/mês, sem cobranças automáticas: os utilizadores serão avisados antes de qualquer activação.

## Deploy

1. Configurar as variáveis de ambiente na Vercel.
2. Aplicar as migrações no Supabase.
3. Fazer deploy do repositório (framework detectado: Next.js).
4. Confirmar `/sitemap.xml`, `/robots.txt` e uma loja real em `/loja/<slug>`.

> `vercel.json` apenas declara o framework; headers de segurança e configuração de imagens estão em `next.config.ts`.
