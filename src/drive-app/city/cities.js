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
		// (Its low shores are seawalls, level to the edge: shore.js.)
		quays: true,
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

// The menu's airports to fly from (any other is found by its name): each opens on a runway, wherever its middle is.
export const AIRPORTS = [
	[ 'Vancouver', 49.194, - 123.18 ], [ 'San Francisco', 37.6189, - 122.375 ], [ 'Los Angeles', 33.9416, - 118.4085 ], [ 'New York JFK', 40.6413, - 73.7781 ],
	[ 'St Maarten, by the beach', 18.041, - 63.1089 ], [ 'London Heathrow', 51.47, - 0.4543 ], [ 'Paris Charles de Gaulle', 49.0097, 2.5479 ], [ 'Amsterdam Schiphol', 52.3105, 4.7683 ],
	[ 'Gibraltar', 36.1512, - 5.3497 ], [ 'Dubai', 25.2532, 55.3657 ], [ 'Hong Kong', 22.308, 113.9185 ], [ 'Tokyo Haneda', 35.5494, 139.7798 ], [ 'Sydney', - 33.9399, 151.1753 ],
	[ 'Boundary Bay, for small planes', 49.074, - 123.0075 ],
];
