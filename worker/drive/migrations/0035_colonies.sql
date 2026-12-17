-- Your Mars colony (docs/world-drive.md, "Your Mars colony"; src/drive-app/colony-rules.js,
-- worker/drive/colony.js). Applied by the deploy.
--
-- A row an account's colony (`owner`: 'a:' and the account's id, or 'p:' and the player's for one
-- not signed in), kept whole as JSON (colony-rules.js's tidy: its clock, stores, buildings, steel
-- spent, last unload and rocks hauled), with `rev` counting its saves so two asks at once can't both
-- write (the second finds the rev moved and is asked to try again).
CREATE TABLE colonies (
	owner TEXT PRIMARY KEY,
	state TEXT NOT NULL,
	rev INTEGER NOT NULL DEFAULT 0,
	updated_at INTEGER NOT NULL
);
