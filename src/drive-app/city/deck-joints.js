// How a bridge's pieces fit together, for build.js (its decks) and bridges.js (what stands on and under
// them). A bridge comes as many roads, a new one every 50 m or so and at every fork, each drawn as a strip
// of its own: cut square at their ends they leave an open wedge at every bend, and each strip's railings
// run on across whatever deck lies beside it.
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-bridges.mjs).

const SQUARE = 24;
// Past this (radians) two pieces that meet are a corner, not one road bending.
const BEND = 1.2;

/**
 * Where decks meet end to end.
 * @param roads the city's: [ line (dm), width, kind, deck heights (dm), , ramp, bored ]
 * @returns ( road's index, 0 its start or 1 its end ) => null, or { key: the joint's, next: [ x, y ] or null: which way
 *   the road it runs on into leaves, half: half the width there (the two's average, so one narrows into the other) }
 */
export function deckJoints( roads ) {

	const joints = new Map();
	for ( const [ road, [ line, width, kind, heights, , , bored ] ] of roads.entries() ) {

		if ( line.length < 4 || bored === 1 || bored === 3 ) continue;
		const last = line.length - 2;
		for ( const [ end, k, j ] of [ [ 0, 0, 2 ], [ 1, last, last - 2 ] ] ) {

			const key = `${ line[ k ] },${ line[ k + 1 ] }`, x = line[ j ] - line[ k ], y = line[ j + 1 ] - line[ k + 1 ], long = Math.hypot( x, y );
			if ( ! long ) continue;
			if ( ! joints.has( key ) ) joints.set( key, [] );
			joints.get( key ).push( { road, end, x: x / long, y: y / long, width, path: kind === 'path', deck: !! heights } );

		}

	}

	const found = new Map();
	for ( const [ key, arms ] of joints ) {

		if ( arms.length < 2 || ! arms.some( a => a.deck ) ) continue;
		// Each arm's straightest way on; two that are each other's are one road.
		const turn = ( a, b ) => Math.PI - Math.acos( Math.max( - 1, Math.min( 1, a.x * b.x + a.y * b.y ) ) );
		const on = arms.map( a => arms.filter( b => b !== a && b.path === a.path ).reduce( ( best, b ) => ! best || turn( a, b ) < turn( a, best ) ? b : best, null ) );
		arms.forEach( ( a, i ) => {

			const b = on[ i ], one = b && on[ arms.indexOf( b ) ] === a && turn( a, b ) < BEND;
			// (One's narrowed into the other only where nothing else joins, and never a street on the ground.)
			found.set( a.road * 2 + a.end, { key, next: a.deck && one ? [ b.x, b.y ] : null, half: one && arms.length === 2 && a.deck && b.deck ? ( a.width + b.width ) / 4 : a.width / 2 } );

		} );

	}

	return ( road, end ) => found.get( road * 2 + end ) ?? null;

}

/**
 * The decks by where they are.
 * @returns { on( x, y, up, but, { path, inset } ): whether another deck than road `but` lies there within a metre of
 *   height `up`, `inset` m in from its edge (path: false leaves footways out); among( x, y, up ): whether that's
 *   in the way on a roadway's deck; across( x, y, up, but ): whether that's well inside another roadway, near its
 *   height, where a railing would bar the way; below( x, y, up, but ): whether one passes there more than 3 m under it }
 */
export function deckGrid( roads ) {

	const cells = new Map();
	for ( const [ road, [ line, width, kind, heights, , , bored ] ] of roads.entries() ) if ( heights && ! bored ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const x = line[ k ] / 10, y = line[ k + 1 ] / 10, ex = line[ k + 2 ] / 10 - x, ey = line[ k + 3 ] / 10 - y, half = width / 2;
		if ( ! ex && ! ey ) continue;
		const piece = { road, x, y, ex, ey, half, path: kind === 'path', h: heights[ k / 2 ] / 10, rise: ( heights[ k / 2 + 1 ] - heights[ k / 2 ] ) / 10 };
		for ( let c = Math.floor( ( Math.min( x, x + ex ) - half ) / SQUARE ); c <= Math.floor( ( Math.max( x, x + ex ) + half ) / SQUARE ); c ++ ) for ( let r = Math.floor( ( Math.min( y, y + ey ) - half ) / SQUARE ); r <= Math.floor( ( Math.max( y, y + ey ) + half ) / SQUARE ); r ++ ) {

			const key = c * 65536 + r;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( piece );

		}

	}

	const some = ( x, y, but, inset, test ) => {

		for ( const p of cells.get( Math.floor( x / SQUARE ) * 65536 + Math.floor( y / SQUARE ) ) ?? [] ) {

			if ( p.road === but ) continue;
			const l2 = p.ex * p.ex + p.ey * p.ey, t = ( ( x - p.x ) * p.ex + ( y - p.y ) * p.ey ) / l2;
			if ( t < 0 || t > 1 || Math.abs( ( y - p.y ) * p.ex - ( x - p.x ) * p.ey ) / Math.sqrt( l2 ) > p.half - inset ) continue;
			if ( test( p, p.h + p.rise * t ) ) return true;

		}

		return false;

	};
	return {
		on: ( x, y, up, but, { path = true, inset = 0.25 } = {} ) => some( x, y, but, inset, ( p, h ) => ( path || ! p.path ) && Math.abs( h - up ) < 1 ),
		across: ( x, y, up, but ) => some( x, y, but, 1, ( p, h ) => ! p.path && Math.abs( h - up ) < 2.5 ),
		among: ( x, y, up ) => some( x, y, - 1, 0, ( p, h ) => ! p.path && Math.abs( h - up ) < 5 ),
		below: ( x, y, up, but ) => some( x, y, but, - 0.8, ( p, h ) => h < up - 3 ),
	};

}

// The outline round some points ([ x, height, z ]), seen from above: what a joint's filled in to.
export function outline( points ) {

	const list = [ ...points ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] || a[ 2 ] - b[ 2 ] );
	const side = from => {

		const out = [];
		for ( const p of from ) {

			while ( out.length > 1 && ( out[ out.length - 1 ][ 0 ] - out[ out.length - 2 ][ 0 ] ) * ( p[ 2 ] - out[ out.length - 2 ][ 2 ] ) - ( out[ out.length - 1 ][ 2 ] - out[ out.length - 2 ][ 2 ] ) * ( p[ 0 ] - out[ out.length - 2 ][ 0 ] ) <= 1e-6 ) out.pop();
			out.push( p );

		}

		out.pop();
		return out;

	};
	return [ ...side( list ), ...side( list.reverse() ) ];

}
