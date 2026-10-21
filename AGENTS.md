## Hosting
- Vercel. TanStack Start built by nitro with preset `"vercel"`, set in exactly one place (vite.config.ts); output goes to `.vercel/output` (Build Output API), never `dist`. Server code runs as one Node function (`__server.func`, nodejs22.x).
- No database, no Lovable, no Cloudflare. Secrets come from `process.env` (Vercel env vars in production, `.env.local` in dev).
- Vercel dashboard: Framework Preset "Other" (or TanStack Start), no Output Directory override.

## Design system
- All colors live as @theme tokens in src/styles.css (cream/ink/vermilion/cobalt/mustard); components never hardcode colors. Retro print style: thick ink borders + flat offset shadows, no gradients.

## Booking
- Hosting target for the booking calendar is Vercel. No Turnstile (removed; a captcha may come later), no reminders and no cron.
- Slots: src/config/programari.ts is the single source of truth (weekly start times, blocked dates, notice, booking window). The calendar UI and the server re-check both read it through src/lib/sloturi.ts, in Europe/Bucharest time.
- Prices: src/lib/preturi.ts is the single source for the price table and the calendar.
- No database and no stored personal data. A quick booking only emails Ioana (name, phone, service, slot); she calls or texts the client to confirm. Booked slots are NOT hidden from the calendar.
- All Resend calls go through src/lib/email.server.ts. Server-only modules (`*.server.ts`) are imported dynamically inside server function handlers so they never reach the browser bundle.
