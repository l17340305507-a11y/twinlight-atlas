# Twinlight Atlas — spot the difference across six painted worlds

[![Make the best spot the difference game on make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![Rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/l17340305507-a11y/twinlight-atlas/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![Reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/l17340305507-a11y/twinlight-atlas/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two near-identical pictures side by side. Somewhere between the original and
its twin, a handful of details have quietly changed — a sail's colour, a
missing lantern, an extra gull. Find them all.

**Twinlight Atlas** is a complete, original spot-the-difference game that runs
offline in a desktop browser from static files — no build step, no network
requests, no external assets. Every scene is procedural Canvas art painted by
one function for both pictures (so the pair is truly identical apart from the
planted differences), and every sound is synthesized with WebAudio.

## The atlas

Six scenes, 40 differences in total, each with its own palette and mood:

1. **Lantern Harbor** — a fishing boat comes home at dusk (7 differences)
2. **Snowpine Village** — first snow over the rooftops (6)
3. **Verdant Temple** — a stepped pyramid in the rainforest (6)
4. **Halcyon Station** — a ring station above a ringed planet (7)
5. **Emberfall Market** — an autumn street fair at golden hour (7)
6. **Abyssal Garden** — a glowing reef in deep water (7)

Differences come in every flavour: things missing, things added, colours
swapped, objects moved or resized, windows gone dark, clocks telling a new
time. Animated details — drifting clouds, falling snow, swimming fish,
blinking beacons — stay perfectly in sync between the two pictures, so they
never fake a difference.

## How it plays

- Click **either** picture where it differs from its twin. A find rings the
  spot on **both** pictures with a tick badge, names what changed, and ticks
  down the big **Differences left** counter.
- Wrong clicks cost 50 points and add 5 seconds to the clock. Clicking an
  already-found difference is forgiven.
- Consecutive finds build a streak bonus; three hints per scene pulse a
  dashed ring around a hiding difference (for 100 points each).
- Finish a scene for a 1–3 star rating based on mistakes, hints and time,
  plus a time bonus for beating par. Stars and best scores are saved locally
  and shown on the scene-select cards.
- Pause, restart, scene select and mute are always one click away.

### Controls

| Input | Action |
| --- | --- |
| Mouse | Click either picture to guess; hover shows a mirrored ring on both |
| Arrow keys | Move the mirrored crosshair (Shift = faster) |
| Space / Enter | Confirm the crosshair position |
| H | Spend a hint |
| P | Pause / resume |
| R | Restart the scene |
| M | Mute / unmute |
| Esc | Back to scene select |
| 1–6 | Pick a scene from the menu |

## Run it

Serve the repository root with any static file server and open the game:

```sh
node serve.ts        # then open http://localhost:8080
```

or simply open `game/index.html` through a local server of your choice. The
game makes no network requests and loads only files under `game/`.

`main.ts` (Node 22, standard library only) is the make.fun entrypoint: it
copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and
writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.

## Layout

```
game/index.html      page shell (canvas + screen-reader status line)
game/src/main.js     screens, HUD, input, markers, particles, shot staging
game/src/scenes.js   the six procedural scenes and their difference hotspots
game/src/logic.js    pure rules: hit-testing, scoring, hints, stars
game/src/audio.js    WebAudio-synthesized chimes and music-box loop
main.ts              make.fun entrypoint (copies game + screenshots, dossier)
serve.ts             tiny local static server
shots.json           screenshot scenes (?shot=cover|menu|hint|complete)
screenshots/         four 1280×720 renders of the real game
vendor/              makefun-game.ts, the kit library, unchanged
```

Screenshot scenes are staged by playing real guesses through the game's own
rules (`?shot=cover` finds three differences in Lantern Harbor, `?shot=hint`
spends a hint aboard Halcyon Station, and so on), so every frame is the game
itself, never a mock-up.

## License

MIT — see [LICENSE](LICENSE).
