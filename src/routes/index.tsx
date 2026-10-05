import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getAvailability, createBooking } from "@/lib/booking.functions";
import heroImg from "@/assets/hero-popart.jpg";
import galerie1 from "@/assets/galerie-1.jpg";
import galerie2 from "@/assets/galerie-2.jpg";
import galerie3 from "@/assets/galerie-3.jpg";
import galerie4 from "@/assets/galerie-4.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mind & Mani by Ioana — Nail Artist" },
      {
        name: "description",
        content:
          "Manichiuri de autor create manual de Ioana: galerie de nail art, prețuri clare și acreditare profesională.",
      },
      { property: "og:title", content: "Mind & Mani by Ioana — Nail Artist" },
      {
        property: "og:description",
        content: "Manichiuri de autor, pictate manual: galerie, prețuri și acreditare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const lucrari = [
  {
    img: galerie1,
    nr: "01",
    titlu: "Pop geometric",
    tehnica: "vermilion & cobalt",
    bg: "bg-vermilion/15",
  },
  {
    img: galerie2,
    nr: "02",
    titlu: "Dungi muștar",
    tehnica: "linogravură",
    bg: "bg-mustard/25",
  },
  {
    img: galerie3,
    nr: "03",
    titlu: "Puncte cobalt",
    tehnica: "halftone",
    bg: "bg-cobalt/15",
  },
  {
    img: galerie4,
    nr: "04",
    titlu: "Flori de afiș",
    tehnica: "serigrafie",
    bg: "bg-vermilion/15",
  },
];

const tarife = [
  { nume: "Manichiură clasică", detalii: "Pregătire, formă, lac clasic", pret: "90 lei", accent: false },
  { nume: "Gel + culoare", detalii: "Ojă semipermanentă, nuanță la alegere", pret: "140 lei", accent: true },
  { nume: "Nail art manual", detalii: "Design pictat manual, pe set", pret: "180 lei", accent: false },
  { nume: "Întreținere gel", detalii: "Refill la 3–4 săptămâni", pret: "110 lei", accent: false },
];

function Index() {
  return (
    <div className="min-h-screen bg-cream font-body text-ink antialiased">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b-4 border-ink bg-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#top" className="font-display text-2xl uppercase tracking-tight">
            Mind <span className="text-vermilion">&amp;</span> Mani
          </a>
          <nav className="hidden items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.2em] md:flex">
            <a href="#galerie" className="transition-colors hover:text-vermilion">
              Galerie
            </a>
            <a href="#preturi" className="transition-colors hover:text-vermilion">
              Prețuri
            </a>
            <a href="#acreditare" className="transition-colors hover:text-vermilion">
              Acreditare
            </a>
          </nav>
          <a
            href="#preturi"
            className="border-2 border-ink bg-vermilion px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none"
          >
            Vezi prețurile
          </a>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* HERO — bento afiș */}
        <section className="grid grid-cols-12 gap-4 py-10 sm:py-14">
          <div className="relative col-span-12 overflow-hidden border-4 border-ink bg-paper p-7 sm:p-10 md:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 size-40 text-ink opacity-[0.07] halftone"
            />
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
              Nail art de autor · Mind &amp; Mani
            </p>
            <h1 className="mt-5 font-display text-5xl uppercase leading-[0.92] tracking-tight sm:text-6xl lg:text-7xl">
              Unghii care <span className="text-vermilion">strigă</span>, nu șoptesc.
            </h1>
            <p className="mt-6 max-w-[46ch] leading-relaxed text-ink/75">
              Sunt Ioana. Creez manichiuri unice, pictate manual, cu culori plate și
              contururi precise — ca un afiș serigrafiat pe care îl porți pe mâini.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#galerie"
                className="border-2 border-ink bg-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
              >
                Vezi galeria
              </a>
              <a
                href="#acreditare"
                className="border-2 border-ink bg-cream px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
              >
                De ce să au încredere
              </a>
            </div>
          </div>

          <div className="relative col-span-12 md:col-span-5">
            <div
              aria-hidden="true"
              className="absolute -right-2 -top-2 h-full w-full rotate-2 border-4 border-ink bg-mustard"
            />
            <img
              src={heroImg}
              alt="Ilustratie pop-art a unei maini cu manichiura"
              width={912}
              height={1136}
              className="relative h-full w-full border-4 border-ink object-cover"
            />
            <span className="absolute bottom-4 left-4 border-2 border-ink bg-cream px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
              Afiș nr. 07
            </span>
          </div>

          <div className="col-span-6 border-4 border-ink bg-cobalt p-5 text-cream md:col-span-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
              Culori plate
            </p>
            <p className="mt-2 font-display text-3xl uppercase leading-none sm:text-4xl">
              0 degradeuri, 0 compromis
            </p>
          </div>
          <div className="col-span-6 grid place-items-center border-4 border-ink bg-mustard p-5 text-center md:col-span-3">
            <div>
              <p className="font-display text-4xl leading-none sm:text-5xl">1:1</p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                design unicat
              </p>
            </div>
          </div>
          <div className="col-span-12 border-4 border-ink bg-vermilion p-5 text-cream md:col-span-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
              Acreditată în domeniu
            </p>
            <p className="mt-2 font-display text-2xl uppercase leading-tight sm:text-3xl">
              Cursuri + practică, dovadă mai jos
            </p>
          </div>
        </section>
      </main>

      {/* BANDA */}
      <div className="border-y-4 border-ink bg-ink py-3">
        <p className="mx-auto max-w-6xl px-5 text-center font-display text-lg uppercase tracking-wide text-cream sm:px-8 sm:text-2xl">
          Fără degrade · Doar culoare plată · <span className="text-mustard">Făcut manual</span>
        </p>
      </div>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* GALERIE */}
        <section id="galerie" className="py-14 sm:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
                01 — Galerie
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Manichiuri create de mine
              </h2>
            </div>
            <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
              Fiecare planșă e un design realizat în studio, de la schiță la finisaj.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-4">
            {lucrari.map((l, i) => (
              <figure
                key={l.nr}
                className={`col-span-12 flex flex-col border-4 border-ink bg-paper transition-transform duration-200 hover:-translate-y-1 ${
                  i % 2 === 0 ? "md:col-span-7" : "md:col-span-5"
                }`}
              >
                <div className={`${l.bg} flex-1 border-b-4 border-ink`}>
                  <img
                    src={l.img}
                    alt={`Manichiură ${l.titlu}`}
                    width={816}
                    height={816}
                    loading="lazy"
                    className="h-full min-h-64 w-full object-cover"
                  />
                </div>
                <figcaption className="flex items-center justify-between p-4">
                  <span className="font-display text-xl uppercase tracking-tight sm:text-2xl">
                    {l.titlu}
                  </span>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-ink/60">
                    {l.nr} · {l.tehnica}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* PREȚURI */}
        <section id="preturi" className="pb-14 sm:pb-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
                02 — Tarifar
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Prețuri clare
              </h2>
            </div>
            <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
              Tarife în lei, stabilite înainte de ședință. Fără costuri ascunse.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 overflow-hidden border-4 border-ink bg-paper md:col-span-7">
              {tarife.map((t, i) => (
                <div
                  key={t.nume}
                  className={`flex items-baseline justify-between gap-4 px-5 py-4 ${
                    i < tarife.length - 1 ? "border-b-2 border-ink" : ""
                  } ${t.accent ? "bg-mustard/40" : ""}`}
                >
                  <div>
                    <p className="font-display text-lg uppercase tracking-tight sm:text-xl">
                      {t.nume}
                    </p>
                    <p className="text-sm text-ink/65">{t.detalii}</p>
                  </div>
                  <p className="shrink-0 font-display text-2xl text-vermilion sm:text-3xl">
                    {t.pret}
                  </p>
                </div>
              ))}
            </div>
            <div className="col-span-12 flex flex-col justify-between gap-4 md:col-span-5">
              <div className="border-4 border-ink bg-cobalt p-6 text-cream">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                  Pachet complet
                </p>
                <p className="mt-2 font-display text-5xl">270 lei</p>
                <p className="mt-3 text-sm text-cream/80">
                  Gel + nail art manual, totul inclus. Cea mai dorită alegere.
                </p>
              </div>
              <div className="border-4 border-ink bg-cream p-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
                  La fiecare ședință
                </p>
                <p className="mt-2 leading-relaxed">
                  Instrumentar sterilizat, produse profesionale și consult de culoare
                  inclus în preț.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ACREDITARE */}
        <section id="acreditare" className="pb-14 sm:pb-20">
          <div className="mb-10">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
              03 — Acreditare
            </p>
            <h2 className="mt-2 max-w-[20ch] font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl">
              Acreditată în domeniu
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 border-4 border-ink bg-paper p-6 md:col-span-5">
              <p className="leading-relaxed text-ink/80">
                Sunt acreditată în manichiură și nail art, cu cursuri de specializare și
                practică continuă. Fiecare ședință respectă standarde stricte de igienă —
                acreditarea e o dovadă, nu un detaliu de subsol.
              </p>
            </div>
            <div className="col-span-12 border-4 border-ink bg-vermilion p-6 text-cream md:col-span-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                Certificare
              </p>
              <p className="mt-2 font-display text-2xl uppercase leading-tight">
                Manichiură &amp; nail art
              </p>
            </div>
            <div className="col-span-6 border-4 border-ink bg-mustard p-6 md:col-span-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
                Cursuri
              </p>
              <p className="mt-2 font-display text-xl uppercase leading-tight">
                Specializare continuă
              </p>
            </div>
            <div className="col-span-6 border-4 border-ink bg-cobalt p-6 text-cream md:col-span-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                Igienă
              </p>
              <p className="mt-2 font-display text-xl uppercase leading-tight">
                Sterilizare la fiecare client
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t-4 border-ink bg-ink py-8 text-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 sm:flex-row sm:items-center sm:px-8">
          <p className="font-display text-2xl uppercase tracking-tight">
            Mind <span className="text-vermilion">&amp;</span> Mani{" "}
            <span className="text-cream/50">by Ioana</span>
          </p>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-cream/50">
            Manichiuri de autor · © 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
