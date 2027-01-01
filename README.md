# Personal Dashboard

A set of small, self-contained HTML apps that share a top bar.

## Deploy your own copy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FRowanThistlebrooke%2FYTdashh1)

One click → Vercel signs you in, copies the repo to your GitHub, and deploys it. ~30 seconds to a live URL.

## How to use

Open any `.html` file directly in your browser — no build step, no install.

| File | What it is |
|---|---|
| [index.html](index.html) | The Hub — Daily Quests, Today's Quests, story and world map (home page) |
| [planner.html](planner.html) | War Room — Today's Quests, weekly board, quest lines, Sunday review |
| [grind.html](grind.html) | The Grind — actual hours per category: timer, weekly table, yearly totals |
| [po-water.html](po-water.html) | Water intake tracker |
| [finance.html](finance.html) | Finances |
| [gym.html](gym.html) | Progressive overload gym tracker |
| [care.html](care.html) | Home-care routine, daily log and danger signs (local-only, not synced) |
| [ui-kit.js](ui-kit.js) | Shared theme, top HUD and bottom nav — included by every page |

Each app stores its own state in browser `localStorage`. No accounts, no server.

## Building from scratch

[BUILD_DASHBOARD.md](BUILD_DASHBOARD.md) is the prompt I gave Claude to generate `index.html` — paste it into Claude if you want to rebuild that page yourself.
