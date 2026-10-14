import { useEffect, useState } from "react";
import { X } from "lucide-react";

const SECUNDE_NECESARE = 20;
const CHEIE_VAZUTA = "oferta-popup-vazuta";

// După 20 s petrecute în secțiunea dată (sau pe pagină, fără sectiuneId) apare
// un buton albastru „Click me” care duce la caseta cu reducerea de 30%.
// Apare o singură dată pe vizită.
export function OfertaPopup({ sectiuneId }: { sectiuneId?: string }) {
  const [vizibil, setVizibil] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(CHEIE_VAZUTA) === "1") return;
    } catch {
      // fără sessionStorage numărăm oricum
    }

    // Fără secțiune, se numără tot timpul petrecut pe pagină
    let inSectiune = !sectiuneId;
    let observer: IntersectionObserver | undefined;
    const sectiune = sectiuneId ? document.getElementById(sectiuneId) : null;
    if (sectiune) {
      // Contează doar când secțiunea ocupă mijlocul ecranului
      observer = new IntersectionObserver(
        ([intrare]) => {
          inSectiune = intrare?.isIntersecting ?? false;
        },
        { rootMargin: "-40% 0px -40% 0px" },
      );
      observer.observe(sectiune);
    }

    let secunde = 0;
    const interval = setInterval(() => {
      if (!inSectiune || document.hidden) return;
      secunde += 1;
      if (secunde >= SECUNDE_NECESARE) {
        setVizibil(true);
        clearInterval(interval);
        observer?.disconnect();
      }
    }, 1_000);

    return () => {
      clearInterval(interval);
      observer?.disconnect();
    };
  }, [sectiuneId]);

  const inchide = () => {
    setVizibil(false);
    try {
      sessionStorage.setItem(CHEIE_VAZUTA, "1");
    } catch {
      // ignorăm: poate reapărea la următoarea pagină
    }
  };

  if (!vizibil) return null;
  return (
    <div className="cat-in fixed bottom-3 left-3 z-50 sm:bottom-6 sm:left-6">
      <a
        href="/#oferta"
        onClick={inchide}
        className="block border-4 border-ink bg-cobalt px-6 py-4 font-display text-2xl uppercase tracking-wide text-cream shadow-[5px_5px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none sm:text-3xl"
      >
        Click me
      </a>
      <button
        type="button"
        onClick={inchide}
        aria-label="Închide"
        className="absolute -right-2 -top-2 grid size-5 place-items-center border-2 border-ink bg-cream"
      >
        <X className="size-3" strokeWidth={3} />
      </button>
    </div>
  );
}
