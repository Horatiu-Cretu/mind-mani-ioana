import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, getRequestIP, setCookie } from "@tanstack/react-start/server";
import { baza } from "./db.server";

// Intrarea Ioanei în aplicație: o parolă, apoi o sesiune lungă pe telefonul ei.
// Parola stă doar în ADMIN_PASSWORD (Vercel), niciodată în cod: repo-ul poate fi public.

const COOKIE = "mm_admin";
const ZILE_SESIUNE = 60;
// Încercări greșite într-un sfert de oră: de la același vizitator, respectiv de la toți la un loc
const MAX_PE_IP = 5;
const MAX_TOTAL = 40;

const amprenta = (s: string) => createHash("sha256").update(s).digest("hex");

function parola() {
  const p = process.env["ADMIN_PASSWORD"];
  if (p) return p;
  if (import.meta.env.DEV) return "test";
  return null;
}

// Parola intră în amprentă, deci schimbarea ei închide singură toate sesiunile vechi
const amprentaSesiune = (token: string, p: string) => amprenta(`${token}:${p}`);

// Lentă intenționat (scrypt): spune doar dacă o sesiune e făcută cu parola de acum, fără ca parola
// să poată fi ghicită repede din baza de date
const amprentaParola = (p: string) => scryptSync(p, "mind-mani-sesiuni", 32).toString("hex");

export type RaspunsIntrare =
  { ok: true } | { ok: false; motiv: "gresita" | "prea_multe" | "nesetata" };

export async function verificaParola(scrisa: string): Promise<RaspunsIntrare> {
  const corecta = parola();
  if (!corecta) {
    console.error("ADMIN_PASSWORD lipsește din environment.");
    return { ok: false, motiv: "nesetata" };
  }
  // Pe Vercel, x-forwarded-for e scris de platformă, nu de vizitator
  const ip = amprenta(getRequestIP({ xForwardedFor: true }) ?? "necunoscut");
  const token = randomBytes(32).toString("base64url");

  const rezultat = await (
    await baza()
  ).tranzactie<RaspunsIntrare>(async (tx) => {
    // Lacătul face ca încercările trimise simultan să fie numărate toate
    await tx.query("select pg_advisory_xact_lock(720003)");
    await tx.query("delete from incercari_login where creat_la < now() - interval '15 minutes'");
    await tx.query("delete from sesiuni where expira_la < now()");
    const { rows } = await tx.query<{ pe_ip: number; total: number }>(
      `select count(*) filter (where ip_hash = $1)::int as pe_ip, count(*)::int as total
       from incercari_login`,
      [ip],
    );
    if ((rows[0]?.pe_ip ?? 0) >= MAX_PE_IP || (rows[0]?.total ?? 0) >= MAX_TOTAL)
      return { ok: false, motiv: "prea_multe" };
    if (!timingSafeEqual(Buffer.from(amprenta(scrisa)), Buffer.from(amprenta(corecta)))) {
      await tx.query("insert into incercari_login (ip_hash) values ($1)", [ip]);
      return { ok: false, motiv: "gresita" };
    }
    await tx.query("delete from incercari_login where ip_hash = $1", [ip]);
    // Sesiunile făcute cu altă parolă nu mai deschid nimic, dar telefoanele lor ar primi în
    // continuare notificări cu numele clientelor, deci le ștergem de tot
    await tx.query("delete from sesiuni where parola is distinct from $1", [
      amprentaParola(corecta),
    ]);
    await tx.query(
      `insert into sesiuni (token_hash, parola, expira_la)
       values ($1, $2, now() + make_interval(days => $3::int))`,
      [amprentaSesiune(token, corecta), amprentaParola(corecta), ZILE_SESIUNE],
    );
    return { ok: true };
  });
  if (!rezultat.ok) return rezultat;

  setCookie(COOKIE, token, {
    httpOnly: true,
    // Pe localhost nu e https
    secure: !import.meta.env.DEV,
    sameSite: "lax",
    path: "/",
    maxAge: ZILE_SESIUNE * 24 * 60 * 60,
  });
  return rezultat;
}

// Amprenta sesiunii deschise acum, sau null. Notificările unui telefon se leagă de ea.
export async function sesiuneCurenta() {
  const token = getCookie(COOKIE);
  const p = parola();
  if (!token || !p) return null;
  const hash = amprentaSesiune(token, p);
  const { rows } = await (
    await baza()
  ).query("select 1 from sesiuni where token_hash = $1 and expira_la > now()", [hash]);
  return rows.length > 0 ? hash : null;
}

export async function esteAdmin() {
  return (await sesiuneCurenta()) !== null;
}

export async function cereAdmin() {
  const hash = await sesiuneCurenta();
  if (!hash) throw new Error("NEAUTENTIFICAT");
  return hash;
}

export async function iesi() {
  const token = getCookie(COOKIE);
  const p = parola();
  if (token && p) {
    await (
      await baza()
    ).query("delete from sesiuni where token_hash = $1", [amprentaSesiune(token, p)]);
  }
  deleteCookie(COOKIE, { path: "/" });
}
