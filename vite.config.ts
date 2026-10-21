import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ command, mode }) => {
  // În dev, funcțiile de server citesc secretele din .env.local (vezi .env.example); în producție vin din Cloudflare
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
        // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
        server: { entry: "server" },
        // Codul din fișierele *.server.ts (chei Resend, semnarea tokenurilor) nu are voie în bundle-ul de browser
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
      }),
      // Nitro împachetează serverul pentru Cloudflare Workers doar la build; în dev rulează Vite
      ...(command === "build"
        ? [
            nitro({
              preset: "cloudflare-module",
              cloudflare: { nodeCompat: true, deployConfig: true },
            }),
          ]
        : []),
      viteReact(),
    ],
  };
});
