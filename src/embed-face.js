// The side faces anchor rods can be set in (embed-design.js face), December 2026: a pour's, an
// extruded pour's or an existing structure's, tier by tier, numbered as an extruded pour's faces are
// (extrude-design.js extrudeFaces: round each tier's outline from its first point, the bottom tier
// first). And where a face's anchor rods are: their middle on it, which way is out and which is
// across, for the editor (embed.js), the takeoff's checks (takeoff-design.js embedConcrete) and the
// MCP (add_embed's face: a number or north, east, south or west).
//
// Pure: no three.js, no DOM.

import { levelsOf, tiersOnSite } from './pour-works.js';

const r3 = v => Math.round( v * 1000 ) / 1000 + 0;
export const COMPASS = { north: 0, east: 90, south: 180, west: 270 };

// Its side faces on the site: [ { n, tier, a, b ([ east, north ]), mid, dir (a to b), out (outward),
// right (across it to the right, seen from outside), length, bottom, top, bearing (of out, degrees
// clockwise from north) } ]. pour: as saved (or the editor's config); items: the layout's.
export function sideFaces( pour, items, levels = levelsOf( pour, items ) ) {

	const faces = [];
	tiersOnSite( pour, items, levels ).forEach( ( tier, k ) => {

		for ( const ring of tier.rings.slice( 0, 1 ) ) {

			const turn = signedArea( ring ) >= 0 ? 1 : - 1;
			for ( let i = 0; i < ring.length; i ++ ) {

				const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
				const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
				if ( length < 1e-6 ) continue;
				const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
				// Anticlockwise (east, north), the concrete's on the left: out is to the right.
				const out = [ turn * dir[ 1 ], - turn * dir[ 0 ] ];
				const right = [ - out[ 1 ], out[ 0 ] ];
				const bearing = ( Math.atan2( out[ 0 ], out[ 1 ] ) * 180 / Math.PI + 360 ) % 360;
				faces.push( { n: faces.length + 1, tier: k + 1, a, b, mid: [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], dir, out, right, length, bottom: tier.bottom, top: tier.top, bearing: Math.round( bearing * 10 ) / 10, ring } );

			}

		}

	} );
	return faces;

}

// A face by a word: north, east, south or west (its outward way within 45°), the one whose height
// takes in `level` (else the tallest), the outermost of those. Or null.
export function faceTowards( faces, word, level = null ) {

	const bearing = COMPASS[ String( word ).trim().toLowerCase() ];
	if ( bearing === undefined ) return null;
	const off = f => Math.abs( ( ( f.bearing - bearing + 540 ) % 360 ) - 180 );
	const facing = faces.filter( f => off( f ) < 45 );
	if ( ! facing.length ) return null;
	const at = level === null ? [] : facing.filter( f => level >= f.bottom - 1e-6 && level <= f.top + 1e-6 );
	const pool = at.length ? at : facing;
	const outermost = f => f.mid[ 0 ] * Math.sin( bearing * Math.PI / 180 ) + f.mid[ 1 ] * Math.cos( bearing * Math.PI / 180 );
	return pool.reduce( ( best, f ) => ! best || outermost( f ) > outermost( best ) + 1e-6 || ( Math.abs( outermost( f ) - outermost( best ) ) < 1e-6 && ( f.top - f.bottom ) > ( best.top - best.bottom ) ) ? f : best, null );

}

// The face a point clicked on is on, or null: [ east, north ], level. Within `inside` m in from it or
// `outside` m out (on a new pour's forms, which stand about 0.11 m off it), along it, above its
// bottom and below the concrete's top by more than `inside`; the nearest.
export function faceAt( faces, [ east, north ], level, top, { inside = 0.04, outside = 0.2 } = {} ) {

	if ( level > top - inside ) return null;
	let best = null, least = Infinity;
	for ( const f of faces ) {

		if ( level < f.bottom + 0.02 || level > f.top + 1e-6 ) continue;
		const [ de, dn ] = [ east - f.a[ 0 ], north - f.a[ 1 ] ];
		const t = de * f.dir[ 0 ] + dn * f.dir[ 1 ];
		if ( t < - 1e-6 || t > f.length + 1e-6 ) continue;
		const out = de * f.out[ 0 ] + dn * f.out[ 1 ];
		if ( out < - inside || out > outside ) continue;
		if ( Math.abs( out ) < least ) {

			least = Math.abs( out );
			best = f;

		}

	}

	return best;

}

// Where rods with `params` (normalised) sit on their face: { face, origin ([ east, north, level ]),
// out, right, turn, rings (the face, in the rods' frame [ u, v ]: for the edge checks), depth (m into
// the concrete behind the plate's middle) } or null where there's no such face. top: the concrete's
// top, which `below` is measured down from.
export function facePlacement( params, faces, top ) {

	const face = faces.find( f => f.n === params.face );
	if ( ! face ) return null;
	const level = top - params.below;
	const origin = [ face.mid[ 0 ] + face.right[ 0 ] * params.along, face.mid[ 1 ] + face.right[ 1 ] * params.along, level ];
	// The face from the plate's middle, across (x) and up (y), turned back into the pattern's frame.
	const across = p => ( p[ 0 ] - origin[ 0 ] ) * face.right[ 0 ] + ( p[ 1 ] - origin[ 1 ] ) * face.right[ 1 ];
	const [ x0, x1 ] = [ across( face.a ), across( face.b ) ].sort( ( p, q ) => p - q );
	const [ y0, y1 ] = [ face.bottom - level, face.top - level ];
	const r = params.turn * Math.PI / 180;
	// Its pattern is turned clockwise (seen from outside) by turn: back anticlockwise.
	const back = ( [ x, y ] ) => [ r3( x * Math.cos( r ) - y * Math.sin( r ) ), r3( x * Math.sin( r ) + y * Math.cos( r ) ) ];
	const rings = [ [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ].map( back ) ];
	// How far in the concrete runs behind it: to the far side of its tier's outline.
	const depth = Math.max( ...face.ring.map( p => ( origin[ 0 ] - p[ 0 ] ) * face.out[ 0 ] + ( origin[ 1 ] - p[ 1 ] ) * face.out[ 1 ] ) );
	return { face, origin: origin.map( r3 ), out: face.out, right: face.right, turn: params.turn, rings, depth: r3( depth ) };

}

// Words for a face: "face 8 (west, tier 2)".
export function faceWords( face ) {

	const names = Object.entries( COMPASS );
	const [ name ] = names.reduce( ( best, entry ) => Math.abs( ( ( face.bearing - entry[ 1 ] + 540 ) % 360 ) - 180 ) < Math.abs( ( ( face.bearing - best[ 1 ] + 540 ) % 360 ) - 180 ) ? entry : best, names[ 0 ] );
	return `face ${ face.n } (${ name }${ face.tier > 1 ? `, tier ${ face.tier }` : '' })`;

}

function signedArea( ring ) {

	let sum = 0;
	for ( let i = 0; i < ring.length; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ];

	}

	return sum / 2;

}
