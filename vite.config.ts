import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { fileURLToPath } from "node:url";
import { PROGRAMARI } from "./src/config/programari";

export default defineConfig(({ command, mode }) => {
  // În dev, funcțiile de server citesc secretele din .env.local (vezi .env.example); în producție din env-ul Vercel
  if (command === "serve") Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  return {
    server: { host: "::", port: 8080 },
    resolve: {
      // Aliasul trebuie declarat și aici: import.meta.glob (galeria) nu trece prin vite-tsconfig-paths
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
      ],
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // macOS lasă fișiere „._nume” pe stickuri și discuri externe; nu sunt pagini
        router: { routeFileIgnorePattern: "^\\._" },
        // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
        server: { entry: "server" },
        // Codul din fișierele *.server.ts (chei Resend, semnarea tokenurilor) nu are voie în bundle-ul de browser
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      // Singurul loc unde e setat preset-ul: nitro scrie build-ul în .vercel/output (Build Output API).
      // Doar la build; în dev rulează Vite
      ...(command === "build"
        ? [
            nitro({
              preset: "vercel",
              plugins: [fileURLToPath(new URL("./src/nitro/cozi.ts", import.meta.url))],
              vercel: {
                queues: {
                  triggers: [
                    { topic: PROGRAMARI.coadaMementouri, retryAfterSeconds: 60 },
                    { topic: PROGRAMARI.coadaZilnica, retryAfterSeconds: 120 },
                  ],
                },
                // Vercel Schedules (beta): merge pe planul gratuit și știe de ora de vară
                config: {
                  version: 3,
                  schedules: {
                    "rulare-zilnica": {
                      schedule: `0 ${PROGRAMARI.rezumatOra} * * *`,
                      timezone: PROGRAMARI.fusOrar,
                      topic: PROGRAMARI.coadaZilnica,
                    },
                  },
                } as object as { version: 3 },
              },
            }),
          ]
        : []),
      viteReact(),
    ],
  };
});
