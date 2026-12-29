import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SLOT_PATTERN } from "./sloturi";

// Pozele trec doar prin memorie: sunt atașate emailului și nu se salvează nicăieri pe server
// ~512 KB per poză (în base64), deci maxim ~1,5 MB de poze pe email
export const MAX_PHOTO_BASE64 = 700_000;
// Număr românesc de 10 cifre: mobil (07) sau fix (02)
export const PHONE_PATTERN = /^0[27]\d{8}$/;

const requestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(PHONE_PATTERN),
  notes: z.string().trim().max(500).optional(),
  photos: z
    .array(
      z
        .string()
        .max(MAX_PHOTO_BASE64)
        .regex(/^[A-Za-z0-9+/]+=*$/),
    )
    .max(3),
  slot: z.string().regex(SLOT_PATTERN),
  confidentialitate: z.literal(true),
  website: z.string().max(200).optional(),
});

export const sendBookingRequest = createServerFn({ method: "POST" })
  .inputValidator((data) => requestSchema.parse(data))
  .handler(async ({ data }) => {
    if (data.website) return { ok: true as const };
    const { cereCuPoze } = await import("./programare.server");
    const { name, phone, notes, photos, slot } = data;
    return cereCuPoze({ name, phone, notes: notes || undefined, photos, slot });
  });
