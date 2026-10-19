import { initAll } from "@amplitude/unified";

let initialized = false;

// Browser-only: call from an effect so SSR never touches the SDK.
export function initAmplitude() {
  if (initialized) return;
  initialized = true;

  const amplitudeKey = import.meta.env["VITE_AMPLITUDE_API_KEY"];
  if (!amplitudeKey) {
    console.error("[amplitude] VITE_AMPLITUDE_API_KEY is not set — no events will be sent");
    return;
  }
  initAll(amplitudeKey, {
    serverZone: "US",
    analytics: { autocapture: true },
    sessionReplay: { sampleRate: 1 },
  });
}
