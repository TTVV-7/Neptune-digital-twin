-- Live weather on the Earth for supporters (worker/drive/weather.js). Applied by the deploy (npm run
-- deploy:drive).
--
-- weather_cells: each 0.25° cell's last answer from OpenWeather (body, JSON; NULL when the lookup
-- failed, remembered as none), good till `until` (ms): 15 minutes, or 5 after a failure.
-- weather_days: the uncached lookups made each UTC day (`day`, YYYY-MM-DD), against WEATHER_DAILY_CAP.
-- weather_accounts: each account's uncached lookups that day, against WEATHER_PER_ACCOUNT.
-- Only today's rows are kept: the first count of a new day deletes the rest.
CREATE TABLE weather_cells (
	cell TEXT PRIMARY KEY,
	body TEXT,
	until INTEGER NOT NULL
);
CREATE TABLE weather_days (
	day TEXT PRIMARY KEY,
	count INTEGER NOT NULL
);
CREATE TABLE weather_accounts (
	day TEXT NOT NULL,
	account TEXT NOT NULL,
	count INTEGER NOT NULL,
	PRIMARY KEY ( day, account )
);
