-- Bonus Earth drives for Discoveries (docs/world-drive.md, "What finding them earns"). Applied by the
-- deploy (npm run deploy:drive).
--
-- One row a world a player has had their bonus Earth drive for: every one of a world's Discoveries
-- found (players.tallies' finds) earns one extra Earth drive, once, taken on a day their address has
-- had its free one (worker/drive/find-bonus.js). The row is what makes it once.
CREATE TABLE find_bonus (
	player_id TEXT NOT NULL,
	world TEXT NOT NULL,
	used_at INTEGER NOT NULL,
	PRIMARY KEY ( player_id, world )
);
