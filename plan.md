# Quaestio editorial workspace redesign

## Request
Rework every route around a restrained editorial workspace inspired by Leibniz's dark rail, hairline navigation, oversized serif display type, and minimal motion. Keep the existing routes, course switching, theme control, save status, generation status, notifications, onboarding, and responsive behavior intact while making the visual hierarchy feel calmer and easier to scan.

## Design

### Design Movement
Quiet academic workspace: a compact editorial rail paired with an airy study canvas, taking cues from the restrained utility-first composition of [Leibniz](https://www.leibniz.com.au/) without copying its visual palette.

### Core Principles
- Navigation is a stable left-hand spine, not a row of competing buttons.
- The active destination is unmistakable through a solid ink-green treatment and small section markers.
- Course context stays close to navigation, while page content gets generous breathing room.
- Mobile keeps the same mental model through a focused drawer instead of squeezing the desktop shell.

### Color Philosophy
Keep Quaestio's sage/ink palette, but give the rail a slightly deeper, warmer surface than the canvas so it reads as a deliberate workspace tool. Reserve the rust accent for attention, progress, and small editorial details rather than large fills.

### Layout Paradigm
A two-zone app shell: sticky sidebar rail on desktop (about 260px) and a full-width content canvas with a slim context bar; on small screens, the rail becomes an overlay drawer and the context bar becomes the persistent top chrome.

### Signature Elements
- A monogram-style Q mark inside a soft square at the top of the rail.
- Small uppercase section labels with a hairline rule and compact icon-led nav rows.
- A course context card at the foot of the rail that feels like a current notebook rather than a generic select control.

### Interaction Philosophy
Navigation should feel immediate and low-noise: route changes close the mobile drawer, active state is persistent, and course/theme actions remain accessible without pushing page content around.

### Animation
Use short ease-out transitions for drawer and nav surfaces only. Respect reduced motion. Avoid decorative motion in the main content.

### Typography System
Retain IBM Plex Sans for UI and Fraunces for display headings. Use a compact 10px mono eyebrow for section labels, page context, and metadata; keep titles generous but not oversized.

### Brand Essence
A thoughtful local-first study workspace for people who want to build and use their own question banks. Calm, precise, encouraging.

### Brand Voice
Headlines are direct and quietly motivating. CTAs name the next useful action. Example lines: “Make room for better questions.” / “Pick up where your bank needs you.”

### Wordmark & Logo
Use a custom open-Q mark: a continuous study loop becomes the bowl of the Q, with a rust dot and tail that nod to a question mark. Pair it with a Fraunces wordmark and the quiet descriptor “question bank · study workspace”; the mark must work independently as the favicon, project logo, rail badge, and mobile lockup.

### Signature Brand Color
Ink sage, the existing primary green, remains Quaestio's ownable action color.

### Editorial reinterpretation
The final shell uses a deep ink navigation rail and warm paper canvas rather than copying Leibniz's exact black-and-white treatment. A fine drafting-grid texture sits behind pages, while content panels become near-flat sheets with hairline borders and square corners. Shared `PageHeader`, `Panel`, `PanelHead`, button, input, and tab primitives carry the visual treatment across dashboard, browse, practice, quiz, test generator, import, course management, settings, add-course, templates, and question detail routes.

## Implementation
- Rebuild `frontend/src/components/Layout.tsx` around desktop sidebar + mobile drawer shells while preserving existing route and status logic.
- Add layout-specific CSS in `frontend/src/index.css`; preserve existing content primitives and dark-mode variables.
- Keep the existing `CourseSelector` behavior and use its compact mode inside the rail/drawer.
- Keep `frontend/public/manus-routes.json` as the route manifest; no new routes or services are required.
- Add `frontend/public/quaestio-mark.svg` as the canonical brand asset, reuse it for the favicon and project logo metadata, and use the same lockup component in the desktop rail and mobile top bar.
- Add a shared branded loading system: a first-paint loader in `frontend/index.html`, a full route-level Suspense loading screen, and reusable accessible progress bars/overlays for template installation, course-bundle import, and question import. Keep existing generation and notification progress, but replace remaining plain loading text fallbacks with the shared treatment.
