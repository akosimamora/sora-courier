// terrain.js — pseudo-3D chase-view world: gradient sky with sun/moon and
// stars, a scrolling sea-and-island ground plane, city blocks, mountains, a
// lighthouse, gold delivery rings and the lit night runway. Everything is
// projected from route distance, so terrain rushes past under the plane.

export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Build the route: scenery objects + rings placed along the distance axis.
export function buildRoute(mission, seed = 7) {
  const rnd = seededRandom(seed * 7919 + mission.rings * 131);
  const objects = [];
  const kinds = mission.id === "sunset" ? ["tower", "tower", "mesa", "tower", "bridge"]
    : mission.id === "night" ? ["tower", "hill", "lighthouse", "tower", "hill"]
    : ["island", "hill", "lighthouse", "island", "tower"];
  for (let d = 300; d < 14000; d += 260 + rnd() * 420) {
    const side = rnd() < 0.5 ? -1 : 1;
    objects.push({ kind: kinds[Math.floor(rnd() * kinds.length)], dist: d,
      x: side * (0.55 + rnd() * 1.5), size: 0.7 + rnd() * 1.1, seed: rnd() });
  }
  const rings = [];
  for (let i = 0; i < mission.rings; i++) {
    rings.push({ dist: 900 + i * mission.ringGap * 2.4, x: (rnd() * 1.1 - 0.55),
      y: 0.30 + rnd() * 0.42, r: mission.id === "sunset" ? 0.30 : 0.38, hit: false, missed: false });
  }
  const clouds = [];
  for (let i = 0; i < 26; i++) clouds.push({ dist: rnd() * 9000, x: rnd() * 3.4 - 1.7, y: 0.72 + rnd() * 0.55, s: 0.7 + rnd() * 1.3 });
  const birds = [];
  for (let i = 0; i < mission.birds; i++) birds.push({ dist: 1200 + i * 1500 + rnd() * 600, x: rnd() - 0.5, y: 0.4 + rnd() * 0.3, phase: rnd() * 6 });
  const runwayDist = mission.goal === "land" ? 900 + mission.rings * mission.ringGap * 2.4 + 1500 : Infinity;
  return { objects, rings, clouds, birds, runwayDist, length: runwayDist === Infinity ? 900 + mission.rings * mission.ringGap * 2.4 + 600 : runwayDist + 500 };
}

const F = 900; // focal length of the chase camera
export function project(plane, dist, x, y, W, H) {
  const z = Math.max(1, dist - plane.distance);
  const s = F / (F + z);
  const horizon = H * 0.54 - plane.pitch * H * 0.10;
  return { x: W / 2 + (x - plane.x * 0.85) * W * 0.62 * s, y: horizon + (0.52 - y) * H * 0.95 * s + (1 - s) * H * 0.02, s, z };
}

export function drawSky(ctx, m, W, H, plane, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.55, m.sky[1]); g.addColorStop(1, m.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (m.id === "night") { // stars
    ctx.fillStyle = "#ffffff";
    const rnd = seededRandom(42);
    for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H * 0.5; ctx.globalAlpha = 0.35 + rnd() * 0.65; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
  }
  // Sun / moon with halo
  const sx = m.sun.x * W - plane.x * 30, sy = m.sun.y * H - plane.pitch * 40;
  const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, m.sun.r * 4.2);
  halo.addColorStop(0, m.id === "night" ? "rgba(200,215,255,.5)" : "rgba(255,190,90,.75)");
  halo.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = halo; ctx.fillRect(sx - m.sun.r * 4.2, sy - m.sun.r * 4.2, m.sun.r * 8.4, m.sun.r * 8.4);
  ctx.fillStyle = m.sun.color; ctx.beginPath(); ctx.arc(sx, sy, m.sun.r, 0, 7); ctx.fill();
  if (m.id === "night") { ctx.fillStyle = m.sky[1]; ctx.beginPath(); ctx.arc(sx + 14, sy - 8, m.sun.r * 0.82, 0, 7); ctx.fill(); }
  // Distant mountain silhouettes, two parallax layers
  for (const [par, alpha, base] of [[0.12, 0.45, 0.545], [0.3, 0.75, 0.565]]) {
    ctx.fillStyle = m.rock; ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(0, H * base);
    const rnd = seededRandom(par * 1000);
    const off = (plane.distance * par * 0.02 + plane.x * 60 * par) % 220;
    for (let x = -220; x <= W + 220; x += 110) {
      const hgt = 40 + rnd() * 110;
      ctx.lineTo(x - off + 55, H * base - hgt); ctx.lineTo(x - off + 110, H * base);
    }
    ctx.lineTo(W, H * 0.62); ctx.lineTo(0, H * 0.62); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
}

export function drawGround(ctx, m, W, H, plane) {
  const horizon = H * 0.54 - plane.pitch * H * 0.10;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, m.seaHi); g.addColorStop(0.25, m.sea); g.addColorStop(1, m.sea);
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  // Scrolling ground bands: speed you can feel, sun glitter on the water.
  for (let i = 0; i < 22; i++) {
    const z = ((i * 240 - (plane.distance % 240)) + 240 * 22) % (240 * 22);
    const s = F / (F + z);
    const y = horizon + (1 - s) * (H - horizon) * 1.25;
    if (y > H + 30) continue;
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.08)";
    ctx.fillRect(0, y, W, Math.max(1, 26 * s * s));
    if (m.id !== "night") { // glitter path under the sun
      ctx.fillStyle = "rgba(255,220,140,.35)";
      const gx = m.sun.x * W + Math.sin(i * 7.3) * 26 * s;
      ctx.fillRect(gx - 60 * s, y, 120 * s, Math.max(1, 5 * s));
    }
  }
  ctx.fillStyle = m.haze; ctx.fillRect(0, horizon - 26, W, 52);
}

function drawObject(ctx, m, o, p, time) {
  const ps = Math.min(p.s, 0.8);
  const w = 300 * o.size * ps, h = (o.kind === "tower" ? 330 : o.kind === "lighthouse" ? 300 : 170) * o.size * ps;
  if (w < 3) return;
  const x = p.x, base = p.y + 60 * ps;
  ctx.save(); ctx.translate(x, base);
  if (o.kind === "island" || o.kind === "hill") {
    ctx.fillStyle = m.land; ctx.beginPath();
    ctx.moveTo(-w, 0); ctx.quadraticCurveTo(-w * 0.4, -h, 0, -h * 0.92); ctx.quadraticCurveTo(w * 0.5, -h * 0.8, w, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = m.landHi; ctx.beginPath();
    ctx.moveTo(-w * 0.55, -h * 0.45); ctx.quadraticCurveTo(0, -h * 1.02, w * 0.5, -h * 0.4); ctx.quadraticCurveTo(0, -h * 0.18, -w * 0.55, -h * 0.45); ctx.fill();
    // palm / pine silhouettes
    ctx.strokeStyle = m.id === "night" ? "#0d2b1c" : "#1e6b45"; ctx.lineWidth = Math.max(1, 4 * p.s);
    for (let i = -2; i <= 2; i++) { const tx = i * w * 0.28, ty = -h * (0.62 - Math.abs(i) * 0.1);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - 34 * p.s);
      for (let a = 0; a < 5; a++) { ctx.moveTo(tx, ty - 34 * p.s); ctx.lineTo(tx + Math.cos(a * 1.25) * 30 * p.s, ty - 34 * p.s - Math.abs(Math.sin(a * 1.25)) * 18 * p.s + 8 * p.s); }
      ctx.stroke(); }
  } else if (o.kind === "mesa") {
    ctx.fillStyle = m.rock; ctx.beginPath();
    ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.62, -h); ctx.lineTo(w * 0.62, -h); ctx.lineTo(w, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = m.landHi; ctx.fillRect(-w * 0.62, -h, w * 1.24, h * 0.14);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(-w * 0.62, -h * 0.55, w * 1.24, h * 0.1);
  } else if (o.kind === "lighthouse") {
    ctx.fillStyle = m.land; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.8, h * 0.16, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#e63946" : "#ffffff";
      const ww = w * (0.30 - i * 0.025); ctx.fillRect(-ww / 2, -h * (i + 1) / 5, ww, h / 5); }
    ctx.fillStyle = "#22223b"; ctx.fillRect(-w * 0.2, -h - 22 * p.s, w * 0.4, 24 * p.s);
    const beam = ctx.createRadialGradient(0, -h - 10 * p.s, 0, 0, -h - 10 * p.s, 190 * p.s);
    beam.addColorStop(0, "rgba(255,240,170,.9)"); beam.addColorStop(1, "rgba(255,240,170,0)");
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(0, -h - 10 * p.s, 190 * p.s, 0, 7); ctx.fill();
  } else if (o.kind === "bridge") {
    ctx.strokeStyle = m.city; ctx.lineWidth = Math.max(2, 14 * p.s);
    ctx.beginPath(); ctx.moveTo(-w * 1.5, -h * 0.5); ctx.quadraticCurveTo(0, -h * 1.05, w * 1.5, -h * 0.5); ctx.stroke();
    ctx.lineWidth = Math.max(1, 5 * p.s);
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * w * 0.34, -h * 0.52); ctx.lineTo(i * w * 0.3, -h * (0.95 - Math.abs(i) * 0.07)); ctx.stroke(); }
    ctx.fillStyle = m.city; ctx.fillRect(-w * 0.06, -h * 1.05, w * 0.12, h * 1.05);
  } else { // tower: city block with lit windows on its own island
    ctx.fillStyle = m.land; ctx.beginPath(); ctx.ellipse(0, 4 * ps, w * 0.62, h * 0.07, 0, 0, 7); ctx.fill();
    const tw = w * 0.62;
    ctx.fillStyle = m.city; ctx.fillRect(-tw / 2, -h, tw, h);
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(0, -h, tw / 2, h);
    ctx.fillStyle = m.cityRoof; ctx.fillRect(-tw / 2 - 4 * p.s, -h - 12 * p.s, tw + 8 * p.s, 14 * p.s);
    const rnd = seededRandom(Math.floor(o.seed * 9999));
    const cols = 5, rows = 9;
    for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
      if (rnd() < (m.id === "dawn" ? 0.25 : 0.72)) {
        ctx.fillStyle = m.id === "dawn" ? "rgba(70,110,140,.8)" : "#ffd166";
        ctx.fillRect(-tw / 2 + 8 * p.s + cx * tw / cols, -h + 16 * p.s + ry * h / rows, tw / cols * 0.55, h / rows * 0.5);
      }
    }
    if (m.id !== "dawn" && Math.sin(time * 2 + o.seed * 9) > 0.4) { // rooftop beacon
      ctx.fillStyle = "#ff3355"; ctx.beginPath(); ctx.arc(0, -h - 22 * p.s, Math.max(1.5, 5 * p.s), 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawWorld(ctx, m, route, plane, W, H, time) {
  drawSky(ctx, m, W, H, plane, time);
  drawGround(ctx, m, W, H, plane);
  const items = [];
  for (const o of route.objects) { const z = o.dist - plane.distance; if (z > -200 && z < 6500) items.push({ z, draw: () => drawObject(ctx, m, o, project(plane, o.dist, o.x, 0, W, H), time) }); }
  for (const c of route.clouds) {
    let d = c.dist; while (d < plane.distance - 300) d += 9000;
    const z = d - plane.distance; if (z > 6500) continue;
    items.push({ z, draw: () => { const p = project(plane, d, c.x, c.y, W, H); drawCloud(ctx, m, p, c.s); } });
  }
  for (const b of route.birds) {
    const z = b.dist - plane.distance; if (z < -100 || z > 4000) continue;
    items.push({ z, draw: () => drawBird(ctx, project(plane, b.dist, b.x + Math.sin(time + b.phase) * 0.15, b.y, W, H), time + b.phase) });
  }
  if (route.runwayDist !== Infinity) {
    const z = route.runwayDist - plane.distance;
    if (z > -600 && z < 7000) items.push({ z: z + 400, draw: () => drawRunway(ctx, m, plane, route.runwayDist, W, H, time) });
  }
  items.sort((a, b) => b.z - a.z).forEach((i) => i.draw());
  // Rings last among world objects so the target always reads.
  const rings = route.rings.filter((r) => !r.hit && !r.missed && r.dist - plane.distance > -80 && r.dist - plane.distance < 3800)
    .sort((a, b) => a.dist - b.dist).slice(0, 3)
    .sort((a, b) => b.dist - a.dist);
  for (const r of rings) drawRing(ctx, m, r, project(plane, r.dist, r.x, r.y, W, H), route.rings.indexOf(r) + 1, time);
}

function drawCloud(ctx, m, p, s) {
  const w = 215 * s * p.s; if (w < 8) return;
  ctx.fillStyle = m.cloud;
  for (const [dx, dy, r] of [[-0.32, 0.05, 0.30], [0, -0.12, 0.42], [0.34, 0.04, 0.32], [0.05, 0.12, 0.36]]) {
    ctx.beginPath(); ctx.ellipse(p.x + dx * w, p.y + dy * w * 0.5, r * w, r * w * 0.52, 0, 0, 7); ctx.fill();
  }
}

function drawBird(ctx, p, t) {
  const w = 46 * p.s; if (w < 3) return;
  const flap = Math.sin(t * 9) * w * 0.45;
  ctx.strokeStyle = "rgba(30,40,60,.9)"; ctx.lineWidth = Math.max(1.5, 4 * p.s); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - w, p.y - flap); ctx.quadraticCurveTo(p.x - w * 0.4, p.y + w * 0.2, p.x, p.y);
  ctx.quadraticCurveTo(p.x + w * 0.4, p.y + w * 0.2, p.x + w, p.y - flap); ctx.stroke();
}

// The delivery ring: thick gold torus with a pulsing halo and its number.
export function drawRing(ctx, m, ring, p, number, time) {
  const r = ring.r * 620 * p.s; if (r < 4) return;
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save(); ctx.translate(p.x, p.y);
  const halo = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.7);
  halo.addColorStop(0, "rgba(255,190,40,0)"); halo.addColorStop(0.75, "rgba(255,190,40,.35)"); halo.addColorStop(1, "rgba(255,190,40,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, 7); ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.16);
  ctx.strokeStyle = "#8a5a00"; ctx.beginPath(); ctx.ellipse(0, 0, r * pulse, r * 0.94 * pulse, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#ffc300"; ctx.lineWidth = Math.max(2, r * 0.11);
  ctx.beginPath(); ctx.ellipse(0, 0, r * pulse, r * 0.94 * pulse, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02 * pulse, r * 0.96 * pulse, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  // pennant flags on the ring
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + time * 0.4;
    ctx.fillStyle = i % 2 ? m.accent : "#ffffff";
    const fx = Math.cos(a) * r, fy = Math.sin(a) * r * 0.94;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * r * 0.22, fy + Math.sin(a) * r * 0.22); ctx.lineTo(fx - Math.sin(a) * r * 0.12, fy + Math.cos(a) * r * 0.12); ctx.closePath(); ctx.fill();
  }
  if (r > 26) {
    ctx.fillStyle = "#ffffff"; ctx.font = `900 ${Math.round(r * 0.52)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 6;
    ctx.fillText(String(number), 0, -r * 1.28);
  }
  ctx.restore();
}

export function drawRunway(ctx, m, plane, runwayDist, W, H, time) {
  const near = project(plane, runwayDist, 0, 0, W, H);
  const far = project(plane, runwayDist + 1600, 0, 0, W, H);
  const nw = 440 * near.s, fw = 440 * far.s;
  const ny = near.y + 6 * near.s, fy = far.y + 6 * far.s;
  ctx.fillStyle = "#33465e";
  ctx.beginPath(); ctx.moveTo(near.x - nw, ny); ctx.lineTo(near.x + nw, ny); ctx.lineTo(far.x + fw, fy); ctx.lineTo(far.x - fw, fy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(55,244,228,.8)"; ctx.lineWidth = Math.max(1.5, 4 * near.s); ctx.stroke();
  // threshold stripes + centreline dashes
  ctx.fillStyle = "#f4f6ff";
  for (let i = -3; i <= 3; i++) ctx.fillRect(near.x + i * nw * 0.24 - nw * 0.07, ny - 8 * near.s, nw * 0.14, Math.max(2, 26 * near.s));
  for (let i = 0; i < 7; i++) {
    const t = i / 7, x = near.x + (far.x - near.x) * t, y = ny + (fy - ny) * t, w = (nw + (fw - nw) * t) * 0.05;
    ctx.fillRect(x - w / 2, y, w, Math.max(1, 30 * near.s * (1 - t * 0.7)));
  }
  // edge lights + approach strobes: the night landing reads from far away
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = near.x + (far.x - near.x) * t, y = ny + (fy - ny) * t, w = nw + (fw - nw) * t;
    for (const side of [-1, 1]) {
      const lx = x + side * w * 1.04;
      const glow = ctx.createRadialGradient(lx, y, 0, lx, y, 26 * near.s * (1 - t * 0.6));
      glow.addColorStop(0, "rgba(55,244,228,.95)"); glow.addColorStop(1, "rgba(55,244,228,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, y, 26 * near.s * (1 - t * 0.6), 0, 7); ctx.fill();
      ctx.fillStyle = "#d8fffb"; ctx.beginPath(); ctx.arc(lx, y, Math.max(1.5, 4 * near.s * (1 - t * 0.6)), 0, 7); ctx.fill();
    }
  }
  if (Math.sin(time * 6) > 0.55) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(near.x, ny, Math.max(2, 7 * near.s), 0, 7); ctx.fill(); }
}
