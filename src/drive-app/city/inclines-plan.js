// Hill railways on the open map (funiculars, inclines, Valparaiso's ascensores): where each one runs, how high its track lies on
// the hill, how its two cars pass, and which ends want a station (inclines.js draws them). Plain JS, tested in node
// (scripts/test-city-inclines.mjs).
import { spotOn } from './cableways.js';
import { joinTracks } from './coasters.js';

export const isIncline = p => p.subtype === 'rail' && p.class === 'funicular' && ! /is_abandoned|is_disused|is_under_construction/.test( p.rail_flags ?? '' );

// What some are painted, by name; the rest have one of PAINTS.
const KNOWN = [ [ /duquesne/i, 0xb02a26 ], [ /monongahela/i, 0xd9a92c ], [ /angels flight/i, 0xd8691f ], [ /bica|glória|gloria|lavra/i, 0xe3b12c ], [ /fløibanen/i, 0xb3262b ], [ /montmartre/i, 0xc4c9c6 ], [ /sikl|budav/i, 0x8d3a2c ], [ /uspinjača/i, 0x2f5fa3 ] ];
const PAINTS = [ 0xb23a2a, 0x2f6f9f, 0xdca52e, 0x3f7f4c, 0x8a3f6b, 0xd4662c ];
const HOUSES = [ 0xb8402c, 0xd6a83c, 0x4c8c94, 0x7f9a4a, 0x8f4a3a, 0xc9b78c ];

const long = line => line.reduce( ( sum, p, i ) => i ? sum + Math.hypot( p[ 0 ] - line[ i - 1 ][ 0 ], p[ 1 ] - line[ i - 1 ][ 1 ] ) : 0, 0 );
const seedOf = text => { let h = 7; for ( const c of text ) h = ( h * 31 + c.charCodeAt( 0 ) ) >>> 0; return h; };

export function offLine( line, x, y ) {

	let best = Infinity;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], ex = line[ i ][ 0 ] - ax, ey = line[ i ][ 1 ] - ay, l = ex * ex + ey * ey || 1, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / l ) );
		best = Math.min( best, Math.hypot( ax + ex * t - x, ay + ey * t - y ) );

	}

	return best;

}

/**
 * The hill railways whose middle is in the square.
 * @param pieces { name, line: [ [ x, y ] ... ], tunnel: whether it's underground, bridge } a line can be cut where a tile of the map ends
 * @param lie( x, y ) the ground's height; half: the square's half side; onStreet( x, y ), taken( x, y ): whether a road, or a building or a road, is there
 * @returns [ { name, paint, house, span: between the two tracks, loop: whether they're one but where the cars pass, street,
 *   spots: [ [ x, y, the track's height, the ground's at its highest across it, whether it's in a tunnel, the ground at its lowest ] ... ] from its foot up, ends: [ whether its foot and its head want a station ] } ]
 */
export function planInclines( pieces, { lie, half, onStreet = () => false, taken = () => false } ) {

	const dark = pieces.filter( p => p.tunnel ).map( p => p.line ), over = pieces.filter( p => p.bridge ).map( p => p.line ), near = ( lines, x, y ) => lines.some( line => offLine( line, x, y ) < 1.2 );
	const tracks = joinTracks( pieces ).map( ( { name, line } ) => ( { name, line, all: long( line ) } ) ).filter( t => t.all > 18 && t.all < 5000 ).sort( ( a, b ) => b.all - a.all || a.line[ 0 ][ 0 ] - b.line[ 0 ][ 0 ] );
	const kept = [];
	for ( const track of tracks ) {

		// (Its twin beside it, or one side of where they pass: one railway.)
		const at = [ 0.1, 0.3, 0.5, 0.7, 0.9 ].map( t => spotOn( track.line, track.all * t ) );
		const beside = kept.find( other => at.every( p => offLine( other.line, ...p ) < 13 ) );
		if ( ! beside ) { kept.push( track ); continue; }
		if ( track.all < beside.all * 0.75 ) { beside.loop = true; continue; }
		beside.twin ??= track.line;

	}

	const made = [];
	for ( const { name, line: first, all: whole, twin, loop } of kept ) {

		let line = first, span = 3.6;
		if ( twin ) {

			// (Down the middle of the two.)
			const [ mx, my ] = spotOn( line, whole / 2 ), apart = offLine( twin, mx, my );
			span = Math.max( 3.2, Math.min( 6, apart ) );
			line = line.map( ( [ x, y ] ) => { const [ qx, qy ] = closest( twin, x, y ); return [ ( x + qx ) / 2, ( y + qy ) / 2 ]; } );

		}

		const all = long( line ), [ mx, my ] = spotOn( line, all / 2 );
		if ( mx < - half || mx >= half || my < - half || my >= half ) continue;
		if ( lie( ...line[ 0 ] ) > lie( ...line.at( - 1 ) ) ) line = line.slice().reverse();
		const n = Math.max( 6, Math.round( all / ( all > 500 ? 6 : 3 ) ) ), spots = [];
		for ( let i = 0; i <= n; i ++ ) {

			// (The ground right across it: a hill that falls to one side must not stand over its track, nor its walls end in the air.)
			const [ x, y ] = spotOn( line, all * i / n ), p = spotOn( line, Math.max( 0, all * i / n - 2 ) ), q = spotOn( line, Math.min( all, all * i / n + 2 ) ), l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1, c = ( q[ 0 ] - p[ 0 ] ) / l, s = ( q[ 1 ] - p[ 1 ] ) / l;
			const across = [ - 1, - 0.5, 0, 0.5, 1 ].map( k => lie( x - s * k * ( span / 2 + 2.3 ), y + c * k * ( span / 2 + 2.3 ) ) );
			spots.push( [ x, y, 0, Math.max( ...across ), near( dark, x, y ) ? 1 : 0, near( over, x, y ) ? 1 : 0, Math.min( ...across ) ] );

		}
		const street = spots.filter( s => onStreet( s[ 0 ], s[ 1 ] ) ).length > n * 0.55;
		level( spots, street );
		const seed = seedOf( name || `${ Math.round( spots[ 0 ][ 0 ] ) }` ), ends = [ 0, n ].map( ( i, k ) => {

			const [ x, y ] = spots[ i ], [ px, py ] = spots[ k ? n - 1 : 1 ], l = Math.hypot( x - px, y - py ) || 1, u = [ ( x - px ) / l, ( y - py ) / l ];
			return ! street && ! spots[ i ][ 4 ] && ! [ 0, 2.5, 5 ].some( d => [ - 2, 0, 2 ].some( a => taken( x + u[ 0 ] * d - u[ 1 ] * a, y + u[ 1 ] * d + u[ 0 ] * a ) ) );

		} );
		made.push( { name, paint: KNOWN.find( ( [ re ] ) => re.test( name ) )?.[ 1 ] ?? PAINTS[ seed % PAINTS.length ], house: HOUSES[ ( seed >> 3 ) % HOUSES.length ], span, loop: ! twin && ( !! loop || all > 300 ), street, ends, spots: spots.map( s => [ ...s.slice( 0, 5 ), s[ 6 ] ] ) } );

	}

	return made;

}

function closest( line, x, y ) {

	let best = [ Infinity ];
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], ex = line[ i ][ 0 ] - ax, ey = line[ i ][ 1 ] - ay, l = ex * ex + ey * ey || 1, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / l ) ), off = Math.hypot( ax + ex * t - x, ay + ey * t - y );
		if ( off < best[ 0 ] ) best = [ off, ax + ex * t, ay + ey * t ];

	}

	return best.slice( 1 );

}

// The track's height: along the hill, its bumps bridged and its corners eased; straight through a tunnel and over a bridge.
function level( spots, street ) {

	const n = spots.length - 1, lift = street ? 0.04 : 0.45, y = spots.map( s => s[ 3 ] + lift ), free = spots.map( s => !! s[ 4 ] );
	for ( const k of [ 4, 5 ] ) for ( let i = 0; i <= n; i ++ ) if ( spots[ i ][ k ] ) {

		let j = i;
		while ( j < n && spots[ j + 1 ][ k ] ) j ++;
		const a = Math.max( 0, i - 1 ), b = Math.min( n, j + 1 );
		for ( let m = a + 1; m < b; m ++ ) { const straight = y[ a ] + ( y[ b ] - y[ a ] ) * ( m - a ) / ( b - a ); y[ m ] = k === 4 ? straight : Math.max( y[ m ], straight ); }
		i = j;

	}
	if ( ! street ) for ( let pass = 0; pass < 60; pass ++ ) for ( let i = 1; i < n; i ++ ) { const eased = ( y[ i - 1 ] + y[ i + 1 ] ) / 2; y[ i ] = free[ i ] ? eased : Math.min( spots[ i ][ 3 ] + 14, Math.max( spots[ i ][ 3 ] + 0.3, eased ) ); }
	spots.forEach( ( s, i ) => { s[ 2 ] = y[ i ]; } );

}

/** How far each side of the middle the two cars' tracks lie, `d` of the way along `all` m: as far as they pass, or together but there. */
export function apart( { span, loop }, d, all ) {

	if ( ! loop ) return span / 2;
	const t = Math.max( 0, Math.min( 1, ( Math.min( 90, all * 0.2 ) - Math.abs( d - all / 2 ) ) / Math.min( 45, all * 0.1 ) ) );
	return span / 2 * t * t * ( 3 - 2 * t );

}

/** The ground a hill railway wants clear: a ring `wide` m each side of its line, and round the stations it's given. */
export function stripRound( spots, wide, ends = [] ) {

	const last = spots.length - 1, left = [], right = [];
	spots.forEach( ( [ x, y ], i ) => {

		const p = spots[ Math.max( 0, i - 1 ) ], q = spots[ Math.min( last, i + 1 ) ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1, c = ( q[ 0 ] - p[ 0 ] ) / l, s = ( q[ 1 ] - p[ 1 ] ) / l;
		const on = i === 0 && ends[ 0 ] ? - 8 : i === last && ends[ 1 ] ? 8 : 0;
		left.push( [ x + c * on - s * wide, y + s * on + c * wide ] );
		right.push( [ x + c * on + s * wide, y + s * on - c * wide ] );

	} );
	return [ ...left, ...right.reverse() ];

}
