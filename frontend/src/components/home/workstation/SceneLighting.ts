import * as THREE from "three";

export interface SceneLightingController {
  update: (progress: number) => void;
  dispose: () => void;
}

/**
 * Generates a lightweight procedural studio HDRI environment map using PMREMGenerator
 * and minimalist lightformer panels (overhead softbox, cool-white back rim, subtle crimson floor bounce).
 */
function createProceduralStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x09090b);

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

  // Overhead cool studio softbox — highlights chamfered anodized edges
  addLightformer(12, 5, 0xf1f5f9, 2.2, [0, 8, 1], [0, 0, 0]);
  // Crisp cool-white rear rim strip — separates dark silhouette from obsidian background
  addLightformer(10, 6, 0xe2e8f0, 2.6, [-5, 3, -7], [0, 0, 0]);
  // Right-side fill softbox — reveals glass panel reflections & interior depth
  addLightformer(7, 5, 0xcbd5e1, 1.4, [8, 2, 3], [0, 0, 0]);
  // Restrained crimson lower bounce — hardware-inspired warmth without muddy wash
  addLightformer(6, 3, 0xe52521, 0.9, [-3, -3.5, 4], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);

  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();

  return rt;
}

/**
 * Generates a soft radial contact shadow texture to ground the workstation on the floor grid.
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
  grad.addColorStop(0, "rgba(0, 0, 0, 0.78)");
  grad.addColorStop(0.5, "rgba(0, 0, 0, 0.36)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createSceneLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): SceneLightingController {
  // Subtle distance fog grounding the floor grid into obsidian charcoal
  scene.fog = new THREE.FogExp2(0x0b0b0d, 0.052);

  // Studio HDRI environment
  const envRT = createProceduralStudioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;

  // Low ambient fill so shadow crevices remain deep and high-contrast
  const ambient = new THREE.AmbientLight(0xd4d4d8, 0.28);
  scene.add(ambient);

  // Clean overhead studio key light
  const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.35);
  keyLight.position.set(5.5, 9, 6);
  scene.add(keyLight);

  // Soft cool-white back rim light — separates matte dark chassis from dark backdrop
  const backRim = new THREE.DirectionalLight(0xe2e8f0, 2.2);
  backRim.position.set(-5.5, 4.2, -6.5);
  scene.add(backRim);

  // Restrained crimson hardware accent light
  const crimsonAccent = new THREE.PointLight(0xe52521, 9, 14, 1.8);
  crimsonAccent.position.set(-1.6, 0.6, 2.6);
  scene.add(crimsonAccent);

  // Grounded blueprint floor grid + soft contact shadow
  const floorGrid = new THREE.GridHelper(32, 32, 0x2d1b1b, 0x1a1a1e);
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
      // Gently warm the interior crimson point light as the camera pushes inside the chassis
      const insideBoost = Math.sin(Math.max(0, Math.min(1, (progress - 0.15) / 0.7)) * Math.PI);
      crimsonAccent.intensity = 7 + insideBoost * 6;
      crimsonAccent.position.x = -1.6 + progress * 2.2;
    },
    dispose: () => {
      scene.environment = null;
      envRT.dispose();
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
