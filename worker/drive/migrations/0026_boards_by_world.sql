-- Leaderboards by world (docs/superpowers/specs/2026-12-01-leaderboards-by-world-design.md).
-- Applied by the deploy (npm run deploy:drive).
--
-- best_scores.legacy: 1 for a record set before the boards by world, which the board tags "Legacy";
-- a player's own better score on that board replaces the row and clears it (scores.js). Every row
-- here now is one.
ALTER TABLE best_scores ADD COLUMN legacy INTEGER NOT NULL DEFAULT 0;
UPDATE best_scores SET legacy = 1;

-- The old records sorted into their worlds: for each player, period and world, the best of the
-- player's place rows there (every post has always written one), the earliest on a tie, as a
-- legacy record on that world's board ('@moon'). A place's world is in its name, by the rules of
-- worldOfPlace in worker/drive/names.js: " (Moon)" at its end, or a dropped pin's exact shape
-- ("Mars, 4.59° S, 137.44° E"); anything else is on the Earth ("Mars, Pennsylvania" too).
INSERT INTO best_scores ( player_id, period, place_key, score, tricks, place, vehicle, air_time, created_at, legacy )
SELECT player_id, period, '@' || world, score, tricks, place, vehicle, air_time, created_at, 1 FROM (
	SELECT *, ROW_NUMBER() OVER ( PARTITION BY player_id, period, world ORDER BY score DESC, created_at ) AS n FROM (
		SELECT *, CASE
			WHEN place GLOB '* (Moon)' OR place GLOB 'Moon, *° [NS], *° [EW]' THEN 'moon'
			WHEN place GLOB '* (Mars)' OR place GLOB 'Mars, *° [NS], *° [EW]' THEN 'mars'
			WHEN place GLOB '* (Vesta)' OR place GLOB 'Vesta, *° [NS], *° [EW]' THEN 'vesta'
			WHEN place GLOB '* (Ceres)' OR place GLOB 'Ceres, *° [NS], *° [EW]' THEN 'ceres'
			ELSE 'earth'
		END AS world FROM best_scores WHERE place_key <> ''
	)
) WHERE n = 1;
