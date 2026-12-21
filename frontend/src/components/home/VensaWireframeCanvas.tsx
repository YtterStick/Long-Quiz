"use client";

import React, { useEffect, useRef } from "react";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const PRISM_VERTICES: Vec3[] = [
  // Tall architectural tower (front/back layers)
  { x: -1.1, y: -2.0, z: -0.7 },
  { x: 1.1, y: -2.0, z: -0.7 },
  { x: 1.1, y: 2.0, z: -0.7 },
  { x: -1.1, y: 2.0, z: -0.7 },
  { x: -1.1, y: -2.0, z: 0.7 },
  { x: 1.1, y: -2.0, z: 0.7 },
  { x: 1.1, y: 2.0, z: 0.7 },
  { x: -1.1, y: 2.0, z: 0.7 },
  // Inner floating floor slab (mid-level)
  { x: -1.5, y: -0.2, z: -1.0 },
  { x: 1.5, y: -0.2, z: -1.0 },
  { x: 1.5, y: -0.2, z: 1.0 },
  { x: -1.5, y: -0.2, z: 1.0 },
  // Secondary offset architectural slab
  { x: -0.6, y: 0.9, z: -1.35 },
  { x: 1.45, y: 0.9, z: -1.35 },
  { x: 1.45, y: 0.9, z: 0.6 },
  { x: -0.6, y: 0.9, z: 0.6 },
];

const WHITE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
  [8, 9], [9, 10], [10, 11], [11, 8],
];

const RED_EDGES: [number, number][] = [
  [12, 13], [13, 14], [14, 15], [15, 12],
  [1, 5], [6, 7],
];

export function VensaWireframeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let mouseX = 0;
    let mouseY = 0;
    let smoothScroll = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / Math.max(1, width) - 0.5) * 0.35;
      mouseY = (e.clientY / Math.max(1, height) - 0.5) * 0.25;
    };

    const project = (v: Vec3, rotY: number, rotX: number, scale: number, cx: number, cy: number) => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Rotate Y then X
      const x1 = v.x * cosY - v.z * sinY;
      const z1 = v.x * sinY + v.z * cosY;
      const y2 = v.y * cosX - z1 * sinX;
      const z2 = v.y * sinX + z1 * cosX;

      const fov = 5.5;
      const depth = fov / (fov + z2 + 2.8);
      return {
        x: cx + x1 * scale * depth,
        y: cy + y2 * scale * depth,
        depth,
      };
    };

    const render = () => {
      time += prefersReduced ? 0 : 0.004;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetScroll = window.scrollY / maxScroll;
      smoothScroll += (targetScroll - smoothScroll) * 0.06;

      ctx.clearRect(0, 0, width, height);

      // Subtle architectural center shift on scroll
      const cx = width * (0.5 + Math.sin(smoothScroll * Math.PI) * 0.16);
      const cy = height * (0.5 - smoothScroll * 0.04);
      const scale = Math.min(width, height) * (0.31 + smoothScroll * 0.08);
      const rotY = -0.58 + smoothScroll * Math.PI * 1.15 + mouseX + time * 0.35;
      const rotX = 0.28 + Math.sin(smoothScroll * Math.PI) * 0.18 + mouseY;

      // Subtle ground wireframe grid plane
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        const pA = project({ x: i * 0.9, y: 2.15, z: -3.6 }, rotY, rotX, scale, cx, cy);
        const pB = project({ x: i * 0.9, y: 2.15, z: 3.6 }, rotY, rotX, scale, cx, cy);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();

        const pC = project({ x: -3.6, y: 2.15, z: i * 0.9 }, rotY, rotX, scale, cx, cy);
        const pD = project({ x: 3.6, y: 2.15, z: i * 0.9 }, rotY, rotX, scale, cx, cy);
        ctx.beginPath();
        ctx.moveTo(pC.x, pC.y);
        ctx.lineTo(pD.x, pD.y);
        ctx.stroke();
      }

      // Main white architectural edges
      const projected = PRISM_VERTICES.map((v) => project(v, rotY, rotX, scale, cx, cy));
      ctx.strokeStyle = "rgba(242, 242, 242, 0.22)";
      ctx.lineWidth = 1;
      WHITE_EDGES.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
      });

      // Signature laser-red highlight edges
      ctx.strokeStyle = "rgba(229, 37, 33, 0.85)";
      ctx.lineWidth = 1.4;
      RED_EDGES.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
      });

      // Subtle glowing corner nodes
      projected.forEach((p, idx) => {
        const isRed = idx >= 12;
        ctx.fillStyle = isRed ? "rgba(229, 37, 33, 0.9)" : "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, isRed ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tiny architectural 3D axis gizmo bottom-left of prism
      const axOrigin = project({ x: -2.0, y: 1.5, z: 0 }, rotY, rotX, scale, cx, cy);
      const axX = project({ x: -1.5, y: 1.5, z: 0 }, rotY, rotX, scale, cx, cy);
      const axY = project({ x: -2.0, y: 1.0, z: 0 }, rotY, rotX, scale, cx, cy);
      const axZ = project({ x: -2.0, y: 1.5, z: 0.5 }, rotY, rotX, scale, cx, cy);

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(229, 37, 33, 0.8)";
      ctx.beginPath();
      ctx.moveTo(axOrigin.x, axOrigin.y);
      ctx.lineTo(axX.x, axX.y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.beginPath();
      ctx.moveTo(axOrigin.x, axOrigin.y);
      ctx.lineTo(axY.x, axY.y);
      ctx.moveTo(axOrigin.x, axOrigin.y);
      ctx.lineTo(axZ.x, axZ.y);
      ctx.stroke();

      rafId = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
