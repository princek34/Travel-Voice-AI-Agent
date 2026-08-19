# UI/UX Design Specification & System Design
## Travel Voice AI Agent

**Document Version:** 1.0.0  
**Design Philosophy:** Function-Driven, Premium Minimalist, Voice-First, Fluid & Responsive  

---

## 1. Design Principles & Aesthetic Direction

### 1.1 Core Principles
1. **Voice-First Immediate Clarity:** The voice interaction surface is the hero element. The user must immediately understand when the AI is listening, thinking, executing tools, or speaking.
2. **Dual-Pane Cognitive Balance:** Dual-pane layout on desktop separates conversational flow (left 40%) from rich structured itinerary and visual travel cards (right 60%).
3. **Restrained, High-End Travel Luxury:** Warm, tactile textures, refined typography, and purposeful contrast. Inspired by editorial travel magazines and modern luxury aviation interfaces.
4. **Anti-Cliché Discipline:**
   - No purple neon glows on dark backgrounds.
   - No gratuitous gradient fills across headline keywords.
   - No pulsing headline biscuit badges.
   - No nested cards deeper than 2 levels.
   - No decorative filler icons or unneeded bento grids.

---

## 2. Color Palette & Token System

The design system is based on tailored HSL tokens with high contrast ratios exceeding WCAG 2.1 AA requirements (>= 4.5:1 for normal text, >= 7:1 for headers).

```
┌────────────────────────────────────────────────────────────────────────┐
│                        BRAND & SURFACE PALETTE                         │
├────────────────────────────────────────────────────────────────────────┤
│  Obsidian Void     Deep Slate        Card Slate       Border Slate     │
│  hsl(222, 47%, 7%) hsl(220, 26%, 14%) hsl(220, 20%, 18%) hsl(217, 19%, 27%)   │
├────────────────────────────────────────────────────────────────────────┤
│  Ocean Teal        Warm Sand         Coral Accent     Glacier White    │
│  hsl(187, 85%, 43%) hsl(35, 60%, 75%) hsl(18, 90%, 58%)  hsl(210, 40%, 98%)   │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Color Tokens Specification

| Token Name | Hex Code | HSL Value | Purpose |
| :--- | :--- | :--- | :--- |
| `bg-primary` | `#0B0F17` | `hsl(222, 47%, 7%)` | Primary canvas background (deep obsidian) |
| `bg-surface` | `#161E2E` | `hsl(220, 26%, 14%)` | Card containers, sidebar, panels |
| `bg-surface-elevated` | `#1E293B` | `hsl(220, 20%, 18%)` | Modals, active tabs, floating tooltips |
| `border-subtle` | `#26334D` | `hsl(217, 19%, 23%)` | Container borders and divider lines |
| `border-active` | `#0EA5E9` | `hsl(199, 89%, 48%)` | Focus rings, active day tab highlights |
| `text-primary` | `#F8FAFC` | `hsl(210, 40%, 98%)` | Main headings, key titles, high-contrast text |
| `text-secondary` | `#94A3B8` | `hsl(215, 20%, 65%)` | Subheadings, descriptions, metadata |
| `text-muted` | `#64748B` | `hsl(215, 16%, 47%)` | Timestamps, placeholder labels |
| `accent-teal` | `#0D9488` | `hsl(175, 84%, 32%)` | Primary brand accent, verified tags |
| `accent-cyan` | `#06B6D4` | `hsl(189, 94%, 43%)` | Active voice wave, live stream pulse |
| `accent-coral` | `#F97316` | `hsl(24, 95%, 53%)` | Price badges, alerts, departure highlights |
| `accent-gold` | `#EAB308` | `hsl(48, 96%, 53%)` | Star ratings, morning time-slots, sun icons |
| `state-success` | `#10B981` | `hsl(158, 64%, 52%)` | Confirmed estimates, weather clear |
| `state-error` | `#EF4444` | `hsl(0, 84%, 60%)` | Mic error, tool timeout, offline alerts |

---

## 3. Typography System

* **Primary Interface Font:** **Inter** / **Plus Jakarta Sans** (Weights: 400 Regular, 500 Medium, 600 SemiBold, 700 Bold).
* **Editorial Travel Accent Font:** **Outfit** (Clean, geometric, modern travel headlines).
* **Monospace / Metric Font:** **JetBrains Mono** (Time slots, prices, durations, coordinates).

### 3.1 Type Scale & Hierarchy

| Role | Font Family | Size | Weight | Tracking | Line Height |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Header** | Outfit | 32px (`text-3xl`) | 700 | `-0.03em` | 1.2 |
| **Section Title** | Outfit / Jakarta | 22px (`text-xl`) | 600 | `-0.02em` | 1.3 |
| **Card Title** | Plus Jakarta Sans | 16px (`text-base`) | 600 | `-0.01em` | 1.4 |
| **Body Text** | Inter | 14px (`text-sm`) | 400 | `0` | 1.5 |
| **Small / Label** | Inter | 12px (`text-xs`) | 500 | `+0.01em` | 1.4 |
| **Price / Time Metric**| JetBrains Mono | 13px (`text-xs`) | 600 | `+0.02em` | 1.0 |

---

## 4. Spacing, Radius & Elevation Tokens

### 4.1 Spacing Scale
- `2xs`: 4px | `xs`: 8px | `sm`: 12px | `md`: 16px | `lg`: 24px | `xl`: 32px | `2xl`: 48px

### 4.2 Border Radius
- `radius-sm`: 6px (Badges, time tags, buttons)
- `radius-md`: 10px (Input fields, activity cards, quick chips)
- `radius-lg`: 16px (Main cards, itinerary day sheets, modals)
- `radius-full`: 9999px (Mic button, avatars, pills)

### 4.3 Depth & Elevation
- **Card Base:** `bg-surface border border-subtle shadow-sm`
- **Elevated Floating Panel:** `bg-surface-elevated border border-border-subtle shadow-xl shadow-black/40`
- **Voice Orb Ambient Glow:** `box-shadow: 0 0 32px -4px rgba(14, 165, 233, 0.25)`

---

## 5. Voice Interaction Interface Design

### 5.1 Voice State Machine Visuals

```
   ┌───────────────┐
   │     IDLE      │  ──► Static subtle outline, idle mic icon (Ready)
   └───────┬───────┘
           │ (User taps mic / triggers hotword)
           ▼
   ┌───────────────┐
   │   LISTENING   │  ──► Expanding ripple rings, cyan/teal wave visualizer
   └───────┬───────┘
           │ (Silence detected / speech ends)
           ▼
   ┌───────────────┐
   │  PROCESSING   │  ──► Orbiting particle or breathing amber glow
   └───────┬───────┘      Tool badges appear ("Searching flights to Rome...")
           │ (Agent streams reply)
           ▼
   ┌───────────────┐
   │   SPEAKING    │  ──► Dynamic sound bars, TTS audio wave, cancel/barge-in button
   └───────────────┘
```

### 5.2 Voice Component Details
1. **Interactive Voice Orb / Button:**
   - Center-docked or persistent in the bottom control bar.
   - Size: 64px diameter on desktop, 56px on mobile.
   - Micro-interaction: Smooth scaling (`scale-105`) with interactive sound-reactive amplitude bars when speaking.
   - Tap-to-Talk and Hold-to-Talk support.
2. **Live Voice Transcription Bubble:**
   - Floats directly above the voice bar while listening.
   - Displays real-time interim speech transcripts with subtle italic styling before finalizing.
3. **Interrupt / Stop Button:**
   - When the agent is speaking, the mic icon changes to an animated equalizer with a tap-to-stop tooltip ("Click to interrupt").

---

## 6. Layout & Screen Architecture

### 6.1 Desktop Layout (Dual-Pane Screen)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [Logo: Voyager AI]  Tokyo Trip 2026 (5 Days)        [Budget: $2,200 / $2,500]  [Profile]│
├─────────────────────────────────────────┬──────────────────────────────────────────────┤
│ ◄ CHAT & VOICE STREAM (40% Width)       │ ► ITINERARY & DESTINATION HUB (60% Width)    │
│                                         │                                              │
│ ┌─────────────────────────────────────┐ │ ┌─ Day 1 ── [Day 2] ── Day 3 ── Day 4 ── Day 5 ─┐│
│ │ Agent: "Welcome back! I've prepared │ │ │                                              ││
│ │ a 5-day Tokyo plan for you."        │ │ │ Day 2: Historic Asakusa & Akihabara Tech     ││
│ │ [Tool: Checked Weather (21°C Sun)]  │ │ │ Weather: ☀️ 21°C Clear  •  Est. Cost: $120   ││
│ └─────────────────────────────────────┘ │ ├──────────────────────────────────────────────┤│
│                                         │ │ 09:00 AM • Morning Activity                  ││
│ ┌─────────────────────────────────────┐ │ │ ⛩️ Senso-ji Temple & Nakamise Street        ││
│ │ User (Voice): "Make day 2 more      │ │ │   Explore Tokyo's oldest Buddhist temple.   ││
│ │ relaxed and add a cafe."            │ │ │   [1.5 hrs] • [Free] • [Historic / Walk]     ││
│ └─────────────────────────────────────┘ │ ├──────────────────────────────────────────────┤│
│                                         │ │ 12:30 PM • Dining Highlight                  ││
│ ┌─────────────────────────────────────┐ │ │ 🍜 Asakusa Imahan                           ││
│ │ Agent: "Updated Day 2 with a slow-  │ │ │   Traditional Sukiyaki & Bento Lunch.        ││
│ │ paced morning and vintage kissaten."│ │ │   [1.0 hr] • [$28/person] • [Dining]         ││
│ └─────────────────────────────────────┘ │ ├──────────────────────────────────────────────┤│
│                                         │ │ 03:00 PM • Afternoon Activity                ││
│                                         │ │ ☕ Cafe de L'Ambre (Hand-Drip Coffee)         ││
│                                         │ │   Historic Kissaten with aged bean roasts.   ││
│                                         │ │   [45 mins] • [$8] • [Cafe / Relaxed]        ││
│                                         │ └──────────────────────────────────────────────┘│
├─────────────────────────────────────────┴──────────────────────────────────────────────┤
│ [ 🎙️ (Listening...) "Say something like: 'Change dinner on day 3'..." ] [Send Text ↵] │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Mobile Layout (Responsive Tabbed Interface)
* Bottom Navigation Bar with three views:
  1. **Chat & Voice:** Main conversational screen with voice orb and live cards.
  2. **Itinerary:** Day tabs, timeline cards, cost breakdown.
  3. **Trip Details:** Flight & Hotel summaries, weather forecast, currency switcher.
* Sticky floating voice button always accessible at bottom center.

---

## 7. Component Specifications

### 7.1 Activity Timeline Card
- **Structure:**
  - Left border indicator color-coded by time of day (Morning: Gold, Afternoon: Cyan, Evening: Indigo).
  - Time badge (`JetBrains Mono`, 12px, e.g. `09:30 AM - 11:00 AM`).
  - Title with category icon (⛩️ Attraction, 🍽️ Dining, 🚶 Walk, ☕ Cafe, 🛍️ Shopping).
  - Concise description (max 2 lines).
  - Meta Pills: Duration (`1.5 hrs`), Estimated Cost (`$15`), Location Tag (`Shibuya`), Weather suitability (`Indoor / Outdoor`).
  - Interactive Action: Click to reveal map directions or alternative suggestions.

### 7.2 Flight Search Result Card
- Airlines logo / code (e.g. `ANA NH108`).
- Route visualization: `HND 09:30 ─── (Direct 10h 30m) ───► SFO 18:00`.
- Price pill with currency (`$845 Round-trip / person`).
- Badge: `Verified Live` or `Estimated Reference`.

### 7.3 Hotel Card
- High-quality image thumbnail with rounded corners.
- Hotel name, neighborhood, star rating (⭐ 4.8 / 5.0).
- Key amenities tags (Free WiFi, Breakfast Included, Pool, Metro Proximity).
- Price per night and total stay calculation.

### 7.4 Budget Breakdown Widget
- Interactive progress bar showing allocated vs. target budget.
- Category breakdowns:
  - 🏨 Accommodation: 40%
  - ✈️ Transport & Flights: 30%
  - 🍽️ Dining & Food: 18%
  - 🎟️ Activities & Admissions: 12%

---

## 8. Micro-Interactions & Animation Guidelines

* **Voice Amplitude Wave:** Smooth canvas/SVG sine wave that scales with microphone input volume.
* **Itinerary Delta Flash:** When an activity is modified by a voice command, the updated card briefly pulses with an emerald outline (`animate-pulse`) for 1.2 seconds to clearly direct user attention.
* **Transitions:** Standard cubic bezier `transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1)`.

---

## 9. Accessibility & Inclusivity

* **Contrast:** All body text maintains minimum 5:1 contrast against surface backgrounds.
* **Keyboard Navigation:** Full tab order navigation across all cards, day tabs, and input controls.
* **Screen Reader Support:** All voice state transitions broadcast via `aria-live="polite"` regions (e.g., *"Agent is listening"*, *"Agent is speaking"*).
* **Text Fallback:** 100% of voice features have full keyboard text input and screen-readable output alternatives.
