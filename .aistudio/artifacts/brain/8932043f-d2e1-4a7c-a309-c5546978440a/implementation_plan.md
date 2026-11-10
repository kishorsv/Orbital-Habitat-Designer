# Implementation Plan — Orbital Habitat Designer Cinematic Redesign

Redesign the **Orbital Habitat Designer** web interface to closely match the provided reference screenshot ("NOVA" sci-fi dark command interface) in layout, visual quality, colors, spacing, and futuristic atmosphere, while strictly preserving all existing brand identity (`ORBITAL HABITAT DESIGNER`), database persistence, auth, AI optimizer, and 2D/3D editor tools.

---

## 1. Confirmed User Requirements & Design Decisions

From clarifying answers:
1. **Hero Planet Rendering**: High-fidelity cinematic WebGL globe with atmospheric glow, procedural clouds, orbital rings, and satellite/moonlet trajectory.
2. **Navigation Mapping**: Keep all existing tools as dedicated workspace modes accessible from hero CTA buttons and top navbar:
   - `Dashboard` → Cinematic Hero Command Center & Telemetry Overview
   - `Missions` → Mission Configuration & System Presets (`config`)
   - `Habitat Studio` → 2D Drag-and-Drop Habitat Architecture Editor (`editor2d`)
   - `Star Map` → 3D Interactive Orbital Habitat Simulator (`simulator3d`)
   - `Research` → AI Habitat Assistant & NASA-STD-3001 Safety Validation (`optimizer` / `validation`)
   - `Logs` → Engineering Reports & Certification Logs (`reports`)
3. **Bottom Dashboard Cards**: Toggle live interactive widget states directly inside the card containers (e.g. radar ping frequency, spacecraft diagnostics inspection, timeline milestone expansion).

---

## 2. Visual Design System (Matching Reference Screenshot)

- **Color Palette**:
  - Deep space background: `#030712` / `#050914` with subtle radial vignette.
  - Glass panels: `rgba(15, 23, 42, 0.65)` to `rgba(2, 6, 23, 0.8)` with backdrop blur `24px` and border `1px solid rgba(255, 255, 255, 0.08)`.
  - Accent colors:
    - Phosphor / Soft Green: `#35D69A` / `#22C55E` (used for `BUILD.`, radar sweep, and active status indicators).
    - Laser Cyan: `#20DDF5` / `#38BDF8` (orbital rings, telemetry icons, reticles).
    - Crisp White: `#FFFFFF` (primary typography, CTA buttons).
    - Muted Slate: `#94A3B8` / `#64748B` (secondary labels, distance readouts).
- **Layout & Structure**:
  - Outer rounded framed viewport with hairline glow border matching the screenshot's signature command-station monitor framing.
  - **Top Navigation Bar**: Floating rounded glass pill (`ORBITAL HABITAT DESIGNER` logo + icon, centered navigation pills, right search bar, notification bell with unread indicator, user auth avatar).
  - **Hero Stage**:
    - Left text hierarchy: `SYSTEM STATUS • NOMINAL` badge, massive 3-line headline `EXPLORE.` / `DISCOVER.` / `BUILD.` (with soft green highlight on `BUILD.`), 2-line subtitle copy, primary white pill button `LAUNCH MISSION ↗` and secondary glass button `VIEW STAR MAP ✦`.
    - Center visual: High-fidelity Three.js WebGL globe (Kepler-186f / orbital habitable world) with Fresnel atmosphere rim lighting, rotating cloud deck, glowing elliptical orbital ring geometry, orbiting moonlet, and HUD target reticle (`TARGET: KEPLER-186F • DISTANCE 492 LY`).
    - Right-side vertical telemetry strip: Monospace stat counters (`07 ACTIVE MISSIONS`, `23 HABITATS DESIGNED`, `1.2M DATA POINTS COLLECTED`, `RESOURCES ANALYZED`).
  - **Bottom Row (4 Premium Glass Cards + Right Peek Indicator)**:
    1. **Fleet Status [3/5]**: Rotating 3D wireframe spacecraft visualization, vessel readout (`NSS VOYAGER • READY`), 82% shield/propulsion charge bar, interactive diagnostics toggle.
    2. **Next Mission**: Cinematic planetary landscape preview image, `NEXT MISSION • ETA 2D 14H` badge, title `KEPLER-186F • SURVEY MISSION`, expandable mission specs overlay.
    3. **System Scan**: Live circular orbital radar display with rotating scan line, signal blips, signal counter (`7 SIGNALS DETECTED`), and interactive `VIEW ↗` mode.
    4. **Mission Timeline**: Interactive step-by-step orbital phase progress (`Engine Calibration` [COMPLETE], `Gravity Assist` [IN PROGRESS], `Arrival: Kepler-186f` [ETA 2D 14H], `Surface Survey`).
    5. **Far Right Scroll Peek**: Vertical pill indicator `SCROLL TO EXPLORE ↓` providing depth and transition to extended telemetry and editor workspaces.

---

## 3. Architecture & File Plan

### 1. `src/components/Navbar.ts`
- Redesign the top bar to match the screenshot's floating rounded glass pill.
- Brand logo: Minimalist geometric orbital icon + `ORBITAL HABITAT DESIGNER`.
- Navigation tabs: `Dashboard`, `Missions`, `Habitat Studio`, `Star Map`, `Research`, `Logs`.
- Action icons: Search trigger modal/input, notifications bell with counter, user profile avatar with auth state trigger.

### 2. `src/components/DashboardView.ts`
- Implement the full hero command center layout matching the screenshot:
  - Three.js WebGL Planet Canvas:
    - Multi-layered sphere: high-res planetary surface shader with specular ocean reflection, bump mapping, rotating transparent cloud sphere, and custom Fresnel atmosphere glow shader.
    - Elliptical orbit trajectory rings (curved 3D spline lines with glowing particles).
    - Orbiting celestial body (moonlet) and satellite tracker.
    - Floating HUD callout reticle for `TARGET: KEPLER-186F • DISTANCE 492 LY`.
  - Left hero text block with green accent on `BUILD.` and functional CTA buttons triggering navigation to `editor2d` and `simulator3d`.
  - Right telemetry stats column wired to real `appState` (count of designs, missions, zones, validation scores).
  - Four bottom dashboard cards with live toggleable widget states:
    - Card 1: Three.js wireframe holographic spacecraft with interactive rotation and diagnostics modal.
    - Card 2: High-resolution exoplanet landscape with mission telemetry expander.
    - Card 3: Canvas-based animated radar with rotating sweep and interactive ping detection.
    - Card 4: Interactive mission timeline with clickable stage details.
  - Right edge peek card: `SCROLL TO EXPLORE ↓`.

### 3. `src/index.css`
- Add custom utilities for the glassmorphism aesthetic, glowing borders, radar sweep keyframes, and typography scales matching the sci-fi interface.

### 4. Integration Verification
- Ensure seamless transitions between `Dashboard` and existing workspaces (`Habitat Studio` / `editor2d`, `Star Map` / `simulator3d`, `Missions` / `config`, `Research` / `optimizer` / `validation`, `Logs` / `reports`).
- Verify database autosave and auth sessions continue working seamlessly.

---

## 4. Verification Steps
1. Verify TypeScript compilation (`compile_applet`) and linting (`lint_applet`).
2. Run browser test with Playwright CLI (`computer-use`) to verify layout proportions, WebGL planet rendering, typography, radar animation, and responsive card wrapping.
