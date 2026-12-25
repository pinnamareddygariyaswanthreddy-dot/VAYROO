import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowUpRight, Check, Copy, Download, DoorOpen, RotateCw } from "lucide-react";
import { PAINTS, type PaintOption } from "@contracts/booking";
import { CarStage } from "./CarStage";
import { CAMERA_PRESETS, type CameraPreset, type CarStageHandle, type LightingMode, type Model3DKey, type StageConfig } from "./studioTypes";
import { copyText } from "@/lib/clipboard";

const RIM_FINISHES = [
  { label: "Forged Silver", hex: "#cfd4dc" },
  { label: "Satin Black", hex: "#1e2027" },
  { label: "Gunmetal", hex: "#555c68" },
  { label: "Bronze", hex: "#a67c52" },
];

const CALIPER_FINISHES = [
  { label: "Rosso", hex: "#e10d22" },
  { label: "Giallo", hex: "#f5c518" },
  { label: "Carbon", hex: "#262932" },
  { label: "Ice", hex: "#c9e7ff" },
];

const LIGHTING_OPTIONS: Array<{ id: LightingMode; label: string }> = [
  { id: "studio", label: "Softbox studio" },
  { id: "crimson", label: "Crimson noir" },
  { id: "daylight", label: "Atelier daylight" },
];

function paintFromHex(hex: string | null): PaintOption {
  return PAINTS.find((p) => p.hex.toLowerCase() === (hex || "").toLowerCase()) || PAINTS[0];
}

function modelFromParam(value: string | null): Model3DKey {
  return value === "corsa" || value === "corsa-458" ? "corsa" : "hyperion";
}

export function StudioExperience({
  initialModel = "hyperion",
  detailed = false,
  className = "",
}: {
  initialModel?: Model3DKey;
  detailed?: boolean;
  className?: string;
}) {
  const [searchParams] = useSearchParams();
  const initialPaint = paintFromHex(searchParams.get("paint"));
  const [model, setModel] = useState<Model3DKey>(() => (searchParams.get("model") ? modelFromParam(searchParams.get("model")) : initialModel));
  const [paint, setPaint] = useState<PaintOption>(initialPaint);
  const [customHex, setCustomHex] = useState<string | null>(null);
  const [metalness, setMetalness] = useState(initialPaint.metalness);
  const [roughness, setRoughness] = useState(initialPaint.roughness);
  const [iridescence, setIridescence] = useState(initialPaint.iridescence);
  const [rimHex, setRimHex] = useState(RIM_FINISHES[0].hex);
  const [caliperHex, setCaliperHex] = useState(CALIPER_FINISHES[0].hex);
  const [lighting, setLighting] = useState<LightingMode>("studio");
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [view, setView] = useState<CameraPreset>("hero");
  const [viewNonce, setViewNonce] = useState(0);
  const [feedback, setFeedback] = useState("");
  const stageRef = useRef<CarStageHandle | null>(null);
  const feedbackTimer = useRef<number | undefined>(undefined);

  const effectivePaintName = customHex ? "Bespoke Mix" : paint.name;
  const effectiveHex = customHex || paint.hex;
  const effectiveAccent = customHex ? "#15161c" : paint.accentHex;
  const effectiveCode = customHex ? "VR-CUSTOM" : paint.code;

  const stageConfig: StageConfig = useMemo(
    () => ({
      model,
      paintName: effectivePaintName,
      paintHex: effectiveHex,
      accentHex: effectiveAccent,
      paintCode: effectiveCode,
      metalness,
      roughness,
      iridescence: customHex ? 0 : iridescence,
      rimHex,
      caliperHex,
      lighting,
      doorsOpen: model === "hyperion" ? doorsOpen : false,
      autoRotate,
      view,
      viewNonce,
    }),
    [model, effectivePaintName, effectiveHex, effectiveAccent, effectiveCode, metalness, roughness, iridescence, customHex, rimHex, caliperHex, lighting, doorsOpen, autoRotate, view, viewNonce],
  );

  const vehicleSlug = model === "hyperion" ? "hyperion-gt" : "corsa-458";
  const reserveHref = `/fleet/${vehicleSlug}?paint=${encodeURIComponent(effectiveHex)}&paintName=${encodeURIComponent(effectivePaintName)}&paintCode=${encodeURIComponent(effectiveCode)}`;
  const atelierHref = `/studio?model=${model}&paint=${encodeURIComponent(effectiveHex)}`;

  const notify = (msg: string) => {
    setFeedback(msg);
    window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setFeedback(""), 3200);
  };

  const selectPaint = (p: PaintOption) => {
    setPaint(p);
    setCustomHex(null);
    setMetalness(p.metalness);
    setRoughness(p.roughness);
    setIridescence(p.iridescence);
  };

  const chooseView = (v: CameraPreset) => {
    setView(v);
    setViewNonce((n) => n + 1);
  };

  const downloadRender = () => {
    const data = stageRef.current?.capture() || "";
    if (!data) {
      notify("3D render is still loading — try again in a moment.");
      return;
    }
    const a = document.createElement("a");
    a.href = data;
    a.download = `VAYRO-${model}-${effectivePaintName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify("Studio render downloaded as PNG.");
  };

  const shareSpec = async () => {
    const url = `${window.location.origin}/#/studio?model=${model}&paint=${encodeURIComponent(effectiveHex)}`;
    const ok = await copyText(url);
    notify(ok ? "Configuration link copied to clipboard." : "Could not access clipboard — copy the address bar URL.");
  };

  return (
    <div className={`studio-shell border border-white/10 bg-[#0c0d12] ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose 3D car model">
          <button
            type="button"
            onClick={() => setModel("hyperion")}
            aria-pressed={model === "hyperion"}
            className={`min-h-11 rounded px-4 text-xs font-bold uppercase tracking-[0.14em] transition ${model === "hyperion" ? "bg-[#e10d22] text-white" : "bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white"}`}
          >
            Hyperion GT
          </button>
          <button
            type="button"
            onClick={() => {
              setModel("corsa");
              setDoorsOpen(false);
            }}
            aria-pressed={model === "corsa"}
            className={`min-h-11 rounded px-4 text-xs font-bold uppercase tracking-[0.14em] transition ${model === "corsa" ? "bg-[#e10d22] text-white" : "bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white"}`}
          >
            Corsa 458
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            className={`inline-flex min-h-11 items-center gap-2 rounded border px-3 font-medium transition ${autoRotate ? "border-white/25 bg-white/10 text-white" : "border-white/10 text-white/65 hover:text-white"}`}
          >
            <RotateCw size={14} className={autoRotate ? "animate-spin [animation-duration:7s]" : ""} />
            Turntable {autoRotate ? "on" : "off"}
          </button>
          <Link
            to={atelierHref}
            className="inline-flex min-h-11 items-center gap-1 rounded border border-white/10 px-3 font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            {detailed ? "Atelier mode" : "Full 3D atelier"}
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      <div className="relative">
        <CarStage
          ref={stageRef}
          config={stageConfig}
          className={detailed ? "h-[470px] sm:h-[600px] lg:h-[680px]" : "h-[440px] sm:h-[560px] lg:h-[630px]"}
        />
        <div className="pointer-events-none absolute bottom-4 left-4 rounded bg-black/55 px-3 py-2 backdrop-blur-md sm:bottom-5 sm:left-6">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-white">
            <span className="h-3 w-3 rounded-full border border-white/30" style={{ background: effectiveHex }} />
            {effectivePaintName}
            <span className="font-mono text-[11px] text-white/45">{effectiveCode}</span>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 hidden rounded bg-black/45 px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-white/55 backdrop-blur-md sm:block sm:bottom-5 sm:right-6">
          Drag to orbit · Scroll to zoom
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-3 sm:px-6" aria-label="Camera presets">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">Camera</span>
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => chooseView(preset.id)}
              className={`min-h-11 rounded px-3 text-xs font-semibold transition ${view === preset.id ? "bg-white text-black" : "bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white"}`}
            >
              {preset.label}
            </button>
          ))}
          {model === "hyperion" && (
            <button
              type="button"
              onClick={() => setDoorsOpen((d) => !d)}
              aria-pressed={doorsOpen}
              className={`ml-auto inline-flex min-h-11 items-center gap-2 rounded border px-3.5 text-xs font-bold uppercase tracking-wider transition ${doorsOpen ? "border-[#e10d22] bg-[#e10d22]/15 text-white" : "border-white/20 text-white/85 hover:border-white/40"}`}
            >
              <DoorOpen size={15} />
              {doorsOpen ? "Close doors" : "Open doors"}
            </button>
          )}
        </div>
      </div>

      <div className={`grid border-t border-white/10 ${detailed ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
        <div className="border-b border-white/10 p-5 md:border-r xl:border-b-0">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">Body finish</h3>
          <div className="mt-4 flex flex-wrap items-center gap-2.5" role="group" aria-label="Paint colour swatches">
            {PAINTS.map((p) => {
              const active = !customHex && paint.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPaint(p)}
                  title={p.name}
                  aria-label={`Paint: ${p.name}`}
                  aria-pressed={active}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${active ? "border-white ring-2 ring-[#e10d22] ring-offset-2 ring-offset-[#0c0d12]" : "border-white/15 hover:border-white/60"}`}
                >
                  <span className="h-7 w-7 rounded-full border border-black/40" style={{ background: p.hex }} />
                </button>
              );
            })}
            {detailed && (
              <label className="relative flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-white/40 text-xs font-bold text-white" title="Custom colour">
                <input
                  type="color"
                  value={effectiveHex}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    setIridescence(0);
                  }}
                  aria-label="Custom paint colour"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <span className="h-7 w-7 rounded-full border border-white/30" style={{ background: customHex ? `conic-gradient(#e10d22, #e8e8e8, ${effectiveHex}, #e10d22)` : "conic-gradient(#e10d22, #ffcf33, #47d7ff, #e10d22)" }} />
              </label>
            )}
          </div>
          {detailed ? (
            <div className="mt-4 space-y-3 text-xs text-white/70">
              <label className="block">
                <span className="flex justify-between"><span>Metallic flake</span><span className="font-mono text-white/45">{Math.round(metalness * 100)}%</span></span>
                <input type="range" min="0.2" max="1" step="0.02" value={metalness} onChange={(e) => setMetalness(Number(e.target.value))} className="mt-1 h-11 w-full accent-[#e10d22]" />
              </label>
              <label className="block">
                <span className="flex justify-between"><span>Gloss / roughness</span><span className="font-mono text-white/45">{Math.round(roughness * 100)}%</span></span>
                <input type="range" min="0.1" max="0.6" step="0.01" value={roughness} onChange={(e) => setRoughness(Number(e.target.value))} className="mt-1 h-11 w-full accent-[#e10d22]" />
              </label>
            </div>
          ) : (
            <p className="mt-4 text-xs text-white/50">{effectivePaintName} · clearcoat metallic</p>
          )}
        </div>

        {detailed && (
          <div className="border-b border-white/10 p-5 md:border-r xl:border-b-0">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">Forged wheels &amp; brakes</h3>
            <p className="mt-4 text-xs text-white/50">Rim finish</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Rim finish">
              {RIM_FINISHES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => setRimHex(r.hex)}
                  aria-pressed={rimHex === r.hex}
                  aria-label={`Rims: ${r.label}`}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${rimHex === r.hex ? "border-white ring-2 ring-[#e10d22] ring-offset-2 ring-offset-[#0c0d12]" : "border-white/15"}`}
                >
                  <span className="h-7 w-7 rounded-full border-4 border-black/30" style={{ background: r.hex }} />
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-white/50">Caliper colour</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Caliper colour">
              {CALIPER_FINISHES.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setCaliperHex(c.hex)}
                  aria-pressed={caliperHex === c.hex}
                  className={`min-h-11 rounded border px-3 text-xs font-medium transition ${caliperHex === c.hex ? "border-white bg-white/10 text-white" : "border-white/10 text-white/60 hover:text-white"}`}
                >
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: c.hex }} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`border-b border-white/10 p-5 md:border-r xl:border-b-0 ${!detailed ? "md:border-b-0" : ""}`}>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">Stage lighting</h3>
          <div className="mt-4 flex flex-col gap-2">
            {LIGHTING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLighting(opt.id)}
                aria-pressed={lighting === opt.id}
                className={`flex min-h-11 items-center justify-between rounded px-3.5 text-xs font-semibold transition ${lighting === opt.id ? "bg-white text-black" : "bg-white/[0.04] text-white/70 hover:bg-white/10 hover:text-white"}`}
              >
                {opt.label}
                {lighting === opt.id && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between p-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">Take it further</h3>
            <p className="mt-3 text-xs leading-relaxed text-white/55">Your exact paint selection carries straight into your reservation.</p>
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link
              to={reserveHref}
              className="inline-flex min-h-12 items-center justify-between rounded bg-[#e10d22] px-4 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#c40b1b]"
            >
              Reserve this spec
              <ArrowUpRight size={16} />
            </Link>
            {detailed ? (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={downloadRender} className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-white/15 text-xs font-semibold text-white/80 transition hover:border-white/35 hover:text-white">
                  <Download size={14} /> PNG
                </button>
                <button type="button" onClick={shareSpec} className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-white/15 text-xs font-semibold text-white/80 transition hover:border-white/35 hover:text-white">
                  <Copy size={14} /> Link
                </button>
              </div>
            ) : (
              <button type="button" onClick={downloadRender} className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-white/15 text-xs font-semibold text-white/80 transition hover:border-white/35 hover:text-white">
                <Download size={14} /> Download studio render
              </button>
            )}
          </div>
        </div>
      </div>

      <div aria-live="polite" className="sr-only">{feedback}</div>
      {feedback && (
        <div role="status" className="border-t border-white/10 bg-[#e10d22] px-4 py-2.5 text-center text-xs font-semibold text-white sm:px-6">
          {feedback}
        </div>
      )}
    </div>
  );
}
