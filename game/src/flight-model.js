// flight-model.js — arcade flight physics that still rewards discipline:
// throttle sets airspeed, bank turns the heading, pitch trades speed for
// altitude, too slow stalls, fuel and hull turn every sortie into decisions.

export function createPlane(mission) {
  return {
    x: 0,            // lateral offset from the route centreline, -1..1
    y: 0.45,         // height above the terrain, 0..1 (0 = ground)
    heading: 90,     // degrees, 90 = east along the route
    speed: 118,      // knots
    throttle: 0.62,  // 0..1
    bank: 0, pitch: 0,
    fuel: mission.fuel, hull: 100,
    distance: 0,     // metres flown along the route
    stalled: false, crashed: false, landed: false,
    gust: 0,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// input: {bank:-1..1, pitch:-1..1, throttleDelta, boost, brake}
export function stepPlane(p, input, mission, dt, time) {
  if (p.crashed || p.landed) return;
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const targetSpeed = 42 + p.throttle * 128 + (input.boost ? 38 : 0) - (input.brake ? 34 : 0);
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.9);
  p.speed -= input.pitch * dt * 26;                 // climb bleeds speed
  p.stalled = p.speed < 58;
  const authority = clamp(p.speed / 110, 0.35, 1.15); // controls answer at every speed, weaker slow
  p.bank += (input.bank * 0.95 - p.bank) * Math.min(1, dt * 5);
  p.pitch += (input.pitch - p.pitch) * Math.min(1, dt * 4);
  p.heading = (p.heading + p.bank * authority * dt * 34 + 360) % 360;
  // Crosswind gusts push the plane off the centreline; bank fights back.
  p.gust = Math.sin(time * 0.7) * mission.wind + Math.sin(time * 1.9) * mission.wind * 0.4;
  p.x = clamp(p.x + (p.bank * authority * 0.55 + p.gust * 0.10) * dt, -1.15, 1.15);
  const lift = p.stalled ? -0.34 : p.pitch * 0.42 * authority;
  p.y = clamp(p.y + lift * dt, 0, 1);
  if (p.y <= 0.001 && p.pitch < -0.15 && p.speed > 150) { p.hull -= 55; }
  p.distance += p.speed * 0.514 * dt * 3.2;         // route metres (arcade scale)
  p.fuel = Math.max(0, p.fuel - dt * (0.55 + p.throttle * 1.15 + (input.boost ? 1.6 : 0)));
  if (p.fuel <= 0) { p.throttle = 0; }
  if (p.hull <= 0) p.crashed = true;
}

export function altitudeFt(p) { return Math.round(120 + p.y * 2880); }
export function headingLabel(deg) {
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round(deg / 45) % 8];
}

// Landing grade: gentle sink + centred + sane speed reads as a good landing.
export function gradeLanding(p) {
  if (p.speed > 150 || Math.abs(p.x) > 0.85) return { grade: "CRASH", score: 0 };
  const centre = 1 - Math.abs(p.x);
  const speedScore = clamp(1 - Math.abs(p.speed - 88) / 70, 0, 1);
  const total = Math.round((centre * 0.55 + speedScore * 0.45) * 1000);
  const grade = total > 820 ? "SILK" : total > 600 ? "SMOOTH" : total > 380 ? "FIRM" : "ROUGH";
  return { grade, score: total };
}
