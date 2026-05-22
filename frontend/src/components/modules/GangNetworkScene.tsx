"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Graph = { nodes: { id: string; label?: string }[]; edges: { from: string; to: string }[] };

export function GangNetworkScene({ graph }: { graph: Graph }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const w = el.clientWidth || 400;
    const h = el.clientHeight || 280;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
    camera.position.z = 6;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const nodes = graph.nodes?.length ? graph.nodes : [{ id: "a" }, { id: "b" }];
    const group = new THREE.Group();
    nodes.forEach((n, i) => {
      const geo = new THREE.SphereGeometry(0.15, 16, 16);
      const mat = new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x003344 });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / nodes.length) * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * 2, Math.sin(angle) * 2, 0);
      group.add(mesh);
    });
    scene.add(group);
    const light = new THREE.PointLight(0xffffff, 1.2);
    light.position.set(3, 3, 5);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));

    let frame = 0;
    let raf = 0;
    const animate = () => {
      frame += 0.01;
      group.rotation.y = frame;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [graph]);

  return <div ref={mountRef} className="w-full h-full min-h-[260px]" />;
}
