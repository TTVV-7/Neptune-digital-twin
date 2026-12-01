-- Leaderboards by world (docs/superpowers/specs/2026-12-01-leaderboards-by-world-design.md).
-- Applied by the deploy (npm run deploy:drive).
--
-- best_scores.legacy: 1 for a record set before the boards by world, which the board tags "Legacy";
-- a player's own better score on that board replaces the row and clears it (scores.js). Every row
-- here now is one.
ALTER TABLE best_scores ADD COLUMN legacy INTEGER NOT NULL DEFAULT 0;
UPDATE best_scores SET legacy = 1;
