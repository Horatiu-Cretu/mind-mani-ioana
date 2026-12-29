import { init, setOptOut, track } from "@amplitude/analytics-browser";

// Public browser key (it ships to every visitor anyway), kept in code like GA_MEASUREMENT_ID
// so the build doesn't depend on an env var.
const AMPLITUDE_API_KEY = "a4f7efe1e7b01190e20bb9adb9cb3ed8";

declare global {
  interface Window {
    // Set by GA_LOADER in __root.tsx: false for bots, previews and opted-out browsers
    __trackingAllowed?: boolean;
    __pornesteGA?: () => void;
  }
}

let initialized = false;

// Browser-only. Pornește ambele analize, doar după „Accept” în bannerul de cookies.
export function pornesteAnaliza() {
  if (initialized || !window.__trackingAllowed) return;
  initialized = true;
  window.__pornesteGA?.();
  init(AMPLITUDE_API_KEY, { serverZone: "US", autocapture: true });
}

export function opresteAnaliza() {
  if (initialized) setOptOut(true);
}

// Folosește mereu asta, nu `track` direct: Amplitude ține minte evenimentele de dinainte de pornire
// și le-ar trimite după accept, deși la momentul lor nu exista acordul
export function urmareste(eveniment: string, date?: Record<string, unknown>) {
  if (initialized) track(eveniment, date);
}
