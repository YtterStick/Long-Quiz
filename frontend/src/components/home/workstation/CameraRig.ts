import * as THREE from "three";
import {
  CAMERA_LOOKAT_POINTS,
  CAMERA_PATH_POINTS,
  REDUCED_MOTION_KEYFRAMES,
  SCROLL_CHAPTERS,
  getActiveStageIndex,
} from "./scrollConfig";

export interface CameraRigController {
  update: (
    progress: number,
    pointerX: number,
    pointerY: number,
    reducedMotion: boolean
  ) => void;
}

/**
 * Smooth CatmullRomCurve3 camera rig with independent lookAt target spline
 * and damped pointer parallax so the camera glides seamlessly between stages.
 */
export function createCameraRig(camera: THREE.PerspectiveCamera): CameraRigController {
  const positionCurve = new THREE.CatmullRomCurve3(
    CAMERA_PATH_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
    0.5
  );

  const lookAtCurve = new THREE.CatmullRomCurve3(
    CAMERA_LOOKAT_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
    0.5
  );

  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  const currentPos = new THREE.Vector3(...CAMERA_PATH_POINTS[0]);
  const currentLook = new THREE.Vector3(...CAMERA_LOOKAT_POINTS[0]);
  const rightVec = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let initialized = false;

  camera.position.copy(currentPos);
  camera.lookAt(currentLook);

  return {
    update: (progress, pointerX, pointerY, reducedMotion) => {
      const clamped = Math.max(0, Math.min(1, progress));

      if (reducedMotion) {
        const stage = SCROLL_CHAPTERS[getActiveStageIndex(clamped)];
        const kf = REDUCED_MOTION_KEYFRAMES[stage.id];
        targetPos.set(...kf.pos);
        targetLook.set(...kf.target);
        camera.position.copy(targetPos);
        camera.lookAt(targetLook);
        return;
      }

      // Sample continuous camera & lookAt splines
      positionCurve.getPointAt(clamped, targetPos);
      lookAtCurve.getPointAt(clamped, targetLook);

      // Smoothly damp pointer input (keeps the scene subtly alive when scroll pauses)
      smoothPointerX += (pointerX - smoothPointerX) * 0.055;
      smoothPointerY += (pointerY - smoothPointerY) * 0.055;

      // Apply restrained parallax along camera's local right & vertical axes
      forwardVec.subVectors(targetLook, targetPos).normalize();
      rightVec.crossVectors(forwardVec, worldUp).normalize();
      targetPos.addScaledVector(rightVec, smoothPointerX * 0.28);
      targetPos.y += -smoothPointerY * 0.16;

      if (!initialized) {
        currentPos.copy(targetPos);
        currentLook.copy(targetLook);
        initialized = true;
      } else {
        // Additional micro-damping for silky inertia even during fast wheel jumps
        currentPos.lerp(targetPos, 0.11);
        currentLook.lerp(targetLook, 0.12);
      }

      camera.position.copy(currentPos);
      camera.lookAt(currentLook);
    },
  };
}
