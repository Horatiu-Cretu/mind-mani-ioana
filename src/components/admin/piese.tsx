import { useEffect, useRef, useState, type ReactNode } from "react";

export const butonCls =
  "border-2 border-ink bg-cream px-4 py-3 text-center font-body text-sm font-bold transition-colors hover:bg-mustard disabled:opacity-50";
export const butonTareCls =
  "border-2 border-ink bg-vermilion px-4 py-3 text-center font-body text-sm font-bold text-cream shadow-[3px_3px_0_0_var(--color-ink)] transition-colors hover:bg-ink active:shadow-none disabled:opacity-50 disabled:shadow-none";
// text-base: sub 16px iPhone-ul mărește pagina la fiecare atingere a unui câmp
export const campCls =
  "w-full min-w-0 border-2 border-ink bg-cream px-3 py-2.5 font-body text-base outline-none focus:bg-mustard/30";

export function Camp({ eticheta, children }: { eticheta: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-bold">{eticheta}</span>
      {children}
    </label>
  );
}

// Panou peste pagină; <dialog> aduce singur focusul, tasta Esc și blocarea fundalului
export function Panou({
  titlu,
  inchide,
  children,
}: {
  titlu: string;
  inchide: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titlu}
      onCancel={(e) => {
        e.preventDefault();
        inchide();
      }}
      onClick={(e) => e.target === ref.current && inchide()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto border-t-4 border-ink bg-paper p-0 font-body text-ink backdrop:bg-ink/50 sm:m-auto sm:max-w-lg sm:border-4"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl uppercase leading-tight">{titlu}</h2>
          <button
            type="button"
            onClick={inchide}
            aria-label="Închide"
            className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center text-xl"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

// Pentru acțiuni care nu se pot lua înapoi: prima apăsare întreabă, a doua execută
export function ButonSigur({
  text,
  intrebare,
  apasa,
  ocupat,
}: {
  text: string;
  intrebare: string;
  apasa: () => void;
  ocupat: boolean;
}) {
  const [intreaba, setIntreaba] = useState(false);
  if (!intreaba)
    return (
      <button type="button" className={butonCls} onClick={() => setIntreaba(true)}>
        {text}
      </button>
    );
  return (
    <div className="col-span-full border-2 border-ink bg-mustard p-3">
      <p className="text-sm font-bold">{intrebare}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" className={butonCls} onClick={() => setIntreaba(false)}>
          Nu, lasă
        </button>
        <button type="button" disabled={ocupat} className={butonTareCls} onClick={apasa}>
          Da, {text.toLowerCase()}
        </button>
      </div>
    </div>
  );
}
