import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

const CHEIE_INCHISA = "oferta-popup-inchisa";

// Welcome Gift-ul apare ca pop-up la prima încărcare a site-ului din vizită.
// După ce e închis, rămâne un tag „Discount” (pus de PisicaPopup deasupra pisicii)
// care redeschide pop-up-ul.
export function OfertaPopup() {
  // null până citim sessionStorage, ca să nu clipească tag-ul la încărcare
  const [deschis, setDeschis] = useState<boolean | null>(null);

  useEffect(() => {
    let inchisa = false;
    try {
      inchisa = sessionStorage.getItem(CHEIE_INCHISA) === "1";
    } catch {
      // fără sessionStorage pop-up-ul apare la fiecare pagină
    }
    setDeschis(!inchisa);
  }, []);

  const schimbaDeschis = (valoare: boolean) => {
    setDeschis(valoare);
    if (valoare) return;
    try {
      sessionStorage.setItem(CHEIE_INCHISA, "1");
    } catch {
      // ignorăm: poate reapărea la următoarea pagină
    }
  };

  if (deschis === null) return null;
  return (
    <>
      {!deschis && (
        <button
          type="button"
          onClick={() => schimbaDeschis(true)}
          className="cat-in border-2 border-ink bg-cobalt px-3 py-1.5 font-display text-base uppercase tracking-wide text-cream shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none sm:text-lg"
        >
          Discount
        </button>
      )}
      <DialogPrimitive.Root open={deschis} onOpenChange={schimbaDeschis}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-ink/60 p-4">
            <DialogPrimitive.Content className="cat-in relative w-full max-w-md border-4 border-ink bg-cobalt p-6 text-cream shadow-[8px_8px_0_0_var(--color-ink)] sm:p-8">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70">
                Welcome Gift
              </p>
              <DialogPrimitive.Title className="mt-2 font-display text-5xl uppercase sm:text-6xl">
                30% Off
              </DialogPrimitive.Title>
              <p className="mt-1 font-display text-xl uppercase">la prima programare</p>
              <DialogPrimitive.Description className="mt-3 text-sm text-cream/80">
                Ofertă valabilă pentru seturi M sau mai mici și cu un nivel de complexitate până la
                N3.
              </DialogPrimitive.Description>
              <a
                href="/#programari"
                onClick={() => schimbaDeschis(false)}
                className="mt-6 inline-block border-2 border-ink bg-mustard px-5 py-2 font-display text-lg uppercase tracking-wide text-ink shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-cream active:translate-y-0 active:shadow-none"
              >
                Programează-te
              </a>
              <DialogPrimitive.Close
                aria-label="Închide"
                className="absolute -right-3 -top-3 grid size-8 place-items-center border-2 border-ink bg-cream text-ink transition-colors hover:bg-vermilion hover:text-cream"
              >
                <X className="size-4" strokeWidth={3} />
              </DialogPrimitive.Close>
            </DialogPrimitive.Content>
          </DialogPrimitive.Overlay>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
