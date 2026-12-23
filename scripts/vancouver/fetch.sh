#!/bin/sh
# Everything World Drive Build's Vancouver is made from, downloaded, then made: docs/vancouver.md.
#
#     sh scripts/vancouver/fetch.sh <work folder> [out folder]
#
# A few GB, and an hour or more. Files already there are kept, so remove one to have it again.
# Python needs: numpy scipy shapely rasterio affine osmium geopandas
set -e
WORK=$1
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${2:-$HERE/../../drive/public/vancouver}
[ -n "$WORK" ] || { echo "usage: fetch.sh <work folder> [out folder]"; exit 1; }
mkdir -p "$WORK"

CITY=https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets
for d in water-distribution-mains water-transmission-mains abandoned-water-mains dedicated-fire-protection-systems-dfps-water-mains \
	water-control-valves water-hydrants sewer-mains gvrd-sewer-trunk-mains sewer-manholes sewer-catch-basins \
	street-lighting-poles street-lighting-conduits street-lighting-junction-boxes street-lighting-abandoned-conduits street-lighting-service-panels \
	traffic-signals building-footprints-2015 public-trees local-area-boundary property-parcel-polygons \
	public-streets lanes non-city-streets truck-routes pavement-condition-rating-2023 pavement-condition-rating-major-road-network-2023; do
	[ -s "$WORK/$d.geojson" ] || { curl -sS --fail --retry 3 -o "$WORK/$d.part" "$CITY/$d/exports/geojson" && mv "$WORK/$d.part" "$WORK/$d.geojson"; }
done
[ -s "$WORK/Vancouver.osm.pbf" ] || curl -sS --fail --retry 3 -o "$WORK/Vancouver.osm.pbf" https://download.bbbike.org/osm/bbbike/Vancouver/Vancouver.osm.pbf

cd "$HERE"
python3 neighbours.py "$WORK"
python3 lidar.py "$WORK"
python3 osm.py "$WORK"
python3 buildings.py "$WORK"
python3 tiles.py "$WORK" --out "$OUT"
python3 roads.py "$WORK" "$OUT"
