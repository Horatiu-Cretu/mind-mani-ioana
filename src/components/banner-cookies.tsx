import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { opresteAnaliza, pornesteAnaliza } from "@/lib/amplitude";
import {
  citesteAlegerea,
  DESCHIDE_SETARI,
  salveazaAlegerea,
  stergeCookieuriAnaliza,
  type Alegere,
} from "@/lib/consimtamant";

// „Refuz” și „Accept” arată identic și stau pe același rând: legea nu permite un refuz mai ascuns
const butonCls =
  "border-2 border-ink bg-cream px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-ink transition-colors hover:bg-mustard";

export function BannerCookies() {
  const [deschis, setDeschis] = useState(false);

  useEffect(() => {
    const alegere = citesteAlegerea();
    if (alegere === "accept") pornesteAnaliza();
    else stergeCookieuriAnaliza();
    if (alegere === null) setDeschis(true);
    const deschide = () => setDeschis(true);
    window.addEventListener(DESCHIDE_SETARI, deschide);
    return () => window.removeEventListener(DESCHIDE_SETARI, deschide);
  }, []);

  function alege(alegere: Alegere) {
    const inainte = citesteAlegerea();
    salveazaAlegerea(alegere);
    setDeschis(false);
    if (alegere === "accept") pornesteAnaliza();
    else if (inainte === "accept") {
      opresteAnaliza();
      stergeCookieuriAnaliza();
      // Amplitude își mai scrie o dată cookie-ul chiar când îl oprim
      setTimeout(stergeCookieuriAnaliza, 1000);
    }
  }

  if (!deschis) return null;
  return (
    <section
      aria-label="Cookie-uri"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl border-4 border-ink bg-paper p-4 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-5"
    >
      <p className="text-sm leading-relaxed">
        Aș vrea să văd câtă lume intră pe site și ce pagini ajută. Pentru asta aș folosi cookie-uri
        de analiză (Google Analytics și Amplitude), doar dacă ești de acord. Poți face programare și
        dacă refuzi.{" "}
        <Link to="/confidentialitate" className="underline underline-offset-2">
          Detalii
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => alege("refuz")} className={butonCls}>
          Refuz
        </button>
        <button type="button" onClick={() => alege("accept")} className={butonCls}>
          Accept
        </button>
      </div>
    </section>
  );
}
