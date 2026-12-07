-- Buying the Supporter Pass without signing in first (docs/world-drive.md, "Buying without an account").
-- Applied by the deploy (npm run deploy:drive).
--
-- accounts.guest: 1 for an account made, with nothing of the buyer's in it (no email, no name, no
-- username, a random 'none:guest:' Google id that can't be signed in with), for a browser whose
-- player tapped Buy signed out, so the checkout has an account to put the pass on (its
-- client_reference_id) and that browser has the pass the moment it's paid. It's signed out
-- everywhere else: /api/me says signedIn false, guest true. Signing in from that browser folds it
-- into the account signed in to (accounts.js's signedIn); a Google account whose email is the one
-- paid with has its purchase too. One left unpaid is deleted after a week (accounts.js's GUEST_DAYS).
ALTER TABLE accounts ADD COLUMN guest INTEGER NOT NULL DEFAULT 0;
CREATE INDEX accounts_guests ON accounts ( created_at ) WHERE guest = 1;
