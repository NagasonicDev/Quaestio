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

## Inbuilt STEM diagram system

The existing `diagram` content block becomes dual-mode. Legacy content with `asset_path` keeps the current image renderer. Vector content has `figure_type` plus a compact `settings` object and is rendered as a standalone transparent SVG, following the parameterised generator approach in [STEM Figures](https://github.com/teacherdotdev/stem-figures). The output is a real object in the question flow: no screenshot, no page background, no external image or network dependency, and no base64 asset in the imported question.

`frontend/src/lib/stemFigures.ts` owns the serialisable schema, safe normalisation, geometry helpers, and SVG string export. `frontend/src/components/StemFigure.tsx` owns the live reader and authoring surface. The first built-in presets cover triangles, free-body diagrams, vector diagrams, coordinate grids, circuits, waves, and arbitrary custom primitives. Figures use crisp line/shape/text primitives, label-aware placement, explicit viewBoxes, accessible labels, and black-first defaults that remain legible in monochrome. Optional colour is additive, not semantic.

The import toolchain gains a `stem_figure()` constructor in `scripts/question_import/qbx_lib.py`. `WORKFLOW.md` teaches agents to use vector diagrams whenever the paper's figure can be reconstructed from geometry, keeping JSON small and avoiding crop/OCR/base64 work. When a figure contains information that cannot be safely reconstructed, agents continue to use a verified `.qbx` asset and tag unresolved cases as before. Existing question, stimulus, database, and asset persistence need no migration because content JSON is already extensible.

Vector diagrams render in `QuestionReader`, the block editor, HTML paper/solution output, and DOCX output as SVG media. Existing asset-backed diagrams remain unchanged. Focused tests cover schema normalisation, transparent SVG output, representative presets, legacy fallback, and export paths.

## Project structure

`frontend/src/lib/stemFigures.ts` is pure and browser-safe. `frontend/src/components/StemFigure.tsx` provides the preview/editor. `QuestionReader.tsx` and `BlockEditor.tsx` place the object in reading and authoring flows. `examHtml.ts`, `docx.ts`, and `resolvers.ts` keep generated papers consistent with the live reader. `scripts/question_import/qbx_lib.py` and `scripts/question_import/WORKFLOW.md` define the compact import-agent contract. No new route or server feature is required.

## Official maths HSC rebuild

The official 2020–2025 NSW HSC Mathematics Advanced, Mathematics Extension 1,
Mathematics Extension 2, and Mathematics Standard papers are being reimported
from the supplied question papers and marking guidelines, not from the existing
bundles. Each paper is an independent import unit and retains the printed
question hierarchy: a shared stem stays on its parent, every printed part is a
nested part, and MCQs remain complete top-level questions with their options and
answer keys. The generated skills use the existing course node codes and the
shared `stem_figure()` infrastructure for reconstructible mathematical figures.

Official HSC inputs live under `imports/<course>/hsc/` and are intentionally
separate from any future `imports/<course>/trial/` work, especially for the two
extension courses. The public `.qb` template bundles are rebuilt only from the
official HSC namespace in this task; later trial-paper work can add its own
namespace without changing these official source files or worker outputs.

The import toolchain is extended with `scripts/prepare_maths_hsc_import.py` to
derive the four course schemas/skills from the installed template contracts and
with `scripts/build_maths_hsc_bundles.py` to validate and package official paper
bundles without flattening their question trees.
