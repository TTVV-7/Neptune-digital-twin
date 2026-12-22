// The cities you can drive in City Drive (/city/), each built from OpenStreetMap by
// scripts/make-city.py into drive/public/cities/<id>.json. Add one by running that script for its
// box and listing it here, with its region's `look` (looks.js: what's planted and painted where the
// map doesn't say). `near` is its first start's [ lat, lon ]: a phone that couldn't hold the whole city
// gets a small one built round there instead (graphics-lost.js).
export const CITIES = [
	{
		id: 'vancouver',
		name: 'Vancouver',
		blurb: 'Downtown, Stanley Park, the North Shore to Neptune Terminals, and the bridges, on 1 m lidar terrain',
		file: '/cities/vancouver.json',
		near: [ 49.28455, - 123.12258 ],
		look: 'pacific-northwest',
		moreSources: 'Microsoft, City of Vancouver',
	},
	// A trial of the generator somewhere else: opened by its link (/city/?city=losangeles), not listed.
	{
		id: 'losangeles',
		name: 'Los Angeles',
		blurb: 'A trial: Santa Monica and Venice, from the pier to the canals, on USGS 10 m terrain',
		file: '/cities/losangeles.json',
		near: [ 34.00998, - 118.49599 ],
		look: 'southern-california',
		moreSources: 'Microsoft, USGS',
		trial: true,
	},
];
