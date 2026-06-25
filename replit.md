# Apna Online Store

A Pakistani wholesale mini supply store web app for local shop owners to browse products, manage orders, and get deliveries.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed sample products, customers, and orders
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter routing, TanStack Query
- API: Express 5 + express-session + connect-pg-simple
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions: customers, products, orders
- `artifacts/api-server/src/routes/` — Express route handlers: auth, products, orders, customers, admin
- `artifacts/apna-store/src/` — React frontend with pages, contexts, hooks
- `artifacts/apna-store/src/contexts/` — CartContext (localStorage-persisted cart), AuthContext
- `scripts/src/seed.ts` — Sample data seed script

## Architecture decisions

- `/auth/me` returns HTTP 200 with `{ authenticated: false }` for unauthenticated users — avoids React Query retry loops on 401
- Admin is hardcoded: phone `923001234567`, shopName `admin` — no DB record needed
- Prices stored as `numeric(10,2)` string in DB; converted to float in route layer before sending to client
- Order items stored as JSONB (no separate table) for simplicity
- `connect-pg-simple` auto-creates the `session` table on startup

## Product

- Customer login/register: shop_name + Pakistan phone (92XXXXXXXXX)
- Product catalog: search by name, filter by category, add to cart
- Cart: localStorage-persisted, place orders with 2-day auto delivery date
- Order tracking: pending → purchased → delivered (or cancelled)
- Admin dashboard: daily sales, pending orders, customer count, purchase list
- Admin can manage products, update order statuses, view all customers
- WhatsApp quick-contact links for customers on admin screens

## User preferences

- Phone numbers in Pakistan format: 92XXXXXXXXX (no + prefix)
- Prices displayed as "Rs. 1,234" (PKR)
- Mobile-first responsive design

## Gotchas

- Run `pnpm --filter @workspace/db run push` after any schema change
- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change
- The `price` field from Zod is `number` but Drizzle's `numeric` expects a `string` — convert with `String(price)` before insert/update
- Express-session `createTableIfMissing: true` — session table is created automatically

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
