import { useState } from "react";
import { adaugaBlocare, salveazaProgramare } from "@/lib/admin.functions";
import type { Programare } from "@/lib/admin.server";
import { lungimi, niveluri, numeServiciu, pretServiciu } from "@/lib/preturi";
import { dataLocala, durataServiciu, oraLocala } from "@/lib/sloturi";
import { butonTareCls, Camp, campCls, Panou } from "./piese";

const DURATE = [30, 60, 90, 120, 150, 180, 210, 240, 300];
const durataText = (m: number) =>
  [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ");

export type Prefill = { data: string; ora?: string; durata?: number };

function Eroare({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="border-2 border-vermilion bg-cream p-3 text-sm font-bold">
      {text}
    </p>
  ) : null;
}

export function FormularProgramare({
  existenta,
  prefill,
  inchide,
  salvat,
}: {
  existenta?: Programare | undefined;
  prefill: Prefill;
  inchide: () => void;
  salvat: (data: string) => void;
}) {
  const e = existenta;
  const [data, setData] = useState(e ? dataLocala(new Date(e.inceput)) : prefill.data);
  const [ora, setOra] = useState(e ? oraLocala(new Date(e.inceput)) : (prefill.ora ?? ""));
  const [durata, setDurata] = useState(
    e
      ? Math.round((Date.parse(e.sfarsit) - Date.parse(e.inceput)) / 60_000)
      : (prefill.durata ?? 180),
  );
  const [nume, setNume] = useState(e?.nume ?? "");
  const [telefon, setTelefon] = useState(e?.telefon ?? "");
  const [nivel, setNivel] = useState("");
  const [lungime, setLungime] = useState("");
  const [serviciu, setServiciu] = useState(e?.serviciu ?? "");
  const [pret, setPret] = useState(e?.pret?.toString() ?? "");
  const [observatii, setObservatii] = useState(e?.observatii ?? "");
  const [ocupat, setOcupat] = useState(false);
  const [eroare, setEroare] = useState("");

  // Alegerea din listă completează singură serviciul, prețul și durata; toate rămân editabile
  function alegeServiciu(n: string, l: string) {
    setNivel(n);
    setLungime(l);
    if (!n || !l) return;
    setServiciu(numeServiciu(n, l));
    setPret(pretServiciu(n, l)?.toString() ?? "");
    setDurata(durataServiciu(l));
  }

  async function salveaza() {
    setOcupat(true);
    setEroare("");
    try {
      const r = await salveazaProgramare({
        data: {
          ...(e ? { id: e.id } : {}),
          data,
          ora,
          durata,
          nume,
          telefon,
          serviciu,
          observatii,
          ...(pret ? { pret: Number(pret) } : {}),
        },
      });
      if (r.ok) return salvat(data);
      setEroare(
        r.motiv === "ocupat"
          ? "Se suprapune cu altă programare. Alege altă oră sau o durată mai mică."
          : "Programarea a fost schimbată între timp. Închide și deschide-o din nou.",
      );
    } catch {
      setEroare("Nu s-a salvat. Verifică internetul și încearcă din nou.");
    } finally {
      setOcupat(false);
    }
  }

  return (
    <Panou titlu={e ? "Modifică programarea" : "Programare nouă"} inchide={inchide}>
      <form
        className="space-y-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          void salveaza();
        }}
      >
        <Camp eticheta="Nume">
          <input
            required
            maxLength={80}
            value={nume}
            onChange={(ev) => setNume(ev.target.value)}
            className={campCls}
          />
        </Camp>
        <Camp eticheta="Ziua">
          <input
            type="date"
            required
            value={data}
            onChange={(ev) => setData(ev.target.value)}
            className={campCls}
          />
        </Camp>
        <div className="grid grid-cols-2 gap-3">
          <Camp eticheta="Ora">
            <input
              type="time"
              required
              step={300}
              value={ora}
              onChange={(ev) => setOra(ev.target.value)}
              className={campCls}
            />
          </Camp>
          <Camp eticheta="Durata">
            <select
              value={durata}
              onChange={(ev) => setDurata(Number(ev.target.value))}
              className={campCls}
            >
              {[...new Set([...DURATE, durata])]
                .sort((a, b) => a - b)
                .map((m) => (
                  <option key={m} value={m}>
                    {durataText(m)}
                  </option>
                ))}
            </select>
          </Camp>
        </div>
        <Camp eticheta="Telefon (opțional)">
          <input
            type="tel"
            maxLength={20}
            value={telefon}
            onChange={(ev) => setTelefon(ev.target.value)}
            className={campCls}
            placeholder="07xxxxxxxx"
          />
        </Camp>
        <div className="grid grid-cols-2 gap-3">
          <Camp eticheta="Model">
            <select
              value={nivel}
              onChange={(ev) => alegeServiciu(ev.target.value, lungime)}
              className={campCls}
            >
              <option value="">Alege</option>
              {niveluri.map((n) => (
                <option key={n.nivel} value={n.nivel}>
                  {n.nivel} · {n.nume}
                </option>
              ))}
            </select>
          </Camp>
          <Camp eticheta="Lungime">
            <select
              value={lungime}
              onChange={(ev) => alegeServiciu(nivel, ev.target.value)}
              className={campCls}
            >
              <option value="">Alege</option>
              {lungimi.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Camp>
        </div>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Camp eticheta="Serviciu (opțional)">
            <input
              maxLength={120}
              value={serviciu}
              onChange={(ev) => setServiciu(ev.target.value)}
              className={campCls}
              placeholder="ex. Întreținere"
            />
          </Camp>
          <Camp eticheta="Preț, lei">
            <input
              inputMode="numeric"
              value={pret}
              onChange={(ev) => setPret(ev.target.value.replace(/\D/g, "").slice(0, 4))}
              className={campCls}
            />
          </Camp>
        </div>
        <Camp eticheta="Observații (opțional)">
          <textarea
            rows={2}
            maxLength={500}
            value={observatii}
            onChange={(ev) => setObservatii(ev.target.value)}
            className={campCls}
          />
        </Camp>
        <Eroare text={eroare} />
        <button type="submit" disabled={ocupat} className={`${butonTareCls} w-full`}>
          {ocupat ? "Se salvează…" : "Salvează"}
        </button>
      </form>
    </Panou>
  );
}

export function FormularBlocare({
  prefill,
  inchide,
  salvat,
}: {
  prefill: Prefill;
  inchide: () => void;
  salvat: (data: string, ramase: number) => void;
}) {
  const [de, setDe] = useState(prefill.data);
  const [pana, setPana] = useState(prefill.data);
  const [toataZiua, setToataZiua] = useState(true);
  const [oraDe, setOraDe] = useState("09:00");
  const [oraPana, setOraPana] = useState("12:00");
  const [motiv, setMotiv] = useState("");
  const [ocupat, setOcupat] = useState(false);
  const [eroare, setEroare] = useState("");

  async function salveaza() {
    if (!toataZiua && oraPana <= oraDe)
      return setEroare("Ora de final e înaintea celei de început.");
    setOcupat(true);
    setEroare("");
    try {
      const r = await adaugaBlocare({
        data: { de, pana: toataZiua ? pana : de, motiv, ...(toataZiua ? {} : { oraDe, oraPana }) },
      });
      salvat(de, r.ramase);
    } catch {
      setEroare("Nu s-a salvat. Verifică internetul și încearcă din nou.");
    } finally {
      setOcupat(false);
    }
  }

  return (
    <Panou titlu="Blochează timp" inchide={inchide}>
      <form
        className="space-y-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          void salveaza();
        }}
      >
        <p className="text-sm">Clientele nu mai pot alege ore din perioada asta pe site.</p>
        <label className="flex items-center gap-3 py-1 font-bold">
          <input
            type="checkbox"
            checked={toataZiua}
            onChange={(ev) => setToataZiua(ev.target.checked)}
            className="size-5 accent-vermilion"
          />
          Zile întregi
        </label>
        <div className={toataZiua ? "grid gap-3 sm:grid-cols-2" : ""}>
          <Camp eticheta={toataZiua ? "De pe" : "Ziua"}>
            <input
              type="date"
              required
              value={de}
              onChange={(ev) => {
                setDe(ev.target.value);
                if (ev.target.value > pana) setPana(ev.target.value);
              }}
              className={campCls}
            />
          </Camp>
          {toataZiua && (
            <Camp eticheta="Până pe (inclusiv)">
              <input
                type="date"
                required
                min={de}
                value={pana}
                onChange={(ev) => setPana(ev.target.value)}
                className={campCls}
              />
            </Camp>
          )}
        </div>
        {!toataZiua && (
          <div className="grid grid-cols-2 gap-3">
            <Camp eticheta="De la">
              <input
                type="time"
                required
                value={oraDe}
                onChange={(ev) => setOraDe(ev.target.value)}
                className={campCls}
              />
            </Camp>
            <Camp eticheta="Până la">
              <input
                type="time"
                required
                value={oraPana}
                onChange={(ev) => setOraPana(ev.target.value)}
                className={campCls}
              />
            </Camp>
          </div>
        )}
        <Camp eticheta="Motiv (îl vezi doar tu)">
          <input
            maxLength={120}
            value={motiv}
            onChange={(ev) => setMotiv(ev.target.value)}
            className={campCls}
            placeholder="ex. Examen"
          />
        </Camp>
        <Eroare text={eroare} />
        <button type="submit" disabled={ocupat} className={`${butonTareCls} w-full`}>
          {ocupat ? "Se salvează…" : "Blochează"}
        </button>
      </form>
    </Panou>
  );
}
