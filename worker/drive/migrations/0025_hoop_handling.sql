-- The plane's new handling (momentum, energy, the stall, the dash: src/plane-flight.js) for hoop
-- runs, on fresh boards (docs/superpowers/specs/2026-11-30-plane-handling-design.md). Applied by the
-- deploy (npm run deploy:drive).
--
-- handling: the plane a challenge is flown with: 1 the handling before (and every car challenge), 2
-- the new (every hoop run fixed from now on: challenges.js's handlingFor).
--
-- The hoop runs live when this is applied were flown with the old handling: retired (replaced, their
-- rows kept), so the live list fixes new ones for the rest of their periods, with empty boards. Not
-- made final here: the Worker finishes them as any other at their period's end (finishEnded: final
-- ranks, placings, their ghosts let go). The Earth's challenges, and hoop runs already ended (in
-- their grace or finished), are left as they are.
ALTER TABLE challenges ADD COLUMN handling INTEGER NOT NULL DEFAULT 1;
UPDATE challenges
	SET replaced_at = CAST( unixepoch() AS INTEGER ) * 1000
	WHERE kind = 'hoops' AND replaced_at IS NULL AND final_at IS NULL AND ends_at > CAST( unixepoch() AS INTEGER ) * 1000;
