# Ads handoff: getting World Drive some ad revenue

For the session that does the ad setup in a browser. Written 2026-11-29.

## Where things stand

- The ad code is built and live: one banner on the globe only, never while driving, never for supporters.
  See `src/drive-app/ads.js`, `worker/drive/settings.js` (`adsense`) and docs/world-drive.md, "Ads".
- `wrangler.drive.jsonc` already has `ADSENSE_CLIENT: "ca-pub-7954356723512335"` and `ADSENSE_SLOT: ""`
  (a responsive unit). `/ads.txt` is served from that id.
- **AdSense denied the site**, so no ads are being filled.
- The site costs about $3 a day to run (mostly Google Maps 3D tiles) and gets about 615 visitors a day. A few
  dollars a day from ads would cover most of that.

## Steps

1. **Find the exact rejection reason.** It's in the AdSense dashboard (Sites → the site → status) and in
   the email. The usual reasons for a site like this:
   - *Low-value content / not enough content*: a canvas game has very little text for Google's crawler.
   - *Site down or unavailable*: the crawler hit the robot check or an empty page.
   - *Navigation problems*: no clear menu or links to other pages.
   - *Policy*: rarely the case here.
2. **Fix what it names, then ask for a review** (the "Request review" button). The fixes, by reason:
   - **Content:** the site has text pages already (`drive/site/`: moon.js, mars.js, vesta.js, ceres.js,
     places.js, legal.js, built by build.js). Make sure they're linked from the main page, crawlable (no
     `noindex`) and listed in a sitemap. Add a few more: How to play, About, FAQ, Challenges explained.
     Aim for 15–20 real pages of original text.
   - **Unavailable:** make sure Googlebot sees real HTML on `/` before any robot check or WebGL loads.
   - **Navigation:** a plain header or footer with links to those pages, on every page.
   - Check that `https://<site>/ads.txt` shows the `google.com, pub-7954356723512335, DIRECT, f08c47fec0942fa0` line.
3. **Backup network, applied for at the same time:**
   - **AdinPlay (Venatus)**: made for web games, with display and rewarded video. Apply at adinplay.com
     with the site URL. It gives a script tag and placement ids.
   - **GameDistribution** and **CrazyGames / Poki** host the game on their own sites and share ad revenue.
     That means a separate build with their SDK, so it's a bigger job. Worth it later for the extra
     traffic.
4. **Wiring a second network in**, if AdinPlay approves:
   - Add a setting next to `ADSENSE_CLIENT` (for example `ADINPLAY_ID`).
   - Return it from `/api/config` the way `adsense(env)` is.
   - In `ads.js`, load AdinPlay's script into the same `.ad-slot` box when AdSense is off or unfilled.
     Keep every rule that's there now: globe only, never for supporters, gone quietly when blocked.
5. **Later, a rewarded ad** ("watch an ad for another Earth drive"). Only worth adding if a rewarded view
   pays more than one Earth drive costs in Maps fees. Check the Maps bill for the cost per drive first.

## Don't

- Don't put ads on the driving screen, the loading screen or anywhere a supporter is.
- Don't commit any account passwords or secret keys. Publisher ids are public and fine to commit.
