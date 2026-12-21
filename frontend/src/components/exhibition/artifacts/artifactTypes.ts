import type * as THREE from "three";
import type { ViewChapter } from "../exhibitionManifest";

export interface ExhibitionArtifact {
  group: THREE.Group;
  /** Updates animation, seating, active subsystem lights, and uReveal uniforms. Returns active reveal [0..1]. */
  update: (progress: number, dt: number, reducedMotion: boolean, activeChapter: ViewChapter) => number;
  /** Explicitly disposes every geometry, material, and texture created by this artifact. */
  dispose: () => void;
}
