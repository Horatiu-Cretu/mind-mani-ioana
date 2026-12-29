import type { Program } from "@/lib/sloturi";

const zi = (...ore: number[]) => ore.map((h) => ({ de: h * 60, pana: h * 60 + 180 }));
// Același program cu care pornește baza de date (vezi migrarea din db.server.ts)
export const PROGRAM: Program = {
  saptamanal: [zi(12), zi(17), zi(9, 12), zi(15, 18), zi(11), [], zi(10, 14)],
  zile: {},
};
