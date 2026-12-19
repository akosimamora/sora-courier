// main.js — Sora Courier: fly Hana's mail plane through gold delivery rings
// over island coasts, a sunset canyon city and a starlit night, then grease
// the landing on the lit runway. Menu → sortie → debrief, keyboard + mouse.

import { MISSIONS, missionById } from "./missions.js";
import { createPlane, stepPlane, gradeLanding } from "./flight-model.js";
import { buildRoute, drawWorld, drawSky } from "./terrain.js";
import { drawAircraft, roundRect, drawStar } from "./aircraft.js";
import { drawHud } from "./hud.js";
import { initAudio, engineSound, ringChime, missBuzz, thud, fanfare, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize); resize();
// Losing the tab mid-sortie should not drain the clock or the fuel tank:
// auto-pause on hide, and let the pilot resume deliberately with P.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "fly" && !paused) {
    paused = true;
    statusEl.textContent = "Paused — press P to resume your sortie.";
  }
});

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");
const best = JSON.parse(localStorage.getItem("sora-best") || "{}");

let screen = "menu";           // menu | fly | result
let mission = MISSIONS[1], route = buildRoute(mission), plane = createPlane(mission);
let score = 0, ringsHit = 0, combo = 0, timeLeft = mission.time, elapsed = 0;
let particles = [], popups = [], shake = 0, result = null, paused = false, muted = false;
let menuHover = -1, resultButtons = [], menuCards = [];
const keys = new Set(); let drag = null;
// A key released outside the window never fires keyup here; without this the
// throttle or bank can stick on after alt-tabbing back into the sortie.
window.addEventListener("blur", () => { keys.clear(); drag = null; });

function startMission(m) {
  mission = m; route = buildRoute(m); plane = createPlane(m);
  score = 0; ringsHit = 0; combo = 0; timeLeft = m.time; elapsed = 0;
  particles = []; popups = []; result = null; paused = false; screen = "fly";
  statusEl.textContent = `${m.name}. ${m.brief}`;
}

function nextRing() { return route.rings.find((r) => !r.hit && !r.missed); }

function objective() {
  const r = nextRing();
  if (r) return { label: `RING ${route.rings.indexOf(r) + 1} OF ${mission.rings}`,
    dist: Math.max(0, r.dist - plane.distance),
    angle: Math.atan2(r.x - plane.x, 1) * 1.6 - plane.bank * 0.4 };
  if (mission.goal === "land") return { label: "LAND ON THE RUNWAY",
    dist: Math.max(0, route.runwayDist - plane.distance), angle: Math.atan2(-plane.x, 1) * 1.6 };
  return { label: "ROUTE COMPLETE", dist: 0, angle: 0 };
}

function popup(text, color = "#ffd166", big = false) {
  popups.push({ text, color, big, t: 0, x: W / 2, y: H * 0.36 });
}
function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.8, r: 3 + Math.random() * 5, kind: "spark", color });
  }
}

function finishMission(kind) {
  let title, lines = [];
  if (kind === "land") {
    const g = gradeLanding(plane);
    score += g.score; title = g.grade === "CRASH" ? "ROUGH ARRIVAL" : `${g.grade} LANDING!`;
    lines = [`Landing grade ${g.grade}  +${g.score}`, `Rings ${ringsHit}/${mission.rings}`,
      `Fuel left ${Math.round(plane.fuel)}%  ·  Hull ${Math.round(plane.hull)}%`];
    if (g.grade === "CRASH") { plane.hull = Math.min(plane.hull, 12); thud(); } else fanfare();
  } else if (kind === "crash") {
    title = "DOWN IN THE BAY"; lines = ["The mail is soggy, Hana is fine.", `Rings ${ringsHit}/${mission.rings}`]; thud();
  } else if (kind === "fuel") {
    title = "OUT OF FUEL"; lines = ["Glide home and try a lighter throttle hand.", `Rings ${ringsHit}/${mission.rings}`];
  } else {
    const timeBonus = Math.round(Math.max(0, timeLeft)) * 5;
    const fuelBonus = Math.round(plane.fuel) * 4;
    score += timeBonus + fuelBonus;
    title = ringsHit === mission.rings ? "PERFECT ROUTE!" : "DELIVERY COMPLETE";
    lines = [`Rings ${ringsHit}/${mission.rings}`, `Time bonus +${timeBonus}  ·  Fuel bonus +${fuelBonus}`,
      `Hull ${Math.round(plane.hull)}%`];
    fanfare();
  }
  const prevBest = best[mission.id] || 0;
  if (score > prevBest) { best[mission.id] = score; localStorage.setItem("sora-best", JSON.stringify(best)); }
  result = { title, lines, score, isBest: score > prevBest && prevBest > 0 };
  screen = "result";
  statusEl.textContent = `${title}. Score ${score}.`;
}

function updateFly(dt, time) {
  if (paused) return;
  elapsed += dt; timeLeft -= dt;
  const input = {
    bank: (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0),
    pitch: (keys.has("arrowup") ? 1 : 0) - (keys.has("arrowdown") ? 1 : 0),
    throttleDelta: (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0),
    boost: keys.has("shift"), brake: keys.has(" "),
  };
  if (drag) { input.bank = drag.dx; input.pitch = -drag.dy; }
  stepPlane(plane, input, mission, dt, time);
  engineSound(plane.throttle, true);
  if (plane.stalled) shake = Math.max(shake, 3);

  // Ring pass / miss as the plane crosses each ring plane.
  for (const r of route.rings) {
    if (r.hit || r.missed || plane.distance < r.dist) continue;
    const dx = plane.x - r.x, dy = plane.y - r.y;
    const err = Math.hypot(dx, dy * 1.15);
    if (err < r.r) {
      r.hit = true; ringsHit++; combo++;
      const perfect = err < r.r * 0.38;
      const pts = (perfect ? 300 : 180) + combo * 25;
      score += pts; ringChime(combo);
      popup(perfect ? `PERFECT +${pts}` : `+${pts}`, perfect ? "#37f4e4" : "#ffd166", perfect);
      burst(W / 2, H * 0.44, "#ffc300", perfect ? 40 : 24);
    } else {
      r.missed = true; combo = 0; missBuzz();
      popup("MISSED THE RING", "#ff8fa3");
    }
  }
  // Bird strike: a gull through the prop costs hull and speed.
  for (const b of route.birds) {
    if (!b.struck && Math.abs(plane.distance - b.dist) < 26 && Math.abs(plane.x - b.x) < 0.16 && Math.abs(plane.y - b.y) < 0.14) {
      b.struck = true; plane.hull -= 14; plane.speed -= 22; shake = 9;
      popup("GULL STRIKE! HULL -14", "#ff8fa3"); burst(W / 2, H * 0.62, "#ffffff", 20); thud();
    }
  }
  if (plane.y <= 0.02 && plane.pitch < -0.3 && plane.speed > 165) { plane.hull -= dt * 60; shake = Math.max(shake, 6); }

  if (plane.crashed || plane.hull <= 0) return finishMission("crash");
  if (mission.goal === "land" && plane.distance >= route.runwayDist) {
    if (plane.y < 0.30) { plane.landed = true; return finishMission("land"); }
    if (plane.distance > route.runwayDist + 900) { popup("TOO HIGH — GO AROUND!", "#ff8fa3", true); plane.distance = route.runwayDist - 2600; }
  }
  if (mission.goal === "rings" && plane.distance >= route.length) return finishMission("done");
  if (plane.fuel <= 0 && plane.speed < 62) return finishMission("fuel");
  if (timeLeft <= 0) return finishMission(mission.goal === "land" && plane.y < 0.3 ? "land" : "done");
}

function updateFx(dt) {
  for (const p of particles) { p.t = (p.t || 0) + dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.kind === "spark" ? 190 : -14) * dt; }
  particles = particles.filter((p) => p.t < p.life);
  for (const p of popups) p.t += dt;
  popups = popups.filter((p) => p.t < 1.5);
  shake = Math.max(0, shake - dt * 26);
}

function drawFly(time) {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawWorld(ctx, mission, route, plane, W, H, time);
  // Speed streaks at boost / high speed
  if (plane.speed > 168) {
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const x = (i * 197 + time * 900) % W, y = (i * 131) % H;
      if (Math.abs(x - W / 2) < 190 && y > H * 0.42) continue;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 46, y + 14); ctx.stroke();
    }
  }
  drawAircraft(ctx, plane, W, H, time, particles);
  for (const p of particles) {
    const a = 1 - (p.t || 0) / p.life;
    ctx.globalAlpha = a * (p.kind === "trail" ? 0.34 : 0.95);
    ctx.fillStyle = p.color || "#ffffff";
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.kind === "trail" ? 1 + (p.t || 0) * 2.4 : 1), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, { plane, mission, score, ringsHit, timeLeft, objective: objective(), routeLength: route.length }, W, H, time);
  for (const p of popups) {
    const a = p.t < 0.15 ? p.t / 0.15 : Math.max(0, 1 - (p.t - 0.9) / 0.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color; ctx.font = `900 ${p.big ? 54 : 38}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 10;
    ctx.fillText(p.text, p.x, p.y - p.t * 46); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  if (paused) overlay("PAUSED", "P resume · R restart · Esc menu");
  if (elapsed < 6 && !shotMode) {
    ctx.fillStyle = "rgba(8,18,34,.55)"; roundRect(ctx, W / 2 - 330, H - 96, 660, 40, 12); ctx.fill();
    ctx.fillStyle = "#eaf6ff"; ctx.font = "700 19px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("←→ bank · ↑↓ pitch · W/S throttle · SHIFT boost · SPACE brake", W / 2, H - 70);
  }
  ctx.restore();
}

function overlay(title, sub) {
  ctx.fillStyle = "rgba(5,10,24,.62)"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 64px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(title, W / 2, H * 0.44);
  ctx.font = "700 23px system-ui, sans-serif"; ctx.fillStyle = "#bfe6ff";
  ctx.fillText(sub, W / 2, H * 0.44 + 52);
}

function drawMenu(time) {
  // Sunset hero backdrop with the plane banking through a ring.
  mission = MISSIONS[1]; if (route.id !== "menu") { route = Object.assign(buildRoute(mission, 3), { id: "menu" }); route.rings.forEach((r) => { r.hit = true; }); }
  plane.distance = 2600 + Math.sin(time * 0.24) * 60; plane.x = -0.08; plane.y = 0.48;
  plane.bank = Math.sin(time * 0.5) * 0.32; plane.pitch = 0.06; plane.throttle = 0.72; plane.speed = 142;
  drawWorld(ctx, mission, route, plane, W, H, time);
  drawAircraft(ctx, plane, W, H * 0.80, time, particles);
  const shade = ctx.createLinearGradient(0, 0, 0, H * 0.52);
  shade.addColorStop(0, "rgba(10,8,40,.55)"); shade.addColorStop(1, "rgba(10,8,40,0)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H * 0.52);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166"; ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText("✦  N E O N   S K Y   D E L I V E R Y  ✦", W / 2, 58);
  ctx.font = "900 104px system-ui, sans-serif";
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 18; ctx.fillStyle = "#ffffff";
  ctx.fillText("SORA COURIER", W / 2, 150); ctx.shadowBlur = 0;
  ctx.font = "700 24px system-ui, sans-serif"; ctx.fillStyle = "#ffe9c9";
  ctx.fillText("Hana flies the mail through gold rings — dawn, sunset, and the night runway.", W / 2, 192);

  menuCards = [];
  const cw = Math.min(372, W * 0.30), ch = 172, gap = 22;
  const totalW = cw * 3 + gap * 2, x0 = W / 2 - totalW / 2, y0 = H - ch - 86;
  MISSIONS.forEach((m, i) => {
    const x = x0 + i * (cw + gap), hover = menuHover === i;
    const y = y0 - (hover ? 10 : 0);
    menuCards.push({ x, y, w: cw, h: ch, mission: m });
    ctx.fillStyle = hover ? "rgba(16,30,58,.94)" : "rgba(10,20,42,.86)";
    roundRect(ctx, x, y, cw, ch, 18); ctx.fill();
    ctx.strokeStyle = m.accent; ctx.lineWidth = hover ? 4 : 2.5; ctx.stroke();
    const sky = ctx.createLinearGradient(x, y, x, y + 62);
    sky.addColorStop(0, m.sky[0]); sky.addColorStop(1, m.sky[2]);
    ctx.fillStyle = sky; roundRect(ctx, x + 10, y + 10, cw - 20, 52, 12); ctx.fill();
    ctx.fillStyle = m.sun.color; ctx.beginPath(); ctx.arc(x + cw - 52, y + 36, 17, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ffc300"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + 58, y + 36, 19, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "900 25px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(m.name, x + 18, y + 92);
    ctx.font = "600 16.5px system-ui, sans-serif"; ctx.fillStyle = "#cfe6ff";
    wrapText(m.brief, x + 18, y + 118, cw - 36, 21);
    ctx.font = "800 16px system-ui, sans-serif"; ctx.fillStyle = m.accent;
    ctx.fillText(best[m.id] ? `BEST ${best[m.id].toLocaleString("en-US")}  ·  FLY ▸` : "FLY ▸", x + 18, y + ch - 16);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "700 19px system-ui, sans-serif";
  ctx.fillText("Click a mission or press 1 · 2 · 3    —    ←→ bank · ↑↓ pitch · W/S throttle · SHIFT boost · M mute", W / 2, H - 34);
}

function wrapText(s, x, y, maxW, lh) {
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, yy); line = ""; yy += lh; }
    line += w + " ";
  }
  ctx.fillText(line, x, yy);
}

function drawResult(time) {
  drawWorld(ctx, mission, route, plane, W, H, time);
  drawAircraft(ctx, plane, W, H, time, null);
  ctx.fillStyle = "rgba(5,10,24,.58)"; ctx.fillRect(0, 0, W, H);
  const bw = 640, bh = 430, x = W / 2 - bw / 2, y = H / 2 - bh / 2;
  ctx.fillStyle = "rgba(10,22,44,.94)"; roundRect(ctx, x, y, bw, bh, 24); ctx.fill();
  ctx.strokeStyle = mission.accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "900 52px system-ui, sans-serif";
  ctx.fillText(result.title, W / 2, y + 78);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 76px system-ui, sans-serif";
  ctx.fillText(result.score.toLocaleString("en-US"), W / 2, y + 158);
  ctx.font = "800 19px system-ui, sans-serif"; ctx.fillStyle = mission.accent;
  ctx.fillText(result.isBest ? "★ NEW BEST ★" : `BEST ${(best[mission.id] || result.score).toLocaleString("en-US")}`, W / 2, y + 196);
  ctx.font = "700 23px system-ui, sans-serif"; ctx.fillStyle = "#d9efff";
  result.lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 244 + i * 36));
  resultButtons = [];
  const labels = [["FLY AGAIN (R)", () => startMission(mission)],
    ["NEXT MISSION ▸", () => startMission(MISSIONS[(MISSIONS.indexOf(mission) + 1) % 3])],
    ["MENU (Esc)", () => { screen = "menu"; }]];
  labels.forEach(([label, fn], i) => {
    const bx = W / 2 - 300 + i * 208, by = y + bh - 72;
    resultButtons.push({ x: bx, y: by, w: 196, h: 50, fn });
    ctx.fillStyle = i === 1 ? mission.accent : "rgba(255,255,255,.14)";
    roundRect(ctx, bx, by, 196, 50, 13); ctx.fill();
    ctx.fillStyle = i === 1 ? "#14213d" : "#ffffff"; ctx.font = "900 19px system-ui, sans-serif";
    ctx.fillText(label, bx + 98, by + 32);
  });
}

// ---- input ---------------------------------------------------------------
window.addEventListener("keydown", (e) => {
  initAudio();
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  if (screen === "menu" && ["1", "2", "3"].includes(k)) startMission(MISSIONS[Number(k) - 1]);
  else if (screen === "fly") {
    if (k === "p") paused = !paused;
    if (k === "r") startMission(mission);
    if (k === "escape") screen = "menu";
    if (k === "m") muted = toggleMute();
  } else if (screen === "result") {
    if (k === "r") startMission(mission);
    if (k === "escape" || k === "enter") screen = "menu";
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointermove", (e) => {
  if (screen === "menu") menuHover = menuCards.findIndex((c) => e.clientX >= c.x && e.clientX <= c.x + c.w && e.clientY >= c.y && e.clientY <= c.y + c.h);
  if (drag) { drag.dx = Math.max(-1, Math.min(1, (e.clientX - drag.x0) / 160)); drag.dy = Math.max(-1, Math.min(1, (e.clientY - drag.y0) / 160)); }
});
canvas.addEventListener("pointerdown", (e) => {
  initAudio();
  if (screen === "menu") {
    const c = menuCards.find((c) => e.clientX >= c.x && e.clientX <= c.x + c.w && e.clientY >= c.y && e.clientY <= c.y + c.h);
    if (c) startMission(c.mission);
  } else if (screen === "result") {
    const b = resultButtons.find((b) => e.clientX >= b.x && e.clientX <= b.x + b.w && e.clientY >= b.y && e.clientY <= b.y + b.h);
    if (b) b.fn();
  } else drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
});
window.addEventListener("pointerup", () => { drag = null; });

// ---- screenshot poses: the game's full visual range, honestly rendered ---
function setupShot(name) {
  if (name === "menu") { screen = "menu"; return; }
  const conf = {
    cover: { m: "sunset", ring: 2, back: 760, bank: -0.38, pitch: 0.10, score: 1450, hit: 3, speed: 151, thr: 0.8, fuel: 71, popup: "PERFECT +375" },
    day: { m: "dawn", ring: 1, back: 900, bank: 0.30, pitch: 0.14, score: 620, hit: 2, speed: 128, thr: 0.64, fuel: 84, popup: "+230" },
    night: { m: "night", ring: -1, back: 0, bank: 0.10, pitch: -0.08, score: 1980, hit: 5, speed: 96, thr: 0.42, fuel: 47, popup: "RUNWAY IN SIGHT" },
  }[name] || {};
  startMission(missionById(conf.m || "sunset"));
  score = conf.score; ringsHit = conf.hit; elapsed = 30; timeLeft = 84;
  plane.bank = conf.bank; plane.pitch = conf.pitch; plane.speed = conf.speed;
  plane.throttle = conf.thr; plane.fuel = conf.fuel; plane.hull = 92;
  if (conf.ring >= 0) {
    const r = route.rings[conf.ring];
    route.rings.forEach((rr, i) => { if (i < conf.ring) rr.hit = true; });
    plane.distance = r.dist - conf.back; plane.x = r.x + 0.34; plane.y = r.y - 0.05;
    plane.heading = 88;
  } else {
    route.rings.forEach((rr) => { rr.hit = true; });
    plane.distance = route.runwayDist - 950; plane.x = 0.12; plane.y = 0.40; plane.heading = 91;
  }
  popup(conf.popup, "#37f4e4", true); popups[0].t = 0.35;
  burst(W / 2 - 190, H * 0.40, "#ffc300", 22);
  for (const p of particles) p.t = 0.25;
}
if (shotMode) setupShot(shotMode);

// ---- main loop -------------------------------------------------------------
let last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (!shotMode) {
    if (screen === "fly") updateFly(dt, time);
    updateFx(dt);
  }
  if (screen === "menu") drawMenu(time);
  else if (screen === "result") drawResult(time);
  else drawFly(time);
  if (shotMode && ++frames === 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__sora = { startMission, get state() { return { screen, score, ringsHit, plane, mission: mission.id }; } };
