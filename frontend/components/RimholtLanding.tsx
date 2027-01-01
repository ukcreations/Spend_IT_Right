"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { generateAllProjectBitmaps } from "@/lib/rimholtTextures";

interface CropRef {
  sheet: string;
  rect: [number, number, number, number];
}

interface ProjectItem {
  slug: string;
  title: string;
  kind: string;
  year: string;
  text: string;
  client: string;
  dur: string;
  lead: string;
  body: string;
  copilotPrompt: string;
  slab: CropRef;
  scene: CropRef;
  main: CropRef;
  object: CropRef;
  stills: [CropRef, CropRef, CropRef];
}

const cell = (sheet: string, row: number, col: number): CropRef => ({
  sheet,
  rect: [col / 3 + 0.002, row / 3 + 0.003, 1 / 3 - 0.004, 1 / 3 - 0.006],
});
const obj = (row: number, col: number): CropRef => ({
  sheet: "objects",
  rect: [col / 3, row / 2, 1 / 3, 1 / 2],
});
const full = (n: number): CropRef => ({ sheet: `main-${n}`, rect: [0, 0, 1, 1] });
const square = (c: CropRef, x: number, size = 1, y = 0.5): CropRef => {
  const [a, b, w, h] = c.rect;
  const sh = h * size;
  const sw = ((sh * 9) / 16) * 0.98;
  return { sheet: c.sheet, rect: [a + w * x - sw / 2, b + h * y - sh / 2, sw, sh] };
};

const CRYSTAL = obj(1, 2);

const PROJECTS: ProjectItem[] = [
  {
    slug: "sunscreen-launch",
    title: "Sunscreen Launch",
    kind: "Campaign Plan",
    year: "₹10L",
    text: "College creators backed by quantile forecasts and anomaly checks.",
    client: "Live2.ai Brief 01",
    dur: "+289% Lift",
    lead: "One plain sentence replaces every search filter.",
    body: "A manager writes that they are launching a sunscreen for college students with ₹10,00,000. Our orchestrator infers niches, excludes risky creators, and allocates ₹5,59,500 across 10 creators for 358.4K–1.44M expected p10–p90 views.",
    copilotPrompt: "Launching a sunscreen for college students, ₹10,00,000 budget",
    slab: square(cell("stills-a", 0, 0), 0.57),
    scene: cell("stills-a", 0, 2),
    main: full(1),
    object: { sheet: "emblem", rect: [0, 0, 1, 1] },
    stills: [cell("stills-a", 0, 0), cell("stills-a", 0, 1), cell("stills-a", 0, 2)],
  },
  {
    slug: "trend-scout",
    title: "Trend Scout",
    kind: "Specialist Agent",
    year: "01",
    text: "Four-week rolling momentum forecasting before topics fade.",
    client: "TF-IDF + KMeans",
    dur: "4-Wk Window",
    lead: "Catch rising topics before the content goes live.",
    body: "Clusters post titles, descriptions, and tags up to a strict cutoff date, measuring 4-week rolling momentum and 2-week acceleration so budgets avoid fading trends.",
    copilotPrompt: "Launching a sunscreen for college students, ₹10,00,000 budget",
    slab: square(full(2), 0.5, 0.92, 0.54),
    scene: cell("stills-a", 1, 1),
    main: full(2),
    object: obj(0, 0),
    stills: [cell("stills-a", 1, 0), cell("stills-a", 1, 1), cell("stills-a", 1, 2)],
  },
  {
    slug: "influencer-intel",
    title: "Influencer Intel",
    kind: "Trained Quantile ML",
    year: "02",
    text: "Six gradient-boosted quantile models predicting p10 to p90 views.",
    client: "1,046 Train Posts",
    dur: "88.9% Cal.",
    lead: "Trained on chronological past posts, never prompted guesses.",
    body: "Uses 44 strictly pre-publish causal features to predict p10, p50, and p90 views and engagement rates. Tested on 470 future posts, it beats recent-5-post averages across all four follower tiers.",
    copilotPrompt: "Tech gadget launch for engineering students, ₹8,00,000 budget",
    slab: square(full(3), 0.5, 1),
    scene: cell("stills-a", 2, 1),
    main: full(3),
    object: obj(0, 1),
    stills: [cell("stills-a", 2, 0), cell("stills-a", 2, 1), cell("stills-a", 2, 2)],
  },
  {
    slug: "campaign-auditor",
    title: "Campaign Auditor",
    kind: "Anomaly & Fit Guard",
    year: "03",
    text: "Isolation Forest checks flagging view spikes with flat comments.",
    client: "80 Creators",
    dur: "Zero PII",
    lead: "Suspicious numbers are flagged to check, never as an accusation.",
    body: "Combines cohort z-scores, Isolation Forest outlier detection, and TF-IDF brand-fit scoring against avoid-topic rules while keeping every creator identity anonymized as Creator_001–Creator_080.",
    copilotPrompt: "Fitness protein launch for young professionals, ₹10,00,000 budget, avoid extreme weight loss",
    slab: square(full(4), 0.52, 1),
    scene: cell("stills-b", 0, 2),
    main: full(4),
    object: obj(0, 2),
    stills: [cell("stills-b", 0, 0), cell("stills-b", 0, 1), cell("stills-b", 0, 2)],
  },
  {
    slug: "conflict-engine",
    title: "Conflict Engine",
    kind: "Orchestrator Rules",
    year: "5 Rules",
    text: "When rising trends meet caution flags, allocation caps settle risk.",
    client: "FastAPI Engine",
    dur: "Deterministic",
    lead: "One coherent plan instead of three conflicting reports.",
    body: "When Trend Scout sees momentum while Campaign Auditor flags suspicious ratios or low fit, the orchestrator excludes or caps posts to 1 and prints the exact conflict resolution note alongside what could prove it wrong.",
    copilotPrompt: "Launching a sunscreen for college students, ₹10,00,000 budget",
    slab: square(full(5), 0.5, 0.86, 0.57),
    scene: cell("stills-b", 1, 1),
    main: full(5),
    object: obj(1, 0),
    stills: [cell("stills-b", 1, 0), cell("stills-b", 1, 1), cell("stills-b", 1, 2)],
  },
  {
    slug: "pushback-copilot",
    title: "Pushback Co-pilot",
    kind: "AI-Native Workspace",
    year: "Live",
    text: "Cut budgets, question skipped creators, and watch the plan adapt.",
    client: "Gemini + Knapsack",
    dur: "Real-Time",
    lead: "Question every rupee without touching a filter form.",
    body: "Ask 'Why not Creator_022?' or say 'Cut the budget to ₹6,00,000'. Gemini parses the intent while every number stays locked to our trained ML models and [Simulated] rate cards.",
    copilotPrompt: "Holi ke baad Gen-Z skincare launch, 10 lakh budget, cringe mat lena",
    slab: square(full(6), 0.5, 1),
    scene: cell("stills-b", 2, 2),
    main: full(6),
    object: obj(1, 1),
    stills: [cell("stills-b", 2, 0), cell("stills-b", 2, 1), cell("stills-b", 2, 2)],
  },
];

export function RimholtLanding() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    document.body.classList.add("rimholt-mode", "loading");

    const $ = <T extends HTMLElement | SVGElement>(sel: string): T =>
      root.querySelector(sel) as T;

    const N = PROJECTS.length;
    const TAU = 0.17;
    const still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
    const io = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
    const out = (t: number) => 1 - Math.pow(1 - t, 4);

    // ==================== air that carries the grains ====================
    const drift = { value: null as THREE.Texture | null };
    const view = { value: new THREE.Vector2(1, 1) };
    const HEAD =
      "precision highp float;varying vec2 u;uniform vec2 uView,uCell;uniform float uDt;";

    function makeFlow(renderer: THREE.WebGLRenderer) {
      const target = (w: number, h: number) =>
        new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
          depthBuffer: false,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        });
      const W = 112;
      const H = 68;
      const dt = { value: 0 };
      const cellSize = { value: new THREE.Vector2(1 / W, 1 / H) };
      let v = target(W, H),
        v2 = target(W, H),
        p = target(W, H),
        p2 = target(W, H),
        o = target(256, 156),
        o2 = target(256, 156);
      const div = target(W, H);

      const pass = (uniforms: Record<string, THREE.IUniform>, main: string) =>
        new THREE.ShaderMaterial({
          depthTest: false,
          depthWrite: false,
          uniforms: { uView: view, uCell: cellSize, uDt: dt, ...uniforms },
          vertexShader:
            "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader: HEAD + main,
        });

      const stir = pass(
        {
          uV: { value: null },
          uA: { value: new THREE.Vector2() },
          uB: { value: new THREE.Vector2() },
          uPush: { value: new THREE.Vector2() },
          uR: { value: 50 },
        },
        `uniform sampler2D uV;uniform vec2 uA,uB,uPush;uniform float uR;
        void main(){vec2 c=texture2D(uV,u-texture2D(uV,u).xy*uDt/uView).xy*exp(-uDt*2.6);
          vec2 q=(u-.5)*uView,ab=uB-uA;float t=clamp(dot(q-uA,ab)/max(dot(ab,ab),1e-3),0.,1.),d=length(q-uA-ab*t);
          c=mix(c,uPush,exp(-d*d/(uR*uR))*(1.-exp(-uDt*24.))*step(.5,length(uPush)));
          vec2 e=smoothstep(vec2(0.),uCell*2.,min(u,1.-u));gl_FragColor=vec4(c*e.x*e.y,0.,1.);}`
      );
      const spread = pass(
        { uV: { value: null } },
        `uniform sampler2D uV;void main(){vec2 g=uCell*uView;
          float x=texture2D(uV,u+vec2(uCell.x,0.)).x-texture2D(uV,u-vec2(uCell.x,0.)).x,y=texture2D(uV,u+vec2(0.,uCell.y)).y-texture2D(uV,u-vec2(0.,uCell.y)).y;gl_FragColor=vec4(.5*(x/g.x+y/g.y),0.,0.,1.);}`
      );
      const press = pass(
        { uP: { value: null }, uD: { value: div.texture } },
        `uniform sampler2D uP,uD;void main(){vec2 g=uCell*uView;g*=g;
          float x=texture2D(uP,u+vec2(uCell.x,0.)).x+texture2D(uP,u-vec2(uCell.x,0.)).x,y=texture2D(uP,u+vec2(0.,uCell.y)).x+texture2D(uP,u-vec2(0.,uCell.y)).x;
          gl_FragColor=vec4((x*g.y+y*g.x-texture2D(uD,u).x*g.x*g.y)/(2.*(g.x+g.y)),0.,0.,1.);}`
      );
      const freePass = pass(
        { uP: { value: null }, uV: { value: null } },
        `uniform sampler2D uP,uV;void main(){vec2 g=uCell*uView;
          vec2 s=vec2(texture2D(uP,u+vec2(uCell.x,0.)).x-texture2D(uP,u-vec2(uCell.x,0.)).x,texture2D(uP,u+vec2(0.,uCell.y)).x-texture2D(uP,u-vec2(0.,uCell.y)).x)*.5/g;gl_FragColor=vec4(texture2D(uV,u).xy-s*.55,0.,1.);}`
      );
      const carry = pass(
        {
          uO: { value: null },
          uV: { value: null },
          uA: stir.uniforms.uA,
          uB: stir.uniforms.uB,
          uPush: stir.uniforms.uPush,
          uR: stir.uniforms.uR,
        },
        `uniform sampler2D uO,uV;uniform vec2 uA,uB,uPush;uniform float uR;void main(){vec4 s=texture2D(uO,u);vec2 a=texture2D(uV,clamp(u+s.xy/uView,0.,1.)).xy;
          s.zw=(s.zw+uDt*(7.5*a-13.*s.xy))/(1.+uDt*7.5);
          vec2 q=(u-.5)*uView+s.xy,ab=uB-uA;q-=uA+ab*clamp(dot(q-uA,ab)/max(dot(ab,ab),1e-3),0.,1.);float d=length(q),sp=length(uPush);
          s.zw=mix(s.zw,q/max(d,.5)*(85.+min(sp,900.)*.38)+uPush*.45,smoothstep(1.25,.55,d/uR)*(1.-exp(-uDt*26.))*step(.5,sp));s.xy+=s.zw*uDt;gl_FragColor=s;}`
      );

      const camFlow = new THREE.Camera();
      const sceneFlow = new THREE.Scene();
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), stir);
      quad.frustumCulled = false;
      sceneFlow.add(quad);

      const draw = (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) => {
        quad.material = m;
        renderer.setRenderTarget(t);
        renderer.render(sceneFlow, camFlow);
      };

      let last: { x: number; y: number } | null = null;
      let quiet = 9;
      drift.value = o.texture;

      const wipe = () => {
        const c = renderer.getClearColor(new THREE.Color());
        const a = renderer.getClearAlpha();
        renderer.setClearColor(0, 0);
        for (const t of [v, v2, p, p2, o, o2]) {
          renderer.setRenderTarget(t);
          renderer.clear();
        }
        renderer.setRenderTarget(null);
        renderer.setClearColor(c, a);
      };
      wipe();

      return {
        step(h: number, x: number | null, y: number | null, radius: number) {
          if (h <= 0) return;
          const s = stir.uniforms;
          const on = x !== null && y !== null;
          const moved = on && last && (x !== last.x || y !== last.y);
          if (moved) quiet = 0;
          else if ((quiet += h) > 5) {
            last = on ? { x: x!, y: y! } : null;
            return;
          }
          if (moved && last) {
            const ax = (x! - last.x) / h;
            const by = (y! - last.y) / h;
            const f = Math.min(1, 1500 / Math.hypot(ax, by));
            s.uA.value.set(last.x, last.y);
            s.uB.value.set(x!, y!);
            s.uPush.value.set(ax * f, by * f);
          } else {
            s.uPush.value.set(0, 0);
          }
          last = on ? { x: x!, y: y! } : null;
          s.uR.value = radius;
          dt.value = h;
          s.uV.value = v.texture;
          draw(stir, v2);
          [v, v2] = [v2, v];
          spread.uniforms.uV.value = v.texture;
          draw(spread, div);
          for (let k = 0; k < 6; k++) {
            press.uniforms.uP.value = p.texture;
            draw(press, p2);
            [p, p2] = [p2, p];
          }
          freePass.uniforms.uP.value = p.texture;
          freePass.uniforms.uV.value = v.texture;
          draw(freePass, v2);
          [v, v2] = [v2, v];
          carry.uniforms.uO.value = o.texture;
          carry.uniforms.uV.value = v.texture;
          draw(carry, o2);
          [o, o2] = [o2, o];
          drift.value = o.texture;
          renderer.setRenderTarget(null);
        },
        wipe,
      };
    }

    // ==================== the curved page sheet ====================
    const roll = { value: 0 };
    const FLAT = 0.35;
    const REST = 0.08;
    const ROLL =
      "uniform float uRoll;vec4 rolled(vec4 p){vec2 n=p.xy/p.w;float a=abs(n.y),t=clamp(a-.35,0.,1.1),g=n.y>0.?1.:-1.;return vec4(vec2(n.x,g*(a-uRoll*1.04*t*t*t))/(1.+g*uRoll*t*t)*p.w,p.zw);}\n";

    let vhSheet = 1;
    let midSheet = 0;
    const atSheet = (y: number): [number, number] => {
      const s = (y / vhSheet) * 2 - 1;
      const a = Math.abs(s);
      const g = s < 0 ? -1 : 1;
      const t = Math.min(Math.max(a - FLAT, 0), 1.1);
      const k = roll.value;
      const m = 1 / (1 - g * k * t * t);
      return [m, (g * (a - k * 1.04 * t * t * t) * m + 1) * (vhSheet / 2)];
    };
    let speedSheet = 0;
    function bendBy(velocity: number, amount: number, dt: number) {
      speedSheet +=
        (Math.min(Math.abs(velocity) / 1.2, 1) - speedSheet) *
        (1 - Math.exp(-dt / 0.12));
      if (speedSheet < 0.001) speedSheet = 0;
      roll.value = REST * (1 + 0.45 * speedSheet) * amount;
    }

    interface BendItem {
      e: HTMLElement;
      x: number;
      y: number;
      w: number;
      h: number;
      key: string;
      f?: number;
    }

    function splitLines(
      rootEl: HTMLElement,
      parts: string,
      whole: string,
      place: (e: HTMLElement) => { x: number; y: number; w: number; h: number }
    ): BendItem[] {
      const list = [...rootEl.querySelectorAll<HTMLElement>(parts)];
      const words = list.map((e) => {
        const raw = e.dataset.origText ?? e.textContent ?? "";
        e.dataset.origText = raw;
        const w = raw
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((t) => {
            const s = document.createElement("span");
            s.textContent = t;
            return s;
          });
        e.replaceChildren(...w.flatMap((s, i) => (i ? [" ", s] : [s])));
        return w;
      });
      const rows = words.map((w) => {
        const r: string[][] = [];
        let top: number | null = null;
        for (const s of w) {
          const y = s.offsetTop;
          if (top === null || Math.abs(y - top) > 4) {
            r.push([]);
            top = y;
          }
          r[r.length - 1].push(s.textContent ?? "");
        }
        return r;
      });
      const lines = list.flatMap((e, i) => {
        const l = rows[i].map((r, n) => {
          const s = document.createElement("span");
          s.className = "line";
          s.textContent = r.join(" ") + (n < rows[i].length - 1 ? " " : "");
          return s;
        });
        e.replaceChildren(...l);
        return l;
      });
      return [...lines, ...rootEl.querySelectorAll<HTMLElement>(whole)].map(
        (e) => ({ e, ...place(e), key: "" })
      );
    }

    function layLines(
      list: BendItem[],
      y: number,
      alpha: number,
      vwVal: number,
      height: number
    ) {
      vhSheet = height;
      midSheet = vwVal / 2;
      const k = roll.value;
      const q = 1 - alpha;
      for (const b of list) {
        const a = b.y - y;
        const z = a + b.h;
        const off = z < -vhSheet * 0.25 || a > vhSheet * 1.2;
        const flat =
          k === 0 ||
          (a > vhSheet * (0.5 - FLAT / 2) && z < vhSheet * (0.5 + FLAT / 2));
        const key = off
          ? "off"
          : flat
            ? "flat" + alpha.toFixed(3)
            : `${a.toFixed(2)} ${k.toFixed(5)} ${alpha.toFixed(3)}`;
        if (key === b.key) continue;
        b.key = key;
        if (off) continue;
        const st = b.e.style;
        if (flat) {
          st.transform =
            q > 0.001 ? `skewX(${(-12 * q).toFixed(2)}deg)` : "none";
          st.opacity = alpha.toFixed(3);
          if (b.f) {
            st.textShadow = "";
            b.f = 0;
          }
          continue;
        }
        const [m0, y0] = atSheet(a);
        const [m1, y1] = atSheet(z);
        const L = b.x - midSheet;
        const r = m0 / m1;
        const g = (r - 1) / Math.max(b.h, 1);
        const f = y0 - a;
        const e = ((y1 - a) * r - f) / Math.max(b.h, 1);
        st.transform =
          `matrix3d(${m0},0,0,0,${-L * g},${e},0,${g},0,0,1,0,${L * (m0 - 1)},${f},0,1)` +
          (q > 0.001 ? ` skewX(${(-12 * q).toFixed(2)}deg)` : "");
        const s = (a + z) / vhSheet - 1;
        const edge = Math.min(Math.max((Math.abs(s) - 0.62) / 0.4, 0), 1);
        const way = s < 0 ? -1 : 1;
        const F = Math.round((edge * k) / REST * 8) / 8;
        st.opacity = (alpha * (1 - 0.4 * edge * edge)).toFixed(3);
        if (F !== b.f) {
          b.f = F;
          st.textShadow = F
            ? `${(-0.9 * F).toFixed(2)}px ${(1.9 * F * way).toFixed(2)}px rgba(40,150,255,${(0.75 * Math.min(F, 1)).toFixed(2)}),${(0.9 * F).toFixed(2)}px ${(-1.9 * F * way).toFixed(2)}px rgba(255,150,50,${(0.6 * Math.min(F, 1)).toFixed(2)})`
            : "";
        }
      }
    }

    // ==================== WebGL materials ====================
    const timeU = { value: 0 };
    const noiseU = { value: null as THREE.Texture | null };
    const pixelU = { value: 1 };
    const halfU = { value: new THREE.Vector2(1, 1) };
    const V = (x = 0, y = 0) => new THREE.Vector2(x, y);
    const rectOf = (c: CropRef) => new THREE.Vector4(...c.rect);

    function makeNoise(renderer: THREE.WebGLRenderer) {
      const rt = new THREE.WebGLRenderTarget(512, 512, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        depthBuffer: false,
      });
      const m = new THREE.ShaderMaterial({
        vertexShader:
          "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 u;
        vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
        float vn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          float a=h2(mod(i,n)).x,b=h2(mod(i+vec2(1,0),n)).x,c=h2(mod(i+vec2(0,1),n)).x,d=h2(mod(i+1.,n)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
        float fbm(vec2 p,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p*n,n);n*=2.;a*=.5;}return s;}
        float vor(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 r=g+h2(mod(i+g,n))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
        void main(){vec2 w=u+(vec2(fbm(u,4.),fbm(u+.37,4.))-.5)*.16;
          float c=exp(-vor(w,5.)*22.)*.8+exp(-vor(w+.31,11.)*20.)*.45;
          gl_FragColor=vec4(fbm(u,4.),c*smoothstep(.3,.62,fbm(u+.6,4.)),fbm(u+.2,32.),1.);}`,
      });
      const s = new THREE.Scene();
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      q.frustumCulled = false;
      s.add(q);
      renderer.setRenderTarget(rt);
      renderer.render(s, new THREE.Camera());
      renderer.setRenderTarget(null);
      m.dispose();
      noiseU.value = rt.texture;
    }

    const LIGHT = `
    uniform sampler2D uNoise;uniform float uTime;
    vec3 ICE=vec3(.86,.93,1.),DEEP=vec3(.10,.19,.29);
    float band(float x,float w){return exp(-x*x/(w*w));}
    float room(vec3 r){
      float a=band(r.x*.8+r.y*.6-.55,.11)+.55*band(r.x*.8+r.y*.6+.25,.05);
      return a*.9+.5*smoothstep(.45,.95,r.y)+.25*smoothstep(.6,1.,-r.x);}
    float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}`;

    function blockGeometry(w: number, h: number, depth: number, r: number) {
      const b = 6,
        s = new THREE.Shape(),
        x = w / 2 - b,
        y = h / 2 - b,
        q = r - b;
      s.moveTo(-x + q, -y);
      s.lineTo(x - q, -y);
      s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
      s.lineTo(x, y - q);
      s.absarc(x - q, y - q, q, 0, Math.PI / 2, false);
      s.lineTo(-x + q, y);
      s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
      s.lineTo(-x, -y + q);
      s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: depth - b * 2,
        bevelEnabled: true,
        bevelSize: b,
        bevelThickness: b,
        bevelSegments: 4,
        curveSegments: 8,
      });
      g.translate(0, 0, -depth / 2 + b);
      return g;
    }

    function finer(g: THREE.BufferGeometry, max: number) {
      const p = g.attributes.position.array;
      const outArr: number[] = [];
      const todo: number[][] = [];
      for (let i = 0; i < p.length; i += 9)
        todo.push(Array.from(p.subarray(i, i + 9)));
      while (todo.length) {
        const t = todo.pop()!;
        let far = max,
          k = -1;
        for (let i = 0; i < 3; i++) {
          const a = i * 3,
            b = ((i + 1) % 3) * 3,
            d = Math.abs(t[a + 1] - t[b + 1]);
          if (d > far) {
            far = d;
            k = i;
          }
        }
        if (k < 0) {
          outArr.push(...t);
          continue;
        }
        const a = t.slice(k * 3, k * 3 + 3);
        const b = t.slice(((k + 1) % 3) * 3, ((k + 1) % 3) * 3 + 3);
        const c = t.slice(((k + 2) % 3) * 3, ((k + 2) % 3) * 3 + 3);
        const m = a.map((v, idx) => (v + b[idx]) / 2);
        todo.push([...a, ...m, ...c], [...m, ...b, ...c]);
      }
      const res = new THREE.BufferGeometry();
      res.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(outArr, 3)
      );
      g.dispose();
      return res;
    }

    function blockMaterial(
      w: number,
      h: number,
      depth: number,
      r: number,
      map: THREE.Texture | null,
      clear?: boolean
    ) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: !clear,
        uniforms: {
          uRoll: roll,
          uNoise: noiseU,
          uTime: timeU,
          uMap: { value: map },
          uHalf: { value: V(w / 2, h / 2) },
          uD: { value: depth / 2 },
          uR: { value: r },
          uK: { value: 1 },
          uSeed: { value: 0 },
          uA: { value: 1 },
          uPic: { value: 1 },
          uLit: { value: 1 },
          uHover: { value: 0 },
          uClear: { value: clear ? 1 : 0 },
          uSweep: { value: 0 },
        },
        vertexShader:
          ROLL +
          `varying vec3 vL,vE,vW;varying mat3 vN;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;
          vN=mat3(modelMatrix);vN[0]=normalize(vN[0]);vN[1]=normalize(vN[1]);vN[2]=normalize(vN[2]);
          vE=normalize(cameraPosition-w.xyz)*vN;gl_Position=rolled(projectionMatrix*viewMatrix*w);}`,
        fragmentShader:
          LIGHT +
          `
        varying vec3 vL,vE,vW;varying mat3 vN;uniform sampler2D uMap;uniform vec2 uHalf;uniform float uD,uR,uK,uSeed,uA,uPic,uLit,uHover,uClear,uSweep;
        void main(){
          vec2 p=vL.xy;float d=-box(p,uHalf,uR);vec2 e=vec2(.5,0.);
          vec2 g=normalize(vec2(box(p+e.xy,uHalf,uR)-box(p-e.xy,uHalf,uR),box(p+e.yx,uHalf,uR)-box(p-e.yx,uHalf,uR))+1e-5);
          float s=clamp((abs(vL.z)-(uD-6.))/6.,0.,1.);
          vec4 n=texture2D(uNoise,p/(230.*uK)+uSeed),n2=texture2D(uNoise,vec2((p.x+p.y)*.35,vL.z*.9)/(150.*uK)+uSeed*.7);
          vec3 N=normalize(vec3(g*sqrt(1.-s*s),s*sign(vL.z))+vec3(n.b-.5,n.r-.5,0.)*.22*(1.-s*.7));
          vec3 E=normalize(vE);float fr=pow(1.-clamp(dot(N,E),0.,1.),2.4);
          vec3 R=vN*reflect(-E,N);float spec=room(normalize(R));
          float th=uK*(8.+24.*smoothstep(.36,.66,n.r));
          float rim=1.-smoothstep(th*.35,th,d);
          float inner=band(d-uK*(8.+5.*n.r),uK*1.5)*smoothstep(.36,.7,n.r+n.b*.2)*.95;
          float crack=n.g*(.25+rim)*smoothstep(uK*(18.+46.*smoothstep(.5,.7,n.r)),uK*5.,d)*1.2;
          vec2 par=-E.xy/max(E.z,.35)*uD*.55;
          vec2 q=(p*1.03+par+(n.rb-.5)*rim*16.)/(2.*uHalf)+.5;
          vec3 pic=texture2D(uMap,clamp(q,.004,.996)).rgb;
          float face=step(.0,vL.z)*s;
          vec3 ice=mix(vec3(.42,.62,.82),ICE,clamp(n.b*.7+crack*.6,0.,1.))*(rim*(.12+1.25*n.b*n.r)+inner*.62+crack*.62);
          vec3 col=mix(vec3(.012,.022,.034),pic,uPic*(1.-uClear))*(1.-rim*.62)+ice;
          vec3 side=DEEP*(.7+1.6*n2.r)+vec3(.55,.74,.92)*(n2.g*.5+.36*pow(n2.r,2.)+.16*n2.b)+ICE*.4*band(abs(vL.z)-uD+4.,3.);
          col=mix(side,col,face);
          float sweep=band((p.x*.8+p.y*.55)/uHalf.y-uSweep,.13)*(.5+.5*n.b);
          col+=ICE*(fr*(.42+.12*(1.-face))+spec*mix(.55,.14,face)+face*sweep*mix(.16,.13,uClear));
          col+=ICE*band(d-1.5,1.4)*face*.7;
          col*=1.+uHover*.35;
          float slant=(p.x*.75+p.y)/uHalf.y,beam=(smoothstep(.2,.0,abs(slant-uSweep))*.9+smoothstep(.42,.0,abs(slant-uSweep+1.25))*.6)*uClear*face*(.75+.25*n.b);
          col+=vec3(.62,.76,.88)*beam*.2;
          float a=mix(1.,clamp(.5+rim*.35+max(max(ice.r,beam*.3),fr),0.,1.),uClear*face);
          gl_FragColor=vec4(col*uLit,a*uA*mix(1.,clamp(1.-(1.-uPic)*.8+rim+crack,0.,1.),face*(1.-uClear)));}`,
      });
    }

    function haloMaterial(w: number, h: number, pad: number) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uHalf: { value: V(w / 2, h / 2) },
          uPad: { value: pad },
          uA: { value: 1 },
        },
        vertexShader:
          "varying vec2 p;uniform vec2 uHalf;uniform float uPad;void main(){p=position.xy*(uHalf+uPad)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}",
        fragmentShader:
          LIGHT.replace("uniform sampler2D uNoise;uniform float uTime;", "") +
          "varying vec2 p;uniform vec2 uHalf;uniform float uPad,uA;void main(){float d=max(box(p,uHalf,20.),0.);float a=pow(max(1.-d/uPad,0.),3.4)*.15;gl_FragColor=vec4(vec3(.42,.66,.92)*a*uA,1.);}",
      });
    }

    function glintMaterial() {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uA: { value: 0 } },
        vertexShader:
          "varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 u;uniform float uA;void main(){float a=exp(-abs(u.y)*26.)*pow(1.-abs(u.x),3.);gl_FragColor=vec4(vec3(.72,.87,1.)*a*uA,1.);}",
      });
    }

    function makeGrains(count: number) {
      const cols = Math.round(Math.sqrt((count * 16) / 9));
      const rows = Math.round(count / cols);
      const n = cols * rows;
      const uv = new Float32Array(n * 3);
      const r = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        uv[i * 3] = ((i % cols) + Math.random()) / cols;
        uv[i * 3 + 1] = (Math.floor(i / cols) + Math.random()) / rows;
        for (let k = 0; k < 4; k++) r[i * 4 + k] = Math.random();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(uv, 3));
      g.setAttribute("aR", new THREE.BufferAttribute(r, 4));
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uRoll: roll,
          uTime: timeU,
          uPx: pixelU,
          uDrift: drift,
          uView: view,
          uA: { value: null },
          uB: { value: null },
          uRA: { value: new THREE.Vector4() },
          uRB: { value: new THREE.Vector4() },
          uMix: { value: 0 },
          uBox: { value: new THREE.Vector4(0, 0, 100, 100) },
          uAlpha: { value: 0 },
          uLoose: { value: 0 },
          uCoverA: { value: V(1, 1) },
          uCoverB: { value: V(1, 1) },
          uSize: { value: 1 },
          uTilt: { value: V() },
        },
        vertexShader:
          ROLL +
          `attribute vec4 aR;varying vec3 vC;varying float vA;varying vec3 vS;uniform float uTime,uPx,uMix,uAlpha,uLoose,uSize;uniform sampler2D uA,uB,uDrift;uniform vec4 uRA,uRB,uBox;uniform vec2 uCoverA,uCoverB,uTilt,uView;
        void main(){vec2 u=position.xy;vec2 a=(u-.5)*uCoverA+.5,b=(u-.5)*uCoverB+.5;
          vec3 ca=uMix<1.?texture2D(uA,uRA.xy+vec2(a.x,1.-a.y)*uRA.zw).rgb:vec3(0.),cb=texture2D(uB,uRB.xy+vec2(b.x,1.-b.y)*uRB.zw).rgb;
          float m=smoothstep(aR.x*.6,aR.x*.6+.4,uMix);vec3 c=mix(ca,cb,m);float l=dot(c,vec3(.3,.5,.2));
          float t=uTime*.35;vec3 w=vec3(sin(t+aR.x*40.+u.y*9.),cos(t*.8+aR.y*40.+u.x*8.),sin(t*.7+aR.z*40.));
          vec2 p=uBox.xy+(u-.5)*2.*uBox.zw*1.08;float big=uBox.w/500.;
          vec3 q=vec3(p,((l-.25)*70.+(aR.z-.5)*(14.+80.*step(.95,aR.w)))*big)+w*(1.+7.*step(.95,aR.w)*aR.w)*big;
          q+=(vec3(aR.xyz)-.5)*uLoose*vec3(260.,260.,420.)*sin(m*3.1416)*.8;
          q.xy+=uTilt*q.z*.12;
          vec4 D=texture2D(uDrift,clamp(q.xy/uView+.5,0.,1.))*(.9+.2*aR.x);q.xy+=D.xy;float sp=length(D.zw);vS=vec3(D.zw/max(sp,.001),1.+min(sp/260.,.9)*step(aR.y,.965));
          vec4 v=viewMatrix*vec4(q,1.);gl_Position=rolled(projectionMatrix*v);
          float e=smoothstep(.07,.5,l);float s=(1.2+2.2*e)*(.62+.7*aR.w*aR.w);float soft=step(.965,aR.y);s=mix(s,7.+7.*aR.x,soft);
          gl_PointSize=clamp(s*uPx*uSize*(cameraPosition.z/-v.z),1.,30.*uPx)*vS.z;
          vC=pow(c,vec3(.86,.8,.72))*vec3(.94,1.04,1.14)*1.25;vA=uAlpha/(1.+.75*(vS.z-1.))*(.45+.55*aR.z)*mix(e*(.98-.3*e)+.05*smoothstep(.02,.08,l),.22*e,soft);if(vA<.01)gl_Position=vec4(2.);}`,
        fragmentShader:
          "varying vec3 vC;varying float vA;varying vec3 vS;void main(){vec2 c=(gl_PointCoord-.5)*vec2(1.,-1.);float d=length(vec2(dot(c,vS.xy),dot(c,vec2(-vS.y,vS.x))*vS.z));float a=smoothstep(.5,.3,d);gl_FragColor=vec4(vC*a*vA,1.);}",
      });
      const o = new THREE.Points(g, m);
      o.frustumCulled = false;
      o.renderOrder = -5;
      return o;
    }

    interface BodyData {
      geo: THREE.BufferGeometry;
      body: THREE.PlaneGeometry;
      depth: THREE.DataTexture;
      max: number;
      w: number;
      h: number;
      crop: CropRef;
    }

    function readObject(imgBmp: ImageBitmap, cropRef: CropRef, want: number): BodyData {
      const [x, y, w, h] = cropRef.rect;
      const W = 400;
      const H = Math.round((W * (h * imgBmp.height)) / (w * imgBmp.width));
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(
        imgBmp,
        x * imgBmp.width,
        y * imgBmp.height,
        w * imgBmp.width,
        h * imgBmp.height,
        0,
        0,
        W,
        H
      );
      const px = g.getImageData(0, 0, W, H).data;
      const Npx = W * H;
      const lum = new Float32Array(Npx);
      const outMask = new Uint8Array(Npx);
      for (let i = 0; i < Npx; i++)
        lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.5 + px[i * 4 + 2] * 0.2) / 255;

      const st: number[] = [];
      for (let i = 0; i < W; i++) st.push(i, Npx - 1 - i);
      for (let j = 0; j < H; j++) st.push(j * W, j * W + W - 1);
      while (st.length) {
        const i = st.pop()!;
        if (outMask[i] || lum[i] > 0.075) continue;
        outMask[i] = 1;
        const X = i % W;
        if (X) st.push(i - 1);
        if (X < W - 1) st.push(i + 1);
        if (i >= W) st.push(i - W);
        if (i < Npx - W) st.push(i + W);
      }

      const D = new Float32Array(Npx);
      for (let i = 0; i < Npx; i++) D[i] = outMask[i] ? 0 : 1e4;
      for (let j = 1; j < H - 1; j++)
        for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          D[k] = Math.min(D[k], D[k - 1] + 1, D[k - W] + 1, D[k - W - 1] + 1.414, D[k - W + 1] + 1.414);
        }
      let max = 1,
        x0Val = W,
        x1 = 0,
        y0 = H,
        y1 = 0;
      for (let j = H - 2; j > 0; j--)
        for (let i = W - 2; i > 0; i--) {
          const k = j * W + i;
          D[k] = Math.min(D[k], D[k + 1] + 1, D[k + W] + 1, D[k + W + 1] + 1.414, D[k + W - 1] + 1.414);
          if (D[k] > max && D[k] < 1e3) max = D[k];
          if (!outMask[k]) {
            x0Val = Math.min(x0Val, i);
            x1 = Math.max(x1, i);
            y0 = Math.min(y0, j);
            y1 = Math.max(y1, j);
          }
        }
      const Z = new Float32Array(Npx);
      for (let i = 0; i < Npx; i++)
        Z[i] = outMask[i] ? 0 : Math.sqrt(Math.max(0, D[i] * (2 * max - D[i])));
      for (let pass = 0; pass < 3; pass++) {
        const S = Z.slice();
        for (let j = 3; j < H - 3; j++)
          for (let i = 3; i < W - 3; i++) {
            const k = j * W + i;
            Z[k] = (S[k] * 2 + S[k - 3] + S[k + 3] + S[k - 3 * W] + S[k + 3 * W]) / 6;
          }
      }
      const texData = new Uint8Array(Npx * 4);
      for (let i = 0; i < Npx; i++) {
        const o = (H - 1 - Math.floor(i / W)) * W + (i % W);
        texData[o * 4] = Math.min(255, (Z[i] / max) * 255);
        texData[o * 4 + 1] = outMask[i] ? 0 : 255;
        texData[o * 4 + 3] = 255;
      }
      const depth = new THREE.DataTexture(texData, W, H);
      depth.minFilter = depth.magFilter = THREE.LinearFilter;
      depth.needsUpdate = true;

      const pos = new Float32Array(want * 3),
        col = new Float32Array(want * 3),
        rnd = new Float32Array(want * 4),
        cx = (x0Val + x1) / 2,
        cy = (y0 + y1) / 2;
      let n = 0,
        guard = 0;
      while (n < want && guard++ < want * 80) {
        const i = x0Val + Math.random() * Math.max(1, x1 - x0Val);
        const j = y0 + Math.random() * Math.max(1, y1 - y0);
        const k = Math.floor(j) * W + Math.floor(i);
        if (outMask[k] || Math.random() > 0.1 + lum[k] * 1.5) continue;
        const back = Math.random() < 0.16;
        pos[n * 3] = i - cx;
        pos[n * 3 + 1] = cy - j;
        pos[n * 3 + 2] = Z[k] * (back ? -0.75 : 1) + (lum[k] - 0.4) * 5;
        for (let q = 0; q < 3; q++)
          col[n * 3 + q] = Math.pow(px[k * 4 + q] / 255, 0.8) * (back ? 0.4 : 1);
        for (let q = 0; q < 4; q++) rnd[n * 4 + q] = Math.random();
        n++;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aC", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("aR", new THREE.BufferAttribute(rnd, 4));
      geo.setDrawRange(0, n);
      const body = new THREE.PlaneGeometry(W, H, 150, Math.round((150 * H) / W));
      body.translate(W / 2 - cx, cy - H / 2, 0);
      for (let i = 0; i < n; i++) pos[i * 3 + 2] *= 0.72;
      return {
        geo,
        body,
        depth,
        max: max * 0.72,
        w: Math.max(1, x1 - x0Val),
        h: Math.max(1, y1 - y0),
        crop: cropRef,
      };
    }

    const CARRY =
      "uniform sampler2D uDrift;uniform vec2 uView;vec4 carry(vec3 w){return texture2D(uDrift,clamp(w.xy/uView+.5,0.,1.));}";

    function makeObject() {
      const u = {
        uRoll: roll,
        uTime: timeU,
        uPx: pixelU,
        uDrift: drift,
        uView: view,
        uForm: { value: 0 },
        uAlpha: { value: 0 },
        uSize: { value: 1 },
      };
      const points = new THREE.Points(
        new THREE.BufferGeometry(),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          uniforms: u,
          vertexShader:
            ROLL +
            `attribute vec3 aC;attribute vec4 aR;varying vec3 vC;uniform float uTime,uPx,uForm,uAlpha,uSize;${CARRY}
          void main(){float f=smoothstep(aR.x*.5,aR.x*.5+.5,uForm);float o=1.-f;vec3 p=position;
            p+=vec3(sin(uTime*.7+aR.y*50.),cos(uTime*.6+aR.z*50.),sin(uTime*.5+aR.w*50.))*(.35+1.1*step(.93,aR.x)*aR.y*3.);
            float an=o*(2.2+aR.y*2.);p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz;p+=(aR.yzw-.5)*o*vec3(420.,380.,420.)+vec3(60.,-150.,0.)*o*o;
            vec4 w=modelMatrix*vec4(p,1.);vec4 D=carry(w.xyz)*(.3+.3*aR.y);w.xy+=D.xy;float k=min(length(D.zw)/500.,1.);vec4 v=viewMatrix*w;gl_Position=rolled(projectionMatrix*v);
            float tw=.75+.5*sin(uTime*(1.+aR.y*2.)+aR.z*60.);float s=(.55+1.25*aR.w*aR.w+step(.985,aR.y)*1.6);
            gl_PointSize=clamp(s*uPx*uSize*(cameraPosition.z/-v.z),1.,9.*uPx);vC=(aC*vec3(.8,1.,1.16)*(.62+k*.2)*tw)*uAlpha*(.25+.75*f);}`,
          fragmentShader:
            "varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.15,d),1.);}",
        })
      );
      const bu = {
        uRoll: roll,
        uDrift: drift,
        uView: view,
        uTime: timeU,
        uNoise: noiseU,
        uForm: u.uForm,
        uAlpha: u.uAlpha,
        uMap: { value: null as THREE.Texture | null },
        uDepth: { value: null as THREE.DataTexture | null },
        uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
        uMax: { value: 1 },
      };
      const body = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: bu,
          vertexShader:
            ROLL +
            "varying vec2 vU;varying vec3 vW;uniform sampler2D uDepth;uniform float uMax;void main(){vU=uv;vec3 p=position;p.z=texture2D(uDepth,uv).r*uMax;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=rolled(projectionMatrix*viewMatrix*w);}",
          fragmentShader: `varying vec2 vU;varying vec3 vW;uniform sampler2D uMap,uDepth,uNoise;uniform vec4 uRect;uniform float uForm,uAlpha,uTime;${CARRY}
          void main(){vec3 c=texture2D(uMap,uRect.xy+vec2(vU.x,1.-vU.y)*uRect.zw).rgb;float m=smoothstep(.25,.75,texture2D(uDepth,vU).g);
            float n=texture2D(uNoise,vU*2.2).b;float f=smoothstep(.62,1.,uForm);float k=smoothstep(14.,64.,length(carry(vW).xy)*(.6+.8*n))*.85;
            float g=.78+.3*sin(uTime*.6+vU.x*5.);float a=f*uAlpha*(1.-k);gl_FragColor=vec4(pow(c,vec3(1.06))*.98*g*a,m*a*.82);}`,
        })
      );
      body.material.blending = THREE.CustomBlending;
      body.material.blendSrc = THREE.OneFactor;
      body.material.blendDst = THREE.OneMinusSrcAlphaFactor;
      points.frustumCulled = body.frustumCulled = false;
      body.renderOrder = 3;
      points.renderOrder = 4;
      const group = new THREE.Group();
      group.add(body, points);
      return {
        group,
        points,
        body,
        u,
        bu,
        data: null as BodyData | null,
        set(o: BodyData, map: THREE.Texture) {
          points.geometry = o.geo;
          body.geometry = o.body;
          bu.uMap.value = map;
          bu.uDepth.value = o.depth;
          bu.uRect.value = rectOf(o.crop);
          bu.uMax.value = o.max;
          this.data = o;
        },
      };
    }

    const screenGeometry = new THREE.PlaneGeometry(1, 1, 1, 40);
    function screenMaterial(radius: number) {
      return new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uRoll: roll,
          uMap: { value: null },
          uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
          uBox: { value: new THREE.Vector4(0, 0, 1, 1) },
          uR: { value: radius },
          uA: { value: 1 },
          uHover: { value: 0 },
          uSnow: { value: 0 },
          uTime: timeU,
        },
        vertexShader:
          ROLL +
          `varying vec2 vU;varying float vE;uniform vec4 uBox;
        void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(uBox.xy+position.xy*uBox.zw,0.,1.);float s=gl_Position.y/gl_Position.w;vE=smoothstep(.62,1.05,abs(s))*sign(s);gl_Position=rolled(gl_Position);}`,
        fragmentShader: `varying vec2 vU;varying float vE;uniform sampler2D uMap;uniform vec4 uRect,uBox;uniform float uR,uA,uHover,uSnow,uTime;
        float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        float flakes(vec2 p,float z){p*=z;p+=uTime*vec2(.35,.9)*(.6+z*.02);vec2 i=floor(p),f=fract(p)-.5;float a=h(i);vec2 o=(vec2(h(i+3.),h(i+7.))-.5)*.7;return step(.72,a)*smoothstep(.09*a,.0,length(f-o));}
        void main(){vec2 p=(vU-.5)*uBox.zw;float d=-box(p,uBox.zw*.5,uR);vec2 q0=uRect.xy+vec2(vU.x,1.-vU.y)*uRect.zw,o=vec2(0.,vE*2.6/uBox.w*uRect.w);vec3 c=vec3(texture2D(uMap,q0+o).r,texture2D(uMap,q0).g,texture2D(uMap,q0-o).b);
          if(uSnow>0.){vec2 q=vU*vec2(uBox.z/uBox.w,1.);c+=vec3(.7,.85,1.)*(flakes(q,9.)*.5+flakes(q+3.,17.)*.4+flakes(q+7.,30.)*.25)*uSnow;}
          c*=1.+uHover*.22;c*=1.-vE*vE*.35;c+=vec3(.75,.88,1.)*exp(-abs(d-1.2)*.9)*(.16+.5*smoothstep(.3,1.,abs(vU.x*2.-1.))*smoothstep(.2,1.,abs(vU.y*2.-1.)));
          gl_FragColor=vec4(c,smoothstep(0.,1.4,d)*uA);}`,
      });
    }

    function makeDust(n: number) {
      const p = new Float32Array(n * 3),
        r = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) p[i * 3 + k] = Math.random() * 2 - 1;
        for (let k = 0; k < 4; k++) r[i * 4 + k] = Math.random();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      g.setAttribute("aR", new THREE.BufferAttribute(r, 4));
      const o = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: timeU,
            uPx: pixelU,
            uHalf: halfU,
            uShift: { value: V() },
            uA: { value: 0 },
          },
          vertexShader: `attribute vec4 aR;varying float vA,vS;uniform float uTime,uPx,uA;uniform vec2 uHalf,uShift;void main(){float star=step(.975,aR.x);
          vec3 q=position;q.xy+=vec2(uTime*.004*(aR.y-.5),uTime*.005*(aR.z+.2))+uShift*(.3+aR.w);q.xy=mod(q.xy+1.,2.)-1.;
          vec4 v=viewMatrix*vec4(q.xy*uHalf*1.25,q.z*260.,1.);gl_Position=projectionMatrix*v;vS=star;
          gl_PointSize=uPx*mix(1.1+aR.y*aR.y*2.4,20.,star);vA=uA*mix(.10+.34*aR.z*aR.z,pow(.5+.5*sin(uTime*(.5+aR.y)+aR.z*30.),6.)*.8,star);}`,
          fragmentShader: `varying float vA,vS;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float dot_=smoothstep(.5,.1,d);
          float st=max(exp(-abs(p.x)*70.)*pow(max(1.-abs(p.y)*2.,0.),2.),exp(-abs(p.y)*70.)*pow(max(1.-abs(p.x)*2.,0.),2.));gl_FragColor=vec4(vec3(.72,.85,1.)*mix(dot_,st,vS)*vA,1.);}`,
        })
      );
      o.frustumCulled = false;
      o.renderOrder = -9;
      return o;
    }

    // ==================== page state & DOM ====================
    const el = {
      work: $<HTMLElement>("#work"),
      project: $<HTMLElement>("#project"),
      about: $<HTMLElement>("#about"),
      cap: $<HTMLAnchorElement>("#caption"),
      panel: $<HTMLElement>("#panelBox"),
      objBox: $<HTMLElement>("#objBox"),
      pct: $<HTMLElement>("#pct"),
      nav: $<HTMLElement>("#nav"),
      spacer: $<HTMLElement>("#spacer"),
      bar: $<HTMLElement>("#bar"),
    };
    const flow = {
      project: $<HTMLElement>("#projectFlow"),
      about: $<HTMLElement>("#aboutFlow"),
    };

    const canvas = $<HTMLCanvasElement>("#gl");
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x03060a, 1);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 50, 20000);
    const G: Record<"work" | "project" | "about", THREE.Group> = {
      work: new THREE.Group(),
      project: new THREE.Group(),
      about: new THREE.Group(),
    };
    scene.add(G.work, G.project, G.about);

    let vw = window.innerWidth,
      vh = window.innerHeight,
      u = 1,
      x0 = 0,
      phone = false,
      ratio = Math.min(window.devicePixelRatio || 1, 1.5),
      slabW = 1,
      step = 238,
      axis = { x: 0, y: 0, r: 158 };
    const img: Record<string, ImageBitmap> = {};
    const tex: Record<string, THREE.Texture> = {};
    const pageH = { work: 0, project: 0, about: 0 };
    const bends: { project: BendItem[]; about: BendItem[] } = {
      project: [],
      about: [],
    };
    const S: {
      view: "work" | "project" | "about";
      project: number;
      tl: { type: string; t: number; dur: number; from: "work" | "project" | "about"; y: number; to: string } | null;
      intro: number;
      scroll: { work: number; project: number; about: number };
      hover: number;
      cap: { i: number; k: number; t: number };
      con: number;
      front: number;
      t: number;
      dt: number;
      opened?: (typeof slabs)[number];
      nextFill?: number | null;
      rect?: { x: number; y: number; w: number; h: number };
      clock?: string;
    } = {
      view: "work",
      project: 0,
      tl: null,
      intro: -1,
      scroll: { work: 0, project: 0, about: 0 },
      hover: -1,
      cap: { i: -1, k: 0, t: 0 },
      con: 0,
      front: 0,
      t: 0,
      dt: 0,
    };
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false };

    let done = 0;
    let totalKeys = 10;
    let shown = 0;
    const sheet = (k: string) => {
      if (!tex[k]) {
        const t = (tex[k] = new THREE.Texture(img[k]));
        t.flipY = false;
        t.generateMipmaps = false;
        t.minFilter = t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      return tex[k];
    };
    function crop(c: CropRef, w: number, h: number) {
      const k = document.createElement("canvas");
      const i = img[c.sheet];
      const [x, y, a, b] = c.rect;
      k.width = w;
      k.height = h;
      k.getContext("2d")!.drawImage(
        i,
        x * i.width,
        y * i.height,
        a * i.width,
        b * i.height,
        0,
        0,
        w,
        h
      );
      const t = new THREE.CanvasTexture(k);
      t.anisotropy = 4;
      return t;
    }

    let air: ReturnType<typeof makeFlow>;
    const slabs: {
      i: number;
      p: number;
      m: THREE.Mesh;
      h: THREE.Mesh;
      u: Record<string, THREE.IUniform>;
      hov: number;
    }[] = [];
    let panel: THREE.Mesh & { key?: string };
    let grains: THREE.Points;
    let object: ReturnType<typeof makeObject>;
    let dust: THREE.Points;
    let crystal: ReturnType<typeof makeObject>;
    let reel: { m: THREE.Mesh; u: Record<string, THREE.IUniform>; r?: [number, number, number, number]; hov?: number };
    let aReel: { m: THREE.Mesh; u: Record<string, THREE.IUniform> };
    const stills: { m: THREE.Mesh; u: Record<string, THREE.IUniform>; hov: number; r?: [number, number, number, number] }[] = [];
    const bodies: BodyData[] = [];
    let glint: THREE.Mesh;
    const FIRST = -4,
      LAST = N + 3;

    function build() {
      makeNoise(renderer);
      air = makeFlow(renderer);
      const pics = PROJECTS.map((p) => crop(p.slab, 512, 522));
      const geo = blockGeometry(236, 241, 34, 24);
      const quad = new THREE.PlaneGeometry(1, 1);
      for (let i = FIRST; i <= LAST; i++) {
        const p = ((i % N) + N) % N;
        const mat = blockMaterial(236, 241, 34, 24, pics[p]);
        const m = new THREE.Mesh(geo, mat);
        const h = new THREE.Mesh(quad, haloMaterial(236, 241, 90));
        mat.uniforms.uSeed.value = p * 0.173;
        h.position.z = -24;
        h.renderOrder = -4;
        m.add(h);
        G.work.add(m);
        slabs.push({ i, p, m, h, u: mat.uniforms, hov: 0 });
      }
      glint = new THREE.Mesh(new THREE.PlaneGeometry(620, 60), glintMaterial());
      glint.renderOrder = 6;
      G.work.add(glint);
      const small = window.innerWidth < 820;
      grains = makeGrains(small ? 30000 : 62000);
      G.project.add(grains);
      object = makeObject();
      G.project.add(object.group);
      dust = makeDust(small ? 260 : 520);
      scene.add(dust);
      crystal = makeObject();
      crystal.body.renderOrder = 8;
      crystal.points.renderOrder = 9;
      crystal.u.uForm.value = 1;
      crystal.u.uAlpha.value = 1;
      G.about.add(crystal.group);
      const screen = (parent: THREE.Group, r: number) => {
        const mat = screenMaterial(r);
        const m = new THREE.Mesh(screenGeometry, mat);
        m.frustumCulled = false;
        parent.add(m);
        return { m, u: mat.uniforms };
      };
      reel = screen(G.project, 22);
      aReel = screen(G.about, 22);
      for (let i = 0; i < 3; i++)
        stills.push(Object.assign(screen(G.project, 10), { hov: 0 }));
    }

    const pause = () => new Promise<void>((r) => setTimeout(r, 0));

    const local = (e: HTMLElement, rootEl: HTMLElement) => {
      let x = 0,
        y = 0;
      let n: HTMLElement | null = e;
      while (n && n !== rootEl) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      return { x, y, w: e.offsetWidth, h: e.offsetHeight };
    };

    const box: {
      panel?: { x: number; y: number; w: number; h: number };
      obj?: { x: number; y: number; w: number; h: number };
      reel?: { x: number; y: number; w: number; h: number };
      aReel?: { x: number; y: number; w: number; h: number };
      stills?: { x: number; y: number; w: number; h: number }[];
      cap?: { x: number; y: number; w: number; h: number };
      pr?: string;
    } = {};

    const snake: { len?: number; first?: number; rect?: number } = {};
    const slabRect = () => ({
      l: axis.x + vw / 2 - 118 * slabW,
      r: axis.x + vw / 2 + 118 * slabW,
      t: vh / 2 - axis.y - 120 * slabW,
      b: vh / 2 - axis.y + 120 * slabW,
    });

    function showViews() {
      const from = S.tl && S.tl.from;
      for (const k of ["work", "project", "about"] as const) {
        const on = S.view === k || from === k;
        el[k].hidden = !on;
        G[k].visible = on;
      }
    }

    let goal = 0;
    function setHeight(v: "work" | "project" | "about", y: number) {
      el.spacer.style.height = pageH[v] + vh + "px";
      goal = clamp(y, 0, pageH[v]);
      window.scrollTo(0, goal);
    }

    function layout() {
      vw = document.documentElement.clientWidth;
      vh = window.innerHeight;
      phone = vw < 820 || (vh > vw && vw < 1100);
      u = phone
        ? clamp(Math.min(vw / 390, vh / 800), 0.8, 1.7)
        : clamp(Math.min(vw / 1440, vh / 700), 0.48, 1.9);
      x0 = phone ? 0 : (vw - 1440 * u) / 2;
      const r = document.documentElement;
      r.style.setProperty("--u", u + "px");
      r.style.setProperty("--x0", x0 + "px");
      document.body.classList.toggle("phone", phone);
      document.body.classList.toggle("tablet", phone && vw >= 600);
      const pr = vw + "x" + vh;
      if (box.pr !== pr) {
        box.pr = pr;
        ratio = Math.min(ratio, Math.max(0.9, Math.sqrt(1.15e6 / (vw * vh))));
        renderer.setPixelRatio(ratio);
        renderer.setSize(vw, vh, false);
      }
      cam.aspect = vw / vh;
      cam.position.z = vh / 2 / Math.tan(Math.PI / 12);
      cam.updateProjectionMatrix();
      pixelU.value = ratio * clamp(u, 0.85, 1.4);
      halfU.value.set(vw / 2, vh / 2);
      view.value.set(vw, vh);
      slabW = phone ? 0.92 * u : u;
      step = 238 * slabW;
      axis = {
        x: phone ? vw * 0.5 - vw / 2 - 12 * u : x0 + 268 * u - vw / 2,
        y: phone ? vh * 0.13 : vh * -0.02 + 8 * u,
        r: 158 * slabW,
      };
      el.work.hidden = el.project.hidden = el.about.hidden = false;
      box.panel = local(el.panel, flow.project);
      box.obj = local(el.objBox, flow.project);
      box.reel = local($("#reelBox"), flow.project);
      box.aReel = local($("#aReelBox"), flow.about);
      box.stills = [...root!.querySelectorAll<HTMLElement>(".still")].map((e) =>
        local(e, flow.project)
      );
      box.cap = {
        x: el.cap.offsetLeft,
        y: el.cap.offsetTop,
        w: el.cap.offsetWidth,
        h: el.cap.offsetHeight,
      };
      for (const k of ["project", "about"] as const) {
        bends[k] = splitLines(
          flow[k],
          ".b,.panel .row>span,.panel h2,.panel p,.panel dt,.panel dd",
          ".reel>span,.rule",
          (e) => local(e, flow[k])
        );
        pageH[k] = Math.max(0, flow[k].offsetHeight - vh);
      }
      pageH.work = (N - 1) * step;
      showViews();
      const size: [number, number, number, number] = [
        box.panel.w,
        box.panel.h,
        26,
        26 * Math.min(u, 1.2),
      ];
      const key = size.join();
      if (!panel) {
        panel = new THREE.Mesh(
          new THREE.BufferGeometry(),
          blockMaterial(...size, null, true)
        );
        panel.renderOrder = 2;
        (panel.material as THREE.ShaderMaterial).uniforms.uSeed.value = 0.41;
        G.project.add(panel);
      }
      if (panel.key !== key) {
        panel.key = key;
        panel.geometry.dispose();
        panel.geometry = finer(blockGeometry(...size), 30);
        const pu = (panel.material as THREE.ShaderMaterial).uniforms;
        pu.uHalf.value.set(size[0] / 2, size[1] / 2);
        pu.uR.value = size[3];
        pu.uK.value = clamp(u, 0.8, 1.5);
      }
      const q = slabRect();
      const a = vw * 0.39,
        b = vw * 0.61,
        m = vh / 2,
        R = Math.min(40 * u, vw * 0.1),
        y1 = q.t;
      $<SVGPathElement>("#snake").setAttribute(
        "d",
        `M${a} ${m}H${b}C${b + R * 1.5} ${m} ${b + R * 1.5} ${y1} ${b} ${y1}H${q.l + 14}Q${q.l} ${y1} ${q.l} ${y1 + 14}V${q.b - 14}Q${q.l} ${q.b} ${q.l + 14} ${q.b}H${q.r - 14}Q${q.r} ${q.b} ${q.r} ${q.b - 14}V${q.t + 14}Q${q.r} ${q.t} ${q.r - 14} ${q.t}H${q.l + 14}`
      );
      snake.len = $<SVGPathElement>("#snake").getTotalLength();
      snake.first = b - a;
      snake.rect = 2 * (q.r - q.l + q.b - q.t);
      setHeight(S.view, S.scroll[S.view]);
    }

    const free = () => S.intro > 1.9 && !S.tl;
    let barT: ReturnType<typeof setTimeout>;
    const showBar = () => {
      const h = pageH[S.view] + vh;
      const iEl = el.bar.firstElementChild as HTMLElement;
      iEl.style.height = (vh * vh) / h + "px";
      iEl.style.transform = `translateY(${(window.scrollY / h) * vh}px)`;
      el.bar.classList.add("on");
      clearTimeout(barT);
      barT = setTimeout(() => el.bar.classList.remove("on"), 900);
    };
    const onScroll = () => {
      if (!S.tl) goal = window.scrollY;
      else if (Math.abs(window.scrollY - goal) > 1) window.scrollTo(0, goal);
      showBar();
    };
    const push = (d: number) => {
      if (!free()) return;
      goal = clamp(goal + d, 0, pageH[S.view]);
      window.scrollTo(0, goal);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      push(
        (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) *
          (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? vh : 1)
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("a") && e.key === "Enter")
        return;
      const map: Record<string, number> = {
        ArrowDown: 1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowLeft: -1,
        PageDown: 3,
        PageUp: -3,
        " ": 3,
        Home: -99,
        End: 99,
      };
      const k = map[e.key];
      if (k && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (S.view === "work" && Math.abs(k) < 99) {
          const idx = clamp(Math.round(goal / step) + Math.sign(k), 0, N - 1);
          push(idx * step - goal);
        } else {
          push(
            Math.abs(k) === 99
              ? k * 1e4
              : Math.abs(k) === 3
                ? (k / 3) * vh * 0.8
                : k * 110
          );
        }
      }
      if (e.key === "Escape" && S.view === "project") window.location.hash = "#/";
    };

    const onBarPointerDown = (e: PointerEvent) => {
      el.bar.setPointerCapture(e.pointerId);
      const h = (ev: PointerEvent) =>
        push((ev.clientY / vh) * pageH[S.view] - goal);
      h(e);
      el.bar.onpointermove = h;
      el.bar.onpointerup = () => {
        el.bar.onpointermove = null;
      };
    };

    const ray = new THREE.Raycaster();
    function pick(x: number, y: number) {
      if (S.view !== "work" || !free()) return null;
      ray.setFromCamera(
        new THREE.Vector2((x / vw) * 2 - 1, 1 - (y / vh) * 2),
        cam
      );
      const hit = ray.intersectObjects(
        slabs.map((s) => s.m),
        false
      )[0];
      return hit ? slabs.find((s) => s.m === hit.object) ?? null : null;
    }

    let drag: { y: number; y0: number; x0: number; t: number; v: number; far: number } | null = null;
    const onPointerMove = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.inside = true;
      if (drag && e.pointerType === "mouse") {
        const d = drag.y - e.clientY;
        const n = performance.now();
        drag.far = Math.max(drag.far, Math.abs(e.clientY - drag.y0));
        drag.v = lerp(drag.v, d / Math.max(1, n - drag.t), 0.4);
        drag.t = n;
        drag.y = e.clientY;
        if (drag.far > 4) push(d);
      }
    };
    const onPointerLeave = () => {
      ptr.inside = false;
    };
    const onCanvasDown = (e: PointerEvent) => {
      drag = {
        y: e.clientY,
        y0: e.clientY,
        x0: e.clientX,
        t: performance.now(),
        v: 0,
        far: 0,
      };
      ptr.x = e.clientX;
      ptr.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (e.pointerType !== "mouse")
        d.far = Math.hypot(e.clientY - d.y0, e.clientX - d.x0);
      if (d.far > 8) {
        if (e.pointerType === "mouse" && performance.now() - d.t < 60)
          push(clamp(d.v * 320, -step * 1.2, step * 1.2));
        return;
      }
      const s = pick(e.clientX, e.clientY);
      if (s) {
        S.opened = s;
        window.location.hash = "#/work/" + PROJECTS[s.p].slug;
      }
    };
    const onPointerCancel = () => {
      drag = null;
    };

    const pad = (n: number) => String(n).padStart(2, "0");
    const shots: {
      project: [CropRef, number][];
      about: [CropRef, number][];
    } = {
      project: [],
      about: PROJECTS.flatMap((p, i) => [
        [p.main, i % 4] as [CropRef, number],
        [p.stills[(i + 1) % 3], (i + 2) % 4] as [CropRef, number],
      ]),
    };

    function fill(i: number) {
      const p = PROJECTS[i];
      const n = PROJECTS[(i + 1) % N];
      S.project = i;
      $("#pMeta").textContent = `${pad(i + 1)} / ${p.kind}`;
      $("#pYear").textContent = p.year;
      $("#pTitle").textContent = p.title;
      $("#pText").textContent = p.text;
      $("#pClient").textContent = p.client;
      $("#pDisc").textContent = p.kind;
      $("#pDur").textContent = p.dur;
      $("#pLead").textContent = p.lead;
      $("#pBody").textContent = p.body;
      $("#nextTitle").textContent = n.title;
      $<HTMLAnchorElement>("#nextLink").href = "#/work/" + n.slug;
      $<HTMLAnchorElement>("#launchCopilotLink").dataset.prompt = p.copilotPrompt;
      $("#reelNo").textContent = "Telemetry / " + pad(i + 1);
      $("#reelTime").textContent = S.clock = "00:00 / 00:10";
      const g = (grains.material as THREE.ShaderMaterial).uniforms;
      g.uA.value = sheet(p.slab.sheet);
      g.uB.value = sheet(p.scene.sheet);
      g.uRA.value.set(...p.slab.rect);
      g.uRB.value.set(...p.scene.rect);
      object.set(bodies[i], sheet(p.object.sheet));
      stills.forEach((s, k) => {
        s.u.uMap.value = sheet(p.stills[k].sheet);
        s.r = p.stills[k].rect;
      });
      shots.project = [
        [p.main, 0],
        [p.stills[1], 1],
        [p.main, 2],
        [p.stills[0], 3],
        [p.main, 1],
        [p.stills[2], 0],
      ];
    }

    const MOVES = [
      [1, 0.9, 0.5, 0.5, 0.5, 0.47],
      [0.94, 0.86, 0.38, 0.62, 0.5, 0.5],
      [0.58, 0.5, 0.5, 0.54, 0.42, 0.4],
      [0.9, 1, 0.55, 0.45, 0.5, 0.5],
    ];
    function playReel(
      r: { u: Record<string, THREE.IUniform> },
      list: [CropRef, number][],
      each: number,
      b: { w: number; h: number },
      t: number
    ) {
      const n = Math.floor(t / each) % list.length;
      const k = (t % each) / each;
      const [c, mv] = list[n];
      const m = MOVES[mv];
      const [x, y, w, h] = c.rect;
      const ar = (w * img[c.sheet].width) / (h * img[c.sheet].height);
      const want = b.w / Math.max(b.h, 1);
      const z = lerp(m[0], m[1], k);
      const sw = Math.min(1, want / ar) * z;
      const sh = Math.min(1, ar / want) * z;
      const cx = clamp(lerp(m[2], m[3], k), sw / 2, 1 - sw / 2);
      const cy = clamp(lerp(m[4], m[5], k), sh / 2, 1 - sh / 2);
      r.u.uMap.value = sheet(c.sheet);
      r.u.uRect.value.set(
        x + (cx - sw / 2) * w,
        y + (cy - sh / 2) * h,
        sw * w,
        sh * h
      );
      return t % (each * list.length);
    }

    const route = (): ["work" | "project" | "about", number] => {
      const m = window.location.hash.match(/^#\/work\/(.+)$/);
      if (m) {
        const i = PROJECTS.findIndex((p) => p.slug === m[1]);
        if (i >= 0) return ["project", i];
      }
      return [window.location.hash === "#/about" ? "about" : "work", 0];
    };

    let queued = false;
    function navState(now?: boolean) {
      const a = el.nav.querySelector<HTMLElement>(
        `[data-nav="${S.view === "about" ? "about" : "work"}"]`
      );
      const p = $<HTMLElement>("#pill");
      if (!a || !p) return;
      el.nav.querySelectorAll("nav a").forEach((x) => {
        x.classList.toggle("on", x === a);
        if (x === a) x.setAttribute("aria-current", "page");
        else x.removeAttribute("aria-current");
      });
      p.style.transition =
        now || still
          ? "none"
          : "transform .5s cubic-bezier(.6,0,.2,1),width .5s cubic-bezier(.6,0,.2,1)";
      p.style.width = a.offsetWidth + "px";
      p.style.transform = `translateX(${a.offsetLeft}px)`;
    }

    function relayout() {
      if (S.view !== "project") return;
      const keep = [el.work.hidden, el.about.hidden];
      el.project.hidden = false;
      layout();
      el.work.hidden = keep[0];
      el.about.hidden = keep[1];
    }

    function go() {
      if (S.intro < 1.9) return;
      if (S.tl) {
        queued = true;
        return;
      }
      const [v, i] = route();
      const from = S.view;
      if (v === from && (v !== "project" || i === S.project)) return;
      let type = "slide",
        dur = 0.75;
      if (from === "work" && v === "project") {
        type = "open";
        dur = 2;
        const s =
          S.opened && S.opened.p === i
            ? S.opened
            : slabs
                .filter((x) => x.p === i)
                .sort(
                  (a, b) => Math.abs(a.i - S.front) - Math.abs(b.i - S.front)
                )[0];
        S.opened = s;
        fill(i);
      } else if (from === "project" && v === "work") {
        type = "back";
        dur = 2;
        S.scroll.work = S.project * step;
        S.opened = slabs.find((x) => x.i === S.project);
        S.cap.i = -1;
        S.cap.k = 0;
        S.con = 0;
        S.front = S.project;
      } else if (from === "project" && v === "project") {
        type = "swap";
        dur = 1.9;
        S.nextFill = i;
      } else if (v === "project") {
        fill(i);
      }
      S.tl = { type, t: 0, dur, from, y: S.scroll[from], to: v };
      S.view = v;
      if (v !== "work" && type !== "swap") S.scroll[v] = 0;
      setHeight(v, v === "work" ? S.scroll.work : 0);
      if (type !== "back") relayout();
      showViews();
      navState();
      document.title =
        v === "project"
          ? PROJECTS[i].title + " | Spend It Right"
          : v === "about"
            ? "Architecture | Spend It Right"
            : "Spend It Right — en_core";
      if (still) S.tl.t = dur;
    }

    const P = new THREE.Vector3();
    const style = (e: HTMLElement, k: string, v: string) => {
      const rec = e as unknown as Record<string, string>;
      if (rec["_" + k] !== v) {
        rec["_" + k] = v;
        (e.style as unknown as Record<string, string>)[k] = v;
      }
    };

    function beats() {
      const T = S.tl;
      const on = S.view === "project" ? 1 : 0;
      const z: {
        center: number;
        grow: number;
        others: number;
        pic: number;
        grain: number;
        mix: number;
        panel: number;
        obj: number;
        form: number;
        text: number;
        off: Record<string, number>;
        cap: number;
        y: number;
        slab: boolean;
        swapUp: number;
      } = {
        center: on,
        grow: on,
        others: 1 - on,
        pic: 1 - on,
        grain: on,
        mix: on,
        panel: on,
        obj: on,
        form: on,
        text: on,
        off: { work: 0, project: 0, about: 0 },
        cap: 1 - on,
        y: 1,
        slab: !on,
        swapUp: 0,
      };
      if (!T) return z;
      const t = T.t;
      if (T.type === "open")
        Object.assign(z, {
          slab: t < 1,
          center: io(seg(t, 0.1, 0.62)),
          grow: Math.pow(seg(t, 0.38, 0.95), 1.7),
          others: 1 - seg(t, 0.16, 0.45),
          pic: 1 - seg(t, 0.58, 0.8),
          grain: seg(t, 0.56, 0.8),
          mix: seg(t, 0.95, 1.9),
          panel: out(seg(t, 0.84, 1.5)),
          obj: out(seg(t, 0.9, 1.7)),
          form: seg(t, 0.9, 2),
          text: io(seg(t, 0.98, 1.45)),
          cap: 1 - seg(t, 0.12, 0.55),
        });
      if (T.type === "back") {
        const g = seg(t, 0.62, 1.3);
        Object.assign(z, {
          slab: t > 0.62,
          y: 1 - io(seg(t, 0.02, 0.72)),
          text: 1 - seg(t, 0.12, 0.6),
          panel: 1 - io(seg(t, 0.3, 0.8)),
          obj: 1 - io(seg(t, 0.3, 0.85)),
          form: 1 - seg(t, 0.3, 0.9),
          mix: 1 - seg(t, 0.4, 0.95),
          grow: Math.pow(1 - g, 2.2),
          pic: seg(t, 0.95, 1.2),
          grain: 1 - seg(t, 0.95, 1.22),
          center: 1 - io(seg(t, 1.02, 1.62)),
          others: seg(t, 1.2, 1.65),
          cap: seg(t, 1.3, 1.5),
        });
      }
      if (T.type === "slide") {
        const k = io(seg(t, 0, 0.7));
        const right = T.to === "about";
        z.off[T.from] = (right ? -1 : 1) * k;
        z.off[T.to] = (right ? 1 : -1) * (1 - k);
        if (T.from === "project" || T.to === "project")
          Object.assign(z, {
            center: 1,
            grow: 1,
            slab: false,
            others: 0,
            pic: 0,
            grain: 1,
            mix: 1,
            panel: 1,
            obj: 1,
            form: T.to === "project" ? seg(t, 0.1, 0.75) : 1,
            text: 1,
          });
      }
      if (T.type === "swap") {
        const a = 1 - io(seg(t, 0, 0.42)),
          late = t > 0.45;
        Object.assign(z, {
          swapUp: late ? 0 : 1 - a,
          text: late ? io(seg(t, 0.8, 1.25)) : a,
          grain: late ? seg(t, 0.46, 0.9) : 0,
          mix: late ? seg(t, 0.4, 1.5) : 1,
          panel: late ? out(seg(t, 0.6, 1.3)) : 1,
          obj: late ? out(seg(t, 0.7, 1.5)) : 1,
          form: late ? seg(t, 0.7, 1.8) : 1,
        });
      }
      return z;
    }

    let sheetY = 0;
    let sheetV = "";
    function sheetBend(
      dt: number,
      z: ReturnType<typeof beats>,
      v: "work" | "project" | "about",
      T: typeof S.tl
    ) {
      const y = v === "work" ? 0 : S.scroll[v];
      const moved =
        !still && v === sheetV && !T && dt > 0 ? (y - sheetY) / dt / vh : 0;
      sheetY = y;
      sheetV = v;
      let a = v === "work" ? 0 : 1;
      if (T && (T.type === "open" || T.type === "back")) a = z.text;
      if (T && T.type === "slide") {
        const o = Math.abs(z.off[T.to]);
        a =
          T.to === "work"
            ? 1 - Math.abs(z.off[T.from])
            : T.from === "work"
              ? 1 - o
              : Math.abs(1 - 2 * o);
      }
      bendBy(moved, a, dt);
    }

    const conH = $<SVGPathElement>("#conH"),
      conV = $<SVGPathElement>("#conV"),
      sn = $<SVGPathElement>("#snake"),
      dot = $<SVGCircleElement>("#tipDot"),
      fade = $<SVGLinearGradientElement>("#fade");
    let conFront = -1;
    let linesOff = false;

    function lines(z: { off: Record<string, number> }, I: number) {
      const s = slabs.find((x) => x.i === S.front);
      const readyFlag = I > 2.9 && S.view === "work" && !S.tl;
      if (conFront !== S.front) {
        conFront = S.front;
        S.con = 0;
      }
      S.con = readyFlag
        ? Math.min(1, S.con + S.dt / 0.42)
        : Math.max(0, S.con - S.dt / 0.15);
      if (S.con > 0.001 && s && z.off.work === 0 && box.cap) {
        P.set(118, 0, 17).applyMatrix4(s.m.matrixWorld).project(cam);
        const x = ((P.x + 1) / 2) * vw + 2;
        const y = ((1 - P.y) / 2) * vh;
        const k = out(S.con);
        const cx = phone ? Math.min(x + 26 * u, vw - 14) : x0 + 470 * u;
        const end = box.cap.y + (phone ? 14 : box.cap.h * 0.62);
        const h = Math.abs(cx - x);
        const all = h + Math.max(0, end - y);
        const d = all * k;
        conH.setAttribute(
          "d",
          `M${x.toFixed(1)} ${y.toFixed(1)}H${(x + Math.min(h, d)).toFixed(1)}`
        );
        conH.style.opacity = "0.75";
        const vy = y + Math.max(0, d - h);
        conV.setAttribute(
          "d",
          d > h ? `M${cx.toFixed(1)} ${y.toFixed(1)}V${vy.toFixed(1)}` : "M0 0"
        );
        fade.setAttribute("y1", String(y));
        fade.setAttribute("y2", String(Math.max(y + 1, end)));
      } else {
        conH.setAttribute("d", "M0 0");
        conV.setAttribute("d", "M0 0");
      }

      if (I >= 2.45 || still) {
        if (!linesOff) {
          sn.style.display = dot.style.display = "none";
          linesOff = true;
        }
        return;
      }
      const L = snake.len || 100;
      const head =
        I < 0.8
          ? (snake.first || 100) * shown
          : lerp(snake.first || 100, L, io(seg(I, 0.8, 2.05)));
      const tail = lerp(0, L - (snake.rect || 0), io(seg(I, 0.72, 1.75)));
      const p = sn.getPointAtLength(Math.min(L, Math.max(0, head)));
      const off =
        2.3 * (1 - out(seg(I, 0.8, 2.5))) * step * io(seg(I, 1.15, 1.5)) || 0;
      p.y += off;
      sn.setAttribute("transform", `translate(0 ${off.toFixed(1)})`);
      sn.style.strokeDasharray = `0 ${tail.toFixed(1)} ${Math.max(0, head - tail).toFixed(1)} ${L}`;
      sn.style.opacity = dot.style.opacity = String(1 - seg(I, 2.05, 2.4));
      dot.setAttribute("cx", String(p.x));
      dot.setAttribute("cy", String(p.y));
      if (I > 2) dot.style.opacity = "0";
      const f = 1 - seg(I, 0.35, 0.75);
      el.pct.style.transform = `translate(${(p.x - 14).toFixed(1)}px,${(p.y - 26).toFixed(1)}px) skewX(${(-20 * (1 - f)).toFixed(2)}deg)`;
      el.pct.style.opacity = String(f);
      const txt = Math.round(shown * 100) + "%";
      if (el.pct.textContent !== txt) el.pct.textContent = txt;
    }

    function work(dt: number, z: ReturnType<typeof beats>, I: number, bright: number) {
      const climb = I < 9 ? -2.3 * (1 - out(seg(I, 0.8, 2.5))) : 0;
      const pos = S.scroll.work / step + climb;
      const open = z.center > 0 || z.grow > 0;
      S.front = clamp(Math.round(S.scroll.work / step), 0, N - 1);
      const h = drag && drag.far > 4 ? null : ptr.inside ? pick(ptr.x, ptr.y) : null;
      canvas.style.cursor = h ? "pointer" : "";
      S.hover = h ? h.i : -99;
      G.work.rotation.y = ptr.tx * 0.07 * (1 - z.center);
      G.work.rotation.x = ptr.ty * 0.05 * (1 - z.center);
      const cover = Math.max(vw / 236, vh / 241) * 1.5;

      for (const s of slabs) {
        const d = s.i - pos;
        const a = -d * 0.46;
        const me = open && s === S.opened;
        const m = s.m;
        m.visible = Math.abs(d) < 3.6 || me;
        if (!m.visible) continue;
        const far = -360 * slabW * (Math.sqrt(d * d + 0.3) - Math.sqrt(0.3));
        const deep = 1 - far / cam.position.z;
        m.position.set(
          (axis.x + Math.sin(a) * axis.r * 1.05) * deep,
          (axis.y - d * step) * deep,
          far
        );
        m.rotation.set(d * 0.05, a * 0.82 - 0.13, -d * 0.065);
        let sc = slabW,
          al = 1;
        if (me) {
          m.position.lerp(P.set(0, 0, 0), z.center);
          m.rotation.set(
            m.rotation.x * (1 - z.center),
            m.rotation.y * (1 - z.center) + 0.16 * Math.sin(z.center * Math.PI),
            m.rotation.z * (1 - z.center)
          );
          sc = slabW * Math.exp(Math.log(cover / slabW) * z.grow);
          s.u.uPic.value = z.pic;
          m.visible = z.slab;
          m.renderOrder = 7;
          S.rect = { x: m.position.x, y: m.position.y, w: 118 * sc, h: 120 * sc };
        } else {
          al = z.others;
          s.u.uPic.value = 1;
          m.renderOrder = 0;
          if (al <= 0) {
            m.visible = false;
            continue;
          }
        }
        if (phone && !me && box.cap)
          al *=
            1 -
            0.92 *
              io(
                seg(
                  vh / 2 - (axis.y - d * step),
                  box.cap.y - 110 * u,
                  box.cap.y + 10 * u
                )
              );
        m.scale.setScalar(sc);
        s.hov = lerp(s.hov, S.hover === s.i ? 1 : 0, 1 - Math.exp(-dt / 0.12));
        s.u.uHover.value = s.hov;
        s.u.uA.value = al;
        s.u.uLit.value = bright * lerp(1, 0.8, clamp(Math.abs(d)));
        s.u.uSweep.value =
          -1.1 + d * 1.7 + ptr.tx * 0.9 + (me ? z.grow * 2 : 0);
        (s.h.material as THREE.ShaderMaterial).uniforms.uA.value =
          al * bright * (1 + s.hov) * (me ? 1 - z.grow : 1);
      }

      const f = pos - Math.round(pos);
      glint.position.set(
        axis.x + (f * 150 + 40) * slabW,
        axis.y + (120 + f * 225) * slabW,
        40
      );
      glint.rotation.z = 0.12 + f * 0.5;
      (glint.material as THREE.ShaderMaterial).uniforms.uA.value =
        bright *
        z.others *
        (0.1 + 0.6 * Math.abs(f) + 0.9 * Math.sin(seg(I, 0.9, 2.5) * Math.PI));

      const c = S.cap;
      const readyCap =
        I > 2.35 && !(S.tl && S.tl.type === "back" && S.tl.t < 1.3);
      const want = S.front;
      if (c.i !== want && readyCap) {
        c.t += dt;
        if (c.i < 0 || c.t > 0.1) c.k = Math.max(0, c.k - dt / 0.2);
        if (c.k <= 0) {
          if (c.i < 0 || c.t > 0.4) {
            c.i = want;
            c.t = 0;
            const p = PROJECTS[want];
            $("#capMeta").textContent = `${pad(want + 1)} / ${p.kind} / ${p.year}`;
            $("#capTitle").textContent = p.title;
            $("#capText").textContent = p.text;
            el.cap.href = "#/work/" + p.slug;
            box.cap = {
              x: el.cap.offsetLeft,
              y: el.cap.offsetTop,
              w: el.cap.offsetWidth,
              h: el.cap.offsetHeight,
            };
          }
        }
      } else if (readyCap) {
        c.t = 0;
        c.k = Math.min(1, c.k + dt / (I < 4 ? 0.6 : 0.34));
      }
      const k = (c.i === want ? out(c.k) : c.k * c.k) * z.cap;
      const q = 1 - k;
      const shiftVal =
        S.opened && open && S.tl && S.tl.type === "open" ? z.center * -axis.x : 0;
      style(el.cap, "opacity", k.toFixed(3));
      style(
        el.cap,
        "transform",
        q > 0.001 || shiftVal
          ? `translate3d(${shiftVal.toFixed(1)}px,0,0) skewX(${(-13 * q).toFixed(2)}deg) scaleX(${(1 + 0.2 * q).toFixed(4)})`
          : "none"
      );
      style(el.cap, "visibility", k < 0.01 ? "hidden" : "visible");
    }

    function project(dt: number, z: ReturnType<typeof beats>) {
      const T = S.tl;
      const y =
        (T && T.from === "project" ? T.y : S.scroll.project) * z.y +
        z.swapUp * vh * 0.7;
      const gone = clamp(y / (vh * 0.85));
      const g = (grains.material as THREE.ShaderMaterial).uniforms;
      style(flow.project, "transform", `translate3d(0,${(-y).toFixed(2)}px,0)`);
      const fullBox = { x: 0, y: 0, w: vw / 2, h: vh / 2 };
      const r =
        S.rect && T && (T.type === "open" || T.type === "back") && z.slab
          ? {
              x: S.rect.x,
              y: S.rect.y,
              w: Math.min(S.rect.w, fullBox.w),
              h: Math.min(S.rect.h, fullBox.h),
            }
          : fullBox;
      g.uBox.value.set(r.x, r.y + gone * vh * 0.12, r.w, r.h);
      const cov = (ar: number): [number, number] => {
        const wRatio = r.w / Math.max(r.h, 1);
        return wRatio > ar ? [1, ar / wRatio] : [wRatio / ar, 1];
      };
      g.uCoverA.value.set(...cov(0.98));
      g.uCoverB.value.set(...cov(16 / 9));
      g.uMix.value = z.mix;
      g.uAlpha.value = z.grain * (1 - gone) * (phone ? 0.62 : 0.95);
      g.uLoose.value = 1;
      g.uSize.value = phone
        ? 0.95
        : clamp(Math.sqrt((vw * vh) / 1.2e6), 0.85, 1.5) * 1.13;
      g.uTilt.value.set(ptr.tx * -0.5, ptr.ty * 0.5);
      grains.visible = g.uAlpha.value > 0.005;

      if (box.panel) {
        const b = box.panel;
        const down = (1 - z.panel) * vh * 0.75;
        const side = (1 - z.panel) * -60 * u;
        const pu = (panel.material as THREE.ShaderMaterial).uniforms;
        panel.position.set(
          b.x + b.w / 2 - vw / 2 + side,
          vh / 2 - b.y - b.h / 2 + y - down,
          0
        );
        panel.rotation.set(
          (1 - z.panel) * 0.5 - ptr.ty * 0.025,
          ptr.tx * 0.035,
          (1 - z.panel) * -0.06
        );
        panel.visible = z.panel > 0.001 && y < b.y + b.h + 80;
        pu.uA.value = clamp(z.panel * 3);
        pu.uSweep.value = ((S.t * 0.16) % 3.4) - 1.7 + (1 - z.panel) * 1.5;
        style(
          el.panel,
          "transform",
          `translate3d(${side.toFixed(1)}px,${down.toFixed(1)}px,0) skewX(${(-10 * (1 - z.text)).toFixed(2)}deg)`
        );
        style(el.panel, "opacity", z.text.toFixed(3));
      }

      if (box.obj && object.data) {
        const o = box.obj;
        const D = object.data;
        const k = Math.min(o.w / D.w, o.h / D.h) * 0.97;
        const n = object.group;
        n.position.set(
          o.x + o.w / 2 - vw / 2 + (1 - z.obj) * vw * 0.28,
          vh / 2 - o.y - o.h / 2 + y - (1 - z.obj) * vh * 0.5,
          0
        );
        n.scale.setScalar(k);
        n.rotation.set(
          ptr.ty * 0.12,
          Math.sin(S.t * 0.42) * 0.3 + ptr.tx * 0.22 + (1 - z.obj) * 1.3,
          0
        );
        n.visible = z.obj > 0.001 && y < o.y + o.h + 60;
        object.u.uForm.value = z.form;
        object.u.uAlpha.value = clamp(z.obj * 2);
        object.u.uSize.value = phone ? 1.25 : clamp(u, 0.9, 1.4) * 1.3;
      }

      const place = (
        s: { m: THREE.Mesh; u: Record<string, THREE.IUniform> },
        q: { x: number; y: number; w: number; h: number },
        a: number
      ) => {
        const top = q.y - y;
        s.m.visible = top < vh * 1.25 && top + q.h > -vh * 0.3 && a > 0.01;
        s.u.uBox.value.set(
          q.x + q.w / 2 - vw / 2,
          vh / 2 - top - q.h / 2,
          q.w,
          q.h
        );
        s.u.uA.value = a;
        return s.m.visible;
      };
      if (box.reel && place(reel, box.reel, z.text)) {
        const t = playReel(reel, shots.project, 1.7, box.reel, still ? 0 : S.t);
        const sec = (n: number) => `00:${pad(Math.floor(n))}`;
        const str = `${sec(t)} / ${sec(shots.project.length * 1.7)}`;
        reel.u.uSnow.value = 0.55;
        if (S.clock !== str) $("#reelTime").textContent = S.clock = str;
      }
      if (box.stills) {
        stills.forEach((s, i) => {
          const q = box.stills![i];
          if (!q || !s.r || !place(s, q, z.text)) return;
          const over =
            ptr.inside &&
            ptr.x > q.x &&
            ptr.x < q.x + q.w &&
            ptr.y > q.y - y &&
            ptr.y < q.y - y + q.h;
          s.hov = lerp(s.hov, over ? 1 : 0, 1 - Math.exp(-dt / 0.18));
          s.u.uHover.value = s.hov;
          const [rx, ry, rw, rh] = s.r;
          const ar = 16 / 9;
          const wa = q.w / Math.max(q.h, 1);
          const zf = 1 - 0.07 * s.hov;
          const sw = Math.min(1, wa / ar) * zf;
          const sh = Math.min(1, ar / wa) * zf;
          s.u.uRect.value.set(
            rx + ((1 - sw) / 2) * rw,
            ry + ((1 - sh) / 2) * rh,
            sw * rw,
            sh * rh
          );
        });
      }
      layLines(bends.project, y, z.text, vw, vh);
    }

    function about() {
      const T = S.tl;
      const y = T && T.from === "about" ? T.y : S.scroll.about;
      const q = box.aReel;
      style(flow.about, "transform", `translate3d(0,${(-y).toFixed(2)}px,0)`);
      if (q) {
        const top = q.y - y;
        aReel.m.visible = top + q.h > -vh * 0.3;
        aReel.u.uBox.value.set(
          q.x + q.w / 2 - vw / 2,
          vh / 2 - top - q.h / 2,
          q.w,
          q.h
        );
        aReel.u.uSnow.value = 0.4;
        if (aReel.m.visible)
          playReel(aReel, shots.about, 1.3, q, still ? 0 : S.t);
        const k = io(seg(y, 0, vh * 0.8));
        const c = crystal.group;
        if (crystal.data) {
          const big = Math.min(q.h * 0.43, vw * 0.5);
          const small = (phone ? 44 : 96) * u;
          c.position.set(
            lerp(
              0,
              (phone ? vw - 50 * u : x0 + 1270 * u) - vw / 2,
              k
            ),
            lerp(vh / 2 - q.y - q.h / 2, phone ? vh / 2 - 118 : vh * 0.24, k),
            60
          );
          const size = lerp(big, small, k);
          c.scale.setScalar((size * 2) / crystal.data.h);
          c.rotation.set(
            ptr.ty * 0.14,
            Math.sin(S.t * 0.42 + (y / vh) * 3.2) * 0.5 + ptr.tx * 0.22,
            Math.sin((y / vh) * 1.6) * 0.3
          );
          crystal.u.uSize.value = clamp(size / 190, 0.55, 1.5);
        }
      }
      layLines(bends.about, y, 1, vw, vh);
    }

    function frame(dt: number) {
      S.t += dt;
      timeU.value = !still ? S.t : 40;
      if (S.intro >= 0 && S.intro < 9) S.intro = still ? 9 : S.intro + dt;
      if (S.tl) {
        S.tl.t += dt;
        if (S.tl.type === "swap" && S.nextFill != null && S.tl.t > 0.45) {
          fill(S.nextFill);
          S.nextFill = null;
          S.scroll.project = 0;
          S.tl.y = 0;
          relayout();
        }
        if (S.tl.t >= S.tl.dur) {
          if (S.nextFill != null) {
            fill(S.nextFill);
            S.nextFill = null;
            relayout();
          }
          const was = S.tl.type;
          S.tl = null;
          if (was === "swap" || was === "open") S.scroll.project = 0;
          showViews();
          if (queued) {
            queued = false;
            go();
          }
        }
      }
      const z = beats();
      const v = S.view;
      const T = S.tl;
      if (!T)
        S.scroll[v] = still
          ? goal
          : lerp(S.scroll[v], goal, 1 - Math.exp(-dt / TAU));
      if (!T && Math.abs(S.scroll[v] - goal) < 0.02) S.scroll[v] = goal;

      const aim = free() || v !== "work";
      ptr.tx = lerp(
        ptr.tx,
        ptr.inside && aim ? (ptr.x / vw) * 2 - 1 : 0,
        1 - Math.exp(-dt / 0.22)
      );
      ptr.ty = lerp(
        ptr.ty,
        ptr.inside && aim ? (ptr.y / vh) * 2 - 1 : 0,
        1 - Math.exp(-dt / 0.22)
      );
      if (!still && (G.project.visible || G.about.visible))
        air.step(
          dt,
          ptr.inside ? ptr.x - vw / 2 : null,
          vh / 2 - ptr.y,
          (phone ? 38 : 44) * clamp(u, 0.85, 1.4)
        );
      (dust.material as THREE.ShaderMaterial).uniforms.uShift.value.set(
        ptr.tx * -0.012,
        ptr.ty * 0.012 + (S.scroll[v] / vh) * 0.12
      );
      const I = S.intro < 0 ? 0 : S.intro;
      const bright = io(seg(I, 0.85, 1.95));
      (dust.material as THREE.ShaderMaterial).uniforms.uA.value = bright;
      for (const k of ["work", "project", "about"] as const) {
        G[k].position.x = (z.off[k] || 0) * vw;
        style(
          el[k],
          "transform",
          z.off[k] ? `translate3d(${(z.off[k] * vw).toFixed(1)}px,0,0)` : "none"
        );
      }
      sheetBend(dt, z, v, T);
      if (G.work.visible) work(dt, z, I, bright);
      if (G.project.visible) project(dt, z);
      if (G.about.visible) about();
      lines(z, I);
      renderer.render(scene, cam);
    }

    let last = 0,
      slow = 0,
      ticks = 0,
      ready = false,
      disposed = false,
      rafId = 0;

    function tick(dt: number) {
      S.dt = dt;
      if (S.intro < 0) {
        shown = Math.min(
          (done / totalKeys) * (ready ? 1 : 0.97),
          shown + dt * 0.85
        );
        if (ready && shown >= 1) S.intro = 0;
      }
      if (ready) frame(dt);
      else lines({ off: { work: 1 } }, 0);
      if (S.intro > 2.35 && document.body.classList.contains("loading"))
        document.body.classList.remove("loading");
      style(
        el.nav,
        "opacity",
        (S.intro > 8.9 ? 1 : seg(S.intro, 2.35, 2.95)).toFixed(2)
      );
    }

    function loop(now: number) {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const raw = (now - last) / 1000;
      last = now;
      tick(Math.min(raw, 0.05));
      if (S.intro > 4 && raw < 0.2) {
        slow += raw > 0.024 ? 1 : 0;
        if (++ticks === 90) {
          if (slow > 26 && ratio > 0.8) {
            ratio = Math.max(0.8, ratio * 0.84);
            renderer.setPixelRatio(ratio);
            renderer.setSize(vw, vh, false);
            pixelU.value = ratio * clamp(u, 0.85, 1.4);
          }
          slow = ticks = 0;
        }
      }
    }

    function sketch() {
      sn.setAttribute("d", `M${vw * 0.39} ${vh / 2}H${vw * 0.61}`);
      snake.len = snake.first = vw * 0.22;
      snake.rect = 0;
    }

    let rs: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(rs);
      rs = setTimeout(() => {
        if (!ready || disposed) return;
        const k = pageH[S.view] ? S.scroll[S.view] / pageH[S.view] : 0;
        layout();
        S.scroll[S.view] = k * pageH[S.view];
        setHeight(S.view, S.scroll[S.view]);
        navState(true);
      }, 120);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointerdown", onCanvasDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("hashchange", go);
    window.addEventListener("resize", onResize);
    el.bar.addEventListener("pointerdown", onBarPointerDown);

    const launchBtn = $<HTMLAnchorElement>("#launchCopilotLink");
    const onLaunchClick = (e: Event) => {
      e.preventDefault();
      const prompt = launchBtn.dataset.prompt || PROJECTS[0].copilotPrompt;
      routerRef.current.push(`/copilot?prompt=${encodeURIComponent(prompt)}`);
    };
    launchBtn?.addEventListener("click", onLaunchClick);

    const navCopilot = $<HTMLAnchorElement>("[data-nav='copilot']");
    const onNavCopilot = (e: Event) => {
      e.preventDefault();
      routerRef.current.push("/copilot");
    };
    navCopilot?.addEventListener("click", onNavCopilot);

    const aboutCopilot = $<HTMLAnchorElement>("#aboutCopilotLink");
    aboutCopilot?.addEventListener("click", onNavCopilot);

    async function start() {
      history.scrollRestoration = "manual";
      canvas.style.opacity = "0";
      S.dt = 0;
      vw = window.innerWidth;
      vh = window.innerHeight;
      sketch();
      rafId = requestAnimationFrame((t) => {
        last = t;
        loop(t);
      });
      const bitmaps = await generateAllProjectBitmaps();
      if (disposed) return;
      Object.assign(img, bitmaps);
      const keys = Object.keys(bitmaps);
      totalKeys = keys.length;
      done = totalKeys;
      await document.fonts.ready;
      if (disposed) return;

      build();
      await pause();
      if (disposed) return;
      for (const p of PROJECTS) {
        bodies.push(
          readObject(
            img[p.object.sheet],
            p.object,
            window.innerWidth < 820 ? 16000 : p.object.sheet === "emblem" ? 30000 : 24000
          )
        );
        await pause();
        if (disposed) return;
      }
      crystal.set(
        readObject(
          img.objects,
          CRYSTAL,
          window.innerWidth < 820 ? 9000 : 20000
        ),
        sheet("objects")
      );
      const [v, i] = route();
      fill(i);
      S.view = v;
      $("#capTitle").textContent = PROJECTS[0].title;
      layout();
      setHeight(v, 0);
      navState(true);
      G.work.visible = G.project.visible = G.about.visible = true;
      renderer.compile(scene, cam);
      air.step(1 / 60, 0, 0, 40);
      air.step(1 / 60, 9, 0, 40);
      air.wipe();
      for (const k of keys) {
        renderer.initTexture(sheet(k));
        await pause();
        if (disposed) return;
      }
      for (let n = 0; n < N; n++) {
        object.set(bodies[n], sheet(PROJECTS[n].object.sheet));
        S.scroll.project = 0;
        frame(0);
        await pause();
        if (disposed) return;
      }
      object.set(bodies[i], sheet(PROJECTS[i].object.sheet));
      frame(0);
      if (v !== "work") {
        S.view = v;
        S.intro = 9;
        shown = 1;
      }
      showViews();
      frame(0);
      canvas.style.opacity = "";
      ready = true;
      if (
        vw !== document.documentElement.clientWidth ||
        vh !== window.innerHeight
      )
        window.dispatchEvent(new Event("resize"));
    }

    start().catch(() => {
      const p = PROJECTS[0];
      $("#capMeta").textContent = `01 / ${p.kind} / ${p.year}`;
      $("#capTitle").textContent = p.title;
      $("#capText").textContent = p.text;
      el.nav.style.opacity = "1";
      document.body.classList.remove("loading");
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rs);
      clearTimeout(barT);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onCanvasDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("hashchange", go);
      window.removeEventListener("resize", onResize);
      el.bar.removeEventListener("pointerdown", onBarPointerDown);
      launchBtn?.removeEventListener("click", onLaunchClick);
      navCopilot?.removeEventListener("click", onNavCopilot);
      aboutCopilot?.removeEventListener("click", onNavCopilot);
      document.body.classList.remove("rimholt-mode", "loading", "phone", "tablet");
      window.scrollTo(0, 0);
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={rootRef}>
      <div id="spacer" aria-hidden="true" />
      <canvas id="gl" aria-hidden="true" />
      <svg id="lines" aria-hidden="true">
        <defs>
          <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#DBE7F0" stopOpacity=".75" />
            <stop offset="1" stopColor="#DBE7F0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="tip">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".25" stopColor="#DBE7F0" stopOpacity=".6" />
            <stop offset="1" stopColor="#DBE7F0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path id="conH" />
        <path id="conV" stroke="url(#fade)" />
        <path id="snake" />
        <circle id="tipDot" r="11" fill="url(#tip)" />
      </svg>
      <div id="pct" aria-hidden="true">
        0%
      </div>

      <header id="nav">
        <a className="logo" href="#/" aria-label="Spend It Right, all modules">
          en_core
        </a>
        <nav aria-label="Main">
          <i id="pill" />
          <a href="#/" data-nav="work">
            System
          </a>
          <a href="#/about" data-nav="about">
            Proof
          </a>
          <a href="/copilot" data-nav="copilot">
            Co-pilot
          </a>
        </nav>
      </header>

      <main>
        <section id="work" className="view" aria-label="System">
          <a id="caption" href="#/work/sunscreen-launch">
            <span className="mono" id="capMeta" />
            <span className="capRow">
              <h1 id="capTitle" />
              <span id="capText" />
            </span>
          </a>
        </section>

        <section id="project" className="view" aria-label="Module" hidden>
          <div className="flow" id="projectFlow">
            <div className="hero">
              <a className="back mono b" href="#/">
                &larr; All modules
              </a>
              <div className="panel" id="panelBox">
                <div className="row mono">
                  <span id="pMeta" />
                  <span id="pYear" />
                </div>
                <h2 id="pTitle" />
                <p id="pText" />
                <i className="rule" />
                <dl>
                  <div>
                    <dt className="mono">Engine</dt>
                    <dd id="pClient" />
                  </div>
                  <div>
                    <dt className="mono">Role</dt>
                    <dd id="pDisc" />
                  </div>
                  <div>
                    <dt className="mono">Signal</dt>
                    <dd id="pDur" />
                  </div>
                </dl>
              </div>
              <div className="objBox" id="objBox" />
            </div>
            <div className="over">
              <h3 className="b" id="pLead" />
              <p className="b" id="pBody" />
            </div>
            <div className="reel" id="reelBox">
              <span className="mono" id="reelNo" />
              <span className="mono" id="reelTime" />
            </div>
            <p className="mono b stillsLabel">Signal diagnostics</p>
            <div className="stills">
              <div className="still" />
              <div className="still" />
              <div className="still" />
            </div>
            <a
              className="next"
              id="launchCopilotLink"
              href="/copilot"
              style={{ paddingBottom: "40px" }}
            >
              <span className="mono b">Open interactive workspace</span>
              <strong className="b">Launch Co-pilot &rarr;</strong>
            </a>
            <a className="next" id="nextLink" href="#/" style={{ marginTop: "40px" }}>
              <span className="mono b">Up next</span>
              <strong className="b" id="nextTitle" />
            </a>
          </div>
        </section>

        <section id="about" className="view" aria-label="Proof" hidden>
          <div className="flow" id="aboutFlow">
            <div className="reel aReel" id="aReelBox" />
            <h2 className="big b">Spend it right.</h2>
            <p className="sub b">
              An AI-native creator campaign co-pilot built for ENCODE 2027 &times; Live2.ai.
            </p>
            <div className="rows">
              <div>
                <h3 className="b">+289.12% real views lift.</h3>
                <p className="b">
                  Tested chronologically on 470 future posts from 80 anonymized public creators, our
                  quantile picks deliver 5.91M real test views vs 1.52M for most-followed creators on
                  the same ₹10,00,000 budget.
                </p>
              </div>
              <div>
                <h3 className="b">Models, not guesses.</h3>
                <p className="b">
                  Six trained GradientBoosting quantile models beat recent-5-post averages across all
                  four follower tiers with 88.94% coverage inside the predicted p10–p90 interval.
                </p>
              </div>
              <div>
                <h3 className="b">Zero hallucinated numbers.</h3>
                <p className="b">
                  Gemini parses messy campaign goals and pushbacks, while every rupee, view range,
                  and conflict cap comes strictly from trained ML outputs and [Simulated] rate cards.
                </p>
              </div>
            </div>
            <a className="mail b" id="aboutCopilotLink" href="/copilot">
              Open Campaign Co-pilot &rarr;
            </a>
          </div>
        </section>
      </main>
      <div id="bar" aria-hidden="true">
        <i />
      </div>
    </div>
  );
}
