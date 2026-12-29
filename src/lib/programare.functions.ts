import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PHONE_PATTERN } from "./booking-request.functions";
import { lungimi, NIVELURI_RAPIDE } from "./preturi";
import { SLOT_PATTERN } from "./sloturi";

// Logica stă în programare.server.ts, încărcat doar pe server (baza de date, cheia Resend)

const rezervareSchema = z.object({
  nume: z.string().trim().min(2).max(80),
  telefon: z.string().trim().regex(PHONE_PATTERN),
  observatii: z.string().trim().max(300).optional(),
  nivel: z.enum(NIVELURI_RAPIDE),
  lungime: z.string().refine((l) => lungimi.includes(l)),
  slot: z.string().regex(SLOT_PATTERN),
  // Fără acordul pe nota de confidențialitate cererea nu trece nici dacă formularul e ocolit
  confidentialitate: z.literal(true),
  // Honeypot: câmp ascuns pe care doar boții îl completează
  website: z.string().max(200).optional(),
});

export const trimiteProgramare = createServerFn({ method: "POST" })
  .inputValidator((data) => rezervareSchema.parse(data))
  .handler(async ({ data }) => {
    // Boților le răspundem ca și cum ar fi mers, fără să salvăm nimic
    if (data.website) return { ok: true as const };
    const { rezervaRapid } = await import("./programare.server");
    const { nume, telefon, nivel, lungime, slot, observatii } = data;
    return rezervaRapid({ nume, telefon, nivel, lungime, slot }, observatii || undefined);
  });

export const iaDisponibilitate = createServerFn({ method: "GET" }).handler(async () => {
  const { disponibilitate } = await import("./programare.server");
  return disponibilitate();
});
