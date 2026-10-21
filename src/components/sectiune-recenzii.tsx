// Recenzii în poze, în două părți: cât rezistă setul și cât de aproape e rezultatul de inspirația primită.
// O pereche nouă: importă pozele din @/assets și adaug-o în listă (null afișează un cadru gol).

import { useState, type ReactNode } from "react";
import rezistenta4Initial from "@/assets/Galerie Proprie/rezistenta-4-saptamani-initial.jpeg";
import rezistenta4 from "@/assets/Galerie Proprie/rezistenta-4-saptamani.jpeg";
import rezistenta5Initial from "@/assets/Galerie Proprie/rezistenta-5-saptamani-intial.jpeg";
import rezistenta5 from "@/assets/Galerie Proprie/rezistenta-5-saptamani.jpeg";
import rezistenta5bInitial from "@/assets/Galerie Proprie/rezistenta-5-saptamani-2-initial.jpeg";
import rezistenta5b from "@/assets/Galerie Proprie/rezistenta-5-saptamani-2.jpeg";
import inspo1Vama from "@/assets/Galerie Proprie/inspo-1-vama.jpeg";
import rezultat1Vama from "@/assets/Galerie Proprie/rezultat-1-vama.jpeg";
import inspo2Fructe from "@/assets/Galerie Proprie/inspo-2-fructe.jpeg";
import romanEmpire from "@/assets/Galerie Proprie/my_roman_empire_nails.jpeg";

type Poza = string | null;

const rezistenta: {
  inainte: Poza;
  dupa: Poza;
  saptamani: number;
}[] = [
  {
    inainte: rezistenta5Initial,
    dupa: rezistenta5,
    saptamani: 5,
  },
  {
    inainte: rezistenta5bInitial,
    dupa: rezistenta5b,
    saptamani: 5,
  },
  {
    inainte: rezistenta4Initial,
    dupa: rezistenta4,
    saptamani: 4,
  },
];

const inspoRealitate: { inspo: Poza; realitate: Poza; descriere: string }[] = [
  { inspo: inspo1Vama, realitate: rezultat1Vama, descriere: "setul Vama" },
  { inspo: inspo2Fructe, realitate: romanEmpire, descriere: "setul My roman empire" },
];

function CadruPoza({
  src,
  eticheta,
  alt,
  fundal,
  bordura = "",
}: {
  src: Poza;
  eticheta: string;
  alt: string;
  fundal: string;
  bordura?: string;
}) {
  // Bordura stă pe cadru, nu pe un div părinte: altfel poza devine mai îngustă, deci și mai scundă,
  // și rămâne o fâșie goală sub ea
  return (
    <div className={`relative aspect-[4/5] overflow-hidden ${fundal} ${bordura}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full w-full place-items-center text-ink/15 halftone">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-ink/50">
            Poză
          </span>
        </div>
      )}
      <span className="absolute left-2 top-2 border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.15em] sm:text-[10px]">
        {eticheta}
      </span>
    </div>
  );
}

function TitluParte({ nr, titlu, descriere }: { nr: string; titlu: string; descriere: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <h3 className="flex items-center gap-3 font-display text-2xl uppercase leading-none sm:text-3xl">
        <span className="grid size-8 shrink-0 place-items-center border-2 border-ink bg-mustard font-mono text-xs font-bold">
          {nr}
        </span>
        {titlu}
      </h3>
      <p className="max-w-[36ch] font-mono text-xs leading-relaxed text-ink/60">{descriere}</p>
    </div>
  );
}

// Pe telefon se vede doar perechea recomandată, iar restul apar dedesubt la „Vezi mai mult”;
// de la md în sus toate stau în grilă, în ordinea din listă
function ListaRecenzii({
  recomandat,
  coloane,
  children,
}: {
  recomandat: number;
  coloane: string;
  children: ReactNode[];
}) {
  const [deschis, setDeschis] = useState(false);
  return (
    <>
      <div className={`flex flex-col gap-4 md:grid ${coloane}`}>
        {children.map((copil, i) => (
          <div
            key={i}
            className={
              i === recomandat
                ? "order-first md:order-none"
                : `${deschis ? "block" : "hidden"} md:block`
            }
          >
            {copil}
          </div>
        ))}
      </div>
      {children.length > 1 && (
        <button
          type="button"
          aria-expanded={deschis}
          onClick={() => setDeschis((d) => !d)}
          className="mt-4 w-full border-2 border-ink bg-cream px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none md:hidden"
        >
          {deschis ? "Vezi mai puțin" : "Vezi mai mult"}
        </button>
      )}
    </>
  );
}

export function SectiuneRecenzii() {
  return (
    <section id="recenzii" className="pb-14 sm:pb-20">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
            02 — Recenzii
          </p>
          <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
            Ce zic clientele
          </h2>
        </div>
      </div>

      {/* REZISTENȚĂ — ziua 1 lângă aceeași manichiură după câteva săptămâni */}
      <div className="mb-12">
        <TitluParte
          nr="A"
          titlu="Rezistență"
          descriere="Aceeași manichiură în ziua 1 și după câteva săptămâni."
        />
        <ListaRecenzii recomandat={1} coloane="md:grid-cols-3">
          {rezistenta.map((r, i) => (
            <article key={i} className="flex h-full flex-col border-4 border-ink bg-paper">
              <div className="grid grid-cols-2">
                <CadruPoza
                  src={r.inainte}
                  eticheta="Ziua 1"
                  alt="Manichiura în prima zi"
                  fundal="bg-powder-pink/40"
                />
                <CadruPoza
                  src={r.dupa}
                  eticheta={`După ${r.saptamani} săpt.`}
                  alt={`Aceeași manichiură după ${r.saptamani} săptămâni`}
                  fundal="bg-cobalt/15"
                  bordura="border-l-4 border-ink"
                />
              </div>
            </article>
          ))}
        </ListaRecenzii>
      </div>

      {/* INSPO VS REALITATE — poza trimisă de clientă lângă setul final */}
      <div>
        <TitluParte
          nr="B"
          titlu="Inspo vs realitate"
          descriere="Poza primită de la clientă și setul făcut de mine."
        />
        <ListaRecenzii recomandat={1} coloane="md:grid-cols-2">
          {inspoRealitate.map((r) => (
            <article
              key={r.descriere}
              className="flex h-full flex-col border-4 border-ink bg-paper"
            >
              <div className="relative grid grid-cols-2">
                <CadruPoza
                  src={r.inspo}
                  eticheta="Inspo"
                  alt={`Inspirația pentru ${r.descriere}`}
                  fundal="bg-mustard/40"
                />
                <CadruPoza
                  src={r.realitate}
                  eticheta="Realitate"
                  alt={`Rezultatul final: ${r.descriere}`}
                  fundal="bg-vermilion/15"
                  bordura="border-l-4 border-ink"
                />
                {/* Ștampila „vs” stă peste linia dintre cele două poze */}
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 -rotate-6 place-items-center border-2 border-ink bg-cream font-display text-lg uppercase shadow-[3px_3px_0_0_var(--color-ink)] sm:size-14 sm:text-xl"
                >
                  vs
                </span>
              </div>
            </article>
          ))}
        </ListaRecenzii>
      </div>
    </section>
  );
}
