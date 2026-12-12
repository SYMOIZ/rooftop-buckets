# Rooftop Buckets

A 60-second 3D basketball shootout on a city rooftop at dusk. It runs in the browser on desktop and phone.

**Play it: https://rooftop-buckets.vercel.app**

![A swish on the rooftop court](screenshots/desktop-swish.jpg)

## Features

- Swipe or keyboard shooting with rim and backboard physics
- Nine shooting spots; the camera moves to each one
- Streak multiplier up to x4, long-range and swish bonuses
- Double points in the last ten seconds
- Pause, mute and a best score saved in your browser
- Art and sound generated in code, with no asset downloads

## How to play

| Action | Touch / mouse | Keyboard |
| --- | --- | --- |
| Shoot | Swipe or drag up | Space |
| Aim | Drift left or right while swiping | Left / Right arrows |
| Power | Length of the swipe (a quarter of the screen is ideal) | Up / Down arrows |
| Pause | Pause button | P or Esc |
| Mute | Sound button | M |

A basket is worth 2 points, or 3 from long range, plus 1 for a swish. Every three makes in a row raise the multiplier.

## Screenshots

| Menu | Paused |
| --- | --- |
| ![Main menu](screenshots/desktop-menu.jpg) | ![Pause screen](screenshots/desktop-paused.jpg) |

| Phone menu | Phone gameplay | Game over |
| --- | --- | --- |
| <img src="screenshots/mobile-menu.png" width="240" alt="Menu on a phone-sized screen"> | <img src="screenshots/mobile-gameplay.png" width="240" alt="Gameplay on a phone-sized screen"> | <img src="screenshots/mobile-game-over.png" width="240" alt="Final score screen"> |

Desktop images were captured from the live site. Phone-sized and game-over images were captured from the production build in an emulated mobile browser.

## Technology

JavaScript, [three.js](https://threejs.org/), [Vite](https://vite.dev/), Web Audio API. Hosted on Vercel.

## Run locally

Needs Node.js 20.19 or newer.

```bash
git clone https://github.com/SYMOIZ/rooftop-buckets.git
cd rooftop-buckets
npm install
npm run dev
```

## Test, build and deploy

```bash
npm test          # physics and scoring tests
npm run build     # output in dist/
npm run preview   # serve the build locally
```

The optional browser test needs Python, Playwright and Google Chrome:
`python3 tests/smoke.py http://localhost:4173`

Deployment: the repository is connected to Vercel with the Vite preset, so every push to `main` publishes. No environment variables are needed.

## Credits and license

Developed by Syed Moiz Musharraf with AI assistance (Claude).

Copyright (c) 2026 Syed Moiz Musharraf. All rights reserved. See [LICENSE](LICENSE). Third-party software is listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
