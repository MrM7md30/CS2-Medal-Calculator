# LVL CS2 · Service Medal Calculator

> **Panorama preview**. Open `index.html` on this branch for the live calculator. Use **Goal** for a medal target or **Time** for a daily budget. Select a mode to see its result or use the pencil to change the match assumptions. Run `node tools/preview.cjs` to build `LVL-CS2-preview.html` for offline review.
>
> Tracker and Showcase are reserved for later work. The guide below describes the published version, available locally as `classic.html`. The new calculator keeps its plans separate from the original match history.

**[الدليل العربي المصوّر](README_AR.md)** · [English](https://lvlcs2.com/?lang=en) · [العربية](https://lvlcs2.com/?lang=ar) · [Español](https://lvlcs2.com/?lang=es) · [Português](https://lvlcs2.com/?lang=pt-BR) · [Русский](https://lvlcs2.com/?lang=ru) · [Türkçe](https://lvlcs2.com/?lang=tr) · [Deutsch](https://lvlcs2.com/?lang=de) · [Polski](https://lvlcs2.com/?lang=pl)

[![Calculator checks](https://github.com/MrM7md30/CS2-Medal-Calculator/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MrM7md30/CS2-Medal-Calculator/actions/workflows/ci.yml) · [v2.4.0 · Release notes](CHANGELOG.md)

**Can you reach your next Service Medal before the end of the season?** Pick a target to find the hours you need, or enter your daily playtime to see which medal and level you could reach.

**[Open LVL CS2 →](https://lvlcs2.com/?lang=en)** &nbsp; · &nbsp; [Compare modes](#compare-game-modes) &nbsp; · &nbsp; [Estimate XP](#what-if-i-play-two-hours-a-day) &nbsp; · &nbsp; [Save progress](#keep-your-progress)

[![LVL CS2 in dark mode with a Purple Service Medal and 5,800 weekly match XP at the 2× multiplier](docs/images/overview.jpg)](https://lvlcs2.com/?lang=en)

The calculator runs in your browser in **English, Arabic, Spanish, Brazilian Portuguese, Russian, Turkish, German and Polish**. No account or Steam connection is required. Switch between light and dark mode at the top of the page.

## Choose a season

In **Simple Mode**, enter the level and XP on your profile, select a medal and set a deadline. The weekly missions switch starts on. Turn it off to plan with matches alone. **Calculate my plan** shows your daily average, the number of whole matches, your first active week target and expected medal date. Choose **Full calculator** to carry those inputs into the detailed view, or edit your answers to try a different plan.

Open the [2027 planner](https://lvlcs2.com/?season=2027&lang=en) or [your 2026 plan](https://lvlcs2.com/?season=2026&lang=en). Switch seasons under **Calculator settings**. The main link opens the 2027 planner in Simple Mode. Each season keeps a separate plan, level and match history. Log live matches only in the current season.

[Valve announced](https://store.steampowered.com/news/app/730/view/697658505892463122) the 2027 medal for January 1, 2027. You can plan ahead using the previous season’s XP model. The default estimate of 876 XP per mission is based on 49 missions in 2026. The illustrated example below uses December 16–31, **2026** so you can reproduce the exact numbers.

## Plan for a medal

Say you have **Blue**, want **Purple**, and have 16 days left. Open **Medal calculator** and fill in the two parts of your profile.

| 1 · Your level and target | 2 · Your weekly bonus |
| --- | --- |
| ![Blue selected as the current medal, Purple as the target, level 36 with 1,250 XP, and dates December 16–31](docs/images/settings.jpg) | ![Weekly match XP at 5,800 and three estimated mission rewards of 876 XP each](docs/images/weekly.jpg) |
| Enter the level and XP shown on your CS2 profile bar. Here the player is at level **36** with **1,250 XP** toward the next level. Both dates count. | Enter the XP awarded for matches since the weekly reset, including bonuses. Leave out mission rewards. This field sets your multiplier. It never adds that XP to your level a second time. A plan starting in a different week uses a fresh 4× multiplier and keeps your saved match XP intact. |

### Read your play plan

The player needs **18,750 XP** to reach level 40. Three expected weekly missions contribute **2,628 XP**, leaving **16,122 XP** to earn in matches. You can edit the average mission reward or turn it off.

![Competitive play plan showing 13 hours 52 minutes in total, 52 minutes a day and 16,122 match XP needed](docs/images/plan.jpg)

At 10 rounds won per match and 32 minutes per game, that means **26 Competitive matches**. The daily figure is an average. You can play more on some days and less on others. Open **Weekly breakdown** to see how the plan divides that time between resets.

Both Simple Mode and the full calculator show your **First active week** target, projected XP Overload progress and **Expected medal date**. Select **Share plan** to download a PNG card or copy the plan as text. The card includes only visible plan totals and leaves out your profile and match log.

## Compare game modes

Each row assumes you play only that mode. **Blue** marks the selected mode. **Gold** marks the fastest route to your target, or the highest XP for the available time in XP calculator. If the selected mode wins, it turns gold.

![Eight game modes with Competitive selected in blue and Rush highlighted as the fastest in gold](docs/images/modes.jpg)

In this example, **Rush takes 11 h 20 min** across 85 short matches. Competitive takes **13 h 52 min** across 26 longer matches. Select a row to change your average score, rounds won or match length. Your fastest mode can change. Red hours mean the plan exceeds the time available.

## What if I play two hours a day?

Switch to **XP calculator**. With the same starting profile, two hours a day for 16 days gives you **32 hours**. That fits 60 complete Competitive matches.

![Light mode XP forecast showing 27,048 XP, Purple, level 2 with 3,298 XP, and the split between normal and reduced playtime](docs/images/forecast.jpg)

The forecast gives **27,048 XP**. After the 18,750 XP needed for Purple, 8,298 XP remain. Assuming you claim the medal at level 40 and restart at level 1, you finish at **level 2 with 3,298 XP**. Forecasts leave your recorded profile unchanged.

### How weekly XP works

The weekly meter tracks match XP since the last reset. At **5,800 XP**, the player is in the **2×** stage with **1,700 XP** left before the normal rate begins.

| Weekly match XP in the calculator | Rate on base XP |
| --- | ---: |
| 0–4,499 | 4× |
| 4,500–7,499 | 2× |
| 7,500–11,165 | 1× |
| 11,166 and above | 0.175× |

**Reduced time is included in the total.** In the forecast above, 23 h 29 min before the slowdown plus 8 h 31 min at the reduced rate equals 32 hours. The countdown shows the estimated reset in your local time. The mission card is informational. The plan uses your chosen average.

## Keep your progress

Valid edits in both modes save automatically in this browser. Tabs for the same season stay in sync. The weekly counter follows the game’s reset schedule. Your level, medals and match history carry over between weeks.

Use **Log match** after a new game. Enter its actual XP or estimate it from the result. Check **Match history** to review your entries. When you reach level 40, claim the medal in CS2 and update your profile in the calculator.

![View play plan, Export data and Import data controls beneath the settings](docs/images/backup.jpg)

Progress stays in this browser. Before switching devices or clearing browser data, select **Export data**. On the other device, use **Import data**, review the preview and confirm. Import replaces the current save. A file from another week restores the saved level, medals and older history. This week’s match XP and log stay on this device. If there is no current progress, the counter starts at zero. Keep the JSON file private.

---

## Privacy and reporting

Profiles and calculations stay in this browser. Export each season separately and import it with that same season selected. A backup contains your preferences, progress and dated match history. It is readable JSON. Never attach it to a public issue. Shared links include only the season and language. The site requests the optional weekly announcement from its own host.

On lvlcs2.com, [Google Analytics](https://policies.google.com/technologies/partner-sites) loads only if you select **Allow**. It uses cookies to measure traffic sources, approximate location, device type, active time and returning visits. The site saves your choice in local storage. Advertising signals and enhanced measurement are disabled. The calculator works if you decline. Change your choice in **Analytics settings** at the bottom of the page. Withdrawing consent stops future measurement and removes the site's analytics cookies. Your saved progress is independent of this choice.

For security concerns, follow the [private reporting instructions](SECURITY.md). For a calculation issue, include your season, mode and example numbers with personal details removed.

**[Open the calculator](https://lvlcs2.com/?lang=en)** · [Report an issue](https://github.com/MrM7md30/CS2-Medal-Calculator/issues) · [Discord](https://discord.gg/ZDx4PfE) · [Support the project](https://buymeacoffee.com/mrm7md30)

<details>
<summary>Calculation notes, development and credits</summary>

The level 40 medal requirement comes from Valve. Mode caps and weekly rate boundaries include community estimates, and results may vary after game updates. The estimates depend on your averages, complete matches, mission assumptions and community-reported XP rates. Queue time is excluded. For sources and assumptions, open **How it works** in the calculator. Additional maintainer notes in Arabic cover the [calculation model](docs/CALCULATIONS.md) and the [optional weekly mission](docs/MISSION.md).

Open `index.html` to use the calculator offline. Serve the project over HTTP to load `mission.json`. Run `node --test tests/*.test.js` for the test suite and `node tools/preview.cjs` to build a standalone preview.

The 2026 and 2027 medal images come from the CS2 game files via [renzynx](https://github.com/renzynx/cs2-assets/tree/main/static/panorama/images/econ/status_icons) and [ByMykel](https://github.com/ByMykel/counter-strike-image-tracker/tree/fcc7ee9b3de97165c2d30d4565d456ffd2e44f29/static/panorama/images/econ/status_icons).

The [LVL CS2 wordmark](assets/lvl-cs2.svg) uses SVG paths. Arabic text uses Calibri when it is available on your device and [Noto Sans Arabic](assets/NotoSansArabic-OFL.txt) otherwise. The site includes Noto Sans Arabic, [IBM Plex Sans Arabic](assets/Plex-OFL.txt), [Noto Kufi Arabic](assets/Kufi-OFL.txt) and [Barlow Condensed](assets/BarlowCondensed-OFL.txt) under the SIL Open Font License 1.1.

</details>

Built by [MrM7md30](https://github.com/MrM7md30). This independent fan project is unaffiliated with Valve. Counter-Strike 2 and its game artwork belong to Valve. [Copyright and usage](LICENSE).
