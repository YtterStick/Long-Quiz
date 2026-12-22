import * as THREE from "three";
import type { QualityTier } from "./exhibitionManifest";

export interface SceneLightingController {
  update: (
    progress: number,
    focusCenter: [number, number, number],
    accentColorHex: number,
    reducedMotion: boolean,
    hasActiveFocus?: boolean
  ) => void;
  dispose: () => void;
}

function createProceduralStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0f1623);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const addLightformer = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    geos.push(geo);
    mats.push(mat);
  };

  // 3 neutral white studio softbox panels (product-render look, zero neon)
  // Overhead softbox strip: grazes top frame and GPU backplate
  addLightformer(16, 4.2, 0xffffff, 1.6, [0, 8.2, 1.5], [0, 0, 0]);
  // 45° front-left key softbox: reveals fans and interior depth
  addLightformer(10, 7.0, 0xf8fafc, 1.2, [-6.5, 3.2, 6.5], [0, 0, 0]);
  // Back-right rim strip: traces the silhouette cleanly
  addLightformer(11, 6.5, 0xf8fafc, 1.4, [6.5, 4.2, -6.5], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.045);

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();

  return rt;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, "rgba(2, 4, 8, 0.85)");
  grad.addColorStop(0.5, "rgba(2, 4, 8, 0.4)");
  grad.addColorStop(1, "rgba(2, 4, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStudioBackdropTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.46,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.66
  );
  grad.addColorStop(0.0, "#141923");
  grad.addColorStop(0.55, "#0c0f16");
  grad.addColorStop(1.0, "#06070a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSceneLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  quality: QualityTier = "high"
): SceneLightingController {
  const backdropTex = createStudioBackdropTexture();
  scene.background = backdropTex ?? new THREE.Color(0x06070a);
  scene.fog = new THREE.FogExp2(0x06070a, 0.036);

  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;
  } else {
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x15181e, 0.78);
    scene.add(hemi);
  }

  const ambient = new THREE.AmbientLight(0xdbeafe, quality === "high" ? 0.18 : 0.26);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 0.78 : 0.9);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  // Subtle front-interior fill light so internal geometry stays legible without glare
  const interiorFill = new THREE.DirectionalLight(0xdbeafe, quality === "high" ? 0.46 : 0.56);
  interiorFill.position.set(3.8, 1.8, 5.2);
  scene.add(interiorFill);

  // Cool-white back rim light behind the chassis to trace outer silhouette and glass edges
  const backRim = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 1.2 : 1.3);
  backRim.position.set(-5.5, 4.5, -6.5);
  scene.add(backRim);

  // Subtle color-tracking point light — 0 intensity on monochrome overview, gentle 1.55 on focused parts
  const focusLight = new THREE.PointLight(0x3b82f6, 0, 5.2, 1.8);
  focusLight.position.set(0.6, 0.6, 1.2);
  scene.add(focusLight);

  const targetFocusPos = new THREE.Vector3();
  const targetAccentColor = new THREE.Color(0x3b82f6);

  const gridDivisions = quality === "high" ? 36 : 20;
  const floorGrid = new THREE.GridHelper(36, gridDivisions, 0x334155, 0x1c2536);
  floorGrid.position.y = -2.02;
  scene.add(floorGrid);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(6.6, 6.6);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.set(0, -2.01, 0);
  scene.add(contactShadow);

  return {
    update: (_progress, focusCenter, accentColorHex, reducedMotion, hasActiveFocus = true) => {
      targetFocusPos.set(focusCenter[0] + 0.55, focusCenter[1] + 0.35, focusCenter[2] + 0.72);
      targetAccentColor.setHex(accentColorHex);
      const t = reducedMotion ? 1 : 0.1;
      focusLight.position.lerp(targetFocusPos, t);
      focusLight.color.lerp(targetAccentColor, t);
      const targetIntensity = hasActiveFocus ? 0.58 : 0;
      focusLight.intensity += (targetIntensity - focusLight.intensity) * t;
    },
    dispose: () => {
      scene.environment = null;
      scene.background = null;
      backdropTex?.dispose();
      envRT?.dispose();
      shadowTex?.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      if (Array.isArray(floorGrid.material)) {
        floorGrid.material.forEach((m) => m.dispose());
      } else {
        floorGrid.material.dispose();
      }
      floorGrid.geometry.dispose();
    },
  };
}
