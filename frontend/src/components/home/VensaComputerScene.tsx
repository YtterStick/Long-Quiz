"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeBox(
  w: number,
  h: number,
  d: number,
  fillMat: THREE.Material,
  edgeMat: THREE.LineBasicMaterial
) {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, fillMat);
  const edgesGeo = new THREE.EdgesGeometry(geo);
  const edges = new THREE.LineSegments(edgesGeo, edgeMat);
  group.add(mesh);
  group.add(edges);
  return { group, geo, edgesGeo };
}

function makeWireFan(
  radius: number,
  bladeColor: number,
  rimMat: THREE.LineBasicMaterial
) {
  const fanGroup = new THREE.Group();
  const rotor = new THREE.Group();

  const ringGeo = new THREE.TorusGeometry(radius, 0.022, 8, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
  });
  fanGroup.add(new THREE.Mesh(ringGeo, ringMat));

  const outerFrameGeo = new THREE.TorusGeometry(radius * 1.07, 0.01, 4, 4);
  outerFrameGeo.rotateZ(Math.PI / 4);
  const outerFrame = new THREE.LineSegments(new THREE.EdgesGeometry(outerFrameGeo), rimMat);
  fanGroup.add(outerFrame);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.06, 16);
  hubGeo.rotateX(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x1a1416,
    metalness: 0.78,
    roughness: 0.28,
  });
  rotor.add(new THREE.Mesh(hubGeo, hubMat));

  const bladeGeo = new THREE.BoxGeometry(radius * 0.62, radius * 0.14, 0.018);
  const bladeEdgesGeo = new THREE.EdgesGeometry(bladeGeo);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: bladeColor,
    transparent: true,
    opacity: 0.34,
  });
  for (let i = 0; i < 7; i++) {
    const holder = new THREE.Group();
    holder.rotation.z = (i / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.x = radius * 0.54;
    blade.rotation.x = 0.45;
    blade.add(new THREE.LineSegments(bladeEdgesGeo, rimMat));
    holder.add(blade);
    rotor.add(holder);
  }

  fanGroup.add(rotor);
  return {
    fanGroup,
    rotor,
    disposables: [ringGeo, ringMat, outerFrameGeo, hubGeo, hubMat, bladeGeo, bladeEdgesGeo, bladeMat],
  };
}

function makeTube(
  points: THREE.Vector3[],
  radius: number,
  mat: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 28, radius, 8, false);
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  let edgesGeo: THREE.EdgesGeometry | undefined;
  if (edgeMat) {
    edgesGeo = new THREE.EdgesGeometry(geo, 38);
    group.add(new THREE.LineSegments(edgesGeo, edgeMat));
  }
  return { group, curve, geo, edgesGeo };
}

function makeAxisGizmo(size = 0.44) {
  const g = new THREE.Group();
  const redMat = new THREE.LineBasicMaterial({ color: 0xe52521 });
  const xGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(size, 0, 0),
  ]);
  const yGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, size, 0),
  ]);
  const zGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, size),
  ]);
  g.add(new THREE.Line(xGeo, redMat));
  g.add(new THREE.Line(yGeo, redMat));
  g.add(new THREE.Line(zGeo, redMat));
  const dotGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  g.add(new THREE.Mesh(dotGeo, dotMat));
  return { group: g, disposables: [redMat, xGeo, yGeo, zGeo, dotGeo, dotMat] };
}

export function VensaComputerScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0d0c0e, 0.048);

    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      90
    );
    camera.position.set(2.4, 2.2, 8.8);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(6, 9, 7);
    scene.add(keyLight);

    const crimsonSpot = new THREE.PointLight(0xe52521, 18, 22, 1.7);
    crimsonSpot.position.set(-2.2, 1.6, 3.0);
    scene.add(crimsonSpot);

    const coolRim = new THREE.PointLight(0x88b4ff, 4.2, 18, 1.8);
    coolRim.position.set(5.2, 3.2, -3.5);
    scene.add(coolRim);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Shared Materials
    const chassisMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x121014,
        metalness: 0.74,
        roughness: 0.4,
        transparent: true,
        opacity: 0.9,
      })
    );
    const darkMetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1c1a1f,
        metalness: 0.84,
        roughness: 0.25,
      })
    );
    const pcbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x181113,
        metalness: 0.42,
        roughness: 0.58,
      })
    );
    const copperMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x6e3a32,
        metalness: 0.88,
        roughness: 0.28,
      })
    );
    const cableMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x201d22,
        metalness: 0.3,
        roughness: 0.78,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e1618,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.22,
      })
    );
    const redGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xe52521 }));
    const whiteGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }));
    const whiteEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: 0xf2f2f2,
        transparent: true,
        opacity: 0.3,
      })
    );
    const softEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
      })
    );
    const redEdgeMat = track(
      new THREE.LineBasicMaterial({
        color: 0xe52521,
        transparent: true,
        opacity: 0.9,
      })
    );
    const dropLineMat = track(
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.34,
      })
    );

    // ── Blueprint Floor Grid ──
    const floorGrid = new THREE.GridHelper(34, 34, 0x3b2222, 0x1c1b1f);
    floorGrid.position.y = -2.05;
    scene.add(floorGrid);

    // ── Master Workstation Root ──
    const root = new THREE.Group();
    scene.add(root);

    // ════════════════════════════════════════════════════════
    // A. HERO DESK PERIPHERALS (Ultrawide Monitor + Keyboard)
    // ════════════════════════════════════════════════════════
    const peripherals = new THREE.Group();
    root.add(peripherals);

    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(-2.35, -0.1, 0.35);
    monitorGroup.rotation.y = 0.22;
    peripherals.add(monitorGroup);

    const screenBezel = makeBox(3.15, 1.52, 0.1, darkMetalMat, whiteEdgeMat);
    screenBezel.group.position.set(0, 0.52, 0);
    monitorGroup.add(screenBezel.group);
    track(screenBezel.geo);
    track(screenBezel.edgesGeo);

    // Subtle red UI lines inside the ultrawide screen
    const uiLineGeo = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1.32, 0.85, 0.06),
        new THREE.Vector3(1.32, 0.85, 0.06),
      ])
    );
    monitorGroup.add(new THREE.Line(uiLineGeo, redEdgeMat));
    for (let i = 0; i < 4; i++) {
      const rowGeo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-1.25, 0.55 - i * 0.22, 0.06),
          new THREE.Vector3(i % 2 === 0 ? 0.65 : 1.05, 0.55 - i * 0.22, 0.06),
        ])
      );
      monitorGroup.add(new THREE.Line(rowGeo, softEdgeMat));
    }

    const standNeck = makeBox(0.18, 1.15, 0.14, darkMetalMat, softEdgeMat);
    standNeck.group.position.set(0, -0.45, -0.16);
    monitorGroup.add(standNeck.group);
    track(standNeck.geo);
    track(standNeck.edgesGeo);

    const standBase = makeBox(1.1, 0.06, 0.62, darkMetalMat, whiteEdgeMat);
    standBase.group.position.set(0, -1.04, -0.02);
    monitorGroup.add(standBase.group);
    track(standBase.geo);
    track(standBase.edgesGeo);

    // Low-Profile Mechanical Keyboard
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-2.15, -1.02, 1.48);
    kbGroup.rotation.y = 0.22;
    peripherals.add(kbGroup);

    const kbBase = makeBox(1.95, 0.07, 0.68, darkMetalMat, whiteEdgeMat);
    kbGroup.add(kbBase.group);
    track(kbBase.geo);
    track(kbBase.edgesGeo);

    const keyGeo = track(new THREE.BoxGeometry(0.11, 0.04, 0.1));
    const keyEdges = track(new THREE.EdgesGeometry(keyGeo));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 11; c++) {
        const key = new THREE.Mesh(keyGeo, r === 0 && c === 0 ? redGlowMat : darkMetalMat);
        key.position.set(-0.78 + c * 0.155, 0.055, -0.2 + r * 0.13);
        key.add(new THREE.LineSegments(keyEdges, softEdgeMat));
        kbGroup.add(key);
      }
    }

    // ════════════════════════════════════════════════════════
    // B. PC TOWER CHASSIS
    // ════════════════════════════════════════════════════════
    const pcGroup = new THREE.Group();
    pcGroup.position.set(0.95, 0, 0);
    root.add(pcGroup);

    const chassisSpecs: Array<[number, number, number, number, number, number, THREE.Material, THREE.LineBasicMaterial]> = [
      [1.9, 3.7, 0.08, 0, 0, -1.7, chassisMat, whiteEdgeMat],
      [0.08, 3.7, 3.45, -0.92, 0, 0, chassisMat, whiteEdgeMat],
      [1.9, 0.1, 3.45, 0, 1.85, 0, chassisMat, whiteEdgeMat],
      [1.9, 0.14, 3.45, 0, -1.85, 0, chassisMat, whiteEdgeMat],
      [1.9, 3.7, 0.12, 0, 0, 1.7, chassisMat, softEdgeMat],
      [1.76, 0.72, 3.2, 0, -1.42, 0, darkMetalMat, softEdgeMat],
    ];
    chassisSpecs.forEach(([w, h, d, x, y, z, mat, edge]) => {
      const part = makeBox(w, h, d, mat, edge);
      part.group.position.set(x, y, z);
      pcGroup.add(part.group);
      track(part.geo);
      track(part.edgesGeo);
    });

    // Front perforated vent slats
    const slatGeo = track(new THREE.BoxGeometry(1.48, 0.04, 0.06));
    for (let i = 0; i < 11; i++) {
      const slat = new THREE.Mesh(slatGeo, i === 0 || i === 10 ? redGlowMat : darkMetalMat);
      slat.position.set(0, -0.72 + i * 0.22, 1.76);
      pcGroup.add(slat);
    }

    // Tempered Glass Side Panel (+X)
    const glassPanel = makeBox(0.055, 3.52, 3.24, glassMat, redEdgeMat);
    glassPanel.group.position.set(0.95, 0, 0);
    pcGroup.add(glassPanel.group);
    track(glassPanel.geo);
    track(glassPanel.edgesGeo);

    // ════════════════════════════════════════════════════════
    // C. DETAILED MOTHERBOARD PCB (VRM fins, capacitors, CMOS, PCIe)
    // ════════════════════════════════════════════════════════
    const moboGroup = new THREE.Group();
    moboGroup.position.set(-0.76, 0.2, -0.18);
    pcGroup.add(moboGroup);

    const moboBoard = makeBox(0.09, 2.65, 2.35, pcbMat, whiteEdgeMat);
    moboGroup.add(moboBoard.group);
    track(moboBoard.geo);
    track(moboBoard.edgesGeo);

    // Rear I/O Armor Block
    const ioArmor = makeBox(0.32, 0.92, 0.36, darkMetalMat, softEdgeMat);
    ioArmor.group.position.set(0.2, 0.68, -0.88);
    moboGroup.add(ioArmor.group);
    track(ioArmor.geo);
    track(ioArmor.edgesGeo);

    // 12x VRM Heatsink Fins along top edge
    const vrmFinGeo = track(new THREE.BoxGeometry(0.24, 0.2, 0.035));
    const vrmFinEdges = track(new THREE.EdgesGeometry(vrmFinGeo));
    for (let i = 0; i < 12; i++) {
      const fin = new THREE.Mesh(vrmFinGeo, darkMetalMat);
      fin.position.set(0.16, 1.08, -0.58 + i * 0.095);
      fin.add(new THREE.LineSegments(vrmFinEdges, i % 4 === 0 ? redEdgeMat : softEdgeMat));
      moboGroup.add(fin);
    }

    // 6x Cylindrical Solid Capacitors near CPU Socket
    const capGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 12));
    capGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(capGeo, darkMetalMat);
      cap.position.set(0.1, 0.08 + i * 0.16, -0.58);
      moboGroup.add(cap);
    }

    // CMOS Coin Battery
    const cmosGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20));
    cmosGeo.rotateZ(Math.PI / 2);
    const cmos = new THREE.Mesh(cmosGeo, copperMat);
    cmos.position.set(0.06, -0.78, -0.25);
    moboGroup.add(cmos);

    // 3x PCIe x16 Slots
    const pcieGeo = track(new THREE.BoxGeometry(0.09, 0.07, 1.1));
    const pcieEdges = track(new THREE.EdgesGeometry(pcieGeo));
    for (let i = 0; i < 3; i++) {
      const slot = new THREE.Mesh(pcieGeo, i === 0 ? redGlowMat : darkMetalMat);
      slot.position.set(0.09, -0.35 - i * 0.34, -0.18);
      slot.add(new THREE.LineSegments(pcieEdges, i === 0 ? redEdgeMat : softEdgeMat));
      moboGroup.add(slot);
    }

    // Glowing Circuit Bus Paths + Animated Data Pulse Nodes
    const circuitCurves: THREE.CatmullRomCurve3[] = [];
    const circuitPoints = [
      [new THREE.Vector3(0.06, 0.52, -0.18), new THREE.Vector3(0.06, 0.52, 0.42), new THREE.Vector3(0.06, 0.52, 0.9)],
      [new THREE.Vector3(0.06, 0.38, -0.18), new THREE.Vector3(0.06, -0.35, -0.18), new THREE.Vector3(0.06, -0.35, 0.65)],
      [new THREE.Vector3(0.06, 0.06, -0.18), new THREE.Vector3(0.06, 0.06, 0.25), new THREE.Vector3(0.06, -0.68, 0.25)],
    ];
    circuitPoints.forEach((pts, idx) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      circuitCurves.push(curve);
      const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)));
      moboGroup.add(new THREE.Line(geo, idx === 1 ? redEdgeMat : whiteEdgeMat));
    });

    const pulseGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
    const dataPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; speed: number; phase: number }> = [];
    circuitCurves.forEach((curve, i) => {
      for (let j = 0; j < 2; j++) {
        const mesh = new THREE.Mesh(pulseGeo, j === 0 ? redGlowMat : whiteGlowMat);
        moboGroup.add(mesh);
        dataPulses.push({ mesh, curve, speed: 0.22 + i * 0.06, phase: j * 0.5 + i * 0.2 });
      }
    });

    // ════════════════════════════════════════════════════════
    // D. CPU SOCKET, DIE, IHS & AIO LIQUID COOLER WITH TUBES
    // ════════════════════════════════════════════════════════
    const cpuSocketGroup = new THREE.Group();
    cpuSocketGroup.position.set(-0.62, 0.46, -0.18);
    pcGroup.add(cpuSocketGroup);

    const cpuPlate = makeBox(0.07, 0.66, 0.66, darkMetalMat, whiteEdgeMat);
    cpuSocketGroup.add(cpuPlate.group);
    track(cpuPlate.geo);
    track(cpuPlate.edgesGeo);

    const cpuDie = makeBox(0.08, 0.36, 0.36, redGlowMat, redEdgeMat);
    cpuDie.group.position.set(0.05, 0, 0);
    cpuSocketGroup.add(cpuDie.group);
    track(cpuDie.geo);
    track(cpuDie.edgesGeo);

    // Detachable IHS Heatspreader layer
    const cpuIhs = makeBox(0.05, 0.5, 0.5, darkMetalMat, redEdgeMat);
    cpuIhs.group.position.set(-0.5, 0.46, -0.18);
    pcGroup.add(cpuIhs.group);
    track(cpuIhs.geo);
    track(cpuIhs.edgesGeo);

    // Circular AIO Liquid Pump Block
    const aioPump = new THREE.Group();
    aioPump.position.set(-0.42, 0.46, -0.18);
    pcGroup.add(aioPump);

    const pumpCylGeo = track(new THREE.CylinderGeometry(0.28, 0.3, 0.26, 24));
    pumpCylGeo.rotateZ(Math.PI / 2);
    aioPump.add(new THREE.Mesh(pumpCylGeo, darkMetalMat));
    const pumpRingGeo = track(new THREE.TorusGeometry(0.22, 0.018, 8, 28));
    pumpRingGeo.rotateY(Math.PI / 2);
    const pumpRing = new THREE.Mesh(pumpRingGeo, redGlowMat);
    pumpRing.position.x = 0.14;
    aioPump.add(pumpRing);

    // Top 240mm Radiator + 2x Spinning Exhaust Fans
    const radGroup = new THREE.Group();
    radGroup.position.set(0, 1.56, 0.05);
    pcGroup.add(radGroup);

    const radBody = makeBox(1.1, 0.22, 2.25, darkMetalMat, softEdgeMat);
    radGroup.add(radBody.group);
    track(radBody.geo);
    track(radBody.edgesGeo);

    const topFan1 = makeWireFan(0.46, 0xffffff, whiteEdgeMat);
    topFan1.fanGroup.rotation.x = Math.PI / 2;
    topFan1.fanGroup.position.set(0, -0.13, -0.52);
    radGroup.add(topFan1.fanGroup);
    topFan1.disposables.forEach(track);

    const topFan2 = makeWireFan(0.46, 0xffffff, whiteEdgeMat);
    topFan2.fanGroup.rotation.x = Math.PI / 2;
    topFan2.fanGroup.position.set(0, -0.13, 0.52);
    radGroup.add(topFan2.fanGroup);
    topFan2.disposables.forEach(track);

    // Curved AIO Coolant Tubes (CatmullRomCurve3 + TubeGeometry)
    const aioTube1 = makeTube(
      [
        new THREE.Vector3(-0.34, 0.56, -0.04),
        new THREE.Vector3(0.08, 0.86, 0.58),
        new THREE.Vector3(0.18, 1.28, 0.86),
        new THREE.Vector3(0.06, 1.48, 0.92),
      ],
      0.036,
      cableMat,
      redEdgeMat
    );
    pcGroup.add(aioTube1.group);
    track(aioTube1.geo);
    if (aioTube1.edgesGeo) track(aioTube1.edgesGeo);

    const aioTube2 = makeTube(
      [
        new THREE.Vector3(-0.34, 0.36, 0.04),
        new THREE.Vector3(0.22, 0.72, 0.72),
        new THREE.Vector3(0.32, 1.22, 1.02),
        new THREE.Vector3(0.16, 1.48, 1.02),
      ],
      0.036,
      cableMat,
      softEdgeMat
    );
    pcGroup.add(aioTube2.group);
    track(aioTube2.geo);
    if (aioTube2.edgesGeo) track(aioTube2.edgesGeo);

    // ════════════════════════════════════════════════════════
    // E. 4x DDR5 RAM STICKS + BRAIDED 24-PIN ATX CABLE
    // ════════════════════════════════════════════════════════
    const ramSticks: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const stick = new THREE.Group();
      const body = makeBox(0.38, 1.08, 0.052, darkMetalMat, whiteEdgeMat);
      stick.add(body.group);
      track(body.geo);
      track(body.edgesGeo);

      const led = makeBox(0.04, 1.08, 0.056, redGlowMat, redEdgeMat);
      led.group.position.x = 0.21;
      stick.add(led.group);
      track(led.geo);
      track(led.edgesGeo);

      stick.position.set(-0.52, 0.56, 0.42 + i * 0.13);
      pcGroup.add(stick);
      ramSticks.push(stick);
    }

    const atxCable = makeTube(
      [
        new THREE.Vector3(-0.62, 0.35, 0.98),
        new THREE.Vector3(-0.42, 0.32, 1.18),
        new THREE.Vector3(-0.52, -0.55, 1.22),
        new THREE.Vector3(-0.62, -1.18, 0.95),
      ],
      0.055,
      cableMat,
      softEdgeMat
    );
    pcGroup.add(atxCable.group);
    track(atxCable.geo);
    if (atxCable.edgesGeo) track(atxCable.edgesGeo);

    // ════════════════════════════════════════════════════════
    // F. TRIPLE-FAN FLAGSHIP GPU + HEATPIPES + POWER CABLE
    // ════════════════════════════════════════════════════════
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.14, -0.26, -0.02);
    pcGroup.add(gpuGroup);

    const gpuBody = makeBox(1.02, 0.38, 2.38, darkMetalMat, whiteEdgeMat);
    gpuGroup.add(gpuBody.group);
    track(gpuBody.geo);
    track(gpuBody.edgesGeo);

    const gpuLightBar = makeBox(0.045, 0.05, 2.02, redGlowMat, redEdgeMat);
    gpuLightBar.group.position.set(0.52, 0.11, 0);
    gpuGroup.add(gpuLightBar.group);
    track(gpuLightBar.geo);
    track(gpuLightBar.edgesGeo);

    // Exposed copper heatpipes running along GPU edge
    const pipeGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 2.15, 8));
    pipeGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const pipe = new THREE.Mesh(pipeGeo, copperMat);
      pipe.position.set(0.42 - i * 0.16, -0.18, 0);
      gpuGroup.add(pipe);
    }

    // 3x Spinning GPU Rotor Fans
    const gpuFans: Array<{ rotor: THREE.Group }> = [];
    [-0.72, 0, 0.72].forEach((zPos) => {
      const fan = makeWireFan(0.32, 0xffffff, redEdgeMat);
      fan.fanGroup.rotation.x = Math.PI / 2;
      fan.fanGroup.position.set(0.04, -0.21, zPos);
      gpuGroup.add(fan.fanGroup);
      fan.disposables.forEach(track);
      gpuFans.push(fan);
    });

    // ════════════════════════════════════════════════════════
    // G. ARMORED NVMe M.2 SSD
    // ════════════════════════════════════════════════════════
    const ssdGroup = new THREE.Group();
    ssdGroup.position.set(-0.62, 0.06, 0.15);
    pcGroup.add(ssdGroup);

    const ssdBody = makeBox(0.15, 0.18, 0.82, darkMetalMat, redEdgeMat);
    ssdGroup.add(ssdBody.group);
    track(ssdBody.geo);
    track(ssdBody.edgesGeo);

    // ════════════════════════════════════════════════════════
    // H. 3x FRONT INTAKE FANS + 1x REAR EXHAUST FAN
    // ════════════════════════════════════════════════════════
    const chassisFans: Array<{ fanGroup: THREE.Group; rotor: THREE.Group }> = [];
    [0.98, 0.06, -0.86].forEach((yPos) => {
      const fan = makeWireFan(0.44, 0xe52521, whiteEdgeMat);
      fan.fanGroup.position.set(0, yPos, 1.52);
      pcGroup.add(fan.fanGroup);
      fan.disposables.forEach(track);
      chassisFans.push(fan);
    });

    const rearFan = makeWireFan(0.44, 0xffffff, whiteEdgeMat);
    rearFan.fanGroup.position.set(0, 0.65, -1.56);
    pcGroup.add(rearFan.fanGroup);
    rearFan.disposables.forEach(track);

    // ════════════════════════════════════════════════════════
    // I. VENSA ONE VERTICAL DROP-LINES + AXIS GIZMO
    // ════════════════════════════════════════════════════════
    const dropGroup = new THREE.Group();
    scene.add(dropGroup);
    const tipGeo = track(new THREE.SphereGeometry(0.042, 10, 10));
    [
      [-1.35, 5.0, -1.6],
      [-0.95, 5.0, -1.6],
      [-0.55, 5.0, -1.6],
      [-0.15, 5.0, -1.4],
      [0.25, 5.0, -1.4],
    ].forEach(([x, yTop, z]) => {
      const geo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, yTop, z),
          new THREE.Vector3(x, -1.25, z),
        ])
      );
      dropGroup.add(new THREE.Line(geo, dropLineMat));
      const tip = new THREE.Mesh(tipGeo, whiteGlowMat);
      tip.position.set(x, -1.25, z);
      dropGroup.add(tip);
    });

    const gizmo = makeAxisGizmo(0.5);
    gizmo.group.position.set(1.38, -0.92, 1.2);
    pcGroup.add(gizmo.group);
    gizmo.disposables.forEach(track);

    // ── Animation & Multi-Stage Camera Fly-Through ──
    let rafId = 0;
    let smoothScroll = 0;
    let mouseX = 0;
    let mouseY = 0;
    let clockTime = 0;
    let lastStage = -1;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("resize", onResize);

    const animate = () => {
      clockTime += prefersReduced ? 0 : 0.016;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const targetScroll = clamp(window.scrollY / maxScroll, 0, 1);
      smoothScroll += (targetScroll - smoothScroll) * 0.06;

      // Broadcast stage index for subtle HUD telemetry
      const stageIdx =
        smoothScroll < 0.12
          ? 0
          : smoothScroll < 0.24
          ? 1
          : smoothScroll < 0.39
          ? 2
          : smoothScroll < 0.53
          ? 3
          : smoothScroll < 0.67
          ? 4
          : smoothScroll < 0.85
          ? 5
          : 6;
      if (stageIdx !== lastStage) {
        lastStage = stageIdx;
        window.dispatchEvent(new CustomEvent("evalo_3d_stage", { detail: stageIdx }));
      }

      // Peripherals recede smoothly past Hero
      const hidePeripherals = smoothstep(0.06, 0.17, smoothScroll);
      peripherals.position.x = -hidePeripherals * 3.8;
      peripherals.position.y = -hidePeripherals * 1.4;
      peripherals.visible = hidePeripherals < 0.99;

      // Center PC as peripherals leave, then shift left for Vision/Mission & re-center
      const centerIn = smoothstep(0.06, 0.2, smoothScroll);
      const visionShift = smoothstep(0.56, 0.72, smoothScroll) * (1 - smoothstep(0.86, 0.98, smoothScroll));
      pcGroup.position.x = lerp(0.95, 0, centerIn) - visionShift * 1.4;

      // Glass panel slides away
      const openGlass = smoothstep(0.1, 0.24, smoothScroll) * (1 - smoothstep(0.88, 1.0, smoothScroll));
      glassPanel.group.position.x = 0.95 + openGlass * 2.55;
      glassPanel.group.position.z = openGlass * 0.6;
      glassPanel.group.rotation.y = openGlass * 0.25;

      // Layered Explosion Curves
      const cpuExplode = smoothstep(0.22, 0.38, smoothScroll) * (1 - smoothstep(0.86, 0.98, smoothScroll));
      const gpuExplode = smoothstep(0.32, 0.52, smoothScroll) * (1 - smoothstep(0.86, 0.98, smoothScroll));
      const memExplode = smoothstep(0.42, 0.64, smoothScroll) * (1 - smoothstep(0.86, 0.98, smoothScroll));

      // CPU Socket -> Die -> IHS -> AIO Pump layered separation
      cpuIhs.group.position.x = -0.5 + cpuExplode * 0.88;
      aioPump.position.x = -0.42 + cpuExplode * 1.65;
      aioPump.position.y = 0.46 + cpuExplode * 0.28;

      // GPU slides outward prominently
      gpuGroup.position.x = -0.14 + gpuExplode * 2.15;
      gpuGroup.position.y = -0.26 - gpuExplode * 0.32;
      gpuGroup.position.z = -0.02 + gpuExplode * 0.42;

      // RAM sticks fan out in staggered depth
      ramSticks.forEach((stick, i) => {
        stick.position.x = -0.52 + memExplode * (1.2 + i * 0.28);
        stick.position.y = 0.56 + memExplode * (0.24 + i * 0.08);
        stick.position.z = 0.42 + i * 0.13 + memExplode * (i * 0.16);
      });

      // NVMe SSD pops outward
      ssdGroup.position.x = -0.62 + memExplode * 1.5;
      ssdGroup.position.z = 0.15 + memExplode * 0.85;

      // Front fans separate slightly during explosion
      chassisFans.forEach((f, i) => {
        f.fanGroup.position.z = 1.52 + gpuExplode * (0.8 + i * 0.1);
        f.rotor.rotation.z -= prefersReduced ? 0 : 0.07;
      });
      rearFan.rotor.rotation.z -= prefersReduced ? 0 : 0.065;
      topFan1.rotor.rotation.z -= prefersReduced ? 0 : 0.068;
      topFan2.rotor.rotation.z -= prefersReduced ? 0 : 0.068;
      gpuFans.forEach((f) => {
        f.rotor.rotation.z -= prefersReduced ? 0 : 0.095;
      });

      // Animated Glowing Data Pulses traveling along motherboard traces
      dataPulses.forEach((p) => {
        const t = (clockTime * p.speed + p.phase) % 1;
        p.curve.getPointAt(t, p.mesh.position);
      });

      // Cinematic Rotation & Fly-Inside Camera
      pcGroup.rotation.y =
        -0.38 +
        smoothScroll * Math.PI * 1.45 +
        mouseX * 0.14;
      pcGroup.rotation.x =
        0.06 +
        Math.sin(smoothScroll * Math.PI * 1.2) * 0.14 -
        mouseY * 0.06;

      // Drop lines parallax slightly
      dropGroup.position.x = -0.2 - visionShift * 0.8;
      dropGroup.position.y = (1 - smoothScroll) * 1.25;

      // Smooth camera zoom inside chassis on CPU/GPU chapters
      const insideZoom = Math.sin(clamp((smoothScroll - 0.16) / 0.56, 0, 1) * Math.PI);
      const targetCamX = lerp(2.2, 4.4, insideZoom) + mouseX * 0.4;
      const targetCamY = lerp(2.1, 1.35, insideZoom) + Math.sin(smoothScroll * Math.PI) * 0.65 - mouseY * 0.2;
      const targetCamZ = lerp(8.8, 5.2, insideZoom);
      camera.position.set(targetCamX, targetCamY, targetCamZ);
      camera.lookAt(pcGroup.position.x * 0.35, lerp(0, 0.15, insideZoom), 0);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
