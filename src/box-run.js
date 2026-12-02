// Trench boxes as they're sold, and how a run of them lines a trench: the box lengths along it and
// the panels stacked for its depth. No three.js, so the trench design (trench-design.js), the
// shoring (shoring.js, which draws them) and the tests all lay boxes the same way.

import { ABOVE, SAFE_DEPTH } from './excavation-design.js';

// A foot, in metres (shoring-models.js FT).
export const FT = 0.3048;
// Steel trench box panels are double-walled plate about 120 mm (4 3/4 in) thick (shoring-models.js
// PANEL).
export const PANEL = 0.12;
// Standard trench box lengths and panel heights, in feet, as they're sold.
export const BOX_LENGTHS = [ 24, 20, 16, 12, 10, 8 ];
export const BASE_BOX = 8;
export const STACKER = 4;
// A run of boxes may be this much longer than the trench (a 13.4 m trench takes 24 + 20 ft).
export const FIT = 0.05;
// Spreaders, with extensions, reach about this far between the panels.
export const MAX_SPREAD = 4.5;

// Box lengths (ft) for a trench `along` metres long: of the runs that leave less than the
// shortest box uncovered, the one with the fewest boxes, then the longest run, longest boxes first.
export function boxRun( along ) {

	const limit = Math.floor( ( along + FIT ) / FT + 1e-9 );
	const shortest = BOX_LENGTHS[ BOX_LENGTHS.length - 1 ];
	// fewest[ t ]: the fewest boxes making exactly t ft, and the longest box to start with.
	const fewest = new Array( limit + 1 ).fill( Infinity );
	const first = new Array( limit + 1 ).fill( 0 );
	fewest[ 0 ] = 0;
	for ( let t = 1; t <= limit; t ++ ) {

		for ( const ft of BOX_LENGTHS ) {

			if ( ft <= t && fewest[ t - ft ] + 1 < fewest[ t ] ) {

				fewest[ t ] = fewest[ t - ft ] + 1;
				first[ t ] = ft;

			}

		}

	}

	let best = - 1;
	for ( let t = limit; t > 0; t -- ) {

		if ( ! Number.isFinite( fewest[ t ] ) || along - t * FT >= shortest * FT - FIT ) continue;
		if ( best === - 1 || fewest[ t ] < fewest[ best ] ) best = t;

	}

	const run = [];
	for ( let t = best; t > 0; t -= first[ t ] ) run.push( first[ t ] );
	return run.sort( ( a, b ) => b - a );

}

// Panel heights (ft) from the bottom up, standing at least 0.3 m out of the ground: 2.4 m (8 ft)
// boxes and a 1.2 m (4 ft) stacker on top where that's enough. A pit no deeper than 1.2 m, which
// needs no support, gets a 1.2 m box.
export function boxStack( depth ) {

	if ( depth <= SAFE_DEPTH ) return [ STACKER ];
	const top = depth + ABOVE;
	const stack = [];
	let height = 0;
	while ( height < top - 0.01 ) {

		const ft = top - height <= STACKER * FT + 0.01 && stack.length > 0 ? STACKER : BASE_BOX;
		stack.push( ft );
		height += ft * FT;

	}

	return stack;

}
