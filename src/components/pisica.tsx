import { useEffect, useState, type ReactNode } from "react";
import { PawPrint, X } from "lucide-react";
import pisicaKissy from "@/assets/pisica-kissy.png";
import ochi from "@/assets/ochi.png";

const MESAJ_OCHI = "Life isn't perfect, but your nails can be…";

// Mesaje care pot apărea pe orice pagină
const MESAJE_COMUNE = [
  "Miau, ce alegi?",
  "My personal therapist is my nail tech",
  "Not a want, a need",
  "When life gives you lemons… let me do your nails",
  "Romanticising life starts with your nails",
  MESAJ_OCHI,
  "You're never fully dressed without a good set of nails",
  "Nail care = Self care",
  "getmynailsdoneaholic",
  "Get nailed!!",
  "What's said in the nail room… stays in the nail room.",
  "You are beautiful to the tips of your nails!",
];

// Mesajele care nu sunt doar text; cheia rămâne textul, ca să le putem ține evidența în runde
const CONTINUT: Record<string, ReactNode> = {
  [MESAJ_OCHI]: (
    <>
      {MESAJ_OCHI}{" "}
      <img
        src={ochi}
        alt=""
        width={232}
        height={72}
        className="inline-block h-[1.4em] w-auto align-middle"
      />
    </>
  ),
};

const CHEIE_RUNDA = "pisica-runda";

// Runda ține minte ce a apărut deja; o păstrăm în sessionStorage ca să nu o ia de la capăt
// la fiecare schimbare de pagină sau reîncărcare (altfel primele mesaje ar tot reveni)
let runda: { vazute: string[]; ultimul: string | null } = { vazute: [], ultimul: null };

function incarcaRunda() {
  try {
    const salvata = JSON.parse(sessionStorage.getItem(CHEIE_RUNDA) ?? "null") as
      typeof runda | null;
    if (salvata && Array.isArray(salvata.vazute)) runda = salvata;
  } catch {
    // fără sessionStorage, runda ține doar cât stă vizitatorul pe site fără reîncărcare
  }
}

// Alege la întâmplare dintre mesajele încă nevăzute; când se termină toate, începe o rundă nouă
// fără mesajul de la final, ca să nu apară același de două ori la rând
function urmatorulMesaj(mesaje: string[]) {
  incarcaRunda();
  let ramase = mesaje.filter((m) => !runda.vazute.includes(m));
  if (ramase.length === 0) {
    runda.vazute = [];
    ramase = mesaje.length > 1 ? mesaje.filter((m) => m !== runda.ultimul) : mesaje;
  }
  const ales = ramase[Math.floor(Math.random() * ramase.length)]!;
  runda = { vazute: [...runda.vazute, ales], ultimul: ales };
  try {
    sessionStorage.setItem(CHEIE_RUNDA, JSON.stringify(runda));
  } catch {
    // ignorăm: runda rămâne în memorie
  }
  return ales;
}

// mesaj null = doar pisica, fără balon; children se pun peste colțul pozei (ex. butonul X)
export function PisicaMesaj({
  mesaj,
  className = "",
  clasaBalon = "",
  children,
}: {
  mesaj: ReactNode;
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

// Pisica stă mereu în colțul din dreapta jos; balonul cu mesaj apare la 8–24 s și stă 6 s.
// mesajeExtra se adaugă la cele comune doar pe pagina care le trimite.
// Niciun mesaj nu se repetă până nu au apărut toate, nici când vizitatorul schimbă pagina.
// X-ul o ascunde într-o lăbuță; un click pe lăbuță o aduce înapoi.
// deasupra se pune peste pisică (sau lăbuță), în același colț (ex. un tag cu o ofertă).
export function PisicaPopup({
  mesajeExtra = [],
  deasupra,
}: {
  mesajeExtra?: string[];
  deasupra?: ReactNode;
}) {
  const [mesaj, setMesaj] = useState<ReactNode>(null);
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
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      const delay = 8_000 + Math.floor(Math.random() * 16_001);
      showTimer = setTimeout(() => {
        const ales = urmatorulMesaj(mesaje);
        setMesaj(CONTINUT[ales] ?? ales);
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

  return (
    <div className="pisica pointer-events-none fixed bottom-3 right-3 z-50 flex [&_button]:pointer-events-auto flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {deasupra}
      {ascunsa ? (
        <button
          type="button"
          onClick={() => schimbaAscunsa(false)}
          aria-label="Arată pisica"
          className="cat-in grid size-11 place-items-center border-2 border-ink bg-powder-pink shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-vermilion hover:text-cream active:translate-y-0 active:shadow-none"
        >
          <PawPrint className="size-5" strokeWidth={2.5} />
        </button>
      ) : (
        <PisicaMesaj mesaj={mesaj} clasaBalon="bubble-pop pointer-events-none" className="cat-in">
          <button
            type="button"
            onClick={() => schimbaAscunsa(true)}
            aria-label="Ascunde pisica"
            className="absolute -right-1 top-2 grid size-5 place-items-center border-2 border-ink bg-cream sm:right-3 sm:top-4 sm:size-6"
          >
            <X className="size-3 sm:size-3.5" strokeWidth={3} />
          </button>
        </PisicaMesaj>
      )}
    </div>
  );
}
