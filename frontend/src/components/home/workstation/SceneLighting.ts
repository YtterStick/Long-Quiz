import * as THREE from "three";
import type { QualityTier } from "./buildStages";

export interface SceneLightingController {
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Generates a restrained dark-studio HDRI environment map using PMREMGenerator
 * so dark anodized aluminum stays rich gunmetal with crisp beveled rim highlights.
 */
function createProceduralStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x04060a);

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

  // Restrained studio lightformers calibrated for dark-hardware product photography
  addLightformer(12, 4.5, 0xe2e8f0, 1.05, [0, 8, 1.5], [0, 0, 0]); // Overhead softbox
  addLightformer(10, 5.5, 0xdbeafe, 1.35, [-5, 3.2, -7], [0, 0, 0]); // Cool rear rim
  addLightformer(7, 4.5, 0x94a3b8, 0.75, [8, 2, 3.5], [0, 0, 0]); // Subtle side glass fill
  addLightformer(6, 3, 0x3b82f6, 0.55, [-3, -3.4, 4], [0, 0, 0]); // Restrained cobalt bounce

  const rt = pmrem.fromScene(envScene, 0.045);

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();

  return rt;
}

/**
 * Generates a soft radial contact shadow texture to ground the workstation on the slate grid.
 */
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
  grad.addColorStop(0, "rgba(2, 4, 8, 0.9)");
  grad.addColorStop(0.5, "rgba(2, 4, 8, 0.45)");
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
  scene.fog = new THREE.FogExp2(0x080b11, 0.048);

  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.4;
  } else {
    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x0b101b, 0.55);
    scene.add(hemi);
  }

  // Deep shadow-preserving studio lighting (zero washout)
  const ambient = new THREE.AmbientLight(0xcbd5e1, quality === "high" ? 0.15 : 0.28);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf1f5f9, quality === "high" ? 0.82 : 1.05);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  const backRim = new THREE.DirectionalLight(0xdbeafe, quality === "high" ? 1.15 : 1.35);
  backRim.position.set(-5.5, 4.2, -6.5);
  scene.add(backRim);

  // Subtle internal Cobalt accent light
  const cobaltAccent = new THREE.PointLight(0x3b82f6, 2.6, 12, 1.8);
  cobaltAccent.position.set(-1.4, 0.6, 2.4);
  scene.add(cobaltAccent);

  // Grounded slate blueprint floor grid + contact shadow
  const gridDivisions = quality === "high" ? 36 : 20;
  const floorGrid = new THREE.GridHelper(36, gridDivisions, 0x1e293b, 0x0f172a);
  floorGrid.position.y = -2.02;
  scene.add(floorGrid);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(5.8, 6.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.94,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.set(0, -2.01, 0);
  scene.add(contactShadow);

  return {
    update: (progress: number) => {
      const insideBoost = Math.sin(Math.max(0, Math.min(1, (progress - 0.14) / 0.72)) * Math.PI);
      cobaltAccent.intensity = 2.2 + insideBoost * 2.0;
      cobaltAccent.position.x = -1.4 + progress * 2.2;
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
