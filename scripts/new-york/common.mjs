// What look.mjs and outline.mjs share: the mapped buildings (dump.mjs), finding one, and its corners in metres round a spot.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const CACHE = process.env.CITY_NEW_YORK ?? join( homedir(), '.cache/new-york' );
export const R = 6371008.8;
// (dump.mjs's middle. For another city: CITY_SPOT=49.283,-123.12, its own CITY_NEW_YORK folder, and CITY_LOOKS, make-looks.mjs's.)
export const FROM = ( process.env.CITY_SPOT ?? '40.745,-73.985' ).split( ',' ).map( Number );
export const buildings = () => JSON.parse( readFileSync( join( CACHE, 'buildings.json' ) ) );	// (`under`: the ones below the street, which the game doesn't draw)

export const metres = ( [ lat0, lon0 ], [ lat, lon ] ) => [ ( lon - lon0 ) * Math.PI / 180 * R * Math.cos( lat0 * Math.PI / 180 ), ( lat - lat0 ) * Math.PI / 180 * R ];
export const place = ( [ lat0, lon0 ], [ e, n ] ) => [ lat0 + n / R * 180 / Math.PI, lon0 + e / ( R * Math.cos( lat0 * Math.PI / 180 ) ) * 180 / Math.PI ];
// A dumped ring's corners as [ lat, lon ].
export const cornersOf = b => b.ring.map( q => place( FROM, q ) );
export const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit; return hit; };
// By its id, "lat,lon" (the building there), or part of its name (the biggest that has it).
export function find( all, what ) {

	const list = all.filter( b => ! b.under );
	const spot = /^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/.exec( what );
	if ( spot ) { const [ x, y ] = metres( FROM, [ + spot[ 1 ], + spot[ 2 ] ] ); return list.filter( b => inside( b.ring, x, y ) ).sort( ( a, b ) => b.area - a.area )[ 0 ] ?? null; }
	const low = what.toLowerCase();
	return list.find( b => b.id === what ) ?? list.filter( b => b.name?.toLowerCase() === low ).sort( ( a, b ) => b.area - a.area )[ 0 ] ?? list.filter( b => b.name?.toLowerCase().includes( low ) ).sort( ( a, b ) => b.area * ( b.top ?? 5 ) - a.area * ( a.top ?? 5 ) )[ 0 ] ?? null;

}

// A spot surely inside a ring (its middle can be outside, in a U): the furthest from its walls on a grid.
export function innerSpot( ring ) {

	const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), x0 = Math.min( ...xs ), x1 = Math.max( ...xs ), y0 = Math.min( ...ys ), y1 = Math.max( ...ys );
	let best = null, far = - 1;
	for ( let i = 1; i < 16; i ++ ) for ( let j = 1; j < 16; j ++ ) {

		const x = x0 + ( x1 - x0 ) * i / 16, y = y0 + ( y1 - y0 ) * j / 16;
		if ( ! inside( ring, x, y ) ) continue;
		let d = Infinity;
		ring.forEach( ( a, k ) => { const b = ring[ ( k + 1 ) % ring.length ], l = ( b[ 0 ] - a[ 0 ] ) ** 2 + ( b[ 1 ] - a[ 1 ] ) ** 2 || 1e-9, t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ( b[ 0 ] - a[ 0 ] ) + ( y - a[ 1 ] ) * ( b[ 1 ] - a[ 1 ] ) ) / l ) ); d = Math.min( d, Math.hypot( x - a[ 0 ] - ( b[ 0 ] - a[ 0 ] ) * t, y - a[ 1 ] - ( b[ 1 ] - a[ 1 ] ) * t ) ); } );
		if ( d > far ) { far = d; best = [ x, y ]; }

	}

	return best ?? ring[ 0 ];

}

export const spotOf = b => place( FROM, innerSpot( b.ring ) ).map( v => + v.toFixed( 6 ) );

// The map's servers' answers kept on disk, so the same place is quick to make again.
export function keepFetches() {

	const folder = join( CACHE, 'tiles' ), real = globalThis.fetch;
	mkdirSync( folder, { recursive: true } );
	globalThis.fetch = async ( url, options = {} ) => {

		const href = String( url?.url ?? url );
		if ( ! /overturemaps-extras|elevation-tiles-prod/.test( href ) ) return real( url, options );
		const range = new Headers( url?.headers ?? options.headers ).get( 'range' ) ?? '', file = join( folder, createHash( 'sha1' ).update( `${ href } ${ range }` ).digest( 'hex' ) );
		if ( ! existsSync( `${ file }.json` ) ) {

			const res = await real( url, options );
			if ( ! res.ok ) return res;
			writeFileSync( file, Buffer.from( await res.arrayBuffer() ) );
			writeFileSync( `${ file }.json`, JSON.stringify( { status: res.status, headers: Object.fromEntries( [ ...res.headers ].filter( ( [ k ] ) => k !== 'content-encoding' ) ) } ) );

		}

		const { status, headers } = JSON.parse( readFileSync( `${ file }.json` ) );
		return new Response( readFileSync( file ), { status, headers } );

	};

}
