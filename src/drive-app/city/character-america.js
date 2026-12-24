// The lamp posts and laid streets of four American cities, as street-character.js has the others'.
export const AMERICAN_CHARACTER = {
	// Washington: its globes of glass on iron posts everywhere, twin ones by the Mall, lanterns and brick sidewalks in Georgetown and on Capitol Hill.
	washington: {
		lamp: 'lamp_acorn', canopies: 0.12, solid: 0.5,
		areas: [
			{ in: [ 38.9010, - 77.0760, 38.9180, - 77.0560 ], lamp: 'lamp_lantern' },
			{ in: [ 38.8850, - 77.0500, 38.8925, - 77.0120 ], lamp: 'lamp_globes' },
		],
		along: [ { line: [ 38.8915, - 77.0150, 38.8960, - 77.0320, 38.8990, - 77.0390 ], reach: 34, lamp: 'lamp_globes' } ],
		// (O and P Streets in Georgetown still have their stone setts, and the streetcar's rails in them.)
		laid: [ [ 'stone', 7, 38.90780, - 77.06830, 38.90780, - 77.07290 ], [ 'stone', 7, 38.90900, - 77.06830, 38.90900, - 77.07290 ] ],
	},
	// Boston: gas lanterns on Beacon Hill, acorns in the Back Bay, the South End and the North End; Acorn Street's cobbles.
	boston: {
		lamp: 'lamp_cobra', canopies: 0.08, solid: 0.5,
		areas: [
			{ in: [ 42.3555, - 71.0725, 42.3615, - 71.0625 ], lamp: 'lamp_lantern' },
			{ in: [ 42.3470, - 71.0910, 42.3560, - 71.0700 ], lamp: 'lamp_acorn' },
			{ in: [ 42.3330, - 71.0880, 42.3470, - 71.0640 ], lamp: 'lamp_acorn' },
			{ in: [ 42.3590, - 71.0590, 42.3685, - 71.0500 ], lamp: 'lamp_acorn' },
			{ in: [ 42.3700, - 71.0680, 42.3850, - 71.0520 ], lamp: 'lamp_lantern' },
		],
		laid: [ [ 'stone', 4, 42.35772, - 71.06850, 42.35756, - 71.06935 ], [ 'stone', 9, 42.35995, - 71.05590, 42.35985, - 71.05420 ] ],
	},
	// Seattle: the three-globed iron posts of Pioneer Square, glass canopies over the sidewalks downtown, brick on Pike Place.
	seattle: {
		lamp: 'lamp_cobra', canopies: 0.5, solid: 0.4,
		areas: [
			{ in: [ 47.5975, - 122.3390, 47.6035, - 122.3290 ], lamp: 'lamp_globes', canopies: 0.15 },
			{ in: [ 47.5945, - 122.3290, 47.6010, - 122.3140 ], lamp: 'lamp_dragon', canopies: 0.35 },
			{ in: [ 47.6035, - 122.3435, 47.6170, - 122.3270 ], lamp: 'lamp_globes', canopies: 0.6 },
		],
		laid: [ [ 'brick', 8, 47.60870, - 122.34010, 47.60945, - 122.34150, 47.61010, - 122.34250 ] ],
	},
	// New Orleans: lanterns through the French Quarter and the Marigny, the four-lamped gold posts of Canal Street, acorns along St Charles Avenue.
	neworleans: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 29.9515, - 90.0720, 29.9665, - 90.0560 ], lamp: 'lamp_lantern' },
			{ in: [ 29.9200, - 90.0970, 29.9430, - 90.0715 ], lamp: 'lamp_acorn' },
		],
		along: [ { line: [ 29.9497, - 90.0645, 29.9600, - 90.0790 ], reach: 30, lamp: 'lamp_globes' } ],
		// (The flagstones round Jackson Square.)
		laid: [ [ 'stone', 8, 29.95700, - 90.06400, 29.95800, - 90.06310 ], [ 'stone', 6, 29.95700, - 90.06400, 29.95640, - 90.06310 ], [ 'stone', 6, 29.95800, - 90.06310, 29.95735, - 90.06225 ] ],
	},
};
