# World Drive Build: Site check, and Vancouver through time

From the conversation on 2026-12-23. The owner picked traffic counts, ICBC's crash figures and old
aerial photos, and said to work through the list. Points marked **(call)** were settled here.

## Why

Someone bidding or planning a job wants to know a street before they go there: what's going on around
it, how busy it is, what used to be there. The public data exists, in a dozen places.

## What it is

- **Site check:** click a street or a lot in our Vancouver for one card of what's published about it.
- **Through time:** a slider of the City's aerial photos, 2006 to 2025, laid on our ground, and the
  1912 fire insurance map.
- The tender map and winner stats come after, on the same base.

## Order

1. Aerial photos and the time slider.
2. ICBC crashes: how many, by year, at an intersection or along a block.
3. Traffic counts.
4. Building permits, road work, property lines and easements, floodplain.
5. Past City contracts, then the tender map and stats.

Each can be released on its own.

## What's known about the sources

| What | Where | Licence | State |
|---|---|---|---|
| Aerial photos, 2006 | webtransfer.vancouver.ca, linked from the dataset's page | OGL Vancouver | MrSID and ECW only: needs a reader |
| 2008 to 2013 | the dataset pages | OGL Vancouver | format not checked |
| 2015, 2022, 2025, 7.5 cm | tile links are inside the dataset | OGL Vancouver | tile addresses and format not checked |
| 1912 map | webtransfer.vancouver.ca, one 1.07 GB zip (ECW), or TIFF tiles | OGL Vancouver | |
| Crashes | ICBC, listed in the BC Data Catalogue | ICBC's Open Data Licence: commercial use, credit "Contains information licensed under ICBC's Open Data Licence", no implied endorsement | licence read from a search extract; read the live page before release |
| Traffic counts | City datasets | OGL Vancouver | **old:** counter locations are 2004 to 2013 and hold no counts; intersection counts are a static set that links to them. Newer ones are only in the City's own map viewer |

## Rules

- **The City's download area.** opendata.vancouver.ca's robots.txt asks programs to stay out of `/api/`
  and the dataset downloads. No new automated downloads from there until the City says how it wants
  them done; files downloaded by hand are fine. `scripts/vancouver/fetch.sh` uses `/api/` today and
  waits for the same answer.
- Every figure shows its source and its years. A count from 2010 says 2010.
- Crashes are those reported to ICBC, not all crashes. ICBC puts mid-block ones at one point per block,
  and some have no place. The card says so, and never calls a street "dangerous".
- No names of people, in permits or anywhere else.
- Photos are cut into small tiles that load only when the slider is opened, so the map stays as quick
  as it is.

## Size **(call)**

7.5 cm photos of the whole city are far too big for the site. They're cut at about 30 cm for the
city. The size of one year is measured before the rest are made, and the years kept are chosen from
that.

## Left to settle

Where the photo tiles are kept: the site's own files if they're small enough, else a storage bucket,
which is a cost and the owner's decision.
