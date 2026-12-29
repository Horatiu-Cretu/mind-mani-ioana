import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import { BannerCookies } from "../components/banner-cookies";

const GA_MEASUREMENT_ID = "G-HTD2J1CGGZ";

// Doar pregătește analiza; o pornește bannerul de cookies, după „Accept” (vezi lib/amplitude.ts).
// Skips analytics for the admin app, bots/automation, non-production hosts, and browsers opted out via
// `?notrack` (undo with `?track`) so the owner's own visits don't count. Sets
// `window.__trackingAllowed` so Amplitude (src/lib/amplitude.ts) follows the same rules.
const GA_LOADER = `(function () {
  var params = new URLSearchParams(location.search);
  try {
    if (params.has('notrack')) localStorage.setItem('ga_optout', '1');
    if (params.has('track')) localStorage.removeItem('ga_optout');
    if (localStorage.getItem('ga_optout') === '1') return;
  } catch (e) {}

  if (/^\\/admin/.test(location.pathname)) return;
  var host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || /\\.vercel\\.app$/.test(host)) return;

  var ua = navigator.userAgent || '';
  if (
    navigator.webdriver ||
    !navigator.languages || navigator.languages.length === 0 ||
    /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|facebookexternalhit|python|curl|wget|axios|node-fetch|phantom|selenium|puppeteer|playwright/i.test(ua)
  ) return;

  window.__trackingAllowed = true;
  window.__pornesteGA = function () {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', '${GA_MEASUREMENT_ID}');
  };
})();`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md border-2 border-ink bg-card p-8 text-center shadow-[8px_8px_0_0_var(--color-ink)]">
        <h1 className="font-display text-7xl text-vermilion">404</h1>
        <h2 className="mt-4 font-display text-2xl uppercase">Pagina nu există</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Pagina pe care o cauți nu există sau a fost mutată.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center border-2 border-ink bg-ink px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-cream transition-colors hover:bg-vermilion"
          >
            Înapoi acasă
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md border-2 border-ink bg-card p-8 text-center shadow-[8px_8px_0_0_var(--color-ink)]">
        <h1 className="font-display text-2xl uppercase text-foreground">Pagina nu s-a încărcat</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ceva n-a mers pe partea noastră. Încearcă să reîncarzi sau revino acasă.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center border-2 border-ink bg-ink px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-cream transition-colors hover:bg-vermilion"
          >
            Încearcă din nou
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center border-2 border-ink bg-card px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-ink transition-colors hover:bg-mustard"
          >
            Înapoi acasă
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Manichiură Cluj și unghii gel Cluj — Mind & Mani by Ioana" },
      {
        name: "description",
        content:
          "Manichiură Cluj și unghii gel Cluj în zona Iulius Mall, Mărăști: construcții și nail art pictat manual de Ioana. Prețuri clare și programare online.",
      },
      {
        property: "og:title",
        content: "Manichiură Cluj și unghii gel Cluj — Mind & Mani by Ioana",
      },
      {
        property: "og:description",
        content:
          "Manichiură Cluj și unghii gel Cluj în zona Iulius Mall, Mărăști: construcții și nail art pictat manual de Ioana. Prețuri clare și programare online.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon", sizes: "any" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Anton&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap",
      },
    ],
    scripts: [
      // Google tag (gtag.js) — GA4, doar după acord (vezi GA_LOADER).
      { children: GA_LOADER },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ro">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  const inAdmin = useRouterState({ select: (s) => s.location.pathname.startsWith("/admin") });

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      {!inAdmin && <BannerCookies />}
    </QueryClientProvider>
  );
}
