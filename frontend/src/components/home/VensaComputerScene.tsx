"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeBoxWithEdges(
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

  // Outer cylindrical ring
  const ringGeo = new THREE.TorusGeometry(radius, 0.025, 8, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  fanGroup.add(ring);

  // Inner hub
  const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.07, 16);
  hubGeo.rotateX(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x1a1416,
    metalness: 0.7,
    roughness: 0.3,
  });
  rotor.add(new THREE.Mesh(hubGeo, hubMat));

  // 7 angled rotor blades
  const bladeGeo = new THREE.BoxGeometry(radius * 0.62, radius * 0.16, 0.02);
  const bladeEdgesGeo = new THREE.EdgesGeometry(bladeGeo);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: bladeColor,
    transparent: true,
    opacity: 0.35,
  });
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.z = angle;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.x = radius * 0.54;
    blade.rotation.x = 0.45;
    const edges = new THREE.LineSegments(bladeEdgesGeo, rimMat);
    blade.add(edges);
    holder.add(blade);
    rotor.add(holder);
  }

  fanGroup.add(rotor);
  return { fanGroup, rotor, disposables: [ringGeo, ringMat, hubGeo, hubMat, bladeGeo, bladeEdgesGeo, bladeMat] };
}

function makeAxisGizmo(size = 0.42) {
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
    scene.fog = new THREE.FogExp2(0x0d0c0e, 0.055);

    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      80
    );
    camera.position.set(4.8, 2.2, 6.2);

    // Lighting — obsidian metallic with signature crimson rim spotlight
    const ambient = new THREE.AmbientLight(0xffffff, 0.48);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const crimsonSpot = new THREE.PointLight(0xe52521, 14, 18, 1.8);
    crimsonSpot.position.set(-2.5, 1.8, 3.2);
    scene.add(crimsonSpot);

    const coolRim = new THREE.PointLight(0x9ec5ff, 3.2, 16, 1.8);
    coolRim.position.set(4.5, 3.5, -3.5);
    scene.add(coolRim);

    // Shared Materials
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const chassisMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x131114,
        metalness: 0.72,
        roughness: 0.42,
        transparent: true,
        opacity: 0.88,
      })
    );
    const pcbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x191213,
        metalness: 0.4,
        roughness: 0.6,
      })
    );
    const darkMetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1c1a1e,
        metalness: 0.8,
        roughness: 0.28,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e181a,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.2,
      })
    );
    const redGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xe52521,
      })
    );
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
        opacity: 0.88,
      })
    );
    const dropLineMat = track(
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.35,
      })
    );

    // ── Blueprint Floor Grid ──
    const floorGrid = new THREE.GridHelper(28, 28, 0x3b2323, 0x1e1d20);
    floorGrid.position.y = -2.05;
    scene.add(floorGrid);

    // ── Master PC Workstation Group ──
    const pcRoot = new THREE.Group();
    scene.add(pcRoot);

    // 1. Tower Chassis Frame (open right/+X side for viewing internals)
    const chassisGroup = new THREE.Group();
    pcRoot.add(chassisGroup);

    const chassisSpecs: Array<[number, number, number, number, number, number, THREE.Material, THREE.LineBasicMaterial]> = [
      // Back plate (-Z)
      [1.85, 3.6, 0.08, 0, 0, -1.65, chassisMat, whiteEdgeMat],
      // Left steel side panel (-X)
      [0.08, 3.6, 3.35, -0.9, 0, 0, chassisMat, whiteEdgeMat],
      // Top panel (+Y)
      [1.85, 0.1, 3.35, 0, 1.8, 0, chassisMat, whiteEdgeMat],
      // Bottom panel (-Y)
      [1.85, 0.14, 3.35, 0, -1.8, 0, chassisMat, whiteEdgeMat],
      // Front perforated bezel (+Z)
      [1.85, 3.6, 0.12, 0, 0, 1.65, chassisMat, softEdgeMat],
      // Lower PSU shroud bay
      [1.72, 0.72, 3.15, 0, -1.36, 0, darkMetalMat, softEdgeMat],
    ];
    chassisSpecs.forEach(([w, h, d, x, y, z, mat, edge]) => {
      const part = makeBoxWithEdges(w, h, d, mat, edge);
      part.group.position.set(x, y, z);
      chassisGroup.add(part.group);
      track(part.geo);
      track(part.edgesGeo);
    });

    // Subtle front mesh vent slats
    const slatGeo = track(new THREE.BoxGeometry(1.4, 0.04, 0.06));
    for (let i = 0; i < 10; i++) {
      const slat = new THREE.Mesh(slatGeo, i === 0 ? redGlowMat : darkMetalMat);
      slat.position.set(0, -0.65 + i * 0.23, 1.72);
      chassisGroup.add(slat);
    }

    // 2. Tempered Glass Side Panel (+X, slides outward when scrolling)
    const glassPanel = makeBoxWithEdges(0.06, 3.44, 3.16, glassMat, redEdgeMat);
    glassPanel.group.position.set(0.92, 0, 0);
    pcRoot.add(glassPanel.group);
    track(glassPanel.geo);
    track(glassPanel.edgesGeo);

    // 3. Motherboard PCB + VRM Heatsinks + Circuit Traces
    const moboGroup = new THREE.Group();
    moboGroup.position.set(-0.74, 0.18, -0.15);
    pcRoot.add(moboGroup);

    const moboBoard = makeBoxWithEdges(0.09, 2.55, 2.25, pcbMat, whiteEdgeMat);
    moboGroup.add(moboBoard.group);
    track(moboBoard.geo);
    track(moboBoard.edgesGeo);

    // Rear I/O shield + VRM heatsink fins
    const ioShield = makeBoxWithEdges(0.32, 0.85, 0.36, darkMetalMat, softEdgeMat);
    ioShield.group.position.set(0.2, 0.65, -0.82);
    moboGroup.add(ioShield.group);
    track(ioShield.geo);
    track(ioShield.edgesGeo);

    const topVrm = makeBoxWithEdges(0.24, 0.22, 1.15, darkMetalMat, redEdgeMat);
    topVrm.group.position.set(0.16, 1.05, -0.18);
    moboGroup.add(topVrm.group);
    track(topVrm.geo);
    track(topVrm.edgesGeo);

    // Glowing etched motherboard circuit traces
    const tracePts = [
      [new THREE.Vector3(0.06, 0.9, -0.7), new THREE.Vector3(0.06, 0.45, -0.25), new THREE.Vector3(0.06, 0.45, 0.45)],
      [new THREE.Vector3(0.06, -0.15, -0.85), new THREE.Vector3(0.06, -0.15, 0.1), new THREE.Vector3(0.06, -0.45, 0.4)],
      [new THREE.Vector3(0.06, 0.15, 0.72), new THREE.Vector3(0.06, 0.15, 0.95), new THREE.Vector3(0.06, -0.85, 0.95)],
    ];
    tracePts.forEach((pts, idx) => {
      const geo = track(new THREE.BufferGeometry().setFromPoints(pts));
      const line = new THREE.Line(geo, idx === 1 ? redEdgeMat : whiteEdgeMat);
      moboGroup.add(line);
    });

    // 4. CPU Socket, Processor Die & Cooler Block (extracts along +X)
    const cpuGroup = new THREE.Group();
    cpuGroup.position.set(-0.56, 0.56, -0.18);
    pcRoot.add(cpuGroup);

    const cpuPlate = makeBoxWithEdges(0.08, 0.62, 0.62, darkMetalMat, whiteEdgeMat);
    cpuGroup.add(cpuPlate.group);
    track(cpuPlate.geo);
    track(cpuPlate.edgesGeo);

    const cpuDie = makeBoxWithEdges(0.1, 0.34, 0.34, redGlowMat, redEdgeMat);
    cpuDie.group.position.set(0.06, 0, 0);
    cpuGroup.add(cpuDie.group);
    track(cpuDie.geo);
    track(cpuDie.edgesGeo);

    // Finned aluminum heatsink stack floating slightly off CPU die
    const finGeo = track(new THREE.BoxGeometry(0.46, 0.03, 0.58));
    const finEdges = track(new THREE.EdgesGeometry(finGeo));
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(finGeo, darkMetalMat);
      fin.position.set(0.36, -0.24 + i * 0.08, 0);
      fin.add(new THREE.LineSegments(finEdges, softEdgeMat));
      cpuGroup.add(fin);
    }

    // 5. 4x DDR5 RAM Modules (fan out staggered along +X/+Z)
    const ramSticks: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const stickGroup = new THREE.Group();
      const body = makeBoxWithEdges(0.36, 1.05, 0.05, darkMetalMat, whiteEdgeMat);
      stickGroup.add(body.group);
      track(body.geo);
      track(body.edgesGeo);

      const led = makeBoxWithEdges(0.04, 1.05, 0.055, redGlowMat, redEdgeMat);
      led.group.position.x = 0.2;
      stickGroup.add(led.group);
      track(led.geo);
      track(led.edgesGeo);

      stickGroup.position.set(-0.5, 0.58, 0.38 + i * 0.13);
      pcRoot.add(stickGroup);
      ramSticks.push(stickGroup);
    }

    // 6. Dual-Fan Graphics Card (GPU) — slides outward along +X and slightly -Y
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.18, -0.26, -0.02);
    pcRoot.add(gpuGroup);

    const gpuBody = makeBoxWithEdges(0.95, 0.36, 2.18, darkMetalMat, whiteEdgeMat);
    gpuGroup.add(gpuBody.group);
    track(gpuBody.geo);
    track(gpuBody.edgesGeo);

    const gpuStripe = makeBoxWithEdges(0.04, 0.045, 1.85, redGlowMat, redEdgeMat);
    gpuStripe.group.position.set(0.49, 0.1, 0);
    gpuGroup.add(gpuStripe.group);
    track(gpuStripe.geo);
    track(gpuStripe.edgesGeo);

    // 2 spinning GPU fans mounted underneath shroud
    const gpuFan1 = makeWireFan(0.34, 0xffffff, redEdgeMat);
    gpuFan1.fanGroup.rotation.x = Math.PI / 2;
    gpuFan1.fanGroup.position.set(0.06, -0.2, -0.52);
    gpuGroup.add(gpuFan1.fanGroup);
    gpuFan1.disposables.forEach(track);

    const gpuFan2 = makeWireFan(0.34, 0xffffff, redEdgeMat);
    gpuFan2.fanGroup.rotation.x = Math.PI / 2;
    gpuFan2.fanGroup.position.set(0.06, -0.2, 0.52);
    gpuGroup.add(gpuFan2.fanGroup);
    gpuFan2.disposables.forEach(track);

    // 7. NVMe M.2 SSD Module
    const ssdGroup = new THREE.Group();
    ssdGroup.position.set(-0.62, 0.08, 0.12);
    pcRoot.add(ssdGroup);

    const ssdBody = makeBoxWithEdges(0.14, 0.18, 0.78, darkMetalMat, redEdgeMat);
    ssdGroup.add(ssdBody.group);
    track(ssdBody.geo);
    track(ssdBody.edgesGeo);

    // 8. 2x Front Chassis Intake Fans
    const frontFanTop = makeWireFan(0.56, 0xe52521, whiteEdgeMat);
    frontFanTop.fanGroup.position.set(0, 0.78, 1.48);
    pcRoot.add(frontFanTop.fanGroup);
    frontFanTop.disposables.forEach(track);

    const frontFanBot = makeWireFan(0.56, 0xe52521, whiteEdgeMat);
    frontFanBot.fanGroup.position.set(0, -0.35, 1.48);
    pcRoot.add(frontFanBot.fanGroup);
    frontFanBot.disposables.forEach(track);

    // 9. Vensa One Signature Vertical Drop-Lines + Glowing Tip Nodes
    const dropGroup = new THREE.Group();
    scene.add(dropGroup);
    const tipGeo = track(new THREE.SphereGeometry(0.045, 10, 10));
    const tipMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const dropCoords: Array<[number, number, number]> = [
      [-1.1, 4.6, -1.6],
      [-0.7, 4.6, -1.6],
      [-0.3, 4.6, -1.6],
      [0.2, 4.6, -1.4],
      [0.6, 4.6, -1.4],
    ];
    dropCoords.forEach(([x, yTop, z]) => {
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

    // 10. Signature Floating Laser-Red 3D Axis Gizmo
    const gizmo = makeAxisGizmo(0.52);
    gizmo.group.position.set(1.35, -0.95, 1.15);
    pcRoot.add(gizmo.group);
    gizmo.disposables.forEach(track);

    // Animation & Scroll Sync
    let rafId = 0;
    let smoothScroll = 0;
    let mouseX = 0;
    let mouseY = 0;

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
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const targetScroll = clamp(window.scrollY / maxScroll, 0, 1);
      smoothScroll += (targetScroll - smoothScroll) * 0.065;

      // Scroll phase curves
      const openGlass = smoothstep(0.08, 0.24, smoothScroll);
      const explodeOut = smoothstep(0.2, 0.5, smoothScroll) * (1 - smoothstep(0.78, 0.96, smoothScroll));
      const inspectShift = smoothstep(0.45, 0.72, smoothScroll);

      // Animate chassis & glass side panel sliding away
      glassPanel.group.position.x = 0.92 + openGlass * 2.25 + explodeOut * 0.65;
      glassPanel.group.position.z = openGlass * 0.5;
      glassPanel.group.rotation.y = openGlass * 0.22;

      // Explode internal computer parts smoothly along 3D axes
      cpuGroup.position.set(
        -0.56 + explodeOut * 1.35,
        0.56 + explodeOut * 0.38,
        -0.18 - explodeOut * 0.2
      );
      gpuGroup.position.set(
        -0.18 + explodeOut * 1.95,
        -0.26 - explodeOut * 0.28,
        -0.02 + explodeOut * 0.45
      );
      ssdGroup.position.set(
        -0.62 + explodeOut * 1.45,
        0.08 - explodeOut * 0.08,
        0.12 + explodeOut * 0.92
      );
      ramSticks.forEach((stick, i) => {
        stick.position.x = -0.5 + explodeOut * (1.25 + i * 0.24);
        stick.position.y = 0.58 + explodeOut * (0.28 + i * 0.07);
        stick.position.z = 0.38 + i * 0.13 + explodeOut * (i * 0.14);
      });
      frontFanTop.fanGroup.position.z = 1.48 + explodeOut * 1.15;
      frontFanBot.fanGroup.position.z = 1.48 + explodeOut * 1.05;

      // Spin all cooling fans continuously
      const spin = prefersReduced ? 0 : 0.075;
      gpuFan1.rotor.rotation.z -= spin * 1.2;
      gpuFan2.rotor.rotation.z -= spin * 1.2;
      frontFanTop.rotor.rotation.z -= spin;
      frontFanBot.rotor.rotation.z -= spin;

      // Smooth orbit & offset (shifts PC left during Vision/Mission like Vensa One screenshot)
      pcRoot.rotation.y = -0.42 + smoothScroll * Math.PI * 1.35 + mouseX * 0.18;
      pcRoot.rotation.x = 0.08 + Math.sin(smoothScroll * Math.PI) * 0.12 - mouseY * 0.08;
      pcRoot.position.x = -inspectShift * 1.45 + smoothstep(0.8, 1.0, smoothScroll) * 1.45;

      // Drop lines parallax slightly with inspection chapter
      dropGroup.position.x = -0.2 - inspectShift * 0.85;
      dropGroup.position.y = (1 - smoothScroll) * 1.2;

      // Camera breathing zoom
      const camZ = 7.4 - Math.sin(smoothScroll * Math.PI) * 1.45;
      camera.position.set(
        3.2 + Math.sin(smoothScroll * Math.PI * 1.4) * 1.6 + mouseX * 0.45,
        1.9 + smoothScroll * 0.85 - mouseY * 0.25,
        camZ
      );
      camera.lookAt(pcRoot.position.x * 0.35, 0, 0);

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
