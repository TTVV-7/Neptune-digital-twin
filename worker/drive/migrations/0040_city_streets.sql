-- City Drive's streets driven, and their boards (docs/world-drive.md, "The leaderboard"; streets.js).
-- Applied by the deploy (npm run deploy:drive). The boards themselves are rows of city_deeds (0039):
-- kind 'streets', n in metres, place_key '' for the whole world, '@area:<id>' for a neighbourhood or a
-- town (its id in the open map: src/drive-app/city/area-rules.js).

-- The pieces of street each player's driven, so that each counts once, whichever device it's driven
-- on: a block of the Earth's grid (about 2.8 km a side) and the cells of it, packed
-- (src/drive-app/city/uncover-rules.js's cellAt and pack).
CREATE TABLE city_streets (
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	block TEXT NOT NULL,
	cells TEXT NOT NULL,
	PRIMARY KEY ( player_id, block )
) WITHOUT ROWID;

-- When each player's last were taken: one post every few seconds at most.
ALTER TABLE players ADD COLUMN streets_at INTEGER NOT NULL DEFAULT 0;
