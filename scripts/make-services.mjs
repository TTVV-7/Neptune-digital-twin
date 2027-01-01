// The fire stations, schools and hospitals of a ready-made city (Vancouver, Los Angeles), which a place built on the spot finds for
// itself (services-plan.js): looked up in the world map, fitted to the city's own buildings and streets, and kept in its plan as `services`.
// Run it again after anything that remakes the city's buildings, streets or ground.
//   node scripts/make-services.mjs [vancouver|losangeles] [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { archiveOf, layersOf, release } from '../src/drive-app/city/archive.js';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';
import { planYards, yardRings } from '../src/drive-app/city/schoolyard-plan.js';
import { roadGrid } from '../src/drive-app/city/build.js';
import { apronOf, isCampus, planServices, serviceOf, serviceZone } from '../src/drive-app/city/services-plan.js';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', file = new URL( `../drive/public/cities/${ id }.json`, import.meta.url ), city = JSON.parse( readFileSync( file ) );
const [ lat0, lon0 ] = city.origin, R = 6371008.8 * Math.PI / 180, kx = R * Math.cos( lat0 * Math.PI / 180 );
const { columns, rows, spacing, west, north } = city.ground, bytes = readFileSync( new URL( `../drive/public/cities/${ city.ground.file }`, import.meta.url ) ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * rows * 2 ) );
const lie = ( x, y ) => { const c = Math.min( columns - 1.001, Math.max( 0, ( x - west ) / spacing ) ), r = Math.min( rows - 1.001, Math.max( 0, ( north - y ) / spacing ) ), i = Math.floor( r ) * columns + Math.floor( c ), u = c % 1, v = r % 1; return Math.max( 0, ( raw[ i ] * ( 1 - u ) + raw[ i + 1 ] * u ) * ( 1 - v ) + ( raw[ i + columns ] * ( 1 - u ) + raw[ i + columns + 1 ] * u ) * v ) / 10; };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };

// The city's own buildings, by 50 m squares.
const C = 50, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
for ( const [ flat, base, top ] of city.buildings ) {

	const ring = []; for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), one = { ring, floor: base / 10, top: top / 10, area: areaOf( ring ) };
	for ( let x = Math.floor( Math.min( ...xs ) / C ); x <= Math.floor( Math.max( ...xs ) / C ); x ++ ) for ( let y = Math.floor( Math.min( ...ys ) / C ); y <= Math.floor( Math.max( ...ys ) / C ); y ++ ) { const k = x * 65536 + y; if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( one ); }

}
const over = ( x, y ) => ( cells.get( key( x, y ) ) ?? [] ).filter( one => inside( one.ring, x, y ) );

// The world map's word for them.
const box = [ lat0 + ( north - rows * spacing ) / R, lon0 + west / kx, lat0 + north / R, lon0 + ( west + columns * spacing ) / kx ], version = await release( fetch ), seen = new Map(), grounds = [];
for ( const [ theme, name, z ] of [ [ 'buildings', 'building', 14 ], [ 'base', 'land_use', 13 ] ] ) {

	const n = 2 ** z, tx = lon => Math.floor( ( lon + 180 ) / 360 * n ), ty = lat => Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n );
	for ( let X = tx( box[ 1 ] ); X <= tx( box[ 3 ] ); X ++ ) for ( let Y = ty( box[ 2 ] ); Y <= ty( box[ 0 ] ); Y ++ ) {

		const tile = await archiveOf( version, theme ).getZxy( z, X, Y ), layer = tile && layersOf( tile.data )[ name ];
		for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

			const f = layer.feature( i ), p = f.properties;
			if ( theme === 'base' ? f.type !== 3 || ! isCampus( p ) : ! /^(fire_station|school|kindergarten|hospital)$/.test( p.class ?? '' ) ) continue;
			const ring = f.loadGeometry()[ 0 ].slice( 0, - 1 ).map( q => { const lon = ( X + q.x / f.extent ) / n * 360 - 180, lat = Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( Y + q.y / f.extent ) / n ) ) ) * 180 / Math.PI; return [ ( lon - lon0 ) * kx, ( lat - lat0 ) * R ]; } );
			if ( theme === 'base' ) grounds.push( { ring, name: p[ '@name' ] } );
			else if ( ring.length > 2 && ( ! seen.has( p.id ) || areaOf( ring ) > areaOf( seen.get( p.id ).ring ) ) ) seen.set( p.id, { ring, p } );

		}

	}

}

// Each as the city has it: its own outline of what stands there, and how high.
const models = ICON_PLACES.map( icon => [ ( icon.lon - lon0 ) * kx, ( icon.lat - lat0 ) * R, ( icon.reach ?? 30 ) + 15 ] ).filter( ( [ x, y ] ) => Math.hypot( x, y ) < 9000 );
const buildings = [];
for ( const { ring, p } of seen.values() ) {

	if ( ! serviceOf( p, areaOf( ring ) ) ) continue;
	let x = 0, y = 0;
	for ( const q of ring ) { x += q[ 0 ] / ring.length; y += q[ 1 ] / ring.length; }
	if ( models.some( m => Math.hypot( m[ 0 ] - x, m[ 1 ] - y ) < m[ 2 ] ) ) continue;
	const own = ( over( x, y ).length ? over( x, y ) : over( ( ring[ 0 ][ 0 ] + x ) / 2, ( ring[ 0 ][ 1 ] + y ) / 2 ) ).sort( ( a, b ) => a.floor - b.floor || b.area - a.area )[ 0 ];
	if ( own && own.area > areaOf( ring ) * 0.4 && own.area < areaOf( ring ) * 2.5 ) buildings.push( { ring: own.ring, area: own.area, top: own.top - own.floor > 2 ? own.top : 6, p } );

}
const streets = city.roads.filter( ( [ , , cls, deck ] ) => cls !== 'path' && ! Array.isArray( deck ) ).flatMap( ( [ line, width ] ) => { const out = []; for ( let i = 0; i + 3 < line.length; i += 2 ) out.push( [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, width / 2 ] ); return out; } );
const cm = v => Math.round( v * 100 ) / 100, list = planServices( buildings, { streets, zone: serviceZone( lat0, lon0 ), lie, free: ( x, y ) => ! over( x, y ).length, grounds, roof: ( x, y ) => Math.max( 0, ...over( x, y ).map( one => one.top ) ) } );
// (A school's court and portables, off the streets, fields, playgrounds and car parks.)
const extras = JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.extras.json`, import.meta.url ) ) ), two = flat => { const ring = []; for ( let i = 0; i + 1 < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] ); return ring; };
const taken = [ ...extras.lots ?? [], ...extras.gardens ?? [], ...extras.sites ?? [] ].map( two ), plays = ( extras.playgrounds ?? [] ).map( ( [ x, y, size ] ) => [ x / 10, y / 10, size * 0.7 + 2 ] ), onRoad = roadGrid( city );
const onField = extras.pitches ? ( x, y ) => extras.pitches.some( ( [ px, py, a, b, turn ] ) => { const dx = x - px / 10, dy = y - py / 10; if ( Math.hypot( dx, dy ) > Math.hypot( a, b ) ) return false; const t = turn / 100, u = dx * Math.cos( t ) + dy * Math.sin( t ), v = dy * Math.cos( t ) - dx * Math.sin( t ); return Math.abs( u ) < Math.max( a, b ) + 1 && Math.abs( v ) < Math.max( a, b ) + 1; } ) : () => false;
const clear = ( x, y ) => [ [ 0, 0 ], [ 1.2, 0 ], [ - 1.2, 0 ], [ 0, 1.2 ], [ 0, - 1.2 ] ].every( ( [ a, b ] ) => ! over( x + a, y + b ).length ) && ! onRoad( x, y, 1 ) && ! onField( x, y ) && ! plays.some( p => Math.hypot( p[ 0 ] - x, p[ 1 ] - y ) < p[ 2 ] ) && ! taken.some( ring => inside( ring, x, y ) );
const yards = planYards( list, grounds, { lie, free: clear } );
city.services = { ...yards.length && { yards: yards.map( one => ( { ...one, at: one.at.map( cm ), out: one.out.map( v => Math.round( v * 1e4 ) / 1e4 ) } ) ) }, rings: [ ...list.map( one => apronOf( one ).flatMap( q => q.map( v => Math.round( v * 10 ) ) ) ), ...yardRings( yards ) ], list: list.map( one => ( { ...one, at: one.at.map( cm ), out: one.out.map( v => Math.round( v * 1e4 ) / 1e4 ), long: cm( one.long ), room: cm( one.room ), high: cm( one.high ), ground: one.ground.map( cm ), ...one.pad && { pad: Object.fromEntries( Object.entries( one.pad ).map( ( [ k, v ] ) => [ k, cm( v ) ] ) ) } } ) ) };
console.log( `${ id }: ${ seen.size } on the map, ${ buildings.length } in the city, ${ list.length } fronts, ${ yards.filter( one => one.kind === 'court' ).length } school courts, ${ yards.filter( one => one.kind === 'huts' ).length } rows of portables` );
for ( const one of list ) console.log( ' ', one.kind, one.name || one.word, one.at.map( Math.round ).join( ',' ), 'out', one.out.map( v => v.toFixed( 2 ) ).join( ',' ), 'room', Math.round( one.room ), 'high', Math.round( one.high ), one.pad ? 'helipad' : '' );
for ( const one of yards ) console.log( '  yard', one.kind, one.w, one.many ?? '', one.at.map( Math.round ).join( ',' ), one.older ? 'older' : '' );
if ( ! process.argv.includes( '--dry' ) ) writeFileSync( file, JSON.stringify( city ) );
