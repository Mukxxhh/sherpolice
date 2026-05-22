"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { PerfTier } from "@/lib/hardware";

export function DashboardScene3D({ perf }: { perf: PerfTier }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: perf === "high", alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, perf === "high" ? 2 : 1));
    renderer.setClearColor(0x050a14, 0);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, mount.clientWidth / mount.clientHeight, 0.1, 80);
    camera.position.set(0, 2, 12);

    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const pl = new THREE.PointLight(0x00d4ff, 1.5, 30);
    pl.position.set(0, 4, 2);
    scene.add(pl);

    const panels: THREE.Mesh[] = [];
    const positions = [
      [-4, 1, -2],
      [4, 1, -2],
      [-4, -1.5, -1],
      [4, -1.5, -1],
      [0, 0, -4],
    ];
    for (const [x, y, z] of positions) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 1.6),
        new THREE.MeshStandardMaterial({
          color: 0x0a1628,
          emissive: 0x00d4ff,
          emissiveIntensity: 0.15,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        }),
      );
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      scene.add(mesh);
      panels.push(mesh);
    }

    const grid = new THREE.GridHelper(24, 24, 0x1e90ff, 0x0a1628);
    grid.position.y = -3;
    scene.add(grid);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      panels.forEach((p, i) => {
        p.position.y += Math.sin(t + i) * 0.0008;
        p.rotation.y = Math.sin(t * 0.2 + i) * 0.05;
      });
      camera.position.x = Math.sin(t * 0.1) * 0.5;
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [perf]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 pointer-events-none opacity-60"
      aria-hidden
    />
  );
}
