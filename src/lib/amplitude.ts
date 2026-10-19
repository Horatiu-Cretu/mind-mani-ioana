import { init } from "@amplitude/analytics-browser";

// Public browser key (it ships to every visitor anyway), kept in code like GA_MEASUREMENT_ID
// because .env.local is gitignored and never reaches the Lovable build.
const AMPLITUDE_API_KEY = "a4f7efe1e7b01190e20bb9adb9cb3ed8";

declare global {
  interface Window {
    // Set by GA_LOADER in __root.tsx for real production visitors only.
    __trackingAllowed?: boolean;
  }
}

let initialized = false;

// Browser-only: call from an effect so SSR never touches the SDK.
export function initAmplitude() {
  if (initialized) return;
  initialized = true;
  if (!window.__trackingAllowed) return;

  init(AMPLITUDE_API_KEY, {
    serverZone: "US",
    autocapture: true,
  });
}
