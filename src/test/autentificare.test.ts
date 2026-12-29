// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { baza } from "@/lib/db.server";

const cookies = new Map<string, string>();
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: (n: string) => cookies.get(n),
  setCookie: (n: string, v: string) => void cookies.set(n, v),
  deleteCookie: (n: string) => void cookies.delete(n),
}));
const { cereAdmin, esteAdmin, iesi, trimiteCod, verificaCod } = await import(
  "@/lib/autentificare.server"
);

let coduri: string[] = [];
const EMAIL = "ioana@example.com";
beforeEach(async () => {
  cookies.clear();
  coduri = [];
  vi.stubEnv("ADMIN_EMAIL", EMAIL);
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("BAZA_LOCALA", "memory://");
  vi.stubEnv("DATABASE_URL", process.env["TEST_DATABASE_URL"] ?? "");
  vi.stubGlobal("fetch", async (_u: string, init: RequestInit) => {
    coduri.push(/(\d{6})/.exec(JSON.parse(String(init.body)).subject)![1]!);
    return new Response('{"id":"1"}');
  });
  const b = await baza();
  await b.query("delete from coduri_login");
  await b.query("delete from sesiuni");
});
const gresit = (c: string) => (c === "000000" ? "000001" : "000000");

describe("intrarea în aplicație", () => {
  it("merge cu codul corect, o singură dată, și se închide la ieșire", async () => {
    await expect(cereAdmin()).rejects.toThrow("NEAUTENTIFICAT");
    await trimiteCod(" Ioana@Example.com ");
    expect(await verificaCod(EMAIL, coduri[0]!)).toBe(true);
    expect(await esteAdmin()).toBe(true);
    expect(await verificaCod(EMAIL, coduri[0]!)).toBe(false);
    const token = cookies.get("mm_admin")!;
    await iesi();
    cookies.set("mm_admin", token);
    expect(await esteAdmin()).toBe(false);
  });

  it("nu trimite cod altor adrese", async () => {
    await trimiteCod("alta@example.com");
    expect(coduri).toHaveLength(0);
    expect(await verificaCod("alta@example.com", "123456")).toBe(false);
  });

  it("se blochează după 5 încercări greșite, chiar și simultane", async () => {
    await trimiteCod(EMAIL);
    await Promise.all(Array.from({ length: 8 }, () => verificaCod(EMAIL, gresit(coduri[0]!))));
    expect(await verificaCod(EMAIL, coduri[0]!)).toBe(false);
  });

  it("limitează codurile trimise și respectă scoaterea din ADMIN_EMAIL", async () => {
    for (let i = 0; i < 8; i++) await trimiteCod(EMAIL);
    expect(coduri).toHaveLength(5);
    expect(await verificaCod(EMAIL, coduri[4]!)).toBe(true);
    vi.stubEnv("ADMIN_EMAIL", "alta@example.com");
    expect(await esteAdmin()).toBe(false);
  });

  it("respinge un cookie inventat și o sesiune expirată", async () => {
    cookies.set("mm_admin", "inventat");
    expect(await esteAdmin()).toBe(false);
    await trimiteCod(EMAIL);
    await verificaCod(EMAIL, coduri[0]!);
    await (await baza()).query("update sesiuni set expira_la = now() - interval '1 second'");
    expect(await esteAdmin()).toBe(false);
  });
});
