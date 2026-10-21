import { emailIoana, escapeHtml, trimiteEmail } from "./email.server";
import { durataServiciu, formateazaZi, gasesteSlot } from "./sloturi";
import { numeServiciu, pretServiciu } from "./preturi";

// Programarea rapidă fără bază de date: cererea ajunge pe email la Ioana, care o sună sau îi scrie
// clientei ca să confirme. Nimic din datele clientei nu se salvează pe server.

export type DateProgramare = {
  nume: string;
  telefon: string;
  nivel: string;
  lungime: string;
  slot: string;
};

function rand(eticheta: string, valoare: string) {
  return `<p style="margin:0"><strong>${eticheta}:</strong> ${valoare}</p>`;
}

export async function trimiteCerere(date: DateProgramare, observatii: string | undefined) {
  // Reverificat pe server: slotul trebuie să fie încă în program, după preaviz și în fereastra de rezervare
  const slot = gasesteSlot(date.slot, durataServiciu(date.lungime));
  if (!slot) return { ok: false as const, motiv: "slot" as const };
  const pret = pretServiciu(date.nivel, date.lungime);
  if (pret === null) throw new Error("Serviciul ales nu este disponibil.");

  const zi = formateazaZi(slot.data);
  const interval = `${slot.ora}–${slot.sfarsit}`;
  const serviciu = numeServiciu(date.nivel, date.lungime);
  const telefon = escapeHtml(date.telefon);

  await trimiteEmail({
    to: emailIoana(),
    subject: `Programare nouă: ${date.nume}, ${zi} ${slot.ora}`,
    html: `
      <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
        <h2 style="margin:0 0 16px">Programare nouă din calendar 💅</h2>
        ${rand("Când", `${escapeHtml(zi)}, ${interval}`)}
        ${rand("Serviciu", escapeHtml(serviciu))}
        ${rand("Preț", `${pret} lei`)}
        <div style="height:12px"></div>
        ${rand("Nume", escapeHtml(date.nume))}
        ${rand("Telefon", `<a href="tel:${telefon}">${telefon}</a>`)}
        ${observatii ? `<p style="margin:12px 0 0"><strong>Observații:</strong><br>${escapeHtml(observatii).replace(/\n/g, "<br>")}</p>` : ""}
        <p style="margin:20px 0 0;color:#555;font-size:13px">Slotul nu e blocat în calendar. Sun-o sau scrie-i ca să confirmi (sau să propui altă oră).</p>
      </div>`,
    text: [
      "Programare nouă din calendar",
      "",
      `Când: ${zi}, ${interval}`,
      `Serviciu: ${serviciu}`,
      `Preț: ${pret} lei`,
      "",
      `Nume: ${date.nume}`,
      `Telefon: ${date.telefon}`,
      observatii ? `\nObservații: ${observatii}` : "",
    ]
      .filter((l) => l !== "")
      .join("\n"),
  });
  return { ok: true as const };
}
