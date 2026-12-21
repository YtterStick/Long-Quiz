import * as THREE from "three";
import type { QualityTier } from "./buildStages";

export interface SceneLightingController {
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Generates a lightweight procedural studio HDRI environment map using PMREMGenerator
 * and minimalist lightformers tuned to Evalo's ultra-deep Midnight Obsidian & Cobalt palette.
 */
function createProceduralStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06080d);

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

  // Overhead cool studio softbox — highlights beveled anodized edges
  addLightformer(12, 5, 0xf8fafc, 2.35, [0, 8, 1.5], [0, 0, 0]);
  // Crisp cool-white rear rim strip — separates dark obsidian silhouette from backdrop
  addLightformer(10, 6, 0xe2e8f0, 2.85, [-5, 3.2, -7], [0, 0, 0]);
  // Right-side specular softbox — creates crisp edge reflections on tempered glass
  addLightformer(7, 5, 0xcbd5e1, 1.55, [8, 2, 3.5], [0, 0, 0]);
  // Restrained Evalo Cobalt lower studio bounce
  addLightformer(6, 3, 0x3b82f6, 1.05, [-3, -3.4, 4], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();

  return rt;
}

/**
 * Generates a soft radial contact shadow texture to ground the assembly on the slate grid.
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
  grad.addColorStop(0, "rgba(2, 4, 8, 0.88)");
  grad.addColorStop(0.5, "rgba(2, 4, 8, 0.42)");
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
  // Deep Midnight Obsidian distance fog so white laser beams & cobalt neon cages pop cleanly
  scene.fog = new THREE.FogExp2(0x080b11, 0.052);

  // High tier: Procedural PMREM studio HDRI; Low tier: lightweight hemisphere fill
  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.82;
  } else {
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 0.9);
    scene.add(hemi);
  }

  // Low ambient fill so shadow crevices remain dramatic and high-contrast
  const ambient = new THREE.AmbientLight(0xdbeafe, quality === "high" ? 0.22 : 0.4);
  scene.add(ambient);

  // Clean overhead studio key light
  const keyLight = new THREE.DirectionalLight(0xf8fafc, quality === "high" ? 1.45 : 1.75);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  // Soft cool-white back rim light separating matte hardware from Midnight Obsidian backdrop
  const backRim = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 2.4 : 2.65);
  backRim.position.set(-5.5, 4.2, -6.5);
  scene.add(backRim);

  // Restrained Evalo Cobalt accent light
  const cobaltAccent = new THREE.PointLight(0x3b82f6, 9.0, 14, 1.8);
  cobaltAccent.position.set(-1.6, 0.6, 2.6);
  scene.add(cobaltAccent);

  // Grounded slate blueprint floor grid + soft contact shadow
  const gridDivisions = quality === "high" ? 36 : 20;
  const floorGrid = new THREE.GridHelper(36, gridDivisions, 0x1e293b, 0x111827);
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
      const insideBoost = Math.sin(Math.max(0, Math.min(1, (progress - 0.14) / 0.7)) * Math.PI);
      cobaltAccent.intensity = 6.5 + insideBoost * 7.5;
      cobaltAccent.position.x = -1.6 + progress * 2.4;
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
