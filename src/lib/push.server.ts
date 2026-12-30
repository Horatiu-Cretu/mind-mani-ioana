import * as webpush from "web-push";
import { baza } from "./db.server";
import { EMAIL_CONTACT } from "./contact";

// Notificările de pe telefonul Ioanei. Fiecare telefon abonat e legat de sesiunea lui:
// când iese din aplicație sau se schimbă parola, notificările se opresc și ele.

export type Abonament = { endpoint: string; p256dh: string; auth: string };
export type Notificare = { titlu: string; text: string; data?: string };

// Doar serviciile de push ale browserelor: serverul nu trimite cereri la orice adresă primită
const SERVICII = [
  /^web\.push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /\.push\.services\.mozilla\.com$/,
  /\.notify\.windows\.com$/,
];

export function esteServiciuPush(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && SERVICII.some((s) => s.test(u.hostname));
  } catch {
    return false;
  }
}

// Perechea de chei se face singură la prima folosire și rămâne în baza de date
async function chei() {
  const b = await baza();
  const citeste = async () =>
    (await b.query<{ publica: string; privata: string }>("select publica, privata from chei_push"))
      .rows[0];
  const existente = await citeste();
  if (existente) return existente;
  const noi = webpush.generateVAPIDKeys();
  await b.query(
    "insert into chei_push (publica, privata) values ($1, $2) on conflict (id) do nothing",
    [noi.publicKey, noi.privateKey],
  );
  // Recitim: dacă două cereri au pornit simultan, câștigă o singură pereche
  const salvate = await citeste();
  if (!salvate) throw new Error("Nu am putut crea cheile pentru notificări.");
  return salvate;
}

export async function cheiePublica() {
  return (await chei()).publica;
}

export async function aboneaza(a: Abonament, sesiune: string) {
  if (!esteServiciuPush(a.endpoint)) throw new Error("Serviciu de notificări necunoscut.");
  await (
    await baza()
  ).query(
    `insert into abonamente_push (endpoint, p256dh, auth, sesiune) values ($1,$2,$3,$4)
     on conflict (endpoint) do update set p256dh = $2, auth = $3, sesiune = $4`,
    [a.endpoint, a.p256dh, a.auth, sesiune],
  );
}

export async function dezaboneaza(endpoint: string) {
  await (await baza()).query("delete from abonamente_push where endpoint = $1", [endpoint]);
}

// Trimite pe toate telefoanele abonate. Nu aruncă niciodată: o notificare căzută nu are voie
// să strice programarea unei cliente.
export async function notifica(
  n: Notificare,
  optiuni: { doarEndpoint?: string; secundeValabil?: number } = {},
): Promise<{ abonati: number; trimise: number }> {
  try {
    const b = await baza();
    const { rows } = await b.query<Abonament>(
      `select a.endpoint, a.p256dh, a.auth from abonamente_push a
       join sesiuni s on s.token_hash = a.sesiune and s.expira_la > now()
       where $1::text is null or a.endpoint = $1`,
      [optiuni.doarEndpoint ?? null],
    );
    if (!rows.length) return { abonati: 0, trimise: 0 };
    const k = await chei();
    const trimise = await Promise.all(
      rows.map(async (a) => {
        try {
          await webpush.sendNotification(
            { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
            JSON.stringify(n),
            {
              vapidDetails: {
                subject: `mailto:${EMAIL_CONTACT}`,
                publicKey: k.publica,
                privateKey: k.privata,
              },
              TTL: optiuni.secundeValabil ?? 24 * 60 * 60,
              urgency: "high",
              timeout: 5000,
            },
          );
          return 1;
        } catch (e) {
          const cod = (e as { statusCode?: number }).statusCode;
          // Telefonul a dezinstalat aplicația sau a oprit notificările
          if (cod === 404 || cod === 410) await dezaboneaza(a.endpoint);
          else console.error("Notificare netrimisă:", cod ?? e);
          return 0;
        }
      }),
    );
    return { abonati: rows.length, trimise: trimise.reduce<number>((s, x) => s + x, 0) };
  } catch (e) {
    console.error("Notificările nu au mers:", e);
    return { abonati: 0, trimise: 0 };
  }
}
