import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Fiecare funcție de aici, în afară de intrare, verifică întâi sesiunea Ioanei pe server

const DATA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const ORA = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const ID = z.object({ id: z.string().uuid() });
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

async function protejat() {
  const { cereAdmin } = await import("./autentificare.server");
  await cereAdmin();
  return import("./admin.server");
}

export const sesiune = createServerFn({ method: "GET" }).handler(async () => {
  const { esteAdmin } = await import("./autentificare.server");
  return { intrata: await esteAdmin() };
});

export const cereCod = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().trim().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { trimiteCod } = await import("./autentificare.server");
    await trimiteCod(data.email);
    return { ok: true };
  });

export const intra = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ email: z.string().trim().max(200), cod: z.string().regex(/^\d{6}$/) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { verificaCod } = await import("./autentificare.server");
    return { ok: await verificaCod(data.email, data.cod) };
  });

export const iesire = createServerFn({ method: "POST" }).handler(async () => {
  const { iesi } = await import("./autentificare.server");
  await iesi();
  return { ok: true };
});

export const iaAgenda = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ de: DATA, pana: DATA }).parse(d))
  .handler(async ({ data }) => (await protejat()).agenda(data.de, data.pana));

export const schimba = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    ID.extend({ status: z.enum(["confirmata", "refuzata", "anulata"]) }).parse(d),
  )
  .handler(async ({ data }) => (await protejat()).schimbaStatus(data.id, data.status));

export const salveazaProgramare = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        data: DATA,
        ora: ORA,
        durata: z.number().int().min(15).max(600),
        nume: z.string().trim().min(1).max(80),
        telefon: optional(20),
        serviciu: optional(120),
        pret: z.number().int().min(0).max(10_000).optional(),
        observatii: optional(500),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await protejat()).salveaza(data));

export const stergeProgramare = createServerFn({ method: "POST" })
  .inputValidator((d) => ID.parse(d))
  .handler(async ({ data }) => {
    await (await protejat()).sterge(data.id);
    return { ok: true };
  });

export const adaugaBlocare = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        de: DATA,
        pana: DATA,
        oraDe: ORA.optional(),
        oraPana: ORA.optional(),
        motiv: optional(120),
      })
      .refine((x) => `${x.pana}T${x.oraPana ?? "24:00"}` > `${x.de}T${x.oraDe ?? "00:00"}`)
      .parse(d),
  )
  .handler(async ({ data }) => (await protejat()).blocheaza(data));

export const stergeBlocare = createServerFn({ method: "POST" })
  .inputValidator((d) => ID.parse(d))
  .handler(async ({ data }) => {
    await (await protejat()).deblocheaza(data.id);
    return { ok: true };
  });
