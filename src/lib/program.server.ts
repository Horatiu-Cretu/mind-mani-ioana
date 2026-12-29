import { baza, type Executor } from "./db.server";
import { ordoneaza, ziValida } from "./orar";
import type { Bloc, Program } from "./sloturi";

export async function citesteProgram(tx: Executor): Promise<Program> {
  // Zilele trecute nu mai contează; o zi în plus în urmă acoperă diferența de fus orar
  const { rows } = await tx.query<{ cheie: string; blocuri: Bloc[] }>(
    `select cheie, blocuri from program
     where cheie like 'z%' or cheie >= to_char(now() - interval '1 day', 'YYYY-MM-DD')`,
  );
  const program: Program = { saptamanal: [[], [], [], [], [], [], []], zile: {} };
  for (const r of rows) {
    if (r.cheie.startsWith("z")) program.saptamanal[Number(r.cheie[1])] = r.blocuri;
    else program.zile[r.cheie] = r.blocuri;
  }
  return program;
}

export async function salveazaProgram(schimbari: { cheie: string; blocuri: Bloc[] | null }[]) {
  for (const s of schimbari) {
    if (s.blocuri && !ziValida(s.blocuri))
      throw new Error("Orele se suprapun sau sunt prea scurte.");
    if (!s.blocuri && s.cheie.startsWith("z"))
      throw new Error("O zi obișnuită nu se poate reseta.");
  }
  await (
    await baza()
  ).tranzactie(async (tx) => {
    // Același lacăt ca la rezervări: o clientă nu poate lua o oră chiar când e ștearsă
    await tx.query("select pg_advisory_xact_lock(720002)");
    for (const { cheie, blocuri } of schimbari) {
      if (!blocuri) {
        await tx.query("delete from program where cheie = $1", [cheie]);
        continue;
      }
      await tx.query(
        `insert into program (cheie, blocuri) values ($1, $2::jsonb)
         on conflict (cheie) do update set blocuri = $2::jsonb, actualizat_la = now()`,
        [cheie, JSON.stringify(ordoneaza(blocuri))],
      );
    }
    await tx.query(
      "delete from program where cheie not like 'z%' and cheie < to_char(now() - interval '30 days', 'YYYY-MM-DD')",
    );
  });
}
