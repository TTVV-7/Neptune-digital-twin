# World Drive Build

**worlddrive.app/build/**: the construction mock-up app (this repository's own app) offered to
anyone, on World Drive's site and accounts, with a free plan and a paid one, **Build Pro**. It's a
trial for now: the same app as the Neptune twin, built a second way, kept apart from both the game
and the Neptune twin.

**Straight to the map** (December 2026): a browser that has had the editor open skips the dashboard:
`/build/` goes on to `/build/app/` (with `?item=` kept), which opens at the site it had last. The
dashboard is at `/build/?projects` (the editor's Projects button). Any other parameter or a `#part`
stays on it, and a first visit or a search engine, with nothing kept, sees the page as before (redirecting those too would drop the page from search). The game's pass sheet links straight to `/build/app/`.

**In search** (November 2026): `/build/` itself is open to search engines, an offshoot of World
Drive rather than a site of its own (a subdomain or printyours.ca were weighed and left for later).
Its page has its own title, description, canonical address, `WebApplication` and breadcrumb
structured data (a business app, never a game), a "What you can do" section in plain words for
anyone new and for crawlers, and its own link card, `og/build.png` (drawn by
`node scripts/drive-site-images.mjs build` over `exports/og-build-hero.png`, a hi3D picture). It's
in World Drive's sitemap, and the game's page links to it once, in its questions ("Can I plan a
construction site on the map?"). Since December 2026 it also has a few questions answered under
"What you can do" (shown, and as `FAQPage` structured data, word for word) and links to the guides
and the equipment library, in its body and its footer.

Alongside it, in search and in the sitemap (`drive/site/build-pages.js`, written into
`dist-drive/build/` by `buildApp` after the dashboard and served by the dev server too):
- **The equipment library**: `/build/library/` (every category), `/build/library/<category>/`
  (every item in it) and `/build/library/<id>/`, a page for every item in
  `worker/drive/build-catalog.json` (and any model in `public/library/library.json` the catalogue
  hasn't caught up with). Made at build time from the data alone, so the nightly asset hunt's new
  items get pages without anything else: the name as its heading, its size in metres and in feet
  and inches, footprint and row spacing, its category, its picture from the library where it has
  one (the ones built in code have none) and its outlines to scale, eight similar items, the model's
  credit as `CREDITS.md` has it (the build stops if a Creative Commons model has no line there), and
  **Place it on your site**: `/build/?item=<id>`, which the dashboard carries into the editor
  (`/build/app/?item=<id>` opens the library searched to that item, ready to place). `ItemPage`
  and breadcrumbs, never `Product`; nothing said about an item that the catalogue doesn't say.
- **Five guides** (`drive/site/build-guides.js`): `/build/site-logistics-plan/`,
  `/build/dwg-viewer-online/`, `/build/crane-placement/`, `/build/site-fencing-traffic-plan/` and
  `/build/earthworks-stockpile-layout/`, 600 to 1,200 words each, written to what Build does as
  this document has it: steps, questions (`FAQPage`), links to each other, the library and Build.
  They share `og/build.png`.

### Touching library models up in Blender (December 2026)

Items the nightly asset hunt builds in code (a module registered in `src/procedural.js`) are baked
to `.glb` and touched up in headless Blender before they ship, and the hunt's downloaded models get
a lighter pass. One command does an item end to end:

```sh
npm run touchup -- <id> [<id> ...] --compare /tmp/compare
```

For an item built in code it:
1. **bakes** it (`scripts/bake-procedural.mjs`): builds it in headless Chromium against the dev
   server, as the app does, and writes it with three's `GLTFExporter`: real size in metres, front
   facing -Z, standing on y = 0, its materials, colours and drawn signs as they are;
2. **touches it up** in Blender (`scripts/blender-touchup.py`, the `bpy` module, no GUI): merge by
   distance; a one-segment bevel on hard edges (over 40°) sized to each part (8 % of its thickness,
   at most 2 cm or a fifth of its smallest side; parts thinner than that stay square), skipping
   faces pressed flat against another part, so stripes and stacked parts don't get grooves; smooth
   by angle (50°) with a Weighted Normal modifier using the bevel's face strengths, so flat faces
   stay flat, edges catch the light and tanks, wheels and pipes shade smoothly; roughness pulled into
   a range by what a plain material looks like (steel, paint, rubber, concrete, timber; textured,
   glowing and see-through ones left alone); UV maps dropped where nothing uses them;
3. **compresses** it as `add-asset` does (`scripts/library-files.mjs`: meshopt, WebP textures);
   the build stops if its size changed;
4. writes `public/library/<id>.glb`, a thumbnail drawn as the sidebar draws built-in items
   (`thumbs/<id>.webp`), and its `library.json` entry with the same id, name, category, keywords
   and size, `front: '-z'`, `scale: 1`, `own` and `baked: { from: 'src/<module>.js' }` (plus
   `blender` if options were passed). `src/library.js` lists that file instead of building the
   item; its builder stays, so running `touchup` again re-bakes it, and layouts saved with the built
   item load the file (`layout.js` resolves by library id).

A downloaded model (one with a `source`) gets `--light` instead: loose vertices and edges dropped,
exactly coincident vertices merged, its authored normals kept (smoothed by angle where it had
none), only untextured materials adjusted, its textures, tangents and credit kept, and "touched up
in Blender (normals, materials, cleanup)" added to `source.changes`, so `CREDITS.md` says so.

`--compare <dir>` writes `<dir>/<id>.png`: before and after from the front, the side, three-quarters
and close up, beside the 1.75 m worker, lit as the site is. **Look at every one**: keep what looks
better or the same; if it's worse (facing, colours, shading, a bevel blown out on a thin part), try
`--blender "--bevel-max 0.01"` or `--blender "--no-bevel"`, or leave the item built in code (`git
checkout` its files and entry). `--dry` writes only the comparisons (and the work files, in
`--work`, by default `$TMPDIR/touchup`). Then `npm run make-build-catalog`.

Not baked, and refused by `touchup` (`KEEP_IN_CODE` in `scripts/touchup.mjs`, and anything with a
`rowLength`): runs and rows whose pieces share joints or are laid as routes (the acoustic barrier
fence, cable troughing and trench drain runs), and items tried and found worse (the waste
segregation bays: their painted signs washed out). A downloaded model that comes out more than 5%
bigger is kept as downloaded unless `--force` (the standard motorcycle: Blender's tangents split
its vertices). Things with a `kind` (tower cranes, rows themselves,
flatten areas) aren't library models at all. **New hunt items are modelled in Blender instead**
(next section); `touchup` stays for the items already built in code and for downloaded models.

Setup, once: `python3.13 -m venv ~/.venvs/bpy && ~/.venvs/bpy/bin/pip install bpy` (bpy 5.3.x is
built for Python 3.13, and is about 1 GB installed); `touchup` finds it there, or set
`BLENDER_PYTHON` to its python. The Blender step alone: `python scripts/blender-touchup.py in.glb
out.glb [--light] [--bevel-max 0.02] [--no-bevel] [--report r.json]`; the bake alone: `node
scripts/bake-procedural.mjs <id> --out dir`.

### Modelling library items in Blender (December 2026)

New library items are modelled in Blender itself, as World Drive's rides are, not built in code
and baked: one script per item, `scripts/blender/library/<id>.py`, on the shared helpers in
`scripts/blender/lib.py` (`rbox` bevelled boxes with hard-surface normals, `member`, `bar` for
rebar, rods and hoses with bent corners, `panel` and `plan` for profiles made solid, `lathe`,
`cylinder`, `sphere`, `blob`, `node`). Positions are in the game's frame: metres, y up, the front
toward -z, standing on y = 0; one node is fine. The script starts with its **`ITEM` block**, the
item's metadata, and ends with `library_item(ITEM, nodes)`, which bakes AO into the vertex colours
and writes `<out>/<id>.glb` and `<id>.json`:

```python
ITEM = dict(id="glazing-robot", name="Glazing robot, compact tracked (...)", category="Cranes & lifts",
            keywords="glazing robot glass robot ...", size=(3.05, 1.9, 2.77))  # x across, y up, z along, m
```

Then:

```sh
npm run blender-model -- <id> [<id> ...] --compare /tmp/compare [--dry]
```

(`touchup.mjs --model`) runs each script, compresses the model as `touchup` does (12-bit normals,
unused UVs dropped), refuses it if it isn't `ITEM.size` (within 3 %) or doesn't stand on y = 0,
writes `public/library/<id>.glb` and its thumbnail, and its `library.json` entry from `ITEM`
(name, category, keywords; any it leaves out are kept from the entry, or the item's builder in
code), with `blender: 'scripts/blender/library/<id>.py'`. Running `touchup` on an item with
`blender` remodels it from its script. `--compare` draws the library's copy (or the built item)
above the new one; look at it, and keep each model under about 400 KB (it warns). Examples:
`glazing-robot.py`, `tower-crane-base-prepour.py` (their builders in `src/lagging-magnet-glazing.js`
are no longer what the library shows). Glass and the like go in `library_item(..., plain=[...])`:
exported, but no AO on or from them. Both commands stage what they write and copy it into
`public/library` at the end, since the dev server they render with reloads its page when a file
there changes (several ids in one run used to fail after the first).

`npm run test:build-seo` checks them all. Everything else of Build stays out of search (noindex,
not in the sitemap): the editor (`/build/app/`), the account page and the legal pages.

- **`/build/`, the dashboard** (`drive/build/index.html`, `src/build-home/`): *Where's the site?*
  Type an address (World Drive's place search) and pick a result to open the editor there; your
  saved projects, each opening the editor at its site with it loaded; your plan, with the month's
  3D map views as a gauge and Go Build Pro (or Manage billing); Google sign-in. It never
  takes a 3D map view (it asks `/build/api/home`). Stripe's checkout brings buyers back to
  `/build/account/?checkout=done#billing` (or `/build/?checkout=cancelled`).
- **Buying is hidden for now (`BUILD_SALES`).** Unless the Worker's `BUILD_SALES` setting is
  `on` (unset by default, as now), nothing in Build offers Build Pro for sale, whatever Stripe's
  settings: no prices, no Go Build Pro, Subscribe with Stripe or monthly/yearly choice, no "Build
  Pro opens soon", no renewal lines, and `POST /build/api/billing/checkout` answers 404 ("Build Pro
  isn't available to buy right now"). The plans and their limits are exactly as below: free
  accounts keep the 35 items, 15 3D map views a month and 1 project, and Build Pro comes from the
  owner's comps, `BUILD_EMAILS` or `ADMIN_EMAILS`. The server says so in every plan payload
  (`/build/api/config`, `me`, `home`): `premium.billing` is `{ enabled: false, hidden: true,
  monthly: null, annual: null, portal }`, with no `premium.price`, and `plan.priceLabel` is null.
  The pages follow it: the editor's Build Pro dialog says the item is part of Build Pro, which
  isn't available to buy right now, with just OK; the dashboard's plan box shows the plan, what it
  includes and the 3D map view gauge (signed out, the Free and Build Pro cards without prices);
  the account page's `#billing` section is titled **Plan**, with payments and the refund line only
  for an account that has paid; the MCP server tells a free account its tools are part of Build
  Pro, with nowhere to buy. A free account's second project is refused with "Open or delete your
  project below" (no "or go Build Pro"), the Profile mentions receipts and billing only for an
  account that has paid, and a stale return link (`?checkout=done`, `?checkout=cancelled`,
  `?premium=thanks`) is tidied from the address and says nothing. `billing/portal` still opens for
  an account with a Stripe customer (`portal: true`), so anyone who ever paid can cancel and see
  invoices. The legal pages (`/build/terms/`, `/build/refunds/`, `drive/site/legal.js`) are built,
  not served by the Worker, so they read `BUILD_SALES` from the **build's** environment (the
  shell, or a `.env` file, when `npm run build:drive` runs): unset, the Terms say Build Pro isn't
  for sale and nothing is charged (no price, checkout or renewal), and Refunds says there's nothing
  to pay for, with how anyone who has paid before cancels and gets a refund. All the billing code is
  kept: set `BUILD_SALES` to `on` (with Stripe set up, "The owner's steps") and everything below
  about buying is back as it was.
- **Upgrading** (with `BUILD_SALES` on; the dashboard's plan box and the editor's Build Pro dialog, `src/premium.js`):
  monthly or yearly (yearly first, shown as "US$50/year - 2 months free"), then **Go Build Pro**
  (**Subscribe with Stripe** in the editor) asks the server for a Checkout Session
  (`billing/checkout`) and goes to Stripe's page in the same tab. Every such button has "Renews
  automatically every month/year until you cancel. Cancel any time in your account." beside it.
  Signed out, it asks to sign in first; until Build Pro is on sale it says it opens soon. Build Pro
  accounts get **Manage billing** (`billing/portal`, Stripe's billing portal) and a link to
  `/build/account/#billing`. The dashboard says when a renewal's payment failed ("Payment failed -
  update your card"), when Pro ends ("Pro ends on 3 Jan 2027"), and, back on `?checkout=done` or
  `?checkout=cancelled`, asks `/build/api/me` every 3 s (10 times) until Build Pro shows, or says
  nothing was charged.
- **Plan copy** (names, what each includes, the limits people are told) is in one module,
  `src/build-plans.js`, which every page that shows the plans imports; its limits match
  `limitsOf()` in `worker/drive/build.js`. Prices are never in it: they come from the server
  (`premium.billing.monthly` and `.annual`).
- **`/build/account/`, the account page** (`drive/build/account/index.html`, `src/build-account/`,
  `worker/drive/build-account.js`): one page, a section for each of Profile, Sign-in & security,
  Plan & billing, Usage, Branding, Connected apps, Share links, Your data and Delete account
  (`#profile` ... `#delete`). Linked from the dashboard's top bar and the editor's account area
  (Build only). See "The account page" below.
- **`/build/app/`, the editor**: the construction app, at `?at=lat,lon&place=Name` (or `?blank` for
  a blank site with no map, below), opening `?project=<id>` from the dashboard; **Projects** (top) goes back to the dashboard and **Site**
  moves the project.

## What people get

**The Supporter Pass in Build** (since 2026-12-09): World Drive's Supporter Pass brings Build's
`supporter` plan, a taste of Pro that leaves room for Pro above it. It is the only way to more than
the free plan that's on sale while `BUILD_SALES` is off, so with buying hidden the pages offer it
alone (the dashboard's plan cards, its plan box, the account page, the editor's locked-item dialog,
the MCP server and its authorize page), each linking to `/?pass=build`, which opens the game's pass
sheet saying it unlocks Build (its **World Drive Build, unlocked** perk lists the same). Projects
past 5 (or past 1, once a pass ends) are kept and open; only a new one is refused. Supporter views
aren't held to `BUILD_FREE_DAILY`. Keep `src/build-plans.js`'s `LIMITS.supporter`,
`src/drive-app/pass.js`'s `BUILD_PERK` and `limitsOf()` in step.

| | Free | Supporter Pass | Build Pro | Owner |
|---|---|---|---|---|
| Who | anyone signed in with Google | an account with World Drive's Supporter Pass (for good, monthly, or a day pass's 24 hours; `supporter.js`'s `isSupporter`), bought on the game's pass sheet (`/?pass=build` opens it) | a subscription bought through Stripe Checkout (US$5/month or US$50/year; only while `BUILD_SALES` is `on`), given by the owner (comps), or listed in `BUILD_EMAILS` | `ADMIN_EMAILS` (World Drive's owner) |
| Library | 35 everyday items (`FREE_ITEMS` in `src/product.js`) | everything, sets included | everything, sets included | everything |
| 3D map views a month | 15 (`BUILD_FREE_MONTHLY`) | 50 (`BUILD_SUPPORTER_MONTHLY`) | 300 (`BUILD_PRO_MONTHLY`) | unlimited, not counted |
| Saved projects | 1 | 5 (`BUILD_SUPPORTER_LAYOUTS`) | 200 (`BUILD_LAYOUT_LIMIT`) | 200 |
| Share links | no | yes | yes (their viewers get the map on the owner's views) | yes |
| Build with Claude | no | yes | yes | yes |
| Company logo | no | no | yes | yes |

- **A 3D map view** is a page load that's handed the Maps key: one billed Google 3D tiles session
  (about US$0.006). Signed out, or past the month's views, the page opens on flat ground and says
  why; everything else works. Claude's `view_site` (a satellite picture of the site, below) counts
  one too, out of the same allowance. A blank site (no map, below) never takes one.
- **Free views for everyone together** are capped at `BUILD_FREE_DAILY` a day (200: at most about
  US$1.20 a day), then free accounts get flat ground till midnight UTC.
- **The site** is wherever the project is: the **Site** button (top) searches an address (World
  Drive's place search) and reloads the page there (`?at=lat,lon&place=Name`). Projects are saved
  per site.
- **What's locked:** picking a Pro item (or a set with one) opens the **Build Pro** dialog. Already
  placed items, saved projects and shared links open for everyone, as with the Pro equipment pack.
- Left out of Build: the Neptune project's own models (`public/models`, `MODELS` in config.js), the
  race pieces, and the key prompt.

## The city model, and Google's as an option

Every site on the map opens on our own 3D model of the place ([city-map.md](city-map.md)), made from open
maps as City Drive's are. It needs no key, no sign-in and none of the month's 3D map views. **Google 3D**, beside the
site's name, opens Google's photo map in its place for that page, and takes a view. In Vancouver and Surrey the
cities' real pipes are under it.

## Our own Vancouver and Surrey

**Vancouver is on trial:** its map opens only for a page whose address says `?map=own` (`trial` in
`src/vancouver/frame.js`); without it a Vancouver site opens as it did before. Surrey's is on for everyone.

Inside Surrey the editor also has our lidar model, a button away (**Surrey lidar**): buried
utilities, street classes and the cities' pavement standards are in it, and in Surrey the rules by
class of street. [vancouver.md](vancouver.md) and [surrey.md](surrey.md) have all of it.

## Finding your way round the library and the P panel

- **Section links** under the Library's search (`src/library-nav.js`): All, Tools, Sets, then each
  category, in two rows with **More** for the rest. A link shows just that section; clicking it
  again (or All) shows them all. The search narrows whichever section is showing,
  the tools too: by name, or by what else a tool is called (`src/tool-keywords.js`: "backfill" finds
  Fill in, "pline" finds Polyline). A new tool gets a line there.
- **A wider library:** drag the handle on its right edge (or focus it and use ← →, Shift for big
  steps; double-click for the usual 300 px). Wider shows more cards across. The width is remembered
  in this browser (`neptune-twin.library-width`).
- **Headings in the P panel** (`src/placement.js`): an item's rows come under headings that fold
  away when clicked, remembered in this browser (`neptune-twin.placement-folded`). A pit's are **Size**,
  **Sides & shoring**, **Site**, **Dig & sections**, **Quantities**, **Shoring** and **Notes**;
  every item ends with **Position** (folded to start with for areas, pits and piles, which their
  handles move) and **Item**. A kind puts a field, action or readout under a heading with
  `section`, or all of them with `section` / `actionsSection` / `readoutsSection`.
- **Concrete: footings, walls, slabs and columns** (*Tools* → **Footing**, **Wall**, **Slab** and
  **Column**, `src/concrete.js`): strip and pad footings and walls drawn at real size with their
  forms (lumber side boards on stakes, job-built ply forms with studs, walers, ties, kickers and pipe
  braces, or hand-set and gang panels), laid out from ACI 347's pressure for the pour rate and
  temperature; a wall drawn over a strip footing stands on it. Suspended slabs on a ply deck,
  aluminium or H20 joists and stringers, and steel or aluminium post shores or frame towers on
  mudsills, each standing on the ground under it (longer in a pit dug under it), with drop panels
  at the columns under it and reshores; or on grade. Square, rectangular and round columns in
  job-built ply with clamps up them, steel forms or a fibre tube, standing on a pad footing they're
  dropped on. The P panel gives the concrete to order, form area, members, shores and checks with
  their sources; **View → show** picks a stage (bars, formed, poured, stripped) and the Show panel's
  **Formwork** row hides every pour's forms. Every pour has its bars at real size and spacing (a
  footing's bars along it or its mats, a wall's curtains with dowels into its footing, a slab's mats
  on chairs, a column's cage with ties, hoops or a spiral), in CSA metric bars or ACI # bars, with
  laps, covers and detailing checks in the P panel's **Rebar** section, a bar list (marks, counts,
  lengths, shapes, mass by size) in a card with Copy and Download as CSV, for the pour or every
  pour, and a **Rebar** row in the Show panel. See [concrete.md](concrete.md).


A project with no Google 3D map at all, for a site with no address yet, a yard plan, a training
layout, or when the map would only get in the way (`src/blank-site.js`, `src/blank-ground.js`).

- **Making one:** on the dashboard, below the address search, **No address? Start on a blank site**:
  signed in, a name and **Start a blank project** (saved to the account, then opened, as **Start a
  project here** does at a place); signed out, **Open a blank site** just opens one to look round. In
  the editor, the **Site** button's search has **Blank site (no map)** under it, which moves the open
  project onto a blank site. Claude makes one with `create_project`'s `blank: true` (below).
- **The editor's address:** `?blank` (flat), or `?blank=<slope>,<toward>` for ground falling
  `<slope>` % (0 to 10) toward the compass heading `<toward>` (degrees clockwise from north), e.g.
  `/build/app/?blank=2,90&project=<id>` falls 2 % to the east. A link with only `?project=<id>` to a
  blank project asks for it first (`openBlankProject` in `src/product.js`) and opens it at its own
  address, before the page asks for its config, so no map view is taken on the way.
- **No map, no map views:** the editor asks for its config with `blank=1` (`GET config?blank=1`,
  `worker/drive/build.js`), which never hands out the Maps key or counts a 3D map view
  (`mapsReason: 'blank'`); a share link to a blank project is the same whether or not it says so (the
  server reads the project). Nothing is asked of Google (no tiles, no attribution), and there's no red
  "tiles failed" banner or "sign in for the map" note: there's no map to be missing.
- **The ground:** plain light earth, as on a site plan, with a grid in metres: faint lines every
  metre, stronger ones every ten, and the two through the site point (east and north) stronger again.
  Lines too close together on screen fade out rather than shimmer, and the far edge melts into the
  sky (fog). It's the editor's stand-in ground (`takeOverStandIn` in `src/terrain.js`), so pits, piles
  and flatten areas cut into it as they do with no key; the grid is drawn on their untouched ground
  too (`SITE_GRID_GLSL`), with no seam. A north arrow (top right) turns as the view does, with what
  the ground does under it ("Flat", "Falls 2 % to the east"). The status (top left) says "blank site:
  no map" instead of a lat and lon.
- **The slope:** the **Site** button on a blank site has **Ground: Slope [ ] % falling to the [ ]**
  and **Apply**, which opens the page again with the new slope (as moving the site does) and saves it
  to the project. The ground is one even plane through the site point: everything placed snaps to it,
  and flatten areas grade against it.
- **The Show panel:** no **Google 3D map** row; **Before** is the blank ground without anything
  flattened, dug, piled or placed (the Controls panel and the B toast say so too).
- **Everything else** works as on a site on the map: placing, sets, rows, flatten areas (by their
  points too), excavations, trenches, manholes, stockpiles, markups, locking, undo, saving, export and import, share
  links (read only) and Claude's tools. **A blank project is a project:** it counts toward the free
  plan's one project (and Build Pro's 200) like any other.
- **Moving it to a real address:** search in the **Site** button as anywhere else: the project moves
  there and is a project on the map from then on (its 3D map view counted then, as for any site).
- **Stored** in the layout itself, no new column: `{ ..., site: 'Blank site', lat: 0, lon: 0,
  blank: { slope, toward } }` (`layout.js`'s data). `lat` and `lon` are a fixed point the editor's
  east and north are reckoned from, never shown as a place. The server reads `blank` out of the data
  (`json_extract`) for the project lists (`blank` on each summary: `{ slope, toward }` or `null`).
  Projects without it are on the map, as they always were.
- **Claude (MCP):** `create_project` with `blank: true` (and `slope`, `toward` if wanted; no `place`,
  `lat` or `lon`) makes one; `list_projects` and `get_project` give its `blank: { slope, toward,
  ground }` (and no lat and lon); its editor and share links open it blank. `view_site` on a blank
  site draws the grid (with fainter lines between) and what's placed on plain ground, made in the
  Worker (`site-view.js`'s `blankView`) with no request to Google, no map view counted and no
  Google attribution.
- **Tests:** `npm run test:build-ui` (the dashboard's blank choice signed out and in; the editor with
  no request to Google, no key and no view counted, the blank ground, its north arrow and the SITE
  pill; placing, a flatten area by its points, a stockpile and a dimension saved to the project; the
  slope from the Site button; opened by its id alone; the free plan's one project; moved to an
  address), `npm run test:build-mcp` (`create_project` blank, `list_projects` and `get_project`,
  `view_site` with nothing asked of the tiles stand-in and no view counted, the share link) and
  `npm run test:build-worker` (`config?blank=1` and a blank project's share link: no key, no view).

## Plan view (top down)

AutoCAD's PLAN view, in the editor: straight down, north up, drawn to scale.

- **Turning it on:** **O**, or the **Plan** button beside **Library L** (bottom left; it turns
  yellow while on). **O** again, or the button, goes back to the 3D view exactly where it was: the
  same place, the same way you were looking, walking or flying as you were.
- **The grid:** lines in metres east and north of the site point, finer as you zoom in and coarser
  as you zoom out (lines at least 12 px apart; the labelled ones a whole number of them, at least
  60 px apart: 1 and 5 m, 5 and 10 m, 50 and 200 m...). The labels are along the top (**E+20**,
  **E-15**) and down the left (**N+40**), as on Claude's `view_site` pictures, so a position read
  off one is a position on the other. The lines through the site point are yellow, and the site
  point itself is a red cross, as on `view_site`. Labels never go under the status, the north arrow
  or a bar of buttons.
- **The scale bar:** bottom left, above the buttons (and the snaps' magnet button over Plan O): a 1-2-5 length (10 m, 20 m, 50 m, 1 km, 50 cm)
  between 80 and 160 px long. A north arrow (always up) is top right; a blank site's own turning
  arrow is hidden meanwhile.
- **Panning and zooming:** drag the ground to pan (the ground under the pointer stays under it), or
  right- or middle-drag anywhere, even over an item. The wheel or a trackpad pinch zooms about the
  cursor: the ground under it stays put (**Shift** for bigger steps). A wheel notch goes 15 % of the
  way (Shift 40 %), in plan view and in 3D; a trackpad's two-finger scroll counts 200 px a notch and
  its pinch 50 px, and close up each small movement moves only its share of the 1 m least step
  (`src/zoom.js`, `ZOOM` in `src/config.js`), so a swipe near a small model doesn't fly through it. **W A S D** or the arrows pan
  (**Shift** faster), **Q** zooms out and **E** in. From about 4 m to 10 km top to bottom. There's
  no walking, flying or looking round in plan view, and a click on the ground doesn't capture the
  mouse: it lets go of what's selected.
- **What still works:** everything in the editor. A click selects, a drag moves, the round knob
  turns, the square handles resize, a point's dot and the pluses on a shape drawn by its points, the
  depth arrow (drag it up the screen for shallower), **Shift**+drag for a box, the P panel, copy and
  paste, undo. Every drawing tool too: flatten areas, excavations, trenches, manholes, stockpiles,
  rows and markups. A rectangle drawn in plan view lines up with north (in 3D it lines up with the
  way you look).
- **Remembered for the session:** reload the page and it opens in plan view again, where it was
  (this tab only, `sessionStorage`; a new tab starts in 3D).
- **What leaves it:** getting into a vehicle or machine (**V**), and opening a pit's section with
  its cut-away, which both need the 3D view: a toast says so, and **O** brings plan view back after.
  **O** does nothing while driving.
- **Tests:** `npm run test:plan-grid` (the grid's steps and lines, labels, the scale bar, zooming
  about a point and the rays straight down) and `npm run test:plan-view-ui` (O and back exactly,
  the wheel and a drag, a resize, the button, the session, a vehicle; and in plan view selecting,
  moving, the depth arrow, every drawing tool, a point handle and a box).

## The view cube and elevations

AutoCAD's ViewCube, for looking at the work from the side: a pedestal's height on its footing, a
dowel's projection, an anchor rod's top against the datum.

- **The cube** (top right, `src/view-cube.js`): it turns with the view. Its faces are **TOP**,
  **FRONT**, **RIGHT**, **BACK**, **LEFT** and **BOTTOM**. It sits on a compass ring with **N** in
  yellow, and a yellow N marks TOP's north edge, so north is never in doubt. It's small,
  about 90 px, and stands where the north arrow was, with home and **⚙** above it. A blank site's
  **Flat** (or slope) words sit under it, and still turn the ground flat. It stays at the top right
  of the part of the screen no panel covers: when the views bar, Show, Controls or the P panel would
  cover it, it moves beside or under them.
- **A click on a face** looks square at it, orthographic (drawn to scale, with no perspective):
  - TOP is plan view (**O**).
  - The sides are elevations.
  - BOTTOM looks up from under the ground.
  
  **A click on an edge or a corner** is a 3D view from that way, at what's in the middle of the view
  (or what's selected). **Dragging the cube** orbits round it.
- **Home** (the house over the cube, or **0**) goes back to the 3D view you came from before the
  cube moved it: the same place, the same way you were looking, walking or flying.
- **Keys** (none while typing, with Ctrl/Alt, or while driving): **1** Front, **2** Right, **3**
  Back, **4** Left, **5** Top, **6** Bottom, **0** home. The number row and the numpad both work.
  In an elevation, **[** and **]** (and the arrows beside the cube) turn a quarter to the next side
  round. **O** is still plan view and back. **I**, **U**, **M**, **F3** and **F9** work as before.
- **Which way is the front:** in **⚙**'s menu (it opens to the cube's left; a click elsewhere or
  **Esc** folds it away), **Front: Site | Item**, remembered in this browser
  (`localStorage` `twin.viewCube.front`).
  - **Site** (the default) is how a drawing set names elevations: FRONT looks north at the site's
    south elevation, RIGHT looks west at the east elevation, BACK looks south, LEFT looks east.
  - **Item** turns the cube square to the one item selected: FRONT looks at its front face (the way
    its heading faces), and RIGHT at its right side.
  - The status says which way an elevation looks: "FRONT ELEVATION · looking north".
- **The section:** with something selected, an elevation fits round it, in the part of the screen
  no panel covers (in from the library, the measure card, Show, Controls, the P panel, the cube and
  the bars along the top and foot), so it never lands under one. It is also cut to a section
  through it, using the camera's near and far planes, so the ground, the existing work and anything
  in front don't hide it. The depth is **Section** in **⚙**'s menu while an elevation is on:
  - **round the selection** (its depth plus 0.5 m each way);
  - 0.5 to 50 m either side;
  - **everything**.
  
  With nothing selected it's 10 m either side of the middle. **I** (see below ground) works in an
  elevation as in 3D.
- **The grid in an elevation:**
  - Level lines are labelled with their height above the site point (**+1.5**). With a datum
    (`set_datum`), they're labelled as **EL 101.5**, and the site point's level is a yellow line.
  - Lines across are labelled east or north (**E+20**, **N-15**), or metres along for an item's
    own front.
  - The labels go along the top, or along the foot where something covers the top.
  - The scale bar is as in plan view.
  - Panning and zooming are as in plan view: drag, the wheel, **W A S D**, **Q**/**E**.
- **Working in an elevation:**
  - Clicking selects, and the P panel, copy, paste and undo work.
  - Dragging moves the item across the view (sideways, and up or down for something that doesn't
    sit on the ground), never into the screen. Something on the ground moves only across: a toast
    says its level is set in the P panel. The resize handles are hidden.
  - The drawing tools draw as in 3D, on what's under the pointer.
- **Measuring a height:** with **M**'s Distance in an elevation, the two clicks read:
  - the height up or down, to the millimetre;
  - how far across the view, and the distance on the slope;
  - the angle and the grade;
  - both levels (as EL with a datum).
  
  Points snap to what the view shows: every mesh of every item seen is a rectangle on the view (an
  item with more than 60 meshes is snapped to as its whole box). Its corners, the middles of its
  sides and its middle all snap, the markups' points too. A plan view's aids (a pour's cap drawn
  just over its top) aren't snapped to, nor is anything cut away by the section. With **F9**, points
  snap to the elevation's grid. **Keep as height** makes a height dimension: a vertical line from
  one level to the other, with ticks and its figure, pinned to the item. It's a markup like any
  other, so it's there in 3D and in plan view too. A line flatter than 45° is kept as an ordinary
  dimension. In 3D, a distance between points snapped to an item gives their levels too, with a
  point on an item's top or side taking the level of the top or bottom it's nearest.
- **Printing:** print sheets are still drawn from plan view; an elevation isn't printed.
- **Tests:** `npm run test:view-cube-ui`:
  - a click on FRONT looks north in an orthographic elevation, and 2 to 6 look the other ways;
  - **]** and the arrow turn it;
  - home and **0** go back exactly;
  - a corner looks from that corner, and a drag orbits;
  - a front elevation of a 1.2 m pedestal on a 0.4 m pad measures 1.200 m between its snapped foot
    and top, with both levels, and Keep makes a height dimension still there in 3D;
  - with a datum, the grid and the levels read EL, and a point snapped to the pedestal's top in 3D
    gives its EL.

## Flatten areas: grading

A flatten area (the library's **Flatten area** tool, `src/flatten.js`) presses whatever stands in
Google's mesh inside it flat and can be surfaced (gravel, asphalt, concrete...) and fenced. Its
**ground** (P panel) says what shape the finished ground takes (`src/grade.js`, shared by the
flattening, the terrain and the surface so they agree):

| ground | what it is | its settings |
| --- | --- | --- |
| level (dead flat) | one height: the ground's median under a surfaced area, its lowest under a bare one. Areas saved before grading are level and save as they did (nothing about grading is saved for a level area). | |
| follow the ground (smoothed) | **new areas start with this** (the next area takes whatever was chosen last). A smoothed copy of the bare ground that follows the grade as it changes across the area (steeper at one end, a hump, a bend in the hillside). The ground is read on a grid about 2 to 3 m apart reaching one smoothing radius beyond each edge (33 × 33 readings at most, wider apart on large areas); what stands on it (a roof, a car, a stand of trees) is found as in point-cloud ground filtering (a progressive morphological filter whose openings may drop as far as 50% ground falls, then fit, leave out what stands more than 0.75 m above, fit again, coarse to fine) and left out, while ground that rounds over (a crest, a ridge, the rim of a cut) is kept: readings above the fit no further than it bows there, rising from the readings round them without a step bigger than ground at 50% climbs between readings (plus 0.5 m), are ground; then at each grid node a plane is fitted through the readings round it, Gaussian-weighted over the smoothing but never narrower than the readings are apart (so on a large area a small smoothing still has readings round every node; where something left out leaves too few round a node, or leaves them all to one side of it, the plane through those a little further off rather than one tipped out to it), and read between nodes bilinearly (`src/grade.js` `fitSurface`). | smoothing (m, 2 to 50, 10 to start: small hugs the ground, large is gentle); steepest (%, 0 = as the ground) caps every part of it, easing the steep parts and leaving gentle ones following the ground, with as much cut as fill |
| best-fit plane (one slope from the ground) | one plane fitted by least squares through the ground under it (7 × 7 readings, with what stands well above a first fit left out): what "follow the ground" was before it was smoothed | steepest (%) caps it |
| one slope | one plane through the area's middle height, falling toward a side | fall (0.5 to 20 %), falling toward front, back, left or right (front is the way it faces) |
| crowned (ridge down the middle) | a ridge along its length or width falling to both sides, set so half is above the middle height | fall (%), ridge runs along its length or width |
| swale (valley down the middle) | the same upside down | fall (%), swale runs |
| terraces (level benches) | 2 to 8 level benches stepping down the ground's fitted slope (along whichever side it falls more), joined by short batters | benches |
| by points (your heights at its corners) | your own slopes: the area is cut into triangles between its points (ear clipping, `src/polygon.js` `triangulate`) and each is a plane through the heights set at its corners, as a surveyor's TIN. A point with no height takes the plane fitted through those that have one (with two, the slope from one to the other; with one, level at it; with none, level at the area's height). Picked for a rectangle, it is shaped by its four corners (see below). | heights at its points (m from the area's height, blank for none) |

- **Batters.** Graded (anything but level), the area's edge meets the ground on batters at its
  **edge batters** ratio (1.5, 2 or 3 horizontal to 1 vertical, 2 : 1 to start): an embankment
  falling away where the area is above the ground, a cut slope climbing where it's below, out to
  30 m at most. The terrain (`src/terrain.js`, `composeGrading`) draws the graded ground and its
  batters, hides Google's mesh above them, and is what you walk and drive on. Batters meet the bare
  ground, not the tops of trees and houses round the area (read against the plane fitted under the
  area, the smoothed ground for a followed one, carried on beyond it: no higher than the lowest
  ground within 3 m, nor 1 m above that); what stands beyond
  them is left as it is.
- **Google's mesh** is pressed down onto the graded shape inside the area (a grid shape in
  `TileFlatteningPlugin`); where the area is built up above Google's ground, the terrain's drawn
  embankment and pad cover it.
- **The surface and the fence lie on the shape:** the gravel or asphalt is a grid on it with a thin
  edge (the batters take the place of the level pad's deep sides), each fence panel stands on the
  ground under its two ends, gates at their hinges.
- **Where overlapping**, the lowest graded height wins inside the areas (as the level floor always
  did); a pit dug in a graded area starts from the lowest of its shape over the pit.
- **Reading the ground** for a followed area is up to 1,089 raycasts against Google's tiles, so
  `models.js` (`readSurface`) reads a few milliseconds' worth a frame and keeps them: it reads
  again only when the area is moved, turned, resized or smoothed differently, or the ground under
  it changes (sharper tiles change the 7 × 7 plane). While it reads, the plane stands in (so an
  area being dragged lies on the plane and settles onto the smoothed ground once let go), or what
  was read before while it's where it was. What's fitted (`params.fit`, never saved) counts as a
  change only when it moves by more than about 2 cm anywhere (`sameFit`), so it doesn't refit in a
  loop. Areas saved with `follow` load onto the smoothed ground; the usual 10 m isn't saved.
- **Raising and lowering** (`src/raise.js`, `flatten.js` `raise` / `finished`): a selected area
  has an up-and-down arrow in its middle (`handles.js`); dragged up the screen it raises the whole
  design (pad, every graded shape, batters, surface, fence) live, down lowers it, in 0.05 m steps
  (0.01 m with Shift), and the label beside it says by how much and, for a graded area, the earth
  that comes to ("+0.75 m (cut 120 m³ / fill 340 m³)"). **PageUp / PageDown** raise or lower it
  0.25 m, 0.05 m with Shift, 1 m with Ctrl or Cmd (or Alt: some browsers keep Ctrl+PageUp for their
  tabs). The P panel has **raise / lower (m)** with − and + (0.25 m), **exact finished height** (a
  height as the panel's "up": metres above the site's origin) with its own number, − and +, and
  **Back to the ground's height**. The raise is kept relative to the ground's height the area snaps
  to (models.js `snap()`: `entry.groundUp`, then the kind's `snapLift`), so an area moved elsewhere
  keeps it; an exact height stays where it is wherever the area goes, the ground under it changing
  only its batters and earth moved. ±30 m at most. The batters meet, and the cut and fill are
  reckoned against, the ground's height, not the raised design (`terrain.js` `zone.plane` from
  `flatten.js` `liftNow`). A level pad raised shows its sides down to the ground (as deep as it's
  raised). Saved with the layout only when not 0 (`raise`), or `finished`; areas saved before load
  at the ground's height and save as before. Each change (a drag let go, a key, a field, a − or +,
  the exact-height box, Back to the ground's height) is one undo step: **Ctrl/Cmd+Z** undoes,
  **Ctrl/Cmd+Shift+Z** or **Ctrl+Y** redoes (`src/history.js`, in `sidebar.js`; while the library is
  open or something is selected). An area deleted and put back with the Undo toast is a new entry:
  its steps follow it there (the delete is a step itself, `sidebar.js` `deleteItems`, whose undo
  calls `history.replace`; the toast's Undo undoes that step, so Ctrl+Y deletes it again); a step
  whose area is gone for good says so rather than doing nothing. Opening another layout (a project, a share link)
  or clearing everything clears the steps (`layout.onReplace` → `history.clear`). The P panel's −
  and + keep the focus once clicked, but only a field being typed in is left alone by its refresh
  (`placement.js`), so the number still follows PageUp and undo meanwhile. With keep what's
  overhead, what's kept is measured from the raised floor.
- **Ground from the coarsest tiles is never used.** While the camera moves (and as tiles refine and
  fade) Google's globe-level tiles (a geometric error of kilometres) can be all a vertical line
  meets, or the first it meets; in North Vancouver they lie about 1,500 m above the ground. A graded
  area's smoothed ground was read a few milliseconds a frame without asking how coarse each reading
  was, after the plane through it had been read from fine tiles: one read while the camera moved
  took the globe's height, was kept as if as fine as the plane (`readSurface`), and nothing finer
  replaced it, so the pad, its batters (a brown tower) and everything on it went 1,500 m up for
  good. Now `flatten.js` `originalHeight` takes the finest tile along the line, readings from tiles
  coarser than `MAX_GROUND_ERROR` (300 m, `grade.js`) are left out of snapping (`models.js`), the
  plane, the smoothed ground and the earthworks' ground (`terrain.js` `sample`), a smoothed ground
  says how coarse the coarsest reading in it was (and is read again, every 5 s at most, while that's
  coarser than the plane), and one more than 50 m from the plane through the same ground is
  thrown away and read again.
- **The P panel** says how it's graded ("follows the ground, smoothed over 10 m: 4-11% down to the
  south-west", the least and most steep of its cells, leaving out the odd tenth at each end; "one
  slope from the ground: 6.8% down to the south-west" for the plane), with the
  **cut (bank)** and **fill (compacted)** in m³ against the bare ground, batters included; the
  resize label says it in a few words.
- **Claude (MCP):** `add_flatten_area` takes `grade` (`level`, `follow`, `plane`, `slope`,
  `ridge`, `valley`, `terraces`, `points`; `follow` if left out), `fall`, `toward`, `ridge_along`, `steps`,
  `smoothing` (follow), `max_grade` (follow and plane), `batter`, `raise` (m, −30 to 30) and
  `finished_height` (m as the editor's "up", instead of raise); numbers are clamped to what the
  editor offers, unknown words refused.
- **Tests:** `npm run test:grading-ui` (each grade's heights on a tilted stand-in ground; on a
  hillside that isn't a plane, 3% steepening to 15% and turning, with a hump, a shed and a tree,
  following the ground stays within 0.3 m of the bare ground where the best-fit plane is over 2 m
  out, the smoothing changes how closely it hugs, the steepest caps it, it saves and loads; the
  embankment and cut slope at the batter ratio, the earth moved, saving and loading, a pit's
  floor), `npm run test:grade-surface` (the smoothed ground in Node: a small smoothing on a large
  area still on a curved hillside, a crest, a dome and a road cut's rims followed as a valley is,
  and a shed, a car, a stand of trees and a 30 m building still left out), with
  `test:sets-flatten-ui`, `test:excavation-ui` and `test:build-mcp`. Raising and lowering (`test:grading-ui`): the arrow dragged up
  (0.05 m steps, its label, more fill and less cut), PageUp, Shift+PageDown, Ctrl+PageUp, each
  undone and redone, the P panel's number, − and +, + clicked for real (focused) still showing
  PageUp and undo and going on from there, an area deleted and put back with the toast's Undo still
  undoing its raises, another layout clearing the steps, an exact height that stays put when moved and
  goes back to a raise where it stood, Back to the ground's height, a raise kept when moved, saved
  and loaded (and one saved before at the ground's height, saving as before); every shape, a level
  floor and one keeping what's overhead shifted 1 m whole. And ground read from the coarsest tiles
  (1,500 m up) while a follow area reads its smoothed ground: it never goes up, and settles when
  the readings are right again.

## Joining existing structures into one solid (December 2026)

Existing work that's one mass on site (an old footing, the grade beams on it, a pedestal through
them) can be drawn as one solid, with no seams where the pieces meet, as Shapr3D's union does
(`src/join-design.js`, `src/join-solids.js`).

- **Join:** select two or more existing structures (Shift+click, or a box) and press **Join** in the
  edit bar. Each gets the same `joined` name (J1, J2...), saved with it. Once they're all in one join
  the button is **Separate**. Either is one step to undo.
- **What's drawn:** the union, in the first piece's colour and hatch: cut into bands at every level
  where a piece starts or stops, each band's outline the union of the pieces crossing it
  (`polygon-clipping`; pieces apart in a band stay apart), bands the same as the one under them
  merged, and only the real edges (where it steps in or out, its bottom and top, its upright
  corners). The pieces are still there, drawn invisibly (their outlines and caps too, after a move
  and with build mode off and on): they're what's clicked, selected, moved and changed, and the
  union follows within a quarter of a second. It's drawn after the ground, over gravel and CAD
  underlays as the pieces are. Where `polygon-clipping` can't make a band's union (it can throw on
  outlines a few degrees apart), the pieces in it are drawn side by side instead, and the joins
  already drawn stay until the new ones are made, so a structure never goes missing.
- **Nothing else changes:** each piece keeps its levels, its faces to cast against and dowel into,
  its demo and its takeoff, so what refers to it is as it was. A demo piece, and what's above a
  piece's cut, isn't joined: it's drawn red as before. A join with only one piece shown (the others
  hidden, or in another phase) is drawn as that piece alone.
- **Claude:** `edit_item` sets `joined` on an existing structure (null takes it out). Copied and
  pasted, a piece isn't joined (`pasted` drops `joined`).

## The tool bar: Select, Move, Push/Pull, Measure (December 2026)

A small bar down the left of the map, beside the library, while building (`src/tools.js`), the
Shapr3D way: one tool at a time, and only that tool's handles over what's selected
(`TOOL_HANDLES` in `src/handles.js`), so nothing moves by accident.
- **Select** (Esc): click to select, Shift+click for more, a box with Shift. No handles, and
  dragging an item moves nothing. Every visit starts here.
- **Move** (J): the east, north and up arrows and the turning ring (and a flatten area's raise
  arrow); dragging the item itself slides it, as before.
- **Push/Pull** (K): a click on an item picks the face under the pointer (selecting it first if it
  isn't), and then that face's arrow is all that shows: a side's orange arrow, a bottom's, or the
  top's push/pull arrow. With no face picked: the top's arrow, the corner and edge grips, a pit's
  depth, a row's or outline's points and pluses, and the lengths of its edges. Dragging the item
  moves nothing.
- **Measure** (M): the Measure tool; when it ends (Esc, its card's close, another tool), the bar goes
  back to the tool before it.
- Esc from Move or Push/Pull goes back to Select (and lets go of what's selected), unless it's
  putting back a drag, which is all it does then. K while walking is the next character, not
  Push/Pull. The number keys stay the view cube's views. The Controls panel lists only what the tool in use does.
- The selection toolbar over an item is icons only now, what each does in its tooltip; the edit bar
  along the bottom keeps clear of Plan and Below ground.
- `window.WD_TOOL = 'all'`, set before the page loads, starts on every handle at once, as before the
  tool bar: the older UI tests use it (`page.addInitScript`). **Test:** `npm run test:tools-ui`.

## Moving, push/pull arrows, faces and snapping (December 2026)

Shapr3D-style direct editing over one selected item (`src/handles.js`, `src/lift.js`; not over
several, not on a locked item, not in an elevation):
- **Move arrows** from the middle of its base: red east, green north, and blue up (a library item,
  or a kind with `lift`: footings, walls, columns, slabs and extruded pours; not a slab on grade,
  which can't go up or down). Each reaches out past
  the item's side (or top) and is hidden while seen end on (the up arrow in plan view). Dragging one
  moves the item along it only, following the pointer, in 0.05 m steps (0.005 m with Shift); the
  label says how far ("east 1.250 m", the bottom's EL for up).
- **Push/pull** (orange-ringed, on a pour's top): drag it up or down to set its height, its bottom
  kept (`lift.top`: a footing's depth, a wall's, column's or extruded pour's height, a slab's
  thickness, within the P panel's limits; not on an extruded pour of steps).
- **Up and down** on a pour sets its bottom at a level (`lift.bottom`: levelBy `level` and
  `bottom`, a slab's `soffit`; not a slab on grade); on a library item it leaves the ground (`snap`
  off) at its own height. A pour standing on something (levelBy `footing`: a column on its pad, a
  wall on its footing, a pour on existing work) isn't lifted off it, which would leave its dowels
  into it behind without a word: its arrow stays, and dragging it says what it stands on ("It
  stands on F1: move that, or set its bottom at a level in P").
- **Exact values:** while an arrow is held, type a number (`1.25`, `-0.3`, `1250 mm`, `1,250 mm`)
  and press **Enter**: it moves exactly that far (push/pull: that height) and lets go; **Esc** puts
  it back, and the tool stays. A click on an arrow opens a box by it to type the same; one it won't
  take is outlined red, with the reason under it. Each change is one undo step.
- **Faces** (`src/faces.js`): a click on the item already selected picks the face under the
  pointer, outlined in orange. A side (of an outline drawn by its points: extruded pours, slabs,
  flatten areas; or of a rectangle: pad footings, columns, laydown areas, pits) gets an orange arrow
  out of it: dragged, the side moves in or out along it, an outline's neighbouring sides kept on
  their lines (their corners slide along them), a rectangle's opposite side kept: as far as the kind
  lets it grow (a pad's 10 m), and a square or round column, whose sides are one size, grows both
  ways across from a push on its front or back. An outline whose edges would cross isn't taken,
  dragged or typed: the label (or the box) says "Edges can't cross", as do the slab's and the
  existing structure's (whose normalisers would otherwise swap it for their default square). A
  pour of steps (an extruded pour or existing structure with `steps`) keeps its outline, which its
  steps set: its sides say so and stay. A pour's top is the push/pull arrow; its bottom gets an
  arrow down that lowers or raises the bottom, its top kept, stopping where the pour would be deeper
  than it can be (a footing's 3 m). What stands on a pour or is set in it (`src/follow.js`) stays
  where it is when a side is pushed, though the pour's middle moves; moved or turned, they go with it.
- **Snapping:** a drag along any of these arrows snaps (within 8 px) to what's within 60 m: one of
  its corners (or the pushed face) lined up with another item's corner along the arrow, or, up and
  down, its bottom or top level with another's top or bottom (a pour's levels, else its box). What
  follows it (a column on a footing, anchor rods in a pour) moves with it, so isn't snapped to but
  by a side pushed. The label says "to P2" (or "P2 top"); hold **Alt** not to snap.
- **Tests:** `npm run test:lift`, `npm run test:faces` (faces, pushing them, snapping) and
  `npm run test:gizmo-ui`.

## Flatten areas: any shape, by its points

An area is a rectangle (width by length) or, shaped by its points, any simple polygon: a
triangle, an L, a wedge between two roads. Its P panel's **shape** turns a rectangle into **by
points (any shape)** (its four corners, to start) and back (**rectangle**: the box round its points,
and graded as new areas are if it was graded by its points). Picking the **by points** ground for a
rectangle does the same.

- **Handles** (`src/handles.js`, the pattern rows' lines use: `resize.points` / `withPoints`, with
  `resize.closed` joining the last point to the first): each corner is a dot to drag; each edge,
  the last one included, has a plus halfway along, which a click or a drag turns into a new point;
  a click on a dot picks it out (filled in) and **Delete** or **Backspace** takes it out (a
  double-click does too), never leaving fewer than three. A drag that would make two edges cross
  (or two corners meet) isn't taken: the point stays where it last was without crossing, and the
  label says "Edges can't cross"; a point whose taking out would cross edges stays, likewise.
  **Alt-drag** a dot up or down the screen to set its height (0.05 m steps, 0.01 m with Shift),
  which picks the **by points** ground. The middle (where it turns and its arrow is) is kept at the
  middle of the box round its points, so it still turns about its middle; moving (drag its body),
  turning, the raise arrow, PageUp / PageDown and copy and paste work as for a rectangle. Each
  change is one undo step (`sidebar.js` `onPress` / `onEnd`; a click on a plus is one too, as it
  now is for rows).
- **Dimensions** (`src/polygon-edit.js`, `resize.dimensions`): while it's selected, each edge's
  length is written beside it (`E1 16.00 m`), and a click on one types a length in (`7.25`, or
  `600 mm`; its end point moves along the edge, the rest stay). A picked point has a box with the angle inside the outline
  there and its exact east and north (from the site point) to type in, and the P panel has a
  **points** table with every value, a **+** to add a point mid-edge and a **×** to take one out.
  A point's height goes with it. Each change is one undo step; one that would cross the edges is
  refused with the reason. See [Dimensions](earthworks.md#dimensions) for the whole of it.
  An excavation by points cut **per side** also has a row under each point choosing how the edge
  from it is cut (sloped, stepped, a wall, slide rail or a trench box; `field.edges` in
  `placement.js`), each choice one undo step, kept in step as points are added or taken out (the
  handles and the table pass `{ inserted }` and `{ removed }` to `resize.withPoints`, and
  `polygon-edit.js` `spliceEdges` splits or joins the list). See
  [Shoring a shaped pit](earthworks.md#shoring-a-shaped-pit).
- **Heights** (P panel, **heights at its points (m)**): one text field per point, blank for none
  (the placeholder shows the height it takes from the others). Metres from the area's own height:
  the ground's height it snaps to (the plane fitted through the ground under it, as for every
  graded area) plus any raise, so the slopes move with it, and the raise arrow and an exact finished
  height shift them whole. Typing a height picks the **by points** ground; each is one undo step.
  ±50 m.
- **Saved** as `points`: `[ [ east, north ], [ east, north, height ], ... ]`, metres from its middle
  as if it faced north (as rows' points), to the centimetre, 3 to 50 of them; `width` and `length`
  are the box round them. A rectangle saves no `points`, so areas saved before load, look and save
  exactly as they did, with their corner and edge handles.
- **Everything follows the outline** (`grade.js` `areaOutline`): the shape Google's mesh is pressed
  onto (the polygon's triangles, cut into about 1.5 m cells when graded, `polygon.js`
  `gridTriangles`), the red volume, the surface (its top on the same cells, its sides along each
  edge), the fence (along each edge 0.3 m in, `polygon.js` `insetPolygon`, entrances one to an
  edge, the longest first), and the terrain (`terrain.js` `insideZone` / `clampZone` /
  `zoneEdges`): inside the polygon is the graded ground; outside, every node's batter runs out from
  the nearest point of the outline, so round a convex corner the batters wrap round it and round an
  inside corner (an L's) those from the two edges meet along the line halfway between them, the
  notch beyond the batters left as ground. A level one's floor, ring, faces and cut-away edge
  follow the polygon too. Every other grade works on a shaped area too, over the box round it
  (one slope falls across the box, a crown runs down its middle), taken at the nearest point of the
  outline outside it.
- **Claude (MCP):** `add_flatten_area` takes `points` (3 to 50 `{ east, north, up? }`, in order
  round it, metres east and north of the site point) instead of `east`, `north`, `width` and
  `length`; refused if edges cross, two corners meet, or it's over 2000 m across. With any `up` it's
  graded `points` unless another `grade` is given (`up`: m from the area's height). `get_project`
  lists such an area's `points` where they are on the site, with their `up`.
- **Tests:** `npm run test:flatten-points-ui` (a rectangle saved before still saves and resizes as
  it did; a triangle and an L graded through their points' heights: the ground at each point and
  across, walked on, batters round the outline and none in the L's notch, the earth reckoned, the
  fence round it, saved and loaded; the handles: a point dragged and undone, a drag across an edge
  not taken, a plus clicked, a point picked and deleted and undone, three points kept, Alt-drag
  setting a height; the P panel's shape and heights; copy and paste), `npm run test:grade-surface`
  (the TIN and the polygon helpers in Node) and `test:build-mcp` (points given, refused, listed and
  loaded in the editor). TEST_SCREENSHOTS=<folder> saves a triangle and an L.

## Flatten areas: walking on them, and keeping what's overhead

- **The floor is the ground.** `TileFlatteningPlugin` only ever presses Google's vertices *down*,
  and only vertices: a surfaced level pad snaps to the ground's median, so about half of it is
  built up over lower ground with nothing at its height to stand on, and Google's large triangles
  crossing its edge kept their slope inside it (a walker climbed them, up to 3.4 m above the pad).
  So a level area (and one too large to grade, over 300 m) now holds its floor in terrain chunks
  of its own over its rectangle (`terrain.js` `updateZone`, `zone.height`, made over the next
  frames by `ensureSoon`), as a graded one does: the floor is drawn, walked and driven on (the
  walker and the driver use the same colliders), and Google's mesh above it is hidden by the mask
  and passed through by `covers()`. With the stand-in ground too. No batters: a surfaced level pad
  still shows its deep sides where it's built up, as before. The gravel or asphalt itself is
  `noCollide` (3 cm above the floor). Over about 500 m square (`MAX_FLOOR_CHUNKS`) an area is only
  pressed down, as before. The ring of terrain nodes just outside the area (drawn with it) is read
  from above, so beside a tree or a roof it rose to that as a spike of earth off the edge; it's
  drawn no higher than the lowest ground outside the area within 3 m, nor than the ground within
  6 m rising at 30% from there (`EDGE_REACH`, `EDGE_SLOPE`: a conifer's crown is wider than 3 m),
  nor lower than the edge's floor (`terrain.js` `zoneLips` and `edgeGround`, as `lipHeights` does
  round a pit), so where the area is dug into a hillside the cut face still rises to the ground. A
  node read more than 2 m above that is marked standing (below), so the tree shows there; a small
  nub of earth can remain where the ground under a wide crown is guessed high.
- **Trees beside an area's edge** (`terrain.js` `edgeLips`). The ground round an area is read from
  above off Google's mesh, so beside a stand of trees it is the trees' crowns. The ring of nodes
  drawn just past what an area changes, and the drawn cells' outer corners past that, were at that
  height: on a treed hillside (a 60 × 40 m follow pad at east −1000, north 4250) they stood round
  the pad's back edges as brown faces of earth up to the crowns, 15 to 20 m high (the cells from the
  batter's foot up to them, in the cut colour). Now, round every area that holds its ground in
  chunks (graded or level): the ring round a graded area is drawn no higher than the bare ground its
  batters meet there (`chunk.bare`, from `composeGrading`) or the highest it changed within two
  nodes; any node there (a cut batter's included) whose ground as read is more than 2 m
  (`LIP_TALL`) above that is what stands there (`chunk.standing`): it is drawn at the ground,
  and Google's mesh over it isn't hidden (the mask and `covers()` leave it out), so the trees stand,
  their crowns' sides draped down to the pad's edge as Google made them, and walking bumps into
  them. (Google's mesh is a shell over the trees with nothing under a crown: cutting a crown off
  cleanly would leave a hole to the sky, so they're kept.) Small slivers of sky can still show
  where a crown hangs over a batter's foot. A fill embankment's nodes are never standing: raised,
  a pad's embankment buries the trees and sheds under it, hidden and walked on as earth (a 60 × 40 m
  follow pad raised 3 m showed crowns through its fill before).
- **Cut and fill sides** (`terrain.js` `sideClip`, the Show panel's **Cut & fill sides**). Round
  every level area holding its floor, the earth drawn with Google's tiles was the grid's cells from
  the last nodes inside it to the ring just outside and their outer corners: a brown band a metre
  or so wide, in steps (saw teeth) along an area at any heading but the grid's, round every pad,
  whether it was cut, filled or laid at the ground's height. A 5.5 × 85 m asphalt pad at heading
  53° on the North Vancouver waterfront example, its floor 0.6 to 0.9 m below Google's ground
  beside it (rails and ballast; rail cars along one side read 5 m up), had a saw-toothed brown
  band all along both sides. Now what's drawn ends exactly on the outline: each node holds how far
  inside the area it is (`chunk.clip`, negative outside), which the surface's shader reads across
  each triangle (cut away below 0) and the mask Google's mesh is hidden by reads between nodes
  (alpha). Both are affine across a side, so the edge is straight at any heading. The nodes inside
  within a cell's diagonal of the outline are moved onto it, so the floor reaches it. Where the
  ground drawn just outside (the ring, as `lipHeights` has it) is at least 1 m (`SIDE_MIN`)
  above or below the floor, a real cut or fill, a face is drawn on its own (`faceSamples`,
  `updateFaces`): sampled every 0.5 m round the outline, straight up along it from the floor to the
  ground (2 cm inside, behind a surfaced pad's own sides), each sample as high as the one within
  6 m of it whose ground is nearest the floor, so rail cars or trucks read as the ground don't
  stand up as humps along it. (Moving the ring's nodes onto the outline instead left the grid's
  triangles torn into teeth along a 3 m cut.)
  Nearer than 1 m the floor meets Google's ground at its edge with no face (Google's
  photogrammetry beside a pad is commonly half a metre or more off the ground). A graded area keeps
  its batters. The Show panel's **Cut & fill sides** (listed while an area holds its ground) hides
  every face and batter: only the floors are drawn, up to their outlines, with Google's ground
  beyond; remembered in this browser with the other layers. Tests: `test:sides-ui`.
- **How a cut looks** (pits, trenches, a flatten area's cuts and these faces; `createSurfaceMaterial`
  in `src/terrain.js`): the earth in a cut is drawn as freshly dug ground, not one flat brown. Each
  node carries how far below the ground as it was it lies (the `strata` attribute: whether it's the
  face of a cut, the rim's nodes included, and its depth below `h0`; a face's by depth below its
  top), and the shader draws soil layers by it: dark topsoil for the first 0.3 m, lighter, browner
  subsoil under it, then bands of about 0.8 m in shades of their own, their boundaries wavering
  with a smooth noise so they're never ruler-straight. The grain is sampled from above, the side or
  the front by the way the surface faces (triplanar), so a wall is grained as the floor is instead of
  streaked; steep walls carry faint grooves from a bucket's teeth running down them; the floor of a
  pit or trench is a little darker, damp. All from the one detail texture made in code (grain in
  red, the smooth noise in green, the tooth marks in blue), no images. Untouched ground, the blank
  site's grid and placed materials (stockpiles, gravel, a surfaced pad) look as they did, as does
  **Before**.
- **Drawn over the pad.** The surface is drawn after the ground without writing depth
  (`SURFACE_ORDER`), so anything drawn before it went under it. What's placed was already drawn
  after it (`PLACED_ORDER`); now the walking character (`player.js`), a repair crew, a truck's load
  and the plane's parachute are too (`src/draw-order.js`'s `drawnAfterGround`).
- **Keep what's overhead** (P panel, `keep`): *nothing* (flatten everything, as areas always did),
  *auto* (bridge decks, viaducts, canopies), or *everything above a height* (the old "flatten up
  to", now shown only with that choice; areas saved with a height load as that and save as before;
  picking it with no height sets 5 m). Auto is saved as `keep: 'auto'`.
- **How auto works** (`flatten.js`, Overheads): over the area (and 1 m round it), on a 1 m grid
  (coarser over big areas, 10,000 lines at most), Google's mesh *as it was* is read along vertical
  lines (a vertical ray crosses the same triangles before and after pressing, so heights and facing
  come from the plugin's saved original vertices): the lowest surface facing down (an underside)
  at least 2.5 m (`CLEARANCE`) above the floor, looked for upwards from there, means open space
  under it: kept from 0.3 m under it up. Pillars and gaps in a deck within 3 m are closed over;
  a line with something above the clearance but no underside there (a pillar) is kept whole, so
  pillars stand, as obstacles. Patches under 12 m² (a tree's crown) are flattened. The flattening
  (a subclass of the plugin with a per-vertex limit, `AreaFlatteningPlugin`) keeps the lowest of
  that within 2 m, so a deck's lumpy underside isn't dragged into spikes; the terrain's mask hides
  Google's mesh from the floor up to the underside (per node `ceiling`, now also on the ring of
  nodes just outside an auto area, where the ground read from above is the deck and is drawn at the
  floor instead; not round one kept above a height, whose ring is the ground beside it, as for one
  keeping nothing). Curtains (Google's photogrammetry hangs walls of smeared texture from a deck's
  edge to the ground) have their feet pressed and the rest hidden, and walking and driving pass
  through them; the deck above still stops a jump. It's read a few milliseconds a frame (a quarter
  of the frame when frames are slow), again 3 s after more tiles load while the camera is within
  300 m of it (`RESCAN_NEAR`; farther off the tiles over it are coarse or not loaded, and flying
  round the city kept it busy), and from scratch when the area moves; until read, everything above
  2.5 m is kept. A read again from coarser tiles than the last (their geometric error on average
  along its lines over 1.1 times the last's) or seeing Google's mesh along fewer than 90 % of the
  lines the last did doesn't replace it, so flying away and back no longer loses the decks (they
  were pressed or cut through for about 50 s after coming back).
- **On real tiles** (under the Georgia and Dunsmuir viaducts, a 30 × 60 m level area): flattening
  everything presses both decks onto the floor (as level areas did before; there was no way to
  keep a deck but a height limit, under which a curtain's part above the limit stays as a wall to
  the deck, and these decks' undersides vary from 4 to 9 m above the floor); with *auto* both decks
  and their pillars stay, the curtains are gone, and the walker walks in from outside under the
  deck on the floor. Read along vertical lines, the Granville Bridge's deck over Granville Island
  (27 m up) has its underside captured the same way. Flown 4.5 to 6 km away and back, what's kept
  under both stays as first read throughout. What's left: small shards of curtain above the
  underside line. A level gravel pad on the hillside at (-40, 785) has no node of its ring more
  than 2 m above the ground there (70 before); its uphill side, dug about 8 m into the hill, shows
  the cut face. A bare level area (surface none) holds and draws its floor too, so it shows that
  floor rather than Google's photo pressed flat.
- **Claude (MCP):** `add_flatten_area` takes `keep_overhead` (`off`, `auto`, `height`) and
  `keep_above` (m, 0.5 to 200, 5 to start, for `height`); unknown choices are refused.
- **Tests:** `test:grading-ui` (a level pad's and a bare level area's ground is their floor where
  it's built up over the slope; the character is drawn after the pad; a stand-in overpass, a deck
  with curtains to the ground marked as Google's mesh, over an auto area: kept from under its
  underside, Google's mesh hidden to there, a curtain covered and walked through, a jump stopped by
  the deck; not read again from 5 km away with the overpass gone, read again back over it with what
  was found standing, and again with it back; round a level area kept above a height, the ground
  0.5 and 0.75 m outside its uphill edge is the slope and nothing's hidden there up to its limit, and
  a tree's crown read at a node just outside it is drawn at the ground, and a crown 12 m wide beside
  it too (under 2 m above the ground, where 7.9 m before) and marked standing; an 8 m tree
  overhanging a follow area's edge on the hillside: no drawn earth there rises more than 1.5 m
  across a cell, where 8 m before, and the tree is marked standing, and with the area raised 3 m
  nothing under its embankment is standing (72 nodes were)), `test:build-mcp`.

## Selecting several, copy and paste

The editor selects more than one thing at a time (`src/sidebar.js`), and copies and pastes them
(`src/clipboard.js`), with undo and redo for what's done to them (`src/history.js`).

- **Selecting.** A click selects one; **Shift+click** (or Ctrl/Cmd+click) adds another or takes one
  out. **Shift+drag on the ground** (library open) selects everything whose footprint is in the box
  or crosses it (a row by its line, not the empty ground in its box); on touch or a trackpad,
  **Select** on the edit bar turns a plain drag into a box. **Ctrl/Cmd+A** selects everything shown
  (not what's hidden by hand or by the Show panel, nor what loads for everyone: models from
  `config.js` and items saved for everyone, which Shift+click can still add). **Esc** selects nothing.
- **Seen as selected:** each one outlined in amber, one ring round them all with the turn knob,
  and the toolbar over them saying **N items** with Rotate left/right, Copy, Duplicate, Edit, Lock,
  Hide and Delete. The **edit bar** along the bottom (while the library is open, or several are
  selected; `src/edit-bar.js`) says how many are selected, with Select, Copy, Cut, Paste, Duplicate,
  Lock (see [Locking things](#locking-things)), Undo and Redo for touch. It keeps between the
  library and the Show and Controls panels, or goes to the top (under the status, beside the P
  panel when that's open) where there's no room, and across the top on a phone.
- **Together:** dragging any of them moves them all, keeping where they are from each other, each
  settling on the ground where it lands (a flatten area with what stands on it moves with it, and
  they settle on the new ground). The knob, **R** / **Shift+R** and the toolbar turn them all about
  their middle (the mean of where they stand). **Delete** deletes them all, with one Undo. Hide
  hides them all. The **P panel** has them as one folder, **N items**: what they are ("2 Shipping
  container, 1 Flattened area"), the common actions, and, only when they're all the same kind (all
  flatten areas, all rows), that kind's numbers and choices, which change every one. Rows are moved
  and turned whole; nothing breaks one apart (a row saved for everyone never could be).
- **Copy, Cut, Paste, Duplicate:** **Ctrl/Cmd+C** copies what's selected (one or many), **X** cuts
  it, **V** pastes at the point on the ground under the pointer (from the edit bar, the middle of
  the view; with the library closed, walking round, it opens the library and pastes in the middle
  of the view), laid out as copied and facing as they did, each snapped to the ground there; pasting
  again where the last went puts the next 2 m east and 2 m south of it, so they don't stack.
  **Ctrl/Cmd+D** duplicates in place, 2 m east and south. Pasted and duplicated things are new
  items, saved with the layout like anything placed (never shared or from `config.js`), and come
  out selected.
- **The clipboard** is kept in localStorage (`world-drive-build.clipboard`, listed in the Privacy
  Policy's `BUILD_STORAGE`): the items as saved (`toConfig`) with each one's offset from their
  middle, nothing about the project or account. So copying in one project and pasting in another,
  another tab, or at another site works. It also goes on the system clipboard as JSON (the copy
  event, or `navigator.clipboard` from the buttons) where the browser allows it, and Ctrl/Cmd+V
  takes the system clipboard's when it's newer (copied in another browser).
- **Build Pro:** a free account (or signed out) can't paste or duplicate Pro items: they're left
  out, with a toast saying how many ("2 Pro items weren't pasted: they need Build Pro"); the rest
  are pasted. Pro is judged as picking a card is (`sidebar.isLocked`), by the item, a row's item or
  a kind's own card. Cutting is the same: Pro items stay where they are, the rest are cut, and the
  Undo toast says how many were left ("Cut 1 item (1 Pro item wasn't cut: they need Build Pro)"),
  since paste wouldn't put them back.
- **Keys are left alone** while typing in a field (search, the P panel, a dialog), while text on
  the page is selected (Ctrl+C copies that), while a dialog is open and while driving. **Ctrl/Cmd+V**
  works only while building (the library open), and **Ctrl/Cmd+Z / Y** only then or with something
  selected, so pressing them out of habit while just looking round doesn't change the plan.
- **Undo and redo** (**Ctrl/Cmd+Z**, **Shift+Ctrl/Cmd+Z** or **Ctrl+Y**, the edit bar, and the
  Undo toasts after Delete and Cut) cover moving (by dragging), turning (keys, knob, toolbar; R
  pressed again and again is one step), resizing with a handle, deleting, cutting, pasting and
  duplicating, each one step however many things it touched; up to 100 steps. Something deleted and
  put back is loaded again as a new entry, and steps before it follow it (`history.replace`).
  Hiding keeps its own Undo toast, and changes typed in the P panel, breaking a row apart and
  digging aren't steps. Undoing or redoing a move, turn or resize puts back only what that step
  changed (where it stands, its heading, the size dragged), so a later change in the P panel (a
  width, a material) stays. What's undone is selected again, unless it's hidden. Opening another
  layout in this one's place (a project from your account, a shared one: `layout.replace`, heard
  through `layout.onReplace`) clears the steps, and a step still loading items back then drops
  them, so nothing from the old layout lands in the new one.
- **Many selected:** each one's box is measured when it changes (models' `change`), not every
  frame, so a few hundred selected (Ctrl+A on a busy site) don't slow the editor.
- Saving, autosave, share links and the MCP server are unchanged: what's pasted or moved is saved
  as any placed item is.
- **Tests:** `npm run test:multiselect-ui` (Shift+click and box selecting, a row by its line,
  Ctrl+A leaving hidden things out; moving several keeps their offsets, turning keeps their
  distances from the middle, each one step to undo and redo; Delete and one Undo; copy and paste at
  the pointer, again beside it; pasting in another tab from localStorage; duplicate and cut; a free
  account's paste leaving Pro items out; keys in a field and with text selected left alone; undo
  cleared when another layout opens; undoing a move keeping a later P-panel width; undo not
  selecting a hidden item; Ctrl+V/Z doing nothing with the library closed; cutting Pro items on a
  free account leaving them; 80 selected not measured every frame, outlines following a turn).

## Locking things

Anything placed (library items, rows, the pieces of a set, flatten and laydown areas, excavations,
trenches, manholes, stockpiles, markups) can be locked, so it isn't moved or changed by accident (`src/sidebar.js`).
This is a different thing from a Pro item's padlock in the library, which is about picking new
ones on a free account (`sidebar.isLocked`); the editor's lock is `entry.locked`.

- **Locking:** **Ctrl/Cmd+L** locks what's selected, or unlocks it once every one of it is locked;
  so do **Lock** on the selection toolbar and on the edit bar (pressed, red and saying **Unlock**
  while it's all locked), the **Locked** tick box at the top of an item's P panel folder, and
  **Lock or unlock them** in the P panel's **N items**. Each is one step to undo and redo ("lock
  Shipping container (20 ft)", "unlock 3 items"), and a toast says what was done.
- **A locked thing** can still be clicked, Shift+clicked, boxed and Ctrl/Cmd+A'd, to see its
  settings, copy it or unlock it. Selected, it's outlined red instead of blue, it has no handles
  (turning, resizing, a pit's depth, a flatten area's raise arrow, a row's dots), and its toolbar has
  only **Edit**, **Unlock** and **Hide**. Dragging it, **R**, **Delete**, the P panel's Remove,
  **Ctrl/Cmd+X**, **PageUp/PageDown** (a flatten area) and changing a markup's words leave it as it
  is, with a toast ("Locked: unlock it to move it (Ctrl+L)"). It can't be driven (driving would move
  it): no Drive, and **V** passes it by. Its P panel fields and buttons are greyed out and can't be
  used or tabbed into (`inert`), all but **Locked** and **Copy config**; that goes for its
  settings (surface, colour, words) as well as its size and position. Hiding still works.
- **Several selected:** the locked ones are outlined red among the amber. Dragging, turning (keys,
  knob, toolbar) and deleting change the rest and leave the locked ones where they are, saying how
  many ("1 locked item stays where it is"; on the Undo toast, "Deleted 3 items (2 locked items
  weren't deleted)"); with all of them locked there are no handles and the toolbar is **Copy**,
  **Duplicate**, **Edit**, **Unlock** and **Hide**. Cut cuts the rest, as with Pro items. Changes
  to them all in the P panel's **N items** pass the locked ones by.
- **Copies aren't locked:** copying, pasting and duplicating a locked thing gives ordinary ones.
- **Show panel:** **Locked items (N)** with **Unlock all** (one step to undo) while anything is.
- **Not a locked layer:** a drawing layer (or a kind's row) locked in the Show panel is the other
  kind of lock: what's on it can't be selected at all (see Drawing layers below).
- **Saved** as `locked: true` on the item (`models.toConfig`), with the layout, the project, an
  export and a share link (which is read-only anyway); layouts and clipboards without it load
  unlocked, as before. A library item that's made differently now (`resolveItem`) keeps it.
- **Claude (MCP):** `get_project` says `locked: true` on locked items; `move_item` and
  `remove_items` refuse them ("Item 3 (Site office trailer) is locked in the editor; unlock it there
  first. Nothing was changed."), the whole call, so nothing else in it is removed either.
- **Tests:** `npm run test:lock-ui` (Ctrl+L, undo and redo; the red outline, no handles and the
  toolbar's buttons; dragging, R, Delete, Ctrl+X, PageUp and driving refused with their toasts; the
  P panel read-only and its Locked tick box; several with one locked moving, turning and deleting
  the rest; the edit bar's Lock and Unlock; copies unlocked; the Show panel's Unlock all; saved,
  reloaded, and an old config unlocked) and `npm run test:build-mcp` (`locked` in `get_project`,
  `move_item` and `remove_items` refused, then allowed once unlocked).

## Markups: dimensions, arrows, notes and drafting

Site markups as on a marked-up drawing (Bluebeam Revu, SketchUp), in `src/markups.js`. Each is a
placed kind (`markup`, `src/kinds.js`), so it's saved with the layout (and to the account),
selected, box-selected, moved, turned, copied and pasted, hidden, deleted and undone like any item.

- **Tools** (with the other tools at the top of the library): **Dimension**: click A, click B, then
  click where the dimension line goes; it's drawn offset sideways from the points, with end ticks,
  extension lines back to them and the distance on plan to a tenth of a metre ("24.6 m"). Where the
  third click goes picks the kind, as AutoCAD's DIMLINEAR does: within 30° of square off A to B it's
  **aligned** (along the two points, as always); above or below them it's **linear east-west** (only
  the east-west distance, its line running east-west with extension lines square to it); beside
  them, **linear north-south**. (Linear only where there's something that way to measure.) **Shift**
  on the second click squares it to north or east (whichever it's nearer). **Height** (or **Alt** on
  a dimension's second click): the difference in height between the two points ("2.6 m").
  **Arrow**: click what it points at (the arrowhead), then where its words go, and type them.
  **Note**: click a spot and type; red (hazard), amber (caution), blue (information), green or
  white. **Enter** puts it down (Shift+Enter for a new line), **Esc** cancels at any step. While a
  tool is in use the Controls panel says what the next click does (the sidebar's `custom` tool mode).
- **Points land** on what's under the pointer: the ground, or a placed item's surface, unless an
  object snap is in reach (a corner, a middle, a crossing...: see
  [Measuring and snapping](#measuring-and-snapping)). Points are kept to the millimetre (those saved
  before, to the centimetre, load and save as they were). A point put on (or snapped to) an item is
  pinned to it: the item is given an `id` (saved with it from then on; `models.js`), and
  the point follows it when it's moved or turned, here or after a reload; the markup's other points
  stay. Dragging the point's dot (or the markup) away from the item lets go of it. Pasted markups
  aren't pinned (`kinds.js` `pasted`), and a copy of an item gets no id.
- **Seen at any distance:** lines, ticks and arrowheads are drawn over everything at a fixed width
  in pixels; labels are HTML over the scene, the same size on screen. Invisible boxes sized to the
  screen each frame over the lines and labels make them clickable in build mode only (walking
  doesn't bump into them).
- **Changing them:** dots on a selected markup's points to drag (always as many: no pluses, none
  taken out; `resize.fixed` in `handles.js`); **double-click** a note or arrow (or **Text** on its
  toolbar) to change its words and colour; the P panel has the words, colour and a dimension's
  offset, **measures 8.0 m** (its figure, and *along the line*, *east-west* or *north-south*) and
  **ends** (*ticks*, architectural, or closed *arrows*). Adding one, changing its words, its measures
  or its ends, and dragging a point are each one step in the shared undo (`src/history.js`).
- **In plan view** a dimension's figure runs along its line, as on a drawing, read from the bottom
  or the right (never upside down: `edgeLabelPlacement` in `polygon-edit.js`); in 3D it faces the
  screen. Lengths are to a tenth of a metre (`formatLength` takes a finer precision, 0.01 or
  0.001 m, for a drawing setting to come).
- **Show panel:** a **Markups** row with how many, to hide them all.
- **Saved as** `{ kind: 'markup', name, east, north, up, heading, params }` with params `type`
  (`dimension`, `arrow`, `note`), `points` (`[ east, north, up ]` metres from its origin, which is the
  middle of the points on plan at the first one's height, or `up: null` to sit on the ground),
  `text`, `colour`, a dimension's `offset` (m left of A to B; for a linear one, m north or east of
  the points' middle) and `vertical` (a height), a linear dimension's `axis` (`'east'` measuring
  east-west, `'north'` north-south) and `ends: 'arrows'` (both only when set, so a dimension from
  before saves byte for byte as it was), and, when a point is pinned, `attach` (`[ { item: id, at:
  [ x, y, z ] } or null ]`, `at` in the item's own frame). Layouts without markups load as before.
  What a markup is (its params, saving, what a dimension measures) is `src/markup-design.js`, with
  no three.js, which the MCP server shares.
- **Claude (MCP):** `add_markup` takes `kind` (`dimension`, `arrow`, `note`), `points`
  (`{ east, north, up? }`: up for all or none), `text`, `colour`, `height` (a height dimension),
  `offset`, `measures` (`aligned`, the default, `east-west` or `north-south`) and `ends` (`ticks`, the
  default, or `arrows`), refuses what doesn't make sense (a note without words, points in the same
  place, a height without ups, `measures` or `ends` on an arrow or a note, a linear height, a
  north-south dimension of two points due east of each other) and returns the markup as stored.
  `get_project` lists markups (a dimension with what it `measures`, `"8.0 m"`, and, for a linear
  one, `linear: 'east-west'` or `'north-south'`, and `ends: 'arrows'` when it has them) and
  `remove_items` takes them away. There's no separate dimension tool: `add_markup` is it.
- **Tests:** `npm run test:markups` (Node: the params as kept and saved, linear dimensions, ends,
  a dimension from before saving byte for byte, the precision, where the third click puts the line),
  `npm run test:markups-ui` (each kind placed by clicking, the length label, Shift squaring, height
  by tool and by Alt, words typed and changed as one undo step with the camera still, the Show
  panel's row, save and reload, a point following a dragged item and back on Undo, copy and paste
  of several, delete, undo and redo, Esc at each step, layouts from before; linear dimensions,
  measures and its undo, arrowheads, the figure along the line in plan view; object snaps are
  turned off there, `localStorage` `twin.snaps` = `off`, so clicks land where it means them to), and
  `npm run test:build-mcp` (`add_markup`, good and bad, linear and with arrows, and the markups in
  the editor).

### Drafting: lines, polylines, arcs, circles and rectangles

Basic CAD drawing, as AutoCAD's LINE, PLINE, ARC (3 points), CIRCLE and RECTANG. They're markups
(params `type` `line`, `polyline`, `arc`, `circle`, `rectangle`), so everything above holds for
them: saved, selected, moved, copied, pasted, hidden, deleted and undone like items, their points
snapping and pinned to items, counted in the Show panel's **Markups** row and printed. What a
drafted shape is (its lines, its length and area, the arc through three points) is
`src/markup-design.js` (`draftedLines`, `measureDrafting`, `arcThrough`), shared with the MCP server
and the print sheets.

- **Tools** (after Note at the top of the library): **Line**: click one end, click the other.
  **Polyline**: click its points; **Enter**, a **double-click** or a click back on its first point
  (within 12 px: it shows closed before the click) finishes it, the last one closing it as a
  polygon; **Backspace** takes the last point off (at the first it starts again); **Esc** cancels
  it. **Arc**: click its start, a point on it, its end (three points in a line are refused, with a
  word why). **Circle**: click its centre, then a point on it. **Rectangle**: click a corner, then
  the opposite one; its sides run east-west and north-south (site north, as plan view's).
  **Shift** squares the next line of a line or polyline to north or east, as a dimension's. While
  drawing, the figure so far (a polyline's length, its area once closed, a rectangle's sides, a
  circle's radius) is on the shape and in the Controls panel's title. A typed length isn't taken
  (click, or snap to a point).
- **Looks:** white by default (any markup colour, or By layer), drawn over everything as the other
  markups at a fixed width in pixels: **thin**, **medium** (the default) or **thick**, **solid** or
  **dashed** (the dashes the same on screen at any distance). A circle is 72 straight pieces, an
  arc as many for its sweep.
- **P panel:** colour, **line weight**, **line style**, **closed (a polygon)** (a polyline of three
  points or more), **show its length** (*area* when closed, *sides* for a rectangle, *radius* for a
  circle: the figure written on it, off by default), and the readouts: length (a polyline's,
  round a closed one), area (closed polylines, rectangles, circles), sides and radius. Each change
  is one undo step.
- **Changing them:** dots on the points to drag (an arc's three, a circle's centre and its point on
  it, a rectangle's two corners). A polyline's dots are as a path's: pluses between them put a point
  in, a double-click on a dot takes it out (never below two), each one undo step; for an arc, circle,
  rectangle or closed polyline there's no path drawn between the dots (`resize.path(params)` false;
  `resize.fixed(params)` true for all but a polyline, `handles.js`).
- **Picking them:** by their lines, and a closed one (a rectangle, a circle, a polygon) by a click
  anywhere inside it too (`insideAt` in `src/markups.js`, `insideUnder` and `clickGround` in
  `src/sidebar.js`). What stands or lies in it goes first, except a picture underlay bigger than
  it; of one within another, the smaller. A drag inside one is still the ground's (a pan in plan
  view, a box with Shift), unless it's selected already and the tool is Move, which drags it.
  Push/Pull clicked inside one makes it a solid, as on its edge. A locked one is picked only by its
  lines, so a boundary round the whole site can be locked out of the way.
- **Snaps:** their lines are snapped to as an outline's (endpoints, midpoints, nearest, crossings;
  a closed polyline's last side too), an arc or circle as a curve, with a circle's or arc's centre
  and a rectangle's middle as spots (`markupSnapShapes`).
- **Print sheets:** drawn in their colour (white black on paper) at 0.18, 0.35 or 0.7 mm, dashed
  as on screen, with the figure when it's shown. Not in the takeoff (they're drawing, not work).
- **Saved as** a markup with params `type`, `points` (a line 2, a polyline 2 to 1000, an arc 3, a
  circle 2, a rectangle 2), `colour`, and only when set `weight` (`thin`, `thick`), `style:
  'dashed'`, `closed: true` (a polyline of three or more) and `label: true`; no `text`. Layouts
  without them load as before.
- **Claude (MCP):** `add_markup` takes `kind` `line`, `polyline`, `arc`, `circle` or `rectangle`
  with their `points` (the counts above), `closed`, `weight`, `style`, `label` and `colour`;
  it refuses points in the same place, an arc through three points in a line, a rectangle with no
  width or height, `closed` on anything but a polyline of three points or more, and the drafting
  params on a dimension, arrow or note. The answer says what was drawn ("a closed polyline of
  4 points, 32.0 m round, 60.0 m²"); `get_project` lists them with their `length`, `area`, `sides`
  or `radius`; `view_site` draws them.
- **Tests:** `npm run test:outline-pick-ui` (clicks inside them), `npm run test:drafting-ui` (each tool drawn by clicking, Backspace, Enter, the
  double-click and closing on the first point, the area, weight, style, label and closed in the
  P panel each undone, a point put in and taken out of a polyline, a three points in a line arc
  refused, plan view and 3D, Esc, the print sheet's drawing, copy and paste, delete and undo, save
  and reload) and `npm run test:build-mcp` (each kind by `add_markup`, the refusals, the figures in
  `get_project`, and the shapes as stored in the editor).

## Measuring and snapping

CAD drawing aids for the owner who draws in AutoCAD every day: a Measure tool that leaves nothing
behind, and object snaps for every point a markup or the Measure tool picks.

- **Measure** (**M**, or its card with the tools at the top of the library; `src/measure-tool.js`,
  the sums in `src/measure.js`): AutoCAD's MEASUREGEOM. Its card (top left, over the library, so it
  never covers what's being measured) has four ways, and opens in the way it was last used:
  - **Distance:** two clicks. The distance on plan, Δ east and Δ north, the bearing (degrees
    clockwise from north, and as a surveyor writes it: N 36°52′ E), and where both points have a
    height, the slope distance, Δ up and the grade (%).
  - **Path:** clicks along a line: each segment and the running total. **Backspace** takes the last
    point back; **Enter** or a double-click ends it.
  - **Area:** clicks round a shape: its area (m²) and perimeter. A click on the first point, or
    **Enter**, closes it; a shape whose sides cross is refused as an outline's is (`ERRORS` in
    `polygon-edit.js`).
  - **Offset:** click a line (a side of an item or a pit, a trench's path, a dimension), then a
    point: how far the point is off the line, square to it, with the foot of the square drawn and
    how far it is from each end (or past one).
  While picking, the figure so far shows beside the pointer (AutoCAD's dynamic input) and on the
  card, the pointer as the next point. **Copy** puts the figures on the clipboard as text; **Keep as
  dimension** makes them markups: a distance or an offset an aligned dimension, a path a chain of
  them, an area a note with its area and perimeter at its middle, all one undo step, pinned to the
  items their points snapped to. **Esc**, the card's ×, **M** again or another tool ends it, and
  nothing is saved unless kept.
- **Object snaps** (`src/snaps.js` does the sums, with no three.js; `src/snap-view.js` gathers what's
  placed and draws the markers): for Measure and every markup tool, a point picked within 12 px on
  screen (AutoCAD's aperture is 10) of one of these lands on it, and AutoCAD's yellow marker shows
  there before the click with a tooltip naming it ("Endpoint: Shipping container (20 ft)"). When two
  are in reach the first in this list wins:

  | Marker | AutoCAD's name | What |
  | --- | --- | --- |
  | □ | Endpoint | A corner of an item's box (its top), a laydown or flatten area, a pit's top of cut or its floor (at the floor's level, "Endpoint: Pit floor"); a point of an outline drawn by its points, a trench's path, a markup |
  | ✕ | Intersection | Where two sides or lines cross |
  | ○ | Centre | The middle of an item, a pit, an area, a stockpile |
  | △ | Midpoint | The middle of a side or a segment |
  | ⊥ | Perpendicular | The foot of a square from the last point picked to the side under the pointer |
  | ⧗ | Nearest | The nearest point on the side under the pointer |
  | + | Grid | In plan view or an elevation, with grid snap on: the grid's fine step |

- **Turning them on and off:** **F3** turns object snaps on and off (AutoCAD's OSNAP key), **F9** grid
  snap in plan view (its SNAP key; out of plan view there's no grid to snap to). On a Mac or a
  laptop whose F keys are media keys unless **Fn** is held, **N** and **Shift+N** do the same (in
  the editor). None does anything while typing. Both are also the magnet button over **Plan O** (yellow while snaps are
  on), with a menu of the kinds to tick each on or off. They're remembered in this browser
  (`localStorage` `twin.snaps`, `twin.snaps.grid`, `twin.snaps.off`). Holding **Ctrl** (**Cmd** on a
  Mac) while clicking ignores snaps for that click; **Shift** still squares a dimension's second
  point to north or east.
- **Pinned:** a point snapped to an item's corner is pinned to the item as a click on its surface
  is, so a dimension to a container's corner follows the container. Snapping only decides where a
  new click lands: nothing already placed changes.
- **Dragging a markup's dot** snaps too (to anything but that markup), to the centimetre as every
  handle's point is (`resize.snaps`, `handles.js` `setSnapPoint`); the dot lets go of an item it was
  pinned to, as a drag always has.
- **Tests:** `npm run test:snaps` (Node: corners and middles of a turned box, reach, priority,
  crossings, perpendiculars, nearest, grid, kinds off, centres, heights), `npm run test:measure`
  (Node: the four readings and the card's lines), `npm run test:snaps-ui` (in plan view a dimension
  from a container's corner to the middle of a pit's side measures exactly that; F3 and F9, Ctrl,
  F3 while typing, the menu, a reload; a layout from before saves the same) and
  `npm run test:measure-ui` (M; a distance between snapped corners, a path with Backspace and Enter,
  an area by four corners, an offset from a pit's side to a container's corner; Copy; Keep and one
  Ctrl+Z; Esc keeps nothing; in 3D; a layout from before saves the same).

## Sections anywhere

A section line (A-A) drawn anywhere across the site, and a 2D section drawing, to scale, of
everything it cuts: as a site engineer cuts a section through a drawing in AutoCAD.

- **Drawing one:** the **Section** tool (with the markup tools at the top of the library;
  `src/section-lines.js`): click **A**, click **B** (both snap as a markup's points do: F3, Ctrl to
  ignore), then click the side it looks toward. A `section` item is placed: a chain line (long dash,
  short dash, ISO 128's) heavier for its first and last eighth (AutoCAD's cutting-plane ends), an
  arm and arrow at each end pointing the way it looks, and its letter in a ring by each arrow, so it
  reads A-A. Each new one takes the next free letter: A to Z, then AA, AB... (`nextLetter`). It's
  shown in build mode only, and listed in the Show panel as **Sections**.
- **Like any item:** saved with the layout, moved, copied (a copy is the next letter), deleted,
  undone and locked; selected, a dot at each end drags it (snapping, to the millimetre). Its P panel
  has its **letter**, which way it **looks** (left or right of A → B), the **depth below** the
  deepest thing it cuts the drawing goes (2 m), its line (length, ends, compass point it looks to),
  what it **cuts**, and **Open section** (or double-click it).
- **The drawing** (`src/site-section-card.js`, from `src/site-section.js`): a card beside the
  library with the section drawn on paper in millimetres, at **H** 1:50, 1:100, 1:200, 1:500 or
  1:1000 (first the largest that keeps it within 380 mm, about an A3 sheet's drawing area) and a
  vertical exaggeration **V** of 1, 2, 5 or 10 (the title says "1:200, V 1:100 (2:1)"). At **100 %**
  a millimetre on paper is a millimetre on the screen; **+**, **−** and **Fit** zoom, it pans by
  dragging, and Ctrl and the wheel zoom. The scale and exaggeration are remembered in this browser
  (`localStorage` `twin.siteSection`). Chainage runs from A (0+000) on the left to B. It's drawn
  again as anything it cuts changes. What's drawn:

  | What | How | From |
  | --- | --- | --- |
  | Ground before | thin dashed line | the map's ground (`terrain.groundAt`, else `models.originalHeight`) |
  | Ground after | solid line; dug hatched between, piled stippled | the earthworks surface (`terrain.heightAt`) |
  | Pits | square to the pit (within 0.5° of its u or v), the pit's own section (`sectionDrawing`) moved along; at any other angle cut on the slant (`obliqueCut`): the design surface exactly, walls as thick as they are over the cosine off square, struts, rakers, braces and tendons as sections (circles, ellipses on the slant) where they cross it, members within 0.5 m of it seen whole, king posts, walers, the tiebacks' bond and free length, the no-dig zone | `excavation-section-drawing.js` |
  | Trenches | where the line crosses the path: the cut (floor width and side slopes), the bedding, the pipe a circle at its invert (an ellipse its width over the sine of the angle, at most 5:1, said so when nearly along), a duct bank a box, the shoring's panels; "12 in PVC SDR 35, IE 12.45" | `trench-design.js` |
  | Manholes | the structure from base to rim, its inside hollow, rim and invert | `manhole-design.js` |
  | Items | their box from base to top where the line crosses it, named | the item's footprint |
  | Stockpiles | in the ground after, named in what it cuts | `terrain.pileAt` |
  | Concrete | each pour and existing structure where the line crosses its outline (any shape: an L's notch is out), from its bottom to its top: new concrete stippled, existing hatched grey, demo hatched red; "E1 (existing) · top EL 101.018" over it, its bottom ("u/s" new, "bot" existing) beside it, on its right, or its left or under it where that would land on something else cut | `concrete.js` `designOf`, `existing.js` |
  | Dowels | a pour's dowels (`rebar.dowels`) where the line passes within half their spacing (at least 50 mm, at most 0.5 m): each bar a line, its embed (into the existing or the pour below) drawn heavier, dashed red where it's epoxied, a dot where the line is square across it; one label for the group, "25M dowels @350, 250 embed, epoxied into EX-GB-SOUTH" | `section-sources.js` `dowelSources`, from `rebar.js` |
  | Anchor rods | an embed whose plate the line crosses, or whose rods it passes within 50 mm: each rod a line from its embed's bottom to its projection and the nut's allowance, a nut tick at its top (and at its bottom, cast in), the base plate a thick black bar on the grout, the grout a thin hatched layer 50 mm wider each side; "AR1: 4 3/4" rods, 300 embed, 150 proj, PL 25" and "grout 25" | `section-sources.js` `embedSource`, from `embed.js` |
  | Grout | a pour's or extrude's grout on its top (`grout.thickness`, not slabs), hatched, "grout 25" beside it | `concrete.js` |
  | Datums | a level every metre (0.5 m at 1:50, wider where they'd crowd) in the left margin with a faint line across (all to the same decimals: 101.0, 101.5), EL 0.00 (the site point) dash-dot, chainage ticks along the bottom (the first of 1, 2, 5, 10, 20... m giving at most ten). With the project's datum set ([concrete.md](concrete.md#the-datum)) the levels fall on round geodetic ELs and every level written (the margin, rims, inverts, the concrete's tops) is an EL; the note under it says the site point's EL | |

  Labels over what's cut (a pour's or an existing structure's tag, dowels, rods) are stacked
  (`staggerLabels` in `site-section.js`): each goes in the lowest row over its item clear of the
  labels already placed and the other items, and one moved off its item gets a thin leader line back
  to it, so two side by side (EX-GB-SOUTH under P1-W in B-B) no longer sit on each other. The sheet
  grows upward when they need the room. `view_section`'s PNG stacks them the same way.
  Under it: **SECTION A-A** and its scales, and a list of what it cuts in order along it, with
  their chainages. **Export SVG** saves the drawing black on white, to scale in millimetres
  (`section-A-A.svg`), for a drawing set. Numbers that aren't from a source are tool defaults: the
  0.5° square, 2 m below, the 5:1 stretch, the 0.25 m ground step (the length / 800 when longer).
- **Saved:** a section's config is `{ kind: 'section', name: 'Section A-A', east, north, up, heading,
  params: { points: [ [ e, n ], [ e, n ] ], label, looks, below } }`, its points from its origin
  as a markup's; `looks` and `below` only when they aren't 1 and 2 (`saveSection`), so old layouts
  (which have none) save byte for byte.
- **Claude:** `add_section` adds one from `a` to `b` (`{ east, north }`), `looks` `left` (the
  default) or `right` of A → B, `label` (else the next free letter) and `below`; its answer says
  which pours and existing structures it cuts. `get_project` lists each one ("Section A-A from (-10,
  5) to (30, 5), looking north", its length and its two points) and all of them under `sections`,
  `view_site` draws it as a red dashed line labelled A-A, and `remove_items` takes it away. It also
  takes `points: [ A, B ]` for `a` and `b`, and `depth` for `below`. `view_section` gives its drawing
  as a PNG (`worker/drive/section-view.js`, from site-section.js): to scale (`scale` 1:n, fitted by
  default; `vertical` exaggeration), level datums in EL down the left, chainages along the bottom,
  new concrete stippled, existing hatched grey, demo hatched red, cuts two-tone, tiers and chamfers as
  they are, labels with tops, cuts and VERIFY ON SITE. The server has no terrain: the ground is level
  at the site point (a blank site's slope), and only pours and existing structures are cut.
- **A planning aid:** the card says so; walls, supports, anchors and pipes are an engineer's to
  design.
- **Tests:** `npm run test:site-section` (Node: a pit cut along u is its own section across, at 45°
  its walls' bands are over cos 45° wide, struts crossed are circles at their levels, a line behind
  a tied-back wall crosses the tendons and the bond; a line square across a pit equals the pit's
  section moved along, and turned end for end run back; a stockpile's fill; a trench's pipe as a
  circle, an ellipse twice as wide at 30°, 5:1 stretched nearly along; a manhole; a container;
  datums; nothing crossed) and `npm run test:site-section-ui` (the owner's 20 × 30 × 8.5 m pit, a
  trench with a 12 in PVC, a manhole and a container: a section across all four is A, snapped to
  the pit's side; Open section lists them in order, draws the tiebacks, labels the pipe; 1:200 and
  V 2:1 give the viewBox they should; B dragged and Ctrl+Z; a second is B, deleted and undone;
  saved and back after a reload; a layout from before saves the same).

## Seeing below ground

The ground made see-through, to see what's under it: existing foundations, grade beams, footings
below grade, dowels and anchor rods, trenches, manholes, what's in a pit (`src/see-below.js`).

- **Switching it:** the **Below ground I** button at the bottom left (just right of **Plan O**; lit
  while it's on; a tap on a phone or tablet), **I** (not while typing in a field or with a dropdown
  focused, where the key is the field's: the button always works), or the **Solid ground** row's eye
  in the Show panel (its eye off is see below). The button, the row and I in the Controls are always
  there in Build, whatever's placed. It's remembered with the Show panel's other rows
  (`localStorage` `neptune-twin.layers`, already in `BUILD_STORAGE`): no new key. It works in plan
  view too.
- **What it does:** the ground's materials are drawn at 22 % and behind what's placed (transparent,
  not writing depth, both faces), so what's under them shows through: every Google tile loaded,
  shown or not (a tile as it loads, as it's shown again when the view swaps levels of detail, and the
  ones kept in the cache out of view, so a coarse tile coming back when you zoom out is see-through
  too), a blank site's ground or the stand-in, and the earthworks (looked over twice a second while
  it's on, for ground made since). Off, every material it changed is put back exactly as it was,
  cached tiles included. Each item reaching more than 0.1 m below the ground under its middle can be
  outlined in yellow over everything (**Shift+I**), so it's seen through the ground and through
  what's in front of it. The outlines are off unless asked for (December 2026: on a dig full of
  existing work they cluttered it more than they helped); they're still made, so Shift+I shows them
  at once. Where the ground isn't there to read yet (a project opening before Google's tiles are in),
  it's looked for again until it is, rather than taken as nothing below.
- **Getting down there:** flying, the camera passes through the ground to look up at the underside;
  the wheel zooms to what's under the cursor through the ground (to a buried footing, not the
  ground over it), and on past the surface; walking, the ground is still there to stand on. A click
  on the ground passes through it, so what's under it can be picked.
- **Fast:** switching changes the ground's materials once; the outlines are made from each item's
  own meshes (edges over 30°, a mesh of more than 60,000 vertices left out) only after what's placed
  changes, at most every 0.4 s, and only while it's on.
- **Plan view and print sheets** draw what's on the screen: they're as before unless it's on.
- **Map or blank site:** both. (**U** is different: it cuts Google's ground away over your own
  models.)
- **VERIFY ON SITE tags** (`src/verify-tags.js`) over existing work are drawn a fixed 16 px tall
  however near they are (never more than their 0.4 m), and where two would overlap on the screen
  only the nearer is shown, so a row of pedestals doesn't stack yellow over the work; they never
  take a click.
- **Tests:** `npm run test:build-ui` (a footing 1.5 m below grade on a blank site: hidden by the
  ground with it off, seen and outlined with it on, the button and row there before anything's
  buried; and a map site whose Google tiles are a stand-in tileset, `scripts/fake-google-tiles.mjs`:
  a coarse root tile and four finer ones, so tiles load, swap and come back from the cache: work
  placed before the map is in found once it is, every tile see-through with the button and solid
  again after, zoomed down to through the ground; the buried foundation's pixels compared off and
  on; screenshots `below-ground-*.png`), and `test-build-mcp-shapes` (a site built by the MCP:
  datum, existing foundation and grade beam below grade by EL, pedestals, one cut, an extrude on the
  foundation and rods; opened in the editor, seen below ground through the button, the VERIFY ON
  SITE tags apart and small).

## Drawing layers

Layers as AutoCAD has them, in the Show panel (`src/layers.js`, the state in `src/cad-layers.js`),
for drawing a job up: existing services on one layer, temporary works on another, turned off,
locked and coloured together.

- **By kind:** each row of things placed (Excavations, Trenches, Markups, Sections, each library
  category...) has its eye, as before, and now a **padlock**. A locked kind's things can't be
  selected at all. The eyes stay each viewer's own (remembered in the browser); the padlocks are
  part of the project.
- **Your layers:** **+ Layer** (in the Show panel's header) adds "Layer 1", "Layer 2"..., each in
  the next colour, and makes it current if none is. Under the rows by kind, each has a **current**
  dot (new markups, dimensions, sections, Measure's Keep and items placed go on it; click again for
  none), an **eye**, its **name** (double-click to rename; a name another layer has gets a number),
  how much is on it, its **colour**, a **padlock** and a **delete** (what was on it goes back to no
  layer; one step to undo, and Undo brings the layer and what was on it back).
- **Putting things on one:** the P panel's **layer** dropdown under **Locked** (shown once the
  project has a layer), or for several selected the **N items** folder's: one step to undo. Copies
  keep their layer, but nothing is pasted onto a locked one: a copy from one goes on no layer.
- **Off:** what's on it isn't drawn, clicked or bumped into, as with the eyes by kind; a thing shows
  only while both its kind's row and its layer are on. Placing something on a layer that's off
  turns it on again, as the eyes by kind do.
- **Locked layer, or locked kind, versus a locked item:** a locked *item* (Ctrl+L, above) can still
  be selected, to see its settings, copy it or unlock it. What's on a locked *layer* can't be picked
  at all: a click looks through it (to what's under it), a box and Ctrl/Cmd+A pass it by, and
  what was selected on it is let go of when the layer locks. Markups and section lines on it are
  drawn greyed (60 %); models look as they are. The Locked items count is only about locked items.
- **Colour by layer:** a markup's colour can be **By layer** (AutoCAD's ByLayer; new markups drawn
  on a layer of your own start so), drawn in its layer's colour, white on no layer. Section lines on
  a layer take its colour; on none they're red as before. Markups with a colour of their own keep it.
- **A CAD drawing's layers** (an imported DXF, [below](#cad-drawings-dxf)) are listed under its name
  after yours, in a group that folds away, with an eye for them all; each has its eye, colour and
  padlock, but isn't current, renamed or deleted on its own, nor offered in the P panel's layer
  dropdown, and doesn't count towards the 100 layers of your own (a drawing brings up to 2000).
  Saved with `group: <its item id>`.
- **Drawing settings:** the select beside + Layer: what dimensions (and the Measure card) are
  written to, **0.1 m** (as before), **0.01 m** or **0.001 m**.
- **Saved** with the project: the layout extra `cadLayers` `{ layers: [ { id, name, colour, shown?,
  locked? } ], current, kindLocks: [ 'kind:excavation', 'category:Containers' ], precision }`, each
  key left out at its default and the extra left out altogether while there are no layers, kind
  locks or precision; an item's `layer: 'l1'` only when it has one (an id that isn't in the list is
  no layer). So a layout from before saves byte for byte, and a share link shows the drawing as
  its author left it (a layer off is off for everyone who opens it).
- **Claude (MCP):** `get_project` lists `layers` (name, colour, `shown: false`, `locked`,
  `current`) and each item's `layer` by name; `move_item` and `remove_items` refuse what's on a
  locked layer, or in a row locked in the Show panel, by kind or by library category, worked out as
  the editor does (`cad-layers.js` `showRowOf`, from the catalogue): "Item 0 (Container) is on the
  locked layer Existing services; unlock it in the editor's Show panel first. Nothing was changed.",
  "Item 0 (Container) is in Containers, locked in the Show panel; ...".
- **Tests:** `npm run test:cad-layers` (Node: saved without defaults and the same after loading; no
  extra for none; off and locked by layer or kind; an unknown id is no layer; removing frees its
  items; colour by layer) and `npm run test:cad-layers-ui` (+ Layer renamed and current; two
  dimensions and a section on it; green, and a red note stays red; off and unclickable; locked:
  click, Ctrl+A and a box pass them by, a pasted copy on no layer, greyed, the Locked items count
  unaffected; a container put on it from the P panel and undone; deleted and undone; Excavations
  locked; 0.01 m precision; saved, reloaded and opened by another viewer; an old layout byte for
  byte), and `npm run test:build-mcp`.

## Phases

Construction phases, in the Show panel beside the layers (`src/layers.js`, the state in
`src/phases.js`), for showing a job as it's built: demolition, then the dig, then the pour, each
with only what's on site then.

- **The phases:** **+ Phase** (beside Before / After) adds "Phase 1", "Phase 2"..., up to 30, listed
  under your layers as **Phases**: each with a dot to show only it (again for all), its number, its
  **name** (double-click to rename; a name another phase has gets a number), how much is in it, **▲**
  and **▼** to move it earlier or later, and a **delete**.
- **Putting things in phases:** everything placed (items, excavations, trenches, stockpiles, flatten
  and laydown areas, markups, sections, underlays: whatever has a P panel) is in every phase until
  it's given **phases from** and **to** in its P panel (shown once the project has a phase), or for
  several selected the **N items** folder's: each dropdown one step to undo. **from** alone (to
  "last") is from that phase on, and stays so as phases are added after it; **to** alone (from
  "first") is up to it. A from picked after its to brings the to along (and the other way round).
  Copies keep their phases. Something new is in every phase, whichever is shown.
- **B steps through them:** Before, Phase 1, Phase 2 ... All (After), and round again;
  **Shift+B** steps back. The dropdown between Before and After picks one too. **Before** is as it
  always was (nothing flattened, dug, piled or placed); with no phases B is Before and After, as
  before. Showing a phase hides what isn't in it, as a layer off does (not drawn, clicked or bumped
  into), and the folded panel's badge and the status line say which. Something placed
  or given phases that isn't in the phase shown shows all of them again, so it doesn't vanish.
- **Earthworks:** an excavation, trench or stockpile not in the phase shown is out of the ground as
  well: not dug, nor piled (earthworks.js takes a hidden pit or pile out of the terrain, the same path
  a layer switched off takes), so the ground in Phase 1 is as it was where the Phase 2 pit goes.
  **Not yet:** a flatten area's flattening and grading. Its pad and outline are hidden in a phase
  it isn't in, but Google's mesh stays pressed flat and the ground graded in every phase (as with
  its layer off), since flatten.js and terrain.js shape the ground from every area there is; give
  the ground work its own phase knowing that.
- **Deleting a phase:** what was in it keeps the rest of its range: an end on it moves to the phase
  next to it inside the range, and something only in that phase goes to the phase that takes its
  place (the next, or the one before when it was last); with none left, everything is in every
  phase. One step to undo, which brings the phase and every range back.
- **Each viewer's:** which phase is shown is up to each viewer (remembered in this browser with the
  eyes, `localStorage` `neptune-twin.layers`'s `phase`, already in `BUILD_STORAGE`); the phases and
  each thing's are the project's.
- **Saved** with the project: the layout extra `phases` `[ { id: 'p1', name: 'Phase 1' } ]` in order,
  left out while there are none, and an item's `phases: { from: 'p1', to: 'p2' }` only when it has
  some (either end left out when it's open; an id that isn't in the list is an open end; from after
  to, after a reorder, is read the other way round). So a layout from before saves byte for byte.
- **Print sheets:** **One sheet per phase** on the Print card (once there are phases; the sheet's
  `byPhase: true`, saved only when ticked) prints that sheet once for each phase, each drawn with only
  what's in it (its picture and its outlines), "Site plan - Excavation" in the title block's drawing
  title, sheet n of m counting them all; the view goes back to what it was after.
- **Claude (MCP):** `set_phases` adds (`add: [ names ]`), renames (`rename: [ { phase, name } ]`) and
  removes (`remove: [ phases ]`) phases, by name or number (1 for the first), clamping as the editor
  does. `place_items`, `place_set`, `place_row`, every `add_` tool and `import_underlay` take
  `phases: { from, to }` (a name or number each, or one name or number for just that phase) for what
  they add; `move_item` takes `phases` to change an item's (null: every phase). `get_project` lists
  `phases` in order and each item's `phases: { from, to }` by name; `view_site` takes `phase` to draw
  only what's in it ("Only what's in Demolition (phase 1 of 2) is drawn.").
- **Tests:** `npm run test:phases` (Node: the list saved as it is and the same after loading; no
  extra for none; Phase n names unique, at most 30; reordering; who's in which phase, open ends, an
  unknown id, a reversed range; deleting clamps each range and frees all with the last; found by name
  or number; a phase's sheet title) and `npm run test:phases-ui` (+ Phase twice, renamed; the pit
  put in Excavation from its P panel, each dropdown undone; the container and a note in Phase 1 from
  the N items folder, one step; B through Before, Phase 1 (the pit neither drawn nor dug), Excavation
  (dug), All and Shift+B back; saved and the phase shown back after a reload; Phase 1 deleted and
  undone; reordered; Print's one sheet per phase read back as two titled pages; an old layout byte for
  byte), and `npm run test:build-mcp` (`set_phases`, things placed in phases, refusals, `get_project`,
  `move_item`, `view_site` of one phase, renamed and removed).

## CAD drawings (DXF)

An AutoCAD drawing laid over the site as an underlay, to plan over and trace (all of it in
[cad-import.md](cad-import.md); `src/dxf.js`, `src/cad-underlay-design.js`, `src/cad-underlays.js`).

- **Getting one:** the editor reads **DXF**: in AutoCAD **Save As > AutoCAD 2018 DXF** (ASCII; any
  version from R12 on), or convert with the free **ODA File Converter**. Bind xrefs and freeze what
  you don't need first. A **DWG** is converted to DXF by CloudConvert (or Autodesk) on the way in ("DWG drawings",
  below), once that's set up; until then it's refused with what to do, and that DWG import is coming.
- **Importing:** **Import** in the library takes a `.dxf` (or `.dwg`) as well as a layout, or drop it on the
  page. Its card: the file and its size, a **preview** in its layers' colours, its **units** (from
  `$INSUNITS`, else guessed by its size; changeable later), **where it goes** (its middle in the
  middle of the view; its coordinates as metres east and north of the site point, for a drawing
  surveyed from it; or a point of it on the site point), its **turn**, **draped on the ground** or
  **flat at a level**, and its **layers** with what's on each (untick to leave out) and the size
  it'll take. One step to undo.
- **On the site:** lines one pixel wide over the map and under what's placed, its text flat at its
  true height, draped on the ground under it or flat at its level; a click on a line selects it
  (anywhere else goes through). Draped, it follows the bare ground: the ground's read every 2 m (up
  to 112 × 112 points) and what stands on the map, up to about 60 m across (buildings, conveyors,
  stacks, tanks, trees), is taken away first (`src/bare-ground.js`), so its lines stay on the ground
  beside them in place of climbing them; hills, embankments and cuts are kept as read, and a blank
  site or plain terrain is as before. Its **P panel**: units, scale, base point, **Pick base point on
  the drawing**, **Base point to the site point**, **Zoom to the drawing**, **Replace drawing...**
  (a revision in its place, its layers' colours and states kept by name).
- **Its layers:** each DXF layer a drawing layer in a group under the drawing's name in the Show
  panel (fold, an eye for all), each with its eye, colour (the DXF's to start: true colour or ACI)
  and padlock (its lines not clicked; still snapped to). Off or frozen in the DXF, off here.
- **Snaps:** its vertices (endpoint), straight pieces' and arcs' middles, circles' and arcs' centres,
  crossings, nearest and perpendicular, named "Endpoint: plan · C-PIT", so pits, trenches and
  dimensions are traced straight over it.
- **Print sheets:** its lines and words as vectors in its layers' colours (white black).
- **Size:** kept to the room left in the project's 1 MB (750 kB at most): simplified to 2 mm, to the
  millimetre, packed; bigger drawings lose hatch outlines, then text, then detail, and say so; one
  that doesn't fit even then is refused, saying so.
- **Claude (MCP):** `import_underlay` takes a DXF's text, a PDF or a DWG (base64), or an https URL
  of any of them (a DWG converted as below); `get_project` describes it (`underlay`: file, units,
  base point, rotation, elevation, extents, layers with counts) and `view_site` draws its linework.
- **Tests:** `npm run test:dxf`, `npm run test:cad-underlay`, `npm run test:cad-underlay-ui`,
  `npm run test:bare-ground` (the bare ground, on made-up grids), and `test:snaps`,
  `test:build-mcp`; DWG import `test:dwg` and `test:dwg-ui`.

## DWG drawings

A `.dwg` (picked, dropped, Import, **Replace drawing...**, or Claude's `import_underlay`) is
converted to DXF on the server (`worker/drive/dwg.js`) by one of two providers:

- **CloudConvert** ([cloudconvert.com](https://cloudconvert.com), Lunaweb GmbH, Germany), whenever
  the secret `CLOUDCONVERT_API_KEY` is set, whatever else is;
- else **AutoCAD itself, in Autodesk's cloud** (Autodesk Platform Services' **Design Automation for
  AutoCAD**), when `APS_CLIENT_ID` and `APS_CLIENT_SECRET` are set (kept as the fallback);
- neither set, DWG import is off: the route answers 503 "DWG import isn't set up yet" and the editor
  says how to save the drawing as DXF instead.

The editor sends the file to `POST /build/app/api/dwg-to-dxf` and says **Converting site.dwg… this
can take up to a minute**; the DXF that comes back opens in the import card like any DXF (units,
layers, placement), and what's saved is the underlay made from it, never the DWG.

- **How CloudConvert's works (API v2):** `POST /jobs` with the key as a Bearer token and three
  tasks: `import/upload`, `convert` (`input_format` dwg, `output_format` dxf, its input the upload
  task) and `export/url`; the DWG posted to the upload task's `result.form` (its parameters, then
  the file, last); `GET /jobs/{id}` polled with backoff (1 s, growing to 8 s; at most 2 minutes and
  30 polls, within a Free Worker's 50 subrequests); the DXF fetched from the export task's
  `result.files[0].url`; then the job deleted (CloudConvert deletes its files after 24 hours
  anyway). The file is sent under a name made from its fingerprint, not the person's. More options
  for the convert task (such as a DXF version, if CloudConvert's DWG engine offers one) can be given
  as JSON in `CLOUDCONVERT_CONVERT_OPTIONS`; unset, CloudConvert's default DXF comes back.
- **How APS's works:** a 2-legged token (client credentials); a transient OSS bucket named from the
  client id (`wd-dwg-<id>`, Autodesk empties it after 24 hours); the DWG uploaded through OSS's
  signed S3 upload; an Activity (`WorldDriveDwgToDxf`, alias `live`) made once on the AutoCAD engine
  (`APS_DA_ENGINE`, AutoCAD 2025's `Autodesk.AutoCAD+25_0` by default), whose script runs
  `_.DXFOUT result.dxf _V 2018 16` then `_.QUIT` (no appbundle); a WorkItem polled with backoff for
  up to 3 minutes; the DXF fetched and both files deleted from OSS. A changed engine or script makes
  a new version of the Activity and moves the alias to it. (Model Derivative, APS's other
  converter, has no DXF output for a DWG, so it isn't used.)
- **Each file once:** the DXF is kept 30 days by the DWG's SHA-256, in D1 (`dwg_cache`, those that
  gzip under about 1.9 MB) or, with an R2 bucket bound as `DWG_CACHE`, any size (comments in
  `wrangler.drive.jsonc`). The same file again comes back at once, costs nothing and isn't counted.
- **Limits:** signed in only; 50 MB a DWG (and 60 MB for the DXF it becomes); a DWG's first bytes
  must be `AC10`; 4 a minute an account (`DWG_CONVERTS` rate limiter); `DWG_PER_ACCOUNT_DAILY` (20)
  new conversions an account a UTC day and `DWG_DAILY` (200) for everyone, counted in D1 (only
  today's rows are kept).
- **Errors:** too big, not a DWG, conversion failed (the failed task's message, trimmed, or the end
  of AutoCAD's report goes to the Worker's logs, never to the page), took too long, today's used up
  (ours, or CloudConvert's credits: a 402 or a credits error code), the provider busy (429), the key
  turned away (401/403), and not set up: each says so, and how to save it as DXF instead.
- **Privacy:** the drawing is sent to CloudConvert (or Autodesk) to be converted, without the
  person's name or account, and deleted there once it's done; the Privacy Policy names both as the
  processors a DWG may be sent to (`drive/site/legal.js`).

### Setting up DWG import with CloudConvert (the owner)

1. Make an account at **[cloudconvert.com](https://cloudconvert.com)** (Sign up; a free account
   will do to start).
2. **Dashboard → API → API Keys**
   ([cloudconvert.com/dashboard/api/v2/keys](https://cloudconvert.com/dashboard/api/v2/keys)) →
   **Create New API Key**. Name it "World Drive Build DWG import" and tick the scopes
   **task.read** and **task.write** (nothing else is needed). Create, and copy the key (it's long;
   it's shown in full only once).
3. Put it in Cloudflare: **Workers & Pages →** `world-drive` **→ Settings → Variables and Secrets →
   Add →** type **Secret**, name **`CLOUDCONVERT_API_KEY`**, paste the key as its value → **Deploy**.
   Or from this repo: `npx wrangler secret put CLOUDCONVERT_API_KEY -c wrangler.drive.jsonc`. That's
   all; from the next request on, DWGs go to CloudConvert, even if the APS secrets are set too.
   Delete the secret to fall back to APS (if set up) or switch DWG import off.
4. **Cost:** CloudConvert charges in conversion credits. A free account gets a small daily
   allowance of conversions; past it, conversions fail until the next day, and the editor says
   today's conversions are used up. For more, buy a credit package or a subscription on
   **[cloudconvert.com/pricing](https://cloudconvert.com/pricing)** (check there for the current
   free allowance and prices; a DWG to DXF conversion is usually one credit, more for a large or
   slow file). Our own caps (`DWG_PER_ACCOUNT_DAILY`, `DWG_DAILY`) and the cache bound how many are
   used.
5. **Check it:** in `/build/app/`, drop a small DWG on the library: it should say *Converting
   site.dwg… this can take up to a minute*, then open the import card. If not, the Worker's logs
   (`npx wrangler tail -c wrangler.drive.jsonc`) say what CloudConvert answered: a 401 means a wrong
   or deleted key, 403 a missing scope, 402 or `CREDITS_EXCEEDED` no credits left, and a failed
   job logs its task's code and message.

Locally: put `CLOUDCONVERT_API_KEY` in `.dev.vars.drive` (conversions use the account's credits
there too), or run `node scripts/fake-cloudconvert.mjs` (a stand-in, on port 7410) and set
`CLOUDCONVERT_BASE=http://127.0.0.1:7410/v2` with its made-up key.

### Setting up DWG import with Autodesk instead (the fallback)

Only used when there's no `CLOUDCONVERT_API_KEY`.

1. Sign in at **[aps.autodesk.com](https://aps.autodesk.com)** (any Autodesk account) → **My Apps**
   (Developer hub) → **Create application**. Name it "World Drive Build DWG import", type
   **Traditional Web App** (server-to-server). Under **APIs**, tick **Design Automation API** and
   **Data Management API** (OSS storage comes with it). No callback URL is needed (it never signs a
   person in); put `https://worlddrive.app/build/` if the form wants one. Save.
2. Copy the app's **Client ID** and **Client Secret** (show it, copy).
3. Add them to the drive Worker as secrets, from this repo:

   ```sh
   npx wrangler secret put APS_CLIENT_ID -c wrangler.drive.jsonc
   npx wrangler secret put APS_CLIENT_SECRET -c wrangler.drive.jsonc
   ```

   (paste each when asked), or in the **Cloudflare dashboard → Workers & Pages →** `world-drive`
   **→ Settings → Variables and Secrets → Add →** type **Secret**, each name and value → **Deploy**.
   That's all: the next DWG imported makes the bucket and the Activity itself. Remove either secret
   to switch it off again.
4. Optional settings (vars or secrets): `APS_DA_ENGINE` to use another AutoCAD engine (the ids are
   listed by `GET https://developer.api.autodesk.com/da/us-east/v3/engines` with a token);
   `APS_DA_NICKNAME` for a Design Automation nickname for the app (only settable before anything is
   made under it; unset, the client id is used); `DWG_PER_ACCOUNT_DAILY`, `DWG_DAILY`.
5. **Cost:** Design Automation is billed in **Flex tokens** for AutoCAD processing time (Autodesk
   charges by the processing hour; check the current rate on Autodesk's APS pricing page), and a
   small DWG takes a few seconds to a minute, so each conversion is a small fraction of a token. Buy
   Flex tokens for the Autodesk account the app belongs to (or use its trial allowance) before
   turning it on; with none left, conversions fail and the editor says so. Data Management's OSS
   storage used here is transient and tiny. The caps above bound the worst case:
   `DWG_DAILY` conversions a day of at most 3 minutes each.
6. **Check it:** as above. If it says it isn't working, the Worker's logs say which call APS
   refused: a 401 or 403 on the token means a wrong ID or secret, or an API not ticked; a failed
   WorkItem logs the end of AutoCAD's report.

Locally: put `APS_CLIENT_ID` and `APS_CLIENT_SECRET` in `.dev.vars.drive` (every conversion costs
Flex tokens there too), or run `node scripts/fake-aps.mjs` (a stand-in for APS, on port 7409) and
set `APS_BASE=http://127.0.0.1:7409` with its made-up id and secret.

## Images (PNG, JPEG, WebP)

A picture laid on the site as an underlay: a screenshot of a site plan, a scanned or photographed
drawing, a marked-up sketch, an aerial photo (`src/image-underlay-design.js`, plain data for Node
and the Worker; `src/image-underlays.js` draws it, its card, its P panel and calibrating).

- **Importing:** **Import** in the library takes a `.png`, `.jpg` / `.jpeg` or `.webp` (not HEIC:
  save it as JPEG first), or drop it on the page. Its card: the file and its pixels, a **preview**,
  and its **scale**, one of: **Width on the ground** (metres or feet; 100 m to start), **a scanned
  drawing** (its scale, `1:100` or `1/4" = 1'-0"`, and the dpi it was scanned at, read from the file
  where it says, else 300), or **Calibrate once it's placed**. Then its **turn**, **draped on the
  ground** or **flat at a level**, and its **opacity**. It goes in the middle of the view (plan view's
  middle; in 3D the ground at the middle of the screen). One step to undo.
- **Calibrating:** click two points on the image a known distance apart (a dimension, a grid, a
  building's side), type that distance (metres or feet): it's scaled about the first point so that
  stays where it is. Again any time from its P panel (**Calibrate: click two points, type the
  distance**); Esc stops. One step to undo.
- **On the site:** a flat picture over the ground and under what's placed (drawn over the terrain
  as a CAD drawing is, so it's never hidden in a hollow), draped on the bare ground under it (a
  grid of 2 m cells, up to 96 × 96, with buildings and structures on the map taken away as under a
  CAD drawing) or flat at its level. A click on it selects it; move and turn it as
  anything else, lock it (Ctrl+L), hide it with the **CAD underlays** layer in the Show panel,
  delete it; its corners snap. Its **P panel**: width on the ground and opacity (each undoable),
  the file, its size on the ground, the picture kept and how much ground a pixel covers,
  **Calibrate**, **Zoom to the image**, **Replace image...** (a newer one in its place, the same
  middle, turn and width).
- **Size:** kept inside the project (there's no separate file store: the project, its drawings and
  images are one record of up to 1 MB). The browser makes it smaller first: its longest side 4096 px
  at the most, re-encoded as WebP (PNG where the browser can't and it's transparent, else JPEG) at
  quality 0.82 down to 0.55, then fewer pixels, until it fits the room left in the project (the
  same room as a CAD drawing's, and 600 kB at the most). The card says what's kept: "Kept at 2,400 ×
  1,600 px (from 6,000 × 4,000) as WEBP, about 480 kB in the project (room for 600 kB). Made
  smaller to keep the project under 1 MB."
  One that can't be kept even at 256 px is refused, saying so.
- **Print sheets:** it's in the plan's picture as a picture (no outline or name over it).
- **Shared links:** a shared view opens the same project, image and all.
- **Saved:** as an item `{ kind: 'image-underlay', name, id, east, north, up (null: draped),
  heading, params: { file, image (a data: URL), px: [ w, h ], original: [ w, h ], width, opacity } }`.
- **Claude (MCP):** `import_underlay` takes `image` (a PNG, JPEG or WebP, base64) or an https `url`
  that turns out to be one, with `width` (metres on the ground, 100 to start), `opacity`,
  `placement` (`centre`, or `{ at: [ east, north ] }` for its middle), `rotation` and `level`. It's
  stored as sent (the server doesn't resize), so it has to fit the room the project has: a bigger
  one is refused saying how big it is and how much room there is. `get_project` lists it with
  `image`: its file, pixels, metres a pixel, size on the ground, middle, turn, level, extents and
  kB; `view_site` draws its
  outline, labelled "(image)".
- **Tests:** `npm run test:image-underlay` (Node: reading PNG, JPEG and WebP headers and their
  dpi, fitting the size, placing and calibrating, what's stored and what `get_project` says) and
  `npm run test:image-underlay-ui` (a browser: the card; imported in feet and seen on the screen,
  selected by a click, undone and redone; width and opacity undone; calibrated by two clicks; a scan
  at 1:100 and 200 dpi; saved and reloaded; deleted and undone; locked; a 3000 × 2000 photo made
  smaller to fit and refused with no room; on a print sheet). `test:build-mcp-shapes` imports a PNG
  by MCP.

## Print sheets

The plan at a true scale in a title block, with sections beside it, as a PDF to print, email or put
in a drawing set (`src/print-view.js`; the layout in `src/print-sheet.js`, the PDF in
`src/pdf-sheet.js`).

- **Opening it:** **Print** (beside the snap buttons over Plan O), or **Ctrl/Cmd+P** while the
  editor is open and nothing is being typed, which opens it instead of the browser's print dialog.
  It goes into plan view, and the sheet's **viewport** is drawn on the plan as a dashed yellow frame
  at the chosen scale: drag it to move what's on the sheet; drag its **knob** to turn the sheet
  (north stays up until it's turned, and a turned sheet's north arrow points the true way). A new
  sheet starts round everything placed (AutoCAD's zoom extents) at the largest scale that takes it
  all in; **Fit view** zooms the plan view to the frame.
- **The card:** **paper** (A3 420 × 297, A1 841 × 594, Arch D 36 × 24 in, Tabloid 11 × 17 in;
  landscape or portrait), **scale** (1:50, 1:100, 1:200, 1:500, 1:1000), how far it's **turned**,
  the title block's fields (project, drawing title, drawing number, revision, date (today), drawn,
  checked, notes), which **sections** go beside the plan, and a **preview** of the sheet as it'll
  print. **+ Sheet** adds another sheet set up as this one with the next drawing number (SK-101,
  SK-102...); **Remove** takes one out.
- **The sheet** (in millimetres, ISO's sheet layout): a frame 10 mm in from the edges (20 mm on the
  left of A1 and Arch D, ISO 5457's filing margin); along the bottom a strip with the **title block**
  in the right corner (180 mm wide, ISO 7200's fields: project, drawing title, drawing number, sheet
  n of m, revision, scale and paper, date, drawn, checked, notes, and the planning-aid note) and to
  its left the **north arrow**, the **scale bar** (a whole number of metres 50 to 100 mm long, in
  black and white blocks) with "SCALE 1:200 AT A3", and a key of your layers shown; above it the
  **plan** ("PLAN 1:200" in its corner) and, when there are sections, a column of them on the right
  (at least 180 mm wide). Line widths are ISO 128's, simplified: frame 0.7 mm, title block 0.5 and
  0.25, outlines 0.35, dimensions 0.25, section lines 0.5, grid 0.13.
- **Export PDF** downloads `<project> - <drawing number>.pdf`, every sheet a page. The frame, title
  block, grid (whole metres, 2 m apart at 1:100 and labelled every 10 m, E+10 and N-20 as the plan
  view's), scale bar, north arrow, markups and dimensions (ticks or arrows, the figure along the line, drafted lines in their weight and style,
  white ones black on paper), section lines (chain line, heavy ends, arrows and letters), and the
  outlines of what's placed (a pit's top of the cut and its floor dashed, a trench's or a row's line,
  everything else its footprint, a shaped pit's every loop; kinds named) are vectors in their
  layer's colour, as is an imported CAD drawing's linework and text (left out of the picture under
  them). The key lists your own layers, not a drawing's. Under them, the plan view is a picture (raster: the pits' walls, walers and
  what's placed as the 3D view draws them, so not measurable as lines), rendered at 200 dpi, camera
  straight down and orthographic to exactly the viewport's ground, tiled when it's bigger than the
  graphics card draws at once (markups and section lines are left out of the picture: they're the
  vectors). A sheet whose picture would be over 16 million pixels at 200 dpi (A1 or Arch D) is drawn
  at less, as iPad and iPhone Safari give a blank canvas past about 16.7 million; the status line
  says the dpi it came out at. Each section is its drawing (`sectionSvg`) at the sheet's scale, or
  the next that fits its room (1:250 between 1:200 and 1:500; "SCALE 1:500" under it, "NOT TO
  SCALE" if even 1:1000 doesn't): its lines and words are the PDF's own (vectors at their size, so
  they measure and select in a PDF viewer), over a 300 dpi picture of its fills (the soil's hatching,
  walls, walers, pipes), with "SECTION A-A" in words under it. On a sheet its words are kept apart
  (moved up or down, or along their dimension line; a note with nowhere to go left out), and at
  1:500 and smaller the secondary figures go: the spoil setback, adjacent-load line, and the
  tiebacks' no-dig, free and bond lengths, angle and cover (the section card has them). A point that
  isn't a number is never written into the PDF.
  What's hidden (a layer off, Before, a phase shown it isn't in) isn't on the sheet; **One sheet
  per phase** prints a sheet once for each phase ([Phases](#phases)). `pdf-lib` (MIT) is fetched only when
  someone exports.
- **Why not the browser's print:** its scale depends on the browser's margins and "fit to page", so
  1:100 wouldn't be 1:100; a PDF made by the app measures true on every machine: 10 m at 1:100 is
  100 mm (283.46 pt) on the page.
- **Saved** with the project as the layout extra `sheets`: `[ { paper, landscape, scale, centre:
  [ e, n ], turn, title: { project, drawing, number, drawnBy, checkedBy, date, revision, notes },
  sections: [ 'A' ] } ]`, left out until a sheet is changed, so layouts from before save byte for
  byte.
- **Tests:** `npm run test:print-sheet` (Node: A3 at 1:100 and its viewport in metres, 10 m east
  100 mm right; A1's binding margin; Arch D and Tabloid exactly; the scale bar; a sheet turned 30°
  and its north arrow; the grid; clipping; sections fitted at the next scale; a two-page PDF read
  back with pdf-lib: A3's 1190.55 × 841.89 pt, the title block's words, grid lines 10 m apart
  283.46 pt apart from its own drawing operators) and `npm run test:print-sheet-ui` (Print opens the
  card in plan view; A3 1:200 with the title typed and the frame 0.2 m a millimetre on the plan;
  dragged; section A-A ticked; Export PDF read in Node: one A3 page, the title block's words, the
  plan and the section as images, SECTION A-A; + Sheet at A1 1:500 gives two pages; saved and back
  after a reload; Ctrl+P; an old layout byte for byte).

## How it's put together

- **Pages:** `npm run build:drive` builds the dashboard into `dist-drive/build/` and the app a
  second time with `--mode worlddrive` (`vite.drive.config.js`'s `buildApp`) into
  `dist-drive/build/app/`, with the library and the walking workers copied in. `src/product.js`
  holds everything that differs in that mode.
- **The view cube and elevations** (`src/view-cube.js`, the sums in `src/view-cube-design.js`): plan
  view (`src/plan-view.js`) is one of six orthographic views. `camera.userData.plan` carries the
  way it looks (`dir`, plan view's straight down) and how deep its rays reach (`reach`, an
  elevation's section), and `setFromView` casts each ray along it. In an elevation, the camera
  stands `halfHeight / tan( fov / 2 ) + 150` m back from the middle, looking level. Its near and far
  planes are that distance less and more the section. Snaps in an elevation (`snap-view.js`) work in
  the view's own terms, across and up the screen with the depth carried along, so `snaps.js`'s sums
  are the same as on plan.
- **Plan view** (`src/plan-view.js`, its numbers in `src/plan-grid.js`): the editor keeps one
  `PerspectiveCamera`, which every module holds (the sidebar, the handles, markups, the tiles, the
  player, the section view). In plan view its projection matrix is made orthographic (its own
  `updateProjectionMatrix` is replaced on the instance, so a resize keeps it so) and
  `camera.userData.plan` is set; `setFromView` (`src/view-ray.js`) then casts every ray straight
  down from the point on screen, and `worldPerPixel` there is the same everywhere. So picking,
  dragging, the handles, markups and the drawing tools work unchanged. The walk controller hands
  its keys and frames to plan view (`controls.plan`), the wheel goes to it (`zoom.js`), and a press
  on empty ground comes to it from the sidebar (`sidebar.onGroundPress`) to pan. The camera stands
  `halfHeight / tan( fov / 2 ) + 150` m over the ground in the middle, so the 3D tiles (which
  still reckon detail as for a perspective camera at that distance) load about the detail the view
  shows, and over a tall tower crane. Leaving puts back the camera, the controller's view and mode,
  the fog and the projection.
- **Server:** World Drive's Worker answers `/build/api/*` and `/build/app/api/*` (each page asks
  beside itself; `worker/drive/build.js`):
  config (plan, views, the Maps key), sign-in with World Drive's accounts, saved projects and share
  links (`build_layouts`, with each project's place), views counted in `build_views`
  (`worker/drive/migrations/0016_build.sql` and `0017_build_places.sql`, applied by the deploy).
- **Payments** (`worker/drive/billing.js`, `stripe-api.js`, `migrations/0020_build_billing.sql`;
  all of it only while `BUILD_SALES` is `on`, see "Buying is hidden" above): Build Pro is a Stripe subscription, monthly or yearly, one named person each (quantity 1, which
  the buyer can't change), no trial. `POST /build/api/billing/checkout { interval: 'month' | 'year' }`
  makes a Checkout Session for the signed-in account (its own Stripe customer, made once and kept
  in `accounts.stripe_customer`; Stripe Tax and tax ids on; the Terms to accept; the auto-renewal
  sentence by the button) and answers `{ url }`; an account with a subscription running is refused
  (409). `POST /build/api/billing/portal` opens Stripe's billing portal for that customer (cancel,
  switch monthly and yearly, change the card, invoices). Nothing is sold until the secret key, both
  price ids, Google sign-in and the webhook's secret are all set and look right: until then
  `premium.billing.enabled` is false and the page says Build Pro opens soon. The page never has a
  price of its own: `premium.billing` carries `monthly` and `annual` as shown
  (`BUILD_PRICE_LABEL_MONTHLY`, `BUILD_PRICE_LABEL_ANNUAL`).
- **The webhook** (`supporter.js`, shared with the Supporter Pass) records Build Pro's checkout as
  `pass = 'build'` (its metadata says so), which never counts as the Supporter Pass (and the pass
  never counts as Build Pro). It keeps each event's id (`stripe_events`: one already acted on is
  skipped, and what became of each is there to look at), each subscription's price, interval,
  period and cancelling (`subscriptions`: an older event never undoes a newer one), and each
  invoice paid or failed with its charge (`invoices`). The plan (`/build/api/home`, `me`, `config`)
  says `subscribed`, `status`, `interval`, `renewsAt`, `cancelAtPeriodEnd`, `pastDue` and
  `priceLabel`. A failed renewal keeps Pro while Stripe retries the card (`past_due`, and
  `pastDue: true` for the page to ask for a new card); `canceled` or `unpaid` ends it. Cancelling
  ends it at the end of the period paid for. **A refund in full or a chargeback ends Pro at once**,
  found through the charge's invoice, and the subscription is cancelled at Stripe so it isn't
  billed again (a partial refund changes nothing). A paid checkout that matches nothing sold (no
  Payment Link and no Build Pro metadata) is never taken for a lifetime Supporter Pass: it's kept
  as `unmatched` and counted as `build_webhook:unmatched` in `stats_daily`.
- **Comps:** the owner gives Build Pro without paying, for a while or for good, with
  `POST /api/admin/build/comp { account: <email, username or id>, reason?, until?: <ms>, remove?: true }`
  (admins only; `GET /api/admin/build/comps` lists them), kept in `build_comps`. `BUILD_EMAILS`
  still works too.
- **Company logo (Build Pro):** uploaded on the dashboard (redrawn there as a PNG of 512 px at
  most), kept in `build_logos` (`migrations/0019_build_logo.sql`), served to its owner's editor and
  their share links (`/build/api/logo`, `/build/api/shared/<token>/logo`). `src/logo.js` lays it on
  both long sides of every vehicle, machine, trailer, container and bin, cut from the model's outer
  surface (the flattest panel of each side, checked out to the logo's very edge); the Show panel's
  "Company logo" hides it.
  - **Background removal**, in the browser only (`src/logo-background.js`, no outside service): a
    picked logo opens in an editor on the dashboard's logo box, before and after on a checkerboard
    (or yellow or dark paint, to see its edge), with **Remove background** (on), **Tolerance**
    (0-120, 40 by default) and **Also clear enclosed areas of the same colour** (off). The
    background's colour is the dominant one round the image's edge (up to three close shades of it);
    from every edge pixel a flood fill takes what's within the tolerance of it, so white letters
    inside a logo stay unless "enclosed areas" is on; specks of a few pixels go too; the boundary is
    un-mixed from the background (alpha its share of the logo's colour nearby, the colour the logo's
    own) so no light fringe is left; then it's trimmed to the logo with 2 % padding. Nothing's done
    to an image whose edge is see-through already, or that has no one colour round its edge (a
    photo), and the editor says so. **Remove background** on a saved logo opens it in the same
    editor and saves over it; undoing that is uploading the original again. A save over 250 KB as a
    PNG goes as a WebP where the browser makes one, else smaller, under the server's 256 KB.
  - On the equipment it's drawn with its alpha: transparent, `alphaTest` 0.02, no depth write,
    pulled forward with polygon offset over the 2.5 cm lift (no z-fighting), no plate behind it; its
    see-through texels take the nearest visible pixel's colour (a saved PNG keeps none for them), so
    filtering and mip levels leave no dark or light ring. The same in the editor and on share links.
- **Claude (MCP), editing in place (`edit_item`, December 2026):** an item's settings changed where it
  is, keeping its index, id, phases, layer and what's set in it or stands on it (anchor rods, walls
  and columns), rather than `remove_items` and adding it again: pours (footings, walls, slabs,
  columns), extruded pours, existing structures, trenches, manholes, anchor rods and section lines
  (`EDITABLE` in `worker/drive/mcp.js`: each kind's own normaliser and saver, as the editor keeps
  them). With `index` alone it lists the item's settings by their saved (camelCase) names, defaults
  included; with `set: { name: value }` it changes those, clamped as the editor clamps them, the
  reply saying what each became and any it couldn't take as asked; `null` puts one back to its
  default; an unknown name is refused. Not a locked item. It takes what `get_project` gives:
  `points` (and `steps`) as `[u, v]` in the item's frame or `{ east, north }` on the site; links
  (`on`, `dowelInto`, a dowel set's `into`, `adjacent`) as an index, an id or a label; `bars` merged
  into what's there a level deep (`null` takes a part out; `face_size` / `face_spacing` too);
  `bulkheads` and rod `face` (`north`...) in words. What it can't keep is refused and nothing is
  changed, rather than swapped for a default: an outline that crosses itself, a trench of under two
  points, a label already used, a link to nothing, a face the host hasn't got, bars or dowels the
  normaliser would drop, tiers that overlap, chamfers that don't fit. Settings kept but not used
  (a `bottom` while `levelBy` isn't `level`) are said so; new stops and warnings (the add tools'
  checks, for it and what's linked to it) end the reply ("Checks now: ..."); new points or steps say
  that its faces, numbered round from its first point, may be other faces now. Tested in
  `scripts/test-build-mcp-concrete.mjs`.
- **Claude (MCP): checks, moves and removes (December 2026):** `get_project` gives each new pour,
  extruded pour and anchor rods' stops and warnings as `checks` (a dowel set that places nothing, a
  pour off its footing, steel under the minimum), its `rebar_kg` the takeoff's (epoxied dowels and
  bars on top counted), and anchor rods in a side face their `plate_middle`. `move_item` leaves what
  a locked follower carries where it is, saying so, and won't move rods set in a side face (moved
  on it with `edit_item` `along` / `below`). `remove_items` names what stood on or was dowelled into
  what went ("C1 stood on F1: on the ground under it now").
- **Claude (MCP):** `https://worlddrive.app/mcp` is an MCP server (`worker/drive/mcp.js`), Build Pro
  and the owner only. Claude finds it as a custom connector: it registers itself, the person signs
  in on worlddrive.app and allows it (`worker/drive/oauth.js`: OAuth 2.1 with PKCE, codes and tokens
  kept only as hashes, access an hour, refresh 30 days and replaced on use;
  `migrations/0018_build_mcp.sql`). Its tools find a site, make and read projects, search the
  library and sets (`build-catalog.json`, made by `npm run make-build-catalog` whenever the library
  changes), place items, sets and rows, add flatten and laydown areas, stockpiles (`add_stockpile`,
  covered in 6 mil poly with `poly: true` and `poly_colour`, `poly_weights`, `poly_roll`, stored as
  the editor saves them; [earthworks.md](earthworks.md#poly-sheeting)), trenches
  (`add_trench`: a pipe or duct bank along points, by depths or levels, joined to manholes by their
  index, its `sides` sloped, stepped, vertical or shored with a `box`, `hydraulic` shores (with
  `sheeting` none, plywood or finform behind the rails), `slide-rail` or `sheet-piles`, the reply
  giving the shoring on level ground and anything that stops it; [shoring.md](shoring.md#pipe-trenches);
  `get_project` says each trench's `sides`) and manholes (`add_manhole`: a manhole, catch basin, vault or handhole in its pit, its `sides`
  sloped, stepped, vertical or shored with a manhole `box`, `slide-rail` (`rail_posts` auto, corner
  or linear), `sheet-piles` on a waler frame or a `hydraulic` brace (`sheeting` plywood, finform or
  none), the reply giving the shoring on level ground and anything that stops it;
  [earthworks.md](earthworks.md#manholes), [shoring.md](shoring.md#manhole-pits); `get_project` says
  each manhole's `pit`, with `rail_posts` and `sheeting` where they apply), concrete pours
  (`add_concrete`: a `strip-footing`, `pad-footing`, `wall`, `slab` or `column` with its forms,
  shoring and `bars`, a wall or column `on` a footing's index, any but a slab `on` existing work,
  `status` new, existing or demo, `against_faces` / `against_item` the faces cast against existing
  work or the earth (a pad's or column's 1 front, 2 right, 3 back, 4 left), `top`, `dowels`,
  `grout` and `pour`, the reply giving the concrete to order, form contact (faces cast against and
  formed, with compass directions), the forms on level ground, the rebar by size, the dowels and
  their adhesive, grout and the checks; `add_concrete_batch` for several in one save, `add_embed`
  for anchor rods and `takeoff` for the project's quantities as JSON and CSV;
  [concrete.md](concrete.md#claude-add_concrete); `get_project` gives each pour's `element`,
  `label`, `status`, `size`, `volume`, `forms`, `stage`, `rebar_kg`, `points`, `against`, its levels
  where they're set and `on`, and `view_site` draws it light grey, existing darker, demo red),
  existing structures (`add_existing`: an outline or a rectangle between a bottom and a top, existing
  or demo; [concrete.md](concrete.md#existing-structures)), the project's datum (`set_datum`, or
  `create_project`'s `datum` or `datum_el`: every level argument X then takes X_el, a geodetic EL, and
  `get_project` gives each level's `_el` beside it; [concrete.md](concrete.md#the-datum)), section
  lines (`add_section`, and `view_section`'s picture), extruded pours and partial demo
  (`add_concrete` element `extrude`, `cut_existing`; [concrete.md](concrete.md#extruded-pours-steps-and-chamfers-srcextrude-shapejs-srcextrude-designjs)),
  CAD underlays (`import_underlay`, `list_layers`, `outline_from` / `path_from`;
  [cad-import.md](cad-import.md#claude-mcp)) and images (`import_underlay`'s `image`; [Images](#images-png-jpeg-webp)) and markups
  (`add_markup`: dimensions, aligned or linear, arrows, notes, and lines, polylines, arcs, circles and rectangles), construction
  phases (`set_phases`, and `phases` on what's added; [Phases](#phases)), move and remove things (not those locked in the
  editor), share a project and export its concrete as IFC (`export_ifc`: a link to the file, for an
  hour; [concrete.md](concrete.md#export-ifc-srcifc-exportjs-december-2026)); each answer has the editor link. `MCP_HOURLY` (default 300) caps an account's tool calls an hour.
  **Versions:** a tool naming `get_project` indexes takes the `version` they're from. A stale one
  still passes while every save since only appended (nothing removed, moved, edited or reordered,
  so the indexes hold): each change that only appends is logged in the layout's
  `extras.mcpAppends` (`{ v, from, n }`, the last 32), and any other change, or an editor save,
  breaks the chain, so a version from before it is refused as before. Saves are compare-and-swap
  on `updated_at` (D1); a change that loses the race is read and made again over the newer save (up
  to 12 times), so parallel appends (several `add_embed` calls on one version) all land. The
  dashboard's **Build with Claude** box shows the address and disconnects every connected app.
- **Claude looks at the site (`view_site`, `worker/drive/site-view.js`):** so Claude doesn't lay a
  site out blind, `view_site` answers with a picture (an MCP `image` block, a 768 × 768 JPEG) and
  words. The picture is Google's satellite imagery from straight above, north up, `size` metres
  across (150 by default, 20 to 2000) round the project's site point or a given `east`/`north`,
  with a grid every 1 to 1000 m (at most eight lines across) labelled along the top in metres east
  (`E+20`) and down the left in metres north (`N+20`) of the site point, the site point as a red
  cross, an arrow to north, and everything placed drawn on as its footprint (from its size in the
  library and its heading, as `get_project` has them) numbered with its `get_project` index:
  equipment yellow with a tick from its middle to its front, flatten areas cyan, laydown areas in
  their own colour with their label, stockpiles orange (a cone as wide as its volume makes it),
  markups in their colour (a dimension with its length, an arrow with its words, a note as a spot, drafted lines as drawn),
  a tower crane from its counter-jib to its jib's end. The words give the scale (m a pixel), the
  edges in metres east and north, the grid's step, what the colours are, the map views used, and
  Google's attribution. The server's instructions and the tool's description tell Claude to look
  before laying out and again after.
  - **Imagery:** the Map Tiles API's 2D tiles (`mapType` satellite, PNG): the same API, and the
    same key, as the editor's 3D map, so nothing new has to be turned on (checked against the real
    API: a session, the viewport's attribution, and z19 tiles over Vancouver, with the Maps key
    and no referrer). A session (`POST /v1/createSession`) is kept while it lasts (about two
    weeks); the viewport (`GET /tile/v1/viewport`) gives the copyright line and the most the
    imagery zooms there; the tiles (`GET /v1/2dtiles/z/x/y`) at the zoom nearest the picture's
    scale (a view is 9 to 36 of them, never more than 49) are laid together and resampled into the
    picture. Where Google has no tile at that zoom it tries the zooms below. Google's Static Maps
    API would draw a picture in one request, but it's another API to turn on for the key and it
    can't draw a labelled metre grid, so it isn't used.
  - **No canvas in a Worker,** and no packages: the tiles are decoded (inflated with the runtime's
    `DecompressionStream`), and the picture is drawn (lines with smoothed edges, translucent fills,
    DejaVu Sans Mono Bold at 12 px as a bitmap for the labels, each with a dark halo) and encoded as
    a baseline JPEG in plain JavaScript in `site-view.js`. A JPEG (quality 88, colour not
    subsampled so the labels stay sharp) is about 250 KB for a city block, five times smaller than
    the same picture as a PNG. Making one takes about a third of a second of CPU (a paid Worker's
    limit is 30 s).
  - **Google's terms:** "Google" and the imagery's copyright are drawn along the foot of the
    picture and repeated in the words. Tiles are kept in Cloudflare's cache a day (Google's own
    `Cache-Control: max-age=86400`), so a second look at a site fetches nothing from Google;
    `MAP_TILES_CACHE` `off` keeps none. Google's terms ask for its logo with 2D tiles: the picture
    has the word "Google" in white, not the logo image; if that's not enough, the logo
    (`google-maps-logo.svg`, already in the editor) would have to be drawn into the picture.
  - **What it costs and counts:** each look is one tool call (`MCP_HOURLY`) and one of the plan's
    map views this month (`BUILD_PRO_MONTHLY`, as the editor's 3D map; the owner's aren't
    counted), asked before Google is and counted only once the picture is made. Past them Claude
    is told the views are used up and carries on without it. Google bills 2D tiles per thousand
    (see Google's Map Tiles API usage and billing page): at most 49 tiles a look, and none for a
    cached one. The admin page's map views (and their cost estimate) count these looks with the
    editor's 3D ones.
  - **The key:** `GOOGLE_TILES_KEY` (a secret, optional) is a key for this alone, else the Maps key
    the editor is handed. The Worker sends the tile requests with `Referer:
    https://worlddrive.app/build/app/`, so a Maps key restricted to worlddrive.app's pages works;
    a key restricted to the Map Tiles API (an API restriction, not a referrer one) as
    `GOOGLE_TILES_KEY` is the tidier choice. With no key at all, `view_site` says there are no
    pictures; when Google turns the key away (403) it says the Map Tiles API has to be on for it.
- **Legal pages:** `/build/terms/`, `/build/privacy/` (with **Cookies and storage**, `#cookies`),
  `/build/refunds/`, `/build/acceptable-use/` and `/build/credits/` (every model in
  `public/library/CREDITS.md`), made by `drive/site/legal.js`'s `buildLegalPages` with the game's
  contact settings (`DRIVE_CONTACT_NAME`, `DRIVE_CONTACT_EMAIL`, `DRIVE_CONTACT_ADDRESS`,
  `DRIVE_CONTACT_PHONE`) and written into `dist-drive/build/` by `buildApp`; out of search
  (noindex), as the editor and the account page are (`/build/`, its guides and the equipment library are in search). Their prices (`BUILD_PRICES`) change with the Stripe prices
  and the price labels. The dashboard's footer and the editor (the foot of the library and of the
  help) link to them, and every Google sign-in button in Build has "By continuing you agree to the
  Terms and Privacy Policy" beside it: that line is the Terms' clickwrap, so keep it by any new
  sign-in button. Have a
  British Columbia lawyer read the Terms, Privacy Policy and Refunds once before Build Pro is sold.
- **Privacy and cookies: no banner, so no tracking.** Build sets one cookie, `__Host-wd_session`,
  strictly necessary for signing in, and keeps only the editor's own state in `localStorage`
  (listed in `legal.js`'s `BUILD_STORAGE`, and so in the Privacy Policy). Visits are counted with
  the cookieless Cloudflare Web Analytics beacon and server-side totals. The dashboard's fonts are
  its own (`src/build-home/fonts/`, SIL Open Font License), not Google Fonts, and Google's sign-in
  script loads only where there's a button to show. That's why there's no consent banner. Adding
  Google Analytics, Tag Manager, Google Ads or AdSense, Meta or LinkedIn pixels, Hotjar, Clarity or
  any session replay to Build needs a consent tool first (Consent Mode v2, and a Google-certified
  TCF CMP for ads in the EEA, the UK and Switzerland), and a new `localStorage` key has to be added
  to `BUILD_STORAGE`: `npm run test:build-legal` fails otherwise.
- **Tests:** `npm run test:build-account` (the account page's Worker routes, against a stand-in for
  Stripe's API, and the built page in a browser), `npm run test:build-worker` (the server, under wrangler dev),
  `npm run test:build-ui` (the built page in a browser against the Worker),
  `npm run test:logo-background` (the logo's background removal on images made in the test, the
  dashboard's editor saving a PNG with alpha, and an excavator wearing it) and `npm run test:logo-ui`,
  `npm run test:build-mcp` (connecting as Claude does, every tool, and the result in the editor;
  `view_site` against a stand-in for Google's Map Tiles API, its picture decoded and checked pixel
  by pixel, with `TEST_SCREENSHOTS=<dir>` keeping it as `view-site.jpg`),
  `npm run test:build-admin` (the admin numbers from seeded rows, and the Build tab) and
  `npm run test:build-legal` (the legal pages, the cookie and storage list against the code, and no
  tracking in anything built for Build).
- **The account page** (`GET /build/api/account`: connected apps, share links, payments and usage,
  beside `/build/api/me`'s plan). Signing in is changed through World Drive's own `/api/account/*`
  (`logins.js`), as the game's account panel does, with the same fresh proof (the password, or
  Google's button for the account's own Google account). Buying goes to Stripe's checkout and
  managing to its billing portal; back from checkout the page asks until Pro shows. Connected apps
  are cut off one at a time (`DELETE /build/api/connections/:client`) or all at once; share links
  are revoked one at a time or all. **Your data**: `GET /build/api/account/export`, a JSON file of
  everything kept about the account (projects with their layouts, logo, views and Claude's calls by
  month, payments, the World Drive game profile), never a password's hash or a token's. **Delete
  account**: `DELETE /build/api/account { password }` or `{ credential }` (fresh proof; the owner's
  accounts can't be). Any subscription still running, Build Pro's or the Supporter Pass's, is
  cancelled at Stripe first, now and without a refund; if Stripe can't be reached (or there's no
  secret key) nothing is deleted. Then, in one batch: the account's leaderboard players (scores,
  times, ghosts, achievements; the challenges' driver counts put right) and feature requests are
  deleted, its purchases kept for the tax record with no account or email on them, and the account
  itself deleted, which cascades to its sessions, username, keys, projects, views, logo, comps and
  Claude's tokens; subscriptions and invoices keep only Stripe's ids and amounts. The page says
  plainly that the World Drive game profile goes too. The editor remembers its open project by the
  account's id, never its email (`src/cloud.js`; one remembered by email before still opens).
- **The owner's numbers** (`worker/drive/build-stats.js`, the **Build** tab of `/admin.html`, or
  `/admin.html#build`): `GET /api/admin/build?days=N` (admins only, as the rest of the admin page).
  The Worker counts Build's own events a day in `stats_daily` under metrics named `build_...`:
  visits by page (`build_visit`: `dashboard`, `editor`, `share`) and UTC hour, the dashboard's
  referring site by host only (`build_ref`, sent once by the page as `?ref=`), sign-ins and accounts
  made on Build, projects created and shared, checkouts started by interval, and 3D map views turned
  away. Never an address, an account or anything else that's someone's. The tab adds what Build's
  tables say of each day: new accounts, 3D map views by plan with an estimate of Google's bill
  (`BUILD_VIEW_COST_USD` each, US$0.006 if unset), MCP calls, logos, and **Build Pro's money from
  its own subscriptions and invoices only**: active, past due, set to end and ended subscriptions,
  MRR (each price brought to a month), new subscriptions, renewals, revenue, refunds and
  chargebacks. It also shows the latest Stripe events. `GET /api/admin/build/customer?q=<email,
  username or id>` looks one account up (plan, comp, this month's views, projects, subscription,
  invoices) for the tab's **Comp** and **Remove comp** buttons. The game's own money tiles leave
  Build Pro's purchases out, and its counts leave out `build_...`. Indexes for these reads are in
  `migrations/0022_build_admin.sql`.
- **Web Analytics:** the dashboard and the editor load Cloudflare's cookieless Web Analytics beacon
  with World Drive's own token, only on worlddrive.app, as the game's page does. The editor's page
  (the twin's `index.html`) has the twin's beacon swapped for it at build time
  (`vite.drive.config.js`'s `withBuildBeacon`). Page views, countries and Core Web Vitals are in
  Cloudflare's dashboard; no cookie banner is needed, as nothing is kept in the browser for it.

## Address search

The start-a-project search and the **Site** button use World Drive's place search
([docs/world-drive.md](world-drive.md#search)). Out of the box it's OpenStreetMap's, which finds
towns, landmarks and streets but often only the street for an address like "453 W 12th Ave,
Vancouver" (the list then says **Street only**: pick it and move the site into place). With a
Google Geocoding key set, addresses are found to the building. To set it up:

1. **Google Cloud Console** (the project the Maps key is in, or another with billing on):
   *APIs & Services → Library* → **Geocoding API** → **Enable**.
2. *APIs & Services → Credentials → Create credentials → API key*. Name it "World Drive geocoding
   (server)".
3. Edit the key: **API restrictions → Restrict key → Geocoding API** only. Leave **Application
   restrictions** at *None*: it's used from Cloudflare's servers, whose addresses aren't fixed, so an
   IP restriction isn't possible on Workers, and a website restriction doesn't apply to server
   requests. That's why it's a key of its own, kept secret, never the Maps key (which is a browser
   key restricted to worlddrive.app and the Map Tiles API).
4. **Cloudflare dashboard → Workers & Pages →** the drive Worker (`world-drive`) **→ Settings →
   Variables and Secrets → Add** → type **Secret**, name `GOOGLE_GEOCODING_KEY`, the key as its value
   → **Deploy**. (Or `npx wrangler secret put GOOGLE_GEOCODING_KEY -c wrangler.drive.jsonc`.)
5. Optional: `GEOCODE_DAILY` (a var in `wrangler.drive.jsonc`, 300 now) is the most Google lookups a
   day from everyone together; past it, search is OpenStreetMap's until midnight UTC. Only searches
   with a number in them go to Google first (and others only when OpenStreetMap finds nothing), and
   answers are cached a day, so 300 goes a long way. `GEOCODE_PER_VISITOR` (30 now) is each
   visitor's share of them (an address, an IPv6 one by its /48, or a Build account through the
   Claude connector), so one script can't use up everyone's day.
6. **Cost.** The Geocoding API is billed per request beyond a free monthly allowance; the numbers
   change, so check Google's [Geocoding usage and billing](https://developers.google.com/maps/documentation/geocoding/usage-and-billing)
   page, and set a **budget alert** (*Billing → Budgets & alerts*) and, if you like, a quota cap
   (*APIs & Services → Geocoding API → Quotas*, requests per day) a little over `GEOCODE_DAILY`.
7. **Check it**: search "453 W 12th Ave, Vancouver" on `/build/`: the first result should be the
   building, with "Search powered by Google" under the list. If the Worker's logs say
   `Geocoding answered REQUEST_DENIED`, the API isn't enabled or the key's restriction doesn't
   include it.

Without the key nothing changes: search is OpenStreetMap's, with its second try for addresses.

## The owner's steps

Build works as soon as it's deployed: you (in `ADMIN_EMAILS`) have everything, and everyone else is
on the free plan. With `BUILD_SALES` unset (the default) buying is hidden altogether: nothing says
anything about prices or subscribing, and Pro is given with comps or `BUILD_EMAILS`. To sell Build
Pro, do every step below and then set `BUILD_SALES` to `on` (step 8); with it on but a step
missing, the pages say **Build Pro opens soon**. Nothing is sold until every step is done. Do it all in Stripe's **test mode** first (with a staging Worker, or locally),
then again in live mode.

1. **Business details.** *Settings → Business*: your name as a sole proprietor, the PO box as the
   business address, `support@worlddrive.app` as the support email. *Settings → Public details*:
   the Terms URL (`https://worlddrive.app/build/terms/`) and the privacy and refund pages; Checkout
   shows the Terms checkbox only once the Terms URL is set.
2. **Product and prices.** *Product catalogue → Add product*: "World Drive Build Pro", tax code
   *Software as a service (SaaS), business use*, with two **recurring** prices in **USD**: US$5
   **per month** and US$50 **per year**, tax behaviour *exclusive* (tax added on top). Copy both
   price ids (`price_...`). No trial; no quantity (Checkout fixes it at 1).
3. **Stripe Tax.** *Tax → Settings*: turn it on, set the origin address, and add a registration
   wherever you're registered (British Columbia/Canada to start). Checkout collects the buyer's
   address and, for businesses, their tax id.
4. **Restricted key.** *Developers → API keys → Create restricted key*, "World Drive Build":
   **Checkout Sessions: Write**, **Customers: Write**, **Customer portal: Write**,
   **Subscriptions: Write** (to cancel one that's refunded, charged back or left behind by a deleted
   account, and to check for one running before a checkout), **Invoices: Read** (to find a paid
   invoice's payment, which newer API versions leave out of webhooks), everything else None. Copy it (`rk_live_...`).
5. **Customer portal.** *Settings → Billing → Customer portal*: add a configuration for Build Pro
   (or edit the default): customers may **cancel at the end of the billing period** (with reasons),
   **switch plans** between the monthly and yearly prices (with proration), **update payment
   methods**, see **invoice history** and update billing address and tax id; **no quantity
   changes**. Copy its id (`bpc_...`) if it isn't the default.
6. **Emails and retries.** *Settings → Billing → Subscriptions and emails*: Smart Retries on, emails
   for failed payments and expiring cards on, and a subscription that's still unpaid after the
   retries **cancelled**. *Settings → Customer emails*: receipts for successful payments and refunds on.
7. **Webhook.** *Developers → Webhooks*: World Drive's existing endpoint
   (`https://worlddrive.app/api/stripe/webhook`) needs these events added to the ones it has:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`,
   `charge.dispute.created`, `charge.dispute.funds_withdrawn`, `charge.dispute.funds_reinstated`,
   `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`,
   `invoice.payment_action_required`. Its signing secret stays `STRIPE_WEBHOOK_SECRET`. Any API
   version works: on 2025-03-31.basil and later the Worker asks Stripe for each Build Pro invoice's
   payment (Invoices: Read), and if that fails the event is retried.
8. **Settings** (secrets with `npx wrangler secret put <NAME> -c wrangler.drive.jsonc`, the rest as
   `wrangler.drive.jsonc` vars or in the Worker's dashboard):
   - secret `STRIPE_SECRET_KEY`: the restricted key (a `rk_test_` one sells in test mode, and the
     webhook then takes test-mode events for Build Pro only)
   - `BUILD_PRICE_MONTHLY`, `BUILD_PRICE_ANNUAL`: the two price ids
   - `BUILD_PRICE_LABEL_MONTHLY`, `BUILD_PRICE_LABEL_ANNUAL`: the prices as the page shows them, if
     not `US$5/month` and `US$50/year` (change them with the prices, never one without the other)
   - `BUILD_SALES`: `on` to put Build Pro on sale (a commented line in `wrangler.drive.jsonc`'s
     vars, or the dashboard), **and** `BUILD_SALES=on` in the environment of the build that deploys
     (the shell or `.env`), so the Terms and Refunds are built with the prices and renewal terms;
     set or unset both together. Unset, buying stays hidden everywhere whatever else is set; setting
     it back to anything else (or removing it) hides buying again, and accounts with a Stripe
     customer can still open the billing portal to cancel.
   - optional: `BUILD_PORTAL_CONFIG` (the `bpc_...` id), `BUILD_EMAILS` (testers given Pro),
     `BUILD_FREE_MONTHLY`, `BUILD_PRO_MONTHLY`, `BUILD_FREE_DAILY`, `BUILD_LAYOUT_LIMIT`,
     `BUILD_VIEW_COST_USD` (Google's price for a 3D map view, for the admin page's estimate)
   - `BUILD_PAYMENT_LINK` and `BUILD_PRICE` aren't used any more. Leave `BUILD_PAYMENT_LINK_ID` set
     if an old Build Pro Payment Link ever sold anything (its checkouts are still recognised), and
     deactivate that link in Stripe.
9. **Try it.** With `BUILD_SALES` on, buy Build Pro with a real card in live mode, check the account page shows it and the
   portal opens, then refund it in the Dashboard and check Pro ends and the subscription is
   cancelled. Then it's on sale.

**Refunds** follow the policy on `/build/refunds/`: a full refund within 14 days of the first charge
on request; renewals only for billing errors, duplicates or where the law requires. Refund **in
full** in the Dashboard: that ends Pro and cancels the subscription by itself. To refund a
duplicate charge without ending Pro, refund it partially (or comp the account afterwards).
**Google sign-in:** nothing new. Build is on worlddrive.app, which the OAuth client allows.

## Connecting Claude

In Claude: *Settings → Connectors → Add custom connector*, name it "World Drive Build", URL
`https://worlddrive.app/mcp`. Claude opens a worlddrive.app page: sign in with Google and press
**Allow** (a free account is told it needs Build Pro). Then ask it, e.g. "lay out a staging area for
a 3-storey build at 453 W 12th Ave, Vancouver: site office, two 40 ft containers, fencing along the
lane, a gravel pad for trucks", and open the editor link it gives you. It looks at the site from
above first (`view_site`, a satellite picture with a metre grid) to see where the lane, the
buildings and the open ground are, and again afterwards to check what it placed; each look is one
of the month's map views.

Claude can cover a stockpile in 6 mil poly too: ask for "a 200 m³ sand pile under poly, held down
with tires" and `add_stockpile` gets `poly: true`, `poly_weights: 'tires'` (and `poly_colour`:
white, clear or black; `poly_roll`: 10x100, 20x100, 24x100, 32x100 or 40x100 ft). Its answer says
roughly how much poly that takes, on flat ground: its area, and the rolls its strips are cut from
(see [earthworks.md](earthworks.md#poly-sheeting)). Lining a pit with poly is done in the editor (there's no
excavation tool for Claude).
