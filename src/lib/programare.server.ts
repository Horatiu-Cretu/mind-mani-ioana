import { PROGRAMARI } from "@/config/programari";
import { baza, esteSuprapunere, type Executor } from "./db.server";
import { citesteProgram } from "./program.server";
import { emailIoana, escapeHtml, trimiteEmail, type Email } from "./email.server";
import { planifica } from "./mementouri.server";
import { notifica } from "./push.server";
import { numeServiciu, pretRapid } from "./preturi";
import {
  durataServiciu,
  expirareCerere,
  formateazaZi,
  gasesteSlot,
  oraLocala,
  dataLocala,
  type Interval,
  type Slot,
} from "./sloturi";

// Programările de pe site. Formularul simplu rezervă pe loc; cererea cu poze ține ora ocupată
// până o confirmă Ioana sau până expiră.

export type DateRapide = {
  nume: string;
  telefon: string;
  nivel: string;
  lungime: string;
  slot: string;
};

export type DatePoze = {
  name: string;
  phone: string;
  notes?: string | undefined;
  photos: string[];
  slot: string;
};

export type Refuz = { ok: false; motiv: "slot" | "limita" | "aglomerat" };

// Toate scrierile din calendar trec pe rând prin același lacăt: verificarea și salvarea nu pot fi
// despărțite de altă cerere
export async function blocheazaCalendarul(tx: Executor) {
  await tx.query("select pg_advisory_xact_lock(720002)");
  await expiraCereri(tx);
}

export async function expiraCereri(tx: Executor) {
  await tx.query(
    `update programari set status = 'expirata', actualizat_la = now()
     where status = 'in_asteptare' and expira_la <= now()`,
  );
}

// Ce promite nota de confidențialitate: datele nu se păstrează la nesfârșit
export async function stergeDateVechi(tx: Executor) {
  await tx.query(
    `delete from programari where sfarsit < now() - make_interval(months => $1::int)`,
    [PROGRAMARI.pastrareLuni],
  );
}

export async function citesteOcupate(tx: Executor): Promise<Interval[]> {
  const { rows } = await tx.query<{ inceput: Date; sfarsit: Date }>(
    `select inceput, sfarsit from programari
       where sfarsit > now()
         and (status = 'confirmata' or (status = 'in_asteptare' and expira_la > now()))
     union all
     select inceput, sfarsit from blocari where sfarsit > now()`,
  );
  return rows.map((r) => ({
    inceput: new Date(r.inceput).getTime(),
    sfarsit: new Date(r.sfarsit).getTime(),
  }));
}

// Pentru calendarul public: programul și intervalele ocupate, nicio dată despre cliente
export async function disponibilitate() {
  const b = await baza();
  const [program, ocupate] = await Promise.all([citesteProgram(b), citesteOcupate(b)]);
  return { program, ocupate };
}

type DeSalvat = {
  sursa: "rapid" | "poze";
  nume: string;
  telefon: string;
  serviciu: string;
  pret: number | null;
  observatii: string | undefined;
  slotId: string;
  durata: number;
};

async function rezerva(d: DeSalvat): Promise<{ ok: true; id: string; slot: Slot } | Refuz> {
  const b = await baza();
  try {
    return await b.tranzactie(async (tx) => {
      await blocheazaCalendarul(tx);
      await stergeDateVechi(tx);
      const acum = new Date();
      // Reverificat pe server: ora e în program, după preaviz, și nu a luat-o altcineva între timp
      const slot = gasesteSlot(
        await citesteProgram(tx),
        d.slotId,
        d.durata,
        acum,
        await citesteOcupate(tx),
      );
      if (!slot) return { ok: false, motiv: "slot" } as const;

      const { rows } = await tx.query<{ pe_telefon: number; pe_ora: number }>(
        `select
           (select count(*)::int from programari
             where telefon = $1 and inceput > now()
               and status in ('in_asteptare','confirmata')) as pe_telefon,
           (select count(*)::int from programari
             where sursa <> 'manual' and creat_la > now() - interval '1 hour') as pe_ora`,
        [d.telefon],
      );
      if ((rows[0]?.pe_telefon ?? 0) >= PROGRAMARI.maxActivePeTelefon)
        return { ok: false, motiv: "limita" } as const;
      if ((rows[0]?.pe_ora ?? 0) >= PROGRAMARI.maxCereriPeOra)
        return { ok: false, motiv: "aglomerat" } as const;

      const sfarsit = new Date(slot.inceput.getTime() + d.durata * 60_000);
      const inAsteptare = d.sursa === "poze";
      const salvat = await tx.query<{ id: string }>(
        `insert into programari
           (inceput, sfarsit, status, sursa, nume, telefon, serviciu, pret, observatii, expira_la, acord_la)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, now())
         returning id`,
        [
          slot.inceput.toISOString(),
          sfarsit.toISOString(),
          inAsteptare ? "in_asteptare" : "confirmata",
          d.sursa,
          d.nume,
          d.telefon,
          d.serviciu,
          d.pret,
          d.observatii ?? null,
          inAsteptare ? expirareCerere(slot.inceput, acum).toISOString() : null,
        ],
      );
      return { ok: true, id: salvat.rows[0]?.id ?? "", slot } as const;
    });
  } catch (e) {
    if (esteSuprapunere(e)) return { ok: false, motiv: "slot" };
    throw e;
  }
}

function rand(eticheta: string, valoare: string) {
  return `<p style="margin:0"><strong>${eticheta}:</strong> ${valoare}</p>`;
}

type Mesaj = {
  subiect: string;
  titlu: string;
  randuri: [string, string][];
  telefon: string;
  text?: { titlu: string; continut: string } | undefined;
  nota: string;
  poze?: string[];
};

function construiesteEmail(m: Mesaj): Email {
  const telefon = escapeHtml(m.telefon);
  const poze = m.poze ?? [];
  return {
    to: emailIoana(),
    subject: m.subiect,
    html: `
      <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
        <h2 style="margin:0 0 16px">${escapeHtml(m.titlu)} 💅</h2>
        ${m.randuri.map(([e, v]) => rand(e, escapeHtml(v))).join("")}
        ${rand("Telefon", `<a href="tel:${telefon}">${telefon}</a>`)}
        ${m.text ? `<p style="margin:12px 0 0"><strong>${m.text.titlu}:</strong><br>${escapeHtml(m.text.continut).replace(/\n/g, "<br>")}</p>` : ""}
        ${poze.map((_, i) => `<img src="cid:poza-${i + 1}" alt="Inspirație ${i + 1}" style="max-width:100%;margin:12px 0 0;border:2px solid #111">`).join("")}
        <p style="margin:20px 0 0;color:#555;font-size:13px">${escapeHtml(m.nota)}</p>
      </div>`,
    text: [
      m.titlu,
      "",
      ...m.randuri.map(([e, v]) => `${e}: ${v}`),
      `Telefon: ${m.telefon}`,
      ...(m.text ? ["", `${m.text.titlu}: ${m.text.continut}`] : []),
      ...(poze.length ? ["", `Poze: ${poze.length} (atașate)`] : []),
      "",
      m.nota,
    ].join("\n"),
    ...(poze.length
      ? {
          attachments: poze.map((content, i) => ({
            filename: `inspiratie-${i + 1}.jpg`,
            content,
            content_type: "image/jpeg",
            content_id: `poza-${i + 1}`,
          })),
        }
      : {}),
  };
}

export async function rezervaRapid(date: DateRapide, observatii: string | undefined) {
  const pret = pretRapid(date.nivel, date.lungime);
  if (pret === null) throw new Error("Serviciul ales nu este disponibil.");
  const serviciu = numeServiciu(date.nivel, date.lungime);
  const r = await rezerva({
    sursa: "rapid",
    nume: date.nume,
    telefon: date.telefon,
    serviciu,
    pret,
    observatii,
    slotId: date.slot,
    durata: durataServiciu(date.lungime),
  });
  if (!r.ok) return r;

  const zi = formateazaZi(r.slot.data);
  // Pornește odată cu emailul, ca să nu aștepte clienta după amândouă pe rând
  const push = notifica({
    titlu: `Programare nouă: ${date.nume}`,
    text: `${zi}, ${r.slot.ora}–${r.slot.sfarsit}\n${serviciu}`,
    data: r.slot.data,
  });
  try {
    await trimiteEmail(
      construiesteEmail({
        subiect: `Programare nouă: ${date.nume}, ${zi} ${r.slot.ora}`,
        titlu: "Programare nouă",
        randuri: [
          ["Când", `${zi}, ${r.slot.ora}–${r.slot.sfarsit}`],
          ["Serviciu", serviciu],
          ["Preț", `${pret} lei`],
          ["Nume", date.nume],
        ],
        telefon: date.telefon,
        text: observatii ? { titlu: "Observații", continut: observatii } : undefined,
        nota: "E deja confirmată și ora e blocată în calendar. Trimite-i adresa sau anuleaz-o din aplicație.",
      }),
    );
  } catch (e) {
    // Programarea e deja în calendarul Ioanei: un email căzut nu o anulează
    console.error("Programare salvată, dar emailul nu a plecat:", e);
  }
  await Promise.all([push, planifica()]);
  return { ok: true as const };
}

export async function cereCuPoze(date: DatePoze) {
  const r = await rezerva({
    sursa: "poze",
    nume: date.name,
    telefon: date.phone,
    serviciu: "Cerere cu poze",
    pret: null,
    observatii: date.notes,
    slotId: date.slot,
    durata: PROGRAMARI.durataSlotMinute,
  });
  if (!r.ok) return r;

  const zi = formateazaZi(r.slot.data);
  const expira = expirareCerere(r.slot.inceput);
  try {
    await trimiteEmail(
      construiesteEmail({
        subiect: `De confirmat: ${date.name}, ${zi} ${r.slot.ora}`,
        titlu: "Cerere nouă, de confirmat",
        randuri: [
          ["Când", `${zi}, ${r.slot.ora}–${r.slot.sfarsit}`],
          ["Nume", date.name],
        ],
        telefon: date.phone,
        text: date.notes ? { titlu: "Note", continut: date.notes } : undefined,
        nota: `Ora e ținută până ${formateazaZi(dataLocala(expira))}, ${oraLocala(expira)}. Confirm-o din aplicație până atunci, altfel se eliberează.`,
        poze: date.photos,
      }),
    );
  } catch {
    // Pozele există doar în email: fără el cererea nu are sens, deci eliberăm ora
    await (await baza()).query("delete from programari where id = $1", [r.id]);
    throw new Error("Nu am putut trimite cererea acum. Încearcă din nou.");
  }
  // După email, nu înainte: dacă emailul cu poze cade, cererea se șterge
  await notifica({
    titlu: `De confirmat: ${date.name}`,
    text: `${zi}, ${r.slot.ora}–${r.slot.sfarsit}\nȚinută până ${oraLocala(expira)}, ${formateazaZi(dataLocala(expira))}`,
    data: r.slot.data,
  });
  return { ok: true as const };
}
