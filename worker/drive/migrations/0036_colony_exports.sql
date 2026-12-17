-- Your Mars colony, chapter 5 (docs/world-drive.md, "Your Mars colony"; src/drive-app/colony-rules.js,
-- worker/drive/colony.js). Applied by the deploy.
--
-- Rare metals launched from a colony's spaceport pay coins (the garage's, worker/drive/coins.js adds
-- them to what's earned): a row a launch, the player who asked, the UTC day (EXPORT_DAY a day an
-- account at most).
CREATE TABLE colony_exports (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	player_id INTEGER NOT NULL,
	at INTEGER NOT NULL,
	day TEXT NOT NULL,
	metals INTEGER NOT NULL,
	coins INTEGER NOT NULL
);
CREATE INDEX colony_exports_player ON colony_exports ( player_id, day );

-- The terraforming meter, one for all of Mars: the gas every colony has given (one row, id 1).
CREATE TABLE mars_terraform (
	id INTEGER PRIMARY KEY,
	total INTEGER NOT NULL DEFAULT 0,
	updated_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO mars_terraform ( id, total, updated_at ) VALUES ( 1, 0, 0 );
