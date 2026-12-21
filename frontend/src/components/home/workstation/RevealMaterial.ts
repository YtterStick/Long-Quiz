import * as THREE from "three";

export interface RevealUniforms {
  uReveal: { value: number };
  uDraftColor: { value: THREE.Color };
  uScanColor: { value: THREE.Color };
  uYMin: { value: number };
  uYMax: { value: number };
}

export interface RevealMaterialOptions extends THREE.MeshStandardMaterialParameters {
  /** World-space Y bounds [minY, maxY] across which the white-to-color scanline sweeps */
  yBounds?: [number, number];
  /** Draft white color at uReveal = 0 (defaults to crisp architectural off-white) */
  draftColor?: number;
  /** Scanline highlight accent color (defaults to Evalo Cobalt #3B82F6) */
  scanColor?: number;
}

export interface RevealMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: RevealUniforms;
}

/**
 * Patches Three.js MeshStandardMaterial via onBeforeCompile to support a scroll-driven
 * white-to-color reveal (uReveal: 0 -> 1) with an Evalo Cobalt scanline edge highlight.
 *
 * - uReveal = 0: Crisp white/draft architectural silhouette with soft 3D form shading.
 * - 0 < uReveal < 1: Luminous cobalt scanline sweeps upward, painting full PBR + emissive color.
 * - uReveal = 1: Full dark anodized aluminum / matte slate / copper / emissive PBR locked in.
 */
export function createRevealMaterial(options: RevealMaterialOptions): RevealMaterialHandle {
  const {
    yBounds = [-2.0, 2.0],
    draftColor = 0xe8edf5,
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

    // Vertex: pass world-space Y cleanly without relying on optional USE_ENVMAP chunks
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

    // Fragment: blend architectural white draft -> full PBR color across a crisp cobalt scanline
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
float rRevealed = 1.0 - smoothstep(rSweep - 0.065, rSweep + 0.065, rNormY);
float rActive = smoothstep(0.01, 0.08, uReveal) * (1.0 - smoothstep(0.92, 0.99, uReveal));
float rScanBand = exp(-pow((rNormY - rSweep) / 0.048, 2.0)) * rActive;
float rLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
float rFormShade = clamp(rLuma * 1.45 + 0.56, 0.52, 0.96);
vec3 rDraftRgb = uDraftColor * rFormShade;
gl_FragColor.rgb = mix(rDraftRgb, gl_FragColor.rgb, rRevealed) + uScanColor * (rScanBand * 1.45);
#include <dithering_fragment>`
      );
  };

  material.customProgramCacheKey = () => "evalo-white-to-color-reveal-v1";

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
