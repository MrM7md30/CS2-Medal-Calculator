---
name: anti-slop-ui
description: Design and layout rules for LVL CS2 tabs (Calculator, Tracker, Showcase) to avoid generic AI templates.
---
# Anti-Slop UI Guidelines
- **Logo (`assets/lvl-cs2.svg`):** Color `LV` in `#8AD9FA`, `L CS` in `#F5F3ED`, and `2` in `#E8C079`.
- **No Clutter:** Remove decorative micro-icons next to section headings. Never wrap medal images in static target circles; use subtle float + light-shine animation matching the selected medal tier.
- **Distinct Tab Identities:**
  1. `CALCULATOR`: Tactical HUD split layout. Default to `GOAL` mode (target medal + deadline -> live daily playtime output).
  2. `TRACKER`: Clean chronological telemetry log + horizontal weekly XP Overload bar (`11,166 XP`).
  3. `SHOWCASE`: Steam profile preview card + medal gallery + PNG export.
- **Cookie Banner:** Compact floating toast in bottom corner (`max-width: 360px`), Gold `#E8C079` Allow button, muted transparent Decline button.
