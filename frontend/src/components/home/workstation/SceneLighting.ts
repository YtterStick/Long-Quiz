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
  envScene.background = new THREE.Color(0x0b1019);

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

  // Balanced cool-neutral studio lightformers so chassis edges separate cleanly without voids
  addLightformer(13, 5, 0xe2e8f0, 1.35, [0, 8, 1.5], [0, 0, 0]); // Overhead softbox
  addLightformer(11, 6, 0xf1f5f9, 1.65, [-5.5, 3.5, -7], [0, 0, 0]); // Cool-white rear rim
  addLightformer(8, 5, 0xcbd5e1, 0.95, [8, 2.2, 3.5], [0, 0, 0]); // Side glass fill
  addLightformer(6, 3, 0x3b82f6, 0.5, [-3, -3.4, 4], [0, 0, 0]); // Restrained cobalt bounce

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
  scene.fog = new THREE.FogExp2(0x0c111a, 0.044);

  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.56;
  } else {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x111827, 0.72);
    scene.add(hemi);
  }

  // Sculpted cool-neutral studio lighting eliminating crushed black voids
  const ambient = new THREE.AmbientLight(0xdbeafe, quality === "high" ? 0.24 : 0.36);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf1f5f9, quality === "high" ? 1.0 : 1.2);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  const backRim = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 1.55 : 1.75);
  backRim.position.set(-5.5, 4.5, -6.5);
  scene.add(backRim);

  // Subtle internal Cobalt accent light
  const cobaltAccent = new THREE.PointLight(0x3b82f6, 2.8, 12, 1.8);
  cobaltAccent.position.set(-1.4, 0.6, 2.4);
  scene.add(cobaltAccent);

  // Grounded slate blueprint floor grid + contact shadow
  const gridDivisions = quality === "high" ? 36 : 20;
  const floorGrid = new THREE.GridHelper(36, gridDivisions, 0x243247, 0x141d2b);
  floorGrid.position.y = -2.02;
  scene.add(floorGrid);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(5.8, 6.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.86,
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
