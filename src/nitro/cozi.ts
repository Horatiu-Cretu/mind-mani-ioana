import { definePlugin } from "nitro";
import { PROGRAMARI } from "@/config/programari";
import type { Mesaj } from "@/lib/mementouri.server";

// Aici ajung mesajele din Vercel Queues. Funcția care le primește e privată: doar Vercel o poate chema.
export default definePlugin((nitro) => {
  nitro.hooks.hook("vercel:queue", async ({ message, metadata }) => {
    const { primeste, rulareZilnica } = await import("@/lib/mementouri.server");
    if (metadata.topicName === PROGRAMARI.coadaZilnica) {
      await rulareZilnica(new Date((message as { scheduledAt: string }).scheduledAt));
    } else {
      await primeste(message as Mesaj);
    }
  });
});
