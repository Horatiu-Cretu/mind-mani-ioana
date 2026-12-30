import { useEffect, useState } from "react";
import {
  aboneazaTelefon,
  dezaboneazaTelefon,
  iaCheiePush,
  testeazaMementoul,
  trimiteProba,
} from "@/lib/admin.functions";
import { PROGRAMARI } from "@/config/programari";
import { butonCls, butonTareCls } from "./piese";

type Stare = "se-verifica" | "instaleaza" | "nesuportat" | "blocat" | "oprit" | "pornit";

// Cheia vine ca text base64url; browserele mai vechi o acceptă doar ca octeți
function octeti(cheie: string) {
  const b64 = cheie.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "=")), (c) =>
    c.charCodeAt(0),
  );
}

async function salveazaAbonament(s: PushSubscription) {
  const k = s.toJSON().keys ?? {};
  await aboneazaTelefon({
    data: { endpoint: s.endpoint, p256dh: k["p256dh"] ?? "", auth: k["auth"] ?? "" },
  });
}

export function Notificari() {
  const [stare, setStare] = useState<Stare>("se-verifica");
  const [reg, setReg] = useState<ServiceWorkerRegistration | null>(null);
  const [cheie, setCheie] = useState("");
  const [ocupat, setOcupat] = useState(false);
  const [mesaj, setMesaj] = useState("");

  // Totul e pregătit înainte de apăsare: iPhone-ul arată întrebarea doar ca răspuns direct la un buton
  useEffect(() => {
    let activ = true;
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        const iphone = /iPhone|iPad/.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
        const instalata = window.matchMedia("(display-mode: standalone)").matches;
        setStare(iphone && !instalata ? "instaleaza" : "nesuportat");
        return;
      }
      try {
        const [r, k] = await Promise.all([
          navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }),
          iaCheiePush(),
        ]);
        if (!activ) return;
        setReg(r);
        setCheie(k.cheie);
        if (Notification.permission === "denied") return setStare("blocat");
        const s = await r.pushManager.getSubscription();
        if (s && Notification.permission === "granted") {
          // După o parolă nouă sau o reintrare, telefonul se leagă de sesiunea de acum
          await salveazaAbonament(s);
          if (activ) setStare("pornit");
        } else if (activ) setStare("oprit");
      } catch (e) {
        console.error("Notificări:", e);
        if (activ) setStare("nesuportat");
      }
    })();
    return () => {
      activ = false;
    };
  }, []);

  async function porneste() {
    if (!reg) return;
    setOcupat(true);
    setMesaj("");
    try {
      const raspuns = await Notification.requestPermission();
      if (raspuns !== "granted") {
        setStare(raspuns === "denied" ? "blocat" : "oprit");
        return;
      }
      const s = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: octeti(cheie),
      });
      await salveazaAbonament(s);
      setStare("pornit");
      await proba(s.endpoint);
    } catch (e) {
      console.error("Notificări:", e);
      setMesaj("Nu au pornit. Verifică internetul și încearcă din nou.");
    } finally {
      setOcupat(false);
    }
  }

  async function proba(endpoint?: string) {
    const e = endpoint ?? (await reg?.pushManager.getSubscription())?.endpoint;
    if (!e) return setStare("oprit");
    const { trimise } = await trimiteProba({ data: { endpoint: e } });
    setMesaj(
      trimise
        ? "Ți-am trimis una de probă. Ar trebui să apară în câteva secunde."
        : "Proba nu a plecat. Oprește notificările și pornește-le din nou.",
    );
  }

  async function probaMemento() {
    const e = (await reg?.pushManager.getSubscription())?.endpoint;
    if (!e) return setStare("oprit");
    await testeazaMementoul({ data: { endpoint: e } });
    setMesaj("Vine într-un minut. Poți închide aplicația până atunci.");
  }

  async function opreste() {
    setOcupat(true);
    setMesaj("");
    try {
      const s = await reg?.pushManager.getSubscription();
      if (s) {
        await dezaboneazaTelefon({ data: { endpoint: s.endpoint } });
        await s.unsubscribe();
      }
      setStare("oprit");
    } catch {
      setMesaj("Nu a mers. Încearcă din nou.");
    } finally {
      setOcupat(false);
    }
  }

  if (stare === "se-verifica") return null;
  const cutie = "mb-6 border-2 border-ink bg-paper p-4";
  const nota = mesaj && (
    <p role="status" className="mt-3 text-sm font-bold">
      {mesaj}
    </p>
  );

  if (stare === "pornit")
    return (
      <section aria-label="Notificări" className="mt-6 border-t-2 border-ink/30 pt-4">
        <p className="font-bold">Notificările sunt pornite pe telefonul ăsta</p>
        <ul className="mt-1 list-disc pl-5 text-sm leading-relaxed">
          <li>imediat, la fiecare programare sau cerere nouă</li>
          <li>seara, în jur de {PROGRAMARI.rezumatOra}:00, dacă ai programări a doua zi</li>
          <li>cu {PROGRAMARI.mementoMinute} de minute înainte de fiecare programare</li>
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={ocupat}
            className={butonCls}
            onClick={() => void proba().catch(() => setMesaj("Nu a mers. Încearcă din nou."))}
          >
            Trimite una de probă
          </button>
          <button
            type="button"
            disabled={ocupat}
            className={butonCls}
            onClick={() =>
              void probaMemento().catch(() => setMesaj("Testul nu a pornit. Încearcă din nou."))
            }
          >
            Testează mementoul
          </button>
          <button
            type="button"
            disabled={ocupat}
            className={butonCls}
            onClick={() => void opreste()}
          >
            Oprește
          </button>
        </div>
        {nota}
      </section>
    );

  return (
    <section aria-label="Notificări" className={cutie}>
      <p className="font-bold">
        {stare === "oprit" && "Vrei să afli imediat când se programează cineva?"}
        {stare === "instaleaza" && "Pentru notificări, pune aplicația pe ecranul telefonului"}
        {stare === "blocat" && "Notificările sunt blocate din setările telefonului"}
        {stare === "nesuportat" && "Browserul ăsta nu poate primi notificări"}
      </p>
      {stare === "oprit" && (
        <button
          type="button"
          disabled={ocupat}
          className={`${butonTareCls} mt-3 w-full`}
          onClick={() => void porneste()}
        >
          {ocupat ? "Un moment…" : "Pornește notificările"}
        </button>
      )}
      {stare === "instaleaza" && (
        <p className="mt-1 text-sm">
          În Safari apasă Share, apoi „Add to Home Screen”. Deschide aplicația de pe iconița nouă și
          butonul pentru notificări apare aici.
        </p>
      )}
      {stare === "blocat" && (
        <p className="mt-1 text-sm">
          Deschide setările telefonului, caută „Programări” la notificări, permite-le, apoi
          redeschide aplicația.
        </p>
      )}
      {stare === "nesuportat" && (
        <p className="mt-1 text-sm">
          Pe iPhone ai nevoie de iOS 16.4 sau mai nou; pe Android folosește Chrome. Emailurile vin
          în continuare.
        </p>
      )}
      {nota}
    </section>
  );
}
