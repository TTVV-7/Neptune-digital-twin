-- Coins (docs/world-drive.md, "Coins and your garage"). Applied by the deploy.
--
-- What each player has bought with coins (src/drive-app/coins-rules.js): a row a buy. Coins earned
-- aren't kept: they're the player's XP / COIN_XP (their account's best player's), so a balance is
-- that less the coins of these rows (the account's players' together). A decoration or a look is
-- bought once (the page and the Worker check; the index keeps a player to one row of each); a
-- bonus Earth drive is a row a drive, used_at set when a visit takes it (worker/drive/coins.js).
CREATE TABLE coin_buys (
	id INTEGER PRIMARY KEY,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	item TEXT NOT NULL,
	coins INTEGER NOT NULL,
	at INTEGER NOT NULL,
	used_at INTEGER
);
CREATE INDEX coin_buys_player ON coin_buys ( player_id );
CREATE UNIQUE INDEX coin_buys_once ON coin_buys ( player_id, item ) WHERE item <> 'earth-drive';
