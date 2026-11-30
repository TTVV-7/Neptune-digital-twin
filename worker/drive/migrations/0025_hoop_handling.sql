-- The plane's new handling (momentum, energy, the stall, the dash: src/plane-flight.js) for hoop
-- runs, on fresh boards (docs/superpowers/specs/2026-11-30-plane-handling-design.md). Applied by the
-- deploy (npm run deploy:drive).
--
-- handling: the plane a challenge is flown with: 1 the handling before (and every car challenge), 2
-- the new (every hoop run fixed from now on: challenges.js's handlingFor).
--
-- The hoop runs live when this is applied were flown with the old handling: retired, as the owner's
-- replacing one does (replaced and final at once, their rows kept), so the live list fixes new ones
-- for the rest of their periods, with empty boards. The Earth's challenges, and those already over,
-- are left as they are.
ALTER TABLE challenges ADD COLUMN handling INTEGER NOT NULL DEFAULT 1;
UPDATE challenges
	SET replaced_at = CAST( unixepoch( 'subsec' ) * 1000 AS INTEGER ), final_at = CAST( unixepoch( 'subsec' ) * 1000 AS INTEGER )
	WHERE kind = 'hoops' AND replaced_at IS NULL AND final_at IS NULL;
