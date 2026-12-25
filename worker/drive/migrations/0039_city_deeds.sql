-- City Drive's task and landmark boards, and its scores on the board for all worlds
-- (docs/world-drive.md, "The leaderboard"). Applied by the deploy (npm run deploy:drive).

-- city_deeds: how many each player has done on each board. kind: 'tasks' (City Drive's goals) or
-- 'landmarks' (its sights reached, each counted once ever). period and place_key as best_scores':
-- 'all', 'day:2026-10-30' or 'week:2026-10-26'; '' for anywhere, else one place's. The day and week
-- rows go after 35 days.
CREATE TABLE city_deeds (
	kind TEXT NOT NULL,
	period TEXT NOT NULL,
	place_key TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	n INTEGER NOT NULL,
	-- Where the last of them was, and for a landmark, its name ('' if it can't be shown).
	place TEXT NOT NULL,
	latest TEXT NOT NULL,
	updated_at INTEGER NOT NULL,
	PRIMARY KEY ( kind, period, place_key, player_id )
) WITHOUT ROWID;
CREATE INDEX city_deeds_board ON city_deeds ( kind, period, place_key, n DESC, updated_at );
CREATE INDEX city_deeds_player ON city_deeds ( player_id );
CREATE INDEX city_deeds_age ON city_deeds ( updated_at ) WHERE period <> 'all';

-- The landmarks each player's been to, by Wikipedia's page number.
CREATE TABLE city_landmarks (
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	landmark INTEGER NOT NULL,
	name TEXT NOT NULL,
	place TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY ( player_id, landmark )
) WITHOUT ROWID;

-- When each player's last were taken: one post every few seconds at most.
ALTER TABLE players ADD COLUMN deeds_at INTEGER NOT NULL DEFAULT 0;

-- City Drive's scores count on the board for all worlds from now on (scores.js): each player's best
-- there so far goes on it, where it beats what they have.
INSERT INTO best_scores ( player_id, period, place_key, score, tricks, place, vehicle, air_time, created_at, legacy )
SELECT player_id, period, '', score, tricks, place, vehicle, air_time, created_at, legacy FROM best_scores WHERE place_key = '@city'
ON CONFLICT ( player_id, period, place_key ) DO UPDATE SET score = excluded.score, tricks = excluded.tricks, place = excluded.place,
	vehicle = excluded.vehicle, air_time = excluded.air_time, created_at = excluded.created_at, legacy = excluded.legacy WHERE excluded.score > best_scores.score;
