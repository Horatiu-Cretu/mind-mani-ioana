import { Link } from "@tanstack/react-router";
import { Instagram } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const INSTAGRAM_URL = "https://www.instagram.com/ioana__iacob/";

function InstagramPopup() {
  return (
    <Dialog>
      <DialogTrigger
        aria-label="Instagram"
        className="grid size-10 place-items-center border-2 border-ink bg-powder-pink shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-vermilion hover:text-cream active:translate-y-0 active:shadow-none"
      >
        <Instagram className="size-5" strokeWidth={2.5} />
      </DialogTrigger>
      <DialogContent className="rounded-none border-4 border-ink bg-paper p-8 shadow-[6px_6px_0_0_var(--color-ink)]">
        <DialogTitle className="font-display text-3xl uppercase tracking-tight">
          Hai pe <span className="text-vermilion">Instagram</span>
        </DialogTitle>
        <DialogDescription className="font-mono text-xs leading-relaxed text-ink/60">
          Seturi noi, inspirație și răspunsuri rapide în DM.
        </DialogDescription>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 border-2 border-ink bg-ink px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[4px_4px_0_0_var(--color-vermilion)] transition-all hover:-translate-y-0.5 hover:bg-vermilion active:translate-y-0 active:shadow-none"
        >
          <Instagram className="size-4" /> @ioana__iacob
        </a>
      </DialogContent>
    </Dialog>
  );
}

function NavLinks() {
  return (
    <>
      <a href="/#inspo" className="shrink-0 transition-colors hover:text-vermilion">
        Inspo
      </a>
      <Link
        to="/galerie"
        className="shrink-0 transition-colors hover:text-vermilion"
        activeProps={{ className: "text-vermilion" }}
      >
        Galerie
      </Link>
      <a href="/#preturi" className="shrink-0 transition-colors hover:text-vermilion">
        Prețuri
      </a>
      <a href="/#programari" className="shrink-0 transition-colors hover:text-vermilion">
        Programări
      </a>
      <a href="/#acreditare" className="shrink-0 transition-colors hover:text-vermilion">
        Acreditare
      </a>
    </>
  );
}

// Linkurile cu „/#...” funcționează și de pe pagina principală, și de pe /galerie
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-4 border-ink bg-cream">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <InstagramPopup />
          <a href="/#top" className="font-display text-2xl uppercase tracking-tight">
            Mind <span className="text-vermilion">&amp;</span> Mani
          </a>
        </div>
        <nav className="hidden items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.2em] md:flex">
          <NavLinks />
        </nav>
        <a
          href="/#programari"
          className="border-2 border-ink bg-vermilion px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none"
        >
          Programează-te
        </a>
      </div>
      {/* Pe mobil linkurile stau într-o bară subțire sub logo, lipită de header la scroll */}
      <nav className="flex items-center justify-between gap-4 overflow-x-auto border-t-2 border-ink px-5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] [scrollbar-width:none] md:hidden">
        <NavLinks />
      </nav>
    </header>
  );
}
