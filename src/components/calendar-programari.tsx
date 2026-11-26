import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { track } from "@amplitude/analytics-browser";
import { PHONE_PATTERN } from "@/lib/booking-request.functions";
import { trimiteProgramare } from "@/lib/programare.functions";
import { lungimi, niveluri, NIVELURI_RAPIDE, pretRapid, type NivelRapid } from "@/lib/preturi";
import {
  durataServiciu,
  formateazaZi,
  sloturiDisponibile,
  ziSaptamanaSlot,
  type Slot,
} from "@/lib/sloturi";

const nivelurileRapide = niveluri.filter((n) =>
  (NIVELURI_RAPIDE as readonly string[]).includes(n.nivel),
);

const zileScurt = new Intl.DateTimeFormat("ro-RO", { weekday: "short", timeZone: "UTC" });
const lunaScurt = new Intl.DateTimeFormat("ro-RO", { month: "short", timeZone: "UTC" });

// Bara de progres ține loc și de titlu al pasului; pe telefon cele trei etichete încap pe un rând
const PASI = ["Modelul", "Ziua și ora", "Datele tale"] as const;
type NrPas = 1 | 2 | 3;

const butonPrincipalCls =
  "flex-1 border-2 border-ink bg-vermilion px-4 py-4 font-mono text-xs font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:ml-auto sm:min-w-64 sm:flex-none";

// Butoanele de jos ale fiecărui slide: „Înapoi” (din pasul 2) lângă acțiunea principală, care pe desktop stă în dreapta
function Actiuni({ inapoi, children }: { inapoi?: () => void; children: ReactNode }) {
  return (
    <div className="mt-5 flex gap-2 sm:mt-6">
      {inapoi && (
        <button
          type="button"
          onClick={inapoi}
          className="shrink-0 border-2 border-ink bg-cream px-4 py-4 font-mono text-xs font-bold uppercase tracking-widest transition-colors hover:bg-mustard/40"
        >
          ← Înapoi
        </button>
      )}
      {children}
    </div>
  );
}

export function CalendarProgramari() {
  // Sloturile depind de ora curentă, deci se calculează doar în browser (fără nepotrivire la SSR)
  const [acum, setAcum] = useState<Date | null>(null);
  useEffect(() => setAcum(new Date()), []);
  const [nivel, setNivel] = useState<NivelRapid | null>(null);
  const [lungime, setLungime] = useState<string | null>(null);
  const [zi, setZi] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const durata = durataServiciu(lungime);
  const sloturi = useMemo(() => (acum ? sloturiDisponibile(acum, durata) : []), [acum, durata]);
  const zile = useMemo(() => {
    const grupate = new Map<string, Slot[]>();
    for (const s of sloturi) grupate.set(s.data, [...(grupate.get(s.data) ?? []), s]);
    return [...grupate.entries()];
  }, [sloturi]);

  // Altă durată înseamnă alte intervale: ora aleasă înainte nu mai e valabilă
  useEffect(() => setSlot(null), [durata]);

  const [nume, setNume] = useState("");
  const [telefon, setTelefon] = useState("");
  const [observatii, setObservatii] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  // Fiecare pas e un slide separat, ca o programare simplă să se termine fără derulare
  const [pas, setPas] = useState<NrPas>(1);
  const [tranzitie, setTranzitie] = useState<"" | "slide-next" | "slide-prev">("");
  const card = useRef<HTMLDivElement>(null);
  const slidePas = useRef<HTMLDivElement>(null);

  function mergiLa(urmator: NrPas) {
    setTranzitie(urmator > pas ? "slide-next" : "slide-prev");
    setPas(urmator);
    setError("");
  }

  function inapoiLa(urmator: NrPas) {
    track("booking_step_back", { de_la_pas: pas });
    mergiLa(urmator);
  }

  useEffect(() => {
    // Fără tranziție înseamnă prima randare: nu mutăm pagina cât timp nimeni n-a apăsat nimic
    if (!tranzitie) return;
    // Focus pe noul slide, ca cititoarele de ecran să-l anunțe
    slidePas.current?.focus({ preventScroll: true });
    const el = card.current;
    if (!el) return;
    // Header-ul e sticky: noul slide trebuie să înceapă sub el, nu ascuns în spatele lui
    const subHeader = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const sus = el.getBoundingClientRect().top;
    if (sus < subHeader) {
      const fara = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: window.scrollY + sus - subHeader - 12,
        behavior: fara ? "auto" : "smooth",
      });
    }
  }, [pas, tranzitie]);

  const sectiune = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sectiune.current;
    if (!el) return;
    const observer = new IntersectionObserver(([intrare]) => {
      if (intrare?.isIntersecting) {
        track("booking_calendar_viewed");
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pret = nivel && lungime ? pretRapid(nivel, lungime) : null;
  const telefonValid = PHONE_PATTERN.test(telefon);
  const poateTrimite =
    pret !== null && slot !== null && nume.trim().length >= 2 && telefonValid && !sending;

  const inputCls =
    "w-full border-2 border-ink bg-cream px-4 py-3 font-body text-base outline-none transition-colors focus:bg-mustard/20 sm:text-sm";
  const labelCls =
    "mb-1 block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60";
  const optiuneCls = (activ: boolean) =>
    `border-2 border-ink transition-all ${
      activ
        ? "bg-ink text-cream shadow-[3px_3px_0_0_var(--color-vermilion)]"
        : "bg-cream hover:bg-mustard/40"
    }`;

  const mesajEroare = error && (
    <p role="alert" className="mt-4 font-mono text-[11px] font-bold text-vermilion">
      {error}
    </p>
  );

  return (
    <section id="programare-rapida" ref={sectiune} className="pb-14 sm:pb-20">
      <div className="mb-6">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-vermilion">
          04 — Programare rapidă
        </p>
        <h2 className="mt-2 font-display text-4xl uppercase tracking-tight sm:text-5xl">
          Alege o zi și o oră
        </h2>
      </div>

      <div className="mb-4 border-4 border-ink bg-mustard p-5 sm:p-6">
        <p className="font-display text-xl uppercase leading-tight sm:text-2xl">
          Modele N0–N2 sau semipermanent N3–N4
        </p>
        <p className="mt-2 leading-relaxed text-ink/80">
          Vrei 3D, multe strasuri sau un model complex pe extensii? Trimite-mi inspirația prin
          formularul cu poze și stabilim împreună.
        </p>
        <a
          href="#programari"
          onClick={() => track("booking_redirect_complex_form")}
          className="mt-4 inline-block border-2 border-ink bg-ink px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
        >
          Formularul cu poze ↓
        </a>
      </div>

      {/* overflow-hidden: slide-ul care intră din lateral nu lărgește pagina pe telefon */}
      <div ref={card} className="overflow-hidden border-4 border-ink bg-paper">
        {done ? (
          <div className="flex flex-col items-start gap-4 p-6 sm:p-8">
            <p className="font-display text-3xl uppercase leading-tight sm:text-4xl">
              Cerere <span className="text-vermilion">primită!</span>
            </p>
            <p className="leading-relaxed text-ink/75">
              Mulțumesc, <strong>{nume}</strong>! Te sun sau îți scriu pe {telefon} ca să confirmăm
              programarea, de obicei în aceeași zi.
            </p>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!poateTrimite || !nivel || !lungime || !slot) return;
              setSending(true);
              setError("");
              try {
                const r = await trimiteProgramare({
                  data: {
                    nume,
                    telefon,
                    ...(observatii.trim() ? { observatii: observatii.trim() } : {}),
                    nivel,
                    lungime,
                    slot: slot.id,
                    ...(website ? { website } : {}),
                  },
                });
                if (r.ok) {
                  track("booking_submitted", {
                    nivel,
                    lungime,
                    pret,
                    zi_saptamana: ziSaptamanaSlot(slot),
                    ora: slot.ora,
                  });
                  setDone(true);
                  return;
                }
                if (r.motiv === "slot") {
                  track("booking_submit_failed", { motiv: "slot" });
                  // Înapoi la alegerea orei, cu mesajul afișat acolo
                  mergiLa(2);
                  setError(
                    "Ora aleasă nu mai este disponibilă. Am reîncărcat sloturile, alege alta.",
                  );
                  setSlot(null);
                  setAcum(new Date());
                }
              } catch (err) {
                track("booking_submit_failed", { motiv: "eroare" });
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
            {/* Bara de progres arată de la început că sunt trei pași */}
            <ol className="grid grid-cols-3 gap-2 border-b-4 border-ink bg-cream px-5 py-3 sm:gap-3 sm:px-7 sm:py-4">
              {PASI.map((eticheta, i) => {
                const nr = i + 1;
                return (
                  <li key={eticheta} aria-current={nr === pas ? "step" : undefined}>
                    <span
                      className={`block h-2 border-2 border-ink ${
                        nr < pas ? "bg-ink" : nr === pas ? "bg-vermilion" : "bg-paper"
                      }`}
                    />
                    <span
                      className={`mt-2 flex items-baseline gap-1.5 font-display text-sm uppercase leading-tight sm:text-xl ${
                        nr === pas ? "text-ink" : "text-ink/45"
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold sm:text-xs">{nr}</span>
                      {eticheta}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div
              key={pas}
              ref={slidePas}
              tabIndex={-1}
              role="group"
              aria-label={`Pasul ${pas} din 3: ${PASI[pas - 1]}`}
              className={`${tranzitie} p-5 outline-none sm:p-7`}
            >
              {pas === 1 && (
                <>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {nivelurileRapide.map((n) => {
                      const minim = Math.min(
                        ...lungimi
                          .map((l) => pretRapid(n.nivel, l))
                          .filter((p): p is number => p !== null),
                      );
                      return (
                        <button
                          key={n.nivel}
                          type="button"
                          aria-pressed={nivel === n.nivel}
                          onClick={() => {
                            setNivel(n.nivel as NivelRapid);
                            // N3–N4 sunt doar semipermanent: o lungime aleasă înainte poate deveni indisponibilă
                            if (lungime && pretRapid(n.nivel, lungime) === null) setLungime(null);
                          }}
                          className={`${optiuneCls(nivel === n.nivel)} px-3 py-2 text-left sm:p-3`}
                        >
                          {/* Prețul stă lângă nume, ca tot pasul să încapă pe ecranul telefonului */}
                          <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                            <span className="font-display text-lg uppercase leading-none">
                              {n.nivel} · {n.nume}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] font-bold">
                              de la {minim} lei
                            </span>
                          </span>
                          <span className="mt-1 block text-xs opacity-75">{n.descriere}</span>
                        </button>
                      );
                    })}
                  </div>

                  <p className={`${labelCls} mt-4 sm:mt-5`}>Lungimea</p>
                  {/* „Semipermanent” e lung: pe telefon ocupă un rând întreg, iar 5 coloane încap abia pe ecrane mari */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {lungimi.map((l) => {
                      const p = nivel ? pretRapid(nivel, l) : null;
                      return (
                        <button
                          key={l}
                          type="button"
                          disabled={!nivel || p === null}
                          aria-pressed={lungime === l}
                          onClick={() => setLungime(l)}
                          className={`${optiuneCls(lungime === l)} flex items-center justify-between gap-2 px-3 py-2.5 first:col-span-2 sm:py-3 disabled:cursor-not-allowed disabled:opacity-40 sm:first:col-span-1`}
                        >
                          <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                            {l}
                          </span>
                          {p !== null && <span className="font-display text-base">{p} lei</span>}
                        </button>
                      );
                    })}
                  </div>
                  {!nivel && (
                    <p className="mt-2 font-mono text-[11px] text-ink/60">
                      Alege întâi modelul ca să vezi prețul.
                    </p>
                  )}

                  <Actiuni>
                    <button
                      type="button"
                      disabled={pret === null}
                      onClick={() => {
                        // Alegerea finală din pas, nu fiecare atingere: un eveniment pe trecere
                        track("booking_service_selected", { nivel, lungime, pret });
                        mergiLa(2);
                      }}
                      className={butonPrincipalCls}
                    >
                      Continuă →
                    </button>
                  </Actiuni>
                </>
              )}

              {pas === 2 && (
                <>
                  <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-wider text-ink/60">
                    {nivel} · {lungime} · {pret} lei
                  </p>
                  {acum && zile.length === 0 ? (
                    <p className="text-ink/75">
                      Momentan nu mai sunt sloturi libere în următoarele săptămâni. Scrie-mi prin
                      formularul cu poze.
                    </p>
                  ) : (
                    <>
                      {/* Pe telefon zilele se derulează orizontal și sunt cu ~10% mai mici decât pe desktop; pb-6 lasă loc între zile și bara de derulare */}
                      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-6 sm:-mx-7 sm:px-7">
                        {zile.map(([data]) => {
                          const d = new Date(`${data}T12:00:00Z`);
                          const activ = zi === data;
                          return (
                            <button
                              key={data}
                              type="button"
                              aria-pressed={activ}
                              aria-label={formateazaZi(data)}
                              onClick={() => {
                                setZi(data);
                                setSlot(null);
                              }}
                              className={`${optiuneCls(activ)} flex w-[58px] shrink-0 flex-col items-center py-[7px] sm:w-16 sm:py-2`}
                            >
                              <span className="font-mono text-[9px] font-bold uppercase sm:text-[10px]">
                                {zileScurt.format(d)}
                              </span>
                              <span className="font-display text-[1.35rem] leading-none sm:text-2xl">
                                {d.getUTCDate()}
                              </span>
                              <span className="font-mono text-[9px] uppercase sm:text-[10px]">
                                {lunaScurt.format(d)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {zi && (
                        <>
                          <p className={`${labelCls} mt-4 first-letter:uppercase`}>
                            {formateazaZi(zi)}
                          </p>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {(zile.find(([data]) => data === zi)?.[1] ?? []).map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                aria-pressed={slot?.id === s.id}
                                onClick={() => setSlot(s)}
                                className={`${optiuneCls(slot?.id === s.id)} py-2.5 text-center font-display text-base sm:py-3 sm:text-lg`}
                              >
                                {s.ora}–{s.sfarsit}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {mesajEroare}
                  <Actiuni inapoi={() => inapoiLa(1)}>
                    <button
                      type="button"
                      disabled={slot === null}
                      onClick={() => {
                        if (!slot) return;
                        track("booking_slot_selected", {
                          nivel,
                          lungime,
                          zi_saptamana: ziSaptamanaSlot(slot),
                          ora: slot.ora,
                        });
                        mergiLa(3);
                      }}
                      className={butonPrincipalCls}
                    >
                      Continuă →
                    </button>
                  </Actiuni>
                </>
              )}

              {pas === 3 && (
                <>
                  {/* Numele și telefonul sunt scurte: stau pe un rând și pe telefon, ca pasul să încapă pe ecran */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className={labelCls} htmlFor="pr-nume">
                        Nume
                      </label>
                      <input
                        id="pr-nume"
                        required
                        maxLength={80}
                        autoComplete="name"
                        value={nume}
                        onChange={(e) => setNume(e.target.value)}
                        className={inputCls}
                        placeholder="Numele tău"
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="pr-telefon">
                        Telefon
                      </label>
                      <input
                        id="pr-telefon"
                        type="tel"
                        inputMode="numeric"
                        required
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        className={inputCls}
                        placeholder="07xxxxxxxx"
                        autoComplete="tel-national"
                        maxLength={10}
                        aria-invalid={telefon !== "" && !telefonValid}
                      />
                      {telefon !== "" && !telefonValid && (
                        <p className="mt-1 font-mono text-[11px] text-vermilion">
                          Introdu un număr de telefon valid.
                        </p>
                      )}
                    </div>
                    <div className="col-span-2">
                      <label className={labelCls} htmlFor="pr-observatii">
                        Observații (opțional)
                      </label>
                      <textarea
                        id="pr-observatii"
                        rows={2}
                        maxLength={300}
                        value={observatii}
                        onChange={(e) => setObservatii(e.target.value)}
                        className={inputCls}
                        placeholder="Culoarea preferată, alergii…"
                      />
                    </div>
                    {/* Honeypot: invizibil pentru oameni, completat doar de boți */}
                    <div
                      aria-hidden="true"
                      className="absolute -left-[9999px] h-px w-px overflow-hidden"
                    >
                      <label htmlFor="pr-website">Website</label>
                      <input
                        id="pr-website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>
                  </div>

                  {pret !== null && slot && (
                    <p className="mt-5 border-2 border-ink bg-cream p-3 text-sm leading-relaxed">
                      <strong>
                        {nivel} · {lungime}
                      </strong>{" "}
                      — {pret} lei, plătești la final ·{" "}
                      <span className="first-letter:uppercase">{formateazaZi(slot.data)}</span>,{" "}
                      {slot.ora}–{slot.sfarsit}
                    </p>
                  )}

                  {mesajEroare}
                  <Actiuni inapoi={() => inapoiLa(2)}>
                    <button type="submit" disabled={!poateTrimite} className={butonPrincipalCls}>
                      {sending ? "Se trimite…" : "Trimite cererea"}
                    </button>
                  </Actiuni>
                  <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink/60">
                    Programarea devine sigură după ce te sun sau îți scriu să o confirmăm. Atunci
                    primești și adresa exactă.
                  </p>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
