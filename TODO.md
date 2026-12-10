# Quaestio editorial workspace redesign

- [x] **Replace the crowded horizontal app header with a sidebar navigation shell.** Preserve access to Overview, Practice, Quiz, Test Generator, Browse, Import, Course settings, and Settings, with grouped labels and a clearly visible active destination.
- [x] **Keep course context and global actions available in the new shell.** Course selection, new/import course actions, save status, theme toggle, generation status, notifications, and existing route behavior continue to work.
- [x] **Make the new layout responsive without clipping content.** Desktop uses a persistent rail; narrow screens use a compact top bar and navigable drawer; onboarding and course pages remain readable at phone widths.
- [x] **Apply the Leibniz-inspired editorial visual system across every route.** Shared page headers, panels, buttons, inputs, tabs, navigation, background texture, and responsive chrome now use the ink rail / warm paper / hairline rule treatment without changing route or data behavior.
- [x] **Verify the visual redesign with diagnostics, build/lint checks, and desktop/mobile preview captures.**
- [x] **Give Quaestio an actual brand identity.** Replace the legacy purple favicon and text-only lockups with a custom open-Q logo mark, a Fraunces wordmark, the “question bank · study workspace” descriptor, and consistent warm paper / ink-sage / rust brand tokens across desktop, mobile, favicon, and project metadata.
- [x] **Count each question once in the recommended next step.** When a question is classified under multiple syllabus dot points, the recommendation must use the actual number of unique questions in the topic subtree rather than summing every dot-point classification.
- [x] **Make spacing, typography and colors consistent across all pages.** Normalize the shared page-header rhythm, heading hierarchy, panel surfaces, form-control dimensions, corner radii, and light/dark palette usage without changing route or data behavior.
