// What hangs from a wire, on the open map: cable cars, gondolas and chairlifts, with where each one's towers stand and how high
// its cable runs over the ground there (cable-cars.js draws them). Plain JS, tested in node (scripts/test-city-cableways.mjs).
import { joinTracks } from './coasters.js';

// high: a tower's height, and how high the cable comes in at the ends (m); sag: how far it hangs between two, as a share of the way;
// clear: how far over the ground it stays; apart: how far apart its towers are where the map has none (0: it goes without);
// wide: between the way out and the way back; speed (m/s); every: how far apart its cabins are (a cable car has two, to and fro).
export const LIFTS = {
	cable_car: { high: 40, end: 9, sag: 0.03, clear: 15, apart: 0, wide: 8.4, speed: 7.5 },
	gondola: { high: 17, end: 5.4, sag: 0.018, clear: 8, apart: 230, wide: 5.2, speed: 5, every: 75 },
	chair_lift: { high: 10.5, end: 3.9, sag: 0.012, clear: 5, apart: 130, wide: 4.4, speed: 2.5, every: 26 },
};
const KIND = { cable_car: 'cable_car', gondola: 'gondola', mixed_lift: 'gondola', chair_lift: 'chair_lift' };

// Ones whose towers are known, by name: their heights in turn from the west or south end, how high the cable comes in at each end, how
// far into its station it goes on past where the map ends it (its stations being landmarks, icon-places.js), and its cabins' colour.
const KNOWN = [ { name: /roosevelt island tram/i, high: [ 52, 72, 72 ], ends: [ 15, 9 ], into: 11, paint: 0xb3202a } ];

export const isCableway = p => p.class in KIND;

const long = line => line.reduce( ( sum, p, i ) => i ? sum + Math.hypot( p[ 0 ] - line[ i - 1 ][ 0 ], p[ 1 ] - line[ i - 1 ][ 1 ] ) : 0, 0 );

// How far along a line a spot is, and how far off it.
function onLine( line, [ x, y ] ) {

	let gone = 0, best = { off: Infinity, d: 0 };
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], ex = line[ i ][ 0 ] - ax, ey = line[ i ][ 1 ] - ay, l = Math.hypot( ex, ey );
		if ( ! l ) continue;
		const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / l / l ) ), off = Math.hypot( ax + ex * t - x, ay + ey * t - y );
		if ( off < best.off ) best = { off, d: gone + l * t };
		gone += l;

	}

	return best;

}

export function spotOn( line, d ) {

	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], l = Math.hypot( bx - ax, by - ay );
		if ( d <= l || i === line.length - 1 ) { const t = l ? Math.min( 1, d / l ) : 0; return [ ax + ( bx - ax ) * t, ay + ( by - ay ) * t ]; }
		d -= l;

	}

	return line[ 0 ];

}

/**
 * The cableways whose middle is in the square.
 * @param pieces { kind (the map's class), name, line: [ [ x, y ] ... ] }: a line can be cut where a tile of the map ends
 * @param towers where the map has one's towers: [ [ x, y ] ... ]
 * @param lie( x, y ) the ground's height; half: the square's half side
 * @returns [ { kind, name, paint, stops: [ [ x, y, the ground's height, the cable's ] ... ] } ], stops[ 0 ] and the last its stations
 */
export function planCableways( pieces, towers, { lie, half } ) {

	const made = [];
	for ( const kind of Object.keys( LIFTS ) ) for ( const { name, line: drawn } of joinTracks( pieces.filter( p => KIND[ p.kind ] === kind ) ) ) {

		// (Always from the west, or the south, so that it's the same whichever way it was drawn.)
		const [ a, b ] = [ drawn[ 0 ], drawn.at( - 1 ) ], line = b[ 0 ] - a[ 0 ] < - 1 || Math.abs( b[ 0 ] - a[ 0 ] ) <= 1 && b[ 1 ] < a[ 1 ] ? drawn.slice().reverse() : drawn;
		const all = long( line ), lift = LIFTS[ kind ], [ mx, my ] = spotOn( line, all / 2 );
		if ( all < 90 || all > 6000 || mx < - half || mx >= half || my < - half || my >= half ) continue;
		// (The way back, where it's drawn as a line of its own.)
		if ( made.some( other => other.kind === kind && Math.hypot( other.middle[ 0 ] - mx, other.middle[ 1 ] - my ) < 14 ) ) continue;
		const known = KNOWN.find( k => k.name.test( name ) );
		let at = towers.map( p => onLine( line, p ) ).filter( p => p.off < 8 && p.d > 12 && p.d < all - 12 ).map( p => p.d );
		// (Where it bends, it must be over one.)
		let gone = 0;
		for ( let i = 1; i < line.length - 1; i ++ ) {

			const [ [ px, py ], [ x, y ], [ qx, qy ] ] = [ line[ i - 1 ], line[ i ], line[ i + 1 ] ];
			gone += Math.hypot( x - px, y - py );
			const turn = Math.abs( ( x - px ) * ( qy - y ) - ( y - py ) * ( qx - x ) ) / ( Math.hypot( x - px, y - py ) * Math.hypot( qx - x, qy - y ) || 1 );
			if ( turn > 0.05 && gone > 25 && gone < all - 25 && ! at.some( d => Math.abs( d - gone ) < 25 ) ) at.push( gone );

		}
		at = [ 0, ...at.sort( ( p, q ) => p - q ).filter( ( d, i, list ) => ! i || d - list[ i - 1 ] > 8 ), all ];
		if ( lift.apart ) at = at.flatMap( ( d, i ) => { const more = i ? Math.round( ( d - at[ i - 1 ] ) / lift.apart / 1.35 ) : 0; return [ ...Array.from( { length: Math.max( 0, more ) }, ( _, k ) => at[ i - 1 ] + ( d - at[ i - 1 ] ) * ( k + 1 ) / ( more + 1 ) ), d ]; } );
		const last = at.length - 1, tall = known?.high.length === last - 1 ? known.high : null;
		const stops = at.map( ( d, i ) => { const p = spotOn( line, d ), ground = Math.max( 0, lie( ...p ) ); return [ ...p, ground, ground + ( ! i || i === last ? known?.ends?.[ i ? 1 : 0 ] ?? lift.end : tall?.[ i - 1 ] ?? lift.high ) ]; } );
		if ( known?.into ) for ( const [ s, t ] of [ [ stops[ 0 ], stops[ 1 ] ], [ stops[ last ], stops[ last - 1 ] ] ] ) { const l = Math.hypot( s[ 0 ] - t[ 0 ], s[ 1 ] - t[ 1 ] ), k = known.into / l; s[ 0 ] += ( s[ 0 ] - t[ 0 ] ) * k; s[ 1 ] += ( s[ 1 ] - t[ 1 ] ) * k; }
		if ( ! tall ) raise( stops, lift, lie );
		made.push( { kind, name, middle: [ mx, my ], ...( known?.paint ? { paint: known.paint } : {} ), stops } );

	}

	return made.map( ( { middle, ...rest } ) => rest );

}

/** How high the cable is `t` of the way (0 to 1) between two of a cableway's towers. */
export const hang = ( p, q, t, sag ) => p[ 3 ] + ( q[ 3 ] - p[ 3 ] ) * t - 4 * sag * Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) * t * ( 1 - t );

// Its towers made tall enough for the cable to clear the ground between them (less so near the stations).
function raise( stops, { sag, clear }, lie ) {

	const last = stops.length - 1, most = stops.map( s => s[ 3 ] + 45 );
	for ( let pass = 0; pass < 8; pass ++ ) {

		let done = true;
		for ( let i = 1; i <= last; i ++ ) {

			const p = stops[ i - 1 ], q = stops[ i ], far = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), n = Math.max( 2, Math.round( far / 25 ) );
			let lack = 0;
			for ( let k = 1; k < n; k ++ ) {

				const t = k / n, ends = Math.min( i === 1 ? t * far : Infinity, i === last ? ( 1 - t ) * far : Infinity );
				lack = Math.max( lack, Math.max( 0, lie( p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ) ) + Math.min( clear, ends * 0.12 ) - hang( p, q, t, sag ) );

			}

			if ( lack < 0.3 ) continue;
			done = false;
			if ( i > 1 ) p[ 3 ] = Math.min( most[ i - 1 ], p[ 3 ] + lack );
			if ( i < last ) q[ 3 ] = Math.min( most[ i ], q[ 3 ] + lack );

		}

		if ( done ) return;

	}

}
