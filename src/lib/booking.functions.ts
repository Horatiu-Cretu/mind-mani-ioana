import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";
const TIMEZONE = "Europe/Bucharest";

const SLOT_START = 9; // 09:00
const SLOT_END = 19; // ultimul slot începe la 18:00 pentru 60 min
const SLOT_MINUTES = 60;

function gatewayHeaders() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const calendarKey = process.env["GOOGLE_CALENDAR_API_KEY"];
  if (!lovableKey || !calendarKey) {
    throw new Error("Conexiunea Google Calendar nu este configurată.");
  }
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": calendarKey,
    "Content-Type": "application/json",
  };
}

function publicClient() {
  return createClient<Database>(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

function slotTimes(): string[] {
  const out: string[] = [];
  for (let h = SLOT_START; h < SLOT_END; h++) {
    out.push(`${String(h).padStart(2, "0")}:00`);
  }
  return out;
}

export const getAvailability = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(data))
  .handler(async ({ data }) => {
    const dayStart = new Date(`${data.date}T00:00:00+03:00`);
    const dayEnd = new Date(`${data.date}T23:59:59+03:00`);

    const res = await fetch(`${GATEWAY_URL}/freeBusy`, {
      method: "POST",
      headers: gatewayHeaders(),
      body: JSON.stringify({
        timeMin: dayStart.toISOString(),
        timeMax: dayEnd.toISOString(),
        timeZone: TIMEZONE,
        items: [{ id: "primary" }],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`FreeBusy failed [${res.status}]: ${body}`);
      throw new Error(`Nu am putut verifica disponibilitatea [${res.status}]`);
    }

    const json = (await res.json()) as {
      calendars: { primary: { busy: { start: string; end: string }[] } };
    };
    const busy = json.calendars?.primary?.busy ?? [];

    const available = slotTimes().filter((t) => {
      const slotStart = new Date(`${data.date}T${t}:00+03:00`).getTime();
      const slotEnd = slotStart + SLOT_MINUTES * 60_000;
      if (slotStart < Date.now()) return false;
      return !busy.some((b) => {
        const bs = new Date(b.start).getTime();
        const be = new Date(b.end).getTime();
        return slotStart < be && slotEnd > bs;
      });
    });

    return { date: data.date, slots: available };
  });

const bookingSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(6).max(20),
  service: z.string().min(2).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(500).optional(),
});

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((data) => bookingSchema.parse(data))
  .handler(async ({ data }) => {
    const start = new Date(`${data.date}T${data.time}:00+03:00`);
    if (Number.isNaN(start.getTime()) || start.getTime() < Date.now()) {
      throw new Error("Data sau ora programării nu este validă.");
    }
    const end = new Date(start.getTime() + SLOT_MINUTES * 60_000);

    // 1. Creează evenimentul în Google Calendar
    const eventRes = await fetch(`${GATEWAY_URL}/calendars/primary/events`, {
      method: "POST",
      headers: gatewayHeaders(),
      body: JSON.stringify({
        summary: `Programare: ${data.service} — ${data.name}`,
        description: `Client: ${data.name}\nTelefon: ${data.phone}\nServiciu: ${data.service}\n${data.notes ? `Note: ${data.notes}\n` : ""}Plata se efectuează la finalul programării.`,
        start: { dateTime: start.toISOString(), timeZone: TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: TIMEZONE },
      }),
    });

    if (!eventRes.ok) {
      const body = await eventRes.text();
      console.error(`Create event failed [${eventRes.status}]: ${body}`);
      throw new Error(`Nu am putut crea evenimentul în calendar [${eventRes.status}]`);
    }
    const event = (await eventRes.json()) as { id: string };

    // 2. Salvează programarea în baza de date
    const { error } = await publicClient().from("bookings").insert({
      name: data.name,
      phone: data.phone,
      service: data.service,
      booking_date: data.date,
      start_time: data.time,
      duration_minutes: SLOT_MINUTES,
      notes: data.notes ?? null,
      status: "confirmed",
      google_event_id: event.id,
    });
    if (error) {
      console.error("Booking insert failed:", error);
      throw new Error("Programarea a fost creată în calendar, dar salvarea locală a eșuat.");
    }

    return { ok: true, date: data.date, time: data.time, service: data.service };
  });
