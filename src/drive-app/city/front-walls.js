// Where the things that stand out from an old street front go, worked out as its walls are raised (build.js,
// in the page or its worker: plain sums only, no shapes): which of a house's walls is its front, where its door
// is and how high up, which bay has the fire escape, where a big apartment house is gone into. The walls'
// pictures are laid to match (the door's tile only where the door is), and stoops.js, fire-escapes.js,
// cornices.js and front-canopies.js build the real thing on the same spots later, from each footprint's `front`.

// Which parts of the world have them, and how many. (A share of 1 is all of them.) Left out: none at all.
export const FRONTS = {
	nyc: {
		// Houses with a flight of steps up to the door, by the style of their walls. On a big street
		// (`onBig`) most were turned into shops long ago.
		stoops: { brownstone: 0.9, terrace: 0.75 }, onBig: 0.15,
		// Old walk-ups with an iron fire escape down the front.
		escapes: { tenement: 0.72, loft: 0.38, cast_iron: 0.55 },
		// Pressed tin cornices on brackets.
		cornices: [ 'tenement', 'brownstone', 'loft', 'cast_iron' ],
		// A cloth canopy from the door to the kerb.
		canopies: { prewar: 0.8, white_brick: 0.5 },
		// (Paved from the wall to the sidewalk, not grass.)
		paved: [ 'tenement', 'brownstone', 'terrace', 'loft', 'cast_iron', 'prewar', 'white_brick', 'deco', 'gothic', 'rockefeller', 'granite', 'theatre', 'ribbon', 'piers_glass', 'mies', 'eggcrate', 'glass_fins', 'glass_blue', 'glass_teal', 'glass_dark' ],
	},
	boroughs: {
		stoops: { brownstone: 0.94, terrace: 0.85 }, onBig: 0.35,
		escapes: { tenement: 0.6, loft: 0.12 },
		cornices: [ 'tenement', 'brownstone', 'loft' ],
		canopies: { prewar: 0.3, white_brick: 0.2 },
		paved: [ 'tenement', 'brownstone', 'terrace', 'loft', 'prewar', 'white_brick' ],
	},
};

// The styles whose front has to be known (place.js finds it), in the parts of the world that ask.
const styles = new Map();
export const frontStyles = region => {

	const set = FRONTS[ region ];
	if ( ! styles.has( region ) ) styles.set( region, new Set( set ? [ ...Object.keys( set.stoops ), ...Object.keys( set.escapes ), ...set.cornices, ...Object.keys( set.canopies ) ] : [] ) );
	return styles.get( region );

};

// The door in a style's pictures (scripts/make-walls.py), in a tile's own 3.6 by 3.2: which tile has it and which the
// walls beside it, how far across, how high its sill is; and, for a wall too short for a whole tile (the
// sides of a bay window), the parts of one that hold two windows, one, or none, and those that hold the door.
//   more: what's put beside a whole tile on a wall too long for one and too short for two;
//   tall: the ground floor's as high as this (m), for a tile with the garden floor and the parlour on it;
//   lift: or the whole wall stands on a base this high.
const WIDE = 3.6, HIGH = 3.2;
export const DOORS = {
	brownstone: { door: [ 2.5, 3.3 ], sill: 1.06 / HIGH, tile: 0, rest: 3, tall: 5, more: [ 1.24, 2.37 ], parts: [ [ 3.47, 3.73 ], [ 1.24, 2.37 ], [ 0.1, 2.37 ] ], ways: [ [ 2.2, 3.6 ], [ 1.24, 3.6 ], [ 0, 3.6 ] ] },
	// (One whose steps were taken away, or never were high.)
	low: { door: [ 2.5, 3.3 ], sill: 0, tile: 5, rest: 1, more: [ 1.24, 2.37 ], parts: [ [ 3.47, 3.73 ], [ 1.24, 2.37 ], [ 0.1, 2.37 ] ], ways: [ [ 2.2, 3.6 ], [ 1.24, 3.6 ], [ 0, 3.6 ] ] },
	terrace: { door: [ 0.42, 1.42 ], sill: 0, tile: 3, rest: 1, lift: 0.78, more: [ 1.8, 3.5 ], parts: [ [ 1.5, 2.1 ], [ 1.8, 3.5 ], [ 0, 3.6 ] ], ways: [ [ 0.08, 1.8 ], [ 0, 3.6 ] ] },
};
// The bay with the fire escape on it (walls.js's layouts): the painted one far off, a plain bay near, where the real one is.
export const ESCAPE_BAY = - 8;
// How near (m) the real ones are drawn: walls.js leaves the painted ones out up to here.
export const ESCAPES_TO = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 ? 70 : 140;
// A step is about this high, and a stair this deep at best and at least (m); the way left clear past it to the kerb.
const RISER = 0.165, TREAD = 0.28, STEEP = 0.2, CLEAR = 1.75, LANDING = 1.05;
// How high the sidewalk and what's paved beside it stand over the ground (pavement.js's TOP).
export const WALK_UP = 0.33;

// A number from 0 to 1 for a building, by where it stands: the same whichever square it's built with.
export function chance( e, n, k = 0 ) {

	const v = Math.sin( Math.round( e * 2 ) * 12.9898 + Math.round( n * 2 ) * 78.233 + k * 37.719 ) * 43758.5453;
	return v - Math.floor( v );

}

// The same for a stretch of street about `size` m long: what neighbours have in common.
const stretch = ( e, n, size, k ) => chance( Math.floor( e / size ), Math.floor( n / size ), k );

/**
 * The walls of a ring that make up its front, in order: the one that faces the street, and those either side of it that
 * do too (a bay window's sides, a stretch set back). The ring runs counterclockwise.
 * @returns { run: [ which wall ], ux, uy (along it, left to right from outside), ox, oy (out of it) }
 */
export function frontRun( p, front ) {

	const n = p.length, a = p[ front ], b = p[ ( front + 1 ) % n ], long = Math.hypot( b.x - a.x, b.y - a.y ) || 1;
	const ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long, ox = uy, oy = - ux;
	const depth = v => ( a.x - v.x ) * ox + ( a.y - v.y ) * oy;
	const facing = i => { const c = p[ i ], d = p[ ( i + 1 ) % n ], l = Math.hypot( d.x - c.x, d.y - c.y ) || 1; return [ ( ( d.y - c.y ) * ox - ( d.x - c.x ) * oy ) / l, l ]; };
	const run = [ front ];
	for ( const way of [ 1, - 1 ] ) for ( let i = ( front + way + n ) % n, k = 0; k < n - 2; k ++, i = ( i + way + n ) % n ) {

		if ( run.includes( i ) ) break;
		const [ out, l ] = facing( i ), end = depth( way > 0 ? p[ ( i + 1 ) % n ] : p[ i ] );
		// (A party wall, or round a corner, or too far back.)
		if ( out < - 0.3 || out < 0.2 && l > 1.7 || end > 2.4 || end < - 2.4 ) break;
		if ( way > 0 ) run.push( i ); else run.unshift( i );

	}
	while ( run.length > 1 && facing( run[ run.length - 1 ] )[ 0 ] < 0.35 ) run.pop();
	while ( run.length > 1 && facing( run[ 0 ] )[ 0 ] < 0.35 ) run.shift();
	return { run, ux, uy, ox, oy, depth, facing };

}

/**
 * How one building's front is laid out, or null (nothing of its own: as any other building's).
 * @param b { region, name (its walls' style), p (its ring, counterclockwise), front (which wall faces the street), foot, eave, storey, bayOf, at( e, n ) }
 * @param room( e, n ) what's in front of a spot on the wall: { gap (m to the street's edge), big (a big street) }, or null
 * @returns { split: { base, first, up, floors }: where the ground floor stands, how high it is, how high the
 *   others are and how many floors that makes; ground: the tile the other walls' ground floors have, or null;
 *   walls: Map of wall -> [ { s0, s1 (m along it), u0, u1 (across the tiles), ground, upper (layouts, null as ever) } ];
 *   door, escape, entrance: for the files that build them }
 */
export function frontPlan( { region, name, p, front, foot, eave, storey, bayOf, at }, room ) {

	const set = FRONTS[ region ];
	if ( ! set || ! frontStyles( region ).has( name ) || ! ( front >= 0 && front < p.length ) || eave - foot < 5 ) return null;
	const a = p[ front ], b = p[ ( front + 1 ) % p.length ], long = Math.hypot( b.x - a.x, b.y - a.y );
	const mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
	if ( set.stoops[ name ] !== undefined ) return housePlan( set, arguments[ 0 ], room );
	if ( long < 3.4 ) return null;
	const run = { ux: ( b.x - a.x ) / long, uy: ( b.y - a.y ) / long };
	const base = Math.max( at( a.x, a.y ), at( b.x, b.y ), at( mx, my ) ) - 0.06;
	const floors = Math.max( 1, Math.round( ( eave - base ) / storey ) ), up = ( eave - base ) / floors;
	const bays = Math.max( 1, Math.round( long / bayOf ) ), wide = long / bays;
	const plan = { split: { base, first: up, up, floors }, ground: null, walls: new Map(), door: null, escape: null, entrance: null };
	const share = set.escapes[ name ];
	// (Not every house, and not one here and one there: a stretch of the street has most of them or few.)
	if ( share && floors >= 4 && floors <= 7 && long < 34 && Math.abs( at( a.x, a.y ) - at( b.x, b.y ) ) < up * 0.4
		&& chance( mx, my, 1 ) < share * ( stretch( mx, my, 60, 2 ) < 0.7 ? 1.25 : 0.45 ) ) {

		// In the middle, or one of the two; a wide front has a pair.
		const bay = bays === 1 ? [ 0 ] : bays === 2 ? [ chance( mx, my, 3 ) < 0.5 ? 0 : 1 ] : bays < 6 ? [ Math.floor( ( bays - ( chance( mx, my, 3 ) < 0.5 ? 1 : 0 ) ) / 2 ) ] : [ 1, bays - 2 ];
		plan.escape = bay.map( k => ( { wall: front, s0: k * wide, s1: ( k + 1 ) * wide } ) );
		// (Only the tenement has a painted one, for far off.)
		if ( name === 'tenement' ) plan.walls.set( front, pieces( bays, wide, k => ( { ground: null, upper: bay.includes( k ) ? ESCAPE_BAY : - 2 } ) ) );

	} else if ( name === 'tenement' && floors >= 3 ) plan.walls.set( front, pieces( bays, wide, () => ( { ground: null, upper: - 2 } ) ) );
	if ( set.canopies[ name ] !== undefined && eave - foot > 17 && bays >= 2 ) {

		// Gone into in the middle, one way in.
		const way = Math.floor( ( bays - 1 ) / 2 );
		plan.walls.set( front, pieces( bays, wide, k => ( { ground: k === way ? 3 : 0, upper: null } ) ) );
		plan.entrance = { wall: front, s: ( way + 0.5 ) * wide, e: a.x + run.ux * ( way + 0.5 ) * wide, n: a.y + run.uy * ( way + 0.5 ) * wide, heading: Math.atan2( run.uy, - run.ux ), wide: wide * 1.7 / WIDE, y: base, canopy: chance( mx, my, 5 ) < set.canopies[ name ] };

	}
	return plan;

}

// A wall's bays, those alike side by side joined.
function pieces( bays, wide, of ) {

	const out = [];
	for ( let k = 0; k < bays; k ++ ) {

		const piece = { s0: k * wide, s1: ( k + 1 ) * wide, u0: k, u1: k + 1, ...of( k ) }, last = out[ out.length - 1 ];
		if ( last && last.ground === piece.ground && last.upper === piece.upper ) { last.s1 = piece.s1; last.u1 = piece.u1; }
		else out.push( piece );

	}

	return out;

}

// A row house: its door in one place, up a flight of steps where there's room for one.
function housePlan( set, { name, p, front, foot, eave, bayOf: given, at }, room ) {

	// (New York's plain rows are narrower than London's, which the terrace's pictures were laid for.)
	const bayOf = name === 'terrace' ? Math.min( given, 4.3 ) : given;
	const { run, ux, uy, ox, oy, depth, facing } = frontRun( p, front ), n = p.length;
	const wall = i => [ p[ i ], p[ ( i + 1 ) % n ] ];
	const wide = run.reduce( ( sum, i ) => sum + facing( i )[ 1 ], 0 );
	const [ e0, n0 ] = [ p[ front ].x, p[ front ].y ];
	// The wall with the door: square to the street and wide enough for it. One set back beside a bay window
	// before the bay itself.
	let best = null, most = - Infinity;
	for ( const i of run ) {

		const [ out, l ] = facing( i );
		if ( out < 0.95 || l < 1.45 ) continue;
		const [ a, b ] = wall( i ), back = depth( a ), at_ = i === run[ 0 ] || i === run[ run.length - 1 ];
		const score = Math.min( l, 5 ) + ( back > 0.35 && at_ ? 4 : 0 );
		if ( score > most ) { most = score; best = { i, a, b, l }; }

	}

	if ( ! best || wide > 40 ) return null;
	const base = Math.max( ...run.flatMap( i => wall( i ).map( v => at( v.x, v.y ) ) ) ) - 0.06, tall = eave - base;
	const lucky = chance( e0, n0, 11 ), k = bayOf / WIDE;
	// How the door's wall is laid, with a style's door: how far along it is, and how wide.
	const laid = spec => {

		const mid = ( spec.door[ 0 ] + spec.door[ 1 ] ) / 2;
		if ( best.l >= bayOf * 0.74 ) {

			// (A house one or two bays wide has it at the side, a wider one in the middle.)
			const { bays, extra } = baysOf( spec, best.l, bayOf ), last = mid > WIDE / 2, which = bays < 3 ? ( last ? bays - 1 : 0 ) : Math.floor( bays / 2 );
			const laid = whole( spec, best.l, bays, extra, last, which );
			return { pieces: laid.pieces, s: laid.from + ( which + mid / WIDE ) * laid.w, w: ( spec.door[ 1 ] - spec.door[ 0 ] ) / WIDE * laid.w };

		}
		const [ u0, u1 ] = nearest( spec.ways, best.l, k ), scale = best.l / ( u1 - u0 );
		return { pieces: [ { s0: 0, s1: best.l, u0: u0 / WIDE, u1: u1 / WIDE, ground: spec.tile, upper: null } ], s: ( mid - u0 ) * scale, w: ( spec.door[ 1 ] - spec.door[ 0 ] ) * scale };

	};
	const spot = s => [ best.a.x + ux * s, best.a.y + uy * s ];
	// Which it can be: high steps, if there's the height and the room; a few; or none.
	const high = DOORS[ name ], low = name === 'terrace' ? high : DOORS.low;
	let spec = high, door = laid( high );
	const inFront = room( ...spot( door.s ) ), gap = inFront?.gap ?? 0;
	const chanceOf = ( set.stoops[ name ] ) * ( inFront?.big ? set.onBig : 1 );
	const space = Math.min( gap - CLEAR, 4.6 );
	let split, rise, kind;
	const levels = first => { const floors = 1 + Math.max( 1, Math.round( ( tall - first ) / 3.15 ) ); return { base, first, up: ( tall - first ) / ( floors - 1 ), floors }; };
	if ( high.tall ) {

		const first = tall > 10.4 ? high.tall : 4.7;
		rise = first * high.sill - WALK_UP - 0.06;
		if ( tall > 7.4 && lucky < chanceOf && space > 0.75 + rise / RISER * STEEP ) { split = levels( first ); kind = 'high'; }

	} else if ( tall > high.lift + 4.6 && lucky < chanceOf && space > 1.1 ) {

		rise = high.lift - WALK_UP + 0.06;
		const floors = Math.max( 2, Math.round( ( tall - high.lift ) / 2.9 ) ), up = ( tall - high.lift ) / floors;
		split = { base, first: high.lift + up, up, floors, lift: high.lift };
		kind = 'low';

	}
	if ( ! kind ) {

		// The door at the sidewalk, a step or three up to it where there's room.
		spec = low;
		door = laid( low );
		const lift = space > 1 && ! inFront?.big ? 0.62 + 0.2 * chance( e0, n0, 12 ) : WALK_UP + 0.05;
		const floors = Math.max( 2, Math.round( ( tall - lift ) / 3.3 ) ), up = ( tall - lift ) / floors;
		if ( up < 2.2 ) return null;
		split = { base, first: lift + up, up, floors, lift };
		rise = lift - WALK_UP;
		kind = rise > 0.2 ? 'few' : 'none';

	}
	const walls = new Map();
	for ( const i of run ) {

		const l = facing( i )[ 1 ];
		if ( i === best.i ) { walls.set( i, door.pieces ); continue; }
		if ( l >= bayOf * 0.74 ) { const { bays, extra } = baysOf( spec, l, bayOf ); walls.set( i, whole( spec, l, bays, extra, false ).pieces ); continue; }
		const [ u0, u1 ] = nearest( spec.parts, l, k );
		walls.set( i, [ { s0: 0, s1: l, u0: u0 / WIDE, u1: u1 / WIDE, ground: spec.rest, upper: null } ] );

	}
	const [ e, n_ ] = spot( door.s ), sill = base + ( split.lift ?? 0 ) + ( split.first - ( split.lift ?? 0 ) ) * spec.sill;
	const steps = Math.max( 1, Math.round( rise / RISER ) );
	// (Out from the wall no further than its room, and across no further than its own house.)
	const left = door.s + run.slice( 0, run.indexOf( best.i ) ).reduce( ( sum, i ) => sum + facing( i )[ 1 ], 0 );
	return {
		split, ground: spec.rest, walls, escape: null, entrance: null,
		door: { wall: best.i, s: door.s, e, n: n_, heading: Math.atan2( ox, oy ), sill, wide: door.w, steps, kind, out: Math.min( LANDING + ( steps - 1 ) * TREAD, space ), gap, side: Math.min( left, wide - left ), left, right: wide - left },
	};

}

// How many whole tiles go on a wall, and whether a part of one beside them comes nearer its length.
function baysOf( spec, l, bayOf ) {

	const more = ( spec.more[ 1 ] - spec.more[ 0 ] ) / WIDE;
	let best = null;
	for ( const bays of [ Math.max( 1, Math.floor( l / bayOf ) ), Math.ceil( l / bayOf ) ] ) for ( const extra of [ 0, more ] ) {

		const off = Math.abs( Math.log( l / bayOf / ( bays + extra ) ) ) + ( extra ? 0.04 : 0 );
		if ( ! best || off < best.off ) best = { off, bays, extra };

	}
	return best;

}

// A wall's whole tiles, the one with the door among them (`which`), and the part of one before or after.
function whole( spec, l, bays, extra, before, which = - 1 ) {

	const w = l / ( bays + extra ), from = before ? extra * w : 0, out = pieces( bays, w, j => ( { ground: j === which ? spec.tile : spec.rest, upper: null } ) );
	for ( const piece of out ) { piece.s0 += from; piece.s1 += from; }
	if ( extra ) out[ before ? 'unshift' : 'push' ]( { s0: before ? 0 : bays * w, s1: before ? from : l, u0: spec.more[ 0 ] / WIDE, u1: spec.more[ 1 ] / WIDE, ground: spec.rest, upper: null } );
	return { pieces: out, from, w };

}

// The part of a tile whose own width comes nearest a wall's.
const nearest = ( parts, l, k ) => parts.reduce( ( best, part ) => Math.abs( Math.log( l / ( part[ 1 ] - part[ 0 ] ) / k ) ) < Math.abs( Math.log( l / ( best[ 1 ] - best[ 0 ] ) / k ) ) ? part : best );
