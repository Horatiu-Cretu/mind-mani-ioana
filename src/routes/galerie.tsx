import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/galerie")({
  head: () => ({
    meta: [
      { title: "Galerie — Mind & Mani by Ioana" },
      {
        name: "description",
        content: "Manichiuri realizate de Ioana: galerie cu seturi făcute clientelor.",
      },
      { property: "og:title", content: "Galerie — Mind & Mani by Ioana" },
    ],
  }),
  component: Galerie,
});

// Adaugă pozele aici: import poza from "@/assets/...", apoi { img: poza, alt: "Descriere" }
const poze: { img: string; alt: string }[] = [];

// Câte căsuțe goale apar cât timp nu sunt poze
const LOCURI_GOALE = 6;

function Galerie() {
  return (
    <div className="min-h-screen bg-cream font-body text-ink antialiased">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
              Galerie
            </p>
            <h1 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
              Manichiuri făcute de mine
            </h1>
          </div>
          <Link
            to="/"
            hash="inspo"
            className="border-2 border-ink bg-cream px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
          >
            ← Înapoi la inspo
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {poze.length > 0
            ? poze.map((p) => (
                <figure key={p.img} className="border-4 border-ink bg-paper">
                  <img
                    src={p.img}
                    alt={p.alt}
                    loading="lazy"
                    className="aspect-square h-full w-full object-cover"
                  />
                </figure>
              ))
            : Array.from({ length: LOCURI_GOALE }, (_, i) => (
                <div
                  key={i}
                  className="grid aspect-square place-items-center border-4 border-dashed border-ink/30 bg-paper font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink/40"
                >
                  În curând
                </div>
              ))}
        </div>
      </main>
    </div>
  );
}
