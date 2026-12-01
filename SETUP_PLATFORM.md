# 🚀 Guia de Deploy — NexWin Connect

Este guia cobre a configuração de infraestrutura da plataforma: **Supabase**
(Auth + Postgres + Storage), deploy do frontend **Next.js** na Vercel, SEO,
PWA e verificação pós-deploy.

Para uma visão geral do projecto e comandos do dia-a-dia, consulta o
[`README.md`](./README.md).

---

## 0. Pré-requisitos

- Node.js **>= 20.9**
- Conta em [supabase.com](https://supabase.com)
- Conta na [Vercel](https://vercel.com) (ou outro host compatível com Next.js)
- Repositório ligado ao GitHub

```bash
npm install
copy .env.example .env.local   # Windows; usa `cp` em macOS/Linux
```

---

## 1. Criar o projecto Supabase

1. Cria um novo projecto no Supabase (escolhe a região mais próxima dos
   utilizadores, por exemplo `eu-west-1` ou `af-south-1`).
2. **Project Settings → API** → copia o **Project URL** e a **anon public key**.
3. Preenche o `.env.local` (e, mais tarde, as variáveis da Vercel):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=a-tua-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

> Só variáveis `NEXT_PUBLIC_*` são expostas ao browser. A chave `service_role`
> **nunca** deve ser usada no frontend nem adicionada a estas variáveis.

Sem Supabase configurado, o catálogo legado (`/catalogo`) corre com dados em
memória apenas em desenvolvimento. Login, onboarding, painel e lojas
multi-tenant precisam de Supabase.

---

## 2. Aplicar o schema e as políticas de segurança (RLS)

As migrações estão em `supabase/migrations/` e devem ser aplicadas **por
ordem**:

| Migração | Conteúdo |
| --- | --- |
| `0001_schema.sql` | Schema completo (catálogo legado + SaaS), RLS inicial e seed |
| `0002_storage.sql` | Bucket `product-images` e políticas de storage |
| `0003_fix_storage_policy.sql` | Correção das políticas de storage |
| `0004_simplify_storage_policy.sql` | Simplificação das políticas de storage |
| `0005_site_stats.sql` | Contador de visitas da homepage |
| `0006_unique_business_per_owner.sql` | Uma loja não apagada por proprietário |
| `0007_rls_hardening.sql` | Leitura pública só de lojas activas; campos administrativos imutáveis |
| `0008_grants.sql` | Permissões de tabela/função para `anon`, `authenticated` e `service_role` |

```bash
# Opção A — Supabase CLI (recomendado)
npx supabase login
npx supabase link --project-ref o-teu-project-ref
npx supabase db push

# Opção B — colar manualmente no SQL Editor do Dashboard, pela ordem acima
```

> `0006` cria um índice único por `owner_id` para lojas não apagadas. Se a
> base de dados já tiver lojas duplicadas para o mesmo proprietário, arquiva
> ou apaga as duplicadas antes de aplicar essa migração; caso contrário o
> índice falha.

### Passo manual obrigatório após `0001_schema.sql`

O catálogo legado ("Malambe & Moda") é criado pelo seed com `owner_id = null`,
porque o utilizador de administração ainda não existe no Supabase Auth nesse
momento. Sem este passo, a RLS de escrita não autoriza updates/inserts nas
tabelas do catálogo:

1. **Supabase Dashboard → Authentication → Users → Add user** — cria o
   utilizador de administração (email + senha).
2. Copia o **UID** desse utilizador.
3. No SQL Editor, corre:

   ```sql
   update public.businesses
   set owner_id = '<uid-copiado-no-passo-2>'
   where id = '11111111-1111-1111-1111-111111111111';
   ```

---

## 3. Autenticação e recuperação de senha

Em **Authentication → URL Configuration**:

- **Site URL:** o domínio de produção, por exemplo `https://nexwinconnect.com`
- **Redirect URLs:** adiciona os destinos usados no fluxo de recuperação de
  senha:
  - `https://nexwinconnect.com/redefinir-senha`
  - `http://localhost:3000/redefinir-senha` (desenvolvimento)

O pedido de recuperação é enviado com
`redirectTo = ${window.location.origin}/redefinir-senha`; a página
`/redefinir-senha` trata da sessão de recuperação e chama
`authService.updatePassword`. Sem os redirect URLs configurados, o link do
email cai na Site URL e o utilizador não consegue concluir o fluxo.

---

## 4. Storage (upload de imagens)

O upload de imagens (logo, banners, produtos, categorias, depoimentos) usa o
**Supabase Storage**, bucket `product-images`. O bucket e as políticas são
criados pelas migrações `0002`–`0004`:

- Leitura pública das imagens por URL
- Escrita apenas por utilizadores autenticados donos do respectivo negócio
- Caminho dos ficheiros: `stores/{ownerId}/{businessId}/...`

Não é necessária nenhuma variável adicional — usa as mesmas
`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` do passo 1.

---

## 5. Deploy do frontend (Vercel)

O projecto é uma aplicação **Next.js 16 (App Router)**. Não há rewrites de
SPA nem `index.html`. O `vercel.json` declara o framework **Next.js** e força
`buildCommand: npm run build` (que executa `next build`), para que um preset
ou build command antigo de Vite no painel da Vercel não seja reutilizado.

1. Importa o repositório na Vercel.
2. Framework preset: **Next.js** (build `npm run build`, output `.next`).
   Se o projecto já tiver sido criado como Vite, o redeploy com o
   `vercel.json` actualizado substitui o comando de build.
3. Configura as variáveis de ambiente em **Settings → Environment Variables**:

   | Variável | Ambientes | Descrição |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development | URL do projecto Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview, Development | Chave anon pública |
   | `NEXT_PUBLIC_SITE_URL` | Production | Domínio canónico, sem barra final |

4. Faz deploy. O `vercel.json` apenas declara o framework; os headers de
   segurança e a configuração de imagens estão em `next.config.ts`.

> `NEXT_PUBLIC_*` é incorporado no bundle em build time. Depois de alterar
> qualquer uma destas variáveis, é necessário **redeploy**.

### Headers e imagens

`next.config.ts` aplica:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` restritiva
- `Strict-Transport-Security` (HSTS)
- `images.remotePatterns` para `images.unsplash.com` e `**.supabase.co`

---

## 6. SEO

O SEO é gerado pelo próprio Next.js, sem funções serverless à parte:

- **Metadata global** em `src/app/layout.tsx` (title template, Open Graph,
  Twitter, ícones, manifest, canonical).
- **Metadados por loja** em `src/app/loja/[slug]/page.tsx`:
  `<title>`, descrição, Open Graph, Twitter, canonical e JSON-LD
  (`schema.org/Store`) com nome, imagem, telefone e morada.
- **Sitemap** em `src/app/sitemap.ts`: homepage, `/catalogo` e todas as lojas
  activas, com `revalidate = 3600`. Se o Supabase falhar, cai para as URLs
  estáticas e regista o erro.
- **Robots** em `src/app/robots.ts`: permite o público e bloqueia `/painel`,
  páginas de autenticação, `/onboarding` e `/api/`.
- Páginas privadas usam `robots: noindex` e redireccionam para
  `/login?next=...`.

Define `NEXT_PUBLIC_SITE_URL` com o domínio real antes do deploy. É usado no
canonical, sitemap, robots, manifest e links absolutos das lojas.

Depois do deploy, confirma:

```bash
curl https://o-teu-dominio.com/sitemap.xml
curl https://o-teu-dominio.com/robots.txt
curl https://o-teu-dominio.com/manifest.webmanifest
```

---

## 7. PWA

- **Manifest da plataforma:** `src/app/manifest.ts` → `/manifest.webmanifest`
- **Manifest por loja:** route handler em
  `src/app/loja/[slug]/manifest/route.ts`, servido em
  `/loja/{slug}/manifest`. Usa nome, descrição, cor do tema e logo da loja,
  com `start_url` e `scope` limitados a essa loja.
- Os metadados da página da loja apontam para esse manifest, permitindo
  instalar cada loja como app própria.
- **Service worker:** `public/sw.js`
  - Network-first para navegação, com fallback para `/`
  - Cache-first apenas para assets estáticos (`/_next/static/`, ícones,
    imagens e fontes)
  - Nunca intercepta Supabase, pedidos cross-origin, `/api/` nem páginas
    privadas
  - Limpa caches antigas na activação

O botão "Instalar" aparece no cabeçalho da loja quando o browser suporta
instalação. Em iOS/Safari, usa "Adicionar ao ecrã principal".

---

## 8. Segurança de dados — Row Level Security

As políticas RLS estão definidas em `supabase/migrations/0001_schema.sql` e
endurecidas em `0007_rls_hardening.sql`. O schema é **unificado**: o catálogo
legado é apenas mais uma linha em `businesses`, e todas as tabelas de conteúdo
são filtradas por `business_id`.

- **`businesses`:** leitura pública apenas de lojas com `status = 'active'` e
  `deleted_at is null`; o dono continua a ler a própria loja em
  onboarding/suspensa.
- **Conteúdo** (`categories`, `products`, `promotions`, `testimonials`,
  `banners`, `settings`): leitura pública apenas quando a loja está activa;
  escrita restrita ao dono do `business_id`.
- **`users`:** cada utilizador só lê/escreve o próprio perfil.
- Campos administrativos (`businesses.owner_id`, `businesses.plan`,
  `users.business_id`, `users.role`, `users.id`) não podem ser alterados pelo
  cliente.

Para validar com dados reais, usa o SQL Editor do Supabase
(`set role authenticated; set request.jwt.claim.sub = '...';`) ou um projecto
de staging. O ambiente local sem credenciais não corre testes de integração
contra um Supabase real.

---

## 9. Verificação local antes do deploy

```bash
npm run typecheck   # tsc --noEmit
npm test            # 34 testes (Vitest)
npm run build       # build de produção Next.js
npm start           # servir o build localmente
```

A suite cobre:

- `slugify` — acentos, maiúsculas, caracteres especiais, espaços duplicados
- `filterAndSortProducts` — filtro por categoria, preço, pesquisa e ordenação
- Integridade dos modelos — `BusinessType`, `ThemeColor` e ícones
- `buildSitemapEntries` — URLs base, lojas activas e ausência de duplicados
- `toSafeHttpUrl` — links de banners aceites apenas com `http(s)` válido
- Componente `PageHeader` com `@testing-library/react`

O build funciona sem variáveis de ambiente, mas avisa que o Supabase não está
configurado. Para testar autenticação e dados é obrigatório preencher
`.env.local`.

---

## 10. Checklist de produção

- [ ] Projecto Supabase criado e migrações `0001`–`0008` aplicadas
- [ ] Utilizador admin criado e `owner_id` do catálogo legado associado
- [ ] Redirect URLs de autenticação configurados (`/redefinir-senha`)
- [ ] `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `NEXT_PUBLIC_SITE_URL` definido com o domínio real na Vercel
- [ ] Deploy Next.js concluído (sem rewrites de SPA)
- [ ] `/sitemap.xml`, `/robots.txt` e `/manifest.webmanifest` a responder
- [ ] Loja real em `/loja/<slug>` com metadados e JSON-LD correctos
- [ ] Manifest por loja em `/loja/<slug>/manifest`
- [ ] Login, registo, recuperação de senha e onboarding testados
- [ ] CRUD do painel (produtos, categorias, banners, promoções, depoimentos)
      e upload de imagens testados
- [ ] `npm run typecheck`, `npm test` e `npm run build` sem erros

---

## 11. Resolução de problemas

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| `Supabase não configurado` | Falta `.env.local` ou variáveis na Vercel | Preencher e reiniciar/redeploy |
| Loja pública devolve 404 | Slug inexistente, loja inactiva ou `deleted_at` preenchido | Verificar `businesses` no Supabase |
| Imagens não carregam | Bucket/políticas de storage em falta | Aplicar `0002`–`0004` |
| Link de recuperação cai no login | Redirect URL não autorizado no Supabase | Adicionar `/redefinir-senha` em Authentication → URL Configuration |
| `permission denied for table ...` | Faltam GRANTs para `anon`/`authenticated` | Aplicar `0008_grants.sql` |
| Sitemap sem lojas | Erro de rede/RLS na leitura pública | Confirmar `0007`/`0008` e os logs do servidor |
| 404 ao actualizar `/painel` | Deploy antigo de SPA | Confirmar que o build é Next.js e limpar cache de deployment |
