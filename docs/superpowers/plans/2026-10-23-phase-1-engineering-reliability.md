# Phase 1 Engineering, Performance & Reliability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve the audit's confirmed Phase 1 engineering, accessibility, performance, security, and constrained-viewport defects without changing the approved visual direction or Phase 2 scroll pacing.

**Architecture:** Keep the current native-scroll and scene architecture. Add small shared interaction utilities for modal behavior, create project chapter internals on first use with local failure containment, move DrRepo geometry measurement out of its frame update, and use targeted height-based CSS for constrained stages. Extend the existing Playwright suite with behavior-level regressions and use a repeatable browser measurement for before/after comparison.

**Tech Stack:** TypeScript, Vite 6, native DOM/CSS, Playwright Chromium.

**Spec:** `docs/CODEX_UX_AUDIT.md`

## Global Constraints

- Preserve the approved design, animations, typography, and creative direction.
- Do not redesign or simplify visual effects unnecessarily.
- Work incrementally and test each significant change.
- Run production builds, Playwright tests, and relevant performance measurements.
- Compare performance before and after.
- Do not invent missing content or replace CV/certificate links without verified assets.
- Keep Phase 2 scrolling/pacing changes for a separate iteration.
- Do not commit or push before human review; commit steps in generic execution skills are intentionally omitted.

## Review Focus

- Keyboard traversal in either viewer must never reach page controls, including reverse traversal from the first dialog control.
- A failure while constructing or mounting one project chapter must not prevent the viewer, other chapters, or the main page from remaining usable.
- A freshly loaded page must not create heavy hidden project visuals or request SirenGrid map data.
- At 844×390 and 1024×600, pinned project and Experience content must remain within usable stage bounds without horizontal overflow.
- Scroll callbacks must not add repeated geometry reads in DrRepo or duplicate the scene rectangle read.

---

### Task 1: Establish baselines and preserve existing work

**Files:**
- Inspect: `docs/CODEX_UX_AUDIT.md`
- Inspect: current Git diff and production output
- Create: task-local measurement artifacts under ignored `.tmp/`

**Interfaces:**
- Consumes: audited metrics and the current uncommitted Phase 1 work.
- Produces: recorded build, audit, E2E, DOM/startup, and DrRepo frame measurements for comparison.

- [x] **Step 1:** Run the current production build, Playwright suite, and dependency audit.
- [x] **Step 2:** Materialize an untouched `HEAD` baseline without modifying the working tree.
- [x] **Step 3:** Run the same deterministic browser measurement against baseline and candidate builds.

### Task 2: Modal containment and semantics

**Files:**
- Create/modify: `src/lib/modal.ts`
- Modify: `src/sections/viewer.ts`
- Modify: `src/sections/learning.ts`
- Test: `tests/site.spec.ts`

**Interfaces:**
- Produces: `trapFocus(event, container)` and `setPageInert(inert)` shared by both full-screen dialogs.

- [x] **Step 1:** Add failing Playwright tests for forward and reverse focus wrapping in both dialogs.
- [x] **Step 2:** Implement shared focus containment and inert all page-level siblings behind an open viewer.
- [x] **Step 3:** Verify Escape and focus restoration remain unchanged.
- [x] **Step 4:** Cover focus entering from outside the dialog and overlapping-dialog safety if the implementation permits either state.

### Task 3: Lazy project chapters with failure isolation

**Files:**
- Modify: `src/sections/viewer.ts`
- Test: `tests/site.spec.ts`

**Interfaces:**
- Produces: cached first-open chapter mounting while retaining the existing `Chapter` contract.

- [x] **Step 1:** Add a regression proving heavy project visuals are absent before their chapter opens.
- [x] **Step 2:** Construct, mount, register, and cache each chapter on first open.
- [x] **Step 3:** Add a user-readable, visually restrained fallback for a factory/mount failure and prove another chapter can still open.
- [x] **Step 4:** Verify first-open presentation has no empty flash during the existing iris transition.

### Task 4: Scroll hot-path cleanup

**Files:**
- Modify: `src/sections/projects/drrepo.ts`
- Modify: `src/lib/scroll-engine.ts`
- Test: `tests/site.spec.ts`

**Interfaces:**
- Produces: cached DrRepo architecture overflow updated on image readiness/resize, and `progressOf(el, rect)` reuse from `tick()`.

- [x] **Step 1:** Add regressions that instrument geometry reads during a viewer scroll update.
- [x] **Step 2:** Move DrRepo overflow reads outside `update()` and reuse the visible-scene rectangle.
- [x] **Step 3:** Ensure observer/listener lifetime does not accumulate and remeasure after decoded-image or viewport changes.
- [x] **Step 4:** Profile the DrRepo scrub using the same baseline/candidate harness.

### Task 5: Dependency and constrained-viewport hardening

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/styles/viewer.css`
- Modify: `src/styles/experience.css`
- Test: `tests/site.spec.ts`

**Interfaces:**
- Produces: an audited Vite release and compact layout rules activated by viewport height without changing scene travel or progress mappings.

- [x] **Step 1:** Upgrade Vite to a fixed release and verify `npm audit --audit-level=moderate` exits zero.
- [x] **Step 2:** Preserve mobile project summaries and add an initial short-height project rule.
- [x] **Step 3:** Add failing 844×390 and 1024×600 tests covering project controls and Experience photo/header bounds.
- [x] **Step 4:** Implement the smallest height-based Experience/project adjustments that keep content usable.
- [x] **Step 5:** Run visual captures at 1440×900, 390×844, 844×390, and 1024×600.

### Task 6: Low-risk reliability polish and final gates

**Files:**
- Modify: `src/styles/base.css`
- Modify: `src/sections/contact.ts`
- Modify: `src/sections/learning.ts`
- Modify: `src/sections/projects/sirengrid.ts`
- Modify: `tests/site.spec.ts`

**Interfaces:**
- Produces: contrast-safe focus treatment, resettable polite clipboard feedback, pointer-cancel cleanup, and a non-blocking SirenGrid failure state.

- [x] **Step 1:** Add focused regressions for clipboard status/reset, pointer cancellation, and SirenGrid fetch failure.
- [x] **Step 2:** Implement the minimal accessible feedback and cleanup behaviors.
- [x] **Step 3:** Use a focus ring that remains visible on paper and ink surfaces without changing hover design.
- [x] **Step 4:** Run typecheck/build, the complete Playwright matrix, audit, screenshots, and performance comparison.
- [x] **Step 5:** Review the complete diff against this plan and report any deferred items or environment limitations.
