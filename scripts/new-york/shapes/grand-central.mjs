// Grand Central Terminal's street floor: shops and ways in, with the driveway round the building on top of it. The
// terminal itself, from the driveway up, is a model of its own (new_york_midtown.py's grand_central).
const terrace = 7.3;
export default {
	id: 'grand-central', at: [ 40.752648, - 73.977274 ], heading: 28.8, pieces: [
		{ ring: [ [ - 51.4, - 3 ], [ - 51, - 57.4 ], [ - 48.8, - 61.1 ], [ - 39.8, - 61.5 ], [ 52.3, - 59 ], [ 51.5, 59.6 ], [ - 52.2, 59.3 ] ], y: [ 0, terrace ], style: 'loft', wall: '#c4bba9', glass: 'smoke', floor: terrace, bay: 5.2, road: true },
	],
};
