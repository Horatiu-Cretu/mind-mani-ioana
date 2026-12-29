import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { PROGRAMARI } from "@/config/programari";
import { iaAgenda, iesire, schimba, stergeBlocare, stergeProgramare } from "@/lib/admin.functions";
import type { Blocare, Programare } from "@/lib/admin.server";
import { cand, linkWhatsapp, type TipMesaj } from "@/lib/mesaje";
import {
  adaugaZile,
  dataLocala,
  formateazaZi,
  momentLocal,
  oraLocala,
  sloturiDisponibile,
  type Slot,
} from "@/lib/sloturi";
import { FormularBlocare, FormularProgramare, type Prefill } from "./formulare";
import { Notificari } from "./notificari";
import { butonCls, butonTareCls, ButonSigur, Panou } from "./piese";

type Deschis =
  | { tip: "detalii"; p: Programare }
  | { tip: "blocare"; b: Blocare }
  | { tip: "adauga"; prefill: Prefill }
  | { tip: "modifica"; p: Programare }
  | { tip: "blocheaza" }
  | null;
type Anunt = { text: string; whatsapp?: string | null };

const NUME_ZILE = ["L", "Ma", "Mi", "J", "V", "S", "D"];

function luni(data: string) {
  const zi = new Date(`${data}T12:00:00Z`).getUTCDay();
  return adaugaZile(data, -((zi + 6) % 7));
}

const ore = (p: { inceput: string; sfarsit: string }) =>
  `${oraLocala(new Date(p.inceput))}–${oraLocala(new Date(p.sfarsit))}`;

// Ziua din linkul unei notificări: /admin?data=2027-01-09
function ziDinLink(url: string) {
  const d = new URL(url).searchParams.get("data");
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

function ramas(pana: string) {
  const minute = Math.max(0, Math.round((Date.parse(pana) - Date.now()) / 60_000));
  return minute >= 60 ? `${Math.floor(minute / 60)} h` : `${minute} min`;
}

export function Agenda({ iesit, orele }: { iesit: () => void; orele: () => void }) {
  const azi = dataLocala(new Date());
  const [data, setData] = useState(azi);
  const [vedere, setVedere] = useState<"zi" | "saptamana">("zi");
  const [deschis, setDeschis] = useState<Deschis>(null);
  const [anunt, setAnunt] = useState<Anunt | null>(null);
  const [ocupat, setOcupat] = useState(false);
  const client = useQueryClient();

  // Atingerea unei notificări duce la ziua programării, fie că aplicația era deschisă sau nu
  useEffect(() => {
    const mergi = (url: string) => {
      const d = ziDinLink(url);
      if (d) {
        setData(d);
        setVedere("zi");
      }
      void client.invalidateQueries({ queryKey: ["agenda"] });
    };
    if (location.search) {
      mergi(location.href);
      history.replaceState(history.state, "", "/admin");
    }
    const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    const asculta = (e: MessageEvent) => {
      const m = e.data as { tip?: string; url?: string } | null;
      if (m?.tip === "deschide" && m.url) mergi(m.url);
    };
    sw?.addEventListener("message", asculta);
    return () => sw?.removeEventListener("message", asculta);
  }, [client]);

  const start = luni(data);
  const zile = useMemo(() => Array.from({ length: 7 }, (_, i) => adaugaZile(start, i)), [start]);
  const { data: agenda, error } = useQuery({
    queryKey: ["agenda", start],
    queryFn: () => iaAgenda({ data: { de: start, pana: adaugaZile(start, 6) } }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: (n, e) => !e.message.includes("NEAUTENTIFICAT") && n < 2,
  });
  // Sesiunea a expirat sau a fost închisă de pe alt dispozitiv
  if (error?.message.includes("NEAUTENTIFICAT")) queueMicrotask(iesit);

  // Orele încă libere pe site, ca Ioana să vadă golurile dintr-o privire
  const libere = useMemo(() => {
    if (!agenda) return [];
    const ocupate = [...agenda.programari, ...agenda.blocari].map((x) => ({
      inceput: Date.parse(x.inceput),
      sfarsit: Date.parse(x.sfarsit),
    }));
    const acum = new Date();
    const lungi = sloturiDisponibile(
      agenda.program,
      acum,
      PROGRAMARI.durataSlotMinute,
      ocupate,
    ).map((s) => ({ ...s, durata: PROGRAMARI.durataSlotMinute }));
    // Ce rămâne liber, dar prea scurt pentru 3 ore, e bun doar de semipermanent
    const deja = lungi.map((s) => ({
      inceput: s.inceput.getTime(),
      sfarsit: s.inceput.getTime() + s.durata * 60_000,
    }));
    const scurte = sloturiDisponibile(agenda.program, acum, PROGRAMARI.durataSemipermanentMinute, [
      ...ocupate,
      ...deja,
    ]).map((s) => ({ ...s, durata: PROGRAMARI.durataSemipermanentMinute }));
    return [...lungi, ...scurte];
  }, [agenda]);

  const reincarca = () => client.invalidateQueries({ queryKey: ["agenda"] });

  function mergiLa(d: string) {
    setData(d);
    setAnunt(null);
  }

  async function executa(lucru: () => Promise<Anunt | null>) {
    setOcupat(true);
    try {
      setAnunt(await lucru());
      setDeschis(null);
    } catch {
      setAnunt({ text: "Nu a mers. Verifică internetul și încearcă din nou." });
      setDeschis(null);
    } finally {
      setOcupat(false);
      void reincarca();
    }
  }

  function schimbaIn(p: Programare, status: "confirmata" | "refuzata" | "anulata", text: string) {
    void executa(async () => {
      const r = await schimba({ data: { id: p.id, status } });
      if (r.ok) return { text, whatsapp: linkWhatsapp(p, status) };
      return {
        text:
          r.motiv === "ocupat"
            ? "Ora a fost luată între timp de altă clientă. Propune-i altă oră."
            : "Programarea a fost schimbată între timp.",
      };
    });
  }

  function elementeZi(zi: string) {
    const de = momentLocal(zi, "00:00").getTime();
    const pana = momentLocal(adaugaZile(zi, 1), "00:00").getTime();
    const inZi = (x: { inceput: string; sfarsit: string }) =>
      Date.parse(x.inceput) < pana && Date.parse(x.sfarsit) > de;
    return [
      ...(agenda?.blocari ?? [])
        .filter(inZi)
        .map((b) => ({ tip: "blocare" as const, t: Date.parse(b.inceput), b, de, pana })),
      ...(agenda?.programari ?? [])
        .filter(inZi)
        .map((p) => ({ tip: "programare" as const, t: Date.parse(p.inceput), p })),
      ...libere
        .filter((s) => s.data === zi)
        .map((s) => ({ tip: "liber" as const, t: s.inceput.getTime(), s })),
    ].sort((a, b) => a.t - b.t);
  }

  const cereri = agenda?.cereri ?? [];

  return (
    <div className="min-h-dvh bg-cream pb-28 font-body text-ink">
      <header className="sticky top-0 z-30 border-b-4 border-ink bg-cream pt-[env(safe-area-inset-top)]">
        <div className="mx-auto max-w-3xl px-4 pb-3 pt-3">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-logo text-2xl leading-none">
              Mind <span className="text-vermilion">&amp;</span> Mani
            </h1>
            <div className="flex border-2 border-ink" role="group" aria-label="Cum văd calendarul">
              {(["zi", "saptamana"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={vedere === v}
                  onClick={() => setVedere(v)}
                  className={`px-3 py-2 text-sm font-bold ${vedere === v ? "bg-ink text-cream" : "bg-paper"}`}
                >
                  {v === "zi" ? "Zi" : "Săptămână"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1">
            <button
              type="button"
              aria-label="Săptămâna dinainte"
              onClick={() => mergiLa(adaugaZile(data, -7))}
              className="grid h-14 w-9 shrink-0 place-items-center text-xl font-bold"
            >
              ‹
            </button>
            <div className="grid flex-1 grid-cols-7 gap-1">
              {zile.map((z, i) => {
                const are = (agenda?.programari ?? []).some(
                  (p) => dataLocala(new Date(p.inceput)) === z,
                );
                const activ = z === data && vedere === "zi";
                return (
                  <button
                    key={z}
                    type="button"
                    aria-label={formateazaZi(z)}
                    aria-pressed={activ}
                    onClick={() => {
                      mergiLa(z);
                      setVedere("zi");
                    }}
                    className={`relative flex h-14 flex-col items-center justify-center border-2 ${
                      activ ? "border-ink bg-ink text-cream" : "border-transparent"
                    } ${z === azi && !activ ? "border-ink bg-mustard" : ""}`}
                  >
                    <span className="text-xs">{NUME_ZILE[i]}</span>
                    <span className="font-display text-lg leading-tight">{Number(z.slice(8))}</span>
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${are ? (activ ? "bg-mustard" : "bg-vermilion") : ""}`}
                    />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Săptămâna următoare"
              onClick={() => mergiLa(adaugaZile(data, 7))}
              className="grid h-14 w-9 shrink-0 place-items-center text-xl font-bold"
            >
              ›
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">
        {error && !error.message.includes("NEAUTENTIFICAT") && (
          <p role="alert" className="mb-4 border-2 border-vermilion bg-paper p-3 text-sm font-bold">
            Nu pot încărca programările. Verifică internetul; reîncerc singură.
          </p>
        )}
        {anunt && (
          <div role="status" className="mb-5 border-2 border-ink bg-mustard p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-bold">{anunt.text}</p>
              <button
                type="button"
                aria-label="Închide mesajul"
                onClick={() => setAnunt(null)}
                className="-m-2 grid size-10 shrink-0 place-items-center"
              >
                ✕
              </button>
            </div>
            {anunt.whatsapp && (
              <a
                href={anunt.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`${butonTareCls} mt-3 block`}
              >
                Scrie-i pe WhatsApp
              </a>
            )}
          </div>
        )}

        {cereri.length > 0 && (
          <section className="mb-8">
            <h2 className="font-display text-2xl uppercase">De rezolvat ({cereri.length})</h2>
            <ul className="mt-3 space-y-3">
              {cereri.map((p) => (
                <li key={p.id} className="border-4 border-ink bg-paper p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-lg font-bold">{p.nume}</p>
                    <p
                      className={`shrink-0 text-sm font-bold ${p.status === "expirata" ? "text-ink/60" : "text-vermilion"}`}
                    >
                      {p.status === "expirata"
                        ? "A expirat"
                        : p.expiraLa && `Mai ai ${ramas(p.expiraLa)}`}
                    </p>
                  </div>
                  <p>
                    <span className="inline-block first-letter:uppercase">{cand(p.inceput)}</span>
                  </p>
                  {p.observatii && (
                    <p className="mt-2 whitespace-pre-line text-sm">{p.observatii}</p>
                  )}
                  <p className="mt-1 text-sm text-ink/70">Pozele sunt în emailul tău.</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={ocupat}
                      className={butonCls}
                      onClick={() =>
                        schimbaIn(p, "refuzata", `Ai refuzat cererea de la ${p.nume}.`)
                      }
                    >
                      Refuză
                    </button>
                    <button
                      type="button"
                      disabled={ocupat}
                      className={butonTareCls}
                      onClick={() => schimbaIn(p, "confirmata", `Ai confirmat: ${p.nume}.`)}
                    >
                      Confirmă
                    </button>
                    <Contact p={p} tip={p.status === "expirata" ? "expirata" : "discutie"} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!agenda
          ? !error && <p className="py-10 text-center text-ink/60">Se încarcă…</p>
          : (vedere === "zi" ? [data] : zile).map((z) => {
              const elemente = elementeZi(z);
              return (
                <section key={z} className="mb-7">
                  <h2 className="mb-2 font-display text-xl uppercase">
                    {z === azi ? "Azi, " : ""}
                    {formateazaZi(z)}
                  </h2>
                  {elemente.length === 0 ? (
                    <p className="border-2 border-dashed border-ink/40 p-4 text-sm text-ink/70">
                      Nimic programat și nicio oră deschisă pe site.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {elemente.map((x) => (
                        <li
                          key={x.tip === "liber" ? x.s.id : x.tip === "blocare" ? x.b.id : x.p.id}
                        >
                          {x.tip === "programare" && (
                            <RandProgramare
                              p={x.p}
                              apasa={() => setDeschis({ tip: "detalii", p: x.p })}
                            />
                          )}
                          {x.tip === "liber" && (
                            <RandLiber
                              s={x.s}
                              apasa={() =>
                                setDeschis({
                                  tip: "adauga",
                                  prefill: {
                                    data: x.s.data,
                                    ora: x.s.ora,
                                    durata: x.s.durata,
                                  },
                                })
                              }
                            />
                          )}
                          {x.tip === "blocare" && (
                            <button
                              type="button"
                              onClick={() => setDeschis({ tip: "blocare", b: x.b })}
                              className="flex w-full gap-3 border-2 border-ink bg-ink/10 p-3 text-left"
                            >
                              <span className="w-24 shrink-0 font-bold">
                                {Date.parse(x.b.inceput) <= x.de &&
                                Date.parse(x.b.sfarsit) >= x.pana
                                  ? "Toată ziua"
                                  : ore(x.b)}
                              </span>
                              <span>Blocat{x.b.motiv && `: ${x.b.motiv}`}</span>
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
        <Notificari />
        <button
          type="button"
          className="mt-6 py-2 text-sm underline underline-offset-2"
          onClick={() =>
            void iesire().then(() => {
              client.removeQueries({ queryKey: ["agenda"] });
              iesit();
            })
          }
        >
          Ieși din aplicație
        </button>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-3xl grid-cols-[auto_auto_1fr] gap-2 p-3">
          <button type="button" className={`${butonCls} px-3`} onClick={orele}>
            Orele mele
          </button>
          <button
            type="button"
            className={`${butonCls} px-3`}
            onClick={() => setDeschis({ tip: "blocheaza" })}
          >
            Blochează
          </button>
          <button
            type="button"
            className={`${butonTareCls} px-2`}
            onClick={() => setDeschis({ tip: "adauga", prefill: { data } })}
          >
            + Programare
          </button>
        </div>
      </div>

      {deschis?.tip === "detalii" && (
        <Panou titlu={deschis.p.nume} inchide={() => setDeschis(null)}>
          <Detalii
            p={deschis.p}
            ocupat={ocupat}
            modifica={() => setDeschis({ tip: "modifica", p: deschis.p })}
            anuleaza={() =>
              deschis.p.status === "in_asteptare"
                ? schimbaIn(deschis.p, "refuzata", `Ai refuzat cererea de la ${deschis.p.nume}.`)
                : schimbaIn(deschis.p, "anulata", `Ai anulat: ${deschis.p.nume}. Ora e liberă.`)
            }
            confirma={() => schimbaIn(deschis.p, "confirmata", `Ai confirmat: ${deschis.p.nume}.`)}
            sterge={() =>
              void executa(async () => {
                await stergeProgramare({ data: { id: deschis.p.id } });
                return { text: "Programarea și datele clientei au fost șterse." };
              })
            }
          />
        </Panou>
      )}
      {deschis?.tip === "blocare" && (
        <Panou titlu="Timp blocat" inchide={() => setDeschis(null)}>
          <p>
            De <strong>{cand(deschis.b.inceput)}</strong>
            <br />
            până <strong>{cand(deschis.b.sfarsit)}</strong>
          </p>
          {deschis.b.motiv && <p className="mt-2">{deschis.b.motiv}</p>}
          <button
            type="button"
            disabled={ocupat}
            className={`${butonTareCls} mt-4 w-full`}
            onClick={() =>
              void executa(async () => {
                await stergeBlocare({ data: { id: deschis.b.id } });
                return { text: "Am deblocat. Orele apar din nou pe site." };
              })
            }
          >
            Deblochează
          </button>
        </Panou>
      )}
      {(deschis?.tip === "adauga" || deschis?.tip === "modifica") && (
        <FormularProgramare
          existenta={deschis.tip === "modifica" ? deschis.p : undefined}
          prefill={deschis.tip === "adauga" ? deschis.prefill : { data }}
          inchide={() => setDeschis(null)}
          salvat={(d) => {
            setDeschis(null);
            setData(d);
            setAnunt({ text: "Salvat." });
            void reincarca();
          }}
        />
      )}
      {deschis?.tip === "blocheaza" && (
        <FormularBlocare
          prefill={{ data }}
          inchide={() => setDeschis(null)}
          salvat={(d, ramase) => {
            setDeschis(null);
            setData(d);
            setAnunt({
              text:
                ramase === 0
                  ? "Am blocat."
                  : ramase === 1
                    ? "Am blocat. Atenție: ai deja o programare în perioada asta, care rămâne."
                    : `Am blocat. Atenție: ai deja ${ramase} programări în perioada asta, care rămân.`,
            });
            void reincarca();
          }}
        />
      )}
    </div>
  );
}

function RandProgramare({ p, apasa }: { p: Programare; apasa: () => void }) {
  const asteapta = p.status === "in_asteptare";
  return (
    <button
      type="button"
      onClick={apasa}
      className={`flex w-full gap-3 border-2 border-ink p-3 text-left shadow-[3px_3px_0_0_var(--color-ink)] ${asteapta ? "bg-mustard" : "bg-paper"}`}
    >
      <span className="w-24 shrink-0 font-bold">{ore(p)}</span>
      <span className="min-w-0">
        <span className="block truncate font-bold">{p.nume}</span>
        <span className="block text-sm text-ink/75">
          {asteapta
            ? "Așteaptă confirmarea ta"
            : [p.serviciu, p.pret !== null && `${p.pret} lei`].filter(Boolean).join(" · ")}
        </span>
      </span>
    </button>
  );
}

function RandLiber({ s, apasa }: { s: Slot & { durata: number }; apasa: () => void }) {
  return (
    <button
      type="button"
      onClick={apasa}
      className="flex w-full gap-3 border-2 border-dashed border-ink/50 p-3 text-left text-ink/70 hover:bg-paper"
    >
      <span className="w-24 shrink-0">
        {s.ora}–{s.sfarsit}
      </span>
      <span>
        Liber pe site
        {s.durata < PROGRAMARI.durataSlotMinute && ", doar semipermanent"}
      </span>
    </button>
  );
}

function Contact({ p, tip }: { p: Programare; tip: TipMesaj }) {
  const wa = linkWhatsapp(p, tip);
  if (!p.telefon) return null;
  return (
    <>
      <a href={`tel:${p.telefon}`} className={butonCls}>
        Sună
      </a>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className={butonCls}>
          WhatsApp
        </a>
      )}
    </>
  );
}

function Detalii({
  p,
  ocupat,
  modifica,
  anuleaza,
  confirma,
  sterge,
}: {
  p: Programare;
  ocupat: boolean;
  modifica: () => void;
  anuleaza: () => void;
  confirma: () => void;
  sterge: () => void;
}) {
  const asteapta = p.status === "in_asteptare";
  return (
    <>
      <p className="text-lg font-bold">
        <span className="inline-block first-letter:uppercase">
          {formateazaZi(dataLocala(new Date(p.inceput)))}
        </span>
        , {ore(p)}
      </p>
      {(p.serviciu || p.pret !== null) && (
        <p>{[p.serviciu, p.pret !== null && `${p.pret} lei`].filter(Boolean).join(" · ")}</p>
      )}
      {p.telefon && <p>{p.telefon}</p>}
      {p.observatii && (
        <p className="mt-3 whitespace-pre-line border-l-4 border-ink pl-3">{p.observatii}</p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2">
        {asteapta && (
          <button
            type="button"
            disabled={ocupat}
            className={`${butonTareCls} col-span-2`}
            onClick={confirma}
          >
            Confirmă
          </button>
        )}
        <Contact p={p} tip={asteapta ? "discutie" : "programata"} />
        <button type="button" className={butonCls} onClick={modifica}>
          Modifică
        </button>
        <ButonSigur
          text={asteapta ? "Refuză" : "Anulează"}
          intrebare="Ora se eliberează pe site. Clienta nu e anunțată automat."
          apasa={anuleaza}
          ocupat={ocupat}
        />
        <ButonSigur
          text="Șterge datele"
          intrebare="Programarea și datele clientei dispar definitiv."
          apasa={sterge}
          ocupat={ocupat}
        />
      </div>
    </>
  );
}
