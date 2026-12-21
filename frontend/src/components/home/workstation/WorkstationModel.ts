import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CHOREOGRAPHY_BANDS, type QualityTier } from "./scrollConfig";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface WorkstationModelController {
  root: THREE.Group;
  update: (progress: number, dt: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

/**
 * Chamfered architectural workstation model built with RoundedBoxGeometry,
 * distinct PBR materials (brushed aluminum, matte powder-coat, physical tempered glass,
 * true emissive red accents), curved AIO coolant tubes, and animated bus pulses.
 */
export function createWorkstationModel(
  scene: THREE.Scene,
  quality: QualityTier = "high"
): WorkstationModelController {
  const isLow = quality === "low";
  const bevelSegs = isLow ? 1 : 3;
  const smallBevelSegs = isLow ? 1 : 2;
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // ── Distinct PBR Materials ──
  // 1. Frame: Brushed dark anodized aluminum
  const frameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      metalness: 0.75,
      roughness: 0.35,
    })
  );

  // 2. Chassis Panels: Matte powder-coated dark gray
  const panelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151619,
      metalness: 0.1,
      roughness: 0.75,
    })
  );

  // 3. Dark PCB Substrate
  const pcbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x131114,
      metalness: 0.25,
      roughness: 0.65,
    })
  );

  // 4. Machined Copper Heatpipes
  const copperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c4138,
      metalness: 0.88,
      roughness: 0.26,
    })
  );

  // 5. Braided Matte Tubing / Cables
  const cableMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c1c20,
      metalness: 0.15,
      roughness: 0.82,
    })
  );

  // 6. Physical Tempered Glass Side Panel (High: physical transmission, Low LOD: lightweight tinted gloss)
  const glassMat: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial = isLow
    ? track(
        new THREE.MeshStandardMaterial({
          color: 0x242830,
          roughness: 0.14,
          metalness: 0.35,
          transparent: true,
          opacity: 0.36,
        })
      )
    : track(
        new THREE.MeshPhysicalMaterial({
          color: 0x20232a,
          transmission: 0.85,
          roughness: 0.08,
          metalness: 0.05,
          thickness: 0.35,
          ior: 1.52,
          transparent: true,
          opacity: 1,
        })
      );
  const baseGlassOpacity = isLow ? 0.36 : 1;
  const glassTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x24272d,
      metalness: 0.75,
      roughness: 0.32,
      transparent: true,
      opacity: 1,
    })
  );

  // 7. True Emissive Red Accents (intensity > 1 triggers restrained selective bloom)
  const emissiveRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a0606,
      emissive: new THREE.Color(0xe52521),
      emissiveIntensity: 2.25,
      roughness: 0.25,
      metalness: 0.1,
      toneMapped: false,
    })
  );

  const subtleWireMat = track(
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
    })
  );

  const redTraceMat = track(
    new THREE.LineBasicMaterial({
      color: 0xe52521,
      transparent: true,
      opacity: 0.78,
    })
  );

  const dropLineMat = track(
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
    })
  );

  // Helper: chamfered RoundedBox mesh with LOD-aware bevel segments
  const makeRounded = (
    w: number,
    h: number,
    d: number,
    radius: number,
    mat: THREE.Material,
    addWire = false
  ) => {
    const geo = track(new RoundedBoxGeometry(w, h, d, bevelSegs, radius));
    const mesh = new THREE.Mesh(geo, mat);
    if (addWire) {
      const edges = track(new THREE.EdgesGeometry(geo, 32));
      mesh.add(new THREE.LineSegments(edges, subtleWireMat));
    }
    return mesh;
  };

  // Shared fan builder (reuses geometries per radius for minimal draw calls)
  const makeFan = (radius: number, redBlades: boolean) => {
    const group = new THREE.Group();
    const rotor = new THREE.Group();

    const shroudGeo = track(new THREE.TorusGeometry(radius, 0.028, isLow ? 6 : 10, isLow ? 16 : 28));
    group.add(new THREE.Mesh(shroudGeo, frameMat));

    const hubGeo = track(
      new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.065, isLow ? 10 : 18)
    );
    hubGeo.rotateX(Math.PI / 2);
    rotor.add(new THREE.Mesh(hubGeo, frameMat));

    const bladeGeo = track(
      new RoundedBoxGeometry(radius * 0.62, radius * 0.14, 0.018, smallBevelSegs, 0.005)
    );
    const bladeMat = redBlades ? copperMat : panelMat;
    const bladeCount = isLow ? 5 : 7;
    for (let i = 0; i < bladeCount; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i / bladeCount) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.x = radius * 0.54;
      blade.rotation.x = 0.42;
      holder.add(blade);
      rotor.add(holder);
    }

    group.add(rotor);
    return { group, rotor };
  };

  // ── Master Root Group ──
  const root = new THREE.Group();
  scene.add(root);

  // 1. CHASSIS EXOSKELETON (Brushed Anodized Aluminum Frame + Matte Powder-Coated Panels)
  const chassis = new THREE.Group();
  root.add(chassis);

  // Outer anodized top & bottom chamfered rails
  const topFrame = makeRounded(1.94, 0.13, 3.52, 0.035, frameMat, true);
  topFrame.position.set(0, 1.88, 0);
  chassis.add(topFrame);

  const bottomFrame = makeRounded(1.94, 0.16, 3.52, 0.035, frameMat, true);
  bottomFrame.position.set(0, -1.86, 0);
  chassis.add(bottomFrame);

  // 4 Machined Chassis Feet
  const footGeo = track(new RoundedBoxGeometry(0.32, 0.12, 0.42, 2, 0.025));
  [
    [-0.72, -1.96, -1.35],
    [0.72, -1.96, -1.35],
    [-0.72, -1.96, 1.35],
    [0.72, -1.96, 1.35],
  ].forEach(([x, y, z]) => {
    const foot = new THREE.Mesh(footGeo, frameMat);
    foot.position.set(x, y, z);
    chassis.add(foot);
  });

  // Back plate, Left matte panel, Front recessed bezel, and Lower PSU shroud
  const backPanel = makeRounded(1.88, 3.64, 0.09, 0.025, panelMat, true);
  backPanel.position.set(0, 0, -1.72);
  chassis.add(backPanel);

  const leftPanel = makeRounded(0.09, 3.64, 3.44, 0.025, panelMat, true);
  leftPanel.position.set(-0.93, 0, 0);
  chassis.add(leftPanel);

  const frontFrameL = makeRounded(0.18, 3.64, 0.16, 0.025, frameMat);
  frontFrameL.position.set(-0.84, 0, 1.68);
  chassis.add(frontFrameL);

  const frontFrameR = makeRounded(0.18, 3.64, 0.16, 0.025, frameMat);
  frontFrameR.position.set(0.84, 0, 1.68);
  chassis.add(frontFrameR);

  // Matte lower PSU shroud with thin emissive red accent strip
  const psuShroud = makeRounded(1.76, 0.76, 3.24, 0.03, panelMat, true);
  psuShroud.position.set(0, -1.42, 0);
  chassis.add(psuShroud);

  const psuLedStrip = makeRounded(0.025, 0.03, 2.2, 0.008, emissiveRedMat);
  psuLedStrip.position.set(0.89, -1.07, 0);
  chassis.add(psuLedStrip);

  // Horizontal chamfered front intake louvers + top/bottom emissive red accents
  const louverGeo = track(new RoundedBoxGeometry(1.48, 0.045, 0.08, 2, 0.01));
  for (let i = 0; i < 11; i++) {
    const isAccent = i === 0 || i === 10;
    const slat = new THREE.Mesh(louverGeo, isAccent ? emissiveRedMat : frameMat);
    slat.position.set(0, -0.78 + i * 0.23, 1.72);
    chassis.add(slat);
  }

  // 2. PHYSICAL TEMPERED GLASS SIDE PANEL (+X, slides outward & fades in Stage 02)
  const glassGroup = new THREE.Group();
  glassGroup.position.set(0.95, 0, 0);
  root.add(glassGroup);

  const glassPane = makeRounded(0.045, 3.46, 3.24, 0.015, glassMat);
  glassGroup.add(glassPane);

  // Thin anodized perimeter frame strips around the glass
  const trimTop = makeRounded(0.055, 0.07, 3.28, 0.01, glassTrimMat);
  trimTop.position.set(0, 1.72, 0);
  glassGroup.add(trimTop);

  const trimBot = makeRounded(0.055, 0.07, 3.28, 0.01, glassTrimMat);
  trimBot.position.set(0, -1.72, 0);
  glassGroup.add(trimBot);

  const trimFront = makeRounded(0.055, 3.48, 0.07, 0.01, glassTrimMat);
  trimFront.position.set(0, 0, 1.62);
  glassGroup.add(trimFront);

  const trimBack = makeRounded(0.055, 3.48, 0.07, 0.01, glassTrimMat);
  trimBack.position.set(0, 0, -1.62);
  glassGroup.add(trimBack);

  // 3. DETAILED MOTHERBOARD PCB (VRM Fins, Capacitors, CMOS, PCIe, Animated Bus Pulses)
  const mobo = new THREE.Group();
  mobo.position.set(-0.77, 0.2, -0.18);
  root.add(mobo);

  const moboBoard = makeRounded(0.08, 2.66, 2.36, 0.02, pcbMat, true);
  mobo.add(moboBoard);

  const ioArmor = makeRounded(0.32, 0.94, 0.36, 0.03, frameMat, true);
  ioArmor.position.set(0.19, 0.68, -0.88);
  mobo.add(ioArmor);

  // 12x Chamfered VRM Heatsink Fins
  const vrmFinGeo = track(new RoundedBoxGeometry(0.24, 0.2, 0.036, 2, 0.008));
  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(vrmFinGeo, frameMat);
    fin.position.set(0.15, 1.08, -0.58 + i * 0.095);
    mobo.add(fin);
  }

  // 6x Solid Capacitors
  const capGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 14));
  capGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const cap = new THREE.Mesh(capGeo, frameMat);
    cap.position.set(0.1, 0.06 + i * 0.16, -0.58);
    mobo.add(cap);
  }

  // CMOS Cell
  const cmosGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 20));
  cmosGeo.rotateZ(Math.PI / 2);
  const cmos = new THREE.Mesh(cmosGeo, copperMat);
  cmos.position.set(0.06, -0.78, -0.24);
  mobo.add(cmos);

  // 3x PCIe x16 Slots
  const pcieGeo = track(new RoundedBoxGeometry(0.09, 0.07, 1.12, 2, 0.01));
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(pcieGeo, i === 0 ? emissiveRedMat : frameMat);
    slot.position.set(0.085, -0.35 - i * 0.34, -0.18);
    mobo.add(slot);
  }

  // Circuit Bus Traces + Animated Glowing Data Pulses
  const busCurves: THREE.CatmullRomCurve3[] = [];
  [
    [new THREE.Vector3(0.055, 0.52, -0.18), new THREE.Vector3(0.055, 0.52, 0.45), new THREE.Vector3(0.055, 0.52, 0.92)],
    [new THREE.Vector3(0.055, 0.38, -0.18), new THREE.Vector3(0.055, -0.35, -0.18), new THREE.Vector3(0.055, -0.35, 0.65)],
    [new THREE.Vector3(0.055, 0.06, -0.18), new THREE.Vector3(0.055, 0.06, 0.26), new THREE.Vector3(0.055, -0.68, 0.26)],
  ].forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    busCurves.push(curve);
    const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)));
    mobo.add(new THREE.Line(geo, idx === 1 ? redTraceMat : subtleWireMat));
  });

  const pulseGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
  const dataPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; speed: number; phase: number }> = [];
  busCurves.forEach((curve, i) => {
    for (let j = 0; j < 2; j++) {
      const mesh = new THREE.Mesh(pulseGeo, emissiveRedMat);
      mobo.add(mesh);
      dataPulses.push({ mesh, curve, speed: 0.24 + i * 0.05, phase: j * 0.5 + i * 0.18 });
    }
  });

  // 4. CPU SOCKET, EXPOSED SILICON DIE, BEVELED IHS & AIO LIQUID COOLER
  const cpuSocket = new THREE.Group();
  cpuSocket.position.set(-0.64, 0.48, -0.18);
  root.add(cpuSocket);

  cpuSocket.add(makeRounded(0.07, 0.68, 0.68, 0.015, frameMat, true));
  const cpuDie = makeRounded(0.075, 0.34, 0.34, 0.012, emissiveRedMat);
  cpuDie.position.set(0.045, 0, 0);
  cpuSocket.add(cpuDie);

  const cpuIhs = makeRounded(0.055, 0.52, 0.52, 0.018, frameMat, true);
  cpuIhs.position.set(-0.54, 0.48, -0.18);
  root.add(cpuIhs);

  // Circular AIO Pump Block
  const aioPump = new THREE.Group();
  aioPump.position.set(-0.42, 0.48, -0.18);
  root.add(aioPump);

  const pumpBodyGeo = track(new THREE.CylinderGeometry(0.28, 0.31, 0.26, 28));
  pumpBodyGeo.rotateZ(Math.PI / 2);
  aioPump.add(new THREE.Mesh(pumpBodyGeo, frameMat));

  const pumpRingGeo = track(new THREE.TorusGeometry(0.22, 0.018, 10, 32));
  pumpRingGeo.rotateY(Math.PI / 2);
  const pumpRing = new THREE.Mesh(pumpRingGeo, emissiveRedMat);
  pumpRing.position.x = 0.135;
  aioPump.add(pumpRing);

  // Top 240mm Radiator + 2x Spinning Top Fans
  const radGroup = new THREE.Group();
  radGroup.position.set(0, 1.58, 0.05);
  root.add(radGroup);
  radGroup.add(makeRounded(1.12, 0.22, 2.28, 0.03, panelMat, true));

  const topFan1 = makeFan(0.45, false);
  topFan1.group.rotation.x = Math.PI / 2;
  topFan1.group.position.set(0, -0.13, -0.52);
  radGroup.add(topFan1.group);

  const topFan2 = makeFan(0.45, false);
  topFan2.group.rotation.x = Math.PI / 2;
  topFan2.group.position.set(0, -0.13, 0.52);
  radGroup.add(topFan2.group);

  // Curved AIO Liquid-Cooling Tubes
  [
    [
      new THREE.Vector3(-0.34, 0.58, -0.04),
      new THREE.Vector3(0.08, 0.88, 0.58),
      new THREE.Vector3(0.18, 1.3, 0.88),
      new THREE.Vector3(0.06, 1.5, 0.94),
    ],
    [
      new THREE.Vector3(-0.34, 0.38, 0.04),
      new THREE.Vector3(0.22, 0.74, 0.72),
      new THREE.Vector3(0.32, 1.24, 1.04),
      new THREE.Vector3(0.16, 1.5, 1.04),
    ],
  ].forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = track(new THREE.TubeGeometry(curve, 28, 0.036, 10, false));
    root.add(new THREE.Mesh(geo, cableMat));
  });

  // Braided 24-pin ATX Cable
  const atxCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.64, 0.36, 0.98),
    new THREE.Vector3(-0.42, 0.34, 1.18),
    new THREE.Vector3(-0.52, -0.52, 1.24),
    new THREE.Vector3(-0.62, -1.16, 0.96),
  ]);
  const atxGeo = track(new THREE.TubeGeometry(atxCurve, 24, 0.054, 10, false));
  root.add(new THREE.Mesh(atxGeo, cableMat));

  // 5. TRIPLE-FAN FLAGSHIP GPU (Beveled Shroud, Copper Heatpipes, Emissive Strip, 3 Fans)
  const gpuGroup = new THREE.Group();
  gpuGroup.position.set(-0.14, -0.26, -0.02);
  root.add(gpuGroup);

  gpuGroup.add(makeRounded(1.04, 0.38, 2.38, 0.04, frameMat, true));
  const gpuLightBar = makeRounded(0.04, 0.045, 2.02, 0.01, emissiveRedMat);
  gpuLightBar.position.set(0.52, 0.11, 0);
  gpuGroup.add(gpuLightBar);

  const pipeGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 2.16, 10));
  pipeGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const pipe = new THREE.Mesh(pipeGeo, copperMat);
    pipe.position.set(0.42 - i * 0.16, -0.18, 0);
    gpuGroup.add(pipe);
  }

  const gpuFans: Array<{ rotor: THREE.Group }> = [];
  [-0.72, 0, 0.72].forEach((zPos) => {
    const fan = makeFan(0.32, false);
    fan.group.rotation.x = Math.PI / 2;
    fan.group.position.set(0.04, -0.21, zPos);
    gpuGroup.add(fan.group);
    gpuFans.push(fan);
  });

  // 6. 4x DDR5 RAM STICKS + ARMORED NVMe M.2 HEATSINK
  const ramBodyGeo = track(new RoundedBoxGeometry(0.38, 1.08, 0.052, 2, 0.01));
  const ramLedGeo = track(new RoundedBoxGeometry(0.036, 1.06, 0.054, 2, 0.008));
  const ramSticks: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const stick = new THREE.Group();
    stick.add(new THREE.Mesh(ramBodyGeo, frameMat));
    const led = new THREE.Mesh(ramLedGeo, emissiveRedMat);
    led.position.x = 0.2;
    stick.add(led);
    stick.position.set(-0.52, 0.56, 0.42 + i * 0.13);
    root.add(stick);
    ramSticks.push(stick);
  }

  const nvmeGroup = new THREE.Group();
  nvmeGroup.position.set(-0.62, 0.06, 0.16);
  root.add(nvmeGroup);
  nvmeGroup.add(makeRounded(0.16, 0.2, 0.84, 0.025, frameMat, true));
  const nvmeStripe = makeRounded(0.025, 0.035, 0.68, 0.008, emissiveRedMat);
  nvmeStripe.position.set(0.085, 0.03, 0);
  nvmeGroup.add(nvmeStripe);

  // 7. 3x FRONT INTAKE FANS + 1x REAR EXHAUST FAN
  const frontFans: Array<{ group: THREE.Group; rotor: THREE.Group }> = [];
  [0.98, 0.06, -0.86].forEach((yPos) => {
    const fan = makeFan(0.43, true);
    fan.group.position.set(0, yPos, 1.54);
    root.add(fan.group);
    frontFans.push(fan);
  });

  const rearFan = makeFan(0.43, false);
  rearFan.group.position.set(0, 0.65, -1.58);
  root.add(rearFan.group);

  // 8. ARCHITECTURAL VERTICAL DROP-LINES + FLOATING RED AXIS GIZMO
  const dropGroup = new THREE.Group();
  root.add(dropGroup);
  const tipGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
  const tipMat = track(new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }));
  [
    [-1.4, 4.4, -1.5],
    [-1.05, 4.4, -1.5],
    [-0.7, 4.4, -1.5],
  ].forEach(([x, yTop, z]) => {
    const geo = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, yTop, z),
        new THREE.Vector3(x, -1.2, z),
      ])
    );
    dropGroup.add(new THREE.Line(geo, dropLineMat));
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(x, -1.2, z);
    dropGroup.add(tip);
  });

  // Minimal floating red x/y/z coordinate gizmo
  const gizmo = new THREE.Group();
  gizmo.position.set(1.25, -0.92, 1.15);
  const gizmoMat = track(new THREE.LineBasicMaterial({ color: 0xe52521 }));
  [
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.42, 0, 0)],
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.42, 0)],
    [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0.42)],
  ].forEach((pts) => {
    const geo = track(new THREE.BufferGeometry().setFromPoints(pts));
    gizmo.add(new THREE.Line(geo, gizmoMat));
  });
  root.add(gizmo);

  let pulseTime = 0;

  return {
    root,
    update: (progress: number, dt: number, reducedMotion: boolean) => {
      const p = clamp(progress, 0, 1);
      pulseTime += reducedMotion ? 0 : dt;

      // Subtle settle/reassembly right at the end (0.93 -> 1.00)
      const reassemble = 1 - smoothstep(0.93, 1.0, p);

      // Band 0.18–0.35: Tempered glass side panel slides outward and fades smoothly
      const glassStrip =
        smoothstep(CHOREOGRAPHY_BANDS.glassStrip[0], CHOREOGRAPHY_BANDS.glassStrip[1], p) *
        reassemble;
      glassGroup.position.x = 0.95 + glassStrip * 2.4;
      glassGroup.position.z = glassStrip * 0.45;
      glassGroup.rotation.y = glassStrip * 0.16;
      const openFade = 1 - smoothstep(0.22, 0.34, p);
      const closeReturn = smoothstep(0.94, 1.0, p);
      const glassAlpha = clamp(Math.max(openFade, closeReturn), 0, 1);
      glassMat.opacity = glassAlpha * baseGlassOpacity;
      glassTrimMat.opacity = glassAlpha;
      glassGroup.visible = glassAlpha > 0.02;

      // Band 0.35–0.55: Core assembly / liquid-cooled block lifts off exposed core
      const cpuLift = smoothstep(0.32, 0.48, p) * reassemble;
      cpuIhs.position.x = -0.54 + cpuLift * 0.56;
      aioPump.position.x = -0.42 + cpuLift * 1.18;
      aioPump.position.y = 0.48 + cpuLift * 0.22;

      // Band 0.55–0.75: Primary triple-fan subsystem slides outward + front rotors breathe forward
      const gpuSlide = smoothstep(0.5, 0.65, p) * reassemble;
      gpuGroup.position.x = -0.14 + gpuSlide * 1.32;
      gpuGroup.position.y = -0.26 - gpuSlide * 0.18;
      gpuGroup.position.z = -0.02 + gpuSlide * 0.28;

      const frontExpand = smoothstep(0.62, 0.74, p) * reassemble;
      frontFans.forEach((f, i) => {
        f.group.position.z = 1.54 + frontExpand * (0.42 + i * 0.05);
      });

      // Band 0.75–1.00: Pull-back macro pan across illuminated memory & storage modules
      const memSpread = smoothstep(0.72, 0.84, p) * reassemble;
      ramSticks.forEach((stick, i) => {
        stick.position.x = -0.52 + memSpread * (0.82 + i * 0.18);
        stick.position.y = 0.56 + memSpread * (0.14 + i * 0.04);
        stick.position.z = 0.42 + i * 0.13 + memSpread * (i * 0.1);
      });
      nvmeGroup.position.x = -0.62 + memSpread * 1.15;
      nvmeGroup.position.z = 0.16 + memSpread * 0.58;

      // Gentle sculptural yaw across the scroll for richer 3D silhouettes
      root.rotation.y = Math.sin(p * Math.PI * 1.35) * 0.14;

      // Spin all 9 fans smoothly at 60fps
      if (!reducedMotion) {
        const fanDelta = dt * 4.4;
        frontFans.forEach((f) => {
          f.rotor.rotation.z -= fanDelta;
        });
        rearFan.rotor.rotation.z -= fanDelta * 0.9;
        topFan1.rotor.rotation.z -= fanDelta * 0.95;
        topFan2.rotor.rotation.z -= fanDelta * 0.95;
        gpuFans.forEach((f) => {
          f.rotor.rotation.z -= fanDelta * 1.3;
        });
      }

      // Advance glowing red data pulses along circuit traces
      dataPulses.forEach((pulse) => {
        const t = (pulseTime * pulse.speed + pulse.phase) % 1;
        pulse.curve.getPointAt(t, pulse.mesh.position);
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
