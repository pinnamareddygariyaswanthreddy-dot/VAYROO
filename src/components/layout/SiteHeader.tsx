import { useState } from "react";
import { Link, NavLink } from "react-router";
import { ArrowUpRight, Menu } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

export function VayroMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <path d="M8 12h15l9 28 9-28h15L37 53H27z" fill="#f3f1ec" />
        <path d="M47 8h8L37 55h-8z" fill="#e10d22" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-[0.18em] text-white sm:text-2xl">VAYRO</span>
      {!compact && <span className="hidden border-l border-white/15 pl-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45 xl:inline">Beyond ordinary.</span>}
    </span>
  );
}

const links = [
  { to: "/", label: "Showroom", end: true },
  { to: "/studio", label: "3D Atelier", end: false },
  { to: "/fleet", label: "Fleet", end: false },
  { to: "/garage", label: "My garage", end: false },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08090d]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
        <Link to="/" aria-label="VAYRO home" className="flex min-h-11 items-center">
          <VayroMark />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `relative flex min-h-11 items-center text-xs font-bold uppercase tracking-[0.16em] transition ${isActive ? "text-white" : "text-white/60 hover:text-white"}`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && <span className="absolute bottom-1 left-0 right-0 mx-auto h-[2px] w-5 bg-[#e10d22]" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/fleet"
            className="hidden min-h-11 items-center gap-2 rounded bg-[#e10d22] px-5 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#c80b1c] sm:inline-flex"
          >
            Reserve a drive
            <ArrowUpRight size={15} />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded border border-white/15 text-white md:hidden"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="Navigate VAYRO">
        <div className="flex flex-col gap-2">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-12 items-center justify-between rounded border border-white/10 px-4 text-sm font-bold uppercase tracking-wider text-white hover:bg-white/5"
            >
              {l.label}
              <ArrowUpRight size={16} className="text-[#e10d22]" />
            </Link>
          ))}
          <Link
            to="/fleet"
            onClick={() => setMenuOpen(false)}
            className="mt-2 flex min-h-12 items-center justify-center gap-2 rounded bg-[#e10d22] px-4 text-xs font-bold uppercase tracking-wider text-white"
          >
            Reserve a drive <ArrowUpRight size={15} />
          </Link>
        </div>
      </Modal>
    </header>
  );
}
