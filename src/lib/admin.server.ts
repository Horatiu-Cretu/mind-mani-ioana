import { baza, esteSuprapunere } from "./db.server";
import { planifica } from "./mementouri.server";
import { blocheazaCalendarul, expiraCereri, stergeDateVechi } from "./programare.server";
import { citesteProgram } from "./program.server";
import { adaugaZile, momentLocal } from "./sloturi";

export type Status = "in_asteptare" | "confirmata" | "refuzata" | "anulata" | "expirata";
export type Programare = {
  id: string;
  inceput: string;
  sfarsit: string;
  status: Status;
  sursa: "rapid" | "poze" | "manual";
  nume: string;
  telefon: string | null;
  serviciu: string | null;
  pret: number | null;
  observatii: string | null;
  expiraLa: string | null;
};
export type Blocare = { id: string; inceput: string; sfarsit: string; motiv: string | null };

type RandProgramare = Omit<Programare, "inceput" | "sfarsit" | "expiraLa"> & {
  inceput: Date;
  sfarsit: Date;
  expira_la: Date | null;
};

const COLOANE =
  "id, inceput, sfarsit, status, sursa, nume, telefon, serviciu, pret, observatii, expira_la";

function spreClient(r: RandProgramare): Programare {
  const { expira_la, ...rest } = r;
  return {
    ...rest,
    inceput: new Date(r.inceput).toISOString(),
    sfarsit: new Date(r.sfarsit).toISOString(),
    expiraLa: expira_la ? new Date(expira_la).toISOString() : null,
  };
}

// `de` și `pana` sunt date calendaristice din România, ambele incluse
export async function agenda(de: string, pana: string) {
  const b = await baza();
  await b.tranzactie(async (tx) => {
    await expiraCereri(tx);
    await stergeDateVechi(tx);
  });
  // Prinde și ce a scăpat altfel: o coadă picată, programări de dinainte de mementouri
  await planifica();
  const interval = [
    momentLocal(de, "00:00").toISOString(),
    momentLocal(adaugaZile(pana, 1), "00:00").toISOString(),
  ];
  const [program, programari, cereri, blocari] = await Promise.all([
    citesteProgram(b),
    b.query<RandProgramare>(
      `select ${COLOANE} from programari
       where status in ('confirmata','in_asteptare') and inceput < $2 and sfarsit > $1
       order by inceput`,
      interval,
    ),
    // De rezolvat: cele care așteaptă, plus cele expirate a căror oră nu a trecut încă
    b.query<RandProgramare>(
      `select ${COLOANE} from programari
       where status = 'in_asteptare' or (status = 'expirata' and inceput > now())
       order by status = 'expirata', inceput`,
    ),
    b.query<{ id: string; inceput: Date; sfarsit: Date; motiv: string | null }>(
      `select id, inceput, sfarsit, motiv from blocari
       where inceput < $2 and sfarsit > $1 order by inceput`,
      interval,
    ),
  ]);
  return {
    program,
    programari: programari.rows.map(spreClient),
    cereri: cereri.rows.map(spreClient),
    blocari: blocari.rows.map((r): Blocare => ({
      ...r,
      inceput: new Date(r.inceput).toISOString(),
      sfarsit: new Date(r.sfarsit).toISOString(),
    })),
  };
}

export type RaspunsAdmin = { ok: true } | { ok: false; motiv: "ocupat" | "schimbata" };

const DIN_CE: Record<"confirmata" | "refuzata" | "anulata", Status[]> = {
  confirmata: ["in_asteptare", "expirata"],
  refuzata: ["in_asteptare", "expirata"],
  anulata: ["confirmata"],
};

export async function schimbaStatus(
  id: string,
  status: keyof typeof DIN_CE,
): Promise<RaspunsAdmin> {
  try {
    const r = await (
      await baza()
    ).tranzactie<RaspunsAdmin>(async (tx) => {
      await blocheazaCalendarul(tx);
      const { rows } = await tx.query(
        `update programari set status = $2, expira_la = null, actualizat_la = now()
         where id = $1 and status = any($3::text[]) returning id`,
        [id, status, DIN_CE[status]],
      );
      return rows.length ? { ok: true } : { ok: false, motiv: "schimbata" };
    });
    if (r.ok && status === "confirmata") await planifica();
    return r;
  } catch (e) {
    // O cerere expirată a cărei oră a fost luată între timp de altcineva
    if (esteSuprapunere(e)) return { ok: false, motiv: "ocupat" };
    throw e;
  }
}

export type DateManuale = {
  id?: string | undefined;
  data: string;
  ora: string;
  durata: number;
  nume: string;
  telefon?: string | undefined;
  serviciu?: string | undefined;
  pret?: number | undefined;
  observatii?: string | undefined;
};

// Fără `id` adaugă; cu `id` mută sau corectează o programare. Ioana poate alege orice oră,
// și în afara programului de pe site; singura interdicție e suprapunerea.
export async function salveaza(d: DateManuale): Promise<RaspunsAdmin> {
  const inceput = momentLocal(d.data, d.ora);
  const sfarsit = new Date(inceput.getTime() + d.durata * 60_000);
  const valori = [
    inceput.toISOString(),
    sfarsit.toISOString(),
    d.nume,
    d.telefon ?? null,
    d.serviciu ?? null,
    d.pret ?? null,
    d.observatii ?? null,
  ];
  try {
    const r = await (
      await baza()
    ).tranzactie<RaspunsAdmin>(async (tx) => {
      await blocheazaCalendarul(tx);
      if (!d.id) {
        await tx.query(
          `insert into programari (inceput, sfarsit, nume, telefon, serviciu, pret, observatii, status, sursa)
           values ($1,$2,$3,$4,$5,$6,$7,'confirmata','manual')`,
          valori,
        );
        return { ok: true };
      }
      const { rows } = await tx.query(
        // Mutată la altă oră, programarea are dreptul la un memento nou
        `update programari set memento_la = case when inceput = $1 then memento_la end,
           inceput=$1, sfarsit=$2, nume=$3, telefon=$4, serviciu=$5, pret=$6,
           observatii=$7, actualizat_la=now()
         where id = $8 and status in ('confirmata','in_asteptare') returning id`,
        [...valori, d.id],
      );
      return rows.length ? { ok: true } : { ok: false, motiv: "schimbata" };
    });
    if (r.ok) await planifica();
    return r;
  } catch (e) {
    if (esteSuprapunere(e)) return { ok: false, motiv: "ocupat" };
    throw e;
  }
}

export async function sterge(id: string) {
  await (await baza()).query("delete from programari where id = $1", [id]);
}

export async function blocheaza(d: {
  de: string;
  pana: string;
  oraDe?: string | undefined;
  oraPana?: string | undefined;
  motiv?: string | undefined;
}) {
  const inceput = momentLocal(d.de, d.oraDe ?? "00:00");
  const sfarsit = d.oraPana
    ? momentLocal(d.pana, d.oraPana)
    : momentLocal(adaugaZile(d.pana, 1), "00:00");
  return (await baza()).tranzactie(async (tx) => {
    await blocheazaCalendarul(tx);
    const valori = [inceput.toISOString(), sfarsit.toISOString()];
    await tx.query("insert into blocari (inceput, sfarsit, motiv) values ($1,$2,$3)", [
      ...valori,
      d.motiv ?? null,
    ]);
    // Blocarea nu anulează ce e deja programat; aplicația îi spune Ioanei câte rămân
    const { rows } = await tx.query<{ n: number }>(
      `select count(*)::int as n from programari
       where status in ('confirmata','in_asteptare') and inceput < $2 and sfarsit > $1`,
      valori,
    );
    return { ramase: rows[0]?.n ?? 0 };
  });
}

export async function deblocheaza(id: string) {
  await (await baza()).query("delete from blocari where id = $1", [id]);
}
