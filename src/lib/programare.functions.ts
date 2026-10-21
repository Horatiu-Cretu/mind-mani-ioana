import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PHONE_PATTERN } from "./booking-request.functions";
import { lungimi, NIVELURI_RAPIDE } from "./preturi";
import { SLOT_PATTERN } from "./sloturi";

// Logica stă în programare.server.ts, încărcat doar pe server (cheia Resend)

const cerereSchema = z.object({
  nume: z.string().trim().min(2).max(80),
  telefon: z.string().trim().regex(PHONE_PATTERN),
  observatii: z.string().trim().max(300).optional(),
  nivel: z.enum(NIVELURI_RAPIDE),
  lungime: z.string().refine((l) => lungimi.includes(l)),
  slot: z.string().regex(SLOT_PATTERN),
  // Honeypot: câmp ascuns pe care doar boții îl completează
  website: z.string().max(200).optional(),
});

export const trimiteProgramare = createServerFn({ method: "POST" })
  .inputValidator((data) => cerereSchema.parse(data))
  .handler(async ({ data }) => {
    const { trimiteCerere } = await import("./programare.server");
    // Boților le răspundem ca și cum ar fi mers, fără să trimitem nimic
    if (data.website) return { ok: true as const };
    const { website, observatii, ...rest } = data;
    return trimiteCerere(rest, observatii || undefined);
  });
