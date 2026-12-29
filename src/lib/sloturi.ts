import { PROGRAMARI } from "@/config/programari";
import { SEMIPERMANENT } from "@/lib/preturi";

// Folosit și în browser (calendarul), și pe server (reverificarea la trimitere și la accept)

const ORA_MS = 60 * 60_000;

// Un slot e identificat prin data și ora locală: „2026-10-26T17:00”
export const SLOT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// O bucată din programul Ioanei, în minute de la miezul nopții (ora României)
export type Bloc = { de: number; pana: number };
// `saptamanal[0]` e duminică. O dată din `zile` înlocuiește complet programul obișnuit al zilei.
export type Program = { saptamanal: Bloc[][]; zile: Record<string, Bloc[]> };

// Un interval deja ocupat (programare sau blocare), în milisecunde
export type Interval = { inceput: number; sfarsit: number };

export type Slot = { id: string; data: string; ora: string; sfarsit: string; inceput: Date };

export function minute(ora: string) {
  const [h, m] = ora.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function oraDinMinute(total: number) {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Data calendaristică din România pentru un moment dat
export function dataLocala(moment: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PROGRAMARI.fusOrar,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(moment);
}

// Cât e ora României înaintea UTC la momentul dat (2h iarna, 3h vara)
function decalajMs(moment: Date) {
  const parti = new Intl.DateTimeFormat("en-CA", {
    timeZone: PROGRAMARI.fusOrar,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(moment);
  const citeste = (tip: Intl.DateTimeFormatPartTypes) =>
    Number(parti.find((p) => p.type === tip)?.value ?? 0);
  const caUtc = Date.UTC(
    citeste("year"),
    citeste("month") - 1,
    citeste("day"),
    citeste("hour"),
    citeste("minute"),
    citeste("second"),
  );
  return caUtc - Math.floor(moment.getTime() / 1000) * 1000;
}

// Momentul exact pentru o dată și o oră din România, corect și la trecerea la ora de vară/iarnă
export function momentLocal(data: string, ora: string) {
  const [an, luna, zi] = data.split("-").map(Number);
  const ghicit = Date.UTC(an ?? 0, (luna ?? 1) - 1, zi ?? 1) + minute(ora) * 60_000;
  const prima = new Date(ghicit - decalajMs(new Date(ghicit)));
  return new Date(ghicit - decalajMs(prima));
}

export function adaugaZile(data: string, zile: number) {
  const [an, luna, zi] = data.split("-").map(Number);
  return new Date(Date.UTC(an ?? 0, (luna ?? 1) - 1, (zi ?? 1) + zile)).toISOString().slice(0, 10);
}

// 0 = duminică
export function ziSaptamana(data: string) {
  const [an, luna, zi] = data.split("-").map(Number);
  return new Date(Date.UTC(an ?? 0, (luna ?? 1) - 1, zi ?? 1)).getUTCDay();
}

export function blocuriZi(program: Program, data: string): Bloc[] {
  return program.zile[data] ?? program.saptamanal[ziSaptamana(data)] ?? [];
}

// Cât durează o programare pentru lungimea aleasă (fără lungime aleasă încă: blocul întreg)
export function durataServiciu(lungime: string | null) {
  return lungime === SEMIPERMANENT
    ? PROGRAMARI.durataSemipermanentMinute
    : PROGRAMARI.durataSlotMinute;
}

function construiesteSlot(data: string, ora: string, durata: number): Slot {
  return {
    id: `${data}T${ora}`,
    data,
    ora,
    sfarsit: oraDinMinute(minute(ora) + durata),
    inceput: momentLocal(data, ora),
  };
}

// Toate sloturile care pot fi rezervate acum: din programul Ioanei, după preaviz, în fereastra de
// `maxZileAvans` zile și fără cele ocupate. Un serviciu mai scurt decât blocul îl împarte în mai multe intervale.
export function sloturiDisponibile(
  program: Program,
  acum = new Date(),
  durata: number = PROGRAMARI.durataSlotMinute,
  ocupate: readonly Interval[] = [],
): Slot[] {
  const primul = acum.getTime() + PROGRAMARI.preavizMinimOre * ORA_MS;
  const azi = dataLocala(acum);
  const rezultat: Slot[] = [];
  for (let i = 0; i <= PROGRAMARI.maxZileAvans; i++) {
    const data = adaugaZile(azi, i);
    for (const bloc of blocuriZi(program, data)) {
      for (let m = bloc.de; m + durata <= bloc.pana; m += durata) {
        const slot = construiesteSlot(data, oraDinMinute(m), durata);
        const t = slot.inceput.getTime();
        if (t < primul) continue;
        if (ocupate.some((o) => t < o.sfarsit && t + durata * 60_000 > o.inceput)) continue;
        rezultat.push(slot);
      }
    }
  }
  return rezultat;
}

export function gasesteSlot(
  program: Program,
  id: string,
  durata: number,
  acum = new Date(),
  ocupate: readonly Interval[] = [],
) {
  return sloturiDisponibile(program, acum, durata, ocupate).find((s) => s.id === id) ?? null;
}

// Până când o cerere neconfirmată ține ora ocupată
export function expirareCerere(inceput: Date, acum = new Date()) {
  return new Date(
    Math.min(
      acum.getTime() + PROGRAMARI.expirareCerereOre * ORA_MS,
      inceput.getTime() - PROGRAMARI.expirareInainteOre * ORA_MS,
    ),
  );
}

export function oraLocala(moment: Date) {
  return new Intl.DateTimeFormat("ro-RO", {
    timeZone: PROGRAMARI.fusOrar,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(moment);
}

export function formateazaZi(data: string) {
  // Prânz UTC ca să nu alunece în ziua vecină indiferent de fusul orar al browserului
  return new Intl.DateTimeFormat("ro-RO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${data}T12:00:00Z`));
}

const NUME_ZILE = ["duminica", "luni", "marti", "miercuri", "joi", "vineri", "sambata"];

// Pentru statistici
export function ziSaptamanaSlot(slot: Slot) {
  return NUME_ZILE[ziSaptamana(slot.data)] ?? "";
}
