export type Model3DKey = "hyperion" | "corsa";
export type CameraPreset = "hero" | "side" | "front" | "rear" | "top";
export type LightingMode = "studio" | "crimson" | "daylight";

export interface StageConfig {
  model: Model3DKey;
  paintName: string;
  paintHex: string;
  accentHex: string;
  paintCode: string;
  metalness: number;
  roughness: number;
  iridescence: number;
  rimHex: string;
  caliperHex: string;
  lighting: LightingMode;
  doorsOpen: boolean;
  autoRotate: boolean;
  view: CameraPreset;
  viewNonce: number;
}

export interface CarStageHandle {
  capture: () => string;
  resetView: () => void;
}

export const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: "hero", label: "3/4 Hero" },
  { id: "side", label: "Profile" },
  { id: "front", label: "Front" },
  { id: "rear", label: "Rear aero" },
  { id: "top", label: "Top" },
];
