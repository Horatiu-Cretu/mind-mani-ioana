import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { PisicaMesaj, PisicaPopup } from "@/components/pisica";
import { CalendarProgramari } from "@/components/calendar-programari";
import { SectiuneRecenzii } from "@/components/sectiune-recenzii";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/contact";
import { useEffect, useRef, useState } from "react";
import { Acord } from "@/components/acord";
import { AlegeOra, MESAJ_REFUZ, useSloturi } from "@/components/alege-ora";
import { SiteFooter } from "@/components/site-footer";
import { PROGRAMARI } from "@/config/programari";
import { urmareste as track } from "@/lib/amplitude";
import { formateazaZi, type Slot } from "@/lib/sloturi";
import { Button } from "@/components/ui/button";
import {
  MAX_PHOTO_BASE64,
  PHONE_PATTERN,
  sendBookingRequest,
} from "@/lib/booking-request.functions";
import { lungimi, lungimiMobil, niveluri } from "@/lib/preturi";
import heroImg from "@/assets/hero-popart.jpg";
import galerie1 from "@/assets/Galerie Proprie/set_niv4_X.jpeg";
import galerie2 from "@/assets/Galerie Proprie/set_niv3_L.jpeg";
import galerie3 from "@/assets/Galerie Proprie/set_niv2_L_alb.jpeg";
import galerie4 from "@/assets/Galerie Proprie/set_niv4_M_flori.jpeg";
import original1 from "@/assets/Galerie Proprie/my_roman_empire_nails.jpeg";
import original2 from "@/assets/Galerie Proprie/linezz_nails.jpeg";
import original3 from "@/assets/Galerie Proprie/flower_lines_nails.jpeg";
import original4 from "@/assets/Galerie Proprie/flowers_nails.jpeg";
import diploma from "@/assets/Galerie Proprie/poza_diploma_2.jpeg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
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
  { nume: "Întreținere", pret: "Preț construcție − 30 lei" },
  { nume: "Baby Boomer", pret: "+10 lei" },
  { nume: "Demontare", pret: "40 lei" },
  { nume: "Modele 3D suplimentare", detalii: "(≥ 3 modele 3D)", pret: "+5 lei/design" },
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
            <div
              key={strat}
              aria-hidden="true"
              className={`pop-reveal absolute inset-0 ${strat}`}
              style={stil}
            />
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
  const [slot, setSlot] = useState<Slot | null>(null);
  const [acord, setAcord] = useState(false);
  const [website, setWebsite] = useState("");
  const stareSloturi = useSloturi(PROGRAMARI.durataSlotMinute);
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
  const poateTrimite =
    name.trim().length >= 2 && telefonValid && areInspiratie && slot !== null && acord && !sending;

  const inputCls =
    "w-full border-2 border-ink bg-cream px-4 py-3 font-body text-sm outline-none transition-colors focus:bg-mustard/20";
  const labelCls =
    "mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60";

  return (
    <section id="programari" className="pb-14 sm:pb-20">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
            05 — Programare cu poze
          </p>
          <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
            Haide să discutăm despre ce îți dorești
          </h2>
        </div>
        <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
          Îmi lași inspirația și ora dorită. Ți-o țin cel mult 24 de ore, până îți confirm.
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
                Mulțumesc, <strong>{name}</strong>!{" "}
                {slot && (
                  <>
                    Îți țin ora de{" "}
                    <strong>
                      {formateazaZi(slot.data)}, {slot.ora}
                    </strong>
                    , dar încă nu e confirmată.{" "}
                  </>
                )}
                Mă uit la inspirația ta și îți scriu în cel mult o zi cu prețul și confirmarea.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setDone(false);
                  poze.forEach((p) => URL.revokeObjectURL(p.url));
                  setPoze([]);
                  setNotes("");
                  setSlot(null);
                  stareSloturi.reincarca();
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
                if (!poateTrimite || !slot) return;
                setSending(true);
                setError("");
                try {
                  const photos = await Promise.all(poze.map((p) => micsoreazaPoza(p.url)));
                  const r = await sendBookingRequest({
                    data: {
                      name,
                      phone,
                      notes: notes.trim() || undefined,
                      photos,
                      slot: slot.id,
                      confidentialitate: true,
                      ...(website ? { website } : {}),
                    },
                  });
                  if (!r.ok) {
                    if (r.motiv === "slot") {
                      setSlot(null);
                      stareSloturi.reincarca();
                    }
                    setError(MESAJ_REFUZ[r.motiv]);
                    return;
                  }
                  track("Booking Request Sent");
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
                <label className={labelCls} htmlFor="bk-name">
                  Nume / cum vrei să îți spun
                </label>
                <input
                  id="bk-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                  placeholder="Numele tău"
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="bk-phone">
                  Telefon
                </label>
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
                <span className={labelCls}>Inspirația pt manichiura ta (max. {MAX_POZE} poze)</span>
                <div className="grid grid-cols-3 gap-3">
                  {poze.map((p, i) => (
                    <div
                      key={p.url}
                      className="relative aspect-square border-2 border-ink bg-cream"
                    >
                      <img
                        src={p.url}
                        alt={`Inspirație ${i + 1}`}
                        className="h-full w-full object-cover"
                      />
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
                <label className={labelCls} htmlFor="bk-notes">
                  Note
                </label>
                <textarea
                  id="bk-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className={inputCls}
                  placeholder="Preferințe de culoare, lungime, ce îți dorești…"
                />
              </div>
              <div className="min-w-0 sm:col-span-2">
                <span className={labelCls}>Ziua și ora (ține până la 3 ore)</span>
                <AlegeOra
                  key={done ? "gata" : "form"}
                  stare={stareSloturi}
                  slot={slot}
                  alege={setSlot}
                />
              </div>
              {/* Honeypot: invizibil pentru oameni, completat doar de boți */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="bk-website">Website</label>
                <input
                  id="bk-website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-3">
                  <Acord id="bk-acord" bifat={acord} schimba={setAcord} />
                </div>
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
              Alegi ora și îmi trimiți inspirația. Eu îți țin ora ocupată, mă uit la model și îți
              scriu cu prețul. Programarea e sigură când ți-o confirm.
            </p>
          </div>
          <div className="border-4 border-ink bg-mustard p-6">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
              Igienă
            </p>
            <p className="mt-2 font-display text-2xl uppercase leading-tight">
              Sterilizare la fiecare client
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const intrebariFrecvente: { intrebare: string; raspuns: string }[] = [
  {
    intrebare: "Cât durează o programare?",
    raspuns:
      "Depinde de ce îți dorești. În general, o manichiură semipermanentă poate fi realizată într-o oră, iar la modelele mai complicate ne putem întinde în jur de 3 ore.",
  },
  {
    intrebare: "Unde te găsesc?",
    raspuns:
      "În zona Iulius Mall, cartierul Mărăști. Adresa exactă ți-o trimit pe telefon după programare.",
  },
  {
    intrebare: "Ce se întâmplă dacă se rupe o unghie?",
    raspuns:
      "Dacă unghia se rupe în mai puțin de o săptămână și jumătate, vii înapoi și o vom reface fără niciun cost. După aceea, pentru mai puțin de 4 unghii, costul este de 10 lei per unghie.",
  },
  {
    intrebare: "Ce produse folosești?",
    raspuns:
      "Lucrez cu produse de calitate Yas Beauty, iar instrumentarul trece printr-un proces strict de dezinfectare și sterilizare la temperaturi înalte.",
  },
];

function SectiuneFaq() {
  return (
    <section id="intrebari" className="pb-14 sm:pb-20">
      <div className="mb-10">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
          06 — FAQ
        </p>
        <h2 className="mt-2 font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl">
          Întrebări frecvente
        </h2>
      </div>

      <div className="border-4 border-ink bg-paper">
        {intrebariFrecvente.map(({ intrebare, raspuns }) => (
          <details key={intrebare} className="group border-b-4 border-ink last:border-b-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-display text-lg uppercase leading-tight transition-colors hover:bg-mustard/30 sm:p-6 sm:text-2xl [&::-webkit-details-marker]:hidden">
              {intrebare}
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center border-2 border-ink bg-cream font-mono text-base transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-ink/75 sm:px-6 sm:pb-6">{raspuns}</p>
          </details>
        ))}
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
              Hello! Mă numesc Ioana și sunt studentă la Psihologie în Cluj-Napoca. Aici îmbin
              pasiunea mea pentru manichiură cu fascinația pentru mintea umană. Așa că te aștept la
              o „ședință de terapie” ;)
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/galerie"
                className="border-2 border-ink bg-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
              >
                Vezi galeria
              </Link>
              <a
                href="#recenzii"
                className="border-2 border-ink bg-cream px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
              >
                De ce să ai încredere
              </a>
            </div>
          </div>

          {/* Pe mobil hero-ul rămâne doar cu textul; poza și boxurile de mai jos apar de la md în sus */}
          <div className="relative col-span-12 hidden md:col-span-5 md:block">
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

          <div className="col-span-6 hidden border-4 border-ink bg-cobalt p-5 text-cream md:col-span-4 md:block">
            {/* mt păstrează poziția textului de dinainte de ștergerea etichetei „Culori plate” */}
            <p className="mt-[23px] font-display text-2xl uppercase leading-none sm:text-3xl">
              Romanticising life starts with your nails
            </p>
          </div>
          <div className="col-span-6 hidden place-items-center border-4 border-ink bg-vermilion p-5 text-center text-cream md:col-span-3 md:grid">
            <div>
              <p className="font-display text-4xl leading-none sm:text-5xl">1:1</p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                design unicat
              </p>
            </div>
          </div>
          <div className="col-span-12 hidden border-4 border-ink bg-mustard p-5 md:col-span-5 md:block">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/70">
              Acreditată în domeniu
            </p>
            <p className="mt-2 font-display text-2xl uppercase leading-tight sm:text-3xl">
              Curs + practică, dovadă mai jos
            </p>
          </div>
        </section>
      </main>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* INSPO */}
        <section id="inspo" className="py-14 sm:py-20">
          <PisicaPopup />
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

        {/* RECENZII */}
        <SectiuneRecenzii />

        {/* LOCAȚIE + ACREDITARE — pe mobil locația vine prima, apoi poza */}
        <section id="acreditare" className="grid grid-cols-12 gap-4 pb-14 sm:pb-20">
          <figure className="col-span-12 flex min-h-64 flex-col border-4 border-ink bg-brown md:col-span-8">
            <div className="grid flex-1 place-items-center p-7 text-center text-cream sm:p-10">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                  Locație
                </p>
                <p className="mt-3 font-display text-4xl uppercase leading-none sm:text-5xl">
                  Nail station
                </p>
                <p className="mt-2 font-display text-2xl uppercase leading-none text-mustard sm:text-3xl">
                  Coming soon
                </p>
              </div>
            </div>
            <figcaption className="border-t-4 border-ink bg-paper p-3 font-display text-base uppercase leading-tight tracking-tight md:text-xl">
              Zona Iulius Mall
            </figcaption>
          </figure>

          <figure className="col-span-12 flex flex-col border-4 border-ink bg-paper md:col-span-4">
            {/* Încadrarea coboară 10px față de centru; pătrat pe desktop ca să păstreze înălțimea pozelor de dinainte */}
            <img
              src={diploma}
              alt="Ioana ținând certificatul de manichiură"
              loading="lazy"
              className="aspect-[4/3] w-full border-b-4 border-ink object-cover object-[50%_calc(50%-10px)] md:aspect-square"
            />
            <figcaption className="flex items-center justify-between gap-3 p-3">
              <span className="font-display text-base uppercase leading-tight tracking-tight md:text-xl">
                Acreditare
              </span>
              {/* Tag-ul de Instagram, în stilul etichetei „Afiș nr. 07” din hero */}
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 border-2 border-ink bg-cream px-3 py-1 font-display text-sm tracking-wide transition-colors hover:bg-mustard"
              >
                {INSTAGRAM_HANDLE}
              </a>
            </figcaption>
          </figure>
        </section>

        {/* PREȚURI */}
        <section id="preturi" className="pb-14 sm:pb-20">
          <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
                03 — Tarifar
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Prețuri
              </h2>
            </div>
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
          <div className="overflow-hidden border-4 border-ink bg-paper">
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
          <div className="mt-4 border-4 border-ink bg-cream p-6">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
              La fiecare ședință
            </p>
            <p className="mt-2 leading-relaxed">
              Instrumentar sterilizat, produse profesionale și o cafea bună.
            </p>
          </div>
        </section>

        {/* PROGRAMARE RAPIDĂ (N0–N2, plus N3–N4 semipermanent) */}
        <CalendarProgramari />

        {/* PROGRAMĂRI CU POZE (seturi complexe) */}
        <SectiuneProgramari />

        {/* ÎNTREBĂRI FRECVENTE */}
        <SectiuneFaq />
      </main>

      <SiteFooter />
    </div>
  );
}
