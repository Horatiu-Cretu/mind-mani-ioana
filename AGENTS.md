## Hosting
- Vercel. TanStack Start built by nitro with preset `"vercel"`, set in exactly one place (vite.config.ts); output goes to `.vercel/output` (Build Output API), never `dist`. Server code runs as one Node function (`__server.func`, nodejs22.x).
- No Lovable, no Cloudflare. Database: Neon Postgres (`DATABASE_URL`), added through the Vercel Marketplace. Secrets come from `process.env` (Vercel env vars in production, `.env.local` in dev).
- Vercel dashboard: Framework Preset "Other" (or TanStack Start), no Output Directory override.

## Design system
- All colors live as @theme tokens in src/styles.css (cream/ink/vermilion/cobalt/mustard); components never hardcode colors. Retro print style: thick ink borders + flat offset shadows, no gradients.

## Booking
- Hosting target for the booking calendar is Vercel. No Turnstile (removed; a captcha may come later). Expired holds and old data are cleaned up inside normal requests, not by a cron.
- Working hours live in the database (`program` table: `z0` Sunday … `z6` Saturday, or a date that replaces that day), edited by Ioana in "Orele mele" (src/components/admin/orele-mele.tsx). Never put hours back in code. src/config/programari.ts holds only the rules: durations, notice, booking window, hold expiry, limits, data retention. The public calendar and the server re-check both go through `sloturiDisponibile` in src/lib/sloturi.ts, in Europe/Bucharest time.
- In the hours editor nothing above the grid may change height during a drag: the slot would land at another time.
- Quick form = confirmed instantly. Photo form = `in_asteptare`, holds the slot for 24h or until 3h before the start, whichever is first; photos are only emailed, never stored.
- Overlaps are refused by the `programari_fara_suprapuneri` exclusion constraint. Never remove it; app-level checks are only for nicer messages.
- Prices: src/lib/preturi.ts is the single source for the price table, the calendar and the admin form.
- All Resend calls go through src/lib/email.server.ts, all SQL through src/lib/db.server.ts. Server-only modules (`*.server.ts`) are imported dynamically inside server function handlers so they never reach the browser bundle.
- Schema changes: append to `MIGRARI` in db.server.ts, never edit a published one. They run automatically on the first request.

## Admin app (/admin)
- For Ioana, phone first. Login = one password from `ADMIN_PASSWORD` (Vercel env var; "test" in dev), with wrong attempts limited per IP. Never write the password in code or docs: the repo may be public. Every function in src/lib/admin.functions.ts must go through `protejat()`.
- Never track or show the cookie banner on /admin.
- Reminders: src/lib/mementouri.server.ts. Vercel Queues holds one message per booking until 30 min before it; Vercel Schedules (beta) fires `rulareZilnica` every evening for the "tomorrow" summary and re-plans the next 48h. Both are declared in vite.config.ts and consumed in src/nitro/cozi.ts. A queue message is only a clock: always re-read the booking, because it may have been moved or cancelled, and expect every message twice. Call `planifica()` after any code path that confirms or moves a booking. Do not poll the database on a short cron: it would keep Neon awake and use up its free hours.
- Push: src/lib/push.server.ts + public/admin-sw.js. VAPID keys are generated once and kept in the database (never replace them: every phone would have to subscribe again). Subscriptions die with their session. `notifica` never throws. web-push 4 has named exports only; its @types are still for v3.

## Privacy
- Nothing from Google Analytics or Amplitude may load before "Accept" in the banner. Send events with `urmareste` from src/lib/amplitude.ts, never `track` directly.
- "Refuz" and "Accept" stay visually identical and on the same level (Legea 219/2026).
- src/routes/confidentialitate.tsx must stay true: update it when stored data, providers or retention change.
