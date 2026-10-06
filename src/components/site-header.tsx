import { Link } from "@tanstack/react-router";

// Linkurile cu „/#...” funcționează și de pe pagina principală, și de pe /galerie
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-4 border-ink bg-cream">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="/#top" className="font-display text-2xl uppercase tracking-tight">
          Mind <span className="text-vermilion">&amp;</span> Mani
        </a>
        <nav className="hidden items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.2em] md:flex">
          <a href="/#inspo" className="transition-colors hover:text-vermilion">
            Inspo
          </a>
          <Link
            to="/galerie"
            className="transition-colors hover:text-vermilion"
            activeProps={{ className: "text-vermilion" }}
          >
            Galerie
          </Link>
          <a href="/#preturi" className="transition-colors hover:text-vermilion">
            Prețuri
          </a>
          <a href="/#programari" className="transition-colors hover:text-vermilion">
            Programări
          </a>
          <a href="/#acreditare" className="transition-colors hover:text-vermilion">
            Acreditare
          </a>
        </nav>
        <a
          href="/#programari"
          className="border-2 border-ink bg-vermilion px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-cream shadow-[3px_3px_0_0_var(--color-ink)] transition-all hover:-translate-y-0.5 hover:bg-ink active:translate-y-0 active:shadow-none"
        >
          Programează-te
        </a>
      </div>
    </header>
  );
}
