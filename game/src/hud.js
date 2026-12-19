// hud.js — instruments that look flown: compass strip up top, airspeed and
// altitude tapes at the edges, artificial horizon, fuel/hull/throttle bars,
// objective arrow with distance, route progress. Big type, high contrast,
// colour never the only signal (labels ride every bar).

import { altitudeFt, headingLabel } from "./flight-model.js";
import { roundRect } from "./aircraft.js";

const panel = (ctx, x, y, w, h) => {
  ctx.fillStyle = "rgba(8,18,34,.74)"; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(140,220,255,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
};
const text = (ctx, s, x, y, size, color = "#ffffff", align = "left", weight = 800) => {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
};

export function drawHud(ctx, state, W, H, time) {
  const { plane, mission, score, ringsHit, timeLeft, objective } = state;
  // Compass strip
  panel(ctx, W / 2 - 210, 14, 420, 46);
  for (let d = -60; d <= 60; d += 10) {
    const hdg = ((Math.round(plane.heading / 10) * 10 + d) % 360 + 360) % 360;
    const x = W / 2 + (hdg - plane.heading + ((plane.heading - hdg > 180) ? 360 : (hdg - plane.heading > 180) ? -360 : 0)) * 3.2;
    if (x < W / 2 - 200 || x > W / 2 + 200) continue;
    const label = hdg % 90 === 0 ? headingLabel(hdg) : String(Math.round(hdg / 10)).padStart(2, "0");
    text(ctx, label, x, 32, hdg % 90 === 0 ? 21 : 15, hdg % 90 === 0 ? "#ffd166" : "#bfe6ff", "center");
    ctx.fillStyle = "#8fd8ff"; ctx.fillRect(x - 1, 48, 2, 7);
  }
  ctx.fillStyle = "#ff6b5e"; ctx.beginPath();
  ctx.moveTo(W / 2 - 9, 12); ctx.lineTo(W / 2 + 9, 12); ctx.lineTo(W / 2, 26); ctx.closePath(); ctx.fill();
  text(ctx, `${String(Math.round(plane.heading)).padStart(3, "0")}°`, W / 2, 74, 17, "#ffffff", "center");

  // Mission + score, top-left
  panel(ctx, 16, 14, 300, 92);
  text(ctx, mission.name.toUpperCase(), 32, 38, 19, mission.accent);
  text(ctx, `SCORE ${score.toLocaleString("en-US")}`, 32, 66, 24);
  text(ctx, `RINGS ${ringsHit}/${mission.rings}   ⏱ ${Math.max(0, Math.ceil(timeLeft))}s`, 32, 92, 17, "#bfe6ff");

  // Objective arrow + distance, top-right
  panel(ctx, W - 316, 14, 300, 92);
  text(ctx, objective.label, W - 32, 38, 18, "#ffd166", "right");
  text(ctx, objective.dist > 0 ? `${Math.round(objective.dist)} m` : "—", W - 32, 68, 27, "#ffffff", "right");
  ctx.save(); ctx.translate(W - 282, 72); ctx.rotate(objective.angle);
  ctx.fillStyle = "#37f4e4"; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 12); ctx.lineTo(0, 5); ctx.lineTo(-11, 12); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Airspeed tape (left) and altitude tape (right)
  drawTape(ctx, 16, H * 0.30, plane.speed, 40, 240, 20, "KT", "#37f4e4", plane.stalled ? "#ff3355" : "#ffffff");
  drawTape(ctx, W - 116, H * 0.30, altitudeFt(plane), 0, 3200, 400, "FT", "#ffd166", "#ffffff");

  // Artificial horizon, bottom centre-left of the plane
  const hx = W / 2 - 250, hy = H - 86;
  panel(ctx, hx - 52, hy - 52, 104, 104);
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 42, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-plane.bank * 0.8); ctx.translate(0, plane.pitch * 26);
  ctx.fillStyle = "#3d9be9"; ctx.fillRect(-60, -60, 120, 60);
  ctx.fillStyle = "#b07a45"; ctx.fillRect(-60, 0, 120, 60);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(-60, -1.5, 120, 3);
  ctx.restore();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 9, hy); ctx.lineTo(hx, hy + 7); ctx.lineTo(hx + 9, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();

  // Fuel / hull / throttle bars, bottom-left
  panel(ctx, 16, H - 138, 264, 122);
  drawBar(ctx, 32, H - 112, 232, "FUEL", plane.fuel / 100, plane.fuel < 22 ? "#ff3355" : "#ffb703");
  drawBar(ctx, 32, H - 76, 232, "HULL", plane.hull / 100, plane.hull < 35 ? "#ff3355" : "#2bff88");
  drawBar(ctx, 32, H - 40, 232, "THR", plane.throttle, "#37f4e4");

  // Wind + stall warnings
  if (Math.abs(plane.gust) > 0.55) text(ctx, plane.gust > 0 ? "WIND →" : "← WIND", W / 2, 104, 19, "#ffd166", "center");
  if (plane.stalled && Math.sin(time * 8) > -0.2) {
    ctx.fillStyle = "rgba(200,10,40,.85)"; roundRect(ctx, W / 2 - 130, H * 0.30, 260, 52, 12); ctx.fill();
    text(ctx, "⚠ STALL — NOSE DOWN", W / 2, H * 0.30 + 27, 21, "#ffffff", "center", 900);
  }
  if (plane.fuel < 22 && plane.fuel > 0) text(ctx, "LOW FUEL", W / 2, H * 0.30 + 76, 20, "#ffb703", "center", 900);

  // Route progress, bottom centre
  const prog = Math.min(1, plane.distance / state.routeLength);
  panel(ctx, W / 2 - 230, H - 44, 460, 30);
  ctx.fillStyle = "rgba(255,255,255,.18)"; roundRect(ctx, W / 2 - 214, H - 35, 428, 12, 6); ctx.fill();
  ctx.fillStyle = mission.accent; roundRect(ctx, W / 2 - 214, H - 35, 428 * prog, 12, 6); ctx.fill();
  text(ctx, "✈", W / 2 - 214 + 428 * prog, H - 44, 19, "#ffffff", "center");
  text(ctx, mission.goal === "land" ? "RUNWAY" : "FINISH", W / 2 + 214, H - 56, 13, "#bfe6ff", "right");
}

function drawTape(ctx, x, y, value, lo, hi, step, unit, accent, valueColor) {
  panel(ctx, x, y, 100, 240);
  text(ctx, unit, x + 50, y + 22, 15, accent, "center");
  const mid = y + 120, pxPer = 240 / (step * 6);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 34, 92, 172); ctx.clip();
  const first = Math.floor((value - step * 3) / step) * step;
  for (let v = first; v <= value + step * 3; v += step) {
    if (v < lo || v > hi) continue;
    const ty = mid + (value - v) * pxPer;
    ctx.fillStyle = "rgba(160,220,255,.7)"; ctx.fillRect(x + 12, ty - 1, 18, 2);
    text(ctx, String(v), x + 64, ty, 16, "#bfe6ff", "center", 700);
  }
  ctx.restore();
  ctx.fillStyle = "rgba(8,18,34,.92)"; roundRect(ctx, x + 8, mid - 21, 84, 42, 9); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(Math.round(value)), x + 50, mid + 1, 26, valueColor, "center", 900);
}

function drawBar(ctx, x, y, w, label, frac, color) {
  text(ctx, label, x, y, 15, "#bfe6ff");
  ctx.fillStyle = "rgba(255,255,255,.16)"; roundRect(ctx, x + 58, y - 9, w - 58, 18, 9); ctx.fill();
  ctx.fillStyle = color; roundRect(ctx, x + 58, y - 9, Math.max(0, (w - 58) * Math.min(1, frac)), 18, 9); ctx.fill();
  text(ctx, `${Math.round(frac * 100)}%`, x + w - 4, y, 14, "#ffffff", "right");
}
