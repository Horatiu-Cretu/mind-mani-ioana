import { useState } from "react";
import { cereCod, intra } from "@/lib/admin.functions";
import { butonTareCls, Camp, campCls } from "./piese";

export function Intrare({ gata }: { gata: () => void }) {
  const [email, setEmail] = useState("");
  const [cod, setCod] = useState("");
  const [pas, setPas] = useState<"email" | "cod">("email");
  const [ocupat, setOcupat] = useState(false);
  const [eroare, setEroare] = useState("");

  async function trimite() {
    setOcupat(true);
    setEroare("");
    try {
      if (pas === "email") {
        await cereCod({ data: { email } });
        setPas("cod");
      } else if ((await intra({ data: { email, cod } })).ok) gata();
      else {
        setCod("");
        setEroare("Codul nu e bun sau a expirat. Încearcă din nou sau cere altul.");
      }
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
        <p className="mt-1 font-bold">Programări</p>
        <div className="mt-6">
          {pas === "email" ? (
            <Camp eticheta="Emailul tău">
              {/* text, nu email: baza de test folosește test@localhost, pe care browserul l-ar respinge */}
              <input
                type="text"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={campCls}
              />
            </Camp>
          ) : (
            <>
              <p className="mb-4 text-sm leading-relaxed">
                Dacă <strong>{email}</strong> are acces, a primit un cod de 6 cifre. Verifică și în
                spam.
              </p>
              <Camp eticheta="Codul din email">
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  autoFocus
                  pattern="[0-9]{6}"
                  value={cod}
                  onChange={(e) => setCod(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className={`${campCls} text-center font-mono text-2xl tracking-[0.4em]`}
                />
              </Camp>
            </>
          )}
        </div>
        {eroare && (
          <p role="alert" className="mt-3 text-sm font-bold text-vermilion">
            {eroare}
          </p>
        )}
        <button
          type="submit"
          disabled={ocupat || (pas === "cod" && cod.length !== 6)}
          className={`${butonTareCls} mt-5 w-full`}
        >
          {ocupat ? "Un moment…" : pas === "email" ? "Trimite-mi codul" : "Intră"}
        </button>
        {pas === "cod" && (
          <button
            type="button"
            className="mt-4 w-full py-2 text-sm underline underline-offset-2"
            onClick={() => {
              setPas("email");
              setCod("");
              setEroare("");
            }}
          >
            Cere alt cod
          </button>
        )}
      </form>
    </main>
  );
}
