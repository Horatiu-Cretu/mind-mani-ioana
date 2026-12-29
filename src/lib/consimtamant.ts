import { salveazaConsimtamant } from "./consimtamant.functions";

// Alegerea din bannerul de cookies. Până la „Accept” nu pornește nici Google Analytics, nici Amplitude.
// Crește versiunea când se schimbă ce urmărim: toată lumea e întrebată din nou.
export const VERSIUNE = 1;
export const CHEIE = "mm_consimtamant";
export type Alegere = "accept" | "refuz";

export function citesteAlegerea(): Alegere | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHEIE) ?? "null") as {
      alegere?: Alegere;
      versiune?: number;
    } | null;
    return v?.versiune === VERSIUNE && v.alegere ? v.alegere : null;
  } catch {
    return null;
  }
}

export function salveazaAlegerea(alegere: Alegere) {
  const id = crypto.randomUUID();
  try {
    localStorage.setItem(
      CHEIE,
      JSON.stringify({ id, alegere, versiune: VERSIUNE, la: new Date().toISOString() }),
    );
  } catch {
    // Fără localStorage bannerul va întreba din nou data viitoare; nu urmărim nimic între timp
  }
  void salveazaConsimtamant({ data: { id, alegere, versiune: VERSIUNE } }).catch(() => {});
}

// La retragerea acordului ștergem și cookie-urile deja puse
export function stergeCookieuriAnaliza() {
  const domenii = ["", location.hostname, `.${location.hostname.replace(/^www\./, "")}`];
  for (const bucata of document.cookie.split(";")) {
    const nume = bucata.split("=")[0]?.trim() ?? "";
    if (!/^(_ga|_gid|AMP_)/.test(nume)) continue;
    for (const d of domenii)
      document.cookie = `${nume}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
  }
  try {
    for (const k of Object.keys(localStorage)) if (/^AMP_/i.test(k)) localStorage.removeItem(k);
  } catch {
    // nimic de șters
  }
}

export const DESCHIDE_SETARI = "mm:setari-cookies";
