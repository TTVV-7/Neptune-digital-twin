-- Planet courses (docs/world-drive.md, "Planet courses"; src/drive-app/arena-rules.js's ARENAS):
-- the drift and jump courses on Mars, the Moon and Enceladus, scored on style, each with an
-- all-time board of each player's best score (worker/drive/arenas.js). Applied by the deploy.
--
-- arena_bests: each player's best on each course, the board. arena_runs: every score posted that
-- was taken (a log for the owner to look through for a cheat, and how often a player may post);
-- owner 1 for the owner's own runs (an 'o' visit), which are logged but kept off the board, as the
-- challenges' are.
CREATE TABLE arena_bests (
	course TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	score INTEGER NOT NULL,
	seconds REAL NOT NULL,
	vehicle TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY ( course, player_id )
) WITHOUT ROWID;
CREATE INDEX arena_board ON arena_bests ( course, score DESC, created_at );

CREATE TABLE arena_runs (
	id INTEGER PRIMARY KEY,
	course TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	score INTEGER NOT NULL,
	seconds REAL NOT NULL,
	vehicle TEXT NOT NULL,
	visit TEXT NOT NULL,
	owner INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL
);
CREATE INDEX arena_runs_player ON arena_runs ( player_id, created_at );
