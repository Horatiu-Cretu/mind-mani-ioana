import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";

// Câte bife sunt acum pe ecran (pagina are două formulare)
let peEcran = 0;
function anunta(diferenta: 1 | -1) {
  peEcran += diferenta;
  document.documentElement.classList.toggle("acord-pe-ecran", peEcran > 0);
}

// Bifa obligatorie din ambele formulare. Se referă doar la datele programării, nu la cookie-uri.
export function Acord({
  id,
  bifat,
  schimba,
}: {
  id: string;
  bifat: boolean;
  schimba: (bifat: boolean) => void;
}) {
  const ref = useRef<HTMLLabelElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let vizibila = false;
    const observer = new IntersectionObserver(([intrare]) => {
      const acum = intrare?.isIntersecting ?? false;
      if (acum !== vizibila) anunta(acum ? 1 : -1);
      vizibila = acum;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (vizibila) anunta(-1);
    };
  }, []);

  return (
    <label
      ref={ref}
      htmlFor={id}
      className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-snug"
    >
      <input
        id={id}
        type="checkbox"
        required
        checked={bifat}
        onChange={(e) => schimba(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-vermilion"
      />
      <span>
        Am citit{" "}
        <Link to="/confidentialitate" target="_blank" className="underline underline-offset-2">
          nota de confidențialitate
        </Link>{" "}
        și știu cum îmi sunt folosite datele pentru programare.
      </span>
    </label>
  );
}
