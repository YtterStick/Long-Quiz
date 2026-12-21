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

  // Restrained studio softboxes for crisp, stealthy hardware speculars (no blue bottom-left spill)
  addLightformer(14, 5.5, 0xe2e8f0, 1.45, [0, 8, 2.0], [0, 0, 0]);
  addLightformer(12, 6, 0xcbd5e1, 1.55, [-5.5, 3.8, -7], [0, 0, 0]);
  addLightformer(10, 5.5, 0xcbd5e1, 1.1, [8.5, 2.5, 4.5], [0, 0, 0]);
  addLightformer(8, 3.5, 0x1e293b, 0.18, [-3, -3.2, 4], [0, 0, 0]);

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

export function createSceneLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  quality: QualityTier = "high"
): SceneLightingController {
  scene.fog = new THREE.FogExp2(0x0c111a, 0.04);

  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.56;
  } else {
    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.7);
    scene.add(hemi);
  }

  const ambient = new THREE.AmbientLight(0xcbd5e1, quality === "high" ? 0.18 : 0.28);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf1f5f9, quality === "high" ? 1.05 : 1.2);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  // Restrained front-interior fill light so internal geometry reads cleanly without washing out contrast
  const interiorFill = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 0.68 : 0.8);
  interiorFill.position.set(3.8, 1.8, 5.2);
  scene.add(interiorFill);

  // Crisp, thin, low-intensity back rim to separate the dark chassis silhouette cleanly
  const backRim = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 1.1 : 1.25);
  backRim.position.set(-5.5, 4.5, -6.5);
  scene.add(backRim);

  // Subtle color-tracking point light — 0 intensity on monochrome overview, gentle 1.55 on focused parts
  const focusLight = new THREE.PointLight(0x3b82f6, 0, 5.2, 1.8);
  focusLight.position.set(0.6, 0.6, 1.2);
  scene.add(focusLight);

  const targetFocusPos = new THREE.Vector3();
  const targetAccentColor = new THREE.Color(0x3b82f6);

  const gridDivisions = quality === "high" ? 36 : 20;
  const floorGrid = new THREE.GridHelper(36, gridDivisions, 0x2a3b54, 0x162032);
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
      const targetIntensity = hasActiveFocus ? 1.55 : 0;
      focusLight.intensity += (targetIntensity - focusLight.intensity) * t;
    },
    dispose: () => {
      scene.environment = null;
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
