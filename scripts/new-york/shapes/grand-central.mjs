// Grand Central Terminal's street floor: shops and ways in, with the driveway round the building on top of it. The
// terminal itself, from the driveway up, is a model of its own (new_york_midtown.py's grand_central), and so's its inside
// (new_york_concourse.py's grand_central_hall): this stands round that, open where one drives in from 42nd Street (z 0)
// and out to Vanderbilt Avenue (x 13.5).
const terrace = 7.3, floor = { y: [ 0, terrace ], style: 'loft', wall: '#c4bba9', glass: 'smoke', floor: terrace, bay: 5.2, road: true };
export default {
	id: 'grand-central', at: [ 40.752648, - 73.977274 ], heading: 28.8, pieces: [
		{ ring: [ [ - 51.4, - 5.6 ], [ - 51, - 57.4 ], [ - 48.8, - 61.1 ], [ - 39.8, - 61.5 ], [ - 34, - 61.34 ], [ - 34, - 5.6 ] ], ...floor },
		{ ring: [ [ - 34, 5.6 ], [ - 34, 59.36 ], [ - 52.2, 59.3 ], [ - 51.5, 5.6 ] ], ...floor },
		{ ring: [ [ - 34, - 43.8 ], [ - 34, - 61.34 ], [ 8.5, - 60.19 ], [ 8.5, - 43.8 ] ], ...floor },
		{ ring: [ [ 18.5, - 43.8 ], [ 18.5, - 59.92 ], [ 52.3, - 59 ], [ 52.2, - 43.8 ] ], ...floor },
		{ ring: [ [ 34.4, - 43.8 ], [ 52.2, - 43.8 ], [ 51.6, 43.8 ], [ 34.4, 43.8 ] ], ...floor },
		{ ring: [ [ - 34, 43.8 ], [ 51.6, 43.8 ], [ 51.5, 59.6 ], [ - 34, 59.36 ] ], ...floor },
	],
};
