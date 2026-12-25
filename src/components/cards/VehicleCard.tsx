import { Link } from "react-router";
import { ArrowUpRight, Box, Check, Plus } from "lucide-react";
import { formatINR } from "@contracts/booking";
import type { Vehicle } from "@db/schema";

export function VehicleCard({
  vehicle,
  comparing = false,
  onToggleCompare,
}: {
  vehicle: Vehicle;
  comparing?: boolean;
  onToggleCompare?: (vehicle: Vehicle) => void;
}) {
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden border border-white/10 bg-[#0e1016] transition duration-300 hover:border-white/25">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#08090d]">
        <Link to={`/fleet/${vehicle.slug}`} aria-label={`View ${vehicle.name}`} className="block h-full w-full">
          <img
            src={vehicle.image}
            alt={vehicle.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.045]"
          />
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" />
        <div className="pointer-events-none absolute left-3.5 top-3.5">
          <span className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-md ${vehicle.model3d ? "bg-[#e10d22] text-white" : "bg-black/65 text-white/85 ring-1 ring-white/15"}`}>
            {vehicle.model3d && <Box size={11} />}
            {vehicle.badge}
          </span>
        </div>
        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(vehicle)}
            aria-pressed={comparing}
            className={`absolute right-2.5 top-2.5 inline-flex min-h-11 items-center gap-1.5 rounded border px-3 text-xs font-semibold backdrop-blur-md transition ${comparing ? "border-[#e10d22] bg-[#e10d22] text-white" : "border-white/20 bg-black/65 text-white/90 hover:bg-black/85"}`}
          >
            {comparing ? <Check size={14} /> : <Plus size={14} />}
            {comparing ? "Added" : "Compare"}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">{vehicle.name}</h3>
            <p className="mt-0.5 text-xs text-white/50">{vehicle.subtitle}</p>
          </div>
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-white/45">{vehicle.category}</span>
        </div>

        <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-3 text-center">
          <div>
            <div className="font-display text-base font-bold text-white">{vehicle.powerHp}<span className="text-xs text-white/45"> hp</span></div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-white/45">Power</div>
          </div>
          <div>
            <div className="font-display text-base font-bold text-white">{vehicle.zeroToHundred}s</div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-white/45">0–100 km/h</div>
          </div>
          <div>
            <div className="font-display text-base font-bold text-white">{vehicle.topSpeedKph}</div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-white/45">km/h max</div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            <span className="text-lg font-bold text-white">{formatINR(vehicle.pricePerDay)}</span>
            <span className="text-xs text-white/50"> / day</span>
          </div>
          <Link
            to={`/fleet/${vehicle.slug}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-white transition hover:border-[#e10d22] hover:bg-[#e10d22]"
          >
            {vehicle.model3d ? "Open in 3D" : "Explore"}
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
