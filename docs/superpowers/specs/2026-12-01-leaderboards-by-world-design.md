# Leaderboards by world: design

Approved 2026-12-01. A small change.

## Why

The stunt leaderboard mixes every world on one board. Low gravity on Vesta and Ceres lets a driver
spin in the air for as long as they like (61,000° spins), so the top of the board is asteroid runs
and an Earth driver can't get near it. The owner wants:

- a fair board for each world, so Earth players compete with Earth players;
- to see who is really playing and where (a score in the millions means 10 to 15 minutes of play);
- to keep the game's history: nothing erased, nobody's scoring changed.

## Goals

- Every score belongs to a world: Earth, Moon, Mars, Vesta or Ceres.
- The board opens as it does today (all worlds together), with a filter for each world.
- Each row shows a small world tag.
- Records set before this goes live keep their place and carry a **Legacy** tag.
- A world board that's empty for the period says so kindly: "No one's posted on Vesta today yet. Be
  the first."

## Non-goals and anti-goals

- No change to scoring: endless spins stay allowed and scored as now. No slam-down key, no less for
  repeats.
- No new field the page sends. Older open pages keep posting and keep working.
- Never lose or hide an existing record.

## How it works

**The world comes from the place name.** The page already writes the world into every score's place
(`placeLabel`, `src/drive-app/main.js`): "Tycho crater (Moon)" for a named place, "Mars, 4.59° S,
137.44° E" for a dropped pin, and nothing for the Earth. The Worker reads it back:

- ends with ` (Moon)`, ` (Mars)`, ` (Vesta)` or ` (Ceres)`: that world;
- is exactly a pin, `<World>, <n>° N|S, <n>° E|W`: that world;
- anything else: the Earth. A real Earth town such as "Mars, Pennsylvania" stays on the Earth,
  because only the exact pin shape counts.

**Each world is a board.** A score already goes on two boards for each period: anywhere (`place_key`
`''`) and its place. It now also goes on its world's board, `place_key` `'@moon'` and so on. `@`
can't be in a place name (`PLACE` in `worker/drive/names.js`), so a world's board can never be
mistaken for a place's. Ranking, caching and tidying up all work by `place_key` already, so they
need nothing new.

**The API** takes `world=earth|moon|mars|vesta|ceres` on `GET /api/leaderboard`. With `place` too,
the place wins (a place is on one world already). Each row gains `world` (the id) and
`legacy: true` when it's a legacy record.

**Legacy.** Migration `0025` adds `legacy INTEGER NOT NULL DEFAULT 0` to `best_scores` and sets it
to 1 on every row there. A player's own new best on a board replaces the row and clears it. Legacy
means "set before boards by world", whatever world.

**The old records sorted into their worlds.** The same migration fills the world boards from what's
already kept: for each player, period and world, the best of that player's place rows (`place_key`
not `''`) whose place is on that world, the earliest on a tie, as a legacy row. Every post has always
written a place row, so this covers all time and the day and week boards still kept.

**The page.** A row of filters under Today, This week and All time: All worlds, Earth, Moon, Mars,
Vesta, Ceres. All worlds is chosen when the board first opens and stays as picked while the page is
open. Each row shows its world as a tag and, if legacy, a Legacy tag. Ticking "Only <place>" hides
the world filters, since that place is on one world.

## Approaches considered

- **Read the world from the place name (picked).** No change to what the page sends, works for every
  past record, and the world can't disagree with the place.
- **The page sends the world as a new field.** Rejected: older pages wouldn't send it, the old
  records wouldn't have it, and the two could disagree.
- **One frozen Legacy board, world boards starting empty.** Rejected by the owner in favour of
  sorting the old records into their worlds.

## Calls left to the builder (marked as mine)

- The place shown under a name drops its " (Moon)" ending when the row has a world tag, so it isn't
  said twice.
- The world filter isn't remembered between visits; the period isn't either, today.
- Docs: the leaderboard sections in `README.md` and `docs/world-drive.md` get a few lines on boards by
  world and Legacy.

## Next, separately

Signature tricks, then name styles (fonts and text animations as rewards for top players), then
wheel dust and tyre tracks. Each gets its own design.
