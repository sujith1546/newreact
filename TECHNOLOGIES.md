# Technologies Reference — Motion, UI & Interactive Polish

A curated catalog of motion, gesture, graphics, audio, and native browser technologies for this portfolio. Reference this file anytime in a prompt — for example:

> *"Build the mobile project details sheet using the best-fit tech from `TECHNOLOGIES.md`."*

---

## Selection Rules (Always Follow)

- **Prefer already-installed packages first** before adding a new dependency.
- **Check `prefers-reduced-motion`** for every animation, shader, or sound effect.
- **Gate heavy GPU/canvas effects** on `document.documentElement.dataset.tier === 'high'` so low-power phones stay smooth.
- **Avoid overlapping libraries** — do not stack GSAP, React Spring, and Motion for the same UI task, or add Three.js when `cobe` or a tiny shader already covers the need.
- **Zero-KB native CSS/browser features** take priority whenever browser support fits with a clean fallback.

---

## Already Installed Stack (`package.json`)

| Name | Package | Version | Currently used for |
|---|---|---|---|
| **Motion** | `framer-motion` | `^12.42.2` | Everyday React UI transitions, `layoutId`, gestures, `useScroll`, `AnimatePresence` |
| **Anime.js** | `animejs` | `^5.1.0` | Lightweight SVG path drawing (`src/components/mobile/journeyExtras.jsx`) |
| **Lenis** | `lenis` | `^1.3.32` | Smooth inertial scroll-to-card navigation (`src/components/mobile/journeyExtras.jsx`) |
| **Lottie** | `lottie-web` | `^5.13.0` | Vector JSON checkmark animation (`src/components/mobile/journeyExtras.jsx`) |
| **Cobe** | `cobe` | `^2.0.1` | Lightweight WebGL globe (instead of full Three.js) |
| **Canvas Confetti** | `canvas-confetti` | `^1.9.4` | Celebration burst effects |
| **D3-Geo + TopoJSON** | `d3-geo` / `topojson-client` | `^3.1.2` / `^3.1.0` | Dotted world reach map (`LocationSection.jsx`) |
| **Recharts** | `recharts` | `^3.9.2` | Charts and data visualizations |
| **Radix UI** | `@radix-ui/react-dialog` / `react-accordion` | `^1.3.6` / `^1.2.20` | Accessible dialog & accordion primitives |
| **Icon Libraries** | `lucide-react` / `@tabler/icons-react` / `react-icons` | `^1.24.0` / `^3.44.0` / `^5.7.0` | Crisp tree-shaken inline SVG icons |

---

## 1. Core Animation & 3D

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **Motion** (`framer-motion`) | Installed | Core | Everyday React UI animation | Cards, taps, entry effects, `layoutId` tabs, `AnimatePresence`, scroll reveals |
| **Anime.js** (`animejs`) | Installed | Light | Lightweight effects & SVG lines | Drawing route paths, logos, staggered grids, line traces |
| **Lenis** (`lenis`) | Installed | Light | Smooth scrolling | Softer inertial scroll across sections or scroll-to-card navigation |
| **Lottie** (`lottie-web`) | Installed | Medium | Ready-made designer animations | Animated icons, ticks, and compact vector illustrations |
| **GSAP** (`gsap`) | Not installed | Medium | Complex, timed scroll sequences | Pinned cinematic hero or multi-element scrubbed storytelling *(skip unless Motion falls short)* |
| **React Spring** (`@react-spring/web`) | Not installed | Medium | Physics-based movement | Heavily draggable/bouncy physics widgets *(overlaps with Motion springs)* |
| **Rive** (`@rive-app/react-canvas`) | Not installed | Medium | Interactive state-machine graphics | One signature interactive element — e.g., Atom AI badge reacting to tap/hover/typing |
| **Three.js / React Three Fiber** (`three`, `@react-three/fiber`) | Not installed | Heavy | Full 3D scenes in the browser | Single hero 3D scene *(heavy on mobile GPU/battery; prefer `cobe` or `OGL`)* |

---

## 2. Gesture, Drawer & Navigation Polish

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **Vaul** (`vaul`) | Not installed | Tiny | Native iOS-style bottom sheets | Mobile drawers (menu, project details, GitHub, filters) with velocity drag-to-dismiss |
| **Embla Carousel** (`embla-carousel-react`) | Not installed | Tiny | Butter-smooth touch carousels | Project cards and moments gallery with real momentum snapping |
| **Sonner** (`sonner`) | Not installed | Tiny | Crisp stacked toast notifications | Copy-email, rating saved, theme changed, offline/update-ready alerts |
| **cmdk** (`cmdk`) | Not installed | Tiny | Fast keyboard command menus | Upgrading desktop `Cmd+K` palette with instant fuzzy filtering |

---

## 3. Data, Graphics & Shaders

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **NumberFlow** (`@number-flow/react`) | Not installed | Tiny | Mechanical rolling digits | Live metrics (`8.7 CGPA`, `600+`, `87%`, `0.883 R²`, `5.0★`, IST clock) |
| **OGL** (`ogl`) | Not installed | ~10 KB | Tiny WebGL shaders | Soft fluid mesh/aurora or subtle noise grain behind the hero (`data-tier="high"` only) |
| **Rough.js** (`roughjs`) | Not installed | Small | Hand-drawn SVG sketches | Annotated arrows, circles, or highlights around project stats & education notes |
| **PixiJS** (`pixi.js`) | Not installed | Heavy | Ultra-fast 2D canvas particles | Complex interactive physics/constellation canvas *(overkill for simple node graphs)* |

---

## 4. Creative Typography & Tactile Feel

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **SplitType** (`split-type`) | Not installed | Tiny | Per-word / per-character reveals | Staggered editorial reveal on hero headline and section titles *(or CSS + Motion)* |
| **Atropos** (`atropos`) | Not installed | Tiny | 3D parallax glare cards | Subtle gyro/pointer tilt on desktop project cards or certificates |
| **Howler.js** (`howler`) / **Web Audio API** | Not installed | Tiny / **0 KB** | Crisp micro-sound effects | Subtle mechanical clicks/pops wired to existing `uiAudio` setting |
| **Paper Shaders / Mesh Gradient** (`@paper-design/shaders-react`) | Not installed | Small | Organic animated gradients | Calm moving light behind dark-mode HeroCard or Welcome card |

---

## 5. Native Browser Technologies (0 KB)

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **CSS Scroll-Driven Animations** (`animation-timeline: scroll()` / `view()`) | Browser native | **0 KB** | Compositor-thread scroll reveals | Progress bars, subtle parallax, fade/rise reveals without JS scroll listeners |
| **View Transitions API** (`document.startViewTransition`) | Browser native | **0 KB** | Smooth DOM & page morphs | Crossfades/shared-element transitions on route or theme switches *(with fallback)* |
| **CSS `@starting-style`** | Browser native | **0 KB** | Animating from `display: none` | Pure-CSS modal, tooltip, and popover enter animations |
| **CSS `interpolate-size: allow-keywords`** | Browser native | **0 KB** | Animating `height: 0` → `auto` | Accordions like `"How it works"` with zero JS measurement |
| **CSS Scroll-Snap** (`scroll-snap-type`) | Browser native | **0 KB** | Crisp horizontal card snapping | Tag strips, project slides, certificates strip |
| **Popover API + CSS Anchor Positioning** | Browser native | **0 KB** | Native top-layer tooltips/menus | Menus and info popovers that never clip inside `overflow: hidden` |
| **Speculation Rules API** | Browser native | **0 KB** | Instant route prefetch/prerender | Near-0ms navigation on Chromium browsers |

---

## 6. Design-to-Code Interactive Assets

| Name | Status | Weight | Best for | Use on this portfolio for |
|---|---|---|---|---|
| **dotLottie** (`@lottiefiles/dotlottie-react`, `.lottie`) | Not installed | Small | Compressed Lottie format | Replaces plain JSON Lottie files (~70–85% smaller) |
| **Unicorn Studio** | Not installed | Medium–Heavy | Visual WebGL shader embeds | Eye-catching hero shader without writing custom GLSL |
| **Spline** (`@splinetool/react-spline`) | Not installed | Heavy | Interactive 3D web scenes | Only if lazy-loaded with static mobile fallback *(heavy GPU hit)* |

---

## Top-ROI Shortlist for This Portfolio

1. **Vaul** — Apple-grade mobile bottom sheets with native swipe-to-dismiss.
2. **NumberFlow** — Rolling numerals for `8.7`, `600+`, `87%`, `0.883`, `5.0★`, and the live IST clock.
3. **CSS `@starting-style` + `interpolate-size` + Scroll-Driven Animations** — Zero-KB native polish for sheets, accordions, and reveals.
4. **Sonner** — Clean stacked toast notifications (ratings, copy actions, update ready).
5. **Rive *(one tiny asset)* or OGL shader** — One signature interactive hero moment, gated on `data-tier="high"`.

---

## Quick Decision Cheat Sheet

- **Everyday card/tab/entry animation?** → `Motion` *(already installed)*
- **SVG path / route / logo draw?** → `Anime.js` *(already installed)*
- **Smooth scroll-to-section?** → `Lenis` *(already installed)*
- **Native mobile bottom sheet?** → `Vaul`
- **Touch swipe carousel?** → `Embla Carousel` or `CSS Scroll-Snap`
- **Rolling stats or live clock?** → `NumberFlow`
- **Toast alerts?** → `Sonner`
- **Desktop command menu?** → `cmdk`
- **Accordion height transition?** → `CSS interpolate-size` *(0 KB)* or `Motion`
- **Modal/popover entry transition?** → `CSS @starting-style` *(0 KB)*
- **Simple scroll reveal?** → `CSS Scroll-Driven Animations` *(0 KB)* or `Motion`
- **Page / theme morph transition?** → `View Transitions API` *(0 KB, with fallback)*
- **Interactive state-machine character/icon?** → `Rive`
- **Subtle WebGL hero background?** → `OGL` *(gated on `data-tier="high"`)*
- **Light 3D globe?** → `Cobe` *(already installed)*
- **Subtle UI tap sounds?** → `Web Audio API` *(0 KB, wired to `uiAudio`)*
- **Hand-drawn callouts/annotations?** → `Rough.js`
- **Compressed designer vector animation?** → `dotLottie` (`.lottie`)
