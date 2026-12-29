// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROGRAMARI } from "@/config/programari";
import { agenda, blocheaza, salveaza, schimbaStatus } from "@/lib/admin.server";
import { baza } from "@/lib/db.server";
import { cereCuPoze, disponibilitate, rezervaRapid } from "@/lib/programare.server";
import { salveazaProgram } from "@/lib/program.server";
import { PROGRAM } from "./program-de-test";
import { expirareCerere, momentLocal, sloturiDisponibile } from "@/lib/sloturi";

const intervaleOcupate = async () => (await disponibilitate()).ocupate;

// Implicit rulează pe baza locală (în memorie). Pentru un Postgres adevărat:
// TEST_DATABASE_URL=postgres://... npm test — golește tabelele din baza respectivă!
const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"id":"e1"}'));
const slotLiber = (i = 0, durata = 180) => {
  const s = sloturiDisponibile(PROGRAM, new Date(), durata)[i];
  if (!s) throw new Error("fără sloturi");
  return s;
};
const rapid = (slot: string, telefon = "0700000001", lungime = "Scurt") =>
  rezervaRapid({ nume: "Ana Test", telefon, nivel: "N0", lungime, slot }, undefined);
const poze = (slot: string, phone = "0700000002") =>
  cereCuPoze({ name: "Bea Test", phone, notes: "roz", photos: ["QUJD"], slot });

beforeEach(async () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("BOOKING_EMAIL_TO", "ioana@example.com");
  vi.stubEnv("BAZA_LOCALA", "memory://");
  vi.stubEnv("DATABASE_URL", process.env["TEST_DATABASE_URL"] ?? "");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  fetchMock.mockImplementation(async () => new Response('{"id":"e1"}'));
  const b = await baza();
  await b.query("delete from programari");
  await b.query("delete from blocari");
});
afterEach(() => vi.unstubAllGlobals());

describe("rezervarea rapidă", () => {
  it("e confirmată pe loc și ocupă ora pentru toată lumea", async () => {
    const s = slotLiber();
    expect(await rapid(s.id)).toEqual({ ok: true });
    const { programari } = await agenda(s.data, s.data);
    expect(programari[0]).toMatchObject({ status: "confirmata", sursa: "rapid", pret: 150 });
    const ocupate = await intervaleOcupate();
    expect(sloturiDisponibile(PROGRAM, new Date(), 180, ocupate).some((x) => x.id === s.id)).toBe(
      false,
    );
    expect(await rapid(s.id, "0700000009")).toEqual({ ok: false, motiv: "slot" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("o singură clientă câștigă când zece cer simultan aceeași oră", async () => {
    const s = slotLiber();
    const r = await Promise.all(Array.from({ length: 10 }, (_, i) => rapid(s.id, `070000010${i}`)));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
  });

  it("un semipermanent lasă liberă cealaltă jumătate a blocului", async () => {
    const [a, b] = [slotLiber(0, 90), slotLiber(1, 90)];
    expect(a.data).toBe(b.data);
    expect((await rapid(a.id, "0700000001", "Semipermanent")).ok).toBe(true);
    expect((await rapid(a.id, "0700000003", "Scurt")).ok).toBe(false);
    expect((await rapid(b.id, "0700000003", "Semipermanent")).ok).toBe(true);
  });

  it("rămâne salvată chiar dacă emailul cade", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async () => new Response("x", { status: 500 }));
    const s = slotLiber();
    expect(await rapid(s.id)).toEqual({ ok: true });
    expect((await agenda(s.data, s.data)).programari).toHaveLength(1);
  });

  it("oprește a treia programare pe același telefon și valul de rezervări false", async () => {
    expect((await rapid(slotLiber(0).id)).ok).toBe(true);
    expect((await rapid(slotLiber(1).id)).ok).toBe(true);
    expect(await rapid(slotLiber(2).id)).toEqual({ ok: false, motiv: "limita" });
    for (let i = 2; i < PROGRAMARI.maxCereriPeOra; i++)
      expect((await rapid(slotLiber(i).id, `07111111${10 + i}`)).ok).toBe(true);
    expect(await rapid(slotLiber(20).id, "0722222222")).toEqual({ ok: false, motiv: "aglomerat" });
  });
});

describe("cererea cu poze", () => {
  it("ține ora, apoi o eliberează când expiră", async () => {
    const s = slotLiber();
    expect(await poze(s.id)).toEqual({ ok: true });
    expect((await rapid(s.id)).ok).toBe(false);
    await (await baza()).query("update programari set expira_la = now() - interval '1 minute'");
    expect(await intervaleOcupate()).toHaveLength(0);
    expect((await rapid(s.id)).ok).toBe(true);
    // Ioana o vede în continuare, dar nu o mai poate confirma peste cealaltă
    const { cereri } = await agenda(s.data, s.data);
    expect(cereri[0]).toMatchObject({ status: "expirata", nume: "Bea Test" });
    expect(await schimbaStatus(cereri[0]!.id, "confirmata")).toEqual({
      ok: false,
      motiv: "ocupat",
    });
  });

  it("expiră la 24h sau cu 3h înainte de programare, ce vine primul", () => {
    const acum = momentLocal("2027-01-04", "20:00");
    expect(expirareCerere(momentLocal("2027-01-20", "15:00"), acum)).toEqual(
      momentLocal("2027-01-05", "20:00"),
    );
    expect(expirareCerere(momentLocal("2027-01-05", "09:00"), acum)).toEqual(
      momentLocal("2027-01-05", "06:00"),
    );
  });

  it("eliberează ora dacă emailul cu poze nu pleacă", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockImplementation(async () => new Response("x", { status: 500 }));
    await expect(poze(slotLiber().id)).rejects.toThrow("Nu am putut trimite cererea");
    expect(await intervaleOcupate()).toHaveLength(0);
  });
});

describe("Orele mele", () => {
  afterEach(async () => {
    await (await baza()).query("delete from program where cheie not like 'z%'");
    await salveazaProgram(PROGRAM.saptamanal.map((blocuri, i) => ({ cheie: `z${i}`, blocuri })));
  });

  it("baza pornește cu exact programul care era în cod", async () => {
    expect((await disponibilitate()).program).toEqual(PROGRAM);
  });

  it("un slot șters nu mai poate fi rezervat, iar unul adăugat da", async () => {
    // Nu primul slot: la 08:00 în ziua lui s-ar putea să fi trecut deja preavizul
    const s = slotLiber(6);
    await salveazaProgram([{ cheie: s.data, blocuri: [{ de: 480, pana: 570 }] }]);
    expect(await rapid(s.id)).toEqual({ ok: false, motiv: "slot" });
    expect((await rapid(`${s.data}T08:00`, "0700000001", "Semipermanent")).ok).toBe(true);
    // Revenirea la programul obișnuit aduce slotul înapoi
    await salveazaProgram([{ cheie: s.data, blocuri: null }]);
    expect((await rapid(s.id, "0700000009")).ok).toBe(true);
  });

  it("refuză pe server ore suprapuse sau prea scurte și nu salvează nimic pe jumătate", async () => {
    const bune = { cheie: "z5", blocuri: [{ de: 540, pana: 720 }] };
    for (const blocuri of [
      [
        { de: 540, pana: 720 },
        { de: 700, pana: 900 },
      ],
      [{ de: 540, pana: 600 }],
      [{ de: 1380, pana: 1500 }],
    ])
      await expect(salveazaProgram([bune, { cheie: "z6", blocuri }])).rejects.toThrow();
    await expect(salveazaProgram([{ cheie: "z1", blocuri: null }])).rejects.toThrow();
    expect((await disponibilitate()).program).toEqual(PROGRAM);
  });
});

describe("aplicația Ioanei", () => {
  it("confirmă, anulează și eliberează ora", async () => {
    const s = slotLiber();
    await poze(s.id);
    const id = (await agenda(s.data, s.data)).cereri[0]!.id;
    expect(await schimbaStatus(id, "confirmata")).toEqual({ ok: true });
    expect(await schimbaStatus(id, "refuzata")).toEqual({ ok: false, motiv: "schimbata" });
    expect(await schimbaStatus(id, "anulata")).toEqual({ ok: true });
    expect(await intervaleOcupate()).toHaveLength(0);
  });

  it("adaugă manual în afara programului, dar nu peste altă programare", async () => {
    const d = { data: "2027-06-18", durata: 60, nume: "Carla" }; // vineri, zi liberă pe site
    expect(await salveaza({ ...d, ora: "10:00" })).toEqual({ ok: true });
    expect(await salveaza({ ...d, ora: "10:30" })).toEqual({ ok: false, motiv: "ocupat" });
    expect(await salveaza({ ...d, ora: "11:00" })).toEqual({ ok: true });
    const { programari } = await agenda(d.data, d.data);
    const mutata = { ...d, id: programari[1]!.id, ora: "10:15" };
    expect(await salveaza(mutata)).toEqual({ ok: false, motiv: "ocupat" });
    expect(await salveaza({ ...mutata, ora: "12:00" })).toEqual({ ok: true });
  });

  it("o zi blocată dispare de pe site, iar programările existente rămân", async () => {
    const s = slotLiber();
    await rapid(s.id);
    expect(await blocheaza({ de: s.data, pana: s.data })).toEqual({ ramase: 1 });
    const libere = sloturiDisponibile(PROGRAM, new Date(), 90, await intervaleOcupate());
    expect(libere.some((x) => x.data === s.data)).toBe(false);
    expect((await agenda(s.data, s.data)).programari).toHaveLength(1);
  });

  it("șterge singură datele mai vechi decât perioada promisă", async () => {
    await (
      await baza()
    ).query(
      `insert into programari (inceput, sfarsit, status, sursa, nume) values
       (now() - interval '13 months', now() - interval '13 months' + interval '1 hour','confirmata','manual','Veche'),
       (now() - interval '11 months', now() - interval '11 months' + interval '1 hour','confirmata','manual','Recenta')`,
    );
    await agenda("2027-01-01", "2027-01-02");
    const { rows } = await (await baza()).query<{ nume: string }>("select nume from programari");
    expect(rows.map((r) => r.nume)).toEqual(["Recenta"]);
  });
});
