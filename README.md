# 3D Frogger

A browser-based 3D remake of the classic Konami arcade game, built with Three.js.

**Play on the hub:** https://mark-e-mark-1.github.io/Mark-e-Mark/3d-frogger/

**Source:** https://github.com/Mark-e-Mark-1/3d-frogger

## Play locally

```bash
npm install
npm run dev
```

To host, use -- --host

Open the local URL Vite prints (usually `http://localhost:5173`). Click **Start Game** once to unlock audio.

> Note: production builds use `base: '/Mark-e-Mark/3d-frogger/'` for GitHub Pages. For a standalone deploy, change `vite.config.ts` accordingly.

## Controls

| Input | Action |
|--------|--------|
| Arrow keys / WASD | Hop |
| Swipe (touch) | Hop |
| On-screen pad | Hop (phones/tablets) |

## Classic features included

- Five traffic lanes and five river lanes
- Diving turtles, logs, alligators
- Five homes with flies (bonus) and home alligators (hazard)
- Lady frog escort bonus
- Timer, lives, scoring, level clear (1000 pts)
- Extra life at 20,000 points
- Snakes on the median from level 3
- Difficulty ramps with level

## Stack

- Vite + TypeScript
- Three.js (WebGL)
- Procedural Web Audio music & SFX
