"use client";

/**
 * Pure Three.js login scene — no React Three Fiber.
 * Avoids React.ReactCurrentOwner conflict in Next.js 15 bundler.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Props {
  perf: "high" | "medium" | "low";
}

export default function LoginScene3D({ perf }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // ── Renderer ────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({
      antialias: perf === "high",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, perf === "high" ? 2 : 1));
    renderer.setClearColor(0x050a14, 1);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    // ── Scene & Camera ───────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x050a14, 20, 60);

    const camera = new THREE.PerspectiveCamera(
      60,
      mount.clientWidth / mount.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 8);

    // ── Lights ───────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const cyanLight = new THREE.PointLight(0x00d4ff, 2, 15);
    cyanLight.position.set(0, 5, 0);
    scene.add(cyanLight);

    const blueLight = new THREE.PointLight(0x1e90ff, 1.5, 12);
    blueLight.position.set(-5, 2, -4);
    scene.add(blueLight);

    const deepBlue = new THREE.PointLight(0x0a50ff, 1, 10);
    deepBlue.position.set(5, -2, -3);
    scene.add(deepBlue);

    // ── AP Police Badge Group ────────────────────────────────────────
    const badgeGroup = new THREE.Group();
    badgeGroup.position.set(0, 0.5, -4);
    scene.add(badgeGroup);

    // Outer ring
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.08, 16, 80),
      new THREE.MeshStandardMaterial({
        color: 0x00d4ff,
        emissive: 0x00d4ff,
        emissiveIntensity: 0.8,
        metalness: 0.9,
        roughness: 0.1,
      })
    );
    badgeGroup.add(outerRing);

    // Inner ring
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.04, 16, 80),
      new THREE.MeshStandardMaterial({
        color: 0x1e90ff,
        emissive: 0x1e90ff,
        emissiveIntensity: 0.6,
        metalness: 0.9,
        roughness: 0.1,
      })
    );
    badgeGroup.add(innerRing);

    // Badge body (hexagon shape approximated by cylinder)
    const badgeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.08, 6),
      new THREE.MeshStandardMaterial({
        color: 0x0a1628,
        emissive: 0x0a1e40,
        emissiveIntensity: 0.3,
        metalness: 0.7,
        roughness: 0.3,
      })
    );
    badgeGroup.add(badgeBody);

    // Star centre
    const starCentre = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.12, 5),
      new THREE.MeshStandardMaterial({
        color: 0x00d4ff,
        emissive: 0x00d4ff,
        emissiveIntensity: 1.2,
        metalness: 0.9,
        roughness: 0.05,
      })
    );
    badgeGroup.add(starCentre);

    // ── Particle Field ───────────────────────────────────────────────
    const particleCount = perf === "high" ? 1800 : perf === "medium" ? 800 : 350;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 25;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 30 - 10;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({
        color: 0x00d4ff,
        size: 0.04,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.6,
      })
    );
    scene.add(particles);

    // ── Grid Floor ────────────────────────────────────────────────────
    const grid = new THREE.GridHelper(40, 40, 0x1e90ff, 0x0a1628);
    (grid.material as THREE.LineBasicMaterial).opacity = 0.4;
    (grid.material as THREE.LineBasicMaterial).transparent = true;
    grid.position.y = -3;
    scene.add(grid);

    // ── Data Rings ────────────────────────────────────────────────────
    const rings: Array<{ mesh: THREE.Mesh; speed: number }> = [];
    if (perf !== "low") {
      const ringData = [
        { r: 2.2, speed: 0.4, color: 0x00d4ff },
        { r: 3.0, speed: -0.25, color: 0x1e90ff },
        ...(perf === "high" ? [{ r: 3.8, speed: 0.15, color: 0x0a50ff }] : []),
      ];
      for (const { r, speed, color } of ringData) {
        const mesh = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.015, 8, 120),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.5,
            transparent: true,
            opacity: 0.4,
          })
        );
        mesh.position.set(0, 0.5, -4);
        scene.add(mesh);
        rings.push({ mesh, speed });
      }
    }

    // ── Animation Loop ────────────────────────────────────────────────
    let animId: number;
    const clock = new THREE.Clock();

    function animate() {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Badge rotation + float
      badgeGroup.rotation.y = t * 0.35;
      badgeGroup.position.y = 0.5 + Math.sin(t * 0.8) * 0.15;

      // Particles slow drift
      particles.rotation.y = t * 0.015;
      particles.rotation.x = Math.sin(t * 0.01) * 0.05;

      // Data rings
      for (const { mesh, speed } of rings) {
        mesh.rotation.z = t * speed;
        mesh.rotation.x = Math.sin(t * 0.3) * 0.2;
      }

      renderer.render(scene, camera);
    }
    animate();

    // ── Resize Handler ────────────────────────────────────────────────
    function onResize() {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    // ── Cleanup ───────────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      particleGeo.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [perf]);

  return (
    <div
      ref={mountRef}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    />
  );
}
