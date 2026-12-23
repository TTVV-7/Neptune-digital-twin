// Which side of the road they drive on, by where it is. Everything that goes by it asks here: the lanes
// (roadnet.js) and who gives way (drivers.js), stop lines and arrows (build.js, pavement.js), cars at
// the kerb (models.js), signals and stop signs, and where R puts the car (road-help.js).

// Boxes [ south, north, west, east ] of the places that drive on the left, and holes in them that don't.
const LEFT = [
	// Britain and Ireland, the Channel Islands with them; Malta; Cyprus.
	[ 49.8, 61, - 11, 1.78 ], [ 49.1, 49.8, - 2.8, - 1.95 ], [ 35.7, 36.2, 14.1, 14.7 ], [ 34.5, 35.75, 32.2, 34.65 ],
	// Japan; Hong Kong and Macau.
	[ 24, 31.5, 122.9, 132 ], [ 31.5, 34.75, 128.4, 132.2 ], [ 32.6, 41.6, 131.9, 142.3 ], [ 41.3, 45.7, 139.3, 146 ], [ 22.1, 22.217, 113.52, 113.61 ], [ 22.15, 22.53, 113.8, 114.5 ],
	// Australia and Papua New Guinea; New Zealand and the Pacific's islands.
	[ - 44, - 10, 112, 156 ], [ - 11.8, - 1.2, 141, 156 ], [ - 48, - 34, 166, 179.5 ], [ - 22, - 6.5, 155, 180 ], [ - 23, - 12.8, - 180, - 171 ],
	// India, Pakistan, Nepal, Bhutan, Bangladesh, Sri Lanka, the Maldives.
	[ 5.5, 23.7, 68, 89.2 ], [ 23.7, 37, 61.6, 80.5 ], [ 23.7, 30.4, 80.5, 97 ], [ 20.5, 23.7, 89.2, 92.4 ], [ - 1, 7.5, 72.5, 74 ],
	// Thailand, Malaysia, Singapore, Indonesia, Brunei, Timor.
	[ 5.6, 20.5, 97.35, 102.1 ], [ 12.6, 18.4, 102.1, 104.7 ], [ - 11, 6.7, 95, 119.3 ], [ - 11, 4.5, 119.3, 141 ],
	// Africa's south and east: Namibia, Zambia and Tanzania down, Kenya and Uganda; Mauritius and the Seychelles.
	[ - 35, - 17.4, 11.7, 33 ], [ - 27, - 8.2, 22, 40.9 ], [ - 11.7, - 1, 29.4, 40.7 ], [ - 1.5, 4.6, 29.6, 41.9 ], [ - 21, - 19.5, 56.6, 64 ], [ - 10.5, - 3.7, 46, 56.5 ],
	// Jamaica, the Caymans and Bahamas, Bermuda; the Lesser Antilles; Guyana and Suriname.
	[ 17.6, 19.8, - 81.5, - 76.1 ], [ 20.9, 27.3, - 79.4, - 72.7 ], [ 32.2, 32.4, - 65, - 64.6 ], [ 10, 18.8, - 65.05, - 59.4 ], [ 1.8, 8.6, - 61.4, - 54 ],
	// The Falklands.
	[ - 52.6, - 51, - 61.5, - 57.6 ],
];
const RIGHT = [
	// Afghanistan; Tibet over the Himalaya.
	[ 31.8, 38.5, 60, 69.3 ], [ 29.4, 31.8, 60, 66.3 ], [ 30.4, 37, 79.2, 81 ], [ 28.4, 30.4, 85.5, 97 ],
	// Laos and Cambodia's edges; Burma.
	[ 17.9, 20.5, 101.3, 104.7 ], [ 10.3, 14.3, 102.95, 107 ], [ 9.8, 20.5, 92, 97.35 ],
	// Angola; the Congo; Rwanda and Burundi; Madagascar.
	[ - 17.4, - 4, 11.5, 21.99 ], [ - 13.4, - 8.2, 26.5, 28.65 ], [ - 4.5, - 1.05, 28.9, 30.85 ],
	// Guadeloupe, Martinique, Venezuela's islands, the Dutch islands; French Guiana.
	[ 15.8, 16.55, - 61.85, - 61 ], [ 14.35, 14.9, - 61.3, - 60.75 ], [ 10.4, 12.2, - 65.1, - 61.95 ], [ 17.4, 18.14, - 63.3, - 62.75 ],
];
const within = ( [ south, north, west, east ], lat, lon ) => lat > south && lat < north && lon > west && lon < east;

/** 1 where they drive on the right, -1 where they drive on the left. */
export const drivesOn = ( [ lat, lon ] = [] ) => ( LEFT.some( box => within( box, lat, lon ) ) && ! RIGHT.some( box => within( box, lat, lon ) ) ? - 1 : 1 );
