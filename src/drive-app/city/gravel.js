// Gravel roads felt: which streets under the car are dirt or gravel (as the map says, the lanes'
// surface 3), and how the car bounces and rattles over them. main.js asks each frame; drive.js
// shakes the view by `driver.rocky` and throws up the dust, engine-sound.js crunches by it.

const CELL = 32;	// m
// Off the streets everything's a bit rough, if far less than gravel; stony ground more, and sand, which fills
// its own hollows, less. (`grit`, 0 to 1: how much it crunches as gravel does.)
const OFF_ROAD = { rough: 0.4, grit: 0.15 };
const ROUGH = { bare: { rough: 0.55, grit: 0.8 }, rock: { rough: 0.7, grit: 0.8 }, forest: { rough: 0.5, grit: 0.25 }, scrub: { rough: 0.5, grit: 0.3 }, crop: { rough: 0.5, grit: 0.2 }, sand: { rough: 0.3, grit: 0.3 }, snow: { rough: 0.45, grit: 0.55 }, frost: { rough: 0.5, grit: 0.55 } };

// Three kinds of ground, each felt its own way. pace: how fast the bumps go by (rad/s: standing, more for each m/s, at most);
// tilt, sway, hop: how far the body pitches, rolls (rad) and lifts (m); shake: how much of it rattles the view and the pad; drag:
// what it holds the ride back by (of its speed, each second); hz, pitch: the crunch under the tyres (engine-sound.js).
// heave: how often (frames) and how long (ms) the pad gives the soft ones' own low thump.
//   snow  soft and deep: a slow wallow, no rattle, heavy going, a low squeaking crunch
//   sod   uneven turf: rounder, slower bumps, a dull swish and thud
//   dirt  hard and stony: a quick washboard rattle, bright stones
export const FEEL = {
	snow: { pace: [ 3, 0.55, 13 ], tilt: 0.019, sway: 0.032, hop: 0.05, shake: 0.2, drag: 0.075, hz: 620, pitch: 0.62, heave: [ 26, 240 ] },
	sod: { pace: [ 7, 1.5, 34 ], tilt: 0.018, sway: 0.026, hop: 0.075, shake: 0.65, drag: 0.035, hz: 360, pitch: 0.5, heave: [ 13, 90 ] },
	dirt: { pace: [ 14, 3, 62 ], tilt: 0.014, sway: 0.022, hop: 0.055, shake: 1, drag: 0.015, hz: 1500, pitch: 1 },
};
const FAMILY = { snow: 'snow', frost: 'snow', sand: 'dirt', bare: 'dirt', rock: 'dirt', gravel: 'dirt', crop: 'dirt' };
// Snow lies on everything, streets too, once the weather's laid this much (0 to 1).
export const WHITE = 0.35;

/** Which of them the ground of this kind is (null: a street's), with `white` of snow laid by the weather (0 to 1). */
export const familyOf = ( kind, white = 0 ) => white >= WHITE ? 'snow' : kind ? FAMILY[ kind ] ?? 'sod' : null;

/** How rough the ground of this kind (place.js's, or none said) is off the road. */
export const roughness = kind => ROUGH[ kind ] ?? OFF_ROAD;
// Flat out rocky by this speed (m/s), and nothing below STILL.
const FULL = 14, STILL = 0.4;

const grids = new WeakMap();

// The gravel stretches of `roads` ([ line in dm, width, class, deck, , , tunnel ]), by cell.
function gridOf( roads, lanes ) {

	let grid = grids.get( lanes );
	if ( grid?.roads === roads && grid.count === roads.length ) return grid;
	grid = { roads, count: roads.length, cells: new Map() };
	for ( const road of roads ) {

		const [ line, width, kind, deck, , , tunnel ] = road;
		// (A path's not driven, and a deck or a tunnel isn't the ground the car's on.)
		if ( kind === 'path' || deck || tunnel || lanes[ line.slice( 0, 4 ).join() ]?.[ 0 ] !== 3 ) continue;
		for ( let i = 2; i < line.length; i += 2 ) {

			const stretch = [ line[ i - 2 ] / 10, line[ i - 1 ] / 10, line[ i ] / 10, line[ i + 1 ] / 10, width / 2 + 0.3 ];
			const [ ax, ay, bx, by, reach ] = stretch;
			for ( let x = Math.floor( ( Math.min( ax, bx ) - reach ) / CELL ); x <= Math.floor( ( Math.max( ax, bx ) + reach ) / CELL ); x ++ ) for ( let y = Math.floor( ( Math.min( ay, by ) - reach ) / CELL ); y <= Math.floor( ( Math.max( ay, by ) + reach ) / CELL ); y ++ ) {

				const key = `${ x },${ y }`;
				if ( ! grid.cells.has( key ) ) grid.cells.set( key, [] );
				grid.cells.get( key ).push( stretch );

			}

		}

	}

	grids.set( lanes, grid );
	return grid;

}

/** Whether ( east, north ), in the square's own metres, is on one of its gravel roads. */
export function onGravel( roads, lanes, east, north ) {

	if ( ! roads || ! lanes ) return false;
	const near = gridOf( roads, lanes ).cells.get( `${ Math.floor( east / CELL ) },${ Math.floor( north / CELL ) }` );
	return !! near?.some( ( [ ax, ay, bx, by, reach ] ) => {

		const dx = bx - ax, dy = by - ay, t = Math.min( 1, Math.max( 0, ( ( east - ax ) * dx + ( north - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( east - ax - dx * t, north - ay - dy * t ) < reach;

	} );

}

const STEADY = Object.freeze( { rocky: 0, shake: 0, pitch: 0, roll: 0, lift: 0 } );

/**
 * Watches a car on rough ground. step( how rough (0 to 1), speed (m/s), dt, which of FEEL ) ->
 * { rocky (0 to 1, eased), shake (what of it's a rattle), pitch, roll (rad), lift (m) } for the body to bounce by.
 */
export function gravelRide() {

	let level = 0, run = 0, now = { ...FEEL.dirt };
	return ( rough, speed, dt, family = null ) => {

		// (A car not yet put down has no speed.)
		const v = Math.abs( speed ) || 0, want = v < STILL ? 0 : rough * Math.min( 1, 0.2 + v / FULL );
		level += ( want - level ) * Math.min( 1, dt * 9 );
		if ( level < 0.01 ) return STEADY;
		// (From one to the next it eases over; on a street again, the last one dies away.)
		const to = FEEL[ family ], ease = Math.min( 1, dt * 6 );
		if ( to && to !== now.of ) { for ( const k of [ 'tilt', 'sway', 'hop', 'shake' ] ) now[ k ] += ( to[ k ] - now[ k ] ) * ease; now.pace = to.pace; if ( Math.abs( now.sway - to.sway ) < 1e-4 ) now = { ...to, of: to }; }
		// Bumps go by faster the faster it goes, up to what a screen can still show.
		run += dt * Math.min( now.pace[ 2 ], now.pace[ 0 ] + v * now.pace[ 1 ] );
		const a = Math.sin( run ) * 0.6 + Math.sin( run * 2.31 + 1.3 ) * 0.4;
		const b = Math.sin( run * 0.83 + 4 ) * 0.6 + Math.sin( run * 1.77 + 2 ) * 0.4;
		const c = Math.sin( run * 1.19 + 0.7 ) * Math.sin( run * 0.37 );
		return { rocky: level, shake: level * now.shake, pitch: a * now.tilt * level, roll: b * now.sway * level, lift: Math.abs( c + a * 0.5 ) * now.hop * level };

	};

}
