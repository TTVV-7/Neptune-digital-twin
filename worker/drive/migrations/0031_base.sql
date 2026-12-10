-- Your Moon base (docs/world-drive.md, "Your Moon base"; src/drive-app/base-rules.js). Applied by
-- the deploy. (0030 is the live feeds' migration, on its own branch.)
--
-- A row a collection from one of the base's producers (a coin_buys item, `building`): `at` the
-- producer's clock after it (base-rules.js's clockAfter: what it has made is its rate × the time
-- since), `coins` what it paid (counted in the player's coins earned, worker/drive/coins.js), `day`
-- the UTC day those coins count against the day's cap. A tank of ice is a row from its pickup
-- (`took`, coins 0, sold_at NULL: on the car's roof) until it's sold at the garage. The account's
-- players' rows together, as coin_buys'.
CREATE TABLE base_takes (
	id INTEGER PRIMARY KEY,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	building TEXT NOT NULL,
	at INTEGER NOT NULL,
	took INTEGER NOT NULL,
	units INTEGER NOT NULL,
	coins INTEGER NOT NULL DEFAULT 0,
	day TEXT NOT NULL,
	sold_at INTEGER
);
CREATE INDEX base_takes_player ON base_takes ( player_id, building );
CREATE INDEX base_takes_day ON base_takes ( player_id, day );
