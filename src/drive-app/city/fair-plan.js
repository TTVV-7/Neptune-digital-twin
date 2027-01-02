// A fairground: where its rides and stalls go. The map brings a park's edge, its roller coasters' tracks and the buildings in it
// (city.fair, place.js); its other rides are seldom mapped, so its open ground is filled with ones of the kinds such places have,
// clear of the buildings, the streets, the paths and the tracks. Plain JS, tested in node (scripts/test-city-fair.mjs).
import { planCoaster } from './coasters.js';

const CELL = 2, MOST_RIDES = 26, MOST_STALLS = 50, OVER_ROAD = 5.8;
// The kinds and how much room each wants (m from its middle), biggest first.
export const RIDES = { bumpers: 10.5, wheel: 9.5, swings: 9.5, carousel: 9, octopus: 8.6, ship: 8, cups: 7, drop: 4.6 };
// The best known rides, where they really are, and how many times an ordinary one's size: Santa Monica's wheel, out at the end of its park.
const KNOWN = [ { kind: 'wheel', at: [ 34.00838, - 118.49824 ], size: 1.55 } ];
const ORDER = [ 'carousel', 'swings', 'bumpers', 'wheel', 'drop', 'octopus', 'ship', 'cups' ];
const hash = ( a, b = 0 ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * @param city its record: fair { rings, coasters }, buildings, roads, landmarks, size
 * @returns { coasters: [ planCoaster()'s ], rides: [ { kind, e, n, turn, seed } ], stalls: [ { e, n, turn, seed } ], clear( x, y ) }
 */
export function planFair( city ) {

	const { rings = [], coasters = [], wet = [] } = city.fair, half = city.size[ 0 ] / 2;
	const parks = rings.map( ring => { const out = []; for ( let i = 0; i + 1 < ring.length; i += 2 ) out.push( [ ring[ i ] / 10, ring[ i + 1 ] / 10 ] ); return out; } );
	const tracks = coasters.map( ( [ name, closed, line ] ) => { const out = []; for ( let i = 0; i + 1 < line.length; i += 2 ) out.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] ); return { name, closed: !! closed, line: out }; } );
	const all = [ ...parks.flat(), ...tracks.flatMap( t => t.line ) ];
	if ( ! all.length ) return { coasters: [], rides: [], stalls: [], clear: () => true };
	let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
	for ( const [ x, y ] of all ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
	x0 = Math.max( x0, - half - 200 ) - 20; y0 = Math.max( y0, - half - 200 ) - 20; x1 = Math.min( x1, half + 200 ) + 20; y1 = Math.min( y1, half + 200 ) + 20;
	const columns = Math.max( 1, Math.ceil( ( x1 - x0 ) / CELL ) ), rows = Math.max( 1, Math.ceil( ( y1 - y0 ) / CELL ) );
	// What's on each cell: 0 nothing, 1 a building, 2 a street, 3 a path, 4 a track, 5 a landmark, 6 water; and which park it's in.
	const on = new Uint8Array( columns * rows ), park = new Uint8Array( columns * rows );
	const fill = ( ring, into, value ) => {

		let low = Infinity, high = - Infinity;
		for ( const [ , y ] of ring ) { low = Math.min( low, y ); high = Math.max( high, y ); }
		for ( let r = Math.max( 0, Math.floor( ( low - y0 ) / CELL ) ); r <= Math.min( rows - 1, Math.floor( ( high - y0 ) / CELL ) ); r ++ ) {

			const y = y0 + ( r + 0.5 ) * CELL, cuts = [];
			for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ j ], [ bx, by ] = ring[ i ]; if ( ay > y !== by > y ) cuts.push( ax + ( y - ay ) / ( by - ay ) * ( bx - ax ) ); }
			cuts.sort( ( a, b ) => a - b );
			for ( let k = 0; k + 1 < cuts.length; k += 2 ) for ( let c = Math.max( 0, Math.ceil( ( cuts[ k ] - x0 ) / CELL - 0.5 ) ); c <= Math.min( columns - 1, Math.floor( ( cuts[ k + 1 ] - x0 ) / CELL - 0.5 ) ); c ++ ) into[ r * columns + c ] = value;

		}

	};
	const dab = ( x, y, reach, value ) => {

		for ( let r = Math.max( 0, Math.floor( ( y - reach - y0 ) / CELL ) ); r <= Math.min( rows - 1, Math.floor( ( y + reach - y0 ) / CELL ) ); r ++ ) for ( let c = Math.max( 0, Math.floor( ( x - reach - x0 ) / CELL ) ); c <= Math.min( columns - 1, Math.floor( ( x + reach - x0 ) / CELL ) ); c ++ ) {

			if ( Math.hypot( x0 + ( c + 0.5 ) * CELL - x, y0 + ( r + 0.5 ) * CELL - y ) <= reach + 0.6 && ( ! on[ r * columns + c ] || value < on[ r * columns + c ] ) ) on[ r * columns + c ] = value;

		}

	};
	const sweep = ( line, reach, value ) => { for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / CELL ) ); for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n; if ( x > x0 - reach && x < x1 + reach && y > y0 - reach && y < y1 + reach ) dab( x, y, reach, value ); } } };
	parks.forEach( ( ring, i ) => fill( ring, park, Math.min( 255, i + 1 ) ) );
	for ( const track of tracks ) sweep( track.line, 2.4, 4 );
	for ( const { at: [ e, n ], size } of city.landmarks ?? [] ) dab( e, n, Math.max( ...size ) / 2 + 2, 5 );
	const pairs = line => { const out = []; for ( let i = 0; i + 1 < line.length; i += 2 ) out.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] ); return out; };
	for ( const ring of wet ) fill( pairs( ring ), on, 6 );
	for ( const [ line, width, kind, high ] of city.roads ) if ( ! high ) sweep( pairs( line ), kind === 'path' ? width / 2 : width / 2 + ( width >= 6 ? 2.6 : 0.4 ), kind === 'path' ? 3 : 2 );
	for ( const [ ring ] of city.buildings ) if ( ring[ 0 ] / 10 > x0 - 200 && ring[ 0 ] / 10 < x1 + 200 && ring[ 1 ] / 10 > y0 - 200 && ring[ 1 ] / 10 < y1 + 200 ) fill( pairs( ring ), on, 1 );

	const cell = ( x, y ) => { const c = Math.floor( ( x - x0 ) / CELL ), r = Math.floor( ( y - y0 ) / CELL ); return c < 0 || r < 0 || c >= columns || r >= rows ? 0 : on[ r * columns + c ]; };
	// (Its legs stand on open ground, not in a street; and it's high enough over one to drive under.)
	const clear = ( x, y ) => { const what = cell( x, y ); return what !== 1 && what !== 2; };
	const least = ( x, y ) => { const what = cell( x, y ); return what === 2 ? OVER_ROAD : 1.2; };
	const plans = tracks.map( track => planCoaster( track, least ) );

	// How far each cell of the parks is from anything.
	const far = new Float32Array( columns * rows ).fill( 1e3 );
	for ( let i = 0; i < far.length; i ++ ) if ( on[ i ] || ! park[ i ] ) far[ i ] = 0;
	const relax = () => {

		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) { const i = r * columns + c; if ( c ) far[ i ] = Math.min( far[ i ], far[ i - 1 ] + 2 ); if ( r ) { far[ i ] = Math.min( far[ i ], far[ i - columns ] + 2 ); if ( c ) far[ i ] = Math.min( far[ i ], far[ i - columns - 1 ] + 2.8 ); if ( c + 1 < columns ) far[ i ] = Math.min( far[ i ], far[ i - columns + 1 ] + 2.8 ); } }
		for ( let r = rows - 1; r >= 0; r -- ) for ( let c = columns - 1; c >= 0; c -- ) { const i = r * columns + c; if ( c + 1 < columns ) far[ i ] = Math.min( far[ i ], far[ i + 1 ] + 2 ); if ( r + 1 < rows ) { far[ i ] = Math.min( far[ i ], far[ i + columns ] + 2 ); if ( c ) far[ i ] = Math.min( far[ i ], far[ i + columns - 1 ] + 2.8 ); if ( c + 1 < columns ) far[ i ] = Math.min( far[ i ], far[ i + columns + 1 ] + 2.8 ); } }

	};
	relax();
	const take = ( i, reach ) => { const c0 = i % columns, r0 = Math.floor( i / columns ), n = Math.ceil( ( reach + 14 ) / CELL ); for ( let r = Math.max( 0, r0 - n ); r <= Math.min( rows - 1, r0 + n ); r ++ ) for ( let c = Math.max( 0, c0 - n ); c <= Math.min( columns - 1, c0 + n ); c ++ ) far[ r * columns + c ] = Math.min( far[ r * columns + c ], Math.max( 0, Math.hypot( c - c0, r - r0 ) * CELL - reach ) ); };
	const spot = i => ( { e: x0 + ( i % columns + 0.5 ) * CELL, n: y0 + ( Math.floor( i / columns ) + 0.5 ) * CELL } );
	// Which way the nearest path or street is.
	const toward = ( { e, n } ) => { for ( let r = 3; r < 24; r += 1.5 ) for ( let k = 0; k < 16; k ++ ) { const a = k / 16 * Math.PI * 2, what = cell( e + Math.cos( a ) * r, n + Math.sin( a ) * r ); if ( what === 2 || what === 3 ) return a; } return 0; };
	const rides = [], stalls = [], went = new Map();
	for ( const { kind, at: [ la, lo ], size } of city.origin ? KNOWN : [] ) {

		const e = ( lo - city.origin[ 1 ] ) * 111195 * Math.cos( la * Math.PI / 180 ), n = ( la - city.origin[ 0 ] ) * 111195, c = Math.floor( ( e - x0 ) / CELL ), r = Math.floor( ( n - y0 ) / CELL );
		if ( c < 0 || r < 0 || c >= columns || r >= rows || ! park[ r * columns + c ] ) continue;
		rides.push( { kind, e, n, turn: toward( { e, n } ), seed: 0, size } );
		went.set( kind, 1 );
		take( r * columns + c, RIDES[ kind ] * size + 1 );

	}
	for ( let turn = 0; turn < MOST_RIDES * 2 && rides.length < MOST_RIDES; turn ++ ) {

		// The next kind round, where it fits; the snuggest place for it, so the bigger ones keep theirs.
		const kind = ORDER[ turn % ORDER.length ], room = RIDES[ kind ];
		if ( ( went.get( kind ) ?? 0 ) < 0 || kind === 'wheel' && ( went.get( kind ) || city.landmarks?.some( l => l.id === 'wonder-wheel' ) ) ) continue;
		let best = - 1, least_ = Infinity;
		for ( let i = 0; i < far.length; i ++ ) if ( far[ i ] >= room ) { const score = Math.min( far[ i ] - room, 12 ) + hash( i, turn ) * 9; if ( score < least_ ) { least_ = score; best = i; } }
		if ( best < 0 ) { went.set( kind, - 1 ); continue; }
		went.set( kind, ( went.get( kind ) ?? 0 ) + 1 );
		const at = spot( best );
		rides.push( { kind, ...at, turn: toward( at ), seed: Math.floor( hash( best, 7 ) * 1000 ) } );
		take( best, room + 1.4 );

	}

	// Stalls in what's left, their fronts to the way by.
	for ( let i = 0; i < far.length && stalls.length < MOST_STALLS; i ++ ) if ( far[ i ] >= 2.7 && far[ i ] < 6 && hash( i, 3 ) < 0.5 ) { const at = spot( i ); stalls.push( { ...at, turn: toward( at ), seed: Math.floor( hash( i, 9 ) * 1000 ) } ); take( i, 3.4 ); }
	return { coasters: plans, rides, stalls, clear };

}
