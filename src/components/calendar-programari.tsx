import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { track } from "@amplitude/analytics-browser";
import { PHONE_PATTERN } from "@/lib/booking-request.functions";
import { trimiteProgramare } from "@/lib/programare.functions";
import { lungimi, niveluri, NIVELURI_RAPIDE, pretServiciu, type NivelRapid } from "@/lib/preturi";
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

function Pas({ nr, titlu, children }: { nr: string; titlu: string; children: ReactNode }) {
  return (
    <div className="border-b-4 border-ink p-5 last:border-b-0 sm:p-7">
      <p className="mb-4 flex items-center gap-3 font-display text-xl uppercase leading-none sm:text-2xl">
        <span className="grid size-8 shrink-0 place-items-center border-2 border-ink bg-mustard font-mono text-xs font-bold">
          {nr}
        </span>
        {titlu}
      </p>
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

  useEffect(() => {
    if (nivel && lungime) track("booking_service_selected", { serviciu: lungime, nivel });
  }, [nivel, lungime]);

  const pret = nivel && lungime ? pretServiciu(nivel, lungime) : null;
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
          Doar pentru modele simple (N0–N2)
        </p>
        <p className="mt-2 leading-relaxed text-ink/80">
          Vrei 3D, multe strasuri sau un model complex? Trimite-mi inspirația prin formularul cu
          poze și stabilim împreună.
        </p>
        <a
          href="#programari"
          onClick={() => track("booking_redirect_complex_form")}
          className="mt-4 inline-block border-2 border-ink bg-ink px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
        >
          Formularul cu poze ↓
        </a>
      </div>

      <div className="border-4 border-ink bg-paper">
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
                  track("booking_submitted");
                  setDone(true);
                  return;
                }
                if (r.motiv === "slot") {
                  setError(
                    "Ora aleasă nu mai este disponibilă. Am reîncărcat sloturile, alege alta.",
                  );
                  setSlot(null);
                  setAcum(new Date());
                }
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
            <Pas nr="1" titlu="Modelul">
              <div className="grid gap-2 sm:grid-cols-3">
                {nivelurileRapide.map((n) => {
                  const minim = Math.min(...n.preturi.filter((p): p is number => p !== null));
                  return (
                    <button
                      key={n.nivel}
                      type="button"
                      aria-pressed={nivel === n.nivel}
                      onClick={() => setNivel(n.nivel as NivelRapid)}
                      className={`${optiuneCls(nivel === n.nivel)} p-3 text-left`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-lg uppercase leading-none">
                          {n.nivel} · {n.nume}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs opacity-75">{n.descriere}</span>
                      <span className="mt-2 block font-mono text-[11px] font-bold">
                        de la {minim} lei
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className={`${labelCls} mt-5`}>Lungimea</p>
              {/* „Semipermanent” e lung: pe telefon ocupă un rând întreg, iar 5 coloane încap abia pe ecrane mari */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {lungimi.map((l) => {
                  const p = nivel ? pretServiciu(nivel, l) : null;
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={!nivel || p === null}
                      aria-pressed={lungime === l}
                      onClick={() => setLungime(l)}
                      className={`${optiuneCls(lungime === l)} flex items-center justify-between gap-2 px-3 py-3 first:col-span-2 disabled:cursor-not-allowed disabled:opacity-40 sm:first:col-span-1`}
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
            </Pas>

            <Pas nr="2" titlu="Ziua și ora">
              {acum && zile.length === 0 ? (
                <p className="text-ink/75">
                  Momentan nu mai sunt sloturi libere în următoarele 4 săptămâni. Scrie-mi prin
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
                            onClick={() => {
                              setSlot(s);
                              track("booking_slot_selected", {
                                zi_saptamana: ziSaptamanaSlot(s),
                                ora: s.ora,
                              });
                            }}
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
            </Pas>

            <Pas nr="3" titlu="Datele tale">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <div className="sm:col-span-2">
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

              {error && (
                <p role="alert" className="mt-3 font-mono text-[11px] font-bold text-vermilion">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={!poateTrimite}
                className="mt-4 w-full border-2 border-ink bg-vermilion px-6 py-4 font-mono text-xs font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
              >
                {sending ? "Se trimite…" : "Trimite cererea"}
              </button>
              <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink/60">
                Programarea devine sigură după ce te sun sau îți scriu să o confirmăm. Atunci
                primești și adresa exactă.
              </p>
            </Pas>
          </form>
        )}
      </div>
    </section>
  );
}
