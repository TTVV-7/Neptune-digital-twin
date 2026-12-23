// Which of a ready-made city's roads are a highway's, or its slip roads', written into its file (road[ 7 ]:
// src/drive-app/city/highways.js) from the open map as place.js reads it: the ready-made cities' own files say only
// 'major'. Run it after anything that remakes a city's roads. Safe to run again.
//   node scripts/patch-highways.mjs vancouver losangeles [--dry]
// It also levels the ground under them, once (`ground.highways`): smooth along each and flat across, as place.js cuts
// them. After it: make-walks.py (no sidewalks along them) and make-under.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildPlace } from '../src/drive-app/city/place.js';
import { HIGHWAY, SLIP, highwayProfiles } from '../src/drive-app/city/highways.js';
import { site } from './site-files.mjs';

const DRY = process.argv.includes( '--dry' );
const decodeElevation = async url => {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const { data, info } = await sharp( Buffer.from( await res.arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: data.length };

};

// Its width with a highway's lanes and shoulders, from make-city.py's (3.3 to 3.7 m a lane and a metre over, or 7 for a
// link whose lanes nobody mapped). One that's been done already comes out as it is.
const LANE = 3.65, wide = { [ HIGHWAY ]: n => n * LANE + 3.5, [ SLIP ]: n => n === 1 ? 7 : n * LANE + 2.3 };
const widthOf = ( was, kind ) => {

	for ( let n = 1; n < 8; n ++ ) if ( Math.abs( was - wide[ kind ]( n ) ) < 0.06 ) return was;
	return Math.round( wide[ kind ]( Math.max( kind === HIGHWAY ? 2 : 1, Math.round( ( was - 1 ) / 3.3 ) ) ) * 10 ) / 10;

};

// The ground's file (make-city.py's: Int16 heights in dm, then a byte a point for its kind) with the highways cut into it.
function levelled( city ) {

	const { ground } = city, { columns, rows, spacing } = ground, file = new URL( `../drive/public/cities/${ ground.file }`, import.meta.url ), bin = readFileSync( file );
	const west = ground.west ?? - city.size[ 0 ] / 2, north = ground.north ?? city.size[ 1 ] / 2, count = columns * rows, sea = ( ground.kinds ?? [] ).indexOf( 'sea' );
	const raw = Float32Array.from( { length: count }, ( _, i ) => bin.readInt16LE( i * 2 ) / 10 );
	const at = ( x, y ) => {

		const c = Math.min( Math.max( ( x - west ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / spacing, 0 ), rows - 1.001 ), i = Math.floor( r ) * columns + Math.floor( c ), fc = c % 1, fr = r % 1;
		return ( raw[ i ] * ( 1 - fc ) + raw[ i + 1 ] * fc ) * ( 1 - fr ) + ( raw[ i + columns ] * ( 1 - fc ) + raw[ i + columns + 1 ] * fc ) * fr;

	};
	const onGround = city.roads.flatMap( ( road, id ) => road[ 2 ] === 'path' || road[ 3 ] || road[ 6 ] ? [] : [ { id, half: road[ 1 ] / 2, highway: road[ 7 ], line: Array.from( { length: road[ 0 ].length / 2 }, ( _, i ) => [ road[ 0 ][ i * 2 ] / 10, road[ 0 ][ i * 2 + 1 ] / 10 ] ) } ] );
	const profiles = highwayProfiles( onGround.filter( road => road.highway ), at );
	// Each point goes to the street whose edge is nearest: only a highway's own move.
	const near = new Float32Array( count ).fill( Infinity ), target = new Float32Array( count ).fill( NaN );
	for ( const { id, half, line } of onGround ) {

		const profile = profiles.get( id ), reach = half + 11;
		let along = 0;
		for ( let k = 1; k < line.length; k ++ ) {

			const [ x0, y0 ] = line[ k - 1 ], [ x1, y1 ] = line[ k ], ex = x1 - x0, ey = y1 - y0, long = Math.hypot( ex, ey ) || 1;
			for ( let r = Math.max( 0, Math.floor( ( north - Math.max( y0, y1 ) - reach ) / spacing ) ); r <= Math.min( rows - 1, Math.ceil( ( north - Math.min( y0, y1 ) + reach ) / spacing ) ); r ++ ) for ( let c = Math.max( 0, Math.floor( ( Math.min( x0, x1 ) - reach - west ) / spacing ) ); c <= Math.min( columns - 1, Math.ceil( ( Math.max( x0, x1 ) + reach - west ) / spacing ) ); c ++ ) {

				const x = west + c * spacing, y = north - r * spacing, t = Math.max( 0, Math.min( 1, ( ( x - x0 ) * ex + ( y - y0 ) * ey ) / long / long ) );
				const d = Math.hypot( x - x0 - ex * t, y - y0 - ey * t ) - half, i = r * columns + c;
				if ( d > 11 || d >= near[ i ] ) continue;
				near[ i ] = d; target[ i ] = profile ? profile( along + long * t ) : NaN;

			}

			along += long;

		}

	}

	let moved = 0;
	for ( let i = 0; i < count; i ++ ) {

		if ( Number.isNaN( target[ i ] ) || bin[ count * 2 + i ] === sea ) continue;
		const k = Math.max( 0, Math.min( 1, ( near[ i ] - 3 ) / 8 ) ), to = Math.round( ( target[ i ] + ( raw[ i ] - target[ i ] ) * k * k * ( 3 - 2 * k ) ) * 10 );
		if ( to === bin.readInt16LE( i * 2 ) ) continue;
		bin.writeInt16LE( to, i * 2 );
		moved ++;

	}

	writeFileSync( file, bin );
	ground.highways = 1;
	return moved;

}

for ( const id of process.argv.slice( 2 ).filter( a => ! a.startsWith( '-' ) ) ) {

	const file = new URL( `../drive/public/cities/${ id }.json`, import.meta.url ), city = JSON.parse( readFileSync( file ) );
	const [ lat, lon ] = city.origin, { city: made } = await buildPlace( { lat, lon, half: Math.ceil( Math.max( ...city.size ) / 2 ), decodeElevation, site } );
	// The open map's highways, a piece at a time, by 40 m squares.
	const S = 40, cells = new Map(), highways = made.roads.filter( road => road[ 7 ] );
	for ( const [ line, , , , , , , kind ] of highways ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const x = line[ k ] / 10, y = line[ k + 1 ] / 10, ex = line[ k + 2 ] / 10 - x, ey = line[ k + 3 ] / 10 - y, long = Math.hypot( ex, ey );
		if ( long < 0.1 ) continue;
		const piece = { x, y, ux: ex / long, uy: ey / long, long, kind, oneway: ( made.lanes?.[ line.slice( 0, 4 ).join() ]?.[ 3 ] ?? 0 ) & 16 };
		for ( let c = Math.floor( ( Math.min( x, x + ex ) - 4 ) / S ); c <= Math.floor( ( Math.max( x, x + ex ) + 4 ) / S ); c ++ ) for ( let r = Math.floor( ( Math.min( y, y + ey ) - 4 ) / S ); r <= Math.floor( ( Math.max( y, y + ey ) + 4 ) / S ); r ++ ) {

			const key = c * 65536 + r;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( piece );

		}

	}

	// The piece of highway running along a road's line there, within 3 m of it and the same way.
	const alongside = ( x, y, ux, uy ) => {

		let best = null, least = 3;
		for ( const p of cells.get( Math.floor( x / S ) * 65536 + Math.floor( y / S ) ) ?? [] ) {

			const t = ( x - p.x ) * p.ux + ( y - p.y ) * p.uy, off = Math.abs( ( y - p.y ) * p.ux - ( x - p.x ) * p.uy );
			if ( t > - 1 && t < p.long + 1 && off < least && p.ux * ux + p.uy * uy > 0.9 ) { least = off; best = p; }

		}

		return best;

	};

	// (Which are one way, for those that <city>.lanes.json (make-lanes.py's) says nothing of: a carriageway's paint and traffic.)
	const sheet = new URL( `../drive/public/cities/${ id }.lanes.json`, import.meta.url ), lanes = JSON.parse( readFileSync( sheet ) );
	let ways = 0;
	const length = [ 0, 0, 0 ];
	for ( const road of city.roads ) {

		const [ line, , kind ] = road, said = [ 0, 0, 0 ];
		let oneway = 0;
		if ( road.length > 7 ) road.length = 7;
		if ( kind !== 'major' ) continue;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const x = line[ k ] / 10, y = line[ k + 1 ] / 10, ex = line[ k + 2 ] / 10 - x, ey = line[ k + 3 ] / 10 - y, long = Math.hypot( ex, ey ), n = Math.max( 1, Math.round( long / 5 ) );
			for ( let i = 0; i < n && long > 0.1; i ++ ) {

				const piece = alongside( x + ex * ( i + 0.5 ) / n, y + ey * ( i + 0.5 ) / n, ex / long, ey / long );
				said[ piece?.kind ?? 0 ] += long / n;
				if ( piece?.oneway ) oneway += long / n;

			}

		}

		const is = said[ 1 ] >= said[ 2 ] ? 1 : 2, whole = said[ 0 ] + said[ 1 ] + said[ 2 ];
		if ( ! ( said[ is ] > whole * 0.6 ) ) continue;
		while ( road.length < 7 ) road.push( road.length < 5 ? null : 0 );
		road[ 7 ] = is;
		road[ 1 ] = widthOf( road[ 1 ], is );
		length[ is ] += whole;
		const key = line.slice( 0, 4 ).join();
		if ( ! lanes[ key ] && oneway > whole * 0.6 ) { lanes[ key ] = [ 0, 0, 0, 16 ]; ways ++; }
		if ( process.env.LIST ) console.log( is, road[ 1 ], whole.toFixed(), road[ 3 ] ? 'deck' : '', road[ 5 ], road[ 6 ], line.slice( 0, 2 ).map( v => ( v / 10 ).toFixed() ).join(), line.slice( - 2 ).map( v => ( v / 10 ).toFixed() ).join() );

	}

	console.log( `${ id }: the open map has ${ highways.length } pieces; marked ${ ( length[ 1 ] / 1000 ).toFixed( 1 ) } km of highway, ${ ( length[ 2 ] / 1000 ).toFixed( 1 ) } km of slip roads` );
	if ( DRY ) continue;
	if ( ! city.ground.highways ) console.log( `${ id }: ${ levelled( city ) } ground points levelled` );
	writeFileSync( file, JSON.stringify( city ) );
	if ( ways ) { writeFileSync( sheet, JSON.stringify( lanes ) ); console.log( `${ id }: ${ ways } more known to be one way` ); }

}

process.exit( 0 );
