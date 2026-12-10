-- Live planes and live waves on the Earth (docs/world-drive.md, "Live planes and waves";
-- worker/drive/live-feeds.js). Applied by the deploy (npm run deploy:drive).
--
-- Each feed's answer for a cell, shared by everyone in it until `until` (ms): the planes' for a
-- 0.5° cell (30 seconds), the waves' for a 1° cell (till the next hour). A failed lookup is kept as
-- none (body NULL) for a few minutes, so an outage isn't hammered.
CREATE TABLE feed_cells (
	feed TEXT NOT NULL,
	cell TEXT NOT NULL,
	body TEXT,
	until INTEGER NOT NULL,
	PRIMARY KEY ( feed, cell )
);

-- Each feed's uncached lookups on a UTC day, from everyone together, counted before the source is
-- asked (PLANES_DAILY_CAP, WAVES_DAILY_CAP).
CREATE TABLE feed_days (
	feed TEXT NOT NULL,
	day TEXT NOT NULL,
	count INTEGER NOT NULL,
	PRIMARY KEY ( feed, day )
);
