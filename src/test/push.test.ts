// @vitest-environment node
import { createECDH, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error http_ece nu are tipuri; e folosit doar aici, ca „telefon” care decriptează
import ece from "http_ece";
import * as webpush from "web-push";
import { baza } from "@/lib/db.server";
import { aboneaza, cheiePublica, esteServiciuPush, notifica } from "@/lib/push.server";
import { cereCuPoze, rezervaRapid } from "@/lib/programare.server";
import { PROGRAM } from "./program-de-test";
import { sloturiDisponibile } from "@/lib/sloturi";

const E1 = "https://web.push.apple.com/a";
const E2 = "https://fcm.googleapis.com/fcm/send/b";
const chei = () => {
  const e = createECDH("prime256v1");
  e.generateKeys();
  return { p256dh: e.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") };
};
// ESM: exporturile nu se pot spiona direct, deci înlocuim doar trimiterea în rețea
const trimite = vi.hoisted(() => vi.fn<typeof import("web-push").sendNotification>());
vi.mock("web-push", async (original) => ({
  ...(await original<typeof import("web-push")>()),
  sendNotification: trimite,
}));
const abonati = async () =>
  (await (await baza()).query("select endpoint from abonamente_push")).rows.length;

beforeEach(async () => {
  vi.stubEnv("BAZA_LOCALA", "memory://");
  vi.stubEnv("DATABASE_URL", process.env["TEST_DATABASE_URL"] ?? "");
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("BOOKING_EMAIL_TO", "ioana@example.com");
  vi.stubGlobal("fetch", async () => new Response('{"id":"1"}'));
  trimite.mockReset();
  trimite.mockResolvedValue({ statusCode: 201, body: "", headers: {} });
  const b = await baza();
  await b.query("delete from programari");
  await b.query("delete from blocari");
  await b.query("delete from sesiuni");
  await b.query(
    "insert into sesiuni (token_hash, expira_la) values ('s1', now() + interval '1 day'), ('s2', now() + interval '1 day')",
  );
  await aboneaza({ endpoint: E1, ...chei() }, "s1");
  await aboneaza({ endpoint: E2, ...chei() }, "s2");
});

describe("notificări", () => {
  it("pleacă la fiecare programare de pe site, pe toate telefoanele", async () => {
    const [a, b] = sloturiDisponibile(PROGRAM, new Date());
    const date = { nume: "Ana", telefon: "0700000001", nivel: "N0", lungime: "Scurt" };
    await rezervaRapid({ ...date, slot: a!.id }, undefined);
    expect(trimite).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(trimite.mock.calls[0]![1]))).toMatchObject({
      titlu: "Programare nouă: Ana",
      data: a!.data,
    });
    await cereCuPoze({ name: "Bea", phone: "0700000002", photos: ["QUJD"], slot: b!.id });
    expect(JSON.parse(String(trimite.mock.calls[2]![1])).titlu).toBe("De confirmat: Bea");
    // O oră deja luată nu trimite nimic
    await rezervaRapid({ ...date, telefon: "0700000003", slot: a!.id }, undefined);
    expect(trimite).toHaveBeenCalledTimes(4);
  });

  it("uită telefoanele dezabonate, iar o eroare nu strică programarea", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    trimite.mockRejectedValueOnce({ statusCode: 410 }).mockRejectedValueOnce({ statusCode: 500 });
    const slot = sloturiDisponibile(PROGRAM, new Date())[0]!.id;
    const date = { nume: "Ana", telefon: "0700000001", nivel: "N0", lungime: "Scurt", slot };
    expect(await rezervaRapid(date, undefined)).toEqual({ ok: true });
    expect(await abonati()).toBe(1);
  });

  it("se opresc când se închide sesiunea telefonului", async () => {
    await (await baza()).query("delete from sesiuni where token_hash = 's1'");
    expect(await abonati()).toBe(1);
    await (await baza()).query("update sesiuni set expira_la = now() - interval '1 second'");
    expect(await notifica({ titlu: "x", text: "y" })).toEqual({ abonati: 0, trimise: 0 });
    expect(trimite).not.toHaveBeenCalled();
  });

  it("păstrează aceeași cheie, iar telefonul poate decripta mesajul", async () => {
    const k = await Promise.all([cheiePublica(), cheiePublica(), cheiePublica()]);
    expect(new Set(k).size).toBe(1);
    const telefon = createECDH("prime256v1");
    telefon.generateKeys();
    const auth = randomBytes(16).toString("base64url");
    await aboneaza({ endpoint: E1, p256dh: telefon.getPublicKey("base64url"), auth }, "s1");
    await notifica({ titlu: "Secret ăîșț", text: "y" }, { doarEndpoint: E1 });
    const [abonament, continut, optiuni] = trimite.mock.calls[0]!;
    const cerere = webpush.generateRequestDetails(abonament, String(continut), optiuni);
    expect(cerere.body.toString()).not.toContain("Secret");
    const clar = ece.decrypt(cerere.body, {
      version: "aes128gcm",
      privateKey: telefon,
      authSecret: auth,
    });
    expect(JSON.parse(clar.toString())).toEqual({ titlu: "Secret ăîșț", text: "y" });
    const jwt = /t=([^,]+)/.exec(String(cerere.headers["Authorization"]))![1]!;
    expect(JSON.parse(Buffer.from(jwt.split(".")[1]!, "base64url").toString())).toMatchObject({
      aud: "https://web.push.apple.com",
      sub: "mailto:contact.mindandmani@gmail.com",
    });
  });

  it("nu trimite decât la serviciile browserelor", async () => {
    for (const rau of [
      "http://web.push.apple.com/a",
      "https://web.push.apple.com.rau.ro/a",
      "https://localhost/a",
      "https://fcm.googleapis.com:8443/a",
    ])
      expect(esteServiciuPush(rau)).toBe(false);
    expect(esteServiciuPush("https://updates.push.services.mozilla.com/x")).toBe(true);
    await expect(aboneaza({ endpoint: "https://10.0.0.1/", ...chei() }, "s1")).rejects.toThrow();
  });
});
