import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { iaDisponibilitate } from "@/lib/programare.functions";
import { formateazaZi, sloturiDisponibile, type Slot } from "@/lib/sloturi";

const zileScurt = new Intl.DateTimeFormat("ro-RO", { weekday: "short", timeZone: "UTC" });
const lunaScurt = new Intl.DateTimeFormat("ro-RO", { month: "short", timeZone: "UTC" });

export const optiuneCls = (activ: boolean) =>
  `border-2 border-ink transition-all ${
    activ
      ? "bg-ink text-cream shadow-[3px_3px_0_0_var(--color-vermilion)]"
      : "bg-cream hover:bg-mustard/40"
  }`;

// Orele libere pentru o durată, fără cele deja luate. Ambele formulare citesc din același loc.
export function useSloturi(durata: number) {
  // Sloturile depind de ora curentă, deci se calculează doar în browser (fără nepotrivire la SSR)
  const [acum, setAcum] = useState<Date | null>(null);
  useEffect(() => setAcum(new Date()), []);
  const orar = useQuery({
    queryKey: ["disponibilitate"],
    queryFn: () => iaDisponibilitate(),
    enabled: acum !== null,
    staleTime: 30_000,
  });
  const sloturi = useMemo(
    () =>
      acum && orar.data
        ? sloturiDisponibile(orar.data.program, acum, durata, orar.data.ocupate)
        : null,
    [acum, durata, orar.data],
  );
  return {
    sloturi,
    eroare: orar.isError,
    reincarca: () => {
      setAcum(new Date());
      void orar.refetch();
    },
  };
}

export function AlegeOra({
  stare,
  slot,
  alege,
}: {
  stare: ReturnType<typeof useSloturi>;
  slot: Slot | null;
  alege: (slot: Slot | null) => void;
}) {
  const [zi, setZi] = useState<string | null>(slot?.data ?? null);
  const zile = useMemo(() => {
    const grupate = new Map<string, Slot[]>();
    for (const s of stare.sloturi ?? []) grupate.set(s.data, [...(grupate.get(s.data) ?? []), s]);
    return [...grupate.entries()];
  }, [stare.sloturi]);
  const ore = zile.find(([data]) => data === zi)?.[1] ?? [];

  if (stare.eroare)
    return (
      <div role="alert" className="border-2 border-ink bg-cream p-4 text-sm">
        <p>Nu am putut încărca orele libere.</p>
        <button
          type="button"
          onClick={stare.reincarca}
          className="mt-2 font-bold underline underline-offset-2"
        >
          Încearcă din nou
        </button>
      </div>
    );
  if (stare.sloturi === null)
    return <p className="py-8 text-center text-sm text-ink/60">Se încarcă orele libere…</p>;
  if (zile.length === 0)
    return (
      <p className="text-ink/75">
        Momentan nu mai sunt ore libere în următoarele săptămâni. Scrie-mi pe Instagram și găsim o
        soluție.
      </p>
    );

  return (
    <>
      {/* Pe telefon zilele se derulează orizontal; pb-6 lasă loc între zile și bara de derulare */}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-6 sm:-mx-7 sm:px-7">
        {zile.map(([data]) => {
          const d = new Date(`${data}T12:00:00Z`);
          return (
            <button
              key={data}
              type="button"
              aria-pressed={zi === data}
              aria-label={formateazaZi(data)}
              onClick={() => {
                setZi(data);
                alege(null);
              }}
              className={`${optiuneCls(zi === data)} flex w-[58px] shrink-0 flex-col items-center py-[7px] sm:w-16 sm:py-2`}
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
      {zi && ore.length > 0 && (
        <>
          <p className="mb-1 mt-4 block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink/60">
            {formateazaZi(zi)}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ore.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={slot?.id === s.id}
                onClick={() => alege(s)}
                className={`${optiuneCls(slot?.id === s.id)} py-2.5 text-center font-display text-base sm:py-3 sm:text-lg`}
              >
                {s.ora}–{s.sfarsit}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export const MESAJ_REFUZ = {
  slot: "Ora aleasă tocmai a fost luată. Am reîncărcat orele libere, alege alta.",
  limita:
    "Ai deja două programări viitoare pe acest număr. Scrie-mi pe Instagram dacă mai vrei una.",
  aglomerat: "Sunt prea multe cereri acum. Încearcă din nou peste o oră sau scrie-mi pe Instagram.",
} as const;
