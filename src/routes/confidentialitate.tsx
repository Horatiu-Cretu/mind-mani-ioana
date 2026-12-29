import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PROGRAMARI } from "@/config/programari";
import { DESCHIDE_SETARI } from "@/lib/consimtamant";
import { EMAIL_CONTACT, OPERATOR_DATE } from "@/lib/contact";

export const Route = createFileRoute("/confidentialitate")({
  head: () => ({
    meta: [{ title: "Confidențialitate și cookie-uri — Mind & Mani by Ioana" }],
  }),
  component: Confidentialitate,
});

function Sectiune({ titlu, children }: { titlu: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl uppercase leading-tight">{titlu}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-ink/85">{children}</div>
    </section>
  );
}

function Confidentialitate() {
  const email = (
    <a href={`mailto:${EMAIL_CONTACT}`} className="underline underline-offset-2">
      {EMAIL_CONTACT}
    </a>
  );
  return (
    <div className="min-h-screen bg-cream font-body text-ink antialiased">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <h1 className="font-display text-4xl uppercase leading-none sm:text-5xl">
          Confidențialitate și cookie-uri
        </h1>
        <p className="mt-4 leading-relaxed text-ink/85">
          Pe scurt: îți cer numele și telefonul ca să te pot programa. Nu le vând și nu le folosesc
          pentru reclame.
        </p>

        <Sectiune titlu="Cine răspunde de datele tale">
          <p>{OPERATOR_DATE || "Ioana, de la Mind & Mani by Ioana, manichiură în Cluj-Napoca."}</p>
          <p>Pentru orice întrebare sau cerere legată de date: {email}</p>
        </Sectiune>

        <Sectiune titlu="Ce date folosesc și de ce">
          <p>
            Numele, numărul de telefon, serviciul, ora aleasă și ce scrii în observații. Am nevoie
            de ele ca să îți fac programarea și să te contactez în legătură cu ea (executarea unui
            contract, art. 6 alin. 1 lit. b din GDPR).
          </p>
          <p>
            Dacă trimiți poze de inspirație, ajung pe emailul meu, atașate cererii. Nu se salvează
            în calendar.
          </p>
          <p>
            Te rog să nu scrii informații medicale în formular. Dacă ai o alergie sau o problemă la
            unghii, spune-mi direct, prin telefon sau mesaj.
          </p>
        </Sectiune>

        <Sectiune titlu="Cât timp le păstrez">
          <p>
            Datele din calendar se șterg automat la {PROGRAMARI.pastrareLuni} luni după programare.
            Le pot șterge și mai repede, dacă îmi ceri.
          </p>
        </Sectiune>

        <Sectiune titlu="Cine mai are acces">
          <p>
            Doar eu și serviciile tehnice pe care rulează site-ul: Vercel (găzduire), Neon (baza de
            date) și Resend (trimiterea emailurilor), plus furnizorul meu de email. Când te
            programezi, primesc și o notificare pe telefon, prin Apple sau Google; mesajul e
            criptat, deci ele nu îl pot citi. Când te programezi, primesc și o notificare pe
            telefon, prin Apple sau Google; mesajul e criptat, deci ele nu îl pot citi. Unele dintre
            ele sunt companii din SUA, caz în care transferul se face pe baza garanțiilor prevăzute
            de GDPR.
          </p>
        </Sectiune>

        <Sectiune titlu="Cookie-uri">
          <p>
            Alegerea ta din bannerul de cookie-uri se ține minte în browser, ca să nu te întreb la
            fiecare vizită. Pentru dovadă păstrez și un cod întâmplător, alegerea și data, fără nume
            sau adresă IP.
          </p>
          <p>
            Google Analytics și Amplitude pornesc numai dacă apeși „Accept”. Îmi arată câtă lume
            intră pe site, ce pagini vede și unde se oprește în formular. Nu le trimit numele sau
            telefonul tău. Poți refuza și faci programare la fel.
          </p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(DESCHIDE_SETARI))}
            className="border-2 border-ink bg-paper px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest hover:bg-mustard"
          >
            Schimbă alegerea
          </button>
        </Sectiune>

        <Sectiune titlu="Drepturile tale">
          <p>
            Poți cere oricând să vezi datele, să le corectez, să le șterg, să le restricționez sau
            să ți le trimit într-un format pe care îl poți folosi în altă parte. Scrie-mi la {email}{" "}
            și îți răspund în cel mult o lună.
          </p>
          <p>
            Dacă nu ești mulțumită de răspuns, poți face plângere la Autoritatea Națională de
            Supraveghere a Prelucrării Datelor cu Caracter Personal (
            <a href="https://www.dataprotection.ro" className="underline underline-offset-2">
              dataprotection.ro
            </a>
            ).
          </p>
        </Sectiune>
        <p className="mt-10 font-mono text-xs text-ink/60">Actualizată în decembrie 2026.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
