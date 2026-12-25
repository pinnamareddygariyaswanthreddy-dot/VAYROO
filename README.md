# VAYRO — BEYOND ORDINARY.

A cinematic **3D automotive showroom and private driving experience platform** with real-time Three.js models and a live database-backed fleet, pricing, reservation and concierge backend.

This project is a full creative and technical rebuild commissioned after the original minimal Python/SVG demo was rejected. It is intentionally not a replica of that demo.

## Highlights

- **Two real interactive 3D car models, served locally** (no third-party model URLs at runtime):
  - **VAYRO Hyperion GT** (`public/models/vayro-hyperion.glb`, ~431k triangles in scene): Khronos Car Concept base with clearcoat metallic-flake finishes, dark glass, custom VAYRO plate emblem and **articulated doors that open and close on real hinge pivots**.
  - **VAYRO Corsa 458** (`public/models/corsa-458.glb`, ~722k triangles in scene): Three.js official Ferrari 458 Spider sample model with live body paint, rim and brake-caliper materials.
- **Studio softbox environment lighting** (PMREM HDR-style panel reflections generated locally), ACES Filmic tone mapping, shadow casting + contact shadows, illuminated circular plinth, procedural background architecture and fog.
- **Full 3D Atelier controls**: 6 curated paints + custom colour picker, metallic and roughness sliders, rim finishes, caliper colours, 3 lighting moods, 5 smooth camera presets, turntable toggle, PNG render download and hash-safe shareable configuration links.
- **Concept Collection**: the four owner-supplied vehicle photographs presented **honestly as photographic design studies** (with full-image lightbox and bookable private showcase reservations), never passed off as fake 3D.
- **Real database booking flow** (Drizzle ORM + MySQL via Hono + tRPC):
  - Database fleet catalogue (self-seeds on first query and via `db/seed.ts`)
  - Server-side date validation, experience packages, add-ons and multi-day discounts (5% at 3+ days, 12% at 7+ days)
  - Live availability pre-check plus transactionally inserted per-day reservation slots protected by a database unique constraint
  - Paint choice stored on each reservation
  - Confirmation reference (`VYR-XXXXXXXXXX`), downloadable reservation pass, email + reference lookup in **My garage** (both required), and cancellation that immediately releases dates
  - Private concierge enquiries persisted to the database with `VYC-XXXXXXXXXX` ticket references
- **Resilient 3D loading & fallback**: local poster images rendered from the actual models, progress indicator, 18-second model-load timeout, model-switch request tokens (safe under rapid tab clicks), WebGL-failure catch with retry, and automatic pause of render work when the canvas is offscreen or the tab is hidden. Zero WebGL contexts are created on Fleet, Garage or photographic Concept Study routes.
- **Mobile & accessibility floor**: explicit `grid-cols-1` tracks, no horizontal page overflow at 375/768/1024/1440, 44px touch targets, semantic DOM controls outside the canvas, accessible modals with focus trap + Esc + backdrop + close button, `prefers-reduced-motion` support.

## Routes

Routing uses **HashRouter** so deep links and refreshes never hit server 404s on static hosts (`/` is the only document path requested):

- `/#/` — Showroom home, live 3D studio, signature fleet, Hyperion engineering feature, Concept Collection, concierge form
- `/#/studio` — Full 3D Atelier with sliders, custom colour, rim/caliper finishes, PNG export and share links
- `/#/fleet` — Searchable, filterable, sortable fleet with up to 3-car side-by-side comparison
- `/#/fleet/:slug` — Model detail + 3D studio (for the two 3D models) or photo lightbox (design studies) + live booking panel
- `/#/garage` — Retrieve reservations by email/reference and cancel with confirmation
- Any unknown hash route renders a branded 404 page.

## Local development

Requirements: Node.js 20+, a MySQL 8 database.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and set values:

   ```env
   DATABASE_URL=mysql://user:password@host:3306/database
   ```

3. Apply the checked-in database migrations:

   ```bash
   npm run db:migrate
   ```

   The vehicle catalogue seeds automatically on the first fleet request.

4. Start the development server (Hono API + Vite HMR together):

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Production build & start

```bash
npm run build     # vite build -> dist/public, esbuild bundles API -> dist/boot.js
npm start         # NODE_ENV=production node dist/boot.js (PORT defaults to 3000)
```

`dist/boot.js` is fully bundled and runs without `node_modules` alongside `dist/`, `package.json` and `.env`. The `dist/public` directory contains the local GLBs, Draco decoder files (`public/draco`), posters, concept photos, fonts and favicon/manifest.

> Build reliability: `vite.config.ts` sets `maxParallelFileOps: 2` so Rollup writes assets serially; this prevents concurrent-write races on FUSE/overlay project mounts. Fontsource imports are also limited to latin woff2 subsets (7 font files total) to keep pages light and builds fast.

## Database & migrations

Schema lives in `db/schema.ts`; an initial migration SQL file is in `db/migrations/`. For production changes use `npm run db:generate` and `npm run db:migrate` rather than destructive pushes.

## Tests & verification notes

The original project documentation reports the following checks; this source audit did not independently reproduce the browser/MySQL/WebGL test environment. Re-run these checks after applying the security patch.

- `npm run check` — strict TypeScript check across client and server
- `npm test` — Vitest suite covering discount tiers, package/add-on math, leap-day/canonical date validation and past/invalid booking rejection
- Full browser E2E in Chromium against MySQL: booking creation, discount/add-on totals, downloadable pass, My garage lookup, modal close paths, cancellation and availability release, overlap rejection, design-study booking, concierge persistence, 404 recovery
- WebGL browser runs under Xvfb/OpenGL on desktop (1440px) and mobile (375px): both GLBs decoded via local Draco files, doors opened/closed, model switching including rapid-switch stress, PNG download, zero console errors/warnings and zero failed network requests
- Responsive verification at 375, 768, 1024 and 1440 (overflow, headings, touch targets, mobile nav and compare modal)

## Scope & honesty notes

- This is a **demonstration booking platform**: reservations are real rows in your database, but no payment, email delivery or SMS is sent.
- Kimi/login authentication is intentionally not required; guests must provide both the reservation email and reference code to retrieve a trip, and cancellation requires the same pair plus an unstarted date. Public lookups return only the fields needed by the garage UI.
- See `CREDITS.md` and the in-site footer “3D model credits & licences” dialog for third-party asset attributions and licences.
