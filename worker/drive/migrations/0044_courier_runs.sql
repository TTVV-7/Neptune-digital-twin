-- The daily courier race's board (docs/world-drive.md, "The daily courier race"; courier.js).
-- Applied by the deploy (npm run deploy:drive).
--
-- Each rider's best of a day (UTC): ms is the riding time and the red lights' fines together, line the spots
-- they rode (rules.js's packLine), which the page plays back. Days over two weeks old are deleted.
CREATE TABLE courier_runs (
	day TEXT NOT NULL,
	player_id TEXT NOT NULL REFERENCES players ( id ) ON DELETE CASCADE,
	ms INTEGER NOT NULL,
	reds INTEGER NOT NULL,
	line TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	posted_at INTEGER NOT NULL,
	PRIMARY KEY ( day, player_id )
);
CREATE INDEX courier_runs_by_time ON courier_runs ( day, ms );
