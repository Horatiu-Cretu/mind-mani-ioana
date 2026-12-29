// Primește notificările pentru aplicația Ioanei. Nu salvează pagini offline.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let n = {};
  try {
    n = e.data ? e.data.json() : {};
  } catch {
    // iPhone-ul cere să arătăm ceva la fiecare push, chiar dacă mesajul nu se poate citi
  }
  e.waitUntil(
    self.registration.showNotification(n.titlu || "Mind & Mani", {
      body: n.text || "Ai ceva nou în aplicație.",
      icon: "/favicon.png",
      lang: "ro",
      data: { url: n.data ? `/admin?data=${n.data}` : "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/admin", self.location.origin).href;
  e.waitUntil(
    (async () => {
      const ferestre = await self.clients.matchAll({ type: "window" });
      const deschisa = ferestre.find((f) => new URL(f.url).pathname.startsWith("/admin"));
      if (deschisa) {
        await deschisa.focus();
        deschisa.postMessage({ tip: "deschide", url });
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
