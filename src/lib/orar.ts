import { PROGRAMARI } from "@/config/programari";
import type { Bloc } from "./sloturi";

// Regulile unei zile din „Orele mele”, folosite și de editor, și de server la salvare

export const MINIM = PROGRAMARI.durataSemipermanentMinute;

export const seSuprapun = (a: Bloc, b: Bloc) => a.de < b.pana && b.de < a.pana;
export const incape = (bloc: Bloc, zi: readonly Bloc[]) => !zi.some((x) => seSuprapun(x, bloc));
export const ordoneaza = (zi: readonly Bloc[]) => [...zi].sort((a, b) => a.de - b.de);
const semnatura = (zi: readonly Bloc[]) =>
  ordoneaza(zi)
    .map((b) => `${b.de}-${b.pana}`)
    .join();
export const egale = (a: readonly Bloc[], b: readonly Bloc[]) => semnatura(a) === semnatura(b);

export function ziValida(zi: readonly Bloc[]) {
  return (
    zi.every((b) => b.de >= 0 && b.pana <= 24 * 60 && b.pana - b.de >= MINIM) &&
    ordoneaza(zi).every((b, i, toate) => i === 0 || (toate[i - 1]?.pana ?? 0) <= b.de)
  );
}

// Adaugă un pachet într-o zi: ce se suprapune cu orele existente e sărit, nu le înlocuiește
export function adaugaPachet(zi: readonly Bloc[], pachet: readonly Bloc[]) {
  const noi: Bloc[] = [];
  for (const b of pachet) if (incape(b, [...zi, ...noi])) noi.push(b);
  return { zi: ordoneaza([...zi, ...noi]), adaugate: noi.length };
}
