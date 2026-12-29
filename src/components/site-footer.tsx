import { Link } from "@tanstack/react-router";
import { DESCHIDE_SETARI } from "@/lib/consimtamant";
import { INSTAGRAM_HANDLE } from "@/lib/contact";

export function SiteFooter() {
  const linkCls = "underline-offset-4 transition-colors hover:text-cream hover:underline";
  return (
    <footer className="border-t-4 border-ink bg-ink py-8 text-cream">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
        <p className="font-logo text-2xl">
          Mind <span className="text-vermilion">&amp;</span> Mani{" "}
          <span className="text-cream/50">by Ioana</span>
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] font-bold text-cream/70">
          <Link to="/confidentialitate" className={linkCls}>
            Confidențialitate
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(DESCHIDE_SETARI))}
            className={linkCls}
          >
            Setări cookies
          </button>
        </div>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-cream/50">
          <span className="font-display text-base font-normal normal-case tracking-wide">
            {INSTAGRAM_HANDLE}
          </span>{" "}
          · © 2026
        </p>
      </div>
    </footer>
  );
}
