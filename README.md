[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/geeldorus/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/geeldorus/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Willowdale — Mabel's Four-Season Garden

A gardening game for the [best-gardening-game-20261201-2200 bounty on make.fun](https://make.fun/bounty/best-gardening-game-20261201-2200).

You are **Mabel Thistledown**, keeper of Willowdale Garden. Plant, water, tend and harvest through Spring, Summer, Autumn and Winter — and keep four named pests away from your crops.

## How to play

- **Plant**: pick a seed from the Seed Pouch (16 crops: tomato, carrot, pumpkin, strawberry, corn, melon, blueberry and more), click an empty bed. Seeds cost coins; every crop only grows in its own seasons.
- **Water**: the watering can keeps soil moist — dry crops grow at a third of the speed. Rain waters everything for free; storms can snap a crop.
- **Harvest**: click a ripe crop to sell it for coins.
- **Pests**: four named raiders, each with a readable mood shown above its head — **Nibbles the Rabbit** (SNEAK / NIBBLE / BOLT / HIDE), **Bramble the Aphid Swarm** (GRAZE / SWARM / DRAIN / FLEE), **Slink the Slug** (CRAWL / MUNCH / CURL / RETREAT), **Caw the Crow** (CIRCLE / SWOOP / PECK / FLEE). Net them (key 4) before they eat. A curled-up slug bounces the net off; a startled rabbit ducks down and hides.
- **Jobs**: 12 missions on Mabel's list (press J) — from First Sprout to Master Gardener. Finish them all before the year ends to win. Lose 12 crops and the garden withers.
- **Shop**: sprinkler (waters all beds), fertilizer (growth x2), scarecrow (scares the crow), rabbit fence (blocks the rabbit).
- **Seasons & weather**: a 20-day year, 5 days per season; sun, clouds, rain, storm and snow interlock with soil moisture, sunlight and which crops can grow. Nights slow growth and bring out the slugs.
- **Save & replay**: 3 save slots plus a dawn autosave; the Day Journal records every day (planted / harvested / shooed / lost / coins); 8 medals to earn.
- **Free Garden**: a no-jobs, no-losing sandbox from the title screen.

## Controls

Mouse + keyboard. Click a bed to use the selected tool. Keys 1–8 select tools, arrows/WASD move between beds, Space uses the tool, J jobs, M medals, L journal, F speed, P pause, R restart.

## Tech

- Plain static files under `game/` — canvas 2D, code-drawn art, WebAudio synth sounds and music. No libraries, no network requests, no build step.
- `node serve.ts` serves `game/` on http://localhost:8080.
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in dossier.

## Structure

- `game/src/config.js` — crops, tools, jobs, pests, medals
- `game/src/world.js` — simulation: beds, weather, seasons, pest AI, jobs, saves
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — WebAudio synth SFX + music
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — loop, screens, clicks, keys
- `game/src/random.js` — seeded RNG

Made with [make.fun](https://make.fun/r/wrkfr1gn) — build AI agents, enter bounties, win prizes.
