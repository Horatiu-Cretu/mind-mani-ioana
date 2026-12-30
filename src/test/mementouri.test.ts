// @vitest-environment node
import { createECDH, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { agenda, salveaza, schimbaStatus } from "@/lib/admin.server";
import { baza } from "@/lib/db.server";
import {
  planifica,
  planificaProba,
  primeste,
  rulareZilnica,
  type Mesaj,
} from "@/lib/mementouri.server";
import { aboneaza } from "@/lib/push.server";
import { adaugaZile, dataLocala, momentLocal, oraLocala } from "@/lib/sloturi";

const push = vi.hoisted(() => vi.fn<typeof import("web-push").sendNotification>());
vi.mock("web-push", async (original) => ({
  ...(await original<typeof import("web-push")>()),
  sendNotification: push,
}));
const send = vi.hoisted(() => vi.fn());
vi.mock("@vercel/queue", () => ({ send }));

const ORA = 60 * 60_000;
const azi = dataLocala(new Date());
const maine = adaugaZile(azi, 1);
const la = (ms: number) => new Date(Math.ceil((Date.now() + ms) / 60_000) * 60_000);
async function pune(inceput: Date, nume = "Ana", status = "confirmata", durata = 30) {
  const { rows } = await (
    await baza()
  ).query<{ id: string }>(
    `insert into programari (inceput, sfarsit, status, sursa, nume, serviciu, expira_la)
     values ($1::timestamptz, $1::timestamptz + make_interval(mins => $4::int), $2, 'manual', $3, 'N1, scurt',
             now() + interval '1 hour') returning id`,
    [inceput.toISOString(), status, nume, durata],
  );
  return rows[0]!.id;
}
const mesaje = () => send.mock.calls.map((c) => c[1] as Extract<Mesaj, { tip: "memento" }>);
const primite = () =>
  push.mock.calls.map(
    (c) => JSON.parse(String(c[1])) as { titlu: string; text: string; data: string },
  );
const marcat = async (id: string) =>
  (
    await (
      await baza()
    ).query<{ m: Date | null }>("select memento_la as m from programari where id=$1", [id])
  ).rows[0]!.m !== null;

beforeEach(async () => {
  vi.stubEnv("BAZA_LOCALA", "memory://");
  vi.stubEnv("DATABASE_URL", process.env["TEST_DATABASE_URL"] ?? "");
  vi.stubEnv("VERCEL", "1");
  send.mockReset().mockResolvedValue({ messageId: "m" });
  push.mockReset().mockResolvedValue({ statusCode: 201, body: "", headers: {} });
  const b = await baza();
  for (const t of ["programari", "blocari", "sesiuni", "rezumate"])
    await b.query(`delete from ${t}`);
  await b.query(
    "insert into sesiuni (token_hash, expira_la) values ('s', now() + interval '1 day')",
  );
  const e = createECDH("prime256v1");
  e.generateKeys();
  await aboneaza(
    {
      endpoint: "https://web.push.apple.com/a",
      p256dh: e.getPublicKey("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
    "s",
  );
});

describe("mementoul de dinainte de programare", () => {
  it("intră în coadă o singură dată, cu 30 de minute înainte, doar pentru următoarele 48h", async () => {
    const inceput = la(5 * ORA);
    await pune(inceput);
    await pune(la(72 * ORA), "Departe");
    await pune(la(20 * 60_000), "Prea aproape");
    await pune(la(8 * ORA), "Neconfirmata", "in_asteptare");
    await planifica();
    await agenda(azi, azi);
    await agenda(azi, azi);
    expect(send).toHaveBeenCalledTimes(1);
    const [coada, mesaj, optiuni] = send.mock.calls[0]!;
    expect(coada).toBe("mementouri");
    expect(mesaj).toMatchObject({ tip: "memento", inceput: inceput.toISOString() });
    const asteptat = (inceput.getTime() - Date.now()) / 1000 - 30 * 60;
    expect(Math.abs(optiuni.delaySeconds - asteptat)).toBeLessThan(5);
    expect(optiuni.retentionSeconds).toBeGreaterThan(optiuni.delaySeconds);
  });

  it("notifică o singură dată, chiar dacă mesajul ajunge de două ori simultan", async () => {
    const inceput = la(30 * 60_000);
    const id = await pune(inceput, "Maria Pop");
    const m = { tip: "memento", id, inceput: inceput.toISOString() } as const;
    await Promise.all([primeste(m), primeste(m)]);
    await primeste(m);
    expect(primite()).toHaveLength(1);
    expect(primite()[0]).toMatchObject({ titlu: `La ${oraLocala(inceput)}: Maria Pop` });
    expect(primite()[0]!.text).toMatch(/^Peste (29|30|31) (de )?minute\nN1, scurt$/);
    // Nu apare pe ecran ore mai târziu, dacă telefonul era închis
    expect(push.mock.calls[0]![2]!.TTL).toBeLessThanOrEqual(31 * 60);
  });

  it("tace pentru o programare anulată, ștearsă sau deja începută", async () => {
    const viitor = la(30 * 60_000);
    const anulata = await pune(viitor);
    await schimbaStatus(anulata, "anulata");
    const trecuta = await pune(la(-10 * 60_000));
    const m = (id: string, d: Date) => primeste({ tip: "memento", id, inceput: d.toISOString() });
    await m(anulata, viitor);
    await m(trecuta, la(-10 * 60_000));
    await m("00000000-0000-4000-8000-000000000000", viitor);
    expect(push).not.toHaveBeenCalled();
  });

  it("urmează programarea mutată: mesajul vechi tace, cel nou sună", async () => {
    const vechi = la(6 * ORA);
    const id = await pune(vechi);
    await planifica();
    const nou = la(9 * ORA);
    const r = await salveaza({
      id,
      data: dataLocala(nou),
      ora: oraLocala(nou),
      durata: 60,
      nume: "Ana",
    });
    expect(r).toEqual({ ok: true });
    expect(mesaje().map((m) => m.inceput)).toEqual([vechi.toISOString(), nou.toISOString()]);
    await primeste(mesaje()[0]!);
    expect(push).not.toHaveBeenCalled();
    await primeste(mesaje()[1]!);
    expect(primite()).toHaveLength(1);
    // O corectură fără schimbarea orei nu trimite încă o dată
    await salveaza({ id, data: dataLocala(nou), ora: oraLocala(nou), durata: 60, nume: "Ana M." });
    await primeste(mesaje()[1]!);
    expect(primite()).toHaveLength(1);
  });

  it("cere reîncercare dacă telefonul nu a putut fi anunțat", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const inceput = la(30 * 60_000);
    const id = await pune(inceput);
    const m = { tip: "memento", id, inceput: inceput.toISOString() } as const;
    push.mockRejectedValueOnce({ statusCode: 503 });
    await expect(primeste(m)).rejects.toThrow();
    expect(await marcat(id)).toBe(false);
    await primeste(m);
    expect(await marcat(id)).toBe(true);
  });

  it("o coadă picată nu strică salvarea, iar mementoul se pune data viitoare", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockRejectedValueOnce(new Error("coada"));
    const d = la(10 * ORA);
    const date = { data: dataLocala(d), ora: oraLocala(d), durata: 60, nume: "Ana" };
    expect(await salveaza(date)).toEqual({ ok: true });
    await agenda(azi, azi);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("testul din aplicație vine prin coadă, după un minut", async () => {
    await planificaProba("https://web.push.apple.com/a");
    expect(send.mock.calls[0]![2].delaySeconds).toBe(60);
    await primeste(send.mock.calls[0]![1] as Mesaj);
    expect(primite()[0]!.titlu).toContain("Mementourile merg");
  });
});

describe("rezumatul de seară", () => {
  it("spune ce e mâine, o singură dată, și ignoră celelalte zile", async () => {
    await pune(momentLocal(maine, "14:00"), "Bea");
    await pune(momentLocal(maine, "09:00"), "Ana");
    await pune(momentLocal(maine, "17:00"), "Carla", "in_asteptare");
    await pune(momentLocal(maine, "19:00"), "Dana", "anulata");
    await pune(momentLocal(adaugaZile(maine, 1), "00:00"), "Poimaine");
    await rulareZilnica(new Date());
    await rulareZilnica(new Date());
    expect(primite()).toHaveLength(1);
    const r = primite()[0]!;
    expect(r).toMatchObject({ titlu: "Mâine ai 2 programări", data: maine });
    expect(r.text.split("\n").slice(1)).toEqual([
      "09:00 Ana, N1, scurt",
      "14:00 Bea, N1, scurt",
      "O cerere te așteaptă să o confirmi",
    ]);
  });

  it("nu trimite nimic într-o zi liberă sau dacă a întârziat până a doua zi", async () => {
    await rulareZilnica(new Date());
    await pune(momentLocal(maine, "09:00"));
    await rulareZilnica(new Date(Date.now() - 24 * ORA));
    expect(push).not.toHaveBeenCalled();
    await rulareZilnica(new Date());
    expect(primite()[0]!.titlu).toBe("Mâine ai o programare");
  });

  it("se reîncearcă dacă nu a ajuns", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await pune(momentLocal(maine, "09:00"));
    push.mockRejectedValueOnce({ statusCode: 500 });
    await expect(rulareZilnica(new Date())).rejects.toThrow();
    await rulareZilnica(new Date());
    expect(primite()).toHaveLength(2);
  });
});
