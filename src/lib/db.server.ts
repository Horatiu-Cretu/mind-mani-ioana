// Singurul loc care vorbește cu baza de date.
// Pe Vercel: Postgres-ul Neon din DATABASE_URL. Local, fără DATABASE_URL: o bază de test pe calculatorul
// tău (PGlite), separată complet de programările reale.

export type Rezultat<T> = { rows: T[] };
export type Executor = {
  query: <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<Rezultat<T>>;
};
export type Baza = Executor & {
  tranzactie: <T>(lucru: (tx: Executor) => Promise<T>) => Promise<T>;
};

// Migrările rulează singure la prima cerere, în ordine, o singură dată fiecare.
// Nu modifica una deja publicată; adaugă alta la sfârșit.
const MIGRARI: string[] = [
  `
  create table programari (
    id uuid primary key default gen_random_uuid(),
    inceput timestamptz not null,
    sfarsit timestamptz not null,
    status text not null check (status in ('in_asteptare','confirmata','refuzata','anulata','expirata')),
    sursa text not null check (sursa in ('rapid','poze','manual')),
    nume text not null,
    telefon text,
    serviciu text,
    pret integer,
    observatii text,
    expira_la timestamptz,
    acord_la timestamptz,
    creat_la timestamptz not null default now(),
    actualizat_la timestamptz not null default now(),
    check (sfarsit > inceput),
    check (status <> 'in_asteptare' or expira_la is not null),
    -- Garanția că nu există două programări active suprapuse, orice ar face codul
    constraint programari_fara_suprapuneri
      exclude using gist (tstzrange(inceput, sfarsit) with &&)
      where (status in ('in_asteptare','confirmata'))
  );
  create index programari_telefon on programari (telefon);
  create index programari_inceput on programari (inceput);

  create table blocari (
    id uuid primary key default gen_random_uuid(),
    inceput timestamptz not null,
    sfarsit timestamptz not null,
    motiv text,
    creat_la timestamptz not null default now(),
    check (sfarsit > inceput)
  );

  create table coduri_login (
    id uuid primary key default gen_random_uuid(),
    email text not null,
    cod_hash text not null,
    incercari integer not null default 0,
    folosit boolean not null default false,
    expira_la timestamptz not null,
    creat_la timestamptz not null default now()
  );

  create table sesiuni (
    token_hash text primary key,
    email text not null,
    expira_la timestamptz not null,
    creat_la timestamptz not null default now()
  );

  -- Dovada alegerii din bannerul de cookies: fără nume, IP sau alte date despre vizitator
  create table consimtaminte (
    id uuid primary key,
    alegere text not null check (alegere in ('accept','refuz')),
    versiune integer not null,
    creat_la timestamptz not null default now()
  );
  `,
  // Intrare cu parolă în loc de cod pe email
  `
  drop table coduri_login;
  delete from sesiuni;
  alter table sesiuni drop column email;
  create table incercari_login (
    id bigint generated always as identity primary key,
    ip_hash text not null,
    creat_la timestamptz not null default now()
  );
  `,
  // Notificări pe telefon
  `
  alter table sesiuni add column parola text;
  create table chei_push (
    id boolean primary key default true check (id),
    publica text not null,
    privata text not null
  );
  create table abonamente_push (
    endpoint text primary key,
    p256dh text not null,
    auth text not null,
    sesiune text not null references sesiuni (token_hash) on delete cascade,
    creat_la timestamptz not null default now()
  );
  `,
  // Programul Ioanei, mutat din cod: „z0” (duminică) … „z6” (sâmbătă) sau o dată anume, AAAA-LL-ZZ
  `
  create table program (
    cheie text primary key check (cheie ~ '^(z[0-6]|[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
    blocuri jsonb not null,
    actualizat_la timestamptz not null default now()
  );
  insert into program (cheie, blocuri) values
    ('z0', '[{"de":720,"pana":900}]'),
    ('z1', '[{"de":1020,"pana":1200}]'),
    ('z2', '[{"de":540,"pana":720},{"de":720,"pana":900}]'),
    ('z3', '[{"de":900,"pana":1080},{"de":1080,"pana":1260}]'),
    ('z4', '[{"de":660,"pana":840}]'),
    ('z5', '[]'),
    ('z6', '[{"de":600,"pana":780},{"de":840,"pana":1020}]');
  insert into blocari (inceput, sfarsit, motiv) values (
    '2026-12-24 00:00'::timestamp at time zone 'Europe/Bucharest',
    '2027-01-03 00:00'::timestamp at time zone 'Europe/Bucharest',
    'Sărbători'
  );
  `,
  // Mementouri: ora pentru care e pus unul în coadă și momentul în care a plecat
  `
  alter table programari add column memento_planificat timestamptz;
  alter table programari add column memento_la timestamptz;
  create table rezumate (
    data date primary key,
    trimis_la timestamptz not null default now()
  );
  `,
];

async function migreaza(baza: Baza) {
  await baza.tranzactie(async (tx) => {
    // Două instanțe pornite simultan nu au voie să migreze în paralel
    await tx.query("select pg_advisory_xact_lock(720001)");
    await tx.query("create table if not exists migrari (versiune integer primary key)");
    const { rows } = await tx.query<{ v: number }>(
      "select coalesce(max(versiune), 0)::int as v from migrari",
    );
    for (let i = rows[0]?.v ?? 0; i < MIGRARI.length; i++) {
      // Fără parametri, ca să poată conține mai multe comenzi
      for (const comanda of desparte(MIGRARI[i] ?? "")) await tx.query(comanda);
      await tx.query("insert into migrari (versiune) values ($1)", [i + 1]);
    }
  });
}

function desparte(sql: string) {
  return sql
    .replace(/--.*$/gm, "")
    .split(";")
    .map((c) => c.trim())
    .filter(Boolean);
}

async function bazaPg(url: string): Promise<Baza> {
  const { default: pg } = await import("pg");
  // Fiecare instanță Vercel tratează puține cereri odată; pooler-ul Neon face restul
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  pool.on("error", (e) => console.error("Conexiune la baza de date pierdută:", e.message));
  return {
    query: async <T>(sql: string, params?: unknown[]) => {
      const r = await pool.query(sql, params);
      return { rows: r.rows as T[] };
    },
    tranzactie: async (lucru) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const rezultat = await lucru({
          query: async <T>(sql: string, params?: unknown[]) => {
            const r = await client.query(sql, params);
            return { rows: r.rows as T[] };
          },
        });
        await client.query("commit");
        return rezultat;
      } catch (e) {
        await client.query("rollback").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function bazaLocala(): Promise<Baza> {
  const [{ PGlite }, os, path, fs] = await Promise.all([
    import("@electric-sql/pglite"),
    import("node:os"),
    import("node:path"),
    import("node:fs"),
  ]);
  const folder =
    process.env["BAZA_LOCALA"] ?? path.join(os.homedir(), ".mind-mani-dev", "baza-de-test");
  if (!folder.startsWith("memory:")) fs.mkdirSync(folder, { recursive: true });
  const db = await PGlite.create(folder);
  return {
    query: async <T>(sql: string, params?: unknown[]) => ({
      rows: (await db.query<T>(sql, params)).rows,
    }),
    tranzactie: (lucru) =>
      db.transaction((tx) =>
        lucru({
          query: async <T>(sql: string, params?: unknown[]) => ({
            rows: (await tx.query<T>(sql, params)).rows,
          }),
        }),
      ) as ReturnType<typeof lucru>,
  };
}

// Pe globalThis, ca reîncărcarea codului în dev să nu deschidă baza de două ori
const pastrat = globalThis as typeof globalThis & { __bazaMindMani?: Promise<Baza> | undefined };

export function baza(): Promise<Baza> {
  pastrat.__bazaMindMani ??= (async () => {
    const url = process.env["DATABASE_URL"];
    let b: Baza;
    if (url) b = await bazaPg(url);
    else if (import.meta.env.DEV) b = await bazaLocala();
    else throw new Error("DATABASE_URL lipsește din environment.");
    await migreaza(b);
    return b;
  })().catch((e) => {
    // O pornire eșuată nu trebuie să rămână memorată: următoarea cerere reîncearcă
    pastrat.__bazaMindMani = undefined;
    throw e;
  });
  return pastrat.__bazaMindMani;
}

// Codul Postgres pentru „se suprapune cu altă programare activă”
export function esteSuprapunere(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "23P01";
}
