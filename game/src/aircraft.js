// aircraft.js — Hana's courier plane, drawn big in chase view: swept wings
// with SORA livery, twin glowing engines, glass canopy with the pilot and her
// fluttering scarf, blinking nav lights, contrails. The aircraft is the hero
// of every frame, never a speck in an empty sky.

export function drawAircraft(ctx, plane, W, H, time, particles) {
  const cx = W / 2 + plane.bank * W * 0.045;
  const cy = H * 0.72 - (plane.y - 0.45) * H * 0.14 - plane.pitch * H * 0.05 + Math.sin(time * 2.1) * 4;
  const S = Math.min(W, H) / 720;               // plane scale: ~470px wingspan at 1280x720
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(plane.bank * 0.42); ctx.scale(S, S);

  // Contrail emitters feed the particle system in main.js.
  if (particles) {
    for (const side of [-1, 1]) particles.push({
      x: cx + side * 118 * S * Math.cos(plane.bank * 0.55), y: cy + 34 * S,
      vx: -side * 12, vy: 46, life: 0.9, r: 7 * S, kind: "trail",
    });
  }

  // Wings (swept, teal with coral tips)
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 0, side * 250, 60);
    grad.addColorStop(0, "#0e7c86"); grad.addColorStop(0.75, "#14b8c4"); grad.addColorStop(1, "#ff6b5e");
    ctx.fillStyle = grad; ctx.beginPath();
    ctx.moveTo(side * 24, -16); ctx.lineTo(side * 252, 26); ctx.lineTo(side * 258, 58);
    ctx.lineTo(side * 120, 62); ctx.lineTo(side * 28, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(6,40,50,.55)"; ctx.lineWidth = 3; ctx.stroke();
    // aileron line + winglet
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(side * 110, 34); ctx.lineTo(side * 238, 58); ctx.stroke();
    ctx.fillStyle = "#ff6b5e"; ctx.beginPath();
    ctx.moveTo(side * 244, 46); ctx.lineTo(side * 262, 6); ctx.lineTo(side * 252, 66); ctx.closePath(); ctx.fill();
    // nav light: red left, green right, blinking strobe
    const blink = Math.sin(time * 5.2) > 0.72;
    ctx.fillStyle = side < 0 ? "#ff3355" : "#2bff88";
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 26 : 10;
    ctx.beginPath(); ctx.arc(side * 250, 56, blink ? 8 : 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    // engine pod + glow
    ctx.fillStyle = "#123a4a"; ctx.beginPath(); ctx.ellipse(side * 118, 40, 30, 19, 0, 0, 7); ctx.fill();
    const glow = ctx.createRadialGradient(side * 118, 46, 0, side * 118, 46, 34 + plane.throttle * 30);
    glow.addColorStop(0, "rgba(255,214,120,.95)"); glow.addColorStop(0.4, "rgba(255,140,60,.55)"); glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(side * 118, 46, 34 + plane.throttle * 30, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffe9b0"; ctx.beginPath(); ctx.ellipse(side * 118, 44, 13, 9, 0, 0, 7); ctx.fill();
  }
  // SORA livery on the left wing
  ctx.save(); ctx.translate(-150, 40); ctx.rotate(0.10);
  ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "900 30px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("SORA", 0, 0); ctx.restore();

  // Tailplane + fin with the courier star
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#0e7c86"; ctx.beginPath();
    ctx.moveTo(side * 14, 74); ctx.lineTo(side * 104, 102); ctx.lineTo(side * 106, 116); ctx.lineTo(side * 16, 96);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#ff6b5e"; ctx.beginPath();
  ctx.moveTo(-9, 78); ctx.lineTo(0, 6); ctx.lineTo(11, 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff"; drawStar(ctx, 0, 48, 13);

  // Fuselage: cream body, teal spine, coral cheatline
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, "#cfe6ea"); body.addColorStop(0.5, "#ffffff"); body.addColorStop(1, "#b9d6dc");
  ctx.fillStyle = body; ctx.beginPath();
  ctx.moveTo(0, -92); ctx.bezierCurveTo(46, -74, 56, -24, 52, 26);
  ctx.bezierCurveTo(47, 66, 26, 90, 0, 94); ctx.bezierCurveTo(-26, 90, -47, 66, -52, 26);
  ctx.bezierCurveTo(-56, -24, -46, -74, 0, -92); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(10,50,66,.5)"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#14b8c4"; ctx.beginPath();
  ctx.moveTo(0, -92); ctx.bezierCurveTo(24, -80, 30, -52, 28, -26); ctx.lineTo(-28, -26);
  ctx.bezierCurveTo(-30, -52, -24, -80, 0, -92); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ff6b5e"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-43, 18); ctx.quadraticCurveTo(0, 34, 43, 18); ctx.stroke();
  // parcel hatch + windows
  ctx.fillStyle = "#ffd166"; roundRect(ctx, -24, 44, 48, 34, 8); ctx.fill();
  ctx.strokeStyle = "#b97e10"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#8a5a00"; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("MAIL", 0, 67);

  // Canopy glass with pilot Hana: hair, headset, scarf fluttering in the slipstream
  const glass = ctx.createLinearGradient(0, -96, 0, -26);
  glass.addColorStop(0, "rgba(170,230,255,.95)"); glass.addColorStop(1, "rgba(40,110,170,.9)");
  ctx.fillStyle = glass; ctx.beginPath(); ctx.ellipse(0, -48, 34, 38, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#0b3a4a"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#ffd9b8"; ctx.beginPath(); ctx.arc(0, -46, 18, 0, 7); ctx.fill();       // face
  ctx.fillStyle = "#5b3a8e"; ctx.beginPath(); ctx.arc(0, -56, 19, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); // hair cap
  ctx.beginPath(); ctx.ellipse(-18, -40, 7, 16, 0.25, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(18, -40, 7, 16, -0.25, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffcf3f"; ctx.beginPath(); ctx.arc(14, -68, 6, 0, 7); ctx.fill();       // hair star clip
  ctx.strokeStyle = "#22304a"; ctx.lineWidth = 5;                                          // headset band
  ctx.beginPath(); ctx.arc(0, -48, 20, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = "#22304a"; roundRect(ctx, -24, -52, 9, 15, 4); ctx.fill(); roundRect(ctx, 15, -52, 9, 15, 4); ctx.fill();
  ctx.fillStyle = "#22304a"; ctx.beginPath(); ctx.arc(-6, -44, 2.6, 0, 7); ctx.arc(6, -44, 2.6, 0, 7); ctx.fill(); // eyes
  ctx.strokeStyle = "#c45b4a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -36, 6, 0.25, Math.PI - 0.25); ctx.stroke();                 // smile
  ctx.fillStyle = "rgba(255,130,140,.65)"; ctx.beginPath(); ctx.ellipse(-12, -37, 5, 3.4, 0, 0, 7); ctx.ellipse(12, -37, 5, 3.4, 0, 0, 7); ctx.fill();
  // scarf
  ctx.strokeStyle = "#ffcf3f"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(11, -24);
  ctx.quadraticCurveTo(38 + Math.sin(time * 7) * 7, -18, 30 + Math.sin(time * 7 + 1.4) * 10, 12); ctx.stroke();
  // canopy shine
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, -48, 27, 32, 0, Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
  ctx.restore();
}

export function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
