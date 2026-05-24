# Original Prompt
```
Sweet! Alright see if you approve the idea:
- For this one I wanted to take a user-facing cinematic approach kinda explaining the value going through the steps a user would take/see on the app. (but remember not a walkthrough or anything).

This means:
- Starting off with a Risk level graph growing, as a physical object almost, taking over the scene;
- Then perhaps a 'notification signal appears on the top right corner (perhaps a bell circle object which either grows a counter clockwise dial around it indicating there's a notification, or simply just shaking)
- That notification signal expands laterally in a springy way to show a message like "New Training Assigned" something like that with slightly better wording and few words (as if it was the notification);
- After this the graph  (which has the center of the screen and almost the entire screen at this point) kinda  'drops' into its place in the user's statistics dashboard (a representation of it) revealing the dashboard;
- Then we have to have something on the 'assigned training' card of the dashboard right, and throughout that motion kinda point to it somehow. either something from the notification points to it, or better, we dim everything else and bring that card slightly forward;
- Then we use the same cursor/pointer from F1 to click it. It opens some sort of the course's overview with all the modules, and we make an animation to represent the course's modules being completed, like loading bars filling (making a mexican wave kinda from top to bottom);
- Then the course is complete, we show some sort of resolution like a certificate or something
- And then perhaps a small reduction in the risk level graph.
```

---

# F2 — Targeted Training (LMS) Animation Plan

> **Composition**: `F2TrainingMomentum` · 1600×1000 · 30fps · ~540 frames (~18s)
> **Vibe**: Cinematic, user-facing narrative — NOT a walkthrough. Captures the *value* of the LMS feature through the eyes of a learner.

---

## Narrative Arc

**Tension** → Risk is rising, something needs to happen.
**Action** → Training is assigned and completed.
**Payoff** → Risk drops. The system works.

---

## Sections (Build Order)

### 0. Scaffolding
- [x] Empty component, color palette, shared easing utilities
- [x] Composition registration in Root.tsx (already wired, unchanged)
- [x] Reusable helpers: `fade`, `easeOutCubic`, `easeInOutCubic`, `smoothStep`, `smoothBump`, `smoothCount`, `smoothPercent`, `mix`, `cubicPoint`, `clamp01`
- [x] Font: Inter (system stack, matching F1)
- [x] Cursor SVGs copied from F1 (`ThemedArrowCursor`, `ThemedPointerHand`)
- [x] AmbientGrid backdrop (matching F1)
- [x] TypeScript compiles clean ✓

---

### 1. Risk Graph — Hero Element (0s → ~3s)
- [x] Large SVG risk-score line graph, centered, filling most of the frame
- [x] Line draws on progressively (strokeDashoffset animation via pathLength="1")
- [x] Y-axis: risk % · X-axis: months (JAN–SEP)
- [x] Line climbs upward — risk is increasing, feels ominous
- [x] Subtle glow trail behind the line (blurred wider stroke + filter)
- [x] Big "Learner Risk Score" label + current percentage animating up (58%) + "rising" in amber
- [x] Dark ambient background with grid + vignette (matching F1's mood)
- [x] The graph feels like a physical object — spring intro scale, ground glow shadow
- [x] Gradient area fill revealed progressively with clipPath
- [x] Data point dots at each month, pulsing amber end dot with ring
- [x] TypeScript compiles clean ✓

---

### 2. Notification Beat (~3s → ~5s)
- [X] Bell icon appears top-right — subtle entrance (scale spring)
- [X] Bell shakes or gets a counter-clockwise progress ring filling around it
- [X] Bell expands laterally (spring animation) into a notification banner
- [X] Banner text: something like **"New Training Assigned"** (short, specific)
- [X] The notification feels organic — springy, not mechanical

---

### 3. Dashboard Reveal (~5s → ~7.5s)
- [X] The hero graph **scales down and drifts** into its position in a dashboard layout (as if dropping/falling into position)
- [X] Like a camera pulling back — "oh, this graph lives *here*"
- [X] Dashboard elements fade/spring in around it:
  - Sidebar hint (minimal, just shape + nav items)
  - Top bar with user info
  - Stats cards row
  - **Assigned Training card** (the key element)
- [X] Light theme (matching F1's AppWindow style) — white/light surfaces, purple accents
- [X] The dashboard doesn't need to be pixel-perfect — just enough to feel real

---

### 4. Card Focus + Cursor Click (~7.5s → ~9.5s)
- [X] Everything dims to ~30% opacity except the Assigned Training card
- [X] Card scales up slightly (1.03×), gets a subtle purple glow border
- [X] Cursor (reuse F1's `ThemedArrowCursor` + `ThemedPointerHand`) enters from edge
- [X] Follows a bezier path to the card
- [X] Pointer hand appears near card → click pulse animation
- [X] Card "opens" — transition to course overview

---

### 5. Course Overview + Module Wave (~9.5s → ~13s)
- [ ] Course overview panel/page slides or morphs in
- [ ] Shows course title ("Suspicious Login Defense" or similar)
- [ ] Module list with ~4-5 module rows, each with:
  - Module title
  - Duration badge
  - Progress bar (empty initially)
- [ ] **Mexican wave**: Progress bars fill one by one from top to bottom
  - Each bar fills over ~0.5s with a staggered delay (~0.3s between each)
  - As each completes, a small checkmark appears
  - Feels satisfying and rhythmic
- [ ] Overall course progress indicator also fills in sync

---

### 6. Certificate Stamp (~13s → ~15s)
- [ ] Course complete state
- [ ] Certificate element **stamps** into existence:
  - Spring scale from 0 → 1 with overshoot
  - Subtle glow burst / seal shine effect
- [ ] Shows: award icon, course name, "Completed" badge
- [ ] Brief celebratory beat — not long, just punchy

---

### 7. Risk Reduction + Resolution (~15s → ~18s)
- [ ] Camera/view shifts back to show the risk graph
- [ ] The risk line **drops** — a new segment draws downward
- [ ] Risk percentage animates down (58% → 42% or similar)
- [ ] "Projected Risk" label with the lower number in green
- [ ] Resolution text fades in: something like
  **"The right lesson at the right moment."**
  + sub: "Training paths shaped by risk, role, and results."
- [ ] Final beat — everything settles, slight fade

---

## Design Tokens

```
Background:     #07060b (dark, matching F1)
Panel/Surface:  #fbfbfd / #f4f3f8 (light theme dashboard)
Text:           #15131d (dark on light) / #ededed (light on dark)
Muted:          #73717d
Primary:        #7c3aed
Primary Soft:   #a78bfa
Amber/Warning:  #f59e0b
Red/Risk:       #ef4444
Green/Success:  #34d399
Border:         rgba(167,139,250,0.18)
```

---

## Reference Files

| What | Where |
|---|---|
| F1 animation (pattern reference) | `src/f1/F1CampaignCommandCenter.tsx` |
| Current F2 (replacing) | `src/f2/F2TrainingMomentum.tsx` |
| Root composition config | `src/Root.tsx` |
| Salespage F2 section | `Microsite/site/src/components/FeatureShowcase.tsx` |
| Core app course cards | `core/web/src/components/courses/CourseCard.tsx` |
| Core app module learner | `core/web/src/components/courses/ModuleLearner.tsx` |
| Core app course data | `core/web/src/components/courses/courseData.ts` |

---

## Notes
- Single-file component (matching F1 pattern)
- All animation via `useCurrentFrame()` + `interpolate()` — NO CSS animations
- Reuse cursor components from F1 (ThemedArrowCursor, ThemedPointerHand)
- lucide-react for icons
- Inter font family (system stack)

