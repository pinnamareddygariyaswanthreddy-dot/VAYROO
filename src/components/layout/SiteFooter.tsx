import { useState } from "react";
import { Link } from "react-router";
import { ArrowUp } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { VayroMark } from "./SiteHeader";

export function SiteFooter() {
  const [creditsOpen, setCreditsOpen] = useState(false);
  return (
    <footer className="border-t border-white/10 bg-[#06070a]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8 sm:py-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <VayroMark />
            <p className="mt-5 max-w-sm text-2xl font-bold leading-tight text-white sm:text-3xl">BEYOND ORDINARY.</p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/55">
              An interactive automotive showroom and driving-experience atelier. Reservations are stored in a live database; no payment is collected. Concept Collection entries are labelled photographic design studies.
            </p>
          </div>
          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">Explore</h3>
            <ul className="mt-4 space-y-1 text-sm text-white/80">
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/studio">3D Atelier</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/fleet">The fleet</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/" state={{ section: "concepts" }}>Concept Collection</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/" state={{ section: "concierge" }}>Concierge</Link></li>
            </ul>
          </div>
          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">Models</h3>
            <ul className="mt-4 space-y-1 text-sm text-white/80">
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/fleet/hyperion-gt">Hyperion GT · 3D</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/fleet/corsa-458">Corsa 458 · 3D</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/fleet/elva-aero">Elva Aero · Study</Link></li>
              <li><Link className="inline-flex min-h-11 items-center hover:text-[#e10d22]" to="/garage">Retrieve a reservation</Link></li>
            </ul>
          </div>
          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">Details</h3>
            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="mt-4 flex min-h-11 items-center text-left text-sm text-white/80 hover:text-[#e10d22]"
            >
              3D model credits &amp; licences
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
              className="mt-2 flex min-h-11 items-center gap-2 text-sm text-white/80 hover:text-white"
            >
              <ArrowUp size={15} /> Back to top
            </button>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/45">
          <span>© {new Date().getFullYear()} VAYRO Automobiles — demonstration experience.</span>
          <span className="font-mono uppercase tracking-widest">VAYRO · Beyond ordinary.</span>
        </div>
      </div>

      <Modal open={creditsOpen} onClose={() => setCreditsOpen(false)} title="3D models, imagery & font credits">
        <div className="space-y-4 text-sm leading-relaxed text-white/75">
          <div>
            <h3 className="font-bold text-white">VAYRO Hyperion GT — Khronos Car Concept</h3>
            <p className="mt-1">Base concept car by Unity Fan (CC0); refined and prepared by Eric Chadwick, Darmstadt Graphics Group GmbH (2024), under CC BY 4.0. Distributed in the Khronos glTF Sample Assets collection. Adapted with custom VAYRO paint materials, plate texture and hidden steering emblem.</p>
          </div>
          <div>
            <h3 className="font-bold text-white">VAYRO Corsa 458 — Ferrari 458 Italia model</h3>
            <p className="mt-1">Ferrari 458 Italia model by Sketchfab creator vicent091036, distributed in the official Three.js example repository and used in Three.js’ car-materials example. Adapted with custom real-time physical materials and studio lighting.</p>
          </div>
          <div>
            <h3 className="font-bold text-white">Concept Collection imagery</h3>
            <p className="mt-1">Four vehicle photographs supplied by the project owner and clearly labelled as photographic design studies. Studio renders for the two 3D models were rendered live in Three.js on this site.</p>
          </div>
          <div>
            <h3 className="font-bold text-white">Typography &amp; icons</h3>
            <p className="mt-1">Syne and Manrope typefaces via Fontsource (SIL Open Font License). Icons by Lucide (ISC licence).</p>
          </div>
        </div>
      </Modal>
    </footer>
  );
}
