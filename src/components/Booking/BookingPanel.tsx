import { useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Check, Copy, Download, ShieldCheck } from "lucide-react";
import {
  ADDONS,
  PACKAGES,
  PAINTS,
  PACKAGE_IDS,
  calculateQuote,
  formatINR,
  offsetLocalISO,
  todayLocalISO,
  type AddonId,
  type PackageId,
} from "@contracts/booking";
import { trpc } from "@/providers/trpc";
import type { Vehicle } from "@db/schema";
import { copyText } from "@/lib/clipboard";

const CITIES = ["Mumbai", "Bengaluru", "New Delhi", "Hyderabad", "Pune", "Goa"];

export function BookingPanel({ vehicle }: { vehicle: Vehicle }) {
  const [searchParams] = useSearchParams();
  const initialHex = searchParams.get("paint") || PAINTS[0].hex;
  const initialPaint = PAINTS.find((p) => p.hex.toLowerCase() === initialHex.toLowerCase());
  const rawPackage = searchParams.get("package") as PackageId | null;
  const initialPackage = rawPackage && PACKAGE_IDS.includes(rawPackage) ? rawPackage : "signature";

  const [startDate, setStartDate] = useState(offsetLocalISO(7));
  const [days, setDays] = useState(2);
  const [packageId, setPackageId] = useState<PackageId>(initialPackage);
  const [addonIds, setAddonIds] = useState<AddonId[]>([]);
  const [paintHex, setPaintHex] = useState(initialPaint?.hex || (initialHex.startsWith("#") ? initialHex : PAINTS[0].hex));
  const [paintName, setPaintName] = useState(searchParams.get("paintName") || initialPaint?.name || PAINTS[0].name);
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState(CITIES[0]);
  const [notes, setNotes] = useState("");
  const [copied, setCopied] = useState(false);

  const utils = trpc.useUtils();
  const createBooking = trpc.vayro.booking.create.useMutation();

  const safeDays = Number.isFinite(days) ? Math.min(21, Math.max(1, Math.round(days))) : 2;
  const quoteInput = useMemo(
    () => ({ slug: vehicle.slug, startDate, days: safeDays, packageId, addonIds }),
    [vehicle.slug, startDate, safeDays, packageId, addonIds],
  );
  const localQuote = useMemo(
    () => calculateQuote({ ratePerDay: vehicle.pricePerDay, days: safeDays, packageId, addonIds }),
    [vehicle.pricePerDay, safeDays, packageId, addonIds],
  );

  const quoteQuery = trpc.vayro.booking.quote.useQuery(quoteInput, {
    enabled: Boolean(startDate),
    retry: 0,
    refetchOnWindowFocus: false,
  });
  const serverResult = quoteQuery.data;
  const shownQuote = serverResult?.quote || localQuote;
  const unavailable = Boolean(serverResult && !serverResult.available);

  const toggleAddon = (id: AddonId) => {
    setAddonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const choosePaint = (hex: string, name: string) => {
    setPaintHex(hex);
    setPaintName(name);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (unavailable || createBooking.isPending) return;
    createBooking.mutate(
      {
        ...quoteInput,
        customerName,
        email,
        phone,
        city,
        paintName,
        paintHex,
        notes: notes || undefined,
      },
      {
        onSuccess: () => {
          utils.vayro.fleet.detail.invalidate({ slug: vehicle.slug });
          utils.vayro.booking.quote.invalidate();
        },
      },
    );
  };

  const result = createBooking.data;

  const downloadPass = () => {
    if (!result) return;
    const b = result.booking;
    const v = result.vehicle;
    const text = [
      "VAYRO — BEYOND ORDINARY.",
      "PRIVATE EXPERIENCE RESERVATION PASS",
      "----------------------------------------",
      `Reference: ${b.reference}`,
      `Guest: ${b.customerName}`,
      `Vehicle: ${v.name}`,
      `Handover city: ${b.city}`,
      `Pick-up date: ${b.startDate}`,
      `Duration: ${b.days} day(s)`,
      `Package: ${PACKAGES.find((p) => p.id === b.packageId)?.name || b.packageId}`,
      `Finish: ${b.paintName} (${b.paintHex})`,
      `Status: ${b.status.toUpperCase()}`,
      `Estimated experience total: ${formatINR(b.total)}`,
      "",
      "Demonstration reservation stored in the VAYRO database. No payment collected.",
      "Retrieve or cancel at: /#/garage",
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${b.reference}-VAYRO-pass.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (result) {
    const b = result.booking;
    return (
      <section id="reserve" className="scroll-mt-28 border border-[#e10d22]/50 bg-[#0f1118] p-5 sm:p-7" aria-live="polite">
        <div className="inline-flex items-center gap-2 rounded bg-[#e10d22]/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#ff6b7a]">
          <Check size={14} /> Reservation confirmed in database
        </div>
        <h2 className="mt-5 text-2xl font-bold text-white">You’re on the list, {b.customerName.split(" ")[0]}.</h2>
        <p className="mt-2 text-sm text-white/65">Save your reference code. No payment has been charged.</p>

        <div className="mt-6 border-y border-white/15 bg-black/35 py-5 text-center">
          <div className="text-[11px] uppercase tracking-[0.25em] text-white/45">Your VAYRO reference</div>
          <div className="mt-2 font-display text-3xl font-extrabold tracking-[0.12em] text-white sm:text-4xl">{b.reference}</div>
          <div className="mx-auto mt-3 flex h-6 w-40 items-end justify-center gap-[3px] opacity-45" aria-hidden="true">
            {[2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 4].map((w, i) => (
              <span key={i} className="bg-white" style={{ width: w, height: "100%" }} />
            ))}
          </div>
        </div>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-white/50">Model</dt><dd className="text-right font-semibold text-white">{result.vehicle.name}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-white/50">Pick-up</dt><dd className="text-right text-white">{b.startDate} · {b.city}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-white/50">Duration</dt><dd className="text-right text-white">{b.days} day(s)</dd></div>
          <div className="flex items-center justify-between gap-4"><dt className="text-white/50">Finish</dt><dd className="flex items-center gap-2 text-white"><span className="h-3 w-3 rounded-full border border-white/30" style={{ background: b.paintHex }} />{b.paintName}</dd></div>
          <div className="flex justify-between gap-4 border-t border-white/10 pt-3 text-base"><dt className="text-white/70">Experience total</dt><dd className="font-bold text-white">{formatINR(b.total)}</dd></div>
        </dl>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={async () => setCopied(await copyText(b.reference))}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-white/20 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/5"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy reference"}
          </button>
          <button type="button" onClick={downloadPass} className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-white/20 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/5">
            <Download size={14} /> Download pass
          </button>
        </div>
        <Link
          to={`/garage?reference=${encodeURIComponent(b.reference)}`}
          className="mt-3 flex min-h-12 items-center justify-center rounded bg-[#e10d22] px-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#c40b1b]"
        >
          Manage in My garage
        </Link>
        <button type="button" onClick={() => createBooking.reset()} className="mt-3 min-h-11 w-full text-xs font-semibold text-white/55 underline underline-offset-4 hover:text-white">
          Make another reservation
        </button>
      </section>
    );
  }

  return (
    <section id="reserve" className="scroll-mt-28 border border-white/12 bg-[#0e1016] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e10d22]">Private experience desk</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Reserve {vehicle.name.replace("VAYRO ", "")}</h2>
        </div>
        <div className="text-right">
          <div className="font-display text-xl font-bold text-white">{formatINR(vehicle.pricePerDay)}</div>
          <div className="text-[11px] text-white/45">per day</div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-white/75">
            Pick-up date
            <input
              type="date"
              required
              min={todayLocalISO()}
              max={offsetLocalISO(365)}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-2 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white"
            />
          </label>
          <label className="block text-xs font-semibold text-white/75">
            Duration (days)
            <input
              type="number"
              required
              min={1}
              max={21}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="mt-2 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white"
            />
          </label>
        </div>

        <div>
          <span className="text-xs font-semibold text-white/75">Experience package</span>
          <div className="mt-2 space-y-2">
            {PACKAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPackageId(p.id)}
                aria-pressed={packageId === p.id}
                className={`w-full rounded border px-3.5 py-3 text-left transition ${packageId === p.id ? "border-[#e10d22] bg-[#e10d22]/10" : "border-white/10 bg-black/20 hover:border-white/25"}`}
              >
                <div className="flex items-center justify-between gap-3 text-sm font-semibold text-white">
                  <span>{p.name}</span>
                  <span className="text-xs text-white/70">{p.fee ? `+ ${formatINR(p.fee)}` : "Included"}</span>
                </div>
                <p className="mt-1 text-xs text-white/50">{p.tagline}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold text-white/75">Preferred finish</span>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PAINTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => choosePaint(p.hex, p.name)}
                aria-pressed={paintHex === p.hex}
                aria-label={`Preferred finish ${p.name}`}
                title={p.name}
                className={`flex h-11 w-11 items-center justify-center rounded-full border ${paintHex === p.hex ? "border-white ring-2 ring-[#e10d22]" : "border-white/15"}`}
              >
                <span className="h-6 w-6 rounded-full" style={{ background: p.hex }} />
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-white/45">Selected: {paintName}</p>
        </div>

        <div>
          <span className="text-xs font-semibold text-white/75">Add-ons</span>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            {ADDONS.map((a) => (
              <label key={a.id} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded border border-white/10 px-3 py-2 text-xs text-white/80 hover:bg-white/[0.03]">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={addonIds.includes(a.id)} onChange={() => toggleAddon(a.id)} className="h-4 w-4 accent-[#e10d22]" />
                  <span>{a.name}</span>
                </span>
                <span className="shrink-0 text-white/50">+{formatINR(a.rate)}{a.unit === "day" ? "/d" : ""}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Live quote breakdown */}
        <div className="rounded border border-white/10 bg-black/30 p-4 text-xs" aria-live="polite">
          <div className="mb-2 flex items-center justify-between text-white/45">
            <span className="uppercase tracking-wider">Live quote</span>
            <span>{quoteQuery.isFetching ? "Checking dates…" : serverResult ? (serverResult.available ? "Available for these dates" : "Dates unavailable") : "Estimate"}</span>
          </div>
          {shownQuote.lines.map((line) => (
            <div key={line.label} className="flex justify-between py-1 text-white/70"><span>{line.label}</span><span>{formatINR(line.amount)}</span></div>
          ))}
          {shownQuote.discount > 0 && (
            <div className="flex justify-between py-1 text-emerald-300"><span>Multi-day saving ({Math.round(shownQuote.discountRate * 100)}%)</span><span>−{formatINR(shownQuote.discount)}</span></div>
          )}
          <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
            <span>Total estimate</span>
            <span>{formatINR(shownQuote.total)}</span>
          </div>
        </div>

        {unavailable && serverResult && (
          <div role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs leading-relaxed text-red-200">
            Already reserved for overlapping dates: {serverResult.conflicts.map((c) => `${c.startDate} → ${c.lastDay}`).join(", ")}. Choose another pick-up date or shorter duration.
          </div>
        )}
        {quoteQuery.isError && (
          <p role="status" className="rounded border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-100">Could not pre-check dates right now. Your submission will still be verified securely by the server.</p>
        )}

        <div className="space-y-3 border-t border-white/10 pt-4">
          <label className="block text-xs font-semibold text-white/75">
            Full name
            <input type="text" required minLength={2} maxLength={100} autoComplete="name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Aarav Mehta" className="mt-1.5 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white placeholder:text-white/25" />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-white/75">
              Email
              <input type="email" required maxLength={255} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1.5 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white placeholder:text-white/25" />
            </label>
            <label className="block text-xs font-semibold text-white/75">
              Phone
              <input type="tel" required pattern="[+()0-9\s-]{7,24}" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="mt-1.5 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white placeholder:text-white/25" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-white/75">
            Handover city
            <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1.5 min-h-11 w-full rounded border border-white/15 bg-[#08090d] px-3 text-sm text-white">
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-white/75">
            Notes for concierge <span className="font-normal text-white/40">(optional)</span>
            <textarea rows={2} maxLength={600} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Arrival time, hotel handover, preferred route…" className="mt-1.5 w-full rounded border border-white/15 bg-[#08090d] px-3 py-2.5 text-sm text-white placeholder:text-white/25" />
          </label>
        </div>

        {createBooking.isError && (
          <div role="alert" className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs leading-relaxed text-red-200">
            {createBooking.error.message || "Reservation failed. Please review your details and try again."}
          </div>
        )}

        <button
          type="submit"
          disabled={unavailable || createBooking.isPending}
          className="flex min-h-12 w-full items-center justify-center rounded bg-[#e10d22] px-4 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-[#c40b1b] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {createBooking.isPending ? "Creating reservation…" : unavailable ? "Dates unavailable — change dates" : "Confirm reservation"}
        </button>
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-white/45">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-white/55" />
          No online payment. Stored in the live VAYRO database with overlap protection; retrieve or cancel anytime in My garage.
        </p>
      </form>
    </section>
  );
}
