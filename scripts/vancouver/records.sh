#!/bin/sh
# The City of Vancouver's open records facts.py reads (Open Government Licence - Vancouver): property tax report, parcels, heritage register.
#   sh scripts/vancouver/records.sh ~/.cache/vancouver-records
set -e
mkdir -p "$1"
CITY=https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets
YEAR=${2:-2026}
curl -sS --fail --retry 3 -o "$1/tax.csv" "$CITY/property-tax-report/exports/csv?where=report_year%3D%27$YEAR%27&select=land_coordinate,zoning_district,zoning_classification,year_built,big_improvement_year,legal_type,current_land_value,current_improvement_value,from_civic_number,to_civic_number,street_name&delimiter=%3B"
curl -sS --fail --retry 3 -o "$1/parcels.geojson" "$CITY/property-parcel-polygons/exports/geojson"
curl -sS --fail --retry 3 -o "$1/heritage.csv" "$CITY/heritage-sites/exports/csv?delimiter=%3B"
# The District of North Vancouver's buildings (Open Government Licence - North Vancouver), for shore.py.
mkdir -p "$1/shore"
curl -sS --fail --retry 3 -o "$1/shore.zip" https://geoweb.dnv.org/Products/Data/SHP/BldBuilding_shp.zip
unzip -qo "$1/shore.zip" -d "$1/shore"
