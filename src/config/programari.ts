// Programul pentru programarea rapidă (doar N0–N2). Sursa unică de adevăr pentru sloturi:
// calendarul de pe site și verificarea de pe server citesc de aici. Orele sunt în ora României.

export type ZiSaptamana = "luni" | "marti" | "miercuri" | "joi" | "vineri" | "sambata" | "duminica";

export const PROGRAMARI = {
  fusOrar: "Europe/Bucharest",
  // Include pregătirea și curățenia. Fiecare oră din `sloturi` deschide un bloc de atâtea minute
  durataSlotMinute: 180,
  // Semipermanentul e mai scurt: blocul de 3h se împarte în două intervale de 1h30
  durataSemipermanentMinute: 90,
  // Niciun slot nu are voie să se termine după ora asta
  sfarsitMaxim: "21:00",
  preavizMinimOre: 12,
  // Câte zile calendaristice în avans se poate rezerva, socotite de azi (ultima zi e inclusă întreagă)
  maxZileAvans: 90,

  // Ora de început a fiecărui slot
  sloturi: {
    luni: ["17:00"], // începe după 17
    marti: ["09:00", "12:00"], // termină până la 15
    miercuri: ["15:00", "18:00"], // începe de la 15
    joi: ["11:00"], // termină până la 14
    vineri: [], // liber
    sambata: ["10:00", "14:00"], // de confirmat cu Ioana
    duminica: ["12:00"], // de confirmat cu Ioana
  } satisfies Record<ZiSaptamana, string[]>,

  // Zile întregi indisponibile, inclusiv capetele intervalului (format AAAA-LL-ZZ)
  zileBlocate: [
    // Crăciunul și Revelionul, când Ioana nu e în Cluj — de confirmat cu Ioana
    { de: "2026-12-24", pana: "2027-01-02" },
    // Sesiunea din iarnă — de completat cu Ioana
  ] as { de: string; pana: string }[],
};
