function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRidgeLine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  points: readonly [number, number][],
  fill: string | CanvasGradient,
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (const [nx, ny] of points) {
    ctx.lineTo(nx * w, ny * h);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

/**
 * Paint a scientifically grounded daytime Mars Jezero Crater exterior panorama at full physical
 * resolution (640x384 on the shared M_screen atlas): caramel/butterscotch sky (never blue),
 * lilac-tinted shadows, Jezero crater rim escarpments, oxide regolith boulders, and distant base domes.
 */
export function drawMarsSurfaceViewport(ctx: CanvasRenderingContext2D): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // 1. Authentic Martian daytime butterscotch/caramel dusty sky (MARTE.md: never blue day sky)
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, "#75473A");
  sky.addColorStop(0.36, "#A66345");
  sky.addColorStop(0.76, "#CD885B");
  sky.addColorStop(1, "#E2AE80");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft dusty solar scatter glow (upper-left-center so it stays visible even in square ST-W03 portholes)
  const sunX = W * 0.34;
  const sunY = H * 0.24;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, W * 0.34);
  sunGlow.addColorStop(0, "rgba(255, 243, 219, 0.92)");
  sunGlow.addColorStop(0.12, "rgba(248, 212, 168, 0.56)");
  sunGlow.addColorStop(0.45, "rgba(222, 148, 98, 0.22)");
  sunGlow.addColorStop(1, "rgba(205, 136, 91, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H * 0.65);

  ctx.fillStyle = "#FFF5E0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, W * 0.017, 0, Math.PI * 2);
  ctx.fill();

  // Thin wispy high-altitude Martian dust/ice cirrus streaks
  ctx.fillStyle = "rgba(245, 206, 170, 0.14)";
  for (const [cx, cy, rw, rh] of [
    [0.64, 0.19, 0.22, 0.018],
    [0.20, 0.31, 0.18, 0.014],
    [0.76, 0.30, 0.17, 0.015],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx * W, cy * H, rw * W, rh * H, -0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Distant Jezero Crater rim escarpment in dusty rose-lilac atmospheric haze
  const farRimGrad = ctx.createLinearGradient(0, H * 0.42, 0, H * 0.66);
  farRimGrad.addColorStop(0, "#9E6352");
  farRimGrad.addColorStop(1, "#7B4A43");
  drawRidgeLine(ctx, W, H, [
    [0.0, 0.56], [0.09, 0.50], [0.18, 0.46], [0.29, 0.49], [0.40, 0.44],
    [0.52, 0.47], [0.64, 0.42], [0.76, 0.48], [0.88, 0.44], [1.0, 0.52],
  ], farRimGrad);

  // Subtle sunlit upper rim catch-light along far ridge faces
  ctx.strokeStyle = "rgba(240, 182, 132, 0.34)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0.09 * W, 0.50 * H);
  ctx.lineTo(0.18 * W, 0.46 * H);
  ctx.lineTo(0.29 * W, 0.49 * H);
  ctx.lineTo(0.40 * W, 0.44 * H);
  ctx.lineTo(0.52 * W, 0.47 * H);
  ctx.lineTo(0.64 * W, 0.42 * H);
  ctx.stroke();

  // 3. Midground eroded Jezero river-delta terraces & oxidized basalt mesas
  const midMesaGrad = ctx.createLinearGradient(0, H * 0.52, 0, H * 0.78);
  midMesaGrad.addColorStop(0, "#B8603C");
  midMesaGrad.addColorStop(0.55, "#944630");
  midMesaGrad.addColorStop(1, "#6C342B");
  drawRidgeLine(ctx, W, H, [
    [0.0, 0.64], [0.12, 0.59], [0.24, 0.60], [0.34, 0.66], [0.48, 0.64],
    [0.59, 0.57], [0.70, 0.56], [0.79, 0.63], [0.91, 0.58], [1.0, 0.62],
  ], midMesaGrad);

  // Lilac-tinted shadow flanks on right-facing mesa slopes (MARTE.md chromatic shadow rule)
  ctx.fillStyle = "rgba(74, 51, 69, 0.56)";
  for (const poly of [
    [[0.24, 0.60], [0.34, 0.66], [0.28, 0.72], [0.20, 0.68]],
    [[0.70, 0.56], [0.79, 0.63], [0.74, 0.72], [0.66, 0.66]],
    [[0.91, 0.58], [1.00, 0.62], [1.00, 0.70], [0.89, 0.68]],
  ] as const) {
    ctx.beginPath();
    poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px * W, py * H) : ctx.lineTo(px * W, py * H)));
    ctx.closePath();
    ctx.fill();
  }

  // Subtle distant colony geodesic dome + solar panel rack on left-mid terrace (grounds the room in Jezero base)
  const domeX = W * 0.21;
  const domeY = H * 0.65;
  ctx.fillStyle = "#D4DBE4";
  ctx.beginPath();
  ctx.arc(domeX, domeY, W * 0.036, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#8C98A8";
  ctx.beginPath();
  ctx.arc(domeX + W * 0.008, domeY, W * 0.032, -Math.PI * 0.35, 0);
  ctx.lineTo(domeX + W * 0.008, domeY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3FD8FF";
  ctx.fillRect(domeX - W * 0.024, domeY - 4, W * 0.048, 3);
  // Distant solar array wing beside habitat dome
  ctx.fillStyle = "#2E4D78";
  ctx.fillRect(domeX + W * 0.046, domeY - H * 0.022, W * 0.042, H * 0.018);
  ctx.strokeStyle = "#B8C6D6";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(domeX + W * 0.046, domeY - H * 0.022, W * 0.042, H * 0.018);

  // 4. Foreground iron-oxide regolith plain with wind-sculpted ripples & basalt boulders
  const groundGrad = ctx.createLinearGradient(0, H * 0.66, 0, H);
  groundGrad.addColorStop(0, "#BD633E");
  groundGrad.addColorStop(0.45, "#A34D30");
  groundGrad.addColorStop(1, "#7A3624");
  drawRidgeLine(ctx, W, H, [
    [0.0, 0.70], [0.16, 0.68], [0.36, 0.71], [0.58, 0.67], [0.80, 0.71], [1.0, 0.68],
  ], groundGrad);

  // Subtle sunlit aeolian sand ripple bands across foreground
  ctx.strokeStyle = "rgba(232, 148, 102, 0.24)";
  ctx.lineWidth = 3;
  for (let r = 0; r < 6; r++) {
    const ry = H * (0.74 + r * 0.042);
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.quadraticCurveTo(W * 0.35, ry - 6 + r * 2, W * 0.68, ry + 5);
    ctx.quadraticCurveTo(W * 0.85, ry + 8, W, ry + 2);
    ctx.stroke();
  }

  // Deterministic scattered Martian basalt rocks casting crisp lilac-tinted shadows to the right
  const rng = createRng(31415);
  for (let i = 0; i < 24; i++) {
    const depth = rng();
    const rx = (0.04 + rng() * 0.92) * W;
    const ry = H * (0.71 + depth * 0.24);
    const rw = (8 + depth * 22) * (0.7 + rng() * 0.6);
    const rh = rw * (0.38 + rng() * 0.28);

    // Lilac-tinted cast shadow away from upper-left Sun
    ctx.fillStyle = "rgba(62, 41, 58, 0.52)";
    ctx.beginPath();
    ctx.ellipse(rx + rw * 0.62, ry + rh * 0.26, rw * 0.78, rh * 0.38, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Faceted rock silhouette
    ctx.fillStyle = depth > 0.55 ? "#5D332C" : "#774033";
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.5, ry + rh * 0.3);
    ctx.lineTo(rx - rw * 0.28, ry - rh * 0.45);
    ctx.lineTo(rx + rw * 0.18, ry - rh * 0.36);
    ctx.lineTo(rx + rw * 0.52, ry + rh * 0.28);
    ctx.closePath();
    ctx.fill();

    // Sunlit ochre left bevel highlight
    ctx.fillStyle = "rgba(222, 134, 88, 0.58)";
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.48, ry + rh * 0.24);
    ctx.lineTo(rx - rw * 0.28, ry - rh * 0.45);
    ctx.lineTo(rx - rw * 0.02, ry - rh * 0.28);
    ctx.lineTo(rx - rw * 0.12, ry + rh * 0.24);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle dusty horizon haze band blending sky and crater rim naturally
  const haze = ctx.createLinearGradient(0, H * 0.46, 0, H * 0.68);
  haze.addColorStop(0, "rgba(226, 174, 128, 0)");
  haze.addColorStop(0.5, "rgba(224, 166, 122, 0.18)");
  haze.addColorStop(1, "rgba(184, 96, 60, 0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, H * 0.46, W, H * 0.22);

  ctx.restore();
}

/**
 * Paint a scientifically accurate Mars North Polar Ice Cap exterior panorama at full physical
 * resolution (640x384 on the shared M_screen atlas): low-sun pale butterscotch-lilac polar sky,
 * layered white water-ice sheet with dark maroon-oxide regolith patches, and exterior cryo-pipelines.
 */
export function drawMarsPolarViewport(ctx: CanvasRenderingContext2D): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // 1. Pale low-sun Martian polar sky (cold dusky slate zenith -> pale dusty peach-caramel horizon)
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.56);
  sky.addColorStop(0, "#66687E");
  sky.addColorStop(0.45, "#9C898A");
  sky.addColorStop(0.82, "#CCA998");
  sky.addColorStop(1, "#E5C9B6");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Low Martian polar Sun hovering near upper-right horizon
  const sunX = W * 0.72;
  const sunY = H * 0.32;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, W * 0.30);
  sunGlow.addColorStop(0, "rgba(255, 250, 240, 0.95)");
  sunGlow.addColorStop(0.16, "rgba(246, 224, 206, 0.55)");
  sunGlow.addColorStop(0.50, "rgba(216, 174, 152, 0.20)");
  sunGlow.addColorStop(1, "rgba(204, 169, 152, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, W, H * 0.60);
  ctx.fillStyle = "#FFFBF0";
  ctx.beginPath();
  ctx.arc(sunX, sunY, W * 0.016, 0, Math.PI * 2);
  ctx.fill();

  // 2. Distant layered polar scarps (Chasma Boreale white ice strata + exposed dark maroon basalt)
  const farIceGrad = ctx.createLinearGradient(0, H * 0.42, 0, H * 0.62);
  farIceGrad.addColorStop(0, "#D8E5F2");
  farIceGrad.addColorStop(1, "#A9BDCE");
  drawRidgeLine(ctx, W, H, [
    [0.0, 0.52], [0.14, 0.46], [0.28, 0.49], [0.44, 0.44], [0.58, 0.48],
    [0.74, 0.45], [0.88, 0.49], [1.0, 0.47],
  ], farIceGrad);

  // Exposed dark rust-maroon spiral trough band along distant scarp
  ctx.fillStyle = "#6F3834";
  ctx.beginPath();
  ctx.moveTo(0.08 * W, 0.53 * H);
  ctx.lineTo(0.28 * W, 0.50 * H);
  ctx.lineTo(0.42 * W, 0.54 * H);
  ctx.lineTo(0.16 * W, 0.56 * H);
  ctx.closePath();
  ctx.fill();

  // 3. Broad sweeping white-blue Martian North Polar water-ice sheet (`y = 0.54..1.0`)
  const icePlain = ctx.createLinearGradient(0, H * 0.54, 0, H);
  icePlain.addColorStop(0, "#E4EEF7");
  icePlain.addColorStop(0.45, "#CEDEEB");
  icePlain.addColorStop(1, "#B3C7DA");
  drawRidgeLine(ctx, W, H, [
    [0.0, 0.56], [0.22, 0.55], [0.48, 0.58], [0.76, 0.54], [1.0, 0.57],
  ], icePlain);

  // Authentic dark maroon-oxide regolith patches & wind-scoured outcrops breaking through the polar ice
  for (const [cx, cy, rx, ry, rot] of [
    [0.18, 0.72, 0.11, 0.036, -0.10],
    [0.54, 0.68, 0.09, 0.026, 0.08],
    [0.82, 0.78, 0.13, 0.042, -0.06],
    [0.34, 0.88, 0.14, 0.045, 0.05],
  ] as const) {
    ctx.fillStyle = "#6D3530";
    ctx.beginPath();
    ctx.ellipse(cx * W, cy * H, rx * W, ry * H, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8C483B";
    ctx.beginPath();
    ctx.ellipse((cx + 0.015) * W, (cy - 0.006) * H, rx * 0.65 * W, ry * 0.55 * H, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sunlit snow/ice drift crests casting pale cool-blue shadows to the left
  ctx.fillStyle = "rgba(116, 146, 178, 0.34)";
  for (const [x0, y0, span] of [[0.06, 0.66, 0.28], [0.40, 0.76, 0.34], [0.66, 0.64, 0.26]] as const) {
    ctx.beginPath();
    ctx.moveTo(x0 * W, y0 * H);
    ctx.quadraticCurveTo((x0 + span * 0.5) * W, (y0 - 0.025) * H, (x0 + span) * W, (y0 + 0.01) * H);
    ctx.lineTo((x0 + span * 0.85) * W, (y0 + 0.032) * H);
    ctx.lineTo(x0 * W, (y0 + 0.018) * H);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Exterior white & glowing-cyan insulated cryo-pipeline running across the ice (matches v3-t054.60!)
  const pipeY = H * 0.73;
  // Pipe support stanchions
  ctx.fillStyle = "#485668";
  for (const sx of [0.12, 0.32, 0.52, 0.72, 0.90]) {
    ctx.fillRect(sx * W - 4, pipeY, 8, H * 0.075);
  }
  // Main horizontal insulated pipeline
  ctx.fillStyle = "#DCE4EE";
  ctx.fillRect(0, pipeY - 9, W, 16);
  ctx.fillStyle = "#95A4B8";
  ctx.fillRect(0, pipeY + 3, W, 5);
  // Glowing cyan thermal-trace collars along exterior pipe
  for (const gx of [0.22, 0.42, 0.62, 0.82]) {
    ctx.fillStyle = "#3FD8FF";
    ctx.fillRect(gx * W - 16, pipeY - 10, 32, 18);
    ctx.fillStyle = "#4A596C";
    ctx.fillRect(gx * W - 18, pipeY - 11, 5, 20);
    ctx.fillRect(gx * W + 13, pipeY - 11, 5, 20);
  }

  // Distant white geodesic polar storage pod on the mid-left horizon
  const podX = W * 0.25;
  const podY = H * 0.60;
  ctx.fillStyle = "#E4EDF6";
  ctx.beginPath();
  ctx.arc(podX, podY, W * 0.044, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3FD8FF";
  ctx.fillRect(podX - W * 0.028, podY - 5, W * 0.056, 3.5);

  ctx.restore();
}
