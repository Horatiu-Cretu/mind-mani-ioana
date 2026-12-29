import { useState } from "react";
import { intra } from "@/lib/admin.functions";
import { butonTareCls, Camp, campCls } from "./piese";

const MESAJE = {
  gresita: "Parola nu e bună. Mai încearcă.",
  prea_multe: "Prea multe încercări greșite. Încearcă din nou peste 15 minute.",
  nesetata: "Parola aplicației nu e setată încă în Vercel (ADMIN_PASSWORD).",
};

export function Intrare({ gata }: { gata: () => void }) {
  const [parola, setParola] = useState("");
  const [ocupat, setOcupat] = useState(false);
  const [eroare, setEroare] = useState("");

  async function trimite() {
    setOcupat(true);
    setEroare("");
    try {
      const r = await intra({ data: { parola } });
      if (r.ok) return gata();
      setParola("");
      setEroare(MESAJE[r.motiv]);
    } catch {
      setEroare("Nu a mers. Verifică internetul și încearcă din nou.");
    } finally {
      setOcupat(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-cream p-5 font-body text-ink">
      <form
        className="w-full max-w-sm border-4 border-ink bg-paper p-6 shadow-[8px_8px_0_0_var(--color-ink)]"
        onSubmit={(e) => {
          e.preventDefault();
          void trimite();
        }}
      >
        <h1 className="font-logo text-4xl">
          Mind <span className="text-vermilion">&amp;</span> Mani
        </h1>
        <p className="mb-6 mt-1 font-bold">Programări</p>
        {/* Fără un nume de utilizator, telefonul nu știe sub ce să salveze parola */}
        <input type="text" name="username" autoComplete="username" value="ioana" readOnly hidden />
        <Camp eticheta="Parola">
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            maxLength={200}
            value={parola}
            onChange={(e) => setParola(e.target.value)}
            className={campCls}
          />
        </Camp>
        {eroare && (
          <p role="alert" className="mt-3 text-sm font-bold text-vermilion">
            {eroare}
          </p>
        )}
        <button type="submit" disabled={ocupat} className={`${butonTareCls} mt-5 w-full`}>
          {ocupat ? "Un moment…" : "Intră"}
        </button>
      </form>
    </main>
  );
}
