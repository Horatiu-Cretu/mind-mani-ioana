import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { baza } from "./db.server";
import { trimiteEmail } from "./email.server";

// Intrarea Ioanei în aplicație: cod de 6 cifre pe email, apoi o sesiune lungă pe telefonul ei.
// În baza de date stau doar amprente (hash), nu codul sau sesiunea în clar.

const COOKIE = "mm_admin";
const ZILE_SESIUNE = 60;
const MINUTE_COD = 10;
const MAX_INCERCARI = 5;
const MAX_CODURI = 5; // într-un sfert de oră

const amprenta = (s: string) => createHash("sha256").update(s).digest("hex");

export function adreseAdmin() {
  const adrese = (process.env["ADMIN_EMAIL"] ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (adrese.length) return adrese;
  if (import.meta.env.DEV) return ["test@localhost"];
  throw new Error("ADMIN_EMAIL lipsește din environment.");
}

export async function trimiteCod(emailScris: string) {
  const email = emailScris.trim().toLowerCase();
  // Răspunsul e mereu același, ca pagina să nu dezvăluie cine are acces
  if (!adreseAdmin().includes(email)) return;

  const cod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const trimis = await (
    await baza()
  ).tranzactie(async (tx) => {
    await tx.query("select pg_advisory_xact_lock(720003)");
    await tx.query("delete from coduri_login where creat_la < now() - interval '1 day'");
    await tx.query("delete from sesiuni where expira_la < now()");
    const { rows } = await tx.query<{ n: number }>(
      `select count(*)::int as n from coduri_login
       where email = $1 and creat_la > now() - interval '15 minutes'`,
      [email],
    );
    if ((rows[0]?.n ?? 0) >= MAX_CODURI) return false;
    await tx.query(
      `insert into coduri_login (email, cod_hash, expira_la)
       values ($1, $2, now() + make_interval(mins => $3::int))`,
      [email, amprenta(`${email}:${cod}`), MINUTE_COD],
    );
    return true;
  });
  if (!trimis) return;

  await trimiteEmail({
    to: email,
    subject: `Codul tău de intrare: ${cod}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111"><p>Codul tău pentru aplicația Mind &amp; Mani:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:12px 0">${cod}</p><p style="color:#555;font-size:13px">E valabil ${MINUTE_COD} minute. Dacă nu l-ai cerut tu, ignoră emailul și nu-l da nimănui.</p></div>`,
    text: `Codul tău pentru aplicația Mind & Mani: ${cod}\n\nE valabil ${MINUTE_COD} minute. Dacă nu l-ai cerut tu, ignoră emailul și nu-l da nimănui.`,
  });
}

export async function verificaCod(emailScris: string, cod: string) {
  const email = emailScris.trim().toLowerCase();
  if (!adreseAdmin().includes(email)) return false;
  const token = randomBytes(32).toString("base64url");

  const corect = await (
    await baza()
  ).tranzactie(async (tx) => {
    // Lacătul face ca încercările trimise simultan să fie numărate toate
    await tx.query("select pg_advisory_xact_lock(720003)");
    const { rows } = await tx.query<{ id: string; cod_hash: string }>(
      `select id, cod_hash from coduri_login
       where email = $1 and not folosit and expira_la > now() and incercari < $2
       order by creat_la desc limit 1`,
      [email, MAX_INCERCARI],
    );
    const rand = rows[0];
    if (!rand) return false;
    const ok = timingSafeEqual(
      Buffer.from(rand.cod_hash),
      Buffer.from(amprenta(`${email}:${cod}`)),
    );
    if (!ok) {
      await tx.query("update coduri_login set incercari = incercari + 1 where id = $1", [rand.id]);
      return false;
    }
    await tx.query("update coduri_login set folosit = true where email = $1", [email]);
    await tx.query(
      `insert into sesiuni (token_hash, email, expira_la)
       values ($1, $2, now() + make_interval(days => $3::int))`,
      [amprenta(token), email, ZILE_SESIUNE],
    );
    return true;
  });
  if (!corect) return false;

  setCookie(COOKIE, token, {
    httpOnly: true,
    // Pe localhost nu e https
    secure: !import.meta.env.DEV,
    sameSite: "lax",
    path: "/",
    maxAge: ZILE_SESIUNE * 24 * 60 * 60,
  });
  return true;
}

export async function esteAdmin() {
  const token = getCookie(COOKIE);
  if (!token) return false;
  const { rows } = await (
    await baza()
  ).query<{ email: string }>(
    "select email from sesiuni where token_hash = $1 and expira_la > now()",
    [amprenta(token)],
  );
  // Dacă adresa a fost scoasă din ADMIN_EMAIL, sesiunile ei vechi nu mai deschid nimic
  return rows[0] !== undefined && adreseAdmin().includes(rows[0].email);
}

export async function cereAdmin() {
  if (!(await esteAdmin())) throw new Error("NEAUTENTIFICAT");
}

export async function iesi() {
  const token = getCookie(COOKIE);
  if (token) {
    await (await baza()).query("delete from sesiuni where token_hash = $1", [amprenta(token)]);
  }
  deleteCookie(COOKIE, { path: "/" });
}
