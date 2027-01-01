"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Rimholt-inspired procedural WebGL backdrop:
 * Drifting crystalline dust/starlight + 3 frosted-ice prism slabs
 * representing Trend Scout, Influencer Intel, and Campaign Auditor.
 */
export function CrystallineCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x03060a, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 50, 20000);

    const time = { value: 0 };
    const pixel = { value: Math.min(window.devicePixelRatio || 1, 1.5) };
    const half = { value: new THREE.Vector2(1, 1) };
    const shift = { value: new THREE.Vector2(0, 0) };

    // 1. Drifting crystalline dust & starlight (from Rimholt makeDust shader)
    const dustCount = window.innerWidth < 820 ? 220 : 440;
    const pos = new Float32Array(dustCount * 3);
    const rnd = new Float32Array(dustCount * 4);
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] = Math.random() * 2 - 1;
      pos[i * 3 + 1] = Math.random() * 2 - 1;
      pos[i * 3 + 2] = Math.random() * 2 - 1;
      for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    dustGeo.setAttribute("aR", new THREE.BufferAttribute(rnd, 4));
    const dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: time,
        uPx: pixel,
        uHalf: half,
        uShift: shift,
      },
      vertexShader: `
        attribute vec4 aR;
        varying float vA, vS;
        uniform float uTime, uPx;
        uniform vec2 uHalf, uShift;
        void main() {
          float star = step(0.972, aR.x);
          vec3 q = position;
          q.xy += vec2(uTime * 0.004 * (aR.y - 0.5), uTime * 0.005 * (aR.z + 0.2)) + uShift * (0.28 + aR.w);
          q.xy = mod(q.xy + 1.0, 2.0) - 1.0;
          vec4 v = viewMatrix * vec4(q.xy * uHalf * 1.25, q.z * 260.0, 1.0);
          gl_Position = projectionMatrix * v;
          vS = star;
          gl_PointSize = uPx * mix(1.1 + aR.y * aR.y * 2.2, 18.0, star);
          vA = mix(0.10 + 0.34 * aR.z * aR.z, pow(0.5 + 0.5 * sin(uTime * (0.5 + aR.y) + aR.z * 30.0), 6.0) * 0.85, star);
        }
      `,
      fragmentShader: `
        varying float vA, vS;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          float dot_ = smoothstep(0.5, 0.1, d);
          float st = max(
            exp(-abs(p.x) * 70.0) * pow(max(1.0 - abs(p.y) * 2.0, 0.0), 2.0),
            exp(-abs(p.y) * 70.0) * pow(max(1.0 - abs(p.x) * 2.0, 0.0), 2.0)
          );
          gl_FragColor = vec4(vec3(0.72, 0.85, 1.0) * mix(dot_, st, vS) * vA, 1.0);
        }
      `,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    // 2. Three frosted-ice prism slabs (representing the 3 specialist agents)
    const slabGroup = new THREE.Group();
    scene.add(slabGroup);

    const shape = new THREE.Shape();
    const w = 150,
      h = 190,
      r = 18;
    const x = w / 2,
      y = h / 2;
    shape.moveTo(-x + r, -y);
    shape.lineTo(x - r, -y);
    shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    shape.lineTo(x, y - r);
    shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    shape.lineTo(-x + r, y);
    shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    shape.lineTo(-x, -y + r);
    shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);

    const slabGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 16,
      bevelEnabled: true,
      bevelSize: 5,
      bevelThickness: 5,
      bevelSegments: 3,
      curveSegments: 8,
    });
    slabGeo.center();

    const makeIceMat = (seed: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: time, uSeed: { value: seed } },
        vertexShader: `
          varying vec3 vN, vE, vL;
          void main() {
            vL = position;
            vec4 wPos = modelMatrix * vec4(position, 1.0);
            vN = normalize(mat3(modelMatrix) * normal);
            vE = normalize(cameraPosition - wPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * wPos;
          }
        `,
        fragmentShader: `
          varying vec3 vN, vE, vL;
          uniform float uTime, uSeed;
          void main() {
            vec3 N = normalize(vN);
            vec3 E = normalize(vE);
            float fresnel = pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 2.3);
            float sweep = exp(-pow((vL.x * 0.008 + vL.y * 0.006) - sin(uTime * 0.35 + uSeed) * 0.85, 2.0) * 18.0);
            vec3 ice = vec3(0.86, 0.93, 1.0);
            vec3 deep = vec3(0.06, 0.12, 0.19);
            vec3 col = mix(deep, ice, fresnel * 0.72 + sweep * 0.35);
            float alpha = clamp(0.14 + fresnel * 0.55 + sweep * 0.16, 0.0, 0.82);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

    const slabs = [0, 1, 2].map((i) => {
      const mesh = new THREE.Mesh(slabGeo, makeIceMat(i * 1.9));
      slabGroup.add(mesh);
      return mesh;
    });

    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let vw = 1,
      vh = 1;
    const resize = () => {
      vw = document.documentElement.clientWidth;
      vh = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(ratio);
      renderer.setSize(vw, vh, false);
      camera.aspect = vw / vh;
      camera.position.z = vh / 2 / Math.tan(Math.PI / 12);
      camera.updateProjectionMatrix();
      pixel.value = ratio;
      half.value.set(vw / 2, vh / 2);

      const compact = vw < 900;
      slabGroup.visible = !compact;
      slabGroup.position.set(vw * 0.24, vh * 0.02, 0);
      const sc = Math.min(vw / 1440, 1.15);
      slabGroup.scale.setScalar(sc);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const renderFrame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reducedMotion) {
        time.value += dt;
      }

      ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt / 0.22));
      ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt / 0.22));
      const scrollNorm = window.scrollY / Math.max(vh, 1);
      shift.value.set(-ptr.x * 0.015, ptr.y * 0.015 + scrollNorm * 0.14);

      slabs.forEach((m, i) => {
        const d = i - 1;
        const angle = -d * 0.42 + (reducedMotion ? 0 : Math.sin(time.value * 0.35 + i) * 0.06);
        m.position.set(
          Math.sin(angle) * 145,
          -d * 135 + scrollNorm * -45,
          -Math.abs(d) * 120
        );
        m.rotation.set(
          d * 0.06 + ptr.ty * 0.06,
          angle * 0.75 - 0.18 + ptr.tx * 0.09,
          -d * 0.06
        );
      });

      renderer.render(scene, camera);
      if (!reducedMotion) {
        raf = requestAnimationFrame(renderFrame);
      }
    };
    raf = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      dustGeo.dispose();
      dustMat.dispose();
      slabGeo.dispose();
      slabs.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
}
