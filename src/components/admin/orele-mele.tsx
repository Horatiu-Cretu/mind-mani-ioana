import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ApasareReact,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PROGRAMARI } from "@/config/programari";
import { iaAgenda, iaProgram, salveazaOrele } from "@/lib/admin.functions";
import { adaugaPachet, egale, incape, MINIM, ordoneaza } from "@/lib/orar";
import {
  adaugaZile,
  dataLocala,
  formateazaZi,
  minute,
  momentLocal,
  oraDinMinute,
  ziSaptamana,
  type Bloc,
} from "@/lib/sloturi";
import { butonCls, butonTareCls, Camp, campCls, Panou } from "./piese";

// Calendarul în care Ioana își aranjează orele deschise pe site. Totul rămâne ciornă până apasă
// „Salvează”. Orice se poate face trăgând se poate face și din atingeri, pentru cine nu poate trage.

const DE_LA = 7 * 60;
const PANA_LA = 23 * 60;
const INTINDERE = PANA_LA - DE_LA;
const PAS = 30;
const LUNG = PROGRAMARI.durataSlotMinute;
// Sub atâția pixeli e o atingere, nu o tragere
const PRAG = 6;
const INALTIME_GUNOI = 84;

const ZILE = ["Duminică", "Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă"];
const ZILE_SCURT = ["D", "L", "Ma", "Mi", "J", "V", "S"];

const h = (ora: number, durata = LUNG): Bloc => ({ de: ora * 60, pana: ora * 60 + durata });
type Pachet = { nume: string; blocuri: Bloc[]; liber?: boolean };
const PACHETE: Pachet[] = [
  { nume: "Slot 3 h", blocuri: [h(0)], liber: true },
  { nume: "Slot 1½ h", blocuri: [h(0, MINIM)], liber: true },
  { nume: "Dimineața", blocuri: [h(9), h(12)] },
  { nume: "După-amiaza", blocuri: [h(15), h(18)] },
  { nume: "Toată ziua", blocuri: [h(9), h(12), h(15), h(18)] },
];

type Ciorna = Record<string, Bloc[] | null>;
type Sursa =
  | { tip: "muta"; cheie: string; bloc: Bloc; prins: number }
  | { tip: "de" | "pana"; cheie: string; bloc: Bloc }
  | { tip: "pachet"; pachet: Pachet }
  | { tip: "zi"; cheie: string };
type Tinta = { cheie: string; blocuri: Bloc[]; bun: boolean } | "gunoi" | null;

const text = (b: Bloc) => `${oraDinMinute(b.de)}–${oraDinMinute(b.pana)}`;
const rotunjeste = (m: number) => Math.round(m / PAS) * PAS;
const intre = (m: number, a: number, b: number) => Math.min(Math.max(m, a), b);
const loc = (b: Bloc) => ({
  top: `${((Math.max(b.de, DE_LA) - DE_LA) / INTINDERE) * 100}%`,
  height: `${((Math.min(b.pana, PANA_LA) - Math.max(b.de, DE_LA)) / INTINDERE) * 100}%`,
});

function ceIncape(b: Bloc) {
  const lungi = Math.floor((b.pana - b.de) / LUNG);
  const scurte = Math.floor((b.pana - b.de) / MINIM);
  const s = `${scurte} ${scurte === 1 ? "semipermanent" : "semipermanente"}`;
  if (!lungi) return `Încape ${s}. Pentru celelalte servicii e nevoie de 3 ore.`;
  return `Încape ${lungi === 1 ? "o programare" : `${lungi} programări`} de 3 ore sau ${s}.`;
}

export function OreleMele({ inapoi, iesit }: { inapoi: () => void; iesit: () => void }) {
  const azi = dataLocala(new Date());
  const [mod, setMod] = useState<"mereu" | "saptamana">("mereu");
  const [start, setStart] = useState(() => adaugaZile(azi, -((ziSaptamana(azi) + 6) % 7)));
  const [ciorna, setCiorna] = useState<Ciorna>({});
  const [istoric, setIstoric] = useState<Ciorna[]>([]);
  const [ales, setAles] = useState<{ cheie: string; bloc: Bloc } | null>(null);
  const [ziAleasa, setZiAleasa] = useState<string | null>(null);
  const [armat, setArmat] = useState<Pachet | null>(null);
  const [tras, setTras] = useState<{ sursa: Sursa; tinta: Tinta } | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [ocupat, setOcupat] = useState(false);
  const [pleaca, setPleaca] = useState(false);
  const grila = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mesaj) return;
    const t = setTimeout(() => setMesaj(""), 5000);
    return () => clearTimeout(t);
  }, [mesaj]);
  const client = useQueryClient();

  const { data: program, error } = useQuery({
    queryKey: ["program"],
    queryFn: () => iaProgram(),
    retry: (n, e) => !e.message.includes("NEAUTENTIFICAT") && n < 2,
  });
  const { data: agenda } = useQuery({
    queryKey: ["agenda", start],
    queryFn: () => iaAgenda({ data: { de: start, pana: adaugaZile(start, 6) } }),
    enabled: mod === "saptamana",
  });
  useEffect(() => {
    if (error?.message.includes("NEAUTENTIFICAT")) iesit();
  }, [error, iesit]);

  // Cele 7 coloane: „z1”…„z0” pentru programul obișnuit sau datele săptămânii alese
  const coloane = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) =>
        mod === "mereu" ? `z${(i + 1) % 7}` : adaugaZile(start, i),
      ),
    [mod, start],
  );

  const obisnuit = useCallback(
    (cheie: string): Bloc[] => {
      const z = cheie.startsWith("z") ? Number(cheie[1]) : ziSaptamana(cheie);
      return ciorna[`z${z}`] ?? program?.saptamanal[z] ?? [];
    },
    [ciorna, program],
  );
  const blocuri = useCallback(
    (cheie: string): Bloc[] => {
      if (cheie.startsWith("z")) return obisnuit(cheie);
      if (cheie in ciorna) return ciorna[cheie] ?? obisnuit(cheie);
      return program?.zile[cheie] ?? obisnuit(cheie);
    },
    [ciorna, obisnuit, program],
  );
  const eSpeciala = (cheie: string) =>
    !cheie.startsWith("z") && !egale(blocuri(cheie), obisnuit(cheie));
  const trecuta = (cheie: string) => !cheie.startsWith("z") && cheie < azi;
  const numeZi = (cheie: string) =>
    cheie.startsWith("z") ? (ZILE[Number(cheie[1])] ?? "") : formateazaZi(cheie);

  // Doar ce diferă cu adevărat de ce e salvat: o mutare dusă înapoi nu mai cere salvare
  const schimbari = useMemo(() => {
    if (!program) return [];
    return Object.entries(ciorna).filter(([cheie, noi]) => {
      if (cheie.startsWith("z"))
        return !egale(noi ?? [], program.saptamanal[Number(cheie[1])] ?? []);
      const salvate = program.zile[cheie];
      return noi === null ? salvate !== undefined : !salvate || !egale(noi, salvate);
    });
  }, [ciorna, program]);

  function pune(modificari: Ciorna) {
    setIstoric((i) => [...i.slice(-49), ciorna]);
    const noua = { ...ciorna };
    for (const [cheie, b] of Object.entries(modificari)) {
      // O dată identică cu programul obișnuit nu are de ce să fie ținută separat
      const reset = !cheie.startsWith("z") && (b === null || egale(b, obisnuit(cheie)));
      noua[cheie] = reset ? null : ordoneaza(b ?? []);
    }
    setCiorna(noua);
    setMesaj("");
  }

  function aplicaPachet(cheie: string, p: Pachet) {
    if (trecuta(cheie)) return;
    const r = adaugaPachet(blocuri(cheie), p.blocuri);
    if (r.adaugate) pune({ [cheie]: r.zi });
    const sarite = p.blocuri.length - r.adaugate;
    if (sarite)
      setMesaj(
        r.adaugate
          ? `Am adăugat ${r.adaugate} din ${p.blocuri.length}: restul se suprapuneau cu orele existente.`
          : `${numeZi(cheie)} are deja ore în intervalul ăsta.`,
      );
  }

  // Slotul de durata cerută cât mai aproape de locul atins, dacă încape
  function slotLa(cheie: string, minut: number, durata: number): Bloc | null {
    const de = intre(rotunjeste(minut - durata / 2), DE_LA, PANA_LA - durata);
    for (const d of [0, -PAS, PAS, -2 * PAS, 2 * PAS]) {
      const b = { de: de + d, pana: de + d + durata };
      if (b.de >= DE_LA && b.pana <= PANA_LA && incape(b, blocuri(cheie))) return b;
    }
    return null;
  }

  function atingeGol(cheie: string, clientY: number) {
    if (trecuta(cheie) || !grila.current) return;
    if (armat && !armat.liber) return aplicaPachet(cheie, armat);
    const r = grila.current.getBoundingClientRect();
    const minut = DE_LA + ((clientY - r.top) / r.height) * INTINDERE;
    const cerut = armat?.blocuri[0];
    const bloc = cerut
      ? slotLa(cheie, minut, cerut.pana - cerut.de)
      : (slotLa(cheie, minut, LUNG) ?? slotLa(cheie, minut, MINIM));
    if (!bloc) return setMesaj("Aici nu mai încape un slot. Mută sau scurtează unul vecin.");
    pune({ [cheie]: [...blocuri(cheie), bloc] });
  }

  // ---------- Tragerea ----------

  function calculeaza(sursa: Sursa, x: number, y: number): Tinta {
    if (sursa.tip === "muta" && y > window.innerHeight - INALTIME_GUNOI) return "gunoi";
    const r = grila.current?.getBoundingClientRect();
    if (!r) return null;
    const minut = DE_LA + ((y - r.top) / r.height) * INTINDERE;

    if (sursa.tip === "de" || sursa.tip === "pana") {
      const b = sursa.bloc;
      const nou =
        sursa.tip === "de"
          ? { de: intre(rotunjeste(minut), DE_LA, b.pana - MINIM), pana: b.pana }
          : { de: b.de, pana: intre(rotunjeste(minut), b.de + MINIM, PANA_LA) };
      const vecini = blocuri(sursa.cheie).filter((v) => v.de !== b.de);
      return { cheie: sursa.cheie, blocuri: [nou], bun: incape(nou, vecini) };
    }

    const coloana = Math.floor(((x - r.left) / r.width) * 7);
    const cheie = coloane[coloana];
    // Numele zilei, de deasupra grilei, ține și el de coloană
    if (!cheie || y < r.top - 70 || y > r.bottom + 30) return null;
    const bunaZi = !trecuta(cheie);

    if (sursa.tip === "zi")
      return {
        cheie,
        blocuri: blocuri(sursa.cheie),
        bun: bunaZi && cheie !== sursa.cheie,
      };
    if (sursa.tip === "pachet" && !sursa.pachet.liber) {
      const existente = blocuri(cheie);
      const noi = sursa.pachet.blocuri.filter((b) => incape(b, existente));
      return { cheie, blocuri: noi, bun: bunaZi && noi.length > 0 };
    }
    const model =
      sursa.tip === "muta"
        ? sursa.bloc
        : sursa.tip === "pachet"
          ? sursa.pachet.blocuri[0]
          : undefined;
    if (!model) return null;
    const durata = model.pana - model.de;
    const prins = sursa.tip === "muta" ? sursa.prins : durata / 2;
    const de = intre(rotunjeste(minut - prins), DE_LA, PANA_LA - durata);
    const nou = { de, pana: de + durata };
    const vecini = blocuri(cheie).filter(
      (v) => !(sursa.tip === "muta" && sursa.cheie === cheie && v.de === sursa.bloc.de),
    );
    return { cheie, blocuri: [nou], bun: bunaZi && incape(nou, vecini) };
  }

  function lasa(sursa: Sursa, tinta: Tinta) {
    if (tinta === "gunoi") {
      if (sursa.tip === "muta")
        pune({ [sursa.cheie]: blocuri(sursa.cheie).filter((b) => b.de !== sursa.bloc.de) });
      return;
    }
    if (!tinta) return;
    if (!tinta.bun) {
      if (sursa.tip !== "zi" || tinta.cheie !== sursa.cheie)
        setMesaj(
          trecuta(tinta.cheie)
            ? "Ziua asta a trecut."
            : sursa.tip === "pachet" && !sursa.pachet.liber
              ? `${numeZi(tinta.cheie)} are deja ore în intervalul ăsta.`
              : "Acolo se suprapune cu alt slot, așa că nu l-am pus.",
        );
      return;
    }
    if (sursa.tip === "zi") return pune({ [tinta.cheie]: tinta.blocuri });
    if (sursa.tip === "pachet" && !sursa.pachet.liber)
      return aplicaPachet(tinta.cheie, sursa.pachet);
    if (sursa.tip === "pachet")
      return pune({ [tinta.cheie]: [...blocuri(tinta.cheie), ...tinta.blocuri] });
    const ramase = blocuri(sursa.cheie).filter((b) => b.de !== sursa.bloc.de);
    if (sursa.cheie === tinta.cheie) pune({ [sursa.cheie]: [...ramase, ...tinta.blocuri] });
    else
      pune({
        [sursa.cheie]: ramase,
        [tinta.cheie]: [...blocuri(tinta.cheie), ...tinta.blocuri],
      });
  }

  // Ascultătorii de pe window trebuie să vadă mereu starea de acum, nu pe cea din clipa apăsării
  const actual = useRef({ calculeaza, lasa });
  useEffect(() => {
    actual.current = { calculeaza, lasa };
  });
  const opresteTragerea = useRef<(() => void) | null>(null);
  useEffect(() => () => opresteTragerea.current?.(), []);
  // După o tragere browserul mai trimite un click; nu trebuie să adauge un slot sub deget
  const ultimaTragere = useRef(0);
  const dupaTragere = () => Date.now() - ultimaTragere.current < 350;

  function apasa(e: ApasareReact, sursa: Sursa) {
    if (e.button !== 0 || !e.isPrimary || opresteTragerea.current) return;
    e.stopPropagation();
    const id = e.pointerId;
    const [x0, y0] = [e.clientX, e.clientY];
    let [x, y] = [x0, y0];
    let pornit = false;
    let cadru = 0;

    const arata = () => setTras({ sursa, tinta: actual.current.calculeaza(sursa, x, y) });
    // Pe telefoane mici grila nu încape toată: lângă margini pagina se derulează singură
    const deruleaza = () => {
      const jos = window.innerHeight - INALTIME_GUNOI;
      const viteza = y < 90 ? -7 : y > jos - 45 && y <= jos ? 7 : 0;
      if (viteza) {
        window.scrollBy(0, viteza);
        arata();
      }
      cadru = requestAnimationFrame(deruleaza);
    };
    const misca = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      [x, y] = [ev.clientX, ev.clientY];
      if (!pornit) {
        if (Math.hypot(x - x0, y - y0) < PRAG) return;
        pornit = true;
        setArmat(null);
        setMesaj("");
        cadru = requestAnimationFrame(deruleaza);
      }
      ev.preventDefault();
      arata();
    };
    const gata = () => {
      cancelAnimationFrame(cadru);
      window.removeEventListener("pointermove", misca);
      window.removeEventListener("pointerup", sus);
      window.removeEventListener("pointercancel", anulat);
      window.removeEventListener("keydown", tasta);
      opresteTragerea.current = null;
      if (pornit) ultimaTragere.current = Date.now();
      setTras(null);
    };
    const sus = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      const tinta = pornit ? actual.current.calculeaza(sursa, ev.clientX, ev.clientY) : null;
      gata();
      if (pornit) actual.current.lasa(sursa, tinta);
    };
    const anulat = (ev: PointerEvent) => ev.pointerId === id && gata();
    const tasta = (ev: KeyboardEvent) => ev.key === "Escape" && gata();
    window.addEventListener("pointermove", misca, { passive: false });
    window.addEventListener("pointerup", sus);
    window.addEventListener("pointercancel", anulat);
    window.addEventListener("keydown", tasta);
    opresteTragerea.current = gata;
  }

  async function salveaza() {
    setOcupat(true);
    setMesaj("");
    try {
      await salveazaOrele({ data: schimbari.map(([cheie, b]) => ({ cheie, blocuri: b })) });
      await client.invalidateQueries({ queryKey: ["program"] });
      void client.invalidateQueries({ queryKey: ["agenda"] });
      setCiorna({});
      setIstoric([]);
      setMesaj("Salvat. Site-ul arată deja orele noi.");
      return true;
    } catch (e) {
      if (e instanceof Error && e.message.includes("NEAUTENTIFICAT")) iesit();
      else setMesaj("Nu s-a salvat. Verifică internetul și încearcă din nou.");
      return false;
    } finally {
      setOcupat(false);
    }
  }

  // Programările deja făcute și timpul blocat, ca reper în săptămâna aleasă
  function repere(cheie: string) {
    if (mod !== "saptamana" || !agenda) return { programari: [], blocari: [] };
    const zero = momentLocal(cheie, "00:00").getTime();
    const spre = (x: { inceput: string; sfarsit: string }): Bloc => ({
      de: Math.round((Date.parse(x.inceput) - zero) / 60_000),
      pana: Math.round((Date.parse(x.sfarsit) - zero) / 60_000),
    });
    const inZi = (b: Bloc) => b.pana > DE_LA && b.de < PANA_LA;
    return {
      programari: agenda.programari.map(spre).filter(inZi),
      blocari: agenda.blocari.map(spre).filter(inZi),
    };
  }

  const tinta = tras?.tinta;
  const eticheta =
    tinta === "gunoi"
      ? "Dă drumul ca să ștergi"
      : tinta
        ? `${numeZi(tinta.cheie)}, ${tinta.blocuri.map(text).join(", ") || "fără ore"}${tinta.bun ? "" : " · nu încape"}`
        : "";
  const nescrise = schimbari.length;

  return (
    <div className="min-h-dvh select-none bg-cream pb-28 font-body text-ink [-webkit-touch-callout:none]">
      <header className="sticky top-0 z-30 border-b-4 border-ink bg-cream pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5">
          <button
            type="button"
            className="-ml-1 min-h-11 px-2 font-bold"
            onClick={() => (nescrise ? setPleaca(true) : inapoi())}
          >
            ‹ Înapoi
          </button>
          <h1 className="font-display text-xl uppercase">Orele mele</h1>
          <button
            type="button"
            disabled={!istoric.length}
            className="-mr-1 min-h-11 px-2 text-sm font-bold underline underline-offset-2 disabled:opacity-30"
            onClick={() => {
              setCiorna(istoric.at(-1) ?? {});
              setIstoric((i) => i.slice(0, -1));
              setMesaj("");
            }}
          >
            Anulează pasul
          </button>
        </div>
      </header>
      {tras && (
        // Sus, fiindcă degetul acoperă exact locul unde cade slotul
        <p
          aria-hidden="true"
          className={`pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 mx-auto max-w-md border-2 border-ink px-3 py-2.5 text-center font-bold ${
            tinta && tinta !== "gunoi" && tinta.bun ? "bg-mustard" : "bg-vermilion text-cream"
          } ${eticheta ? "" : "invisible"}`}
        >
          <span className="first-letter:uppercase">{eticheta}</span>
        </p>
      )}

      <main className="mx-auto max-w-4xl px-2 py-3 sm:px-4">
        <div className="flex border-2 border-ink" role="group" aria-label="Ce modific">
          {(
            [
              ["mereu", "În fiecare săptămână"],
              ["saptamana", "O singură săptămână"],
            ] as const
          ).map(([v, t]) => (
            <button
              key={v}
              type="button"
              aria-pressed={mod === v}
              onClick={() => setMod(v)}
              className={`min-h-11 flex-1 px-2 text-sm font-bold ${mod === v ? "bg-ink text-cream" : "bg-paper"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {mod === "saptamana" && (
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Săptămâna dinainte"
              disabled={start <= azi}
              onClick={() => setStart(adaugaZile(start, -7))}
              className="grid size-11 place-items-center text-xl font-bold disabled:opacity-25"
            >
              ‹
            </button>
            <p className="text-sm font-bold">
              {formateazaZi(start).replace(/^\S+ /, "")} –{" "}
              {formateazaZi(adaugaZile(start, 6)).replace(/^\S+ /, "")}
            </p>
            <button
              type="button"
              aria-label="Săptămâna următoare"
              onClick={() => setStart(adaugaZile(start, 7))}
              className="grid size-11 place-items-center text-xl font-bold"
            >
              ›
            </button>
          </div>
        )}

        <p className="mt-3 text-sm">
          {armat
            ? `Atinge ziua în care pui „${armat.nume}”.`
            : "Trage un pachet pe o zi sau atinge-l, apoi atinge ziua."}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PACHETE.map((p) => (
            <button
              key={p.nume}
              type="button"
              aria-pressed={armat === p}
              onPointerDown={(e) => apasa(e, { tip: "pachet", pachet: p })}
              onClick={() => !dupaTragere() && setArmat(armat === p ? null : p)}
              onContextMenu={(e) => e.preventDefault()}
              className={`min-h-11 cursor-grab touch-none border-2 border-ink px-3 text-sm font-bold shadow-[2px_2px_0_0_var(--color-ink)] ${armat === p ? "bg-ink text-cream" : "bg-mustard"}`}
            >
              {p.nume}
            </button>
          ))}
        </div>

        {!program ? (
          <p className="py-16 text-center text-ink/60">
            {error ? "Nu pot încărca orele. Verifică internetul." : "Se încarcă…"}
          </p>
        ) : (
          <div className="mt-3 flex">
            <div
              className="relative mt-12 h-[512px] w-7 shrink-0 text-[11px] sm:w-10"
              aria-hidden="true"
            >
              {Array.from({ length: INTINDERE / 60 / 2 + 1 }, (_, i) => (
                <span
                  key={i}
                  className="absolute right-1 -translate-y-1/2 text-ink/70"
                  style={{ top: `${((i * 120) / INTINDERE) * 100}%` }}
                >
                  {DE_LA / 60 + i * 2}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="grid h-12 grid-cols-7">
                {coloane.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`${numeZi(c)}: copiază sau golește`}
                    disabled={trecuta(c)}
                    onPointerDown={(e) => apasa(e, { tip: "zi", cheie: c })}
                    onClick={() => {
                      if (dupaTragere()) return;
                      if (armat && !armat.liber) aplicaPachet(c, armat);
                      else setZiAleasa(c);
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative flex touch-none cursor-grab flex-col items-center justify-center text-xs disabled:opacity-35 ${c === azi ? "bg-mustard" : ""}`}
                  >
                    <span className="font-bold">
                      {ZILE_SCURT[c.startsWith("z") ? Number(c[1]) : ziSaptamana(c)]}
                    </span>
                    {!c.startsWith("z") && (
                      <span className="font-display text-base leading-tight">
                        {Number(c.slice(8))}
                      </span>
                    )}
                    {eSpeciala(c) && (
                      <span
                        title="Diferit de programul obișnuit"
                        className="absolute bottom-0 h-1 w-6 bg-cobalt"
                      />
                    )}
                  </button>
                ))}
              </div>
              <div
                ref={grila}
                data-testid="grila"
                className="relative grid h-[512px] grid-cols-7 border-2 border-ink bg-paper"
              >
                {/* Linii la fiecare oră */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  {Array.from({ length: INTINDERE / 60 - 1 }, (_, i) => (
                    <div
                      key={i}
                      className={`absolute inset-x-0 border-t ${i % 2 ? "border-ink/25" : "border-ink/10"}`}
                      style={{ top: `${(((i + 1) * 60) / INTINDERE) * 100}%` }}
                    />
                  ))}
                </div>
                {coloane.map((c) => {
                  const r = repere(c);
                  const aici = tinta && tinta !== "gunoi" && tinta.cheie === c ? tinta : null;
                  return (
                    <div
                      key={c}
                      data-zi={c}
                      onClick={(e) => !dupaTragere() && atingeGol(c, e.clientY)}
                      className={`relative border-l border-ink/30 first:border-l-0 ${trecuta(c) ? "bg-ink/10" : "cursor-copy"} ${aici ? (aici.bun ? "bg-mustard/50" : "bg-vermilion/20") : ""}`}
                    >
                      {r.blocari.map((b, i) => (
                        <div
                          key={`b${i}`}
                          title="Timp blocat"
                          style={loc(b)}
                          className="pointer-events-none absolute inset-x-0 z-10 bg-ink/25"
                        />
                      ))}
                      {blocuri(c).map((b) => {
                        const mutat =
                          tras &&
                          "cheie" in tras.sursa &&
                          tras.sursa.tip !== "zi" &&
                          tras.sursa.cheie === c &&
                          tras.sursa.bloc.de === b.de;
                        return (
                          <div
                            key={b.de}
                            style={loc(b)}
                            className={`absolute inset-x-0.5 ${mutat ? "opacity-30" : ""}`}
                          >
                            <button
                              type="button"
                              aria-label={`${numeZi(c)}, ${text(b)}: modifică`}
                              disabled={trecuta(c)}
                              onPointerDown={(e) => {
                                const g = grila.current?.getBoundingClientRect();
                                if (!g) return;
                                const m = DE_LA + ((e.clientY - g.top) / g.height) * INTINDERE;
                                apasa(e, { tip: "muta", cheie: c, bloc: b, prins: m - b.de });
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!dupaTragere()) setAles({ cheie: c, bloc: b });
                              }}
                              onContextMenu={(e) => e.preventDefault()}
                              className="flex size-full touch-none cursor-grab flex-col items-center justify-center overflow-hidden border-2 border-ink bg-cobalt text-[11px] font-bold leading-tight text-cream disabled:opacity-40 sm:text-sm"
                            >
                              <span>{oraDinMinute(b.de)}</span>
                              <span>{oraDinMinute(b.pana)}</span>
                            </button>
                            {!trecuta(c) &&
                              (["de", "pana"] as const).map((m) => (
                                <span
                                  key={m}
                                  aria-hidden="true"
                                  data-maner={m}
                                  onPointerDown={(e) => apasa(e, { tip: m, cheie: c, bloc: b })}
                                  onClick={(e) => e.stopPropagation()}
                                  className={`absolute inset-x-0 flex h-3 touch-none cursor-ns-resize justify-center ${m === "de" ? "top-0 items-start pt-1" : "bottom-0 items-end pb-1"}`}
                                >
                                  <span className="h-0.5 w-4 bg-cream/80" />
                                </span>
                              ))}
                          </div>
                        );
                      })}
                      {r.programari.map((b, i) => (
                        <div
                          key={`p${i}`}
                          title={`Programare: ${text(b)}`}
                          style={loc(b)}
                          className="pointer-events-none absolute left-0 z-10 w-1.5 bg-mustard outline outline-1 outline-ink"
                        />
                      ))}
                      {aici?.blocuri.map((b) => (
                        <div
                          key={`t${b.de}`}
                          data-testid="umbra"
                          style={loc(b)}
                          className={`pointer-events-none absolute inset-x-0.5 z-20 border-2 border-dashed border-ink ${aici.bun ? "bg-mustard" : "bg-vermilion/60"}`}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        <p className="mt-3 text-sm leading-relaxed text-ink/75">
          {mod === "mereu"
            ? "Se repetă în fiecare săptămână. Atinge un loc gol ca să adaugi, trage de margini ca să lungești sau scurtezi. Trage numele unei zile peste alta ca să copiezi orele."
            : "Schimbă doar săptămâna asta. Bara galbenă e o programare deja făcută; rămâne chiar dacă ștergi slotul. Zilele subliniate diferă de programul obișnuit."}
        </p>
      </main>

      {mesaj && !tras && (
        // Plutește peste pagină: dacă ar împinge calendarul, slotul tras ar cădea la altă oră
        <p
          role="status"
          className="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-30 mx-auto max-w-md border-2 border-ink bg-mustard p-3 text-center text-sm font-bold shadow-[3px_3px_0_0_var(--color-ink)]"
        >
          {mesaj}
        </p>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
        {tras?.sursa.tip === "muta" ? (
          <div
            className={`grid h-[72px] place-items-center font-bold ${tinta === "gunoi" ? "bg-vermilion text-cream" : "bg-paper"}`}
          >
            Trage aici ca să ștergi
          </div>
        ) : (
          <div className="mx-auto grid max-w-4xl grid-cols-[auto_1fr] gap-3 p-3">
            <button
              type="button"
              disabled={!nescrise || ocupat}
              className={butonCls}
              onClick={() => {
                setCiorna({});
                setIstoric([]);
                setMesaj("Am renunțat la modificări.");
              }}
            >
              Renunță
            </button>
            <button
              type="button"
              disabled={!nescrise || ocupat}
              className={butonTareCls}
              onClick={() => void salveaza()}
            >
              {ocupat
                ? "Se salvează…"
                : nescrise
                  ? `Salvează (${nescrise} ${nescrise === 1 ? "zi" : "zile"})`
                  : "Nimic de salvat"}
            </button>
          </div>
        )}
      </div>

      {ales && (
        <PanouSlot
          titlu={numeZi(ales.cheie)}
          bloc={ales.bloc}
          vecini={blocuri(ales.cheie).filter((b) => b.de !== ales.bloc.de)}
          inchide={() => setAles(null)}
          schimba={(nou) => {
            const vecini = blocuri(ales.cheie).filter((b) => b.de !== ales.bloc.de);
            pune({ [ales.cheie]: nou ? [...vecini, nou] : vecini });
            setAles(null);
          }}
        />
      )}
      {ziAleasa && (
        <PanouZi
          titlu={numeZi(ziAleasa)}
          blocuri={blocuri(ziAleasa)}
          altele={coloane
            .filter((c) => c !== ziAleasa && !trecuta(c))
            .map((c) => ({ cheie: c, nume: numeZi(c) }))}
          speciala={eSpeciala(ziAleasa)}
          inchide={() => setZiAleasa(null)}
          copiaza={(spre) => {
            pune(Object.fromEntries(spre.map((c) => [c, blocuri(ziAleasa)])));
            setZiAleasa(null);
          }}
          goleste={() => {
            pune({ [ziAleasa]: [] });
            setZiAleasa(null);
          }}
          revino={() => {
            pune({ [ziAleasa]: null });
            setZiAleasa(null);
          }}
        />
      )}
      {pleaca && (
        <Panou titlu="Ai modificări nesalvate" inchide={() => setPleaca(false)}>
          <p>Dacă ieși acum, orele de pe site rămân cum erau.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" className={butonCls} onClick={inapoi}>
              Ieși fără să salvezi
            </button>
            <button
              type="button"
              disabled={ocupat}
              className={butonTareCls}
              onClick={() => void salveaza().then((ok) => (ok ? inapoi() : setPleaca(false)))}
            >
              Salvează și ieși
            </button>
          </div>
        </Panou>
      )}
    </div>
  );
}

function PanouSlot({
  titlu,
  bloc,
  vecini,
  inchide,
  schimba,
}: {
  titlu: string;
  bloc: Bloc;
  vecini: Bloc[];
  inchide: () => void;
  schimba: (nou: Bloc | null) => void;
}) {
  const [de, setDe] = useState(oraDinMinute(bloc.de));
  const [pana, setPana] = useState(oraDinMinute(bloc.pana));
  const nou = { de: minute(de || "0:0"), pana: minute(pana || "0:0") };
  const eroare =
    nou.pana - nou.de < MINIM
      ? "Un slot trebuie să aibă cel puțin o oră și jumătate."
      : !incape(nou, vecini)
        ? "Se suprapune cu alt slot din ziua asta."
        : "";
  return (
    <Panou titlu={titlu} inchide={inchide}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!eroare) schimba(nou);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Camp eticheta="De la">
            <input
              type="time"
              required
              step={300}
              value={de}
              onChange={(e) => setDe(e.target.value)}
              className={campCls}
            />
          </Camp>
          <Camp eticheta="Până la">
            <input
              type="time"
              required
              step={300}
              value={pana}
              onChange={(e) => setPana(e.target.value)}
              className={campCls}
            />
          </Camp>
        </div>
        <p className={`mt-3 text-sm ${eroare ? "font-bold text-vermilion" : ""}`}>
          {eroare || ceIncape(nou)}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className={butonCls} onClick={() => schimba(null)}>
            Șterge slotul
          </button>
          <button type="submit" disabled={!!eroare} className={butonTareCls}>
            Gata
          </button>
        </div>
      </form>
    </Panou>
  );
}

function PanouZi({
  titlu,
  blocuri,
  altele,
  speciala,
  inchide,
  copiaza,
  goleste,
  revino,
}: {
  titlu: string;
  blocuri: Bloc[];
  altele: { cheie: string; nume: string }[];
  speciala: boolean;
  inchide: () => void;
  copiaza: (spre: string[]) => void;
  goleste: () => void;
  revino: () => void;
}) {
  const [spre, setSpre] = useState<string[]>([]);
  return (
    <Panou titlu={titlu} inchide={inchide}>
      <p>{blocuri.length ? ordoneaza(blocuri).map(text).join(", ") : "Nicio oră deschisă."}</p>
      <p className="mt-4 font-bold">Copiază orele astea în</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {altele.map((z) => {
          const bifat = spre.includes(z.cheie);
          return (
            <button
              key={z.cheie}
              type="button"
              aria-pressed={bifat}
              onClick={() =>
                setSpre(bifat ? spre.filter((c) => c !== z.cheie) : [...spre, z.cheie])
              }
              className={`min-h-11 border-2 border-ink px-2 text-sm ${bifat ? "bg-ink font-bold text-cream" : "bg-cream"}`}
            >
              {z.nume}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!spre.length}
        className={`${butonTareCls} mt-3 w-full`}
        onClick={() => copiaza(spre)}
      >
        {spre.length
          ? `Înlocuiește orele din ${spre.length === 1 ? "ziua aleasă" : `${spre.length} zile`}`
          : "Alege zilele"}
      </button>
      <div className="mt-4 grid gap-2 border-t-2 border-ink/30 pt-4 sm:grid-cols-2">
        <button type="button" disabled={!blocuri.length} className={butonCls} onClick={goleste}>
          Golește ziua
        </button>
        {speciala && (
          <button type="button" className={butonCls} onClick={revino}>
            Revino la programul obișnuit
          </button>
        )}
      </div>
    </Panou>
  );
}
