-- Flying courses' weekly prizes (docs/world-drive.md, "Flying courses"; challenge-rules.js's
-- COURSE_PRIZES). Applied by the deploy. (0032 is the storm chases' migration, on its own branch.)
--
-- Each week (from Monday, UTC, as the leaderboard's) a course has a race of its own beside its
-- all-time board: each player's best time posted in that week (postTime writes it with the all-time
-- best, from the same checked run). Once the week is over, its top ten (the owner's runs left out)
-- are paid coins, one row each in course_prizes, counted in their coins earned (coins.js). Written
-- once: a week's prizes are never paid twice (their key), and no time can be posted into a week
-- that's over.
CREATE TABLE course_week_times (
	challenge_id INTEGER NOT NULL REFERENCES challenges ( id ) ON DELETE CASCADE,
	-- The week's key, 'week:2026-12-07' (its Monday).
	week TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	ms INTEGER NOT NULL,
	owner INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL,
	PRIMARY KEY ( challenge_id, week, player_id )
) WITHOUT ROWID;
CREATE INDEX course_week_board ON course_week_times ( challenge_id, week, owner, ms, created_at );

CREATE TABLE course_prizes (
	challenge_id INTEGER NOT NULL REFERENCES challenges ( id ) ON DELETE CASCADE,
	week TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	rank INTEGER NOT NULL,
	coins INTEGER NOT NULL,
	ms INTEGER NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY ( challenge_id, week, player_id )
) WITHOUT ROWID;
CREATE INDEX course_prizes_player ON course_prizes ( player_id );
