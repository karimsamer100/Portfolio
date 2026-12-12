# Pre-Launch UX, Motion, Accessibility & Performance Audit

**Site:** Karim Samer portfolio  
**Audit date:** 21 October 2026  
**Scope:** Production code, approved prototype, content, automated tests, production build, live Chromium interaction, responsive screenshots, keyboard behavior, links, dependency audit, and synthetic performance.  
**Constraint honored:** No application implementation was changed. This document is the only repository change.

## A. Executive Summary

This is already a distinctive, coherent portfolio—not a generic template. The continuous blue line, paper/ink alternation, bilingual typography, evidence-led project chapters, restrained palette, and direct content hierarchy form a recognizable visual system. The implementation also makes several sound engineering choices: native browser scrolling rather than scroll hijacking, deterministic scene progress, transform/opacity-heavy animation, self-hosted fonts, no runtime dependencies, lazy loading for most imagery, a dedicated reduced-motion presentation, semantic buttons for actions, and content separated from rendering code.

The site is close to launch quality, but it is not ready to launch unchanged. The most important blockers are:

1. The public CV URL returns HTTP 404.
2. Keyboard focus can leave both modal viewers and move into the page behind them.
3. Three project dossiers still publish “To confirm with Karim before launch.”
4. `npm audit` reports a high-severity Vite advisory affecting the installed development server version.
5. All five hidden project chapters are synchronously constructed at startup. This creates avoidable long tasks and makes an error in any hidden chapter capable of preventing later sections from initializing.

The reported pacing concern is real, but it is concentrated rather than global. The largest issue is the desktop Experience timeline: a cubic ease makes the center of the timeline move roughly 3× faster than a linear mapping. At 1440×900, central stops can pass after only about 146 px of vertical scroll, while stops near the ends linger much longer. The About scene is also shorter than the approved prototype (220vh versus 260vh), and the five-beat DrRepo/SirenGrid chapters change copy in discrete steps with time-based CSS transitions, which can feel hurried on fast wheels or trackpads.

The correct response is not a global page-height increase. Keep Work, Learning, Contact, and the three single-narrative project chapters at their current pacing. Normalize the Experience mapping, restore some About breathing room, extend only the five-beat chapters, and widen the Hero’s central-message hold.

Performance is otherwise promising. The production bundle is small (17.70 kB gzip JS and 7.49 kB gzip CSS), local CLS was effectively zero, and the main page held a 16.8 ms p95 frame interval in a scripted full-page scroll. Under a repeatable 4× CPU / 1.6 Mbps synthetic profile, LCP ranged from 1.94–2.60 s on desktop and 2.11–2.38 s on mobile. These are lab results, not field Core Web Vitals; one desktop sample crossed the 2.5 s “good” boundary. DrRepo was the clear scroll hotspot on desktop, with a 33.4 ms p95 and 50 ms p99 frame interval during a three-second chapter scrub.

### Overall verdict

**Strong creative and technical foundation; conditional launch approval after the high-severity items are addressed and pacing is retuned in the identified scenes.** No redesign is warranted.

## B. Findings

### F-01 — Public CV link is broken

- **Severity:** High
- **Type:** Confirmed launch defect
- **Location:** `src/content/site.ts:9`; CV links in `index.html:24` and `index.html:108`
- **Evidence / reproduction:** Both HTTP HEAD and GET requests to the configured Google Drive URL returned 404. The automated test only checks that outbound URLs begin with `https://` (`tests/site.spec.ts:18-23`), so it passes despite the broken destination.
- **Why it matters:** CV access is a primary recruiter task and appears twice in persistent/high-value navigation.
- **Recommended solution:** Replace the URL with a public, incognito-tested document link. Prefer a stable same-domain `/karim-samer-cv.pdf` asset if versioning and privacy requirements permit. Add a scheduled or CI link check that verifies 2xx/3xx responses.
- **Expected benefit:** Restores a primary conversion path and prevents immediate loss of trust.
- **Risk to existing design:** None; href-only change.

### F-02 — Keyboard focus escapes both modal viewers

- **Severity:** High
- **Type:** Confirmed accessibility defect
- **Location:** `src/sections/viewer.ts:80-106`; `src/sections/learning.ts:71-100`; header outside `main` at `index.html:18-26`
- **Evidence / reproduction:** Open a project, then press Tab repeatedly. Focus proceeds from `#vClose` to the repository and Next Project controls, then to `body`, the skip link, and fixed header links behind the dialog. The certificate viewer similarly moves from Close → Previous → Next → `body` → page/header links. Both implementations set only `main.inert = true`; the fixed header remains interactive.
- **Why it matters:** `aria-modal="true"` promises that interaction is contained. Escaped focus is confusing for keyboard and screen-reader users and can activate controls behind the visible overlay.
- **Recommended solution:** Inert all non-dialog siblings (including `.chrome` and `.bar`) while a viewer is open and implement a small focus loop between the viewer’s first and last focusable elements. Preserve the existing focus restoration behavior. Add tests that Shift+Tab from Close and Tab from the last control remain inside the active dialog.
- **Expected benefit:** Correct modal semantics and predictable keyboard navigation.
- **Risk to existing design:** Low; interaction-only change.

### F-03 — Unconfirmed role copy is publicly rendered in three projects

- **Severity:** High
- **Type:** Confirmed content/credibility blocker
- **Location:** `src/content/projects.ts:20`, used at `src/content/projects.ts:76`, `:95`, and `:113`; documented as open at `README.md:44-48`
- **Evidence / reproduction:** Open Distributed RAG, Customer Support RAG, or MNIST and scroll to the dossier. “Karim’s role — To confirm with Karim before launch.” is rendered as public content.
- **Why it matters:** It signals an unfinished launch and weakens the evidence-first positioning of the portfolio.
- **Recommended solution:** Confirm and write precise role statements before launch. If confirmation is not available, omit the row rather than publishing an internal placeholder.
- **Expected benefit:** Stronger credibility and cleaner project evidence.
- **Risk to existing design:** None to layout; small content-height variation.

### F-04 — All hidden chapters are mounted at startup

- **Severity:** High
- **Type:** Measured performance and reliability risk
- **Location:** `src/sections/viewer.ts:33-68`; initialization order in `src/main.ts:29-36`; heavy synchronous work in `src/sections/projects/support-rag.ts:104-120` and `src/sections/projects/mnist.ts:62-74`
- **Evidence / reproduction:** `initViewer()` creates every article and calls every chapter’s `mount()` before the page becomes interactive, despite all articles starting hidden. The initial document contained 819 DOM nodes. Unthrottled startup produced long tasks up to 171 ms; the 4× CPU profile produced 505–857 ms maximum long tasks. Support RAG generates and sorts roughly 1,400 points, MNIST rasterizes/readbacks a canvas, and Distributed RAG creates 90 SVG dots before any project is opened.
- **Why it matters:** This consumes the main thread during first impression, increases low-end-device risk, and couples page initialization to code that visitors may never open. Any thrown error in a hidden chapter can also prevent Experience, Learning, and Contact initialization.
- **Recommended solution:** Render only lightweight article shells at startup. Mount each chapter on first open and cache it afterward; keep SirenGrid’s existing lazy asset activation. Isolate per-chapter initialization errors so the main portfolio and other projects remain usable.
- **Expected benefit:** Lower Total Blocking Time, better LCP/INP headroom, smaller initial DOM, and improved fault containment.
- **Risk to existing design:** Low visually; medium implementation risk because first-open loading must avoid a flash. Preload/mount the selected chapter during the 0.8–0.9 s iris transition.

### F-05 — Desktop Experience pacing accelerates sharply through the center

- **Severity:** High
- **Type:** Confirmed motion/UX issue
- **Location:** `src/sections/experience.ts:82-103`; `src/styles/experience.css:2`
- **Evidence / reproduction:** Desktop shift uses `(trackWidth - vw) * easeInOut(p)` (`experience.ts:89`). The cubic curve’s slope reaches 3× at the midpoint. At 1440×900, the section provides 3,240 px of scroll travel and stops are about 432 px apart horizontally; around the midpoint, adjacent stops can pass in roughly 146 px of vertical scroll. Screenshots at 15% and 60% also show substantially different content density and dwell behavior. Reverse scrolling is functionally correct, but the same non-uniform velocity is felt in reverse.
- **Why it matters:** This is the clearest source of the “too fast” sensation: the timeline starts slowly, rushes through the most populated middle, then slows again. Visitors can miss organizations, dates, and photo fans.
- **Recommended solution:** First replace the desktop mapping with linear progress or a mild blend such as 85% linear / 15% eased. Keep the current 460vh height for the first tuning pass; a linear map already raises central stop travel to roughly 438 px. On mobile, where the stepped mapping is already linear by stop, increase only the section height from 460vh to approximately 500–520vh if real touch testing still shows skipped stops.
- **Expected benefit:** Consistent narrative rhythm without adding empty space or slowing the entire page.
- **Risk to existing design:** Medium. The exact active-background switch and photo fan timing must be rechecked at every stop.

### F-06 — Five-beat chapters switch discretely and rely on time-based transitions

- **Severity:** Medium
- **Type:** Confirmed pacing and reverse-scrub refinement
- **Location:** `src/sections/projects/types.ts:15-27`; `src/styles/viewer.css:73-90`; shared height at `src/styles/viewer.css:5`
- **Evidence / reproduction:** `mountBeats()` selects a beat with `Math.floor(...)`, while opacity/translation settle via 0.5–0.8 s CSS transitions. A fast wheel or trackpad can cross a boundary before the prior transition settles. This also means the rendered state is not determined solely by `p` at every instant, which is weaker than the repository’s stated reverse-scroll convention (`README.md:38`). At 1440×900, a 440vh chapter gives about 612 px per beat; Pixel 7 gives about 570 px per beat.
- **Why it matters:** DrRepo and SirenGrid contain the densest explanatory copy. Their visual transitions are polished, but visitors can advance before finishing a paragraph, and rapid direction changes can visually trail the scroll position.
- **Recommended solution:** Give only beat-based chapters a modifier class with approximately 500vh height (about 720 px per beat at 900 px viewport height). Derive crossfade/translate directly from local beat progress, with a short transition band and a long stable reading band, instead of switching classes at a single threshold. Keep Distributed RAG, Support RAG, and MNIST at 440vh.
- **Expected benefit:** More readable chapters, exact reverse behavior, and fewer skipped narrative states.
- **Risk to existing design:** Medium; requires retuning screenshot/beat synchronization, not a visual redesign.

### F-07 — Hero message and About facts have limited dwell

- **Severity:** Medium
- **Type:** Targeted creative refinement
- **Location:** Hero ranges in `src/sections/hero.ts:61-82`, height at `src/styles/hero.css:2`; About ranges in `src/sections/about.ts:32-43`, height at `src/styles/about.css:2`; approved prototype used 260vh at `docs/prototype/approved-v2.html:83`
- **Evidence / reproduction:** At 1440×900, Hero travel is 1,620 px. The central statement is fully visible for only about 194 px (`p=.44–.56`) before fading, while the ink flood begins at `.55`. About travel is 1,080 px; the final fact finishes near `.86`, leaving about 151 px of settled dwell. The implementation’s About scene was shortened from the approved prototype’s 260vh to 220vh.
- **Why it matters:** The key identity statement and factual summary are the fastest-reading information on the page, yet their fully settled intervals are brief.
- **Recommended solution:** Increase Hero to about 300vh and widen the full-message hold to roughly `.42–.62`; start the flood later, around `.64–.68`. Increase About to about 240vh, complete the last fact by roughly `.80`, and retain the final 20% as a stable reading state. Recheck the handoff into Work so no blank plateau is introduced.
- **Expected benefit:** Noticeably more breathing room at the two highest-level narrative moments.
- **Risk to existing design:** Low to medium; ink-fill timing and About handoff need visual review.

### F-08 — Missing certificate scans are presented as “View certificate”

- **Severity:** Medium
- **Type:** Confirmed UX/content integrity issue
- **Location:** CTA in `src/sections/learning.ts:22-31`; fallback rendering at `src/sections/learning.ts:35-42`; missing `ml-specialization` and `ielts` assets relative to `src/content/credentials.ts:17-25`
- **Evidence / reproduction:** In production, select Machine Learning Specialization or IELTS 7.5. The CTA says “View certificate,” but the full-screen viewer shows a generated title card. The “Certificate scan goes here” disclosure is preview-only, so a visitor is not told that the scan is absent.
- **Why it matters:** A typeset substitute can be mistaken for evidence and conflicts with the site’s strong honesty standard.
- **Recommended solution:** Before launch, add the two scans after redacting private identifiers. Until then, change the CTA to “View credential details” and visibly label the viewer “Scan unavailable,” or make those two tiles non-viewer entries.
- **Expected benefit:** Clearer expectations and stronger trust.
- **Risk to existing design:** Low.

### F-09 — Mobile hides project summaries in three chapters

- **Severity:** Medium
- **Type:** Confirmed responsive information-hierarchy issue
- **Location:** `src/styles/viewer.css:46-55`
- **Evidence / reproduction:** At widths below 820 px, `.p-stage .w-sub` and `.note` are `display:none`. Beat chapters replace the hidden summary with beat paragraphs, but Distributed RAG, Support RAG, and MNIST lose their concise explanation during the entire 440vh pinned scene. The visitor must reach the dossier to recover context.
- **Why it matters:** Mobile recruiters see strong visuals and headlines but less explanation than desktop users; this slows rapid comprehension.
- **Recommended solution:** Keep a clamped 2–3 line summary on non-beat chapters, with slightly smaller type and spacing. Hide only secondary notes when vertical space is constrained. A height-based compact mode can further reduce copy on genuinely short screens.
- **Expected benefit:** Better comprehension without materially changing the composition.
- **Risk to existing design:** Medium; requires validating stage fit on small heights.

### F-10 — Short landscape viewports use desktop layouts and clip pinned content

- **Severity:** Medium
- **Type:** Confirmed responsive defect
- **Location:** Width-only breakpoints in `src/styles/viewer.css:46-55` and `:117-124`; Experience layout in `src/styles/experience.css:15-37`; sticky overflow at `src/styles/base.css:34-36`
- **Evidence / reproduction:** Chromium at 844×390 had no horizontal overflow or page errors, but visual inspection showed Experience photos touching/overlapping the fixed header and content clipped at the top/bottom of the sticky stage. Because 844 px is above the 820/640 width breakpoints, the short-height device receives the full desktop composition. DrRepo’s mode controls/caption also fall below the visible stage at intermediate progress.
- **Why it matters:** Landscape phones, split-screen windows, and short laptop/browser configurations can never scroll inside the pinned stage to recover clipped content.
- **Recommended solution:** Add a compact `@media (max-height: 600px)` path: reduce heading top offsets, image/card sizes, and beat minimum heights; switch project stages to the compact stacked layout when either width or height is constrained; constrain Experience photo fans away from header/safe-area bounds.
- **Expected benefit:** Makes pinned scenes usable across aspect ratios rather than only width classes.
- **Risk to existing design:** Medium; requires screenshot review at 844×390, 1024×600, and browser zoom ≥200%.

### F-11 — DrRepo performs layout reads during every scroll update

- **Severity:** Medium
- **Type:** Measured scroll-performance issue
- **Location:** `src/sections/projects/drrepo.ts:44-54`, especially `:51`
- **Evidence / reproduction:** The update loop toggles classes/writes styles, then reads `img.offsetHeight` and `s.clientHeight` for the architecture shot on every frame. In a three-second desktop scrub, DrRepo measured 19.3 ms mean, 33.4 ms p95, 50 ms p99, and 23 frames over 32 ms. Other chapters were mostly 16.8 ms p95.
- **Why it matters:** It creates visible judder in the project most likely to be opened first and is amplified by high-resolution screenshot loading/decoding.
- **Recommended solution:** Measure the architecture overflow once after image decode and on ResizeObserver events, store it, and make `update(p)` write-only. Avoid class writes before geometry reads. Re-profile after lazy chapter mounting so image decode cost is separated from scroll cost.
- **Expected benefit:** Stable 60 fps chapter motion on desktop and better low-end headroom.
- **Risk to existing design:** Low if measurements are invalidated on resize and image decode.

### F-12 — Experience thumbnails download full-resolution source photos

- **Severity:** Medium
- **Type:** Confirmed bandwidth inefficiency
- **Location:** Image creation at `src/sections/experience.ts:64-73`; source inventory under `src/assets/photos/experience/`; no `srcset`/`sizes`
- **Evidence / reproduction:** Many 1,200–1,800 px images (up to about 413 kB each) render as 132×96 px desktop or 82×60 px mobile cards. Photo assets total approximately 5.0 MB. Lazy loading protects initial load, but entering Experience can trigger several megabytes for thumbnail-only presentation.
- **Why it matters:** It can cause late decode/network work exactly while the user is scrolling the most animation-heavy main section.
- **Recommended solution:** Generate 320/640 px WebP or AVIF thumbnail variants at build time or during asset preparation and use `srcset`/`sizes`. Keep full scans only for the certificate viewer. Add explicit intrinsic width/height metadata where possible.
- **Expected benefit:** Faster Experience loading, less decode work, and lower mobile data usage.
- **Risk to existing design:** Low; preserve crops with the current `object-fit` rules.

### F-13 — Installed Vite version has a high-severity advisory

- **Severity:** High
- **Type:** Confirmed dependency/security issue
- **Location:** `package.json:17` and lockfile
- **Evidence / reproduction:** `npm audit --audit-level=moderate` exited 1 and reported one high-severity vulnerability group for Vite `<=6.4.3`, including development-server file-read/path-bypass and `launch-editor` issues. The configured range is `^6.3.5`.
- **Why it matters:** A purely static production deployment is not directly exposed to the Vite dev server, but developer machines, preview environments, or any deployment that serves via Vite may be. It is also a preventable supply-chain gate failure.
- **Recommended solution:** Upgrade Vite to an audited fixed release, review the changelog and lockfile, then rerun build, E2E tests, screenshots, and `npm audit`. Do not expose `vite dev` or `vite preview` publicly.
- **Expected benefit:** Removes a known high-severity tooling risk.
- **Risk to existing design:** Low to medium; Vite upgrades can change asset URLs/build behavior and require full regression checks.

### F-14 — Viewer state is not represented in the URL or browser history

- **Severity:** Medium
- **Type:** Confirmed navigation/discoverability limitation
- **Location:** `src/sections/viewer.ts:70-124`; `src/sections/learning.ts:45-116`
- **Evidence / reproduction:** Opening DrRepo left the URL at `/`. Next Project and certificate navigation also do not update history. Browser Back cannot close the viewer or return to the previous project, and a recruiter cannot share a direct project/certificate state.
- **Why it matters:** Deep links are valuable for applications and project sharing; Back-button expectations are especially strong in full-screen overlays.
- **Recommended solution:** Use lightweight hash routes such as `#project/drrepo` and `#certificate/aws-cloud-foundations`. Push state on open/switch, close on `popstate`, and restore scroll/focus. Do not add a router dependency.
- **Expected benefit:** Better sharing, navigation recovery, analytics attribution, and recruiter efficiency.
- **Risk to existing design:** Medium; requires careful history/focus/scroll synchronization.

### F-15 — Critical links/content depend entirely on successful JavaScript initialization

- **Severity:** Medium
- **Type:** Reliability/progressive-enhancement risk
- **Location:** Empty dynamic hosts at `index.html:74`, `:86`, and `:93`; outbound anchors without source `href` at `index.html:24`, `:76`, `:106-108`; initialization chain at `src/main.ts:29-36`
- **Evidence / reproduction:** With module execution blocked or an early initialization exception, Selected Work, Experience, Learning, email, and outbound hrefs remain empty/unusable. All initializers run in one unguarded sequence.
- **Why it matters:** A single runtime/browser/asset failure can remove the proof and contact pathways that the static page most needs to preserve.
- **Recommended solution:** Put real hrefs in source HTML for CV/GitHub/LinkedIn, include a minimal `<noscript>` contact/work fallback, and isolate optional section initializers so one failure does not abort later sections. Lazy chapter mounting from F-04 further reduces this coupling.
- **Expected benefit:** Better resilience, crawling, and graceful degradation.
- **Risk to existing design:** Low; fallback content can remain visually hidden when enhanced successfully.

### F-16 — Social/SEO metadata is incomplete

- **Severity:** Medium
- **Type:** Confirmed production-readiness gap
- **Location:** `index.html:6-13`; acknowledged at `README.md:48`
- **Evidence / reproduction:** Title and descriptions are present, but there is no canonical URL, `og:url`, `og:image`, image alt metadata, or large Twitter card. The configured Twitter card is `summary`.
- **Why it matters:** Portfolio links shared in applications, messaging, and social feeds will not have the intended authored preview.
- **Recommended solution:** After the domain is final, add canonical/OG URL metadata and a purpose-built 1200×630 social card; use `summary_large_image`. Validate with platform debuggers after deployment. Add Person/CreativeWork structured data only if kept accurate and useful.
- **Expected benefit:** More professional link previews and clearer canonical indexing.
- **Risk to existing design:** None.

### F-17 — Default focus color is below 3:1 on paper backgrounds

- **Severity:** Medium
- **Type:** Confirmed accessibility styling issue
- **Location:** Global focus style at `src/styles/base.css:6`; color tokens at `src/styles/tokens.css:3-4`
- **Evidence / reproduction:** `--blue-lit` (`#7E8BFF`) against paper (`#E8E9E3`) measures approximately 2.45:1. Learning/certificate controls override to the darker blue, but fixed header links and other light-surface focus states can use the lighter outline.
- **Why it matters:** WCAG 2.2 focus appearance requires sufficient contrast against adjacent colors; the low-contrast state is hardest to see on the light scenes.
- **Recommended solution:** Use `--blue` on paper and `--blue-lit` on ink, or use a two-color focus treatment (dark outer ring plus light inner gap) that works across the mixed/difference header.
- **Expected benefit:** More reliable keyboard wayfinding without changing hover styling.
- **Risk to existing design:** Low.

### F-18 — Feedback, motion preferences, and failure states need small robustness upgrades

- **Severity:** Low
- **Type:** Confirmed polish opportunities
- **Location:** Clipboard feedback `src/sections/contact.ts:15-27`; fixed media-query snapshot `src/lib/dom.ts:17`; SirenGrid fetch failure `src/sections/projects/sirengrid.ts:135-145`; certificate pointer handling `src/sections/learning.ts:105-115`
- **Evidence / reproduction:** Copy feedback changes button text but has no explicit live region/reset; reduced-motion preference is read only once and does not react to a system change; SirenGrid silently leaves a blank visual on JSON failure; certificate swipe has no `pointercancel` cleanup.
- **Why it matters:** These are uncommon paths, but each can make an otherwise polished interaction feel unfinished.
- **Recommended solution:** Add polite status feedback and reset for Copy; listen for `matchMedia` changes or document reload requirement; show a small non-blocking map fallback/retry message; clear swipe state on `pointercancel`.
- **Expected benefit:** Better assistive-technology feedback and edge-case reliability.
- **Risk to existing design:** Low.

### F-19 — Test coverage validates happy paths but misses the discovered launch risks

- **Severity:** Medium
- **Type:** Confirmed quality-gate gap
- **Location:** `tests/site.spec.ts:3-94`; `playwright.config.ts:8-11`
- **Evidence / reproduction:** The 14 desktop/mobile tests pass, but there are no assertions for focus containment, live link status, viewer history/deep links, reverse-scroll equivalence, all five chapter states, short-height/landscape layouts, swipe/pointer cancellation, dynamic reduced motion, image/performance budgets, or Firefox/WebKit behavior.
- **Why it matters:** The broken CV and escaping modal focus both passed the current suite. Motion regressions can also ship without a deterministic progress check.
- **Recommended solution:** Add focused tests for those high-value paths. Keep visual screenshot scripts, but add a small reviewed baseline set at 1440×900, 390×844, and 844×390. Add a non-flaky bundle/asset budget and a repeated synthetic performance trend rather than a single strict timing assertion.
- **Expected benefit:** Prevents recurrence of the exact issues found in this audit.
- **Risk to existing design:** None; CI time increases modestly.

## C. Scrolling & Motion Analysis

### Current measured scene travel

| Scene | Desktop 1440×900 | Pixel 7 emulation | Assessment |
| --- | ---: | ---: | --- |
| Hero | 2,520 px total / 1,620 px active travel | 2,349 / 1,510 px | Slightly rushed around the central message/flood overlap |
| About | 1,980 / 1,080 px | 1,846 / 1,007 px | Short for word reveal + three facts; less than approved prototype |
| Work | Natural 1,474 px content | Natural 2,042 px content | Good; no pinning change needed |
| Experience | 4,140 / 3,240 px | 3,859 / 3,020 px | Enough aggregate distance, but distributed unevenly on desktop |
| Project chapter | 3,960 / 3,060 px | ~3,692 / ~2,853 px | Good for single narratives; modestly short for five text beats |
| Learning | Natural 797 px | Natural 1,229 px | Good |
| Contact | 900 px | 839 px | Good |

### Section-by-section recommendations

#### Hero

- **Keep:** Split-name/portrait concept, native scroll, and ink-flood handoff.
- **Change:** Increase from 280vh to about 300vh; give the central statement a stable `.42–.62` interval; start the flood later around `.64–.68` and finish near `.98`.
- **Reason:** The message is currently fully settled for only ~194 desktop pixels and competes with the flood almost immediately.
- **Reverse behavior:** Direct style mapping is deterministic and worked correctly.

#### About

- **Keep:** Word illumination and numbered fact reveal.
- **Change:** Increase 220vh to about 240vh; finish the word reveal slightly earlier; complete the last fact by `.80` and leave the final 20% stable.
- **Reason:** The approved prototype used 260vh, and the current final dwell is only ~151 desktop pixels. 240vh restores breathing room without recreating the removed photo composition or adding empty space.

#### Work index

- **Keep unchanged:** It is a natural-scroll information surface and gives recruiters fast access. Row density, hierarchy, hover/focus feedback, and mobile stacking are effective.

#### Experience

- **Desktop:** Replace the full cubic position ease with linear or mostly-linear movement. Keep 460vh initially and re-test; increase to 480vh only if real trackpad review still feels rushed.
- **Mobile/touch:** Preserve stop-to-stop interpolation, but target roughly 500 px of vertical travel per stop. A 500–520vh mobile height is a reasonable starting point.
- **Short viewports:** Add a compact height-based layout so cards remain inside the stage.
- **Reverse behavior:** State returns correctly, but background/stop CSS transitions can trail quick reversals. Prefer progress-derived opacity where feasible.

#### DrRepo & SirenGrid

- **Change:** Give beat chapters a 500vh modifier rather than changing every project. Replace floor-only switching with a progress-derived crossfade and a long stable reading interval.
- **DrRepo-specific:** Cache image overflow measurements; do not read layout inside every update.
- **Reason:** These chapters carry five paragraphs and need more dwell; they are also the most sensitive to skipped beat boundaries.

#### Distributed RAG

- **Keep 440vh:** Request flow, completion count, and final comparison already occupy broad ranges. The final result has a useful hold.
- **Mobile:** Retain a clamped summary so the visual has immediate context.

#### Customer Support RAG

- **Keep 440vh:** Typing, drop, nearest-neighbor links, retrieval label, and category bars are well sequenced.
- **Mobile:** Retain a short summary; the canvas labels alone should not carry all explanation.

#### MNIST

- **Keep 440vh:** Stroke → grid → probabilities is clear and appropriately staged.
- **Mobile:** Retain a short summary and ensure the accuracy/note relationship remains understandable when the note is hidden.

#### Learning & Contact

- **Keep unchanged:** Both are intentionally still, readable recovery sections after the immersive scenes. Extra pinned distance would reduce usability.

### Input-device assessment

- **Mouse wheel / trackpad:** Native scroll is the right choice. Fast deltas expose the desktop Experience acceleration and floor-based beat switching; address the mappings rather than adding a global smoothing library.
- **Reverse scrolling:** Directly calculated transforms replay correctly. Time-based class transitions in beats/backgrounds can lag rapid reversals and should become progress-derived where practical.
- **Touch:** Pixel 7 emulation passed layout and interaction tests, and the stepped Experience model is appropriate. Physical-device inertia, Safari toolbar resizing, and real swipe feel were not available and remain required before launch.
- **Reduced motion:** The dedicated unpinned rest layout is a strong implementation and passed desktop/mobile automation. Dynamic preference changes are not handled until reload.

## D. Prioritized Improvement Roadmap

### 1. Must fix before launch

1. Replace and independently verify the CV URL.
2. Confirm/remove the three project role placeholders.
3. Contain focus in both viewers and inert the fixed header/background.
4. Upgrade Vite to an audited fixed version and rerun all gates.
5. Clearly label or supply the two missing certificate scans.
6. Add the final domain, canonical metadata, and social preview image.

### 2. High-value UX improvements

1. Normalize desktop Experience movement; then tune mobile Experience distance.
2. Extend About and the Hero’s central-message hold.
3. Give only DrRepo/SirenGrid longer, progress-scrubbed beat scenes.
4. Preserve concise mobile summaries for non-beat chapters.
5. Add compact short-height layouts.
6. Add hash/history state for project and certificate viewers.

### 3. Performance & technical optimizations

1. Lazy-mount and isolate project chapters.
2. Remove DrRepo’s per-frame layout reads.
3. Generate responsive Experience thumbnails.
4. Put critical outbound hrefs directly in HTML and add graceful fallbacks.
5. Remove the scroll engine’s duplicate visible-scene geometry read (`tick()` plus `progressOf()`) during implementation cleanup; this is a low-risk micro-optimization after larger items.
6. Add performance/resource budgets and targeted regression coverage.

### 4. Optional visual refinements

1. Use context-aware focus-ring colors on paper versus ink.
2. Add polite status feedback for Copy and certificate changes.
3. Refine quick-reversal opacity for Experience backgrounds and beat copy.
4. Consider a subtle project-chapter progress cue only if usability testing shows visitors do not realize the dossier follows; do not add one by default.

## E. Quick Wins

- Replace the 404 CV URL and test it signed out.
- Replace/remove all `todo: true` public role rows.
- Upgrade Vite and lockfile, then rerun `npm audit`.
- Add `og:image`, canonical URL, `og:url`, and `summary_large_image` after the domain is known.
- Change missing-scan CTAs to “View credential details” and disclose scan availability.
- Use the darker blue focus ring on paper surfaces.
- Add `fetchpriority="high"` to the hero portrait when present; its container already reserves space, so this should not affect layout.
- Cache DrRepo’s architecture overflow measurement after image decode.
- Add focus-trap and external-link-response tests.
- Add a `pointercancel` handler and polite Copy status/reset.

## F. Verification

### Checks executed

| Check | Result |
| --- | --- |
| `npm run build` | **Passed.** TypeScript strict/no-unused checks and Vite production build completed. |
| Production bundle | JS 44.79 kB raw / 17.70 kB gzip; CSS 30.37 kB raw / 7.49 kB gzip; 5 font files total ~160.9 kB raw. |
| `npm run test:e2e` | First attempt could not launch because the pinned Playwright browser was absent. After `npx playwright install chromium`, **14/14 passed** across desktop and Pixel 7 projects. No assertion failures. |
| Main-page screenshots | **Passed with no page errors or horizontal overflow** at 1440×900, 1366×768, 768×1024, 390×844, and 844×390. Visual inspection found the short-height clipping described in F-10. |
| Project-viewer screenshots | All five projects captured at multiple progress points on desktop, mobile, and 844×390. Scripts reported no page errors and restored focus to the originating row. |
| Keyboard audit | Focus restoration and Escape passed. Focus containment failed for both viewers (F-02). |
| Local resource/runtime audit | No failed requests, no HTTP ≥400 responses from local assets, 819 initial DOM nodes. |
| Unthrottled local lab metrics | Desktop FCP 256 ms, LCP 552 ms, CLS 0.00006; mobile FCP 124 ms, LCP 292 ms, CLS 0. These are localhost values, not field CWV. |
| Throttled synthetic profile | 4× CPU, 1.6 Mbps, 150 ms latency: desktop LCP 1.94–2.60 s; mobile 2.11–2.38 s; CLS 0–0.00006. One desktop sample exceeded the 2.5 s “good” target. |
| Interaction timing | Unthrottled lab maximum observed event duration: 96 ms desktop, 24 ms mobile. This is not a field INP measurement. |
| Main scroll frames | 16.8 ms p95 on desktop and mobile scripted full-page passes; two desktop frames exceeded 32 ms. |
| Project scroll frames | DrRepo desktop: 33.4 ms p95, 50 ms p99, 23 frames >32 ms. Other chapters were mostly 16.8 ms p95 with occasional 33.4 ms frames. Mobile chapter passes held ~16.8 ms p95. |
| Link verification | All GitHub profile/repository URLs returned 200. CV returned 404 on HEAD and GET. LinkedIn returned bot-block status 999, so it was not conclusively verified. |
| `npm audit --audit-level=moderate` | **Failed:** one high-severity Vite vulnerability group (F-13). |
| Reduced motion | Automated desktop/mobile tests passed; visual rest layout is readable and unpinned. |
| Repository cleanliness | Temporary audit harnesses were removed. Only this report remains as an intentional repository change. |

### Checks not fully verifiable in this environment

- Field p75 LCP, CLS, and INP: no production RUM/CrUX data or final domain exists.
- Real trackpad inertia, physical mouse-wheel detents, iOS Safari toolbar behavior, Android browser variance, and physical touch feel.
- VoiceOver, NVDA, or JAWS output; keyboard and DOM semantics were inspected, but no actual screen-reader session was available.
- Firefox and WebKit rendering/animation behavior; the configured Playwright matrix currently runs Chromium device profiles only.
- Production CDN caching/compression/security headers, 404 routing, sitemap/robots behavior, and final-domain redirects.
- LinkedIn destination availability due its automated-client block.

## Final Assessment

Preserve the design. The concept, typography, project storytelling, and restraint are working. The best next step is a focused hardening pass: repair launch blockers, normalize the few rushed scenes, lazy-mount the hidden chapters, and close the accessibility/responsive gaps. Those changes should make the site feel calmer and more professional without diluting the creative identity that already makes it memorable.
