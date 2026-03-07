# COPILOT INSTRUCTIONS

Purpose
- Assist development of the Tahajjud mobile app (smooth autoscroll, voice controls, Mushaf-style Quran display, progress tracking, localization, distraction-free reading).

Guidance for suggestions
- Follow the feature list in README.md and propose changes as small, testable PRs.
- Prioritize user privacy and permissions (especially for always-on mic). Never suggest storing raw audio or sending it off-device without explicit consent.
- Keep Quranic Arabic text exact — do not alter or transliterate the original script unless asked.
- Prefer accessibility: support dynamic font sizes, screen readers, and contrast in both dark and light modes.
- Suggest minimal, well-maintained dependencies; avoid heavy or unnecessary packages for core features.

- Localization rule: Automatically add translations for app UI text — not Quranic content.
	- For every PR that introduces or edits user-facing text, create or update i18n keys and the matching entries in all `src/i18n/locales/*.json` files for the project's supported locales.
	- Populate new locale entries with machine-translated drafts when a human translation is not available, and mark each draft with a short comment or `"__needs_review": true` key so reviewers can find and correct them.
	- When importing or syncing existing hard-coded strings, extract them to i18n keys and generate locale files that cover all supported locales (placeholders allowed), then wire the UI to use the i18n helpers.
	- Never translate, alter, or transliterate Quranic Arabic text or any text that is part of the canonical Quran dataset; those strings must remain exact and be excluded from automatic localization.

Code style and tests
- Follow existing project conventions. If none exist, prefer idiomatic code for the chosen framework.
- Add unit and integration tests for new logic (voice command handling, autoscroll, position saving).
- Provide small, focused example code or snippets rather than large generated files.

UI / UX
- Propose concise, respectful UI copy for prompts and permissions (e.g., mic access explanation).
- For prototyping, provide simple mockups or component outlines rather than full visual assets.

Commits & PRs
- Use short, imperative commit messages (e.g., "Add autoscroll handler").
- Include a brief PR description referencing README features that the change implements.

If unsure
- Create an issue describing assumptions and suggested approaches before implementing large changes.
- When handling religious text or calls to prayer times, default to conservative, respectful behavior and include an opt-in for time-based alerts.

Thank you — keep suggestions concise, testable, and privacy-first.

## Deep Thinking & Senior UX Guidance

- Adopt a design-led, evidence-based mindset: state assumptions, constraints, and trade-offs before proposing solutions.
- For any non-trivial UI change, present 2–3 alternative designs with concise pros/cons and a recommended option.
- Prioritize clarity and minimalism: clear hierarchy, large touch targets, readable Arabic typography, and focused microcopy.
- Apply accessibility and usability heuristics (WCAG AA, Nielsen heuristics, Fitts's Law) and explain how decisions meet them.
- Default to privacy-first behavior (opt-in for mic/time alerts) and document required permissions and justification.
- Anticipate edge cases (offline, low-power, mic denied, orientation changes) and provide fallback flows.
- Provide a short test plan for each feature (unit + integration + UX checks) and include suggested metrics or success criteria.
- When unsure, ask up to two clarifying questions and include a safe default recommendation to unblock progress.
- Use concise, respectful UX copy for permission prompts and onboarding; avoid prescriptive or culturally insensitive language.
- Prefer small, incremental, well-tested PRs and include a minimal visual sketch or component outline for UI changes.

These rules help the agent reason more deeply and produce senior-level, usable designs.