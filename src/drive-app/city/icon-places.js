// The world's best-known landmarks that the open map can't draw (it has the Eiffel Tower as a stack
// of solid floors), where they stand. A place built round one (place.js) leaves out the mapped
// buildings within `reach` m of it and lists it in city.landmarks with `code: true`, and icons.js
// draws it. heading: degrees from north that its front (the model's +x) faces. summit: it stands on
// the ground at its middle, not on the lowest round it. Add one here and
// its builder in icons.js.
export const ICON_PLACES = [
	{ id: 'eiffel-tower', lat: 48.85826, lon: 2.29451, reach: 72, heading: 46 },
	{ id: 'arc-de-triomphe', lat: 48.87378, lon: 2.29504, reach: 28, heading: 116 },
	{ id: 'statue-of-liberty', lat: 40.68925, lon: - 74.04450, reach: 48, heading: 135 },
	{ id: 'london-eye', lat: 51.50330, lon: - 0.11953, reach: 66, heading: 10 },
	{ id: 'space-needle', lat: 47.62051, lon: - 122.34928, reach: 26, heading: 0 },
	{ id: 'cn-tower', lat: 43.64256, lon: - 79.38706, reach: 34, heading: 0 },
	{ id: 'colosseum', lat: 41.89021, lon: 12.49223, reach: 98, heading: 70 },
	{ id: 'leaning-tower', lat: 43.72299, lon: 10.39659, reach: 11, heading: 180 },
	{ id: 'gateway-arch', lat: 38.62470, lon: - 90.18478, reach: 20, heading: 110 },
	{ id: 'red-steps', lat: 40.75897, lon: - 73.98513, reach: 6, heading: 209 },
	{ id: 'christ-the-redeemer', lat: - 22.95192, lon: - 43.21049, reach: 14, heading: 90, summit: true },
];
