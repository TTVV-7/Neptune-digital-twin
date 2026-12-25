import { seaDistance } from './shore.js';

// Whether the ride's a boat: it turns into one on the water, and stays one until it's down on land
// again (Tom, 2026-12-23: a hop or a drift's jump used to turn it back into the car in the air).
//
// The sea's own level is 0: a bridge's deck, a dock, the shore and the air are all above it. A lake or a
// pond the map didn't bring down to it lies where its ground does (shore.js draws it there): inPond().

// How long (s) it's down on the other before it turns, and how high (m) is still the water: a little
// more for a boat nosing up the shore, so it doesn't flicker at the water's edge (not for one that
// has come down on it out of the air: a low beach is land).
const TURN = 0.25, WET = 0.3, WET_BOAT = 0.6;
// How high (m) over a pond's bed is still on it: higher is a bridge's deck.
const ON = 0.6, ON_BOAT = 0.9;

// (Asked every frame, so whether a ground has any is looked for once.)
const has = new WeakMap();
// Whether a spot is within a ground's lakes and ponds (east, north in that ground's own metres).
export function inPond( ground, east, north ) {

	const { columns, rows, spacing, west, north: top, kinds, kinds_names: names = [ 'land', 'sea', 'green', 'sand', 'lake' ] } = ground;
	const x = ( east - west ) / spacing, y = ( top - north ) / spacing;
	if ( ! has.has( ground ) ) has.set( ground, kinds.includes( names.indexOf( 'lake' ) ) );
	if ( ! has.get( ground ) || x < 0 || y < 0 || x > columns - 1.001 || y > rows - 1.001 ) return false;
	const far = seaDistance( ground, 'lake' ), c = Math.floor( x ), r = Math.floor( y ), u = x - c, v = y - r, i = r * columns + c;
	return ( far[ i ] * ( 1 - u ) + far[ i + 1 ] * u ) * ( 1 - v ) + ( far[ i + columns ] * ( 1 - u ) + far[ i + columns + 1 ] * u ) * v > 0;

}

export function createAfloat() {

	let time = 0, flew = false;
	const float = {
		on: false,
		reset() { float.on = false; time = 0; flew = false; },
		// Each frame: grounded, y: the ride's; ground: the land's own height there (the sea's bed);
		// flooded: it's on a flood's deep water, however high that lies (flood.js); under: it's in a tunnel;
		// pond: it's within a lake or a pond (inPond(), and not on a road across it). True on the frame it turns.
		update( dt, { grounded, y, ground, flooded = false, under = false, pond = false } ) {

			// (In the air it's whatever it was when it left.)
			if ( ! grounded ) {

				flew = true;
				return false;

			}

			const wet = ! under && ( flooded || pond && y - ground < ( float.on && ! flew ? ON_BOAT : ON ) || y < ( float.on && ! flew ? WET_BOAT : WET ) && ground < 1 );
			if ( wet ) flew = false;
			time = wet === float.on ? 0 : time + dt;
			if ( time <= TURN ) return false;
			float.on = wet;
			time = 0;
			return true;

		},
	};
	return float;

}
