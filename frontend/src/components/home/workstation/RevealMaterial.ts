import * as THREE from "three";

export interface RevealUniforms {
  uReveal: { value: number };
  uDraftColor: { value: THREE.Color };
  uScanColor: { value: THREE.Color };
  uYMin: { value: number };
  uYMax: { value: number };
}

export interface RevealMaterialOptions extends THREE.MeshStandardMaterialParameters {
  /** World-space Y bounds [minY, maxY] across which the stealth-to-PBR scanline sweeps */
  yBounds?: [number, number];
  /** Stealth draft color at uReveal = 0 (deep graphite-obsidian — zero white blowout) */
  draftColor?: number;
  /** Scanline highlight accent color (Evalo Cobalt #3B82F6) */
  scanColor?: number;
}

export interface RevealMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: RevealUniforms;
}

/**
 * Patches Three.js MeshStandardMaterial via onBeforeCompile for a scroll-driven
 * stealth-graphite-to-PBR reveal (uReveal: 0 -> 1) with a restrained Cobalt laser line.
 *
 * - uReveal = 0: Deep stealth graphite silhouette with subtle 3D form shading (no glare).
 * - 0 < uReveal < 1: Thin Cobalt scanline sweeps upward, locking full PBR + emissive detail.
 * - uReveal = 1: Full dark anodized aluminum / matte slate / copper / subtle emissive PBR.
 */
export function createRevealMaterial(options: RevealMaterialOptions): RevealMaterialHandle {
  const {
    yBounds = [-2.0, 2.0],
    draftColor = 0x0c111b,
    scanColor = 0x3b82f6,
    ...matParams
  } = options;

  const uniforms: RevealUniforms = {
    uReveal: { value: 0 },
    uDraftColor: { value: new THREE.Color(draftColor) },
    uScanColor: { value: new THREE.Color(scanColor) },
    uYMin: { value: yBounds[0] },
    uYMax: { value: yBounds[1] },
  };

  const material = new THREE.MeshStandardMaterial(matParams);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uReveal = uniforms.uReveal;
    shader.uniforms.uDraftColor = uniforms.uDraftColor;
    shader.uniforms.uScanColor = uniforms.uScanColor;
    shader.uniforms.uYMin = uniforms.uYMin;
    shader.uniforms.uYMax = uniforms.uYMax;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying float vRevealWorldY;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vRevealWorldY = (modelMatrix * vec4(transformed, 1.0)).y;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uReveal;
uniform vec3 uDraftColor;
uniform vec3 uScanColor;
uniform float uYMin;
uniform float uYMax;
varying float vRevealWorldY;`
      )
      .replace(
        "#include <dithering_fragment>",
        `float rNormY = clamp((vRevealWorldY - uYMin) / max(0.001, uYMax - uYMin), 0.0, 1.0);
float rSweep = mix(-0.16, 1.16, clamp(uReveal, 0.0, 1.0));
float rRevealed = 1.0 - smoothstep(rSweep - 0.055, rSweep + 0.055, rNormY);
float rActive = smoothstep(0.02, 0.09, uReveal) * (1.0 - smoothstep(0.91, 0.99, uReveal));
float rScanBand = exp(-pow((rNormY - rSweep) / 0.032, 2.0)) * rActive;
float rLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
float rFormShade = clamp(rLuma * 0.55 + 0.35, 0.25, 0.75);
vec3 rDraftRgb = uDraftColor * rFormShade;
gl_FragColor.rgb = mix(rDraftRgb, gl_FragColor.rgb, rRevealed) + uScanColor * (rScanBand * 0.48);
#include <dithering_fragment>`
      );
  };

  material.customProgramCacheKey = () => "evalo-stealth-reveal-v2";

  return { material, uniforms };
}

/**
 * Convenience helper to update uReveal across a group of RevealMaterialHandles.
 */
export function setRevealGroup(handles: RevealMaterialHandle[], value: number) {
  const clamped = Math.max(0, Math.min(1, value));
  for (let i = 0; i < handles.length; i++) {
    handles[i].uniforms.uReveal.value = clamped;
  }
}
