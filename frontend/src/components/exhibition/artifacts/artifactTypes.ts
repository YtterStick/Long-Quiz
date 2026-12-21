import type * as THREE from "three";

export interface ExhibitionArtifact {
  group: THREE.Group;
  /** Updates animation, seating, and uReveal shader uniforms. Returns active reveal [0..1]. */
  update: (progress: number, dt: number, reducedMotion: boolean) => number;
  /** Explicitly disposes every geometry, material, and texture created by this artifact. */
  dispose: () => void;
}
