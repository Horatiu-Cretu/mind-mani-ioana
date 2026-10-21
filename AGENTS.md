## Hosting
- Cloudflare Workers: TanStack Start built by nitro with the `cloudflare-module` preset (see vite.config.ts). `bun run deploy` builds and deploys with wrangler. No Lovable, no Supabase.

## Design system
- All colors live as @theme tokens in src/styles.css (cream/ink/vermilion/cobalt/mustard); components never hardcode colors. Retro print style: thick ink borders + flat offset shadows, no gradients.

## Booking
- Slots: src/config/programari.ts is the single source of truth (weekly start times, blocked dates, notice, booking window). The calendar UI and the server re-check both read it through src/lib/sloturi.ts, in Europe/Bucharest time.
- Prices: src/lib/preturi.ts is the single source for the price table and the calendar.
- No database and no stored personal data. A quick booking only emails Ioana (name, phone, service, slot); she calls or texts the client to confirm. Booked slots are NOT hidden from the calendar.
- All Resend calls go through src/lib/email.server.ts. Server-only modules (`*.server.ts`) are imported dynamically inside server function handlers so they never reach the browser bundle.
