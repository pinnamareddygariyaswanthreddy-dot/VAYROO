import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CameraPreset, CarStageHandle, LightingMode, Model3DKey, StageConfig } from "./studioTypes";

const MODEL_URLS: Record<Model3DKey, string> = {
  hyperion: "/models/vayro-hyperion.glb",
  corsa: "/models/corsa-458.glb",
};

const POSTERS: Record<Model3DKey, string> = {
  hyperion: "/images/hyperion-poster.jpg",
  corsa: "/images/corsa-poster.jpg",
};

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  hero: [3.05, 1.34, 3.62],
  side: [4.85, 1.12, 0.12],
  front: [0.12, 1.02, 4.65],
  rear: [-3.25, 1.48, -3.75],
  top: [0.02, 5.85, 1.25],
};

const MODEL_LABELS: Record<Model3DKey, { title: string; sub: string }> = {
  hyperion: { title: "VAYRO Hyperion GT", sub: "Concept chassis 001 · live GLB" },
  corsa: { title: "VAYRO Corsa 458", sub: "4.5L V8 chassis · live GLB" },
};

type GltfCache = Partial<Record<Model3DKey, Promise<GLTF>>>;
const gltfCache: GltfCache = {};

function loadGLTF(kind: Model3DKey, onProgress: (pct: number) => void): Promise<GLTF> {
  const existing = gltfCache[kind];
  if (existing) {
    onProgress(100);
    return existing;
  }
  const draco = new DRACOLoader();
  draco.setDecoderPath("/draco/");
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  const promise = new Promise<GLTF>((resolve, reject) => {
    loader.load(
      MODEL_URLS[kind],
      (gltf) => {
        onProgress(100);
        resolve(gltf);
      },
      (event) => {
        if (event.total > 0) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        else onProgress(Math.min(95, 30 + Math.round(event.loaded / 250000)));
      },
      (error) => reject(error instanceof Error ? error : new Error(String(error))),
    );
  });
  gltfCache[kind] = promise;
  promise.catch(() => {
    delete gltfCache[kind];
  });
  return promise;
}

function seeded(index: number) {
  const x = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makeContactTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, "rgba(0,0,0,0.92)");
  grad.addColorStop(0.36, "rgba(0,0,0,0.72)");
  grad.addColorStop(0.7, "rgba(0,0,0,0.26)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePlateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0c0d11";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#e10d22";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  // Horizontally symmetric V emblem stays correct on mirrored rear-plate UVs too.
  ctx.fillStyle = "#f3f1ec";
  ctx.beginPath();
  ctx.moveTo(206, 32);
  ctx.lineTo(232, 32);
  ctx.lineTo(256, 84);
  ctx.lineTo(280, 32);
  ctx.lineTo(306, 32);
  ctx.lineTo(268, 100);
  ctx.lineTo(244, 100);
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

interface BuiltModel {
  root: THREE.Group;
  turntable: THREE.Group;
  primaryPaints: THREE.MeshPhysicalMaterial[];
  secondaryPaints: THREE.MeshPhysicalMaterial[];
  rimMaterials: THREE.MeshStandardMaterial[];
  caliperMaterials: THREE.MeshStandardMaterial[];
  doors: Array<{ node: THREE.Object3D; closed: THREE.Quaternion; axis: THREE.Vector3; sign: number }>;
  wheels: THREE.Object3D[];
  disposeCustom: () => void;
}

function buildModel(kind: Model3DKey, gltf: GLTF, plateTexture: THREE.Texture): BuiltModel {
  const turntable = new THREE.Group();
  const root = new THREE.Group();
  const inner = gltf.scene.clone(true);

  // Both models are normalised to front = +Z, ground = y 0 and a shared real-world length.
  inner.rotation.y = kind === "corsa" ? Math.PI : 0;
  root.add(inner);
  turntable.add(root);

  const primaryPaints: THREE.MeshPhysicalMaterial[] = [];
  const secondaryPaints: THREE.MeshPhysicalMaterial[] = [];
  const rimMaterials: THREE.MeshStandardMaterial[] = [];
  const caliperMaterials: THREE.MeshStandardMaterial[] = [];
  const customMaterials: THREE.Material[] = [];
  const doors: BuiltModel["doors"] = [];
  const wheels: THREE.Object3D[] = [];
  const matCloneMap = new Map<string, THREE.Material>();

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(kind === "hyperion" ? "#18202c" : "#121820"),
    metalness: 0.25,
    roughness: 0.06,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
  });
  customMaterials.push(glassMat);

  if (kind === "corsa") {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: "#d50d21",
      metalness: 0.8,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.7,
    });
    primaryPaints.push(bodyMat);
    customMaterials.push(bodyMat);
    const trimMat = new THREE.MeshStandardMaterial({ color: "#20232b", metalness: 0.86, roughness: 0.28 });
    customMaterials.push(trimMat);

    inner.traverse((obj) => {
      if (obj.name === "body" && obj instanceof THREE.Mesh) obj.material = bodyMat;
      if (/^rim_(fl|fr|rl|rr)$/.test(obj.name) && obj instanceof THREE.Mesh) {
        const m = new THREE.MeshStandardMaterial({ color: "#cfd4dc", metalness: 0.92, roughness: 0.2 });
        obj.material = m;
        rimMaterials.push(m);
        customMaterials.push(m);
      }
      if (obj instanceof THREE.Mesh) {
        const materialName = (obj.material as THREE.Material).name;
        if (obj.name === "trim" || obj.name === "yellow_trim" || obj.name === "blue" || materialName === "Ferrari_Yellow") {
          obj.material = trimMat;
        }
      }
      if (obj.name === "glass" && obj instanceof THREE.Mesh) obj.material = glassMat;
      if (/^wheel_(fl|fr|rl|rr)$/.test(obj.name)) wheels.push(obj);
      if (obj.name === "brake" && obj instanceof THREE.Mesh) {
        const bm = new THREE.MeshStandardMaterial({ color: "#e10d22", metalness: 0.45, roughness: 0.3 });
        obj.material = bm;
        caliperMaterials.push(bm);
        customMaterials.push(bm);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  } else {
    inner.traverse((obj) => {
      if (obj.name === "InteriorSteeringEmblem") obj.visible = false;
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const mapped = mats.map((m) => {
          if (matCloneMap.has(m.uuid)) return matCloneMap.get(m.uuid)!;
          let next: THREE.Material = m;
          if (m.name.startsWith("Paint 1")) {
            const p = (m as THREE.MeshPhysicalMaterial).clone();
            p.clearcoat = 1;
            p.clearcoatRoughness = 0.07;
            p.envMapIntensity = 1.65;
            primaryPaints.push(p);
            next = p;
            customMaterials.push(p);
          } else if (m.name.startsWith("Paint 2")) {
            const p = (m as THREE.MeshPhysicalMaterial).clone();
            p.clearcoat = 1;
            p.clearcoatRoughness = 0.1;
            p.envMapIntensity = 1.35;
            secondaryPaints.push(p);
            next = p;
            customMaterials.push(p);
          } else if (m.name === "Glass") {
            next = glassMat;
          } else if (m.name === "Rim1" || m.name === "Rim2" || /Rim$/.test(obj.name)) {
            const r = new THREE.MeshStandardMaterial({ color: "#cfd4dc", metalness: 0.92, roughness: 0.22 });
            rimMaterials.push(r);
            customMaterials.push(r);
            next = r;
          } else if (m.name === "Brake" || obj.name.endsWith("BrakePad")) {
            const b = new THREE.MeshStandardMaterial({ color: "#e10d22", metalness: 0.4, roughness: 0.32 });
            caliperMaterials.push(b);
            customMaterials.push(b);
            next = b;
          } else if (m.name === "License") {
            const plate = new THREE.MeshStandardMaterial({ map: plateTexture, roughness: 0.45, metalness: 0.2 });
            customMaterials.push(plate);
            next = plate;
          }
          matCloneMap.set(m.uuid, next);
          return next;
        });
        obj.material = Array.isArray(obj.material) ? mapped : mapped[0];
      }
      if (["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"].includes(obj.name)) wheels.push(obj);
      const side = obj.name === "BodyDoorLColor1" ? 1 : obj.name === "BodyDoorRColor1" ? -1 : 0;
      if (side !== 0) {
        doors.push({
          node: obj,
          closed: obj.quaternion.clone(),
          axis: new THREE.Vector3(0, 1, 0),
          sign: side,
        });
      }
    });
  }

  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(inner);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);
  const targetLength = 4.55;
  const scale = targetLength / Math.max(size.z, 0.01);
  inner.scale.multiplyScalar(scale);
  // Recompute after scaling to align center X/Z and exact ground contact.
  root.updateMatrixWorld(true);
  const scaledBounds = new THREE.Box3().setFromObject(inner);
  scaledBounds.getCenter(center);
  inner.position.x -= center.x;
  inner.position.z -= center.z;
  inner.position.y -= scaledBounds.min.y;

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.frustumCulled = true;
    }
  });

  return {
    root,
    turntable,
    primaryPaints,
    secondaryPaints,
    rimMaterials,
    caliperMaterials,
    doors,
    wheels,
    disposeCustom: () => {
      customMaterials.forEach((m) => m.dispose());
      glassMat.dispose();
    },
  };
}

function createEnvironment(renderer: THREE.WebGLRenderer, mode: LightingMode) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mode === "daylight" ? 0x7b8492 : 0x07080c);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const materials: THREE.Material[] = [];
  const addPanel = (hex: string, power: number, w: number, h: number, pos: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide });
    materials.push(mat);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.scale.set(w, h, 1);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0.6, 0);
    envScene.add(mesh);
  };
  const accent = mode === "crimson" ? "#ff1830" : mode === "daylight" ? "#d6e5ff" : "#ffe7d1";
  addPanel("#ffffff", mode === "daylight" ? 5.5 : 4.2, 10, 3.2, [0, 9, 1]);
  addPanel(accent, mode === "crimson" ? 4.5 : 2.4, 12, 1.4, [-8, 4.5, 3]);
  addPanel("#dbe7ff", 3.4, 10, 1.8, [8, 3.5, -2]);
  addPanel("#ffffff", 2.8, 7, 2.2, [0, 4, 11]);
  addPanel("#ff2238", mode === "crimson" ? 3.4 : 1.1, 9, 0.8, [2, 2.5, -11]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  geometry.dispose();
  materials.forEach((m) => m.dispose());
  return target;
}

function applyPaintToModel(model: BuiltModel, config: StageConfig) {
  model.primaryPaints.forEach((m) => {
    m.color.set(config.paintHex);
    m.metalness = config.metalness;
    m.roughness = config.roughness;
    if ("iridescence" in m) m.iridescence = config.iridescence;
  });
  model.secondaryPaints.forEach((m) => {
    m.color.set(config.accentHex);
    m.metalness = Math.min(0.95, config.metalness + 0.05);
    m.roughness = Math.max(0.14, config.roughness);
  });
  model.rimMaterials.forEach((m) => m.color.set(config.rimHex));
  model.caliperMaterials.forEach((m) => m.color.set(config.caliperHex));
}

interface Props {
  config: StageConfig;
  className?: string;
  style?: CSSProperties;
  posterUrl?: string;
  compact?: boolean;
}

export const CarStage = forwardRef<CarStageHandle, Props>(function CarStage(
  { config, className = "", style, posterUrl, compact = false },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const configRef = useRef(config);
  configRef.current = config;
  const apiRef = useRef<{
    model?: BuiltModel;
    modelKind?: Model3DKey;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    scene?: THREE.Scene;
    renderer?: THREE.WebGLRenderer;
    ringMat?: THREE.MeshBasicMaterial;
    keyLight?: THREE.DirectionalLight;
    fillLight?: THREE.DirectionalLight;
    rimLight?: THREE.DirectionalLight;
    rectKey?: THREE.RectAreaLight;
    applyEnv?: (mode: LightingMode) => void;
    applyPaint?: () => void;
    goToView?: (view: CameraPreset) => void;
    loadModel?: (kind: Model3DKey) => void;
    requestedKind?: Model3DKey;
    doorProgress: number;
    doorTarget: number;
  }>({ doorProgress: 0, doorTarget: 0 });

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useImperativeHandle(ref, () => ({
    capture: () => {
      const { renderer, scene, camera } = apiRef.current;
      if (!renderer || !scene || !camera) return "";
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL("image/png");
    },
    resetView: () => apiRef.current.goToView?.("hero"),
  }));

  // Main WebGL scene lifecycle (mounted once per viewer instance).
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let raf = 0;
    RectAreaLightUniformsLib.init();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    } catch {
      setStatus("error");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.6));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute("aria-label", "Interactive 3D car viewer. Drag to rotate and scroll to zoom.");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color("#090a0f");
    scene.background = fogColor;
    scene.fog = new THREE.Fog(fogColor.getHex(), 11, 29);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
    camera.position.set(...CAMERA_POSITIONS.hero);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.62, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 3.4;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.035;
    controls.enablePan = false;
    controls.update();

    const keyLight = new THREE.DirectionalLight("#fff2e4", 2.6);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#c7d8ff", 1.35);
    fillLight.position.set(-6, 4, -2);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight("#ff2438", 0.85);
    rimLight.position.set(-3.5, 5.5, -8);
    scene.add(rimLight);
    const hemi = new THREE.HemisphereLight("#d7e1ff", "#1d1620", 0.8);
    scene.add(hemi);

    const rectKey = new THREE.RectAreaLight("#ffffff", 7, 9, 2.2);
    rectKey.position.set(0, 6.5, 2);
    rectKey.lookAt(0, 0, 0);
    scene.add(rectKey);

    // Infinite studio floor and precision plinth.
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: "#07080b", metalness: 0.2, roughness: 0.82 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.185;
    ground.receiveShadow = true;
    scene.add(ground);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(4.25, 4.38, 0.18, 96),
      new THREE.MeshStandardMaterial({ color: "#161922", metalness: 0.45, roughness: 0.42 }),
    );
    plinth.position.y = -0.09;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const ringMat = new THREE.MeshBasicMaterial({ color: "#e10d22" });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.26, 0.015, 8, 160), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.008;
    scene.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.55, 0.006, 6, 128),
      new THREE.MeshBasicMaterial({ color: "#3b3e49", transparent: true, opacity: 0.55 }),
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.009;
    scene.add(innerRing);

    const contactTexture = makeContactTexture();
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 6.4),
      new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, opacity: 0.92, depthWrite: false }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.012;
    scene.add(contact);

    // Background architectural masses and light columns beyond the fog band.
    const monolithGeo = new THREE.BoxGeometry(1, 1, 1);
    const monolithMat = new THREE.MeshStandardMaterial({ color: "#101118", metalness: 0.3, roughness: 0.75 });
    const stripMat = new THREE.MeshBasicMaterial({ color: "#e10d22", transparent: true, opacity: 0.48 });
    const monoliths: THREE.Mesh[] = [];
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2;
      const radius = 20 + seeded(i) * 6;
      const height = 4 + seeded(i + 40) * 9;
      const m = new THREE.Mesh(monolithGeo, monolithMat);
      m.position.set(Math.sin(angle) * radius, height / 2 - 0.2, Math.cos(angle) * radius);
      m.scale.set(1.8 + seeded(i + 80) * 2.5, height, 1.4 + seeded(i + 120) * 2);
      m.lookAt(0, height / 2, 0);
      scene.add(m);
      monoliths.push(m);
      if (i % 3 === 0) {
        const strip = new THREE.Mesh(monolithGeo, stripMat);
        strip.scale.set(0.035, height * 0.7, 0.04);
        strip.position.set(Math.sin(angle) * (radius - 1.6), height * 0.45, Math.cos(angle) * (radius - 1.6));
        strip.lookAt(0, height * 0.45, 0);
        scene.add(strip);
      }
    }

    const plateTexture = makePlateTexture();
    let envTarget: THREE.WebGLRenderTarget | null = null;

    const applyEnv = (mode: LightingMode) => {
      envTarget?.dispose();
      envTarget = createEnvironment(renderer, mode);
      scene.environment = envTarget.texture;
      const bg = mode === "daylight" ? "#2b313c" : mode === "crimson" ? "#0e080c" : "#090a0f";
      (scene.background as THREE.Color).set(bg);
      (scene.fog as THREE.Fog).color.set(bg);
      ground.material.color.set(mode === "daylight" ? "#171b23" : "#07080b");
      if (mode === "crimson") {
        keyLight.color.set("#ffe4dc");
        rimLight.color.set("#ff1430");
        rimLight.intensity = 1.45;
        rectKey.color.set("#ffd5cf");
      } else if (mode === "daylight") {
        keyLight.color.set("#ffffff");
        rimLight.color.set("#b7d2ff");
        rimLight.intensity = 0.7;
        rectKey.color.set("#ffffff");
      } else {
        keyLight.color.set("#fff2e4");
        rimLight.color.set("#ff2438");
        rimLight.intensity = 0.85;
        rectKey.color.set("#ffffff");
      }
    };
    applyEnv(configRef.current.lighting);

    const positionForView = (view: CameraPreset) => {
      const [x, y, z] = CAMERA_POSITIONS[view];
      const factor = camera.aspect < 1 ? Math.min(2.3, 1.42 / Math.max(camera.aspect, 0.45)) : camera.aspect < 1.35 ? 1.16 : 1;
      return new THREE.Vector3(x * factor, 0.62 + (y - 0.62) * factor, z * factor);
    };

    const tween = {
      active: false,
      elapsed: 0,
      duration: 0.85,
      fromPos: new THREE.Vector3(),
      toPos: new THREE.Vector3(),
      fromTarget: new THREE.Vector3(),
      toTarget: new THREE.Vector3(),
    };

    const goToView = (view: CameraPreset) => {
      tween.active = true;
      tween.elapsed = 0;
      tween.fromPos.copy(camera.position);
      tween.toPos.copy(positionForView(view));
      tween.fromTarget.copy(controls.target);
      tween.toTarget.set(0, 0.62, 0);
    };

    apiRef.current = {
      ...apiRef.current,
      camera,
      controls,
      scene,
      renderer,
      ringMat,
      keyLight,
      fillLight,
      rimLight,
      rectKey,
      applyEnv,
      goToView,
      applyPaint: () => {
        const { model } = apiRef.current;
        if (model) applyPaintToModel(model, configRef.current);
      },
    };

    const onResize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      // On narrow screens, pull camera slightly further back so full car stays visible.
      camera.fov = w < 640 ? 43 : 35;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    onResize();
    camera.position.copy(positionForView(configRef.current.view));
    controls.update();
    const observer = new ResizeObserver(onResize);
    observer.observe(host);
    let inView = true;
    const intersectionObserver = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    }, { rootMargin: "150px" });
    intersectionObserver.observe(host);

    let userInteracting = false;
    let lastInteraction = 0;
    controls.addEventListener("start", () => {
      userInteracting = true;
      tween.active = false;
    });
    controls.addEventListener("end", () => {
      userInteracting = false;
      lastInteraction = performance.now();
    });

    let lastFrame = performance.now();
    const doorQuaternion = new THREE.Quaternion();
    let loadSeq = 0;
    const loadIntoScene = (kind: Model3DKey) => {
      const seq = ++loadSeq;
      apiRef.current.requestedKind = kind;
      setStatus("loading");
      setProgress(gltfCache[kind] ? 100 : 0);
      let timeoutId: number | undefined;
      const modelPromise = loadGLTF(kind, (pct) => {
        if (!disposed && seq === loadSeq) setProgress(pct);
      });
      const timeoutPromise = new Promise<GLTF>((_, reject) => {
        timeoutId = window.setTimeout(() => reject(new Error("3D model load timed out")), 18_000);
      });
      Promise.race([modelPromise, timeoutPromise])
        .then((gltf) => {
          window.clearTimeout(timeoutId);
          if (disposed || seq !== loadSeq) return;
          const built = buildModel(kind, gltf, plateTexture);
          if (apiRef.current.model) {
            scene.remove(apiRef.current.model.turntable);
            apiRef.current.model.disposeCustom();
          }
          scene.add(built.turntable);
          apiRef.current.model = built;
          apiRef.current.modelKind = kind;
          applyPaintToModel(built, configRef.current);
          apiRef.current.doorProgress = configRef.current.doorsOpen ? 1 : 0;
          setStatus("ready");
          goToView(configRef.current.view);
        })
        .catch(() => {
          window.clearTimeout(timeoutId);
          if (!disposed && seq === loadSeq) setStatus("error");
        });
    };
    apiRef.current.loadModel = loadIntoScene;

    const animate = () => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      if (!inView || document.hidden) {
        lastFrame = performance.now();
        return;
      }
      const now = performance.now();
      const rawDt = Math.min((now - lastFrame) / 1000, 0.5);
      const dt = Math.min(rawDt, 0.05);
      lastFrame = now;
      const api = apiRef.current;
      const cfg = configRef.current;
      api.doorTarget = cfg.doorsOpen ? 1 : 0;
      api.doorProgress += (api.doorTarget - api.doorProgress) * Math.min(1, rawDt * 6.5);
      if (api.model) {
        const p = api.doorProgress * api.doorProgress * (3 - 2 * api.doorProgress);
        for (const d of api.model.doors) {
          doorQuaternion.setFromAxisAngle(d.axis, d.sign * p * 1.08);
          d.node.quaternion.copy(d.closed).multiply(doorQuaternion);
        }
        if (cfg.autoRotate && !userInteracting && !tween.active && performance.now() - lastInteraction > 1800) {
          api.model.turntable.rotation.y += dt * 0.24;
        }
      }
      if (tween.active) {
        tween.elapsed += rawDt;
        const raw = Math.min(1, tween.elapsed / tween.duration);
        const ease = 1 - Math.pow(1 - raw, 4);
        camera.position.lerpVectors(tween.fromPos, tween.toPos, ease);
        controls.target.lerpVectors(tween.fromTarget, tween.toTarget, ease);
        if (raw >= 1) tween.active = false;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    loadIntoScene(configRef.current.model);
    (window as unknown as Record<string, unknown>).__VAYRO_CAPTURE__ = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL("image/png");
    };
    (window as unknown as Record<string, unknown>).__VAYRO_STAGE__ = () => ({
      ready: Boolean(apiRef.current.model) && apiRef.current.modelKind === configRef.current.model && !disposed,
      model: apiRef.current.modelKind,
      camera: camera.position.toArray().map((v) => Number(v.toFixed(2))),
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      intersectionObserver.disconnect();
      controls.dispose();
      if (apiRef.current.model) {
        scene.remove(apiRef.current.model.turntable);
        apiRef.current.model.disposeCustom();
        apiRef.current.model = undefined;
        apiRef.current.modelKind = undefined;
      }
      apiRef.current.loadModel = undefined;
      apiRef.current.requestedKind = undefined;
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      plinth.geometry.dispose();
      (plinth.material as THREE.Material).dispose();
      ring.geometry.dispose();
      ringMat.dispose();
      innerRing.geometry.dispose();
      (innerRing.material as THREE.Material).dispose();
      contact.geometry.dispose();
      (contact.material as THREE.Material).dispose();
      contactTexture.dispose();
      monoliths.forEach((m) => (m.material as THREE.Material).dispose());
      monolithGeo.dispose();
      monolithMat.dispose();
      stripMat.dispose();
      plateTexture.dispose();
      envTarget?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement === host) host.removeChild(renderer.domElement);
    };
    // Model swaps are handled by the dedicated effect below; mount once per attempt.
  }, [attempt, compact]);

  // Swap between the two real 3D models without rebuilding WebGL context.
  useEffect(() => {
    const api = apiRef.current;
    if (!api.loadModel) return;
    if (api.requestedKind !== config.model) api.loadModel(config.model);
  }, [config.model]);

  useEffect(() => {
    apiRef.current.applyPaint?.();
  }, [config.paintHex, config.accentHex, config.metalness, config.roughness, config.iridescence, config.rimHex, config.caliperHex, status]);

  useEffect(() => {
    apiRef.current.applyEnv?.(config.lighting);
  }, [config.lighting, status]);

  useEffect(() => {
    apiRef.current.goToView?.(config.view);
  }, [config.view, config.viewNonce]);

  const meta = MODEL_LABELS[config.model];
  return (
    <div className={`relative overflow-hidden bg-[#090a0f] ${className}`} style={style} data-testid="car-stage">
      {/* Static poster guarantees a visual even before WebGL first frame or on failure. */}
      <img
        src={posterUrl || POSTERS[config.model]}
        alt={`${meta.title} studio poster`}
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${status === "ready" ? "opacity-0" : "opacity-100"}`}
      />
      <div ref={hostRef} className="absolute inset-0" />

      {/* Precision studio HUD — semantic DOM controls live outside in parent. */}
      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-3 rounded-full border border-white/12 bg-black/45 px-3.5 py-2 text-[11px] uppercase tracking-[0.2em] text-white/80 backdrop-blur-md sm:left-6 sm:top-6">
        <span className={`h-1.5 w-1.5 rounded-full ${status === "ready" ? "bg-emerald-400" : "bg-[#e10d22]"}`} />
        {status === "ready" ? "Live 3D · WebGL" : status === "error" ? "Poster fallback" : `Loading 3D · ${progress}%`}
      </div>
      {!compact && (
        <div className="pointer-events-none absolute right-6 top-6 hidden text-right text-[11px] uppercase tracking-[0.22em] text-white/45 sm:block">
          <div>{meta.title}</div>
          <div className="mt-1 text-white/30">{meta.sub}</div>
        </div>
      )}

      {status === "loading" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 mx-auto w-56 text-center">
          <div className="h-[2px] w-full overflow-hidden bg-white/10">
            <div className="h-full bg-[#e10d22] transition-all duration-300" style={{ width: `${Math.max(8, progress)}%` }} />
          </div>
          <p className="mt-3 text-[11px] uppercase tracking-[0.24em] text-white/60">Preparing paint &amp; reflections</p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-x-4 bottom-6 mx-auto max-w-md rounded-lg border border-white/15 bg-black/85 p-4 text-sm text-white/85 backdrop-blur-md">
          <p className="font-semibold text-white">3D view unavailable on this device</p>
          <p className="mt-1 text-white/60">The studio poster is shown instead. Booking and fleet tools still work normally.</p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt((n) => n + 1);
            }}
            className="mt-3 min-h-11 rounded bg-[#e10d22] px-4 text-xs font-bold uppercase tracking-wider text-white transition hover:opacity-90"
          >
            Retry 3D model
          </button>
        </div>
      )}
    </div>
  );
});
