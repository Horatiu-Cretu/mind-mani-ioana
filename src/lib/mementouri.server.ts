import { PROGRAMARI } from "@/config/programari";
import { baza } from "./db.server";
import { notifica } from "./push.server";
import { adaugaZile, dataLocala, formateazaZi, momentLocal, oraLocala } from "./sloturi";

// Notificările care pleacă singure: rezumatul zilei de mâine, seara, și mementoul dinaintea fiecărei
// programări. Vercel Queues ține mesajul până la ora lui, iar Vercel Schedules pornește seara
// `rulareZilnica` (vezi vite.config.ts și src/nitro/cozi.ts).
//
// Mesajul din coadă e doar un ceas: la sosire recitim programarea, deci una anulată sau mutată între
// timp nu mai notifică. Fiecare mesaj poate ajunge de două ori, așa că totul se marchează în bază.

export type Mesaj =
  { tip: "memento"; id: string; inceput: string } | { tip: "proba"; endpoint: string };

// Peste cele 24h dintre două rulări, ca una ratată să nu lase programări fără memento
const ORIZONT_ORE = 48;
const MINUT = 60_000;

async function puneInCoada(mesaj: Mesaj, secunde: number) {
  if (process.env["VERCEL"]) {
    const { send } = await import("@vercel/queue");
    await send(PROGRAMARI.coadaMementouri, mesaj, {
      delaySeconds: secunde,
      // Mesajul trebuie să trăiască mai mult decât întârzierea, altfel dispare înainte să fie livrat
      retentionSeconds: secunde + 60 * 60,
    });
    return;
  }
  if (!import.meta.env.DEV) throw new Error("Coada de mementouri există doar pe Vercel.");
  // Local, cât timp serverul e pornit
  setTimeout(() => void primeste(mesaj).catch(console.error), secunde * 1000).unref();
}

// Pune în coadă mementourile programărilor din următoarele 48h care nu au încă unul pentru ora de
// acum. Se cheamă după orice schimbare în calendar; nu aruncă, fiindcă programarea e deja salvată.
export async function planifica(toate = false) {
  try {
    const b = await baza();
    const { rows } = await b.query<{ id: string; inceput: Date }>(
      `update programari set memento_planificat = inceput
       where status = 'confirmata' and memento_la is null
         and inceput > now() + make_interval(mins => $1::int)
         and inceput <= now() + make_interval(hours => $2::int)
         and ($3::boolean or memento_planificat is distinct from inceput)
       returning id, inceput`,
      [PROGRAMARI.mementoMinute, ORIZONT_ORE, toate],
    );
    await Promise.all(
      rows.map(async (r) => {
        const inceput = new Date(r.inceput);
        const ms = inceput.getTime() - PROGRAMARI.mementoMinute * MINUT - Date.now();
        try {
          await puneInCoada(
            { tip: "memento", id: r.id, inceput: inceput.toISOString() },
            Math.max(0, Math.round(ms / 1000)),
          );
        } catch (e) {
          console.error("Memento neplanificat, se reîncearcă la următoarea ocazie:", e);
          await b.query("update programari set memento_planificat = null where id = $1", [r.id]);
        }
      }),
    );
    return rows.length;
  } catch (e) {
    console.error("Planificarea mementourilor nu a mers:", e);
    return 0;
  }
}

export async function planificaProba(endpoint: string) {
  await puneInCoada({ tip: "proba", endpoint }, 60);
}

function peste(minute: number) {
  if (minute <= 1) return "Peste un minut";
  return `Peste ${minute} ${minute >= 20 ? "de minute" : "minute"}`;
}

// Un mesaj din coadă a ajuns la ora lui. Dacă aruncă, Vercel îl livrează din nou peste un minut.
export async function primeste(mesaj: Mesaj) {
  if (mesaj.tip === "proba") {
    await notifica(
      { titlu: "Mementourile merg! ⏰", text: "Așa te anunț înainte de fiecare programare." },
      { doarEndpoint: mesaj.endpoint },
    );
    return;
  }
  const b = await baza();
  const { rows } = await b.query<{ nume: string; serviciu: string | null; inceput: Date }>(
    `update programari set memento_la = now()
     where id = $1 and inceput = $2 and status = 'confirmata'
       and memento_la is null and inceput > now()
     returning nume, serviciu, inceput`,
    [mesaj.id, mesaj.inceput],
  );
  const p = rows[0];
  if (!p) return;
  const inceput = new Date(p.inceput);
  const minute = Math.round((inceput.getTime() - Date.now()) / MINUT);
  const r = await notifica(
    {
      titlu: `La ${oraLocala(inceput)}: ${p.nume}`,
      text: [peste(minute), p.serviciu].filter(Boolean).join("\n"),
      data: dataLocala(inceput),
    },
    // Un telefon închis nu are ce face cu mementoul după ce programarea a început
    { secundeValabil: Math.max(60, minute * 60) },
  );
  if (r.abonati > 0 && r.trimise === 0) {
    await b.query("update programari set memento_la = null where id = $1", [mesaj.id]);
    throw new Error("Mementoul nu a ajuns pe niciun telefon.");
  }
}

// Seara: ce e mâine, plus replanificarea tuturor mementourilor din următoarele 48h.
// `programataLa` e ora la care trebuia să ruleze; o rulare întârziată până a doua zi doar replanifică.
export async function rulareZilnica(programataLa: Date) {
  await planifica(true);
  const acum = new Date();
  if (dataLocala(acum) !== dataLocala(programataLa)) return;

  const maine = adaugaZile(dataLocala(acum), 1);
  const b = await baza();
  const { rows } = await b.query<{
    nume: string;
    serviciu: string | null;
    inceput: Date;
    status: string;
  }>(
    `select nume, serviciu, inceput, status from programari
     where inceput >= $1 and inceput < $2
       and (status = 'confirmata' or (status = 'in_asteptare' and expira_la > now()))
     order by inceput`,
    [
      momentLocal(maine, "00:00").toISOString(),
      momentLocal(adaugaZile(maine, 1), "00:00").toISOString(),
    ],
  );
  if (!rows.length) return;
  const { rows: prima } = await b.query(
    "insert into rezumate (data) values ($1) on conflict (data) do nothing returning data",
    [maine],
  );
  if (!prima.length) return;

  const sigure = rows.filter((r) => r.status === "confirmata");
  const cereri = rows.length - sigure.length;
  const linii = sigure
    .slice(0, 5)
    .map(
      (r) => `${oraLocala(new Date(r.inceput))} ${r.nume}${r.serviciu ? `, ${r.serviciu}` : ""}`,
    );
  if (sigure.length > 5) linii.push(`și încă ${sigure.length - 5}`);
  if (cereri)
    linii.push(
      cereri === 1 ? "O cerere te așteaptă să o confirmi" : `${cereri} cereri de confirmat`,
    );

  const r = await notifica(
    {
      titlu:
        sigure.length === 0
          ? "Mâine ai o cerere neconfirmată"
          : sigure.length === 1
            ? "Mâine ai o programare"
            : `Mâine ai ${sigure.length} programări`,
      text: [formateazaZi(maine), ...linii].join("\n"),
      data: maine,
    },
    { secundeValabil: 10 * 60 * 60 },
  );
  if (r.abonati > 0 && r.trimise === 0) {
    await b.query("delete from rezumate where data = $1", [maine]);
    throw new Error("Rezumatul nu a ajuns pe niciun telefon.");
  }
}
