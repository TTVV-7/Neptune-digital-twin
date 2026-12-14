// node scripts/tides/calibrate.mjs: fits drive/public/tides' EOT20 tiles to NOAA's tide gauges.
//
// EOT20's 1/8° grid is built from satellite altimetry, which can't see into narrow straits and
// inlets: in the Salish Sea (Vancouver, Seattle) its tide is about a third too small, and late. NOAA
// publishes each US gauge's own harmonic constants (public domain: scripts/tides/out/noaa-harcons.json,
// saved by the make-tides workflow). At each gauge, each constituent's ratio of NOAA's to the model's
// (a complex number: how much bigger and how much later) is found; every tile point within REACH km
// of a gauge is then multiplied by the ratios of the gauges round it, weighted by nearness, fully
// within FULL km and fading to the model's own at REACH. At a gauge the tide is then NOAA's own;
// between gauges along a coast, both of theirs; far from any (most of the world), EOT20's. The tiles
// are rewritten in place; index.json says so.

import { readFileSync, writeFileSync } from 'node:fs';
import { CONSTITUENTS, PER, STEP, TILE, nearestIn, readTile, tileOf } from '../../src/drive-app/tide-rules.js';

const ROOT = new URL( '../../drive/public/tides/', import.meta.url );
const HARCONS = JSON.parse( readFileSync( new URL( './out/noaa-harcons.json', import.meta.url ), 'utf8' ) );
const REACH = 120;
const FULL = 25;
// The ratios are held to this (a gauge up a river or behind a lock says little of the sea outside).
const MOST_RATIO = 2.5;
const KM = 111.2;
const RAD = Math.PI / 180;

const index = JSON.parse( readFileSync( new URL( 'index.json', ROOT ), 'utf8' ) );
if ( index.calibrated ) throw new Error( 'already calibrated: rebuild the tiles first' );
const tiles = new Map();
const tile = name => {

	if ( ! tiles.has( name ) ) {

		const has = index.tiles.includes( name );
		const buffer = has ? readFileSync( new URL( `${ name }.bin`, ROOT ) ) : null;
		tiles.set( name, buffer ? { buffer, read: readTile( name, buffer.buffer.slice( buffer.byteOffset, buffer.byteOffset + buffer.length ) ) } : null );

	}

	return tiles.get( name );

};

const mul = ( [ a, b ], [ c, d ] ) => [ a * c - b * d, a * d + b * c ];
const div = ( [ a, b ], [ c, d ] ) => {

	const n = c * c + d * d;
	return [ ( a * c + b * d ) / n, ( b * c - a * d ) / n ];

};

// Each gauge's ratios.
const gauges = [];
for ( const [ id, g ] of Object.entries( HARCONS ) ) {

	const lat = Number( g.lat );
	const lon = Number( g.lng );
	const model = nearestIn( tile( tileOf( lat, lon ) )?.read, lat, lon, 4 );
	if ( ! model ) continue;
	const ratios = CONSTITUENTS.map( ( name, k ) => {

		// (A constituent the gauge doesn't publish keeps the model's.)
		if ( ! g.cons[ name ] ) return [ 1, 0 ];
		const [ amp, phase ] = g.cons[ name ].map( Number );
		const noaa = [ amp * 1000 * Math.cos( phase * RAD ), amp * 1000 * Math.sin( phase * RAD ) ];
		const own = model[ k ];
		if ( Math.hypot( ...own ) < 15 || Math.hypot( ...noaa ) < 5 ) return [ 1, 0 ];
		const r = div( noaa, own );
		const size = Math.hypot( ...r );
		return size > MOST_RATIO || size < 1 / MOST_RATIO ? null : r;

	} );
	// (A gauge whose main tide the model can't be fitted to, up a river, is left out.)
	if ( ! ratios[ 0 ] || ! ratios[ 4 ] ) continue;
	gauges.push( { id, name: g.name, lat, lon, ratios: ratios.map( r => r ?? [ 1, 0 ] ) } );

}

console.log( `${ gauges.length } of ${ Object.keys( HARCONS ).length } gauges used` );

// Every point of every tile within REACH of a gauge.
let changed = 0;
for ( const name of index.tiles ) {

	const [ row, col ] = name.split( '_' ).map( Number );
	const [ south, west ] = [ row * TILE, col * TILE ];
	const near = gauges.filter( g => g.lat > south - 2 && g.lat < south + TILE + 2 && g.lon > west - 3 && g.lon < west + TILE + 3 );
	if ( ! near.length ) continue;
	const { buffer } = tile( name );
	const view = new DataView( buffer.buffer, buffer.byteOffset, buffer.length );
	const bits = 4;
	let at = 4 + PER * PER / 8;
	let dirty = false;
	for ( let i = 0; i < PER * PER; i ++ ) {

		if ( ! ( buffer[ bits + ( i >> 3 ) ] >> ( i & 7 ) & 1 ) ) continue;
		const lat = south + Math.floor( i / PER ) * STEP;
		const lon = west + ( i % PER ) * STEP;
		let weight = 0;
		let nearest = Infinity;
		const sum = CONSTITUENTS.map( () => [ 0, 0 ] );
		for ( const g of near ) {

			const d = Math.hypot( g.lat - lat, ( g.lon - lon ) * Math.cos( lat * RAD ) ) * KM;
			if ( d >= REACH ) continue;
			nearest = Math.min( nearest, d );
			const w = 1 / ( d + 2 ) ** 2;
			weight += w;
			g.ratios.forEach( ( r, k ) => {

				sum[ k ][ 0 ] += r[ 0 ] * w;
				sum[ k ][ 1 ] += r[ 1 ] * w;

			} );

		}

		if ( weight > 0 ) {

			const blend = 1 - Math.min( 1, Math.max( 0, ( nearest - FULL ) / ( REACH - FULL ) ) );
			for ( let k = 0; k < CONSTITUENTS.length; k ++ ) {

				const ratio = [ 1 + ( sum[ k ][ 0 ] / weight - 1 ) * blend, sum[ k ][ 1 ] / weight * blend ];
				const o = at + k * 4;
				const own = [ view.getInt16( o, true ), view.getInt16( o + 2, true ) ];
				const [ a, b ] = mul( ratio, own ).map( v => Math.max( - 32767, Math.min( 32766, Math.round( v ) ) ) );
				view.setInt16( o, a, true );
				view.setInt16( o + 2, b, true );

			}

			dirty = true;
			changed ++;

		}

		at += CONSTITUENTS.length * 4;

	}

	if ( dirty ) writeFileSync( new URL( `${ name }.bin`, ROOT ), buffer );

}

index.calibrated = { gauges: gauges.length, reach: REACH, full: FULL, source: "NOAA CO-OPS harmonic constants (public domain)" };
index.credit = 'EOT20 ocean tide model, DGFI-TUM (Hart-Davis et al. 2021, CC BY 4.0), fitted to NOAA tide gauges';
writeFileSync( new URL( 'index.json', ROOT ), JSON.stringify( index ) );
console.log( `${ changed } points fitted` );
