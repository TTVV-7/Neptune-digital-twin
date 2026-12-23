# World Drive Build: Surrey, BC

Our own 3D map of Surrey, as Vancouver already has: ground, buildings, trees, streets, everything the city publishes about what's buried, and for each street its class and the rules that go with it.

## What there is to work from

- **City of Surrey open data** (its ArcGIS server, OpenData service): water mains, services, hydrants, valves; sanitary and storm mains with sizes, materials and inverts; storm services and catch basin leads; manholes with rims and depths; poles and signals; building outlines; lots; street centre lines with class, lanes, speed limit, allowance, truck route and pavement score. Sanitary services are listed without where they run, so they can't be drawn.
- **Natural Resources Canada** 1 m lidar, and **OpenStreetMap** (BBBike's Vancouver extract reaches 49.00, -122.67).
- **Rules**: Design Criteria Manual 2026; Supplementary Specifications and Standard Drawings 2026; Highway and Traffic By-law 13007.

## Approaches

1. **Widen Vancouver's box to take in Surrey.** Least code, but the frame's metres are measured at 49.26 N and are 0.5% out at the border: half a metre in a hundred. No.
2. **A second copy of the Vancouver code for Surrey.** Quick, then every fix is made twice. No.
3. **One reader and one set of builders, a city table.** Each city has its frame, folder, outline, names and credits. Vancouver's entry is what it has today and its files aren't touched. **This one.**

## Design

- `src/vancouver/frame.js` has `MAPS`: `{ key, name, folder, lat0, lon0, box, outline }`. `mapAt( site )` gives the map a site opens on. A map with an outline is asked first, since Surrey's corner by the Pattullo Bridge is inside Vancouver's box. `scripts/vancouver/frame.py` has the same table and takes the city from `MAP_CITY` (Vancouver if not said).
- Tiles go in `drive/public/surrey/`, in the format Vancouver's have. Only tiles in or by the city are written; past them the far map carries on.
- New pipes in the format: `service` (a water, storm or basin connection). They're a group of their own, off until ticked.
- Streets carry two more facts, the speed limit and the road allowance; and trucks: route, restricted, dangerous goods, or none allowed.
- `src/vancouver/road-rules.js` has the rules by class: speed, lanes, parking, driveways, trucks, cutting and putting back, fees. Every rule names its document and section. Where the documents are silent the panel says "not published". Only a city whose documents have been read has any.

## Honest about

- Levels are the city's as published. One that can't be true (above ground, 20 m down) isn't used, and the pipe is drawn at a usual depth and marked "assumed". A water main's depth is never published.
- Gas, power, telecom and private lines aren't in the data. The "never to dig by" warning stays.
- Proposed pipes are in the city's data and left out: they aren't in the ground.
- Pavement layers are what the city asks of new work, not what's under an old street.

## Out of scope

Other cities; rules for Vancouver and its neighbours beyond what's there now; live closures.
