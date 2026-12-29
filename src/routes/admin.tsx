import { useCallback, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Agenda } from "@/components/admin/agenda";
import { Intrare } from "@/components/admin/intrare";
import { OreleMele } from "@/components/admin/orele-mele";
import { sesiune } from "@/lib/admin.functions";

// Aplicația Ioanei. Pagina în sine nu conține date: fiecare cerere verifică sesiunea pe server.
export const Route = createFileRoute("/admin")({
  loader: () => sesiune(),
  head: () => ({
    meta: [
      { title: "Programări — Mind & Mani" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Programări" },
      { name: "theme-color", content: "#f2e4bd" },
    ],
    links: [{ rel: "manifest", href: "/admin.webmanifest" }],
  }),
  component: Admin,
});

function Admin() {
  const { intrata } = Route.useLoaderData();
  const router = useRouter();
  const [ecran, setEcran] = useState<"agenda" | "orele">("agenda");
  const reincarca = useCallback(() => void router.invalidate(), [router]);
  if (!intrata) return <Intrare gata={reincarca} />;
  return ecran === "orele" ? (
    <OreleMele inapoi={() => setEcran("agenda")} iesit={reincarca} />
  ) : (
    <Agenda iesit={reincarca} orele={() => setEcran("orele")} />
  );
}
