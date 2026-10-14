import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Pozele trec doar prin memorie: sunt atașate emailului și nu se salvează nicăieri pe server
const RESEND_URL = "https://api.resend.com/emails";
// Adresa de test Resend poate trimite doar către emailul contului, adică BOOKING_EMAIL_TO
const FROM = "Mind & Mani <onboarding@resend.dev>";
// ~512 KB per poză (în base64), deci maxim ~1,5 MB de poze pe email
export const MAX_PHOTO_BASE64 = 700_000;
// Număr românesc de 10 cifre: mobil (07) sau fix (02)
export const PHONE_PATTERN = /^0[27]\d{8}$/;

const requestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(PHONE_PATTERN),
  notes: z.string().trim().max(500).optional(),
  photos: z
    .array(
      z
        .string()
        .max(MAX_PHOTO_BASE64)
        .regex(/^[A-Za-z0-9+/]+=*$/),
    )
    .max(3),
});

type BookingRequest = z.infer<typeof requestSchema>;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Doar numerele de mobil au WhatsApp; 07xxxxxxxx → wa.me/407xxxxxxxx
function waLink(phone: string) {
  return phone.startsWith("07") ? `https://wa.me/40${phone.slice(1)}` : null;
}

function buildHtml(data: BookingRequest) {
  const name = escapeHtml(data.name);
  const phone = escapeHtml(data.phone);
  const wa = waLink(data.phone);
  const notes = data.notes ? escapeHtml(data.notes).replace(/\n/g, "<br>") : "";
  const photos = data.photos
    .map(
      (_, i) =>
        `<img src="cid:poza-${i + 1}" alt="Inspirație ${i + 1}" style="max-width:100%;margin:0 0 12px;border:2px solid #111">`,
    )
    .join("");
  return `
    <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
      <h2 style="margin:0 0 16px">Cerere nouă de programare 💅</h2>
      <p style="margin:0"><strong>Nume:</strong> ${name}</p>
      <p style="margin:0"><strong>Telefon:</strong> <a href="tel:${phone}">${phone}</a></p>
      ${wa ? `<p style="margin:0"><a href="${wa}">Scrie-i pe WhatsApp</a></p>` : ""}
      <div style="height:16px"></div>
      ${notes ? `<p style="margin:0 0 16px"><strong>Note:</strong><br>${notes}</p>` : ""}
      ${photos ? `<p style="margin:0 0 8px"><strong>Inspirație:</strong></p>${photos}` : ""}
    </div>`;
}

function buildText(data: BookingRequest) {
  return [
    "Cerere nouă de programare",
    "",
    `Nume: ${data.name}`,
    `Telefon: ${data.phone}`,
    waLink(data.phone) ? `WhatsApp: ${waLink(data.phone)}` : "",
    data.notes ? `\nNote: ${data.notes}` : "",
    data.photos.length ? `\nPoze inspirație: ${data.photos.length} (atașate)` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export const sendBookingRequest = createServerFn({ method: "POST" })
  .inputValidator((data) => requestSchema.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["RESEND_API_KEY"];
    const to = process.env["BOOKING_EMAIL_TO"];
    if (!apiKey || !to) {
      console.error("RESEND_API_KEY sau BOOKING_EMAIL_TO lipsește din environment.");
      throw new Error("Trimiterea cererii nu este configurată încă.");
    }

    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject: `Cerere nouă: ${data.name}`,
        html: buildHtml(data),
        text: buildText(data),
        attachments: data.photos.map((content, i) => ({
          filename: `inspiratie-${i + 1}.jpg`,
          content,
          content_type: "image/jpeg",
          content_id: `poza-${i + 1}`,
        })),
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`Resend failed [${response.status}]: ${body.slice(0, 500)}`);
      throw new Error("Nu am putut trimite cererea acum. Încearcă din nou.");
    }

    return { ok: true };
  });
