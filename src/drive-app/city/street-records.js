// A city's own records of its streets, where it keeps them open (scripts/new-york/streets.mjs works them out ahead of
// time into a file to a map tile, zoom 14): every street tree, what it is and how tall; how wide each street is between
// its kerbs, its lanes, its bus and bike lanes and whether cars park along it; and what stands on its sidewalks. place.js asks
// as it reads the map, in the page, its workers and node: plain data and sums only.
//
// A file: how long its words are (4 bytes), its words (JSON: `n`, how many of each), then, in the order of ORDER:
//   lines     seven bytes a stretch of street (some 30 m): where its middle is (three bytes, 4096ths of the tile, y down); its way
//             (64ths of a turn, clockwise from north) and which ways it's driven, times 64; its width in feet; its lanes, and how many kerbs cars park at, times 16; its bus and bike lanes (SIDES)
//   trees     four bytes a tree: where, then its kind (TREES) and its height, times 16 (3 m and up)
//   the rest  three bytes each: where
// (Real trees with no city's list are kept the same way: real-trees.js, whose words also have `step`, the metres a step of height is there.)
import { readSite } from './records.js';

const WHERE = { nyc: 'new-york', boroughs: 'new-york' };
const TILES = { 'new-york': () => import( './looks/new-york-streets.js' ) };
const NEW_YORK = ' · New York\'s streets and street trees: NYC Open Data (Parks Forestry Tree Points, OTI Street Centerline and LinkNYC, DOT Bus Lanes, Bike Routes, Pedestrian Plazas, Bus Stop Shelters, Newsstands, Bicycle Parking and Seating, DEP Hydrants, DOB NOW permits), Dec 2026, reworked for the game';
export const STREETS_CREDIT = { nyc: NEW_YORK, boroughs: NEW_YORK };

const Z = 14;
export const THINGS = [ 'shelters', 'links', 'stands', 'racks', 'hydrants', 'benches', 'sheds' ];
const ORDER = [ 'lines', 'trees', ...THINGS ], EACH = { lines: 7, trees: 4 };
// (The kinds of tree there are to draw: foliage.js's. Sixteen fit in a file: add at the end, never in between.)
export const TREES = [ 'maple', 'linden', 'plane', 'oak', 'birch', 'aspen', 'cherry', 'pine', 'spruce', 'cedar', 'fir', 'ginkgo', 'zelkova', 'magnolia', 'cypress' ];
// Two bits a side of what runs along it: the right (as its line's drawn) and the left's bus lane (1 at the kerb, 2 a lane
// out from the cars parked there), then the right and the left's bike lane (1 painted, 2 with a buffer).
const SIDES = [ 'busRight', 'busLeft', 'bikeRight', 'bikeLeft' ];
const FOOT = 0.3048;

const twelve = v => Math.max( 0, Math.min( 4095, Math.floor( v * 4096 ) ) );
const spot = ( x, y ) => { const a = twelve( x ), b = twelve( y ); return [ a & 255, a >> 8 | ( b & 15 ) << 4, b >> 4 ]; };

// lists: { lines: [ { x, y (0 to 1), way (radians, clockwise from north), drives (0 both ways, 1 along, 2 back), width (m), lanes, parks,
// busRight.. } ], trees: [ { x, y, kind, height } ], shelters: [ { x, y } ] ... }
export function packStreets( lists, step = 1 ) {

	const n = {}, body = [];
	for ( const name of ORDER ) {

		const list = [ ...lists[ name ] ?? [] ].sort( ( a, b ) => twelve( a.y ) - twelve( b.y ) || a.x - b.x );
		n[ name ] = list.length;
		for ( const o of list ) {

			body.push( ...spot( o.x, o.y ) );
			if ( name === 'trees' ) body.push( TREES.indexOf( o.kind ) | Math.max( 0, Math.min( 15, Math.round( ( o.height - 3 ) / step ) ) ) << 4 );
			if ( name === 'lines' ) body.push( ( Math.round( o.way / Math.PI * 32 ) % 64 + 64 ) % 64 | o.drives << 6, Math.min( 255, Math.round( o.width / FOOT ) ), Math.min( 15, o.lanes ) | Math.min( 2, o.parks ) << 4, SIDES.reduce( ( sum, side, i ) => sum | ( o[ side ] ?? 0 ) << 2 * i, 0 ) );

		}

	}

	const words = new TextEncoder().encode( JSON.stringify( step === 1 ? { n } : { n, step } ) ), out = new Uint8Array( 4 + words.length + body.length );
	new DataView( out.buffer ).setUint32( 0, words.length, true );
	out.set( words, 4 );
	out.set( body, 4 + words.length );
	return out;

}

export function unpackStreets( bytes, tx = 0, ty = 0 ) {

	const long = new DataView( bytes.buffer, bytes.byteOffset ).getUint32( 0, true ), { n, step = 1 } = JSON.parse( new TextDecoder().decode( bytes.subarray( 4, 4 + long ) ) );
	const out = {};
	let k = 4 + long;
	for ( const name of ORDER ) {

		const list = out[ name ] = [], each = EACH[ name ] ?? 3;
		for ( let i = 0; i < ( n[ name ] ?? 0 ); i ++, k += each ) {

			const o = { x: tx + ( bytes[ k ] + ( ( bytes[ k + 1 ] & 15 ) << 8 ) + 0.5 ) / 4096, y: ty + ( ( bytes[ k + 1 ] >> 4 ) + ( bytes[ k + 2 ] << 4 ) + 0.5 ) / 4096 };
			if ( name === 'trees' ) { o.kind = TREES[ bytes[ k + 3 ] & 15 ]; o.height = 3 + ( bytes[ k + 3 ] >> 4 ) * step; }
			if ( name === 'lines' ) {

				o.way = ( bytes[ k + 3 ] & 63 ) * Math.PI / 32;
				o.drives = bytes[ k + 3 ] >> 6;
				o.width = bytes[ k + 4 ] * FOOT;
				o.lanes = bytes[ k + 5 ] & 15;
				o.parks = bytes[ k + 5 ] >> 4;
				SIDES.forEach( ( side, i ) => { o[ side ] = bytes[ k + 6 ] >> 2 * i & 3; } );

			}

			list.push( o );

		}

	}

	return out;

}

// A plaza's outline as the list has it (scripts/new-york/streets.mjs): [ [ lat, lon ] ... ].
function plazaRing( flat ) {

	const out = [];
	for ( let i = 0, lat = 0, lon = 0; i < flat.length; i += 2 ) out.push( [ 40 + ( lat += flat[ i ] ) / 1e6, - 75 + ( lon += flat[ i + 1 ] ) / 1e6 ] );
	return out;

}

// The records of the tiles a square touches, or null (nobody keeps any there, or they didn't come: the place is built
// without). `tiles`: [ [ z, x, y ] ] at zoom 14; `read( path )`: a site file's bytes, or null.
export async function cityStreets( region, tiles, read = readSite ) {

	const city = WHERE[ region ];
	if ( ! city || ! read ) return null;
	try {

		const known = await TILES[ city ](), has = known.default, all = Object.fromEntries( ORDER.map( name => [ name, [] ] ) );
		const lists = await Promise.all( tiles.filter( ( [ z, x, y ] ) => z === Z && has[ x ]?.includes( y ) ).map( async ( [ , x, y ] ) => {

			const bytes = await read( `/cities/streets/${ city }/${ x }-${ y }.bin` );
			return bytes ? unpackStreets( bytes, x, y ) : null;

		} ) );
		if ( ! lists.some( Boolean ) ) return null;
		all.plazas = ( known.plazas ?? [] ).map( plazaRing );
		for ( const list of lists ) for ( const name of ORDER ) for ( const o of list?.[ name ] ?? [] ) all[ name ].push( o );
		return all;

	} catch ( err ) { console.warn( 'City Drive: no street records', err?.message ?? err ); return null; }

}
