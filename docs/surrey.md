# World Drive Build's own Surrey

Inside the City of Surrey, BC, the editor opens on our own 3D map, as it does in Vancouver: ground, buildings, trees, streets, and what's buried, with none of the month's 3D map views used. It shares Vancouver's code and its kind of files (`src/vancouver/`, `scripts/vancouver/`, [vancouver.md](vancouver.md)); a table of cities in `src/vancouver/frame.js` and `scripts/vancouver/frame.py` says where each is and what covers it.

White Rock isn't in Surrey's data, so a site there has only the city model ([city-map.md](city-map.md)) and Google's map. Its ground, buildings and streets are drawn, from the lidar and OpenStreetMap, to look at from Surrey.

## Where it's from

| What | From |
| --- | --- |
| Water mains, connections, hydrants, valves; sewers, drains, storm connections, catch basin leads, manholes; poles, signals; building outlines, lots; street classes | [City of Surrey open data](https://www.surrey.ca/services-payments/online-services/open-data), its ArcGIS server's OpenData service, Open Government Licence – City of Surrey |
| Ground, building heights and roofs, trees | Natural Resources Canada, HRDEM 1 m lidar |
| Roadways, paths, water, land use | OpenStreetMap (BBBike's Vancouver extract) |
| Pavement and rules | [Design Criteria Manual 2026](https://www.surrey.ca/sites/default/files/media/documents/Final-DCM-2026.pdf), [Supplementary Specifications and Standard Drawings 2026](https://surrey.ca/sites/default/files/media/documents/Final-SMMCD-2026.pdf), [By-law 13007](https://surrey.ca/city-government/bylaws/13007) |

## Making it again

Python 3 with numpy, scipy, shapely, rasterio, affine and osmium. `<work>` is any empty folder with about 5 GB free. Delete a download from it to have it fetched afresh.

```bash
curl -o <work>/Vancouver.osm.pbf https://download.bbbike.org/osm/bbbike/Vancouver/Vancouver.osm.pbf
```

```bash
export MAP_CITY=surrey
cd scripts/vancouver && python3 surrey.py <work> && python3 osm.py <work> && python3 lidar.py <work>
```

```bash
python3 tiles.py <work> --out ../../drive/public/surrey && python3 roads.py <work> ../../drive/public/surrey
```

```bash
npm run test:surrey
```

## How well it sits

- The city's data is moved 1.2 m west and 0.6 m north to meet the lidar (`SHIFT` in `surrey.py`), found by sliding the walls of 500 building outlines over it.
- Its published manhole rims are the lidar's ground to 7 cm in the middle of 1,479, so levels are used as published.
- Sewers are drawn downstream: the published level of a main's upper end is its first manhole's.

## What isn't there

- **Sanitary connections**: the city lists 96,357 of them without where any runs. The panel says so.
- **Depth of water mains and connections**: never published. Drawn at a usual depth and marked "assumed".
- **A sewer level that can't be true** (above the ground, or over 20 m down) isn't used; that pipe is drawn as assumed. A culvert's end may be up to 1.5 m clear of it, and an outfall's can stand clear of a bed drawn lower. Pressure mains are too: they follow the ground, not a straight fall between their ends.
- **Proposed pipes** aren't drawn. Abandoned mains and connections are, under "Abandoned".
- **Street lighting and signal ducts** aren't in the data, though the lights and signals are.
- **Gas, BC Hydro's, telecom and most private lines** aren't either. The city lists 736 private mains; the panel says "private" of each.
- **Which way up a pipe that isn't round is**: about 540 storm mains and culverts are boxes, arches or ellipses with two sizes, and the city doesn't say which is the width. Drawn with the wider side across, and marked "assumed".
- **Which collectors are city and which neighbourhood, and which locals are through and which limited**: the data doesn't say, so the rules give both.
- **Provincial highways**: the rules shown are only that the city's permits don't cover them.

## The rules

`src/vancouver/road-rules.js` has them, each with the clause it's from; `src/vancouver/road-specs.js` has the pavement. The drawings are pictures with no text in them, so those numbers were read by eye, off the drawing, then checked by a second reading. When the city revises a document, read it again and change both files and `scripts/test-surrey.mjs`.

## What's added to the tile files

`<i>_<j>.u.gz` has `service`: `[ line, "Water" | "Hydrant" | "Storm" | "Basin", mm, material, year, whose ]`. Any pipe can end with `{ shape, also, owner }`: a shape that isn't round, its other size (mm), and an owner who isn't the city. `roads.gz` has five more numbers after a street's line: speed limit (km/h), road allowance (dm), pavement quality (0 to 100, or null), its year, and marks (1 or 2 a primary or secondary disaster response route, 4 on the Major Road Network, 8 gravel). Its truck number can also be 3 (dangerous goods too) or 4 (no heavy trucks). Everything else is as Vancouver's.
