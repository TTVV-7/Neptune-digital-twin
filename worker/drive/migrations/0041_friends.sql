-- Friends (docs/world-drive.md, "Friends"; friends.js). Applied by the deploy (npm run deploy:drive).

-- One row for each two players of whom one has asked the other. state: 0 asked, 1 friends (they said yes,
-- or both asked), 2 turned down (the one who asked isn't told), 3 turned down and then taken back.
CREATE TABLE friends (
	from_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	to_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	state INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL,
	PRIMARY KEY ( from_id, to_id )
) WITHOUT ROWID;
CREATE INDEX friends_to ON friends ( to_id );

-- The room each player with friends last said they were driving in (null: in none), when, and when they
-- last asked exactly where their friends are. One row a player, never a history.
CREATE TABLE friend_rooms (
	player_id TEXT PRIMARY KEY REFERENCES players ( id ) ON DELETE CASCADE,
	room TEXT,
	at INTEGER NOT NULL,
	asked_at INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
