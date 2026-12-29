import { dataLocala, formateazaZi, oraLocala } from "./sloturi";

// Mesajele gata scrise pentru WhatsApp. Ioana le poate modifica înainte să apese „trimite”.
type Pentru = { nume: string; telefon: string | null; inceput: string };
export type TipMesaj =
  "discutie" | "programata" | "confirmata" | "refuzata" | "anulata" | "expirata";

export function cand(inceput: string) {
  const d = new Date(inceput);
  return `${formateazaZi(dataLocala(d))}, ora ${oraLocala(d)}`;
}

export function textMesaj(p: Pentru, tip: TipMesaj) {
  const prenume = p.nume.trim().split(/\s+/)[0] ?? "";
  const salut = `Bună, ${prenume}! Sunt Ioana de la Mind & Mani.`;
  switch (tip) {
    case "discutie":
      return `${salut} Am văzut cererea ta pentru ${cand(p.inceput)}. `;
    case "programata":
      return `${salut} Te aștept ${cand(p.inceput)}. Adresa este: `;
    case "confirmata":
      return `${salut} Ți-am confirmat programarea de ${cand(p.inceput)}. Adresa este: `;
    case "refuzata":
      return `${salut} Din păcate nu pot ${cand(p.inceput)}. Vrei să găsim altă zi?`;
    case "anulata":
      return `${salut} Îmi pare rău, trebuie să anulez programarea de ${cand(p.inceput)}. Vrei să găsim altă zi?`;
    case "expirata":
      return `${salut} Îmi cer scuze că răspund târziu la cererea ta pentru ${cand(p.inceput)}. Mai ești interesată?`;
  }
}

// null când numărul lipsește sau nu e unul pe care îl putem transforma sigur în format internațional
export function linkWhatsapp(p: Pentru, tip: TipMesaj) {
  const cifre = (p.telefon ?? "").replace(/[^\d+]/g, "");
  const international = /^07\d{8}$/.test(cifre)
    ? `4${cifre}`
    : /^(\+|00)[1-9]\d{7,14}$/.test(cifre)
      ? cifre.replace(/^(\+|00)/, "")
      : null;
  return international
    ? `https://wa.me/${international}?text=${encodeURIComponent(textMesaj(p, tip))}`
    : null;
}
