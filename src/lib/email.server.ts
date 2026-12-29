// Singurul loc care vorbește cu Resend: formularul cu poze și programarea rapidă trimit prin el

const RESEND_URL = "https://api.resend.com/emails";
// Adresa de test Resend poate trimite doar către emailul contului; după verificarea domeniului
// se schimbă doar valoarea din BOOKING_EMAIL_FROM
const FROM_TEST = "Mind & Mani <onboarding@resend.dev>";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: string; content_type: string; content_id: string }[];
};

function apiKey() {
  const key = process.env["RESEND_API_KEY"];
  if (!key) {
    console.error("RESEND_API_KEY lipsește din environment.");
    throw new Error("Trimiterea emailurilor nu este configurată încă.");
  }
  return key;
}

// Local, fără cheie Resend, emailurile se scriu în Terminal în loc să plece
function doarInTerminal() {
  return import.meta.env.DEV && import.meta.env.MODE !== "test" && !process.env["RESEND_API_KEY"];
}

export function emailIoana() {
  const to = process.env["BOOKING_EMAIL_TO"] || (doarInTerminal() ? "test@localhost" : undefined);
  if (!to) {
    console.error("BOOKING_EMAIL_TO lipsește din environment.");
    throw new Error("Trimiterea emailurilor nu este configurată încă.");
  }
  return to;
}

export async function trimiteEmail(email: Email): Promise<string> {
  if (doarInTerminal()) {
    console.log(
      `\n📧 EMAIL (doar local, nu s-a trimis) → ${email.to}\n${email.subject}\n\n${email.text}\n`,
    );
    return "local";
  }
  const response = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env["BOOKING_EMAIL_FROM"] || FROM_TEST,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
      ...(email.attachments?.length ? { attachments: email.attachments } : {}),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`Resend failed [${response.status}]: ${body.slice(0, 500)}`);
    throw new Error("Nu am putut trimite emailul acum. Încearcă din nou.");
  }
  const { id } = (await response.json()) as { id: string };
  return id;
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
