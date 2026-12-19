# LVL CS2 — Architecture & Anti-Slop Design Rules

You are working on **LVL CS2** (`lvlcs2.com`), a multilingual (8 languages, including RTL Arabic) Counter-Strike 2 Service Medal & XP Calculator.

## 1. Strict Token-Saving & Sub-Agent Execution Rules
- **Scope Lock:** Modify ONLY the specific file or tab requested by the user. Never rewrite unrelated files (`calculator.js`, `languages.js`, `season.js`) unless explicitly instructed.
- **Sub-Agent Isolation:** When delegating tasks to sub-agents (e.g., UI styling vs. JS logic), pass only the relevant component and enforce the design rules below. Do not regenerate existing working logic.
- **No Unsolicited Features:** Never invent fake presets, decorative static SVGs, or placeholder copy.

## 2. Anti-AI-Slop Visual Standards
- **Brand Colors (Strict):**
  - Primary Background: `#0D1117` | Elevated Surface: `#161B22` | Subtle Border: `1px solid #1E242B`
  - Brand Identity (Logo & Accents): Sky Blue `#8AD9FA` (`LV`) + Off-White `#F5F3ED` (`L CS`) + CS2 Gold `#E8C079` (`2`).
  - Use Gold (`#E8C079`) ONLY for the single primary active action/tab. Use Sky Blue (`#8AD9FA`) for secondary data, progress indicators, and interactive highlights.
- **Clean Typography & Borders:**
  - Sharp, functional corners (`border-radius: 4px`). No heavy drop shadows, no purple gradients, no glassmorphism blur clutter.
  - Use `font-variant-numeric: tabular-nums` on all numbers and timers.
  - Remove decorative micro-icons next to section headers (`PLAN SETTINGS`, `MODE COMPARISON`). Keep headers clean and uppercase only where functional.
- **Medal Presentation:**
  - Never wrap medal PNGs in static geometric target rings. Use subtle floating motion and light-shine animation (`float` & `shine`) matching the selected medal tier color.

## 3. Distinct Layout Identity Per Tab (Avoid Uniform Templates)
Do NOT make all tabs look like identical card grids:
1. **Tab 1 (`CALCULATOR`):** Split tactical HUD layout. Default to `GOAL` mode (user picks target medal & date -> live daily playtime output). Left column: compact inputs. Right column: hero daily playtime readout + clean border-separated mode comparison table.
2. **Tab 2 (`TRACKER`):** Telemetry & timeline layout. Focus on the horizontal weekly XP Overload bar (`11,166 XP` cap) and a clean, compact chronological match log list—not heavy cards.
3. **Tab 3 (`SHOWCASE`):** Profile card & gallery layout. Focus on Steam profile preview, owned medals grid, and exportable PNG card styling.

## 4. Core Technical Constraints
- Preserve all 8 languages (`en`, `ar`, `es`, `pt-BR`, `ru`, `tr`, `de`, `pl`) and ensure clean `RTL` mirroring for Arabic (`dir="rtl"`).
- Keep the cookie consent banner as a compact floating toast in the bottom corner (`max-width: 360px`) with a Gold `Allow` button and a muted transparent `Decline` button.
