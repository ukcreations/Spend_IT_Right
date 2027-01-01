"use client";

/**
 * Generates high-resolution procedural ImageBitmaps locally for the Rimholt-style
 * WebGL scene using Spend It Right ("en_core") campaign & ML visual motifs.
 * Zero external CDN dependencies, zero CORS failures.
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function drawMainScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: number
) {
  // Deep cold abyss backdrop
  const bg = ctx.createRadialGradient(w * 0.55, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.72);
  const palettes = [
    ["#0c2740", "#05101c", "#020509"],
    ["#0b2c3d", "#05131e", "#020509"],
    ["#122646", "#071122", "#020509"],
    ["#0d2a38", "#041118", "#020509"],
    ["#192742", "#070f1d", "#020509"],
    ["#0f2b45", "#05111e", "#020509"],
  ];
  const pal = palettes[variant % palettes.length];
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(0.55, pal[1]);
  bg.addColorStop(1, pal[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizon grid
  ctx.strokeStyle = "rgba(169, 190, 208, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Luminous atmospheric rings / quantile wave curves
  for (let band = 0; band < 5; band++) {
    ctx.beginPath();
    const baseY = h * (0.28 + band * 0.11);
    for (let x = 0; x <= w; x += 16) {
      const t = x / w;
      const amp = (45 + band * 14) * Math.sin(t * Math.PI);
      const y =
        baseY +
        Math.sin(t * (4 + variant * 0.7) + band * 0.9) * amp +
        Math.cos(t * 9 - band) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      band === 2
        ? "rgba(219, 231, 240, 0.72)"
        : "rgba(136, 162, 184, 0.28)";
    ctx.lineWidth = band === 2 ? 2.5 : 1.2;
    ctx.stroke();
  }

  // Focal telemetry ring / prism shard
  const cx = w * (0.38 + (variant % 3) * 0.12);
  const cy = h * 0.48;
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 240);
  glow.addColorStop(0, "rgba(219, 231, 240, 0.55)");
  glow.addColorStop(0.35, "rgba(120, 175, 225, 0.22)");
  glow.addColorStop(1, "rgba(3, 6, 10, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  // Geometric data nodes
  ctx.fillStyle = "rgba(238, 244, 248, 0.85)";
  for (let i = 0; i < 24; i++) {
    const px = ((i * 173 + variant * 97) % (w - 160)) + 80;
    const py = ((i * 109 + variant * 53) % (h - 140)) + 70;
    const r = i % 5 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm amber signal accent (Spend It Right telemetry marker)
  ctx.strokeStyle = "rgba(229, 134, 90, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 88 + variant * 8, 0.2, Math.PI * 1.45);
  ctx.stroke();
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  idx: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  drawMainScene(ctx, w, h, idx);
  ctx.restore();
}

/**
 * Draws bright ice-white silhouettes on pure #000000 so Ice.readObject()
 * extracts crisp volumetric 3D particle bodies.
 */
function drawObjectSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  kind: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createRadialGradient(0, -size * 0.12, size * 0.05, 0, 0, size * 0.65);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.65, "#9ec4e6");
  grad.addColorStop(1, "#35587a");
  ctx.fillStyle = grad;

  if (kind === 0) {
    // Sun / Horizon Shield (Sunscreen Launch)
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-size * 0.035, -size * 0.52, size * 0.07, size * 0.13);
      ctx.restore();
    }
  } else if (kind === 1) {
    // Rising Momentum Wave / Arrow (Trend Scout)
    ctx.beginPath();
    ctx.moveTo(-size * 0.42, size * 0.28);
    ctx.quadraticCurveTo(-size * 0.1, size * 0.22, size * 0.05, -size * 0.05);
    ctx.lineTo(size * 0.34, -size * 0.36);
    ctx.lineTo(size * 0.42, -size * 0.1);
    ctx.lineTo(size * 0.22, -size * 0.15);
    ctx.quadraticCurveTo(0, size * 0.32, -size * 0.42, size * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 2) {
    // Quantile Distribution Columns (Influencer Intel)
    const heights = [0.28, 0.56, 0.84, 0.62, 0.34];
    const bw = size * 0.12;
    heights.forEach((hf, idx) => {
      const bx = (idx - 2) * size * 0.17 - bw / 2;
      const bh = size * hf;
      ctx.fillRect(bx, size * 0.38 - bh, bw, bh);
    });
  } else if (kind === 3) {
    // Audit Shield (Campaign Auditor)
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.46);
    ctx.lineTo(size * 0.38, -size * 0.28);
    ctx.quadraticCurveTo(size * 0.36, size * 0.22, 0, size * 0.48);
    ctx.quadraticCurveTo(-size * 0.36, size * 0.22, -size * 0.38, -size * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 4) {
    // Intersecting Orbit Rings (Conflict Engine)
    ctx.lineWidth = size * 0.09;
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.44, size * 0.2, 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.44, size * 0.2, -0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Faceted Crystal Octahedron (Pushback Co-pilot & Studio Crystal)
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.48);
    ctx.lineTo(size * 0.34, -size * 0.06);
    ctx.lineTo(size * 0.2, size * 0.44);
    ctx.lineTo(-size * 0.2, size * 0.44);
    ctx.lineTo(-size * 0.34, -size * 0.06);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export async function generateAllProjectBitmaps(): Promise<Record<string, ImageBitmap>> {
  const out: Record<string, ImageBitmap> = {};

  for (let i = 1; i <= 6; i++) {
    const [c, ctx] = makeCanvas(1024, 576);
    drawMainScene(ctx, 1024, 576, i - 1);
    out[`main-${i}`] = await createImageBitmap(c);
  }

  for (const [sheetKey, offset] of [
    ["stills-a", 0],
    ["stills-b", 9],
  ] as const) {
    const [c, ctx] = makeCanvas(1536, 864);
    const cw = 1536 / 3;
    const ch = 864 / 3;
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        drawCell(ctx, col * cw, r * ch, cw, ch, offset + r * 3 + col);
      }
    }
    out[sheetKey] = await createImageBitmap(c);
  }

  // Primary emblem silhouette on black
  {
    const [c, ctx] = makeCanvas(640, 640);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 640, 640);
    drawObjectSilhouette(ctx, 320, 320, 440, 0);
    out["emblem"] = await createImageBitmap(c);
  }

  // 3x2 objects sprite sheet on black
  {
    const [c, ctx] = makeCanvas(1536, 1024);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 1536, 1024);
    const cw = 1536 / 3;
    const ch = 1024 / 2;
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 3; col++) {
        const idx = r * 3 + col;
        drawObjectSilhouette(ctx, col * cw + cw / 2, r * ch + ch / 2, 340, idx === 0 ? 1 : idx);
      }
    }
    out["objects"] = await createImageBitmap(c);
  }

  return out;
}
