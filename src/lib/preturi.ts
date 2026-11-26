// Sursa unică a prețurilor: tabelul de pe pagina principală și calendarul de programări citesc de aici
export const SEMIPERMANENT = "Semipermanent";
export const lungimi = [SEMIPERMANENT, "Scurt", "Mediu", "Lung", "Extrem"];
// Pe mobil lungimile apar prescurtate, ca tabelul să încapă pe ecran (numele întreg rămâne în <abbr title>)
export const lungimiMobil = ["Semi", "S", "M", "L", "Extrem"];
// Prețuri în lei pe lungime; null = combinație indisponibilă
export const niveluri: {
  nivel: string;
  nume: string;
  descriere: string;
  preturi: (number | null)[];
}[] = [
  {
    nivel: "N0",
    nume: "Back to the basics",
    descriere: "model simplu, fără bătăi de cap",
    preturi: [70, 150, 160, 180, 220],
  },
  {
    nivel: "N1",
    nume: "Basics with a twist",
    descriere: "culoare simplă, pigment sau french ;*",
    preturi: [80, 160, 170, 190, 230],
  },
  {
    nivel: "N2",
    nume: "Line me up",
    descriere: "adaugă un model simplu pe oricâte unghii dorești",
    preturi: [90, 170, 180, 200, 240],
  },
  {
    nivel: "N3",
    nume: "Spice me up",
    descriere: "un model complex/3D pe 2 unghiuțe",
    preturi: [100, 180, 190, 210, 250],
  },
  {
    nivel: "N4",
    nume: "Wild'n out",
    descriere: "go crazy! Strasuri, culori, modele 3D (incluse până la 4) și nu numai",
    preturi: [110, 200, 210, 230, 260],
  },
];

// Programarea rapidă din calendar: N0–N2 pe orice lungime, N3–N4 doar semipermanent;
// restul combinațiilor (modele complexe pe extensii) trec prin formularul cu poze
export const NIVELURI_RAPIDE = ["N0", "N1", "N2", "N3", "N4"] as const;
export type NivelRapid = (typeof NIVELURI_RAPIDE)[number];
const NIVELURI_DOAR_SEMIPERMANENT = ["N3", "N4"];

export function pretServiciu(nivel: string, lungime: string) {
  const i = lungimi.indexOf(lungime);
  return niveluri.find((n) => n.nivel === nivel)?.preturi[i] ?? null;
}

// Prețul pentru programarea rapidă; null = combinația nu se poate rezerva direct din calendar
export function pretRapid(nivel: string, lungime: string) {
  if (NIVELURI_DOAR_SEMIPERMANENT.includes(nivel) && lungime !== SEMIPERMANENT) return null;
  return pretServiciu(nivel, lungime);
}

export function numeServiciu(nivel: string, lungime: string) {
  const n = niveluri.find((x) => x.nivel === nivel);
  return `${n ? `${n.nivel} — ${n.nume}` : nivel}, ${lungime.toLowerCase()}`;
}
