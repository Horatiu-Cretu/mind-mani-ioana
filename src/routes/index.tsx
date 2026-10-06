import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getAvailability, createBooking } from "@/lib/booking.functions";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { ro } from "date-fns/locale";
import heroImg from "@/assets/hero-popart.jpg";
import galerie1 from "@/assets/Galerie Proprie/set_niv4_X.jpeg";
import galerie2 from "@/assets/Galerie Proprie/set_niv3_L.jpeg";
import galerie3 from "@/assets/Galerie Proprie/set_niv2_L_alb.jpeg";
import galerie4 from "@/assets/Galerie Proprie/set_niv4_M_flori.jpeg";
import pisicaKissy from "@/assets/pisica-kissy.png";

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

const serviciiSuplimentare: { nume: string; detalii?: string; pret: string }[] = [
  { nume: "Întreținere", pret: "Preț inițial − 10 lei" },
  { nume: "Baby Boomer", pret: "+10 lei" },
  { nume: "Demontare", pret: "40 lei" },
  { nume: "Modele 3D suplimentare", detalii: "(≥ 3 modele 3D)", pret: "+5 lei/design" },
];

const lungimi = ["Natural", "Scurt", "Mediu", "Lung", "Extrem"];
// Prețuri în lei pe lungime; null = combinație indisponibilă
const niveluri: { nivel: string; preturi: (number | null)[] }[] = [
  { nivel: "N0", preturi: [110, 140, 150, 170, 210] },
  { nivel: "N1", preturi: [120, 150, 160, 180, 220] },
  { nivel: "N2", preturi: [130, 150, 170, 190, 230] },
  { nivel: "N3", preturi: [null, 170, 180, 200, 240] },
  { nivel: "N4", preturi: [null, 190, 200, 220, 250] },
];

const servicii = [
  "Manichiură clasică — 90 lei",
  "Gel + culoare — 140 lei",
  "Nail art manual — 180 lei",
  "Întreținere gel — 110 lei",
  "Pachet complet — 270 lei",
];

function formatDateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMonthKey(value: Date) {
  return formatDateKey(value).slice(0, 7);
}

function PisicaMesaj({ mesaj, className = "" }: { mesaj: string; className?: string }) {
  return (
    <div className={`relative flex items-end ${className}`} aria-live="polite">
      <div className="relative z-10 mb-24 max-w-44 border-4 border-ink bg-paper px-4 py-3 font-mono text-xs font-bold leading-relaxed shadow-[4px_4px_0_0_var(--color-ink)] before:absolute before:-bottom-4 before:right-5 before:size-7 before:rotate-45 before:border-b-4 before:border-r-4 before:border-ink before:bg-paper">
        {mesaj}
      </div>
      <img
        src={pisicaKissy}
        alt="Pisică roz cu o expresie de pupic"
        loading="lazy"
        width={1024}
        height={1024}
        className="-ml-5 w-36 shrink-0 drop-shadow-[4px_4px_0_var(--color-ink)] sm:w-44"
      />
    </div>
  );
}

function PisicaGalerie() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      const delay = 10_000 + Math.floor(Math.random() * 20_001);
      showTimer = setTimeout(() => {
        setVisible(true);
        hideTimer = setTimeout(() => {
          setVisible(false);
          schedule();
        }, 6_000);
      }, delay);
    };
    schedule();
    return () => {
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-50 cat-pop sm:bottom-6 sm:right-6">
      <PisicaMesaj mesaj="Miau, ce alegi?" />
    </div>
  );
}

function SectiuneProgramari() {
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [month, setMonth] = useState(() => new Date());
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState(servicii[0]);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState(false);

  const date = selectedDate ? formatDateKey(selectedDate) : "";
  const monthKey = formatMonthKey(month);

  const availability = useQuery({
    queryKey: ["availability", monthKey],
    queryFn: () => getAvailability({ data: { month: monthKey } }),
  });

  const availableDates = useMemo(
    () => new Set(Object.keys(availability.data?.slotsByDate ?? {})),
    [availability.data],
  );
  const selectedSlots = date ? availability.data?.slotsByDate[date] ?? [] : [];

  const booking = useMutation({
    mutationFn: () =>
      createBooking({ data: { name, instagram, phone: phone || undefined, service, date, time, notes: notes || undefined } }),
    onSuccess: () => setDone(true),
  });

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
            Rezervă-ți locul
          </h2>
        </div>
        <p className="max-w-[32ch] font-mono text-xs leading-relaxed text-ink/60">
          Alegi ziua și ora, iar programarea intră direct în calendarul meu.
        </p>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 border-4 border-ink bg-paper p-6 sm:p-8 md:col-span-7">
          {done ? (
            <div className="flex h-full flex-col items-start justify-center gap-5">
              <PisicaMesaj mesaj="Ne vedem la programare" className="self-center" />
              <p className="font-display text-3xl uppercase leading-tight sm:text-4xl">
                Programare <span className="text-vermilion">confirmată!</span>
              </p>
              <p className="leading-relaxed text-ink/75">
                Te aștept pe <strong>{date}</strong> la ora <strong>{time}</strong> pentru{" "}
                <strong>{service}</strong>. Programarea a intrat deja în calendarul meu.
              </p>
              <Button
                type="button"
                onClick={() => {
                  setDone(false);
                  setTime("");
                  setSelectedDate(undefined);
                }}
                variant="outline"
                className="rounded-none border-2 border-ink bg-cream px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-widest shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-mustard active:translate-y-0 active:shadow-none"
              >
                Fă altă programare
              </Button>
            </div>
          ) : (
            <form
              className="grid grid-cols-1 gap-5 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (date && time && name && instagram) booking.mutate();
              }}
            >
              <div>
                <label className={labelCls} htmlFor="bk-name">Nume</label>
                <input id="bk-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Numele tău" />
              </div>
              <div>
                <label className={labelCls} htmlFor="bk-instagram">Instagram</label>
                <input id="bk-instagram" required value={instagram} onChange={(e) => setInstagram(e.target.value)} className={inputCls} placeholder="@contul_tău" autoComplete="off" />
              </div>
              <div>
                <label className={labelCls} htmlFor="bk-phone">Telefon (opțional)</label>
                <input id="bk-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="07xx xxx xxx" />
              </div>
              <div>
                <label className={labelCls} htmlFor="bk-service">Serviciu</label>
                <select id="bk-service" value={service} onChange={(e) => setService(e.target.value)} className={inputCls}>
                  {servicii.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <span className={labelCls}>Alege ziua din calendar</span>
                <div className="border-2 border-ink bg-cream p-2 sm:p-4">
                  {availability.isPending ? (
                    <p className="p-8 text-center font-mono text-xs text-ink/55">Încarc disponibilitățile…</p>
                  ) : availability.isError ? (
                    <p className="border-2 border-vermilion bg-vermilion/10 p-4 text-sm text-vermilion">Nu am putut încărca luna. Încearcă din nou.</p>
                  ) : (
                    <Calendar
                      mode="single"
                      locale={ro}
                      selected={selectedDate}
                      month={month}
                      onMonthChange={(nextMonth) => {
                        setMonth(nextMonth);
                        setSelectedDate(undefined);
                        setTime("");
                      }}
                      onSelect={(nextDate) => {
                        setSelectedDate(nextDate);
                        setTime("");
                      }}
                      disabled={(day) => !availableDates.has(formatDateKey(day))}
                      modifiers={{ available: (day) => availableDates.has(formatDateKey(day)) }}
                      modifiersClassNames={{ available: "bg-mustard/45 font-bold" }}
                      fromMonth={new Date()}
                      className="mx-auto w-full max-w-full overflow-hidden bg-transparent [--cell-size:2rem] sm:[--cell-size:3.25rem]"
                      classNames={{
                        root: "w-full",
                        month: "w-full",
                        table: "w-full table-fixed border-collapse",
                        weekdays: "grid grid-cols-7",
                        month_caption: "font-display text-xl uppercase",
                        weekday: "font-mono text-[10px] font-bold uppercase text-ink/55",
                        week: "grid grid-cols-7",
                        day: "aspect-square min-w-0 border border-ink/20",
                        today: "outline-2 outline-offset-[-2px] outline-vermilion",
                        disabled: "text-ink/25 opacity-60",
                      }}
                    />
                  )}
                </div>
                <div className="mt-3 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-ink/55">
                  <span className="size-3 border border-ink bg-mustard/45" /> zile cu locuri disponibile
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className={labelCls}>Ora disponibilă</span>
                {!selectedDate ? (
                  <p className="border-2 border-dashed border-ink/40 px-4 py-3 text-sm text-ink/50">
                    Alege o zi evidențiată în calendar
                  </p>
                ) : selectedSlots.length === 0 ? (
                  <p className="border-2 border-dashed border-ink/40 px-4 py-3 text-sm text-ink/50">
                    Nicio oră liberă în această zi
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {selectedSlots.map((t) => (
                      <Button
                        key={t}
                        type="button"
                        onClick={() => setTime(t)}
                        variant="outline"
                        className={`rounded-none border-2 border-ink px-3 py-1.5 font-mono text-xs font-bold transition-all ${
                          time === t
                            ? "bg-ink text-cream shadow-[2px_2px_0_0_var(--color-vermilion)]"
                            : "bg-cream hover:bg-mustard/40"
                        }`}
                      >
                        {t}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls} htmlFor="bk-notes">Note (opțional)</label>
                <textarea id="bk-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputCls} placeholder="Inspirație, preferințe de culoare…" />
              </div>
              {booking.isError && (
                <p className="border-2 border-vermilion bg-vermilion/10 px-4 py-3 text-sm text-vermilion sm:col-span-2">
                  {booking.error.message}
                </p>
              )}
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={!date || !time || !name || !instagram || booking.isPending}
                  className="h-auto w-full rounded-none border-2 border-ink bg-vermilion px-6 py-4 font-mono text-xs font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                >
                  {booking.isPending ? "Se trimite…" : "Confirmă programarea"}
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
              Eu marchez în Google Calendar ferestrele „DISPONIBIL”, iar tu vezi aici
              doar zilele și orele pe care le poți rezerva. Primești confirmare pe loc.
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
              Nu plătești nimic în avans — achiți cash sau cu cardul după ședință.
            </p>
          </div>
        </div>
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
            {/* scale-y alungește blocul; mb compensează înălțimea pe care transformarea nu o ocupă în layout */}
            <h1 className="mb-[0.35em] inline-grid origin-top-left scale-y-[1.2] grid-cols-[auto_auto] font-display text-7xl uppercase leading-[0.85] tracking-tight sm:text-8xl lg:text-9xl">
              <span className="col-span-2">
                Mind <span className="text-vermilion">&amp;</span>
              </span>
              <span className="self-start pr-3 pt-1 font-mono text-[11px] font-bold normal-case tracking-[0.25em] sm:text-sm lg:text-base">
                by Ioana
              </span>
              <span className="relative -mt-[0.08em] justify-self-end text-ink/75 [text-shadow:-3px_-3px_0_var(--color-paper)]">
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
        {/* INSPO */}
        <section id="inspo" className="py-14 sm:py-20">
          <PisicaGalerie />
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
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-cobalt">
                02 — Tarifar
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
                Prețuri clare
              </h2>
            </div>
            <p className="max-w-[36ch] font-mono text-xs leading-relaxed text-ink/60">
              Tarife în lei, stabilite înainte de ședință. Fără costuri ascunse. Plata se
              efectuează la finalul programării.
            </p>
          </div>

          <div className="mb-4 overflow-x-auto border-4 border-ink bg-paper">
            <table className="w-full min-w-[520px] border-collapse text-center">
              <thead>
                <tr className="bg-ink text-cream">
                  <th className="border-2 border-ink px-3 py-[14px]" />
                  {lungimi.map((l) => (
                    <th
                      key={l}
                      scope="col"
                      className="border-2 border-ink px-3 py-[14px] font-display text-xl uppercase leading-none tracking-[0.12em] sm:text-2xl"
                    >
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {niveluri.map(({ nivel, preturi }) => (
                  <tr key={nivel}>
                    <th
                      scope="row"
                      className="border-2 border-ink bg-mustard px-3 py-0 font-display text-2xl leading-none tracking-[0.12em] sm:text-3xl"
                    >
                      {nivel}
                    </th>
                    {preturi.map((pret, i) =>
                      pret === null ? (
                        <td
                          key={lungimi[i]}
                          aria-label="Indisponibil"
                          className="border-2 border-ink bg-ink/15 px-3 py-4 font-mono text-ink/40"
                        >
                          —
                        </td>
                      ) : (
                        <td
                          key={lungimi[i]}
                          className="border-2 border-ink px-3 py-4 font-display text-lg text-vermilion sm:text-xl"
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
          <p className="mb-10 font-mono text-xs text-ink/60">
            N = nivel de complexitate al modelului (N0 – cel mai simplu, N4 – cel mai complex).
          </p>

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
              <div className="border-4 border-ink bg-cobalt p-6 text-cream">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                  Welcome Gift
                </p>
                <p className="mt-2 font-display text-5xl uppercase">50% Off</p>
                <p className="mt-1 font-display text-xl uppercase">la prima programare</p>
                <p className="mt-3 text-sm text-cream/80">
                  Ofertă valabilă pentru seturi L sau mai mici și cu un nivel de complexitate
                  până la N2.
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
