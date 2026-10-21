# Mind & Mani Ioana

build me a nail artist site, in romanian, named "Mind & Mani by Ioana". culorile sa fie pastelate, sa am o sectiune cu exemple de manichiuri create de mine, o sectiune in care sa am preturile si o sectiune in care sa scriue ca sunt acreditata in domeniu

## Development

```sh
bun install
cp .env.example .env.local       # completează valorile
bun run dev                      # http://localhost:8080
bun run test
```

## Deploy (Cloudflare Workers)

```sh
bun run deploy   # vite build + wrangler deploy
```

Secretele de server se setează cu `bunx wrangler secret put NUME` (lista în `.env.example`).
