# DRISHTI · Robotics practical lab

A browser lab for classrooms, written for security personnel. After joining, students choose between two doors:

- **Live virtual practical:** six robotics experiments on a 3D robot (Module 1 is a complete five-stage practical), plus the full-screen **Vision Lab**. Vision Lab shows the same site guarded by CISF through a human eye and through a camera, depth sensor, LiDAR, thermal camera, AI detection and sensor fusion, with a live decision monitor.
- **Gyaan:** seven short parts in plain language. Each part has 1–2 slides and an easy drag-and-drop check that works with touch or a mouse. The parts cover robots on land, air, sea and underwater, sensors, AI recognition, sense–think–act, the robot arm, digital twin and black box, and how CISF and robots work together.

Every page has a Back button, and the phone's back key works too.

Works on phones and laptops over any internet connection, including guest Wi-Fi. Progress is stored in Supabase, so refreshes, restarts and dropped connections do not lose work.

## Deploy

The site is static. Every host runs the same build:

| Setting | Value |
|---|---|
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `public` |
| Node | 18 or newer |

- **Vercel:** Add New → Project → import this repo. `vercel.json` already sets the commands, headers and the `/host` route.
- **Cloudflare Pages:** Workers & Pages → Create → Pages → Connect to Git → this repo, with the settings above. The build writes `_headers` and `_redirects`.
- **Netlify:** Add new site → Import from Git, with the settings above.
- **Locally:** `npm install && npm run preview`

The build downloads two sample photos (scikit-image, public domain) and the MediaPipe EfficientDet-Lite0 model from their official URLs. Fonts, the 3D engine and the MediaPipe runtime come from npm.

## Using it in class

1. The instructor opens `/host` and enters the instructor PIN (shared separately, never in this repo). The PIN can be changed from the dashboard.
2. Students open the site, then enter a name, a roll number and the 6-digit room code (or scan the QR code).
   - **Roll number:** 3–12 characters, at least 1 digit and 2 letters, e.g. `CS7` or `21AB045`.
3. Each student gets random targets, randomly chosen questions and shuffled options. Answers are checked only on the server.
4. If a tab closes or the Wi-Fi drops, the student joins again with the same name and roll and their progress comes back.
5. **End class** keeps every record. Use **Past classes** to download CSVs.

## Code

```
src/app/    the app in ordered parts (the build joins them): core + navigation, practicals, instructor
src/        3D scene (three.js), Vision Lab, Gyaan, robot types, styles
tpl/        index.html, setup screen (boot.js) and offline service worker (sw.js)
data/       UR5e mesh and sound effects as plain number lists (the build turns them back into binary)
db/         Supabase SQL: schema drishti_lab and the single RPC public.drishti_lab()
build.mjs   build script → public/
```

The backend is the Postgres function `public.drishti_lab(op, a)` in the CyberRaksha Supabase project (schema `drishti_lab`). The browser uses only the publishable key. Tables have row-level security turned on and no policies, so all access goes through the function.

## Credits

UR5e model adapted from Google DeepMind MuJoCo Menagerie (`licenses/UR5e-LICENSE.txt`). three.js, Phosphor Icons, node-qrcode, Google MediaPipe Tasks Vision, and the Manrope, Newsreader and Hind fonts: see `licenses/`. Sample photos come from scikit-image data (CC0 and public domain). Sound effects come from the SoundWeaver library, pre-rendered.
