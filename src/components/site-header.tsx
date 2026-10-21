import { Link } from "@tanstack/react-router";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/contact";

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
      <a href="/#programare-rapida" className="shrink-0 transition-colors hover:text-vermilion">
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
        <div className="flex flex-col items-start">
          <a href="/#top" className="font-logo text-xl leading-none sm:text-2xl">
            Mind <span className="text-vermilion">&amp;</span> Mani
          </a>
          {/* La hover/focus handle-ul se aprinde în roz neon, ca să se vadă că e Instagram */}
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.08em] text-ink/65 outline-none transition-colors hover:text-neon focus-visible:text-neon"
          >
            <span>by</span>
            <span className="transition-[text-shadow] group-hover:[text-shadow:0_0_4px_var(--color-neon),0_0_10px_var(--color-neon)] group-focus-visible:[text-shadow:0_0_4px_var(--color-neon),0_0_10px_var(--color-neon)] motion-safe:group-hover:animate-[mm-neon-on_0.6s_ease-out]">
              {INSTAGRAM_HANDLE}
            </span>
          </a>
        </div>
        <nav className="hidden items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.2em] md:flex">
          <NavLinks />
        </nav>
        <a
          href="/#programare-rapida"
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
