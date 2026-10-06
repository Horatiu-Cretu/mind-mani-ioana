import { useEffect, useState, type ReactNode } from "react";
import { PawPrint, X } from "lucide-react";
import pisicaKissy from "@/assets/pisica-kissy.png";

// Mesaje care pot apărea pe orice pagină
const MESAJE_COMUNE = [
  "Miau, ce alegi?",
  "My personal therapist is my nail tech",
  "Not a want, a need",
  "When life gives you lemons… let me do your nails",
  "Romanticising life starts with your nails",
];

// Amestecă lista (Fisher–Yates) fără să modifice originalul
function amestecate(lista: string[]) {
  const copie = [...lista];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j]!, copie[i]!];
  }
  return copie;
}

// mesaj null = doar pisica, fără balon; children se pun peste colțul pozei (ex. butonul X)
export function PisicaMesaj({
  mesaj,
  className = "",
  clasaBalon = "",
  children,
}: {
  mesaj: string | null;
  className?: string;
  clasaBalon?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`flex items-end ${className}`} aria-live="polite">
      {mesaj && (
        <div
          className={`relative z-10 mb-18 max-w-36 border-4 border-ink bg-paper px-3 py-2 font-mono text-[11px] font-bold leading-relaxed shadow-[4px_4px_0_0_var(--color-ink)] before:absolute before:-bottom-4 before:right-5 before:size-7 before:rotate-45 before:border-b-4 before:border-r-4 before:border-ink before:bg-paper sm:mb-24 sm:max-w-44 sm:px-4 sm:py-3 sm:text-xs ${clasaBalon}`}
        >
          {mesaj}
        </div>
      )}
      <div className="relative -ml-5 w-28 shrink-0 sm:w-44">
        <img
          src={pisicaKissy}
          alt="Pisică roz cu o expresie de pupic"
          loading="lazy"
          width={1024}
          height={1024}
          className="w-full drop-shadow-[4px_4px_0_var(--color-ink)]"
        />
        {children}
      </div>
    </div>
  );
}

const CHEIE_ASCUNSA = "pisica-ascunsa";

// Pisica stă mereu în colțul din dreapta jos; balonul cu mesaj apare la 10–30 s și stă 6 s.
// mesajeExtra se adaugă la cele comune doar pe pagina care le trimite.
// Mesajele vin dintr-un „săculeț” amestecat: niciunul nu se repetă până nu au apărut toate.
// X-ul o ascunde într-o lăbuță; un click pe lăbuță o aduce înapoi.
export function PisicaPopup({ mesajeExtra = [] }: { mesajeExtra?: string[] }) {
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [ascunsa, setAscunsa] = useState(false);

  // Alegerea de a o ascunde se păstrează între pagini, pe durata vizitei
  useEffect(() => {
    try {
      setAscunsa(sessionStorage.getItem(CHEIE_ASCUNSA) === "1");
    } catch {
      // fără sessionStorage pisica rămâne vizibilă
    }
  }, []);

  const schimbaAscunsa = (valoare: boolean) => {
    setAscunsa(valoare);
    try {
      sessionStorage.setItem(CHEIE_ASCUNSA, valoare ? "1" : "0");
    } catch {
      // ignorăm: starea ține doar pe pagina curentă
    }
  };

  useEffect(() => {
    if (ascunsa) return;
    const mesaje = [...MESAJE_COMUNE, ...mesajeExtra];
    let saculet: string[] = [];
    let ultimul: string | undefined;
    const urmatorul = () => {
      if (saculet.length === 0) {
        saculet = amestecate(mesaje);
        // Evită același mesaj de două ori la rând la trecerea între runde
        if (saculet.length > 1 && saculet[0] === ultimul) saculet.push(saculet.shift()!);
      }
      ultimul = saculet.shift();
      return ultimul ?? null;
    };
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      const delay = 10_000 + Math.floor(Math.random() * 20_001);
      showTimer = setTimeout(() => {
        setMesaj(urmatorul());
        hideTimer = setTimeout(() => {
          setMesaj(null);
          schedule();
        }, 6_000);
      }, delay);
    };
    schedule();
    return () => {
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
      setMesaj(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lista e fixă pe fiecare pagină
  }, [ascunsa]);

  if (ascunsa) {
    return (
      <button
        type="button"
        onClick={() => schimbaAscunsa(false)}
        aria-label="Arată pisica"
        className="cat-in fixed bottom-3 right-3 z-50 grid size-11 place-items-center border-2 border-ink bg-powder-pink shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-vermilion hover:text-cream active:translate-y-0 active:shadow-none sm:bottom-6 sm:right-6"
      >
        <PawPrint className="size-5" strokeWidth={2.5} />
      </button>
    );
  }

  return (
    <PisicaMesaj
      mesaj={mesaj}
      clasaBalon="bubble-pop pointer-events-none"
      className="cat-in fixed bottom-3 right-3 z-50 sm:bottom-6 sm:right-6"
    >
      <button
        type="button"
        onClick={() => schimbaAscunsa(true)}
        aria-label="Ascunde pisica"
        className="absolute -right-1 top-2 grid size-5 place-items-center border-2 border-ink bg-cream sm:right-3 sm:top-4 sm:size-6"
      >
        <X className="size-3 sm:size-3.5" strokeWidth={3} />
      </button>
    </PisicaMesaj>
  );
}
