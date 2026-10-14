import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { PisicaMesaj, PisicaPopup } from "@/components/pisica";
import { OfertaPopup } from "@/components/oferta-popup";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MAX_PHOTO_BASE64,
  PHONE_PATTERN,
  sendBookingRequest,
} from "@/lib/booking-request.functions";
import heroImg from "@/assets/hero-popart.jpg";
import galerie1 from "@/assets/Galerie Proprie/set_niv4_X.jpeg";
import galerie2 from "@/assets/Galerie Proprie/set_niv3_L.jpeg";
import galerie3 from "@/assets/Galerie Proprie/set_niv2_L_alb.jpeg";
import galerie4 from "@/assets/Galerie Proprie/set_niv4_M_flori.jpeg";
import original1 from "@/assets/Galerie Proprie/my_roman_empire_nails.jpeg";
import original2 from "@/assets/Galerie Proprie/linezz_nails.jpeg";
import original3 from "@/assets/Galerie Proprie/flower_lines_nails.jpeg";
import original4 from "@/assets/Galerie Proprie/flowers_nails.jpeg";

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
    titlu: "My roman empire",
    original: original1,
    bg: "bg-vermilion/15",
  },
  {
    img: galerie2,
    nr: "02",
    titlu: "Orange crush",
    original: original2,
    bg: "bg-mustard/25",
  },
  {
    img: galerie3,
    nr: "03",
    titlu: "Frosty",
    original: original3,
    bg: "bg-cobalt/15",
  },
  {
    img: galerie4,
    nr: "04",
    titlu: "Polka & petals",
    original: original4,
    bg: "bg-vermilion/15",
  },
];

const serviciiSuplimentare: { nume: string; detalii?: string; pret: string }[] = [
  { nume: "Întreținere", pret: "Preț inițial − 10 lei" },
  { nume: "Baby Boomer", pret: "+10 lei" },
  { nume: "Demontare", pret: "40 lei" },
  { nume: "Modele 3D suplimentare", detalii: "(≥ 3 modele 3D)", pret: "+5 lei/design" },
];

const lungimi = ["Natural", "Scurt", "Mediu", "Lung", "Extrem"];
// Pe mobil lungimile din mijloc apar doar cu inițiala, ca tabelul să încapă pe ecran
const lungimiMobil = ["Natural", "S", "M", "L", "Extrem"];
// Prețuri în lei pe lungime; null = combinație indisponibilă
const niveluri: { nivel: string; nume: string; descriere: string; preturi: (number | null)[] }[] = [
  { nivel: "N0", nume: "Back to the basics", descriere: "model simplu, fără bătăi de cap", preturi: [110, 140, 150, 170, 210] },
  { nivel: "N1", nume: "Basics with a twist", descriere: "culoare simplă, pigment sau french ;*", preturi: [120, 150, 160, 180, 220] },
  { nivel: "N2", nume: "Line me up", descriere: "adaugă un model simplu pe oricâte unghii dorești", preturi: [130, 150, 170, 190, 230] },
  { nivel: "N3", nume: "Spice me up", descriere: "un model complex/3D pe 2 unghiuțe", preturi: [null, 170, 180, 200, 240] },
  { nivel: "N4", nume: "Wild'n out", descriere: "go crazy! Strasuri, culori, modele 3D (incluse până la 4) și nu numai", preturi: [null, 190, 200, 220, 250] },
];

function Lucrare({ lucrare: l, lata }: { lucrare: (typeof lucrari)[number]; lata: boolean }) {
  const [original, setOriginal] = useState(false);

  return (
    <figure
      className={`col-span-6 flex flex-col border-4 border-ink bg-paper transition-transform duration-200 hover:-translate-y-1 ${
        lata ? "md:col-span-7" : "md:col-span-5"
      }`}
    >
      <div className={`${l.bg} relative overflow-hidden border-b-4 border-ink md:flex-1`}>
        <img
          src={l.img}
          alt={`Manichiură ${l.titlu}`}
          width={816}
          height={816}
          loading="lazy"
          className="aspect-square w-full object-cover md:aspect-auto md:h-full md:min-h-64"
        />
        {/* Tranziție pop art din colțul stânga jos: contur ink, val de buline, apoi originalul */}
        {["bg-ink", "halftone bg-mustard text-vermilion", ""].map((strat, i) => {
          // La „Back” straturile se retrag în ordine inversă, originalul primul
          const intarziere = (original ? i : 2 - i) * 90;
          const stil = {
            clipPath: `circle(${original ? "150%" : "0%"} at 0% 100%)`,
            transitionDelay: `${intarziere}ms`,
          };
          return i < 2 ? (
            <div key={strat} aria-hidden="true" className={`pop-reveal absolute inset-0 ${strat}`} style={stil} />
          ) : (
            <img
              key="original"
              src={l.original}
              alt={original ? `Manichiură ${l.titlu} — originalul` : ""}
              aria-hidden={!original}
              loading="lazy"
              className="pop-reveal absolute inset-0 h-full w-full object-cover"
              style={stil}
            />
          );
        })}
      </div>
      <figcaption className="flex flex-1 flex-col items-start justify-between gap-2 p-3 md:flex-none md:flex-row md:items-center md:gap-4 md:p-4">
        <span className="font-display text-base uppercase leading-tight tracking-tight md:text-2xl">
          {l.titlu}
        </span>
        <button
          type="button"
          onClick={() => setOriginal((v) => !v)}
          aria-pressed={original}
          className="shrink-0 border-2 border-ink bg-dusty-rose px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-cream md:px-6 md:py-3 md:text-[11px] md:tracking-widest shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
        >
          {original ? "Back" : "Vezi originalul"}
        </button>
      </figcaption>
    </figure>
  );
}

const MAX_POZE = 3;
// Peste această mărime, decodarea pe telefon poate bloca pagina
const MAX_POZA_ORIGINALA_MB = 20;

// Pozele de pe telefon au câțiva MB; le micșorăm la o mărime potrivită pentru email (~500 KB)
async function micsoreazaPoza(url: string): Promise<string> {
  const img = new Image();
  img.src = url;
  // Unele formate (ex. HEIC în Chrome) nu pot fi citite de browser
  await img.decode().catch(() => {
    throw new Error("Una dintre poze nu poate fi citită. Încearcă o poză JPG sau PNG.");
  });
  for (const [latura, calitate] of [
    [1280, 0.8],
    [1280, 0.65],
    [1024, 0.6],
  ] as const) {
    const scala = Math.min(1, latura / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scala);
    canvas.height = Math.round(img.naturalHeight * scala);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const base64 = canvas.toDataURL("image/jpeg", calitate).split(",")[1] ?? "";
    if (base64.length <= MAX_PHOTO_BASE64) return base64;
  }
  throw new Error("Una dintre poze este prea mare. Încearcă o altă poză.");
}

function SectiuneProgramari() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [poze, setPoze] = useState<{ file: File; url: string }[]>([]);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Previzualizările sunt URL-uri temporare; le eliberăm la ștergere și la demontare
  const pozeRef = useRef(poze);
  pozeRef.current = poze;
  useEffect(() => () => pozeRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const adaugaPoze = (files: FileList | null) => {
    if (!files) return;
    const imagini = Array.from(files).filter((f) => f.type.startsWith("image/"));
    const potrivite = imagini.filter((f) => f.size <= MAX_POZA_ORIGINALA_MB * 1024 * 1024);
    setError(
      potrivite.length < imagini.length
        ? `Pozele mai mari de ${MAX_POZA_ORIGINALA_MB} MB nu pot fi adăugate.`
        : "",
    );
    const noi = potrivite
      .slice(0, MAX_POZE - poze.length)
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPoze([...poze, ...noi]);
  };

  const stergePoza = (index: number) => {
    const poza = poze[index];
    if (poza) URL.revokeObjectURL(poza.url);
    setPoze(poze.filter((_, i) => i !== index));
  };

  // Cel puțin o poză sau o notă, ca să am de la ce porni
  const areInspiratie = poze.length > 0 || notes.trim() !== "";
  const telefonValid = PHONE_PATTERN.test(phone);
  const poateTrimite = name.trim() !== "" && telefonValid && areInspiratie && !sending;

  const inputCls =
    "w-full border-2 border-ink bg-cream px-4 py-3 font-body text-sm outline-none transition-colors focus:bg-mustard/20";
  const labelCls = "mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60";

  return (
    <section id="programari" className="pb-14 sm:pb-20">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
            03 — Programări
          </p>
          <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
            Haide să discutăm despre ce îți dorești
          </h2>
        </div>
        <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
          Îmi lași datele și inspirația, iar eu îți scriu ca să stabilim detaliile.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 border-4 border-ink bg-paper p-6 sm:p-8 md:col-span-7">
          {done ? (
            <div className="flex h-full flex-col items-start justify-center gap-5">
              <PisicaMesaj mesaj="Ne auzim curând!" className="self-center" />
              <p className="font-display text-3xl uppercase leading-tight sm:text-4xl">
                Cerere <span className="text-vermilion">trimisă!</span>
              </p>
              <p className="leading-relaxed text-ink/75">
                Mulțumesc, <strong>{name}</strong>! Îți scriu în curând pe WhatsApp ca să
                stabilim ziua, ora și detaliile.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setDone(false);
                  poze.forEach((p) => URL.revokeObjectURL(p.url));
                  setPoze([]);
                  setNotes("");
                }}
                variant="outline"
                className="rounded-none border-2 border-ink bg-cream px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
              >
                Trimite altă cerere
              </Button>
            </div>
          ) : (
            <form
              className="grid grid-cols-1 gap-5 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!poateTrimite) return;
                setSending(true);
                setError("");
                try {
                  const photos = await Promise.all(poze.map((p) => micsoreazaPoza(p.url)));
                  await sendBookingRequest({
                    data: { name, phone, notes: notes.trim() || undefined, photos },
                  });
                  setDone(true);
                } catch (err) {
                  // Erorile de validare zod vin ca JSON brut, nu le arătăm clientei
                  const mesaj = err instanceof Error ? err.message : "";
                  setError(
                    mesaj && !mesaj.startsWith("[")
                      ? mesaj
                      : "Nu am putut trimite cererea. Verifică datele și încearcă din nou.",
                  );
                } finally {
                  setSending(false);
                }
              }}
            >
              <div>
                <label className={labelCls} htmlFor="bk-name">Nume / cum vrei să îți spun</label>
                <input id="bk-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Numele tău" />
              </div>
              <div>
                <label className={labelCls} htmlFor="bk-phone">Telefon (WhatsApp)</label>
                <input
                  id="bk-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  // Păstrăm doar cifrele, ca să nu poată fi introduse spații, + sau litere
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className={inputCls}
                  placeholder="07xxxxxxxx"
                  autoComplete="tel-national"
                  maxLength={10}
                  pattern="0[27][0-9]{8}"
                  title="Introdu un număr de telefon valid."
                  aria-invalid={phone !== "" && !telefonValid}
                  aria-describedby="bk-phone-hint"
                />
                {phone !== "" && !telefonValid && (
                  <p id="bk-phone-hint" className="mt-1 font-mono text-[11px] text-vermilion">
                    Introdu un număr de telefon valid.
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <span className={labelCls}>
                  Inspirația pt manichiura ta (max. {MAX_POZE} poze)
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {poze.map((p, i) => (
                    <div key={p.url} className="relative aspect-square border-2 border-ink bg-cream">
                      <img src={p.url} alt={`Inspirație ${i + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => stergePoza(i)}
                        aria-label={`Șterge poza ${i + 1}`}
                        className="absolute right-1 top-1 grid size-7 place-items-center border-2 border-ink bg-cream font-mono text-xs font-bold transition-colors hover:bg-vermilion hover:text-cream"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {poze.length < MAX_POZE && (
                    <label
                      htmlFor="bk-poze"
                      className="grid aspect-square cursor-pointer place-items-center border-2 border-dashed border-ink/50 bg-cream p-2 text-center font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-ink/55 transition-colors hover:bg-mustard/30"
                    >
                      + Adaugă poză
                    </label>
                  )}
                </div>
                <input
                  id="bk-poze"
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    adaugaPoze(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor="bk-notes">Note</label>
                <textarea id="bk-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputCls} placeholder="Preferințe de culoare, lungime, ce îți dorești…" />
              </div>
              <div className="sm:col-span-2">
                {!areInspiratie && (
                  <p className="mb-3 font-mono text-[11px] text-ink/60">
                    Adaugă cel puțin o poză sau o notă ca să poți trimite cererea.
                  </p>
                )}
                {error && (
                  <p role="alert" className="mb-3 font-mono text-[11px] font-bold text-vermilion">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={!poateTrimite}
                  className="h-auto w-full rounded-none border-2 border-ink bg-vermilion px-6 py-4 font-mono text-xs font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                >
                  {sending ? "Se trimite…" : "Trimite cererea"}
                </Button>
              </div>
            </form>
          )}
        </div>

        <div className="col-span-12 flex flex-col gap-4 md:col-span-5">
          <div className="border-4 border-ink bg-cobalt p-6 text-cream">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
              Cum funcționează
            </p>
            <p className="mt-2 leading-relaxed text-cream/90">
              Completezi formularul, iar eu îți scriu pe WhatsApp ca să stabilim împreună ziua, ora,
              designul și tariful potrivit pentru ce îți dorești.
            </p>
          </div>
          <div className="border-4 border-ink bg-mustard p-6">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
              Plată
            </p>
            <p className="mt-2 font-display text-2xl uppercase leading-tight">
              Plata se efectuează la finalul programării
            </p>
            <p className="mt-3 text-sm text-ink/75">
              Nu plătești nimic în avans — achiți cash sau prin transfer bancar după ședință.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectiuneIntrebari() {
  const [mesaj, setMesaj] = useState("");
  const [trimis, setTrimis] = useState(false);

  return (
    <section id="intrebari" className="pb-14 sm:pb-20">
      <div className="mb-10">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
          05 — Anonim
        </p>
        <h2 className="mt-2 font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl">
          Întrebări și sugestii
        </h2>
      </div>

      <div className="border-4 border-ink bg-paper p-6 sm:p-8">
        {trimis ? (
          <div className="flex flex-col items-start gap-4">
            <p className="font-display text-3xl uppercase leading-tight sm:text-4xl">
              Mulțumesc, <span className="text-vermilion">am primit!</span>
            </p>
            <Button
              type="button"
              onClick={() => {
                setMesaj("");
                setTrimis(false);
              }}
              variant="outline"
              className="rounded-none border-2 border-ink bg-cream px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
            >
              Mai scrie ceva
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              // TODO: unde ajung mesajele anonime se stabilește mai târziu
              if (mesaj.trim()) setTrimis(true);
            }}
          >
            <label htmlFor="intrebare" className="sr-only">
              Întrebarea sau sugestia ta
            </label>
            <textarea
              id="intrebare"
              value={mesaj}
              onChange={(e) => setMesaj(e.target.value)}
              rows={5}
              maxLength={1000}
              placeholder="Spune-mi anonim ce nelămuriri, sugestii sau curiozități ai..."
              className="w-full border-2 border-ink bg-cream px-4 py-3 font-body text-sm outline-none transition-colors focus:bg-mustard/20"
            />
            <Button
              type="submit"
              disabled={!mesaj.trim()}
              className="h-auto self-end rounded-none border-2 border-ink bg-cobalt px-6 py-4 font-mono text-xs font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              Trimite anonim
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

function Index() {
  return (
    <div className="min-h-screen bg-cream font-body text-ink antialiased">
      <SiteHeader />

      <main id="top" className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* HERO — bento afiș */}
        <section className="grid grid-cols-12 gap-4 py-10 sm:py-14">
          <div className="relative col-span-12 overflow-hidden border-4 border-ink bg-paper p-7 sm:p-10 md:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 size-40 text-ink opacity-[0.07] halftone"
            />
            {/* Logo în bloc pătrat: „Mind &” sus, „Mani” suprapus dedesubt, „by Ioana” în stânga lui */}
            <h1 className="inline-grid grid-cols-[auto_auto] font-logo text-6xl leading-[1.05] sm:text-8xl lg:text-9xl">
              <span className="col-span-2">
                Mind <span className="text-vermilion">&amp;</span>
              </span>
              <span className="self-start pr-3 pt-1 font-mono text-[11px] font-bold normal-case tracking-[0.25em] sm:text-sm lg:text-base">
                by Ioana
              </span>
              <span className="relative -mt-[0.08em] justify-self-end text-ink-soft [text-shadow:-3px_-3px_0_var(--color-paper)]">
                Mani
              </span>
            </h1>
            <p className="mt-6 max-w-[46ch] leading-relaxed text-ink/75">
              Hello! Mă numesc Ioana și sunt studentă la Psihologie în Cluj-Napoca. Aici
              îmbin pasiunea mea pentru manichiură cu fascinația pentru mintea umană. Așa
              că te aștept la o „ședință de terapie” ;)
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/galerie"
                className="border-2 border-ink bg-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
              >
                Vezi galeria
              </Link>
              <a
                href="#acreditare"
                className="border-2 border-ink bg-cream px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
              >
                De ce să ai încredere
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
              className="relative h-full w-full border-4 border-ink object-cover saturate-70"
            />
            <span className="absolute bottom-4 left-4 border-2 border-ink bg-cream px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
              Afiș nr. 07
            </span>
          </div>

          <div className="col-span-6 border-4 border-ink bg-cobalt p-5 text-cream md:col-span-4">
            {/* mt păstrează poziția textului de dinainte de ștergerea etichetei „Culori plate” */}
            <p className="mt-[23px] font-display text-2xl uppercase leading-none sm:text-3xl">
              Romanticising life starts with your nails
            </p>
          </div>
          <div className="col-span-6 grid place-items-center border-4 border-ink bg-vermilion p-5 text-center text-cream md:col-span-3">
            <div>
              <p className="font-display text-4xl leading-none sm:text-5xl">1:1</p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                design unicat
              </p>
            </div>
          </div>
          <div className="col-span-12 border-4 border-ink bg-mustard p-5 md:col-span-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/70">
              Acreditată în domeniu
            </p>
            <p className="mt-2 font-display text-2xl uppercase leading-tight sm:text-3xl">
              Curs + practică, dovadă mai jos
            </p>
          </div>
        </section>
      </main>

      {/* BANDA */}
      <div className="border-y-4 border-ink bg-ink py-3">
        <p className="mx-auto max-w-6xl px-5 text-center font-display text-lg uppercase tracking-wide text-cream sm:px-8 sm:text-2xl">
          Pops of color · Hand made · <span className="text-mustard">With love</span>
        </p>
      </div>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* INSPO */}
        <section id="inspo" className="py-14 sm:py-20">
          <PisicaPopup />
          <OfertaPopup sectiuneId="inspo" />
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
                01 — Inspo
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Idei pentru setul tău
              </h2>
            </div>
            <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
              Alege un model care îți place sau pornește de la el pentru un design nou.
            </p>
          </div>

          <div className="grid grid-cols-12 gap-3 md:gap-4">
            {lucrari.map((l, i) => (
              <Lucrare key={l.nr} lucrare={l} lata={i % 2 === 0} />
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              to="/galerie"
              className="border-2 border-ink bg-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
            >
              Vezi manichiurile făcute de mine →
            </Link>
          </div>
        </section>

        {/* PREȚURI */}
        <section id="preturi" className="pb-14 sm:pb-20">
          <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
                02 — Tarifar
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Prețuri
              </h2>
            </div>
            <p className="max-w-[36ch] font-mono text-xs leading-relaxed text-ink/60">
              Tarife în lei, stabilite înainte de ședință, după o scurtă consultație pe Insta. Fără costuri ascunse. Plata se
              efectuează la finalul programării.
            </p>
          </div>

          <div className="mb-4 overflow-x-auto border-4 border-ink bg-paper">
            <table className="w-full border-collapse text-center sm:min-w-[520px]">
              <thead>
                {/* Săgeata „Construcții” acoperă coloanele de la Scurt la Extrem */}
                <tr>
                  <td colSpan={2} />
                  <th colSpan={4} scope="colgroup" className="px-1 pb-2 pt-3 sm:px-3">
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] sm:text-[11px]">
                      Construcții
                    </span>
                    <span aria-hidden="true" className="mt-1 flex items-center">
                      <span className="h-[3px] flex-1 bg-ink" />
                      <span className="border-y-[6px] border-l-[10px] border-y-transparent border-l-ink" />
                    </span>
                  </th>
                </tr>
                <tr className="bg-ink text-cream">
                  <th className="border-2 border-ink px-1 py-2 sm:px-3 sm:py-[14px]" />
                  {lungimi.map((l, i) => (
                    <th
                      key={l}
                      scope="col"
                      className="border-2 border-ink px-1 py-2 font-body text-[11px] font-semibold uppercase leading-none sm:px-3 sm:py-[14px] sm:font-display sm:text-2xl sm:font-normal sm:tracking-[0.12em]"
                    >
                      <abbr title={l} className="no-underline sm:hidden">
                        {lungimiMobil[i]}
                      </abbr>
                      <span className="hidden sm:inline">{l}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {niveluri.map(({ nivel, preturi }) => (
                  <tr key={nivel}>
                    <th
                      scope="row"
                      className="border-2 border-ink bg-mustard px-1 py-0 font-body text-sm font-semibold leading-none sm:px-3 sm:font-display sm:text-3xl sm:font-normal sm:tracking-[0.12em]"
                    >
                      {nivel}
                    </th>
                    {preturi.map((pret, i) =>
                      pret === null ? (
                        <td
                          key={lungimi[i]}
                          aria-label="Indisponibil"
                          className="border-2 border-ink bg-ink/15 px-1 py-2 font-mono text-ink/40 sm:px-3 sm:py-4"
                        >
                          —
                        </td>
                      ) : (
                        <td
                          key={lungimi[i]}
                          className="border-2 border-ink px-1 py-2 font-display text-xs text-vermilion sm:px-3 sm:py-4 sm:text-xl"
                        >
                          {pret} lei
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mb-10 font-mono text-xs leading-relaxed text-ink/60">
            <p>N = nivel de complexitate al modelului</p>
            <ul className="mt-2">
              {niveluri.map((n) => (
                <li key={n.nivel}>
                  <span className="font-bold text-ink">
                    {n.nivel} – {n.nume}:
                  </span>{" "}
                  {n.descriere}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              Detaliile și prețul fix se vor oferi în urma unei scurte discuții cu mine pe
              Instagram. Dacă vrei să povestim, completează formularul de mai jos! Kisses
            </p>
          </div>

          <h3 className="mb-4 font-display text-2xl uppercase tracking-tight sm:text-3xl">
            Servicii suplimentare
          </h3>
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 overflow-hidden border-4 border-ink bg-paper self-center md:col-span-7">
              {serviciiSuplimentare.map((t, i) => (
                <div
                  key={t.nume}
                  className={`flex items-baseline justify-between gap-4 px-5 py-4 ${
                    i < serviciiSuplimentare.length - 1 ? "border-b-2 border-ink" : ""
                  }`}
                >
                  <div>
                    <p className="font-display text-lg uppercase tracking-tight sm:text-xl">
                      {t.nume}
                    </p>
                    {t.detalii && <p className="text-sm text-ink/65">{t.detalii}</p>}
                  </div>
                  <p className="shrink-0 text-right font-display text-2xl text-vermilion sm:text-3xl">
                    {t.pret}
                  </p>
                </div>
              ))}
            </div>
            <div className="col-span-12 flex flex-col justify-between gap-4 md:col-span-5">
              <div id="oferta" className="scroll-mt-32 border-4 border-ink bg-cobalt p-6 text-cream">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                  Welcome Gift
                </p>
                <p className="mt-2 font-display text-5xl uppercase">30% Off</p>
                <p className="mt-1 font-display text-xl uppercase">la prima programare</p>
                <p className="mt-3 text-sm text-cream/80">
                  Ofertă valabilă pentru seturi M sau mai mici și cu un nivel de complexitate
                  până la N3.
                </p>
              </div>
              <div className="border-4 border-ink bg-cream p-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
                  La fiecare ședință
                </p>
                <p className="mt-2 leading-relaxed">
                  Instrumentar sterilizat, produse profesionale și o cafea bună.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PROGRAMĂRI */}
        <SectiuneProgramari />

        {/* ACREDITARE */}
        <section id="acreditare" className="pb-14 sm:pb-20">
          <div className="mb-10">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
              04 — Acreditare
            </p>
            <h2 className="mt-2 max-w-[20ch] font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl">
              Acreditată în domeniu
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 border-4 border-ink bg-mustard p-6 md:col-span-5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
                Curs
              </p>
              <p className="mt-2 leading-relaxed text-ink/80">
                Sunt acreditată în manichiură și nail art, cu un curs de specializare și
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
            <div className="col-span-12 border-4 border-ink bg-cobalt p-6 text-cream md:col-span-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                Igienă
              </p>
              <p className="mt-2 font-display text-xl uppercase leading-tight">
                Sterilizare la fiecare client
              </p>
            </div>
          </div>
        </section>

        {/* ÎNTREBĂRI ȘI SUGESTII */}
        <SectiuneIntrebari />
      </main>

      {/* FOOTER */}
      <footer className="border-t-4 border-ink bg-ink py-8 text-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 sm:flex-row sm:items-center sm:px-8">
          <p className="font-logo text-2xl">
            Mind <span className="text-vermilion">&amp;</span> Mani{" "}
            <span className="text-cream/50">by Ioana</span>
          </p>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-cream/50">
            <span className="font-display text-base font-normal normal-case tracking-wide">@ioana__iacob</span> · © 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
