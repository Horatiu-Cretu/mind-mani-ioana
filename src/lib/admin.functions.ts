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

export const intra = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ parola: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { verificaParola } = await import("./autentificare.server");
    return verificaParola(data.parola);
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

// „Orele mele”: null pe o dată înseamnă „revino la programul obișnuit al zilei”
const BLOCURI = z
  .array(
    z.object({
      de: z.number().int().min(0),
      pana: z
        .number()
        .int()
        .max(24 * 60),
    }),
  )
  .max(12);

export const iaProgram = createServerFn({ method: "GET" }).handler(async () => {
  await protejat();
  const [{ baza }, { citesteProgram }] = await Promise.all([
    import("./db.server"),
    import("./program.server"),
  ]);
  return citesteProgram(await baza());
});

export const salveazaOrele = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .array(
        z.object({
          cheie: z.string().regex(/^(z[0-6]|\d{4}-\d{2}-\d{2})$/),
          blocuri: BLOCURI.nullable(),
        }),
      )
      .min(1)
      .max(120)
      .parse(d),
  )
  .handler(async ({ data }) => {
    await protejat();
    const { salveazaProgram } = await import("./program.server");
    await salveazaProgram(data);
    return { ok: true };
  });

async function protejatPush() {
  const { cereAdmin } = await import("./autentificare.server");
  const sesiune = await cereAdmin();
  return { sesiune, push: await import("./push.server") };
}
const ENDPOINT = z.string().url().max(1000);

export const iaCheiePush = createServerFn({ method: "GET" }).handler(async () => ({
  cheie: await (await protejatPush()).push.cheiePublica(),
}));

export const aboneazaTelefon = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        endpoint: ENDPOINT,
        p256dh: z.string().min(1).max(200),
        auth: z.string().min(1).max(100),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { push, sesiune } = await protejatPush();
    await push.aboneaza(data, sesiune);
    return { ok: true };
  });

export const dezaboneazaTelefon = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ endpoint: ENDPOINT }).parse(d))
  .handler(async ({ data }) => {
    await (await protejatPush()).push.dezaboneaza(data.endpoint);
    return { ok: true };
  });

export const trimiteProba = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ endpoint: ENDPOINT }).parse(d))
  .handler(async ({ data }) => {
    const { push } = await protejatPush();
    return push.notifica(
      { titlu: "Merge! 💅", text: "Aici vei vedea programările noi." },
      { doarEndpoint: data.endpoint },
    );
  });

// Trece prin aceeași coadă ca mementourile adevărate, deci dovedește tot drumul
export const testeazaMementoul = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ endpoint: ENDPOINT }).parse(d))
  .handler(async ({ data }) => {
    await protejatPush();
    const { planificaProba } = await import("./mementouri.server");
    await planificaProba(data.endpoint);
    return { ok: true };
  });
