# Mind & Mani Ioana

build me a nail artist site, in romanian, named "Mind & Mani by Ioana". culorile sa fie pastelate, sa am o sectiune cu exemple de manichiuri create de mine, o sectiune in care sa am preturile si o sectiune in care sa scriue ca sunt acreditata in domeniu

## Development

```sh
bun install
cp .env.example .env.local       # completează valorile
bun run dev                      # http://localhost:8080
bun run test
```

## Deploy (Vercel)

Fiecare push pe branch-ul conectat face deploy automat. `bun run build` scrie în `.vercel/output`
(nitro, preset `vercel`). În Vercel: Framework Preset „Other”, fără override la Output Directory.

Variabilele de mediu (lista în `.env.example`) se adaugă în Vercel → Settings → Environment Variables.
