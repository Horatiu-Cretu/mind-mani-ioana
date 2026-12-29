import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PisicaPopup } from "@/components/pisica";

export const Route = createFileRoute("/galerie")({
  head: () => ({
    meta: [
      { title: "Galerie manichiură Cluj — Mind & Mani by Ioana" },
      {
        name: "description",
        content:
          "Galerie cu manichiuri și unghii gel Cluj făcute de Ioana: construcții, french și nail art pictat manual, în zona Iulius Mall, Mărăști.",
      },
      { property: "og:title", content: "Galerie manichiură Cluj — Mind & Mani by Ioana" },
      {
        property: "og:description",
        content:
          "Galerie cu manichiuri și unghii gel Cluj făcute de Ioana: construcții, french și nail art pictat manual, în zona Iulius Mall, Mărăști.",
      },
    ],
  }),
  component: Galerie,
});

// Toate pozele din „Galerie Proprie”, mai puțin cele folosite deja pe prima pagină.
// O poză nouă pusă în folder apare automat aici.
const PE_PRIMA_PAGINA = new Set([
  "set_niv4_X.jpeg",
  "set_niv3_L.jpeg",
  "set_niv2_L_alb.jpeg",
  "set_niv4_M_flori.jpeg",
  "my_roman_empire_nails.jpeg",
  "linezz_nails.jpeg",
  "flower_lines_nails.jpeg",
  "flowers_nails.jpeg",
  "poza_diploma_2.jpeg",
  // Certificatul nu e o manichiură, nu are ce căuta în galerie
  "poza_diploma.jpeg",
  "rezistenta-4-saptamani-initial.jpeg",
  "rezistenta-4-saptamani.jpeg",
  "rezistenta-5-saptamani-intial.jpeg",
  "rezistenta-5-saptamani.jpeg",
  "rezistenta-5-saptamani-2-initial.jpeg",
  "rezistenta-5-saptamani-2.jpeg",
  "inspo-1-vama.jpeg",
  "rezultat-1-vama.jpeg",
  "inspo-2-fructe.jpeg",
]);

const fisiere = import.meta.glob<string>("@/assets/Galerie Proprie/*.{jpeg,jpg,png,webp}", {
  eager: true,
  import: "default",
});

// Amestecare cu sămânță fixă: ordinea pare aleatorie, dar e aceeași pe server și în browser
function amestecaFix<T>(lista: T[], samanta = 7) {
  const copie = [...lista];
  let x = samanta;
  const aleator = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleator() * (i + 1));
    [copie[i], copie[j]] = [copie[j]!, copie[i]!];
  }
  return copie;
}

// Legende afișate peste unele poze, după numele fișierului
const LEGENDE: Record<string, string> = {
  "french_nails.jpeg": "Exemplu pentru N1 S",
  "costinesti_nails.jpeg": "Exemplu pentru N3 L",
  "inima_curs.jpeg": "Exemplu pentru Baby Boomer N1 M",
  "simple_nails.jpeg": "Exemplu pentru N0 S",
  "pink_white_black_X.jpeg": "Exemplu pentru N2 Extrem",
};

// Poze mutate la finalul galeriei, după cele amestecate
const LA_FINAL = ["mermaid_nails.jpeg", "polka_hearts_nails.jpeg"];

const amestecate = amestecaFix(
  Object.entries(fisiere)
    .map(([cale, img]) => ({ nume: cale.split("/").pop() ?? cale, img }))
    .filter((p) => !PE_PRIMA_PAGINA.has(p.nume))
    .sort((a, b) => a.nume.localeCompare(b.nume)),
);

const poze = [
  ...amestecate.filter((p) => !LA_FINAL.includes(p.nume)),
  ...amestecate.filter((p) => LA_FINAL.includes(p.nume)),
].map((p) => ({
  img: p.img,
  legenda: LEGENDE[p.nume],
  alt: `Manichiură ${p.nume
    .replace(/\.\w+$/, "")
    .replace(/_(nails|X)(?=_|$)/gi, "")
    .replace(/_/g, " ")}`,
}));

// Câte căsuțe goale apar cât timp nu sunt poze
const LOCURI_GOALE = 6;

function Galerie() {
  return (
    <div className="min-h-screen bg-cream font-body text-ink antialiased">
      <SiteHeader />
      <PisicaPopup mesajeExtra={["The doomscrolling you'll love"]} />

      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
              Galerie
            </p>
            <h1 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
              Câteva manichiuri făcute de mine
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
                <figure key={p.img} className="relative border-4 border-ink bg-paper">
                  <img
                    src={p.img}
                    alt={p.alt}
                    loading="lazy"
                    className="aspect-[4/5] h-full w-full object-cover"
                  />
                  {p.legenda && (
                    <figcaption className="absolute bottom-1.5 left-1.5 mr-1.5 border-2 border-ink bg-cream/75 px-1.5 py-1 font-mono text-[9px] font-bold uppercase leading-tight tracking-normal backdrop-blur-sm sm:bottom-3 sm:left-3 sm:mr-3 sm:px-3 sm:py-1.5 sm:text-xs sm:leading-normal sm:tracking-[0.1em]">
                      {p.legenda}
                    </figcaption>
                  )}
                </figure>
              ))
            : Array.from({ length: LOCURI_GOALE }, (_, i) => (
                <div
                  key={i}
                  className="grid aspect-[4/5] place-items-center border-4 border-dashed border-ink/30 bg-paper font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink/40"
                >
                  În curând
                </div>
              ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
