-- Storm chaser (docs/world-drive.md, "Quakes and storms you can feel"; worker/drive/storm-chase.js):
-- a row a real tropical storm a player drove into the eyewall of, `storm` the National Hurricane
-- Center's id for it (al052026...), `coins` what it paid (counted in the player's coins earned,
-- worker/drive/coins.js). Once a storm for an account's players together, as coin_buys'. Applied by
-- the deploy.
CREATE TABLE storm_chases (
	id INTEGER PRIMARY KEY,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	storm TEXT NOT NULL,
	coins INTEGER NOT NULL,
	at INTEGER NOT NULL
);
CREATE UNIQUE INDEX storm_chases_player ON storm_chases ( player_id, storm );
CREATE INDEX storm_chases_storm ON storm_chases ( storm );
