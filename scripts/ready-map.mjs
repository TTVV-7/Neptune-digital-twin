// A ready-made city's plan (drive/public/cities/<id>.json) and the world map over it, for the scripts that lay the standard pieces out in
// it (make-pieces.mjs): its ground's height, what stands where, its streets, and the map's own things in the city's metres.
import { readFileSync, writeFileSync } from 'node:fs';
import { archiveOf, layersOf, release } from '../src/drive-app/city/archive.js';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';

export const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };
export const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
export const dm = line => line.flatMap( q => [ Math.round( q[ 0 ] * 10 ), Math.round( q[ 1 ] * 10 ) ] );

export function openCity( id ) {

	const file = new URL( `../drive/public/cities/${ id }.json`, import.meta.url ), city = JSON.parse( readFileSync( file ) );
	const [ lat, lon ] = city.origin, R = 6371008.8 * Math.PI / 180, kx = R * Math.cos( lat * Math.PI / 180 ), { columns, rows, spacing, west, north } = city.ground;
	const bytes = readFileSync( new URL( `../drive/public/cities/${ city.ground.file }`, import.meta.url ) ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * rows * 2 ) ), kinds = new Uint8Array( bytes.buffer.slice( bytes.byteOffset + columns * rows * 2, bytes.byteOffset + columns * rows * 3 ) );
	const wet = ( x, y ) => { const k = city.ground.kinds[ kinds[ Math.max( 0, Math.min( rows - 1, Math.round( ( north - y ) / spacing ) ) ) * columns + Math.max( 0, Math.min( columns - 1, Math.round( ( x - west ) / spacing ) ) ) ] ]; return k === 'sea' || k === 'lake'; };

	// How high its ground lies (m), never under the sea.
	const lie = ( x, y ) => { const u = Math.max( 0, Math.min( columns - 1.001, ( x - west ) / spacing ) ), v = Math.max( 0, Math.min( rows - 1.001, ( north - y ) / spacing ) ), i = Math.floor( u ), j = Math.floor( v ), h = ( a, b ) => raw[ b * columns + a ] / 10, s = u - i, t = v - j; return Math.max( 0, ( h( i, j ) * ( 1 - s ) + h( i + 1, j ) * s ) * ( 1 - t ) + ( h( i, j + 1 ) * ( 1 - s ) + h( i + 1, j + 1 ) * s ) * t ); };

	// Its buildings and its streets, by squares.
	const C = 50, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), buildings = city.buildings.map( ( [ flat, floor, top ], index ) => {

		const ring = []; for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		return { index, ring, floor: floor / 10, top: top / 10, area: areaOf( ring ) };

	} );
	for ( const one of buildings ) {

		const xs = one.ring.map( q => q[ 0 ] ), ys = one.ring.map( q => q[ 1 ] );
		for ( let x = Math.floor( Math.min( ...xs ) / C ); x <= Math.floor( Math.max( ...xs ) / C ); x ++ ) for ( let y = Math.floor( Math.min( ...ys ) / C ); y <= Math.floor( Math.max( ...ys ) / C ); y ++ ) { const k = x * 65536 + y; if ( cells.has( k ) ) cells.get( k ).push( one ); else cells.set( k, [ one ] ); }

	}
	const over = ( x, y ) => ( cells.get( key( x, y ) ) ?? [] ).filter( one => inside( one.ring, x, y ) );
	const paved = new Map();
	for ( const [ line, width, cls ] of city.roads ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 1.5 ) );
		for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, at = key( x, y ), spot = [ x, y, width / 2, cls === 'path' ]; if ( paved.has( at ) ) paved.get( at ).push( spot ); else paved.set( at, [ spot ] ); }

	}
	// How far a spot is from the edge of the nearest way (m, 99 with none by), and from the middle of the nearest street.
	const round = function* ( x, y ) { const cx = Math.floor( x / C ), cy = Math.floor( y / C ); for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) yield* paved.get( ( cx + a ) * 65536 + cy + b ) ?? []; };
	const toWay = ( x, y ) => { let best = 99; for ( const q of round( x, y ) ) best = Math.min( best, Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) - q[ 2 ] ); return best; };
	const toStreet = ( x, y ) => { let best = 999; for ( const q of round( x, y ) ) if ( ! q[ 3 ] ) best = Math.min( best, Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ); return best; };
	// (Where a model of ours stands: its own ground has what it has.)
	const models = ICON_PLACES.map( icon => [ ( icon.lon - lon ) * kx, ( icon.lat - lat ) * R, ( icon.reach ?? 30 ) + 15 ] ).filter( ( [ x, y ] ) => Math.hypot( x, y ) < 9000 );
	const modelled = ( x, y ) => models.some( m => Math.hypot( m[ 0 ] - x, m[ 1 ] - y ) < m[ 2 ] ) || city.landmarks.some( l => Math.hypot( l.at[ 0 ] - x, l.at[ 1 ] - y ) < Math.max( ...l.size ) / 2 );
	const here = ( x, y ) => Math.abs( x ) < city.size[ 0 ] / 2 - 4 && Math.abs( y ) < city.size[ 1 ] / 2 - 4;

	/** What the world map has here: [ [ kind of shape, ring, line or spot (m), its properties ] ], a surface cut by the tiles' edges once, its largest piece (or with `pieces` all of them). */
	async function mapped( theme, layer, z, wanted, { pieces = false, holes = false } = {} ) {

		const version = await release( fetch ), n = 2 ** z, hx = city.size[ 0 ] / 2, hy = city.size[ 1 ] / 2, tx = x => Math.floor( ( x / kx + lon + 180 ) / 360 * n ), ty = y => Math.floor( ( 1 - Math.asinh( Math.tan( ( y / R + lat ) * Math.PI / 180 ) ) / Math.PI ) / 2 * n );
		const whole = new Map(), others = [], tiles = [];
		for ( let X = tx( - hx ); X <= tx( hx ); X ++ ) for ( let Y = ty( hy ); Y <= ty( - hy ); Y ++ ) tiles.push( [ X, Y ] );
		await Promise.all( tiles.map( async ( [ X, Y ] ) => {

			const tile = await archiveOf( version, theme ).getZxy( z, X, Y ), found = tile && layersOf( tile.data )[ layer ];
			for ( let i = 0; i < ( found?.length ?? 0 ); i ++ ) {

				const f = found.feature( i ), p = f.properties;
				if ( ! wanted( p, f.type ) ) continue;
				const lines = f.loadGeometry().map( line => line.map( q => [ ( ( X + q.x / f.extent ) / n * 360 - 180 - lon ) * kx, ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( Y + q.y / f.extent ) / n ) ) ) * 180 / Math.PI - lat ) * R ] ) );
				// (The same spot is in two tiles by their edge.)
				if ( f.type === 1 ) whole.set( p.id ?? `${ X },${ Y },${ i }`, [ 1, lines[ 0 ][ 0 ], p ] );
				else if ( f.type === 2 ) for ( const line of lines ) others.push( [ 2, line, p ] );
				else if ( pieces ) others.push( [ 3, lines[ 0 ], p ] );
				// (Each of its rings, the holes' too.)
				else if ( holes ) for ( const line of lines ) others.push( [ 3, line, p ] );
				else { const ring = lines[ 0 ].slice( 0, - 1 ), was = whole.get( p.id ); if ( ring.length > 2 && ( ! was || areaOf( ring ) > areaOf( was[ 1 ] ) ) ) whole.set( p.id, [ 3, ring, p ] ); }

			}

		} ) );
		return [ ...[ ...whole.values() ].sort( ( a, b ) => String( a[ 2 ].id ).localeCompare( String( b[ 2 ].id ) ) ), ...others ];

	}

	return { city, lat, lon, buildings, over, wet, toWay, toStreet, modelled, here, mapped, lie, half: Math.max( ...city.size ) / 2, save: () => writeFileSync( file, JSON.stringify( city ) ) };

}
