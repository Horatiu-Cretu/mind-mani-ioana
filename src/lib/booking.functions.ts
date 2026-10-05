import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";
const TIMEZONE = "Europe/Bucharest";
const SLOT_MINUTES = 60;

type CalendarEvent = {
  id?: string;
  summary?: string;
  status?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
};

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

function localParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    date: `${read("year")}-${read("month")}-${read("day")}`,
    time: `${read("hour")}:${read("minute")}`,
  };
}

function timezoneOffsetMs(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const asUtc = Date.UTC(read("year"), read("month") - 1, read("day"), read("hour"), read("minute"), read("second"));
  return asUtc - date.getTime();
}

function bucharestDate(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if ([year, month, day, hour, minute].some((value) => value === undefined || Number.isNaN(value))) {
    return new Date(Number.NaN);
  }
  const utcGuess = Date.UTC(year ?? 0, (month ?? 1) - 1, day, hour, minute);
  let result = new Date(utcGuess - timezoneOffsetMs(new Date(utcGuess)));
  result = new Date(utcGuess - timezoneOffsetMs(result));
  return result;
}

function isAvailability(event: CalendarEvent) {
  return event.status !== "cancelled" && event.summary?.trim().toUpperCase().startsWith("DISPONIBIL");
}

async function listEvents(timeMin: Date, timeMax: Date) {
  const params = new URLSearchParams({
    timeMin: timeMin.toISOString(),
    timeMax: timeMax.toISOString(),
    timeZone: TIMEZONE,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
  });
  const response = await fetch(`${GATEWAY_URL}/calendars/primary/events?${params}`, {
    headers: gatewayHeaders(),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Calendar events failed [${response.status}]: ${body}`);
    throw new Error("Nu am putut verifica acum calendarul. Încearcă din nou.");
  }
  const json = (await response.json()) as { items?: CalendarEvent[] };
  return (json.items ?? []).filter((event) => event.status !== "cancelled");
}

export const getAvailability = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }).parse(data))
  .handler(async ({ data }) => {
    const year = Number(data.month.slice(0, 4));
    const month = Number(data.month.slice(5, 7));
    const rangeStart = new Date(Date.UTC(year, month - 1, 1) - 24 * 60 * 60_000);
    const rangeEnd = new Date(Date.UTC(year, month + 1, 1) + 24 * 60 * 60_000);
    const events = await listEvents(rangeStart, rangeEnd);
    const openWindows = events.filter(isAvailability);
    const blockers = events.filter((event) => !isAvailability(event));
    const slotsByDate: Record<string, string[]> = {};

    for (const window of openWindows) {
      if (!window.start?.dateTime || !window.end?.dateTime) continue;
      const windowStart = new Date(window.start.dateTime).getTime();
      const windowEnd = new Date(window.end.dateTime).getTime();
      for (let slotStart = windowStart; slotStart + SLOT_MINUTES * 60_000 <= windowEnd; slotStart += SLOT_MINUTES * 60_000) {
        const slotEnd = slotStart + SLOT_MINUTES * 60_000;
        if (slotStart < Date.now()) continue;
        const blocked = blockers.some((event) => {
          if (!event.start?.dateTime || !event.end?.dateTime) return false;
          return slotStart < new Date(event.end.dateTime).getTime() && slotEnd > new Date(event.start.dateTime).getTime();
        });
        if (blocked) continue;
        const local = localParts(new Date(slotStart));
        if (!local.date.startsWith(`${data.month}-`)) continue;
        slotsByDate[local.date] = Array.from(new Set([...(slotsByDate[local.date] ?? []), local.time])).sort();
      }
    }

    return { month: data.month, slotsByDate };
  });

const bookingSchema = z.object({
  name: z.string().min(2).max(80),
  instagram: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).optional(),
  service: z.string().min(2).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(500).optional(),
});

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((data) => bookingSchema.parse(data))
  .handler(async ({ data }) => {
    const start = bucharestDate(data.date, data.time);
    if (Number.isNaN(start.getTime()) || start.getTime() < Date.now()) {
      throw new Error("Data sau ora programării nu este validă.");
    }
    const end = new Date(start.getTime() + SLOT_MINUTES * 60_000);

    const surroundingEvents = await listEvents(
      new Date(start.getTime() - 24 * 60 * 60_000),
      new Date(end.getTime() + 24 * 60 * 60_000),
    );
    const insideOpenWindow = surroundingEvents.some((event) => {
      if (!isAvailability(event) || !event.start?.dateTime || !event.end?.dateTime) return false;
      return start.getTime() >= new Date(event.start.dateTime).getTime() && end.getTime() <= new Date(event.end.dateTime).getTime();
    });
    const overlapsBlocker = surroundingEvents.some((event) => {
      if (isAvailability(event) || !event.start?.dateTime || !event.end?.dateTime) return false;
      return start.getTime() < new Date(event.end.dateTime).getTime() && end.getTime() > new Date(event.start.dateTime).getTime();
    });
    if (!insideOpenWindow || overlapsBlocker) {
      throw new Error("Ora aleasă nu mai este disponibilă. Alege alt interval.");
    }

    // 1. Creează evenimentul în Google Calendar
    const eventRes = await fetch(`${GATEWAY_URL}/calendars/primary/events`, {
      method: "POST",
      headers: gatewayHeaders(),
      body: JSON.stringify({
        summary: `Programare: ${data.service} — ${data.name}`,
        description: `Client: ${data.name}\nInstagram: ${data.instagram.startsWith("@") ? data.instagram : `@${data.instagram}`}\nTelefon: ${data.phone || "necompletat"}\nServiciu: ${data.service}\n${data.notes ? `Note: ${data.notes}\n` : ""}Plata se efectuează la finalul programării.`,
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
      instagram: data.instagram.startsWith("@") ? data.instagram : `@${data.instagram}`,
      phone: data.phone ?? "",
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
