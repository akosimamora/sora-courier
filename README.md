# sora-courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/akosimamora/sora-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/akosimamora/sora-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Sora Courier — Neon Sky Delivery.** Hana flies the mail through gold rings over island coasts at dawn, a canyon city at sunset, and a starlit night that ends on a lit runway. Arcade flight with real decisions: throttle and pitch trade speed for altitude, slow flight stalls, crosswind gusts push you off the centreline, gulls cost hull, fuel and time bonuses reward a disciplined hand, and the night landing is graded SILK to CRASH.

Three missions, three visual worlds: **Dawn Delivery** (6 rings, gulls), **Sunset Slalom** (8 tight rings, gusty wind), **Night Mail Run** (5 neon rings, then land). Instruments that look flown: compass strip, airspeed and altitude tapes, artificial horizon, fuel/hull/throttle bars, objective arrow, route progress. Synthesised engine hum and ring chimes, no audio files.

Controls: ←→/A/D bank · ↑↓ pitch · W/S throttle · SHIFT boost · SPACE brake · drag with mouse/touch · P pause · R restart · M mute.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files under `game/`, no build step, no network requests. `main.ts` hands the game in and writes the dossier with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
