// The ferries of the ready-made cities (`ferries` in the city's file): the routes the world map has, the kind of boat on each and where
// it comes in, as places built on demand find them for themselves (place.js `sailed`). Run it after make-city.py and make-extras.py.
// Safe to run again.
//   node scripts/patch-ferries.mjs vancouver losangeles
import { readFileSync, writeFileSync } from 'node:fs';
import { archiveOf, layersOf, release } from '../src/drive-app/city/archive.js';
import { dockTest, isFerry, planFerries, planHoppers } from '../src/drive-app/city/ferries.js';
import { openCity } from './ready-map.mjs';

const Z = 14, N = 2 ** Z, rad = Math.PI / 180, R = 6371008.8, version = await release( fetch ), archive = await archiveOf( version, 'transportation' );
const round = p => p.map( v => + v.toFixed( 1 ) );
// A line in a tile, only what's in the tile itself: past its edge the next one has it too.
function clipped( line, e ) {

	const out = [];
	for ( let i = 1; i < line.length; i ++ ) {

		const p = line[ i - 1 ], q = line[ i ], d = [ q.x - p.x, q.y - p.y ];
		let a = 0, b = 1;
		for ( const [ from, by ] of [ [ p.x, d[ 0 ] ], [ p.y, d[ 1 ] ] ] ) if ( by ) { const s = [ - from / by, ( e - from ) / by ].sort( ( u, v ) => u - v ); a = Math.max( a, s[ 0 ] ); b = Math.min( b, s[ 1 ] ); } else if ( from < 0 || from > e ) b = - 1;
		if ( a >= b ) continue;
		const from = [ p.x + d[ 0 ] * a, p.y + d[ 1 ] * a ], to = [ p.x + d[ 0 ] * b, p.y + d[ 1 ] * b ], last = out.at( - 1 )?.at( - 1 );
		if ( last && Math.hypot( last[ 0 ] - from[ 0 ], last[ 1 ] - from[ 1 ] ) < 0.5 ) out.at( - 1 ).push( to ); else out.push( [ from, to ] );

	}

	return out;

}


for ( const id of process.argv.slice( 2 ) ) {

	const { wet, lie, toWay } = openCity( id ), file = new URL( `../drive/public/cities/${ id }.json`, import.meta.url ), text = readFileSync( file, 'utf8' ), city = JSON.parse( text ), extras = JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.extras.json`, import.meta.url ) ) );
	const [ lat, lon ] = city.origin, cos = Math.cos( lat * rad ), half = city.size.map( v => v / 2 );
	const tileX = lo => Math.floor( ( lo + 180 ) / 360 * N ), tileY = la => Math.floor( ( 1 - Math.asinh( Math.tan( la * rad ) ) / Math.PI ) / 2 * N ), dLat = half[ 1 ] / R / rad, dLon = half[ 0 ] / R / rad / cos, tiles = [];
	for ( let x = tileX( lon - dLon ); x <= tileX( lon + dLon ); x ++ ) for ( let y = tileY( lat + dLat ); y <= tileY( lat - dLat ); y ++ ) tiles.push( [ x, y ] );
	const pieces = [], ends = [];
	await Promise.all( tiles.map( async ( [ x, y ] ) => {

		const tile = await archive.getZxy( Z, x, y );
		if ( ! tile?.data ) return;
		const layer = layersOf( tile.data ).segment;
		for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

			const feature = layer.feature( i ), p = feature.properties;
			if ( feature.type !== 2 || ! isFerry( p ) && ( p.subtype !== 'road' || /^(footway|path|steps|pedestrian|cycleway|bridleway)$/.test( p.class ) ) ) continue;
			for ( const part of feature.loadGeometry().flatMap( line => clipped( line, feature.extent ) ) ) {

				const line = part.map( ( [ u, v ] ) => [ ( ( x + u / feature.extent ) / N * 360 - 180 - lon ) * rad * R * cos, ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + v / feature.extent ) / N ) ) ) / rad - lat ) * rad * R ] );
				if ( isFerry( p ) ) pieces.push( { id: p.id, name: p[ '@name' ] ?? '', line } ); else ends.push( line[ 0 ], line.at( - 1 ) );

			}

		}

	} ) );

	const driven = ( x, y ) => ends.some( q => Math.abs( q[ 0 ] - x ) < 4 && Math.abs( q[ 1 ] - y ) < 4 ), ring = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] );
	// (Or a walk on a wharf that's neither.)
	const known = dockTest( extras.pier_lines ?? [], ( extras.piers ?? [] ).map( q => ring( Array.isArray( q[ 0 ] ) ? q[ 0 ] : q ) ) ), dock = ( x, y ) => known( x, y ) || toWay( x, y ) < 6;
	const hoppers = planHoppers( pieces, { half, wet, driven, dock } );
	const all = [ ...hoppers.routes, ...planFerries( hoppers.left, { half, wet, driven } ) ];
	const ashore = ( { shore: [ x, y ], bow, gap } ) => Math.round( Math.max( 1.3, Math.min( 6, Math.max( ...[ 0, 5, 10 ].map( k => lie( x + ( x - bow[ 0 ] ) / gap * k, y + ( y - bow[ 1 ] ) / gap * k ) ) ) ) ) * 100 ) / 100;
	// (Only the little boats' own stages: a big one's terminal is on the map already, or is a model.)
	const ferries = all.map( ( { boat, line, gone, calls, landings } ) => ( { boat, gone, ...calls && { calls }, line: line.map( round ), landings: boat === 'hopper' ? landings.filter( l => l.shore.every( ( v, k ) => Math.abs( v ) < half[ k ] - 5 ) ).map( l => ( { shore: round( l.shore ), bow: round( l.bow ), y: ashore( l ), foot: ashore( l ), name: '' } ) ) : [] } ) );
	delete city.ferries;
	writeFileSync( file, JSON.stringify( { ...city, ...ferries.length && { ferries } } ) + ( text.endsWith( '\n' ) ? '\n' : '' ) );
	console.log( id, ferries.map( f => `${ f.boat } ${ f.line.length } spots, ${ f.calls?.length ?? 0 } calls ${ JSON.stringify( f.calls ?? '' ) }, ${ f.landings.length } stages, from ${ f.line[ 0 ] } to ${ f.line.at( - 1 ) }, gone ${ f.gone }` ) );

}
process.exit();
