// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { baza } from "@/lib/db.server";

const cookies = new Map<string, string>();
let ip = "1.1.1.1";
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: (n: string) => cookies.get(n),
  setCookie: (n: string, v: string) => void cookies.set(n, v),
  deleteCookie: (n: string) => void cookies.delete(n),
  getRequestIP: () => ip,
}));
const { cereAdmin, esteAdmin, iesi, verificaParola } = await import("@/lib/autentificare.server");

const PAROLA = "parola de test";
beforeEach(async () => {
  cookies.clear();
  ip = "1.1.1.1";
  vi.stubEnv("ADMIN_PASSWORD", PAROLA);
  vi.stubEnv("BAZA_LOCALA", "memory://");
  vi.stubEnv("DATABASE_URL", process.env["TEST_DATABASE_URL"] ?? "");
  const b = await baza();
  await b.query("delete from incercari_login");
  await b.query("delete from sesiuni");
});

describe("intrarea în aplicație", () => {
  it("merge cu parola corectă și se închide la ieșire", async () => {
    await expect(cereAdmin()).rejects.toThrow("NEAUTENTIFICAT");
    expect(await verificaParola("altceva")).toEqual({ ok: false, motiv: "gresita" });
    expect(await esteAdmin()).toBe(false);
    expect(await verificaParola(PAROLA)).toEqual({ ok: true });
    expect(await esteAdmin()).toBe(true);
    const token = cookies.get("mm_admin")!;
    await iesi();
    cookies.set("mm_admin", token);
    expect(await esteAdmin()).toBe(false);
  });

  it("oprește ghicitul după 5 greșeli, chiar simultane, fără să blocheze alt telefon", async () => {
    const r = await Promise.all(Array.from({ length: 9 }, (_, i) => verificaParola(`x${i}`)));
    expect(r.filter((x) => !x.ok && x.motiv === "gresita")).toHaveLength(5);
    expect(await verificaParola(PAROLA)).toEqual({ ok: false, motiv: "prea_multe" });
    ip = "2.2.2.2";
    expect(await verificaParola(PAROLA)).toEqual({ ok: true });
  });

  it("schimbarea parolei închide sesiunile vechi", async () => {
    await verificaParola(PAROLA);
    vi.stubEnv("ADMIN_PASSWORD", "alta parola");
    expect(await esteAdmin()).toBe(false);
    // Prima intrare cu parola nouă șterge sesiunile vechi, cu tot cu notificările lor
    await verificaParola("alta parola");
    expect((await (await baza()).query("select 1 from sesiuni")).rows).toHaveLength(1);
  });

  it("respinge un cookie inventat și o sesiune expirată", async () => {
    cookies.set("mm_admin", "inventat");
    expect(await esteAdmin()).toBe(false);
    await verificaParola(PAROLA);
    await (await baza()).query("update sesiuni set expira_la = now() - interval '1 second'");
    expect(await esteAdmin()).toBe(false);
  });
});
