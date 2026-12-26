# K A Pranav — Interactive 3D Room Portfolio

An interactive 3D portfolio built with **React**, **TypeScript**, **Three.js**, **Tailwind CSS**, and **Vite**. Walk around a first-person bedroom, step into a retro desktop OS to browse projects and mini-games, look out onto a dynamic Japanese village, or enter an attached sci-fi armor lab and training dome.

Runs completely client-side in the browser—no backend or API keys (such as `GEMINI_API_KEY`) are required.

---

## Features

### 3D Bedroom & Interactive Environment
- **First-person exploration** with collision detection, proximity callouts, and toggleable UI tips.
- **Interactive room objects**: desk lamp, night lamp, ceiling light, curtains, kickable basketball, powerable gaming PC, and a vinyl turntable.
- **Room Music Player**: open the turntable to play local audio files (`MP3`, `WAV`, `OGG`, `M4A`)—shared with the PC's Media Player—or toggle the built-in ambient vinyl synthesizer.
- **Procedural Web Audio engine** (`src/audio/soundEngine.ts`): synthesized UI clicks, boot/shutdown chimes, PC fan ambience, door/blast-gate SFX, suit audio, and vinyl chords with zero external audio files.

### Outdoor Japanese Village & Weather System
- Visible beyond the bedroom curtains with rolling terrain, pond and fish, flora, village architecture, and rising chimney smoke.
- Cycling day/night sky shader and weather states (`clear`, `rain`, `thunder`, `sakura`).

### Sci-Fi Armor Lab & Training Dome
- Open the bedroom door to enter the **Armor Lab** housing the **Mark LXXXV** combat suit (`/models/iron_man_fortnite.glb`).
- Open the twin blast gate to enter a 160m diameter × 80m tall testing dome populated with **6 patrolling combat mechs** (`/models/victor_von_doom.glb`) and **12 drones**.
- Equipping the suit enables flight, repulsor beams, a targeting HUD, and three cooldown-based abilities:
  - **Helix Unibeam Cannon** (`Q`)
  - **Shoulder Micro-Volley** (`X`)
  - **Tri-Core Surge** (`V`)

### Retro Virtual Desktop OS (PC Mode)
Sit at the desk PC to open a Windows 95/98-inspired virtual desktop with draggable windows, persistent wallpapers (6 options) and themes (6 options) saved in `localStorage`, and built-in apps:
- **Portfolio Apps**: About Me, Projects, Skills, Experience, and Contact
- **Utilities**: File Manager (virtual `C:\` filesystem), Notepad, Recycle Bin, Display Properties, and **PranavNet Explorer** (built-in browser with YouTube embed conversion and external-link fallback for frame-blocked sites)
- **MS-DOS Prompt / Terminal**: supports `help`, `dir`/`ls`, `cd`, `type`/`cat`, `pwd`, `whoami`, `about`, `projects`, `skills`, `experience`, `contact`, `open <app>`, `neofetch`, `tree`, `matrix`, `calc`, `date`, `cls`/`clear`, and `exit`
- **Classic Media Player**: plays local audio and video files shared with the room turntable
- **Mini-Games**: Minesweeper, Snake, Brick Breaker, and Turbo Highway Racing

### Performance & Asset Loading
- **Adaptive quality tiers** (`low` / `medium` / `high` in `src/scene/graphicsQuality.ts`) tune pixel ratio, shadows, clearcoat, ambient occlusion textures, and grass density based on device hardware and WebGL renderer.
- **GLTF loader with Draco & Meshopt support** (`src/scene/loadGltfWithRetry.ts`) using local decoders in `public/draco/` and automatic retry on transient load errors.

---

## Controls

### Room & Exploration
| Key / Input | Action |
| --- | --- |
| `W` `A` `S` `D` / Arrow Keys | Walk / move |
| `Shift` | Move faster / boost |
| `Click` | Lock cursor & look around (or click highlighted objects) |
| `E` | Interact (PC, audio, lamps, curtains, doors, suits) |
| `Esc` | Free cursor, close music player, or stand up from PC |

### Armor Suit Mode (after equipping in the Armor Lab)
| Key / Input | Action |
| --- | --- |
| `F` or double-tap `Space` | Toggle flight |
| `Space` / `C` (or `Ctrl`) | Ascend / descend while flying |
| `Left Click` | Fire repulsor beam |
| `Q` | Helix Unibeam Cannon |
| `X` | Shoulder Micro-Volley |
| `V` | Tri-Core Surge |
| `U` | Remove suit |
| `R` | Reset drones & mechs |

---

## Tech Stack

- **UI & Framework**: React 19, TypeScript, Tailwind CSS v4, `lucide-react`
- **3D Engine**: Three.js (`GLTFLoader`, `DRACOLoader`, `MeshoptDecoder`, `SkeletonUtils`)
- **Audio**: Web Audio API (procedural synthesis)
- **Build Tool**: Vite 8

---

## Getting Started

**Prerequisites:** [Node.js](https://nodejs.org/) (or [Bun](https://bun.sh/), as `bun.lock` is included)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite dev server on port `3000` (`--host=0.0.0.0`) |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes the `dist/` directory |

---

## Project Structure

```text
├── index.html                  # App entry HTML & metadata
├── package.json                # Dependencies and npm scripts
├── vercel.json                 # Immutable caching & MIME headers for /models/*.glb
├── vite.config.ts              # Vite config (React, Tailwind, optional src/assets copy)
├── public/
│   ├── pranav-portrait.jpg     # Portrait displayed in portfolio / monitor
│   ├── draco/                  # Local Draco decoder JS & WASM files
│   └── models/
│       ├── iron_man_fortnite.glb
│       ├── victor_von_doom.glb
│       └── anime-boy.glb       # Present in public/models (currently unused)
└── src/
    ├── App.tsx                 # Top-level state, HUD, music drawer & desktop toggle
    ├── main.tsx                # React mount point
    ├── index.css               # Global styles & HUD/paper-note styling
    ├── audio/
    │   └── soundEngine.ts      # Procedural Web Audio synthesizer
    ├── data/
    │   ├── portfolio.ts        # Profile, projects, experience, skills, wallpapers & themes
    │   └── filesystem.ts       # Virtual C:\ filesystem for File Manager & Terminal
    ├── components/
    │   ├── ErrorBoundary.tsx
    │   ├── RoomCanvas.tsx      # Three.js renderer loop, physics, camera, combat & HUD hooks
    │   └── windows/
    │       ├── VirtualDesktop.tsx
    │       ├── WindowFrame.tsx
    │       ├── DesktopWallpaper.tsx
    │       ├── RetroIcons.tsx
    │       └── apps/           # Portfolio, Explorer, Notepad, Browser, Terminal, Media & Games
    └── scene/
        ├── buildBedroom.ts     # Bedroom geometry, furniture, lighting & interactables
        ├── buildSciFiLab.ts    # Armor lab, blast gate, 160m dome & drone targets
        ├── buildSuits.ts       # Armor specs & procedural panel/carbon textures
        ├── buildRobots.ts      # Combat mech loading, cloning & skeletal walk animation
        ├── buildJapaneseVillage.ts
        ├── buildGrass.ts
        ├── buildWeatherSky.ts  # Sky shader, day/night cycle & weather transitions
        ├── graphicsQuality.ts  # Hardware tier detection & AO texture helpers
        ├── loadGltfWithRetry.ts
        ├── textures.ts         # Procedural room & monitor screen textures
        └── village/            # Architecture, flora, water/fish & village textures
```

---

## Deployment

`vercel.json` is included to serve `/models/*.glb` with `Content-Type: model/gltf-binary` and `Cache-Control: public, max-age=31536000, immutable`.

To deploy to any static host, run `npm run build` and upload the contents of `dist/`.

---

## Author

**K A Pranav** — Full Stack Developer
- Location: Thiruvananthapuram, Kerala, India
- Email: `kapranav011@gmail.com`
- GitHub: [github.com/KAPRANAV](https://github.com/KAPRANAV)
- LinkedIn: [linkedin.com/in/k-a-pranav-4613b7377](https://www.linkedin.com/in/k-a-pranav-4613b7377)
