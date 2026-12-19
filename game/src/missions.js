// missions.js — the three sorties of Sora Courier. Each mission is a full
// visual world (dawn coast, sunset canyon city, night runway) with its own
// goal mix, so the game never looks like one empty sky.

export const MISSIONS = [
  {
    id: "dawn",
    name: "1 · Dawn Delivery",
    brief: "Morning mail over the island coast. Thread 6 gold rings, mind the gulls.",
    sky: ["#7ec8f7", "#cfeeff", "#fff3d6"], sun: { x: 0.78, y: 0.30, r: 46, color: "#fff2b0" },
    sea: "#1b7fae", seaHi: "#39b6d9", land: "#3fae6a", landHi: "#7ed491", rock: "#8a7a63",
    city: "#f2e3c6", cityRoof: "#e0664f", cloud: "rgba(255,255,255,.92)", haze: "rgba(210,240,255,.35)",
    rings: 6, ringGap: 520, wind: 0.25, birds: 5, fuel: 100, time: 150,
    goal: "rings", accent: "#ffb703",
  },
  {
    id: "sunset",
    name: "2 · Sunset Slalom",
    brief: "Rush-hour parcels through the canyon city. 8 tight rings, gusty crosswind.",
    sky: ["#3b2a6e", "#c94f7c", "#ffb35c"], sun: { x: 0.50, y: 0.52, r: 74, color: "#ffd166" },
    sea: "#274b73", seaHi: "#e07a5f", land: "#7a4a3a", landHi: "#c97b4a", rock: "#5d3a52",
    city: "#3d2c54", cityRoof: "#ffb35c", cloud: "rgba(255,170,140,.85)", haze: "rgba(255,150,90,.28)",
    rings: 8, ringGap: 430, wind: 0.85, birds: 3, fuel: 92, time: 140,
    goal: "rings", accent: "#ff5d8f",
  },
  {
    id: "night",
    name: "3 · Night Mail Run",
    brief: "Last post under the stars. 5 neon rings, then land on the lit runway.",
    sky: ["#050914", "#101c3f", "#27406e"], sun: { x: 0.82, y: 0.20, r: 34, color: "#f4f6ff" },
    sea: "#0a2340", seaHi: "#1d4e79", land: "#123524", landHi: "#1f5c3d", rock: "#1b2a3d",
    city: "#16233d", cityRoof: "#ffd166", cloud: "rgba(40,60,110,.8)", haze: "rgba(60,90,160,.25)",
    rings: 5, ringGap: 560, wind: 0.45, birds: 0, fuel: 100, time: 170,
    goal: "land", accent: "#37f4e4",
  },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}
