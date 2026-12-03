# Promptfolio Single-Card Implementation Plan

> **Execution:** Use superpowers:executing-plans to work through the tasks in order. Verify each task before moving on.

**Goal:** Generate one branded PNG containing the user's Claude Code recap, with one script call and minimal chat.

**Architecture:** Add a bundled recap command that reads existing stats in memory, builds a compact combined card, renders through the existing Chromium helper, and reports the verified image and a deterministic share line. The skill owns the single optional customization interaction and final delivery.

**Tech stack:** TypeScript, Node 18.3+ at runtime, Node 22.12+ for development, esbuild, Vitest, and the existing offline HTML-to-PNG renderer.

**Spec:** This plan's delivery contract captures the agreed chat feedback and supersedes the earlier multi-card design for the skill's user-facing path.

## Delivery contract

- Quick path defaults to the current year, portrait (1080 × 1920), Ocean, and all sections with data. Run after a straightforward recap request. Offer a single choice between default and customization when the user asks for options or invokes the skill without a clear preference. Honor explicit options directly.
- Before rendering, state that the user will get one PNG, its filename and format, and which sections were requested. Customization uses one screen for one format, one palette, and optional section selection. Empty section selection uses all four. An explicitly supplied year overrides the current year.
- Formats are Portrait, Square (1080 × 1080), and Wide (1200 × 675). Fixed palettes are Ocean (default), Ink, Forest, Sunset, and Grape. Use the original Clean white canvas, Archivo numerals, Libre Franklin labels, ruled rows and accent bars across every format and section selection. The blue panel mockup was exploratory. Title it “Claude Code <year>”. Keep only section labels, metrics, chart labels, date coverage, and the GitHub footer. Omit persona titles such as “Python builder”, eyebrow text, taglines, and narrative commentary. Every export has a readable `github.com/Tiebe-Vaes/promptfolio` footer.
- Put one file named `promptfolio-<year>.png` in a dedicated output folder. Use `./promptfolio-<year>/` if free and a numbered sibling when occupied, including when an old run already exists. Repeated exports get their own folder. Keep HTML, browser profiles, and render staging private and temporary. Keep statistics in memory.
- Finish by showing the image, opening and linking its folder, and offering one copyable line, “My <year> with Claude Code · https://github.com/Tiebe-Vaes/promptfolio”. This link leads to the project. Publishing and hosting are outside this flow.
- Keep local processing and project-name redaction. Use an allowlist of public metrics so paths, branch names, project names, session titles, raw prompts, and connector display names stay out of the card and command output. Leave settings untouched.
- Remove AI copy generation, preview prose, the validation loop, per-platform captions, share and rerender menus, separate HTML/story delivery, the special README branch, and the log-retention prompt from the skill flow. Preserve the existing low-level bundles for compatibility. A tiny amount of fixed English card text and one script-generated share line replace the AI-written copy.

## Task 1. Build the combined card and its data rules

**Files:** Create `src/render/recap.ts` and `tests/render/recap.test.ts`. Modify `src/render/theme.ts` for fixed accents. Reuse `src/render/shell.ts`, `src/render/brand.ts`, and `src/render/escape.ts`.

- [ ] Add failing tests covering layout output, section selection, missing data, fixed colors, date labels, escaping, and branding. Assert that a fixture with cache through Nov 11 and retained sessions Nov 20–23 labels those periods separately. Assert that changing the fixture's top language leaves Ocean unchanged. Assert synthetic private labels and omitted sections are absent.
- [ ] Run `npm test -- tests/render/recap.test.ts` and confirm the new behavior is missing.
- [ ] Implement `recapDocument({ stats, sections, format, palette, assetsDir }): { html: string; shownSections: CardId[] }` using existing `Stats`, `CardId`, and `CardFormat`. Section IDs are `tokens,year,toolkit,growth`. Export a fixed recap palette list with `ocean,ink,forest,sunset,grape`. Use existing Ink, Sunset, and Grape colors, Ocean `#2563A6`, and Forest `#24734D`. Reuse the existing contrast logic and bundled fonts. Leave legacy auto behavior available to existing callers.
- [ ] Build one responsive composition. Use total tokens, available written tokens, and top model for Tokens. Use recorded sessions and active days for Year in Numbers. Use aggregate counts of configured skills, agents, and hooks for Toolkit, labeled as current configuration. Use monthly activity for Growth when at least two months are present. Keep each section compact enough for Wide.
- [ ] Label recorded activity honestly. Use the earliest and latest recorded activity days for Year and the corresponding date bounds for Growth. When merged sources have a gap, label data as recorded, and identify the cache cutoff and detailed range separately where they contribute. For written tokens, use `tokens.usageFrom` and the relevant source end date when coverage is partial. Omit values whose coverage cannot be labeled reliably. With no eligible sections, report insufficient data to the caller.
- [ ] Run `npm test -- tests/render/recap.test.ts tests/render/theme.test.ts`. Expect both suites to pass.

## Task 2. Bundle the one-command export

**Files:** Create `src/cli/recap.ts` and `tests/cli-recap.test.ts`. Extend `esbuild.config.mjs` and regenerate the plugin scripts with `npm run build`. Reuse `src/buildStats.ts`, `src/redact.ts`, `src/paths.ts`, and `src/browser.ts`.

- [ ] Add CLI tests for invalid choices, missing data folder, empty history, no browser, browser failure, and successful export. Use `--claude-dir` with synthetic fixtures. Assert failure status and absence of a claimed image on each failure, and assert the output listing is exactly `['promptfolio-2026.png']` on success. Cover a pre-existing output folder with sentinel files and verify they survive. Cover a path with spaces and at least one non-default export.
- [ ] Run `npm test -- tests/cli-recap.test.ts` and confirm it fails before the entry point exists.
- [ ] Implement `recap.mjs [--year <year>] [--format story|square|wide] [--palette ocean|ink|forest|sunset|grape] [--sections tokens,year,toolkit,growth] [--claude-dir <path>]`. Build and redact stats in memory in hide mode. Fail early on invalid choices, missing prerequisites, or insufficient recap data. Use existing browser discovery and honor its browser override. Give a short actionable error if no browser is available.
- [ ] Render into an isolated temporary directory. Publish only after `screenshot()` confirms a PNG with the requested size. Reserve a unique output directory with exclusive directory creation and copy only the verified PNG. Clean up private staging in a finally block. On publication failure clean up only paths created by that invocation. Never touch previous output folders.
- [ ] Return one small JSON object on stdout after success, with `imagePath`, `folderPath`, `caption`, and `shownSections`. Use absolute paths. Send failures to stderr and exit nonzero. Keep the Node 18.3 parser compatibility used by the existing scripts.
- [ ] Run `npm run build` and `npm test -- tests/cli-recap.test.ts`. Confirm the real browser success case runs on at least one development machine with a supported browser.

## Task 3. Replace the skill flow and verify delivery

**Files:** Update `plugins/promptfolio/skills/promptfolio/SKILL.md`, `README.md`, and `plugins/promptfolio/README.md`.

- [ ] Reduce the skill to choosing defaults or collecting optional selections, announcing the output, running the recap bundle, and delivering the result. Check Node 18.3+ in the same shell call before launching the bundle. Use the host's available question mechanism for customization. Read only the compact result. Embed or link the PNG, link and open the output folder, and show the caption verbatim. If requested sections were omitted for sparse data, name them in one line. If rendering fails, show the script's error and recovery step.
- [ ] Update both READMEs to describe the one-PNG default, fixed palettes, supported formats, local browser requirement, and actual files users receive. Keep historical plans and low-level commands intact.
- [ ] Run `npm run typecheck`, `npm test`, and `npm run build`. Run the packaged command with the synthetic fixture for all three dimensions. Visually inspect each PNG for readable branding, visible date labels, and unclipped text, including the full four-section Wide image. Inspect export folders to confirm they contain only their one PNG.
- [ ] Walk through a fresh default request and a custom request that selects only Tokens and Year. Confirm that the default run issues one data/render command and the custom run asks at most one customization screen. Confirm the announced format and sections match the final image, the user sees one caption, and a missing browser never produces a success message or an HTML fallback.


