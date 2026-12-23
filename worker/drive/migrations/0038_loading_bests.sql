-- The all-time boards of the games City Drive shows while a city loads (docs/world-drive.md, "The
-- loading games"; src/drive-app/loading-games.js). Applied by the deploy (npm run deploy:drive).
--
-- loading_bests: each player's best on each game, the board. loading_runs: every score that beat its
-- player's own, for 35 days: a log for the owner to look through for a cheat.
CREATE TABLE loading_bests (
	game TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	score INTEGER NOT NULL,
	seconds REAL NOT NULL,
	created_at INTEGER NOT NULL,
	-- When this player last posted this game: one every few seconds at most.
	posted_at INTEGER NOT NULL,
	PRIMARY KEY ( game, player_id )
) WITHOUT ROWID;
CREATE INDEX loading_board ON loading_bests ( game, score DESC, created_at );
CREATE INDEX loading_bests_player ON loading_bests ( player_id );

CREATE TABLE loading_runs (
	id INTEGER PRIMARY KEY,
	game TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	score INTEGER NOT NULL,
	seconds REAL NOT NULL,
	visit TEXT NOT NULL,
	created_at INTEGER NOT NULL
);
CREATE INDEX loading_runs_player ON loading_runs ( player_id );
CREATE INDEX loading_runs_age ON loading_runs ( created_at );
