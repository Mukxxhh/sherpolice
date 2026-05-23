"use client";

import { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import { useUiStore } from "@/stores/uiStore";

// Colors
const CYAN = 0x00d4ff;
const ORANGE = 0xff9500;
const DEEP_BLUE = 0x040d1a;
const SAFFRON = 0xff9933;
const WHITE_FLAG = 0xffffff;
const GREEN_FLAG = 0x138808;
const NAVY_BLUE = 0x000080;

// Indian flag colors for particles
const FLAG_COLORS = [SAFFRON, WHITE_FLAG, GREEN_FLAG, NAVY_BLUE];

/**
 * Creates the AP Police seal — a torus ring with radial lines
 */
function createPoliceSeal(scene: THREE.Scene) {
  const group = new THREE.Group();
  group.position.set(0, 0, -8);

  // Outer ring
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.04, 16, 128),
    new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: CYAN,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.35,
    }),
  );
  group.add(outerRing);

  // Inner ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.0, 0.03, 16, 128),
    new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: CYAN,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.2,
    }),
  );
  group.add(innerRing);

  // Radial lines (like a clock face)
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const inner = 2.05;
    const outer = 2.45;

    const points = [
      new THREE.Vector3(Math.cos(angle) * inner, Math.sin(angle) * inner, 0),
      new THREE.Vector3(Math.cos(angle) * outer, Math.sin(angle) * outer, 0),
    ];

    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: i % 6 === 0 ? 0.4 : 0.15,
    });
    group.add(new THREE.Line(lineGeo, lineMat));
  }

  // Center Ashoka Chakra spokes
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * 0.6, Math.sin(angle) * 0.6, 0),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({
      color: NAVY_BLUE,
      transparent: true,
      opacity: 0.25,
    });
    group.add(new THREE.Line(lineGeo, lineMat));
  }

  // Center dot
  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.08, 32),
    new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: CYAN,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.5,
    }),
  );
  group.add(center);

  scene.add(group);
  return group;
}

/**
 * Creates the Indian flag as three horizontal bands with wave effect
 */
function createFlag(scene: THREE.Scene) {
  const group = new THREE.Group();
  group.position.set(4.5, 1.5, -6);
  group.rotation.y = -0.3;

  const bandWidth = 1.8;
  const bandHeight = 0.4;

  const bands = [
    { color: SAFFRON, y: bandHeight },
    { color: WHITE_FLAG, y: 0 },
    { color: GREEN_FLAG, y: -bandHeight },
  ];

  bands.forEach(({ color, y }) => {
    const geo = new THREE.PlaneGeometry(bandWidth, bandHeight, 32, 4);
    const mat = new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    group.add(mesh);
  });

  // Ashoka Chakra ring on white band
  const chakra = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.01, 8, 24),
    new THREE.MeshStandardMaterial({
      color: NAVY_BLUE,
      emissive: NAVY_BLUE,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.3,
    }),
  );
  group.add(chakra);

  scene.add(group);
  return group;
}

/**
 * Creates particle field
 */
function createParticles(scene: THREE.Scene, count: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 5;

    const flagColor = new THREE.Color(FLAG_COLORS[i % FLAG_COLORS.length]);
    // Mix with cyan for cohesion
    const mixedColor = new THREE.Color(CYAN).lerp(flagColor, 0.3);
    colors[i * 3] = mixedColor.r;
    colors[i * 3 + 1] = mixedColor.g;
    colors[i * 3 + 2] = mixedColor.b;

    sizes[i] = Math.random() * 2 + 0.5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    size: 0.04,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return points;
}

export function BackgroundScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameRef = useRef<number>(0);
  const mode = useUiStore((s) => s.mode);

  const cleanup = useCallback(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current.domElement.remove();
      rendererRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (mode === "2d") {
      cleanup();
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(DEEP_BLUE);
    scene.fog = new THREE.FogExp2(DEEP_BLUE, 0.04);

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      100,
    );
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambient = new THREE.AmbientLight(0x0a1628, 0.5);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(CYAN, 0.3);
    dirLight.position.set(5, 5, 5);
    scene.add(dirLight);

    // Objects
    const seal = createPoliceSeal(scene);
    const flag = createFlag(scene);
    const particles = createParticles(scene, 600);

    // Animate
    const clock = new THREE.Clock();

    function animate() {
      frameRef.current = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Slow seal rotation
      seal.rotation.z = t * 0.05;

      // Flag wave
      flag.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.geometry instanceof THREE.PlaneGeometry) {
          const posAttr = child.geometry.attributes.position;
          const original = child.geometry.attributes.position.array;
          for (let i = 0; i < posAttr.count; i++) {
            const x = original[i * 3];
            posAttr.setZ(i, Math.sin(x * 3 + t * 1.5) * 0.03);
          }
          posAttr.needsUpdate = true;
        }
      });

      // Particle drift
      const posArr = particles.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < posArr.length; i += 3) {
        posArr[i + 1] += Math.sin(t * 0.2 + i) * 0.0003;
        posArr[i] += Math.cos(t * 0.15 + i * 0.5) * 0.0002;
      }
      particles.geometry.attributes.position.needsUpdate = true;
      particles.rotation.y = t * 0.008;

      // Camera gentle sway
      camera.position.x = Math.sin(t * 0.1) * 0.3;
      camera.position.y = Math.cos(t * 0.08) * 0.15;
      camera.lookAt(0, 0, -4);

      renderer.render(scene, camera);
    }

    animate();

    // Resize handler
    function onResize() {
      if (!container || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cleanup();
    };
  }, [mode, cleanup]);

  if (mode === "2d") return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-10"
      style={{ pointerEvents: "none" }}
    />
  );
}
