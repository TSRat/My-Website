# Delacroix archive handoff

## 2026-12-26 GitHub Pages release

The release branch `codex/delacroix-release-20261226` carries the reviewed archive from `04162c6` onto `main` at `a38889e`. The two base trees match. The only additions to the reviewed tree are this entry and the correction to 56 works in the repository index. The public address remains [Delacroix Archive](https://tsrat.github.io/My-Website/DELACROIX-ARCHIVE/).

All 31 unit tests and 24 Chrome tests passed before publication. The isolated Pages build resolved 1,575 references in 163 HTML and CSS files. All 95 runtime files matched the reviewed source and mirror by SHA-256.

The [release pull request](https://github.com/TSRat/My-Website/pulls?q=is%3Apr+head%3Acodex%2Fdelacroix-release-20261226) tracks the merge. Check the [Pages workflow](https://github.com/TSRat/My-Website/actions/workflows/publish-static-mirror.yml) for the corresponding deployment, then verify the public route from the 1830 exhibition through the painting and laboratory to the July Revolution and its sources.

## 2026-12-26 Archive navigation, reader state, and visual polish

Local changes on branch `codex/delacroix-collection-20261203` based on `33e0f3f` covering hash routing, resilient image and storage handling, trilingual work readings, and layout updates. This entry describes the local changes in the commit containing it. No push, pull request, or publication.

### Decisions
- Keep browser-only persistence with no backend, sharing one note per work with guided observation exercises, prompting on unsaved exits, keeping drafts copyable when storage is blocked or over quota, and preserving broken data.
- Validate routes against known IDs in `archive-routes.js` so invalid addresses show recovery without opening a substitute or writing state, while keeping editorial numbers distinct from collection IDs.
- Wait for image decode on explicit applies, retain the prior image and label on error, show alt text with retry on initial failure, and restrict link copying to public object links.
- Lead artwork pages with the full painting first, place 44x44 CSS px controls below headings, and map warm paper, green, blue, and Bordeaux surfaces to long reading, timeline, lab, and homepage views.

### What changed
- Updated `app.js`, `styles.css`, `data.js`, `featured-works.js`, `research-content.js`, and `studies.js` for 56 works with grayscale and side-by-side viewing, 10 guided studies, revised trilingual overviews and formal readings for 20 works with source identifiers including in situ murals, and visible study provenance across 6 periods, 29 events, and 11 readings.
- Added or updated `archive-routes.js`, `reader-copy.js`, `reader-position.js`, `reader-storage.js`, and `viewing-controls.js` for dedicated hash routes, gallery filter/scroll/focus restoration, localized copy, empty-search reset to gallery, and offline notice display.
- Glossary entries in the terms index support search and deep links across 15 concepts and their related events, while each work shares one browser-local note between the artwork page and the guided observation page.
- The guided observation page stays separate from the lab, which supports Back and Forward navigation with annotations matching the displayed work.
- Updated related tests, contributor documentation, and the generated uppercase `DELACROIX-ARCHIVE` mirror.

### Known limitations
- Offline handling displays a notice only without a service worker or offline availability guarantee.
- Linked original sources may change over time with no automatic verification.
- Cross-device sync and physical-device validation are absent.

### Verification

Local verification passed the site build, structural checks, 31 targeted unit tests, and 24 Chrome regression tests covering 320 to 1440 CSS pixel layouts, keyboard interaction, corrupted or disabled data, retry on image-switch failure, bidirectional source anchors, and current position. Physical-device checks on Windows, iOS, and Android and first-visit human testing have not been run, and coverage of all accessibility requirements is not claimed.

- `npm run build:delacroix` and `npm run validate:sites` completed.
- `node --test tests/*delacroix*.test.mjs` and `node --test tests/delacroix-browser.mjs` completed. The latter uses locally installed Playwright and Chrome.
- Isolated Pages preview with a temporary output root and `node scripts/validate-pages-assets.mjs` checked 1,575 local references across 163 HTML and CSS files. All 95 Delacroix runtime files matched by SHA-256 across source, staging, mirror and preview. Shared deployment settings and repository `docs/` were left alone.
- `node --test tests/portfolio-logo-navigation.test.mjs` passed one of two tests. The existing `living-atlas-zh` link at base `33e0f3f` uses `zh.html` where that test expects `./`. The Delacroix link still points to `../THE-LIVING-ATLAS/`.

### Next step

Hand off local changes for pre-release review and do not push, publish, or open a pull request without separate authorization.

## 2026-12-03 local collection and laboratory expansion

- Base `2d0f782`. Local branch `codex/delacroix-collection-20261203`. The preview runs at
  <http://127.0.0.1:47129/My-Website/DELACROIX-ARCHIVE/>.
- The gallery has 56 artist-authored catalogue objects: 29 paintings and murals,
  23 drawings and watercolours, and four original prints. The 36 additions in
  `expanded-works.js` retain the institution, accession, institutional data,
  original media record, and locally served reproduction. The Chicago records
  use separately identified public-domain Wikimedia reproductions. The other
  new images come from the Cleveland and Metropolitan museum open catalogues.
- The gallery combines subject and medium filters. Global search indexes
  localized titles and accessions. New object records link directly to their
  specific collection and image sources.
- `#/lab` remains the Liberty exercise. `#/lab/:id` enables the basic colour,
  grayscale and image enlargement tools for all 56 works. Ten works have
  dedicated observations and adjustable composition guides. Related works can
  open as a comparison pair, and both comparison selectors include the entire
  collection. Changing language keeps the current artwork.
- Rebuild through `npm run build:delacroix`. Run the nine Delacroix readiness
  checks and use the build and browser evidence in Obsidian
  `07 输出/Delacroix/馆藏扩展证据`. Remote release and final release
  validation are pending outside this local delivery.

## 2026-12-03 digital museum release candidate

- Publish the four museum implementation commits through the existing GitHub
  Pages Actions workflow. The public path remains
  <https://tsrat.github.io/My-Website/DELACROIX-ARCHIVE/>.
- Implementation at `020a7b8` includes the three-room navigation, the
  1830 exhibition, the painting comparison and studio readings, unique
  readings for 29 timeline dossiers, and the subsequent design audit fixes.
- Updated scope covers this project's maintained source, generated mirror,
  dedicated tests and portfolio registry row.
- Rebuilt the mirror with `npm run build:delacroix` and checked Pages with
  `npm run build:pages` and `npm run validate:pages`. The final museum files
  match the generated Pages directory. The Delacroix readiness suite passes
  seven tests. The preceding edition's complete local browser evidence is
  recorded in the project notes.
- Release branch `codex/delacroix-museum-20261202`, based on `fddf12e`.
  Use the branch PR for the immutable review snapshot and the Pages workflow
  run for production deployment evidence. Device-specific rendering and
  first-time visitor interviews are outside this release check.


## 2026-12-03 local timeline editorial and design review

- Antigravity rewrote the two reading sections for all 29 timeline events in
  Chinese, English, and French. The text lives in `timeline-copy.js`. Both
  inline and standalone timeline entries share the same record. The two
  curated revolution dossiers retain their dated rows and individual sources.
- The 1816 event now distinguishes entering Guérin's studio in 1815 from
  entering the École des beaux-arts in 1816. The Cambridge chronology (p. x)
  and the INHA entry for the Imperial Lycée and Guérin corroborate the sequence.
- Antigravity design review and the DailyAlbum-derived design standard are in
  Obsidian `07 输出/Delacroix`. They document the baseline at `82da87e` and
  proposed typography, spacing, hierarchy, and state rules for later work.
- Browser checks cover every event in both modes for all three languages
  on desktop and mobile Chrome. Public deployment was outside this handoff.


## 2026-12-02 local museum studies, second batch

- Local branch `codex/delacroix-museum-20261202`, start point `f474968`.
- Blue laboratory `#/compare` accepts two artwork IDs and shows the complete
  digital images side by side. Compare all 20 catalogue works. The two
  curated pairs have localized observation prompts. The image mode affects
  both paintings and their enlarged views. Shareable hashes preserve the
  choice of works and language switching preserves the active mode.
- Green studio `#/writing` and `#/notebooks` show dated primary records, direct
  reading and collection links, and localized text. The early diary and
  Tangier wedding links open `#/journal/1822/0` and `#/journal/1832/0`.
- New asset `assets/sources/chantilly-travel-leaf.jpg` is a downscaled JPEG of
  <https://commons.wikimedia.org/wiki/File:Eug%C3%A8ne_Delacroix_-_Album_de_voyage_au_Maroc_-_Google_Art_Project.jpg>.
  Musée Condé MS 390 fol. 27, Google Cultural Institute reproduction, marked
  Public Domain Mark on Commons. All three alt texts identify two frontal
  studies, one profile, clothing patterns, and pencil annotations.
- New asset `assets/artworks/massacre-chios-unframed.jpg` is a downscaled JPEG
  of Shonagon's 9 February 2024 unframed reproduction of Louvre INV 3823.
  Source and Public Domain Mark:
  <https://commons.wikimedia.org/wiki/File:Sc%C3%A8ne_des_massacres_de_Scio,_Eug%C3%A8ne_Delacroix_-_Mus%C3%A9e_du_Louvre_Peintures_INV_3823_;_C3.jpg>.
  The comparison alt uses the localized painting title.
- The journey's link to the 1839 wedding painting uses the Condé folio
  reference for the wedding notes and the Louvre record about related
  courtyard studies. Public source URLs and the French Pierret excerpt are
  bound in `studies-data.js`. The manuscript and gallery source images remain distinct.
- Preview `http://127.0.0.1:47128/My-Website/DELACROIX-ARCHIVE/`. Local deployment
  mirror generated via the existing scripts. The tracked mirror and the
  local Pages product are rebuilt from the maintenance source.
- Delivery and checks are recorded in Obsidian under
  `07 输出/Delacroix/第二批`. Remote publication and formal Stage 3 release
  validation remain outside this local handoff.


## 2026-09-09 full audience sweep — structural readability repair

This bounded source-first repair implements the three accepted findings from a
full Audience review. It preserves all trilingual historical content, stable
routes, the 1798 evidence boundary, local reading state, and the Romantic
Archive visual grammar.

- `AUD-FULL-01`: each timeline event in `#/timeline` is now a real `h3`
  heading-bearing unit. Its expandable control remains a button inside that
  heading, while its explanatory sections render as `h4`; this preserves the
  direct-dossier `h1` → `h2` structure and avoids invalid heading-inside-button
  markup. A one-rule heading-margin reset retains the existing event geometry.
- `AUD-FULL-02`: opening `#/sources/:sourceId` now exposes the selected source
  record as an `h2` in the document outline, with its existing access, method,
  and usage sections below at `h3`. The already-visible disclosure summary is
  retained, so the semantic repair adds no competing visual title.
- `AUD-FULL-03`: the default work tab now moves directly from the header’s
  retained orientation summary to the existing analysis. This removes the
  previously repeated summary for all 20 works without changing source-backed
  work content.

Changed maintainable files: `app.js`, `styles.css`,
`tests/delacroix-archive-readiness.test.mjs`, and this handoff. The uppercase
`DELACROIX-ARCHIVE/` mirror is generated only by `npm run build:delacroix`; it
is never hand edited.

Bounded implementer checks passed: `npm run build:delacroix` (which regenerated
the mirror), `node --test tests/delacroix-archive-readiness.test.mjs` (3/3),
`node --check` for both source and generated `app.js`, source/mirror parity for
`app.js` and `styles.css`, and `git diff --check`. A local browser smoke check
observed the timeline outline as `h1` → period `h2` → event `h3` → expanded
explanatory `h4` sections; a direct Fraser source route as source-library `h1`
→ source-record `h2` → record-section `h3`; and the default Liberty work tab
showing the analysis exactly once after its header summary. Independent audience
rereview, slop review, Git commit/merge, push, and deployment remain outside
this implementation handoff.

## 2026-09-09 Audience readability repair

This bounded implementation responds to an Audience review of the current
trilingual site. It preserves the established four-step viewing interaction,
the 1798 factual correction and its source boundary, and the Romantic Archive
visual system.

- `AUD-LE-01`: the guided viewing experiment now gives task-specific, truthful
  feedback in Chinese, English, and French. Selecting the colour baseline says
  that the original colour view is retained; grayscale and blur state the
  actual image change.
- `AUD-LE-02`: the 1798 event keeps the complete allegation, indirect clues,
  evidence limit, legal-father and uncertainty conclusion in **Before you
  read**. Its **Why it matters** text now gives only the non-duplicative
  interpretation: documented family network, schooling, and early loss better
  explain the childhood.
- `AUD-LE-03`: direct timeline dossiers now use `h2` section labels rather
  than jumping from the dossier `h1` to `h4`. The existing event-section
  heading styling is retained for the new semantic level.

Changed maintainable files: `app.js`, `research-content.js`, `styles.css`, and
this handoff. The uppercase `DELACROIX-ARCHIVE/` mirror must be rebuilt only by
`npm run build:delacroix`; it is never hand edited.

Bounded implementer checks passed: `npm run build:delacroix`; `node --check`
for both changed source modules and their generated-mirror counterparts; and
`git diff --check`. A local browser smoke check confirmed the 1798 direct
dossier exposes `h2` section labels and the colour-task feedback appears with
its correct Chinese, English, and French meaning. The targeted readiness test
also now expects the current 14-source library and protects the
`fraserPaternity` → `fraser-patrimony` mapping in both 1798 reading paths;
`node --test tests/delacroix-archive-readiness.test.mjs` passed 3/3. Independent audience
rereview, technical verification, slop review, Git commit/merge, and deployment
remain outside this handoff.

## 2026-09-09 post-acceptance real-site accessibility repair

The user explicitly requested an actual website change for the issues described
in the redesign report. The seven primary report repairs were already present
in the real maintainable source at `8648ff0`; this follow-up closes the one
concrete, nonblocking issue that the report left open.

- Added `aria-labelledby="search-eyebrow"` to the search dialog and
  `aria-labelledby="image-dialog-title"` to the enlarged-artwork dialog.
- The labels are populated in the active Chinese, English, or French interface,
  so assistive technology receives a meaningful dialog name instead of an
  unnamed container.
- Rebuilt the generated `DELACROIX-ARCHIVE/` mirror from
  `sites/delacroix-archive/`; no mirror was hand edited.
- Added a readiness assertion that prevents either dialog label relationship
  from being removed accidentally.

Verification for this narrow change: `npm run build:delacroix`,
`node --check sites/delacroix-archive/app.js`, and
`node --test tests/delacroix-archive-readiness.test.mjs` passed (3/3).
At 390 × 844 in a real Chrome session, both the search dialog and the
enlarged-artwork dialog opened with their localized visible title content.

No push, pull request, merge, deployment, or Final Judge rerun had been
performed at the time of local validation. The earlier Final Judge acceptance
remains historical evidence for its prior frozen commit; it is not extended to
this post-acceptance source change. The broader browser and
assistive-technology lanes remain unverified.

## 2026-09-09 real-application redesign

Regression D was executed against the newest clean Delacroix branch state in an
isolated worktree on `codex/delacroix-real-redesign-20260909`, starting from
`ba9eb48c34ca5e6c79230bd053a838052e170dc9`. The production site was not used as
the mutation target because it still reflected an older `main` revision; no
push, pull request, merge, Pages deployment or production mutation was made.

The bounded redesign preserved the trilingual archive, red/green/blue room
system, Pierre Petit portrait, signature, stable hash routes, evidence graph,
artworks and local-only data model. It changed only the following product and
visual behavior:

- mobile home now reads identity -> portrait -> premise -> one Biography action;
- work-detail figures use the full mobile content column without cropping;
- search returns named biography periods, timeline events, journal records,
  sources and works, and reveals the selected record on arrival;
- direct timeline URLs lead with the requested event and its evidence;
- small blue-room labels use a lighter accessible accent while large display
  gold and metallic rules remain unchanged;
- CSS-imposed portrait rounding was removed (the historical source plate itself
  retains rounded photographic corners);
- Works provides a subordinate local saved/noted return filter without exposing
  private note text.

Independent Technical Verification passed the build, syntax, 3/3 targeted
tests, source/mirror parity, and a 27-case Chrome matrix covering nine routes at
1440x900, 1024x768 and 390x844. That matrix found no horizontal overflow,
detected clipping, console warning/error, HTTP 4xx response or failed request.
Design targeted rereview closed three findings and left the intrinsic portrait
silhouette partially resolved; Product targeted rereview closed all four
original findings. The only new technical backlog record is a nonblocking,
pre-existing LOW issue: the search and image dialog containers lack a
programmatic accessible name.

Broader Safari, Firefox, native screen-reader, Windows high-contrast, exhaustive
external-link and formal Antigravity Stage 3 lanes were not run. Therefore this
work is `REAL_APPLICATION_EXECUTED`, `BEHAVIORAL_EVIDENCE_ADDED` and
`WEB_PARTIAL_BEHAVIORAL`, not `WEB_E2E_VALIDATED`. No Final Judge acceptance is
claimed.

## Current target

Publish the accepted trilingual Delacroix archive in `TSRat/My-Website` using
the same maintainable-source, generated-mirror and GitHub Pages workflow as the
other public websites.

## Completed in this branch

- Added the authoritative direct-static package under
  `sites/delacroix-archive/` without local screenshots, automation traces or
  original research PDFs.
- Registered `/My-Website/DELACROIX-ARCHIVE/` in the portfolio table, shared
  build control plane and Website Archive hub.
- Added the generated `DELACROIX-ARCHIVE/` Pages mirror.
- Preserved 20 artwork images, 11 source-page images, the 1862 Pierre Petit
  portrait, three languages, 29 expandable timeline dossiers and source reverse
  mappings.
- Added canonical publication metadata and the portfolio footer link.
- Removed the obsolete unrendered trilingual edition-warning block that the
  creator had explicitly rejected; edition details now stay attached to the
  specific journal and source records where they are useful.

## Important decisions

- `sites/delacroix-archive/` is the only maintenance source. Never edit the
  uppercase mirror by hand.
- The approved implemented interface is the visual baseline. The shared Figma
  URL is an infrastructure reference, not a Delacroix-specific frame.
- Local notes remain browser-only and are never transmitted.
- The user explicitly requested public publication; extended Antigravity final
  validation is therefore recorded as skipped, not passed.

## Verification and delivery state

- Site-package validation: passed — 12 packages.
- Delacroix, maintenance and portfolio-logo tests: passed — 5/5.
- Full Pages build and asset validation: passed — 1,402 local references across
  139 HTML/CSS files.
- Basic browser smoke: desktop `1440 × 900` and French mobile `390 × 844`;
  timeline expansion, evidence links, local images, responsive containment and
  console/page errors passed.
- Implementation commit: `66b1d160e2c6988673b0e5626f00113861ed5883`.
- Pull Request: [#48](https://github.com/TSRat/My-Website/pull/48), merged as
  `088dba825fbecb4a51f060b1ed93daada8014b44`.
- Exact implementation preview:
  <https://raw.githack.com/TSRat/My-Website/66b1d160e2c6988673b0e5626f00113861ed5883/DELACROIX-ARCHIVE/index.html>.
- Pages run [33000235134](https://github.com/TSRat/My-Website/actions/runs/33000235134):
  passed, including artifact build, local-reference validation, upload and
  deployment.
- Production URL: <https://tsrat.github.io/My-Website/DELACROIX-ARCHIVE/>.
  Cache-resistant desktop and French mobile checks passed; the Website Archive
  root showed 12 cards and the Delacroix card loaded its portrait and target.

`ANTIGRAVITY_FINAL_VALIDATION: SKIPPED_BY_USER`
