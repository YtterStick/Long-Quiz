import * as THREE from "three";
import type { QualityTier } from "./buildStages";

export interface SceneLightingController {
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Generates a lightweight procedural studio HDRI environment map using PMREMGenerator
 * and minimalist lightformers tuned to Evalo's Midnight Slate & Cobalt brand palette.
 */
function createProceduralStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0f16);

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
  addLightformer(12, 5, 0xf8fafc, 2.25, [0, 8, 1.5], [0, 0, 0]);
  // Crisp cool-white rear rim strip — separates dark slate chassis from midnight backdrop
  addLightformer(10, 6, 0xe2e8f0, 2.75, [-5, 3.2, -7], [0, 0, 0]);
  // Right-side specular softbox — creates refined edge reflections on tempered glass
  addLightformer(7, 5, 0xcbd5e1, 1.45, [8, 2, 3.5], [0, 0, 0]);
  // Restrained Evalo Cobalt lower studio accent
  addLightformer(6, 3, 0x3b82f6, 0.95, [-3, -3.4, 4], [0, 0, 0]);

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
  grad.addColorStop(0, "rgba(4, 7, 12, 0.82)");
  grad.addColorStop(0.5, "rgba(4, 7, 12, 0.36)");
  grad.addColorStop(1, "rgba(4, 7, 12, 0)");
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
  // Subtle Midnight Slate distance fog grounding the floor grid
  scene.fog = new THREE.FogExp2(0x0e1117, 0.056);

  // High tier: Procedural PMREM studio HDRI; Low tier: lightweight baked-style hemisphere fill
  let envRT: THREE.WebGLRenderTarget | null = null;
  if (quality === "high") {
    envRT = createProceduralStudioEnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.88;
  } else {
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x161b24, 0.9);
    scene.add(hemi);
  }

  // Low ambient fill so shadow crevices remain deep and crisp
  const ambient = new THREE.AmbientLight(0xdbeafe, quality === "high" ? 0.28 : 0.45);
  scene.add(ambient);

  // Clean overhead studio key light
  const keyLight = new THREE.DirectionalLight(0xf8fafc, quality === "high" ? 1.4 : 1.7);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  // Soft cool-white back rim light separating matte hardware from Midnight Slate background
  const backRim = new THREE.DirectionalLight(0xe2e8f0, quality === "high" ? 2.35 : 2.6);
  backRim.position.set(-5.5, 4.2, -6.5);
  scene.add(backRim);

  // Restrained Evalo Cobalt accent light
  const cobaltAccent = new THREE.PointLight(0x3b82f6, 8.5, 14, 1.8);
  cobaltAccent.position.set(-1.6, 0.6, 2.6);
  scene.add(cobaltAccent);

  // Grounded architectural blueprint floor grid + soft contact shadow
  const gridDivisions = quality === "high" ? 32 : 20;
  const floorGrid = new THREE.GridHelper(32, gridDivisions, 0x26354d, 0x171e2b);
  floorGrid.position.y = -2.02;
  scene.add(floorGrid);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(5.6, 6.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.set(0, -2.01, 0);
  scene.add(contactShadow);

  return {
    update: (progress: number) => {
      const insideBoost = Math.sin(Math.max(0, Math.min(1, (progress - 0.14) / 0.7)) * Math.PI);
      cobaltAccent.intensity = 6.5 + insideBoost * 6.5;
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
