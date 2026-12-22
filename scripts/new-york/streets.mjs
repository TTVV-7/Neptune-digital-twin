// New York's own records of its streets, made into what the game reads (src/drive-app/city/street-records.js): every street
// tree, how wide each street is and how it's divided (lanes, bus and bike lanes, parked cars), and what stands on the
// sidewalks (bus shelters, LinkNYC kiosks, newsstands, bike racks, hydrants, benches, the scaffolding up just now).
//   node scripts/new-york/streets.mjs fetch     the records, into <CITY_NEW_YORK>/records (some 200 MB, a few minutes)
//   node scripts/new-york/streets.mjs           drive/public/cities/streets/new-york/<x>-<y>.bin, one to a map tile, and
//                                               src/drive-app/city/looks/new-york-streets.js, which tiles there are
// (NYC Open Data, free for any use by the city's Local Law 11 of 2012, its source named: street-records.js's STREETS_CREDIT.
// The scaffolding is the Department of Buildings' permits: whose they are isn't asked for. records.mjs's `points` say where a
// building with one stands, so fetch those first.)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { THINGS, packStreets, unpackStreets } from '../../src/drive-app/city/street-records.js';
import { CACHE, R } from './common.mjs';
import { fetchSets, rowsOf } from './open-data.mjs';

const RAW = join( CACHE, 'records' ), REPO = join( import.meta.dirname, '../..' ), OUT = join( REPO, 'drive/public/cities/streets/new-york' );
const today = process.env.DAY ?? new Date().toISOString().slice( 0, 10 );
const SETS = {
	trees: [ 'hn5i-inap', 'genusspecies,dbh,geometry', 100000, 'tpstructure=\'Full\' and tpcondition not in (\'Dead\')' ],
	centerline: [ 'inkn-q76z', 'the_geom,rw_type,streetwidth,number_travel_lanes,number_park_lanes,trafdir', 25000, 'rw_type in (\'1\',\'2\',\'3\')' ],
	bus: [ 'ycrg-ses3', 'the_geom,lane_type,lane_color,direction', 5000 ],
	bikes: [ 'mzxg-pwib', 'the_geom,facilitycl,onoffst,ft_facilit,tf_facilit', 30000, 'status=\'Current\'' ],
	shelters: [ 't4f2-8md7', 'latitude,longitude', 10000 ],
	links: [ 's4kf-3yrf', 'latitude,longitude', 10000, 'link_installation_status=\'Live\'' ],
	stands: [ 'w9zq-xm8b', 'latitude,longitude', 5000 ],
	racks: [ '592z-n7dk', 'latitude,longitude', 50000 ],
	hydrants: [ '5bgh-vtsn', 'latitude,longitude', 100000 ],
	benches: [ 'esmy-s8q5', 'latitude,longitude', 10000 ],
	plazas: [ 'k5k6-6jex', 'the_geom', 1000 ],
	sheds: [ 'rbx6-tga4', 'bin', 50000, `work_type='Sidewalk Shed' and permit_status='Permit Issued' and expired_date > '${ today }'` ],
};
if ( process.argv[ 2 ] === 'fetch' ) { await fetchSets( RAW, process.argv[ 3 ] ? { [ process.argv[ 3 ] ]: SETS[ process.argv[ 3 ] ] } : SETS ); process.exit(); }

const t0 = Date.now(), say = ( ...what ) => console.log( `${ ( ( Date.now() - t0 ) / 1000 ).toFixed( 0 ) } s`, ...what );
const rows = name => rowsOf( RAW, name );
const N = 2 ** 14, tileX = lon => ( lon + 180 ) / 360 * N, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * N;
const LAT = 40.7 * Math.PI / 180, X = lon => ( lon + 74 ) * Math.PI / 180 * R * Math.cos( LAT ), Y = lat => ( lat - 40.7 ) * Math.PI / 180 * R;	// (m, for what's near what)
const tiles = new Map();
const add = ( name, lat, lon, what = {} ) => {

	const x = tileX( lon ), y = tileY( lat ), key = `${ Math.floor( x ) }-${ Math.floor( y ) }`;
	if ( ! tiles.has( key ) ) tiles.set( key, {} );
	( tiles.get( key )[ name ] ??= [] ).push( { x: x % 1, y: y % 1, ...what } );

};
const linesOf = text => [ ...( text ?? '' ).matchAll( /\(([^()]+)\)/g ) ].map( ( [ , line ] ) => line.split( ',' ).map( q => q.trim().split( /\s+/ ).map( Number ) ) ).filter( line => line.length > 1 );
// Every ~`step` m along a line: [ lon, lat, way (radians clockwise from north) ].
function* along( line, step ) {

	const far = [ 0 ];
	for ( let i = 1; i < line.length; i ++ ) far.push( far[ i - 1 ] + Math.hypot( X( line[ i ][ 0 ] ) - X( line[ i - 1 ][ 0 ] ), Y( line[ i ][ 1 ] ) - Y( line[ i - 1 ][ 1 ] ) ) );
	const total = far.at( - 1 ), count = Math.max( 1, Math.round( total / step ) );
	if ( total < 2 ) return;
	for ( let k = 0, i = 1; k < count; k ++ ) {

		const d = total * ( k + 0.5 ) / count;
		while ( i < line.length - 1 && far[ i ] < d ) i ++;
		const a = line[ i - 1 ], b = line[ i ], t = far[ i ] > far[ i - 1 ] ? ( d - far[ i - 1 ] ) / ( far[ i ] - far[ i - 1 ] ) : 0;
		yield [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, Math.atan2( X( b[ 0 ] ) - X( a[ 0 ] ), Y( b[ 1 ] ) - Y( a[ 1 ] ) ) ];

	}

}

class Near {

	constructor( cell ) { this.cell = cell; this.cells = new Map(); }

	put( x, y, what ) { const key = Math.floor( x / this.cell ) * 65536 + Math.floor( y / this.cell ); if ( ! this.cells.has( key ) ) this.cells.set( key, [] ); this.cells.get( key ).push( [ x, y, what ] ); }

	* about( x, y, most ) {

		const n = Math.ceil( most / this.cell ), cx = Math.floor( x / this.cell ), cy = Math.floor( y / this.cell );
		for ( let i = - n; i <= n; i ++ ) for ( let j = - n; j <= n; j ++ ) for ( const [ px, py, what ] of this.cells.get( ( cx + i ) * 65536 + cy + j ) ?? [] ) { const d = Math.hypot( px - x, py - y ); if ( d <= most ) yield [ d, what ]; }

	}

}

// The bus and bike lanes, by where they run.
const buses = new Near( 20 ), bikes = new Near( 20 );
const COMPASS = { N: 0, E: Math.PI / 2, S: Math.PI, W: - Math.PI / 2 };
for ( const r of rows( 'bus' ) ) {

	const type = /^offset/i.test( r.lane_type ) ? 2 : /^(curbside|busway|bus only|left-side|buses and)/i.test( r.lane_type ) ? 1 : 0;
	if ( ! type || ! /red/i.test( r.lane_color ) ) continue;
	for ( const line of linesOf( r.the_geom ) ) for ( const [ lon, lat, way ] of along( line, 12 ) ) buses.put( X( lon ), Y( lat ), { type, way, to: COMPASS[ r.direction?.[ 0 ] ] ?? null, both: /busway/i.test( r.lane_type ), left: /left/i.test( r.lane_type ) } );

}

for ( const r of rows( 'bikes' ) ) {

	if ( r.onoffst !== 'ON' || ! /^II?$/.test( r.facilitycl ) ) continue;
	const kind = said => ! said || /shared|signed|link|sidewalk|wide/i.test( said ) ? 0 : /protected/i.test( said ) ? 2 : 1;
	for ( const line of linesOf( r.the_geom ) ) for ( const [ lon, lat, way ] of along( line, 12 ) ) bikes.put( X( lon ), Y( lat ), { way, ft: kind( r.ft_facilit ), tf: kind( r.tf_facilit ) } );

}

const nearest = ( near, x, y, way, most = 9 ) => {

	let best = null, least = most;
	for ( const [ d, what ] of near.about( x, y, most ) ) if ( Math.abs( Math.cos( what.way - way ) ) > 0.92 && d < least ) { least = d; best = what; }
	return best;

};

// The streets.
const streets = new Near( 30 ), count = { lines: 0, bus: 0, bike: 0 };
for ( const r of rows( 'centerline' ) ) {

	const width = + r.streetwidth * 0.3048;
	for ( const line of linesOf( r.the_geom ) ) for ( const [ lon, lat, way ] of along( line, 30 ) ) {

		const x = X( lon ), y = Y( lat );
		for ( const d of [ - 10, 0, 10 ] ) streets.put( x + Math.sin( way ) * d, y + Math.cos( way ) * d, ( width || 9 ) / 2 );
		if ( ! ( width >= 3 ) || r.rw_type !== '1' ) continue;
		const o = { way, drives: r.trafdir === 'FT' ? 1 : r.trafdir === 'TF' ? 2 : 0, width, lanes: + r.number_travel_lanes || 0, parks: + r.number_park_lanes || 0, busRight: 0, busLeft: 0, bikeRight: 0, bikeLeft: 0 };
		if ( r.trafdir === 'NV' ) continue;
		// (A one-way street's bus lane is on its right as it's driven, its bike lane on its left.)
		const [ keep, off ] = o.drives === 2 ? [ 'Left', 'Right' ] : [ 'Right', 'Left' ];
		for ( const [ d, bus ] of buses.about( x, y, 9 ) ) if ( d < 9 && Math.abs( Math.cos( bus.way - way ) ) > 0.92 ) {

			if ( o.drives ) o[ `bus${ bus.left ? off : keep }` ] ||= bus.type;
			else if ( bus.both ) o.busRight = o.busLeft = bus.type;
			else o[ bus.to === null || Math.cos( bus.to - way ) >= 0 ? 'busRight' : 'busLeft' ] ||= bus.type;

		}

		const bike = nearest( bikes, x, y, way );
		if ( bike ) {

			const same = Math.cos( bike.way - way ) > 0;
			if ( o.drives ) o[ `bike${ off }` ] = Math.max( bike.ft, bike.tf );
			else { o.bikeRight = same ? bike.ft : bike.tf; o.bikeLeft = same ? bike.tf : bike.ft; }

		}

		add( 'lines', lat, lon, o );
		count.lines ++;
		if ( o.busRight || o.busLeft ) count.bus ++;
		if ( o.bikeRight || o.bikeLeft ) count.bike ++;

	}

}

say( count.lines, 'stretches of street,', count.bus, 'with a bus lane,', count.bike, 'with a bike lane' );

// The trees along them (the parks' own aren't: the game plants its parks).
const KINDS = [
	[ /^platanus/i, 'plane' ], [ /^(quercus|fagus|castanea|juglans|carya)/i, 'oak' ], [ /^(ginkgo|populus|liriodendron|metasequoia|taxodium)/i, 'aspen' ], [ /^betula/i, 'birch' ],
	[ /^(prunus.*(serrulata|yedoensis|subhirtella|cerasifera|sargent|x )|prunus|malus|cercis|magnolia|crataegus|lagerstroemia)/i, 'cherry' ],
	[ /^(gleditsia|tilia|zelkova|pyrus|styphnolobium|sophora|ulmus|celtis|robinia|gymnocladus|koelreuteria|syringa|amelanchier)/i, 'linden' ],
	[ /^pinus/i, 'pine' ], [ /^(picea|abies|tsuga|pseudotsuga)/i, 'spruce' ], [ /^(thuja|juniperus|cedrus|chamaecyparis|cryptomeria|ilex)/i, 'cedar' ],
];
const planted = {};
let away = 0;
for ( const r of rows( 'trees' ) ) {

	const at = /\(([-.\d]+) ([-.\d]+)\)/.exec( r.geometry );
	if ( ! at ) continue;
	const lon = + at[ 1 ], lat = + at[ 2 ], x = X( lon ), y = Y( lat );
	let near = false;
	for ( const [ d, half ] of streets.about( x, y, 26 ) ) if ( d < half + 10 ) { near = true; break; }
	if ( ! near ) { away ++; continue; }
	const kind = KINDS.find( ( [ test ] ) => test.test( r.genusspecies ) )?.[ 1 ] ?? 'maple';
	// (As tall as one that thick usually is on a street: 5 m at 4 inches through, 10 at a foot, 16 at 30 inches. Blossom trees are low.)
	const dbh = Math.min( 45, Math.max( 2, + r.dbh || 6 ) ), tall = 3 + 0.63 * dbh - 0.0062 * dbh * dbh;
	add( 'trees', lat, lon, { kind, height: kind === 'cherry' ? Math.min( 8, tall * 0.75 ) : tall } );
	planted[ kind ] = ( planted[ kind ] ?? 0 ) + 1;

}

say( Object.values( planted ).reduce( ( a, b ) => a + b, 0 ), 'trees along the streets,', away, 'further in;', JSON.stringify( planted ) );

for ( const name of THINGS ) if ( name !== 'sheds' ) for ( const r of rows( name ) ) if ( Math.abs( + r.latitude - 40.7 ) < 0.4 && Math.abs( + r.longitude + 74 ) < 0.5 ) add( name, + r.latitude, + r.longitude );
const wanted = new Set();
for ( const r of rows( 'sheds' ) ) if ( + r.bin % 1000000 ) wanted.add( r.bin );
let up = 0;
for ( const r of rows( 'points' ) ) if ( wanted.delete( r.bin ) ) { const at = /\(([-.\d]+) ([-.\d]+)\)/.exec( r.the_geom ); if ( at ) { add( 'sheds', + at[ 2 ], + at[ 1 ] ); up ++; } }
say( up, 'buildings with scaffolding over the sidewalk,', wanted.size, 'not found' );

// The squares made out of street (Broadway's at Times Square and on down to Union Square, and some ninety more): each one's
// outline to the nearest 30 cm, in millionths of a degree north and east of 40, -75, the first whole and the rest from the one before.
const plazas = [];
const thinned = ( line, most ) => {

	if ( line.length < 3 ) return line;
	const [ a, b ] = [ line[ 0 ], line.at( - 1 ) ], ax = X( a[ 0 ] ), ay = Y( a[ 1 ] ), dx = X( b[ 0 ] ) - ax, dy = Y( b[ 1 ] ) - ay, long = Math.hypot( dx, dy );
	let far = 0, at = 0;
	for ( let i = 1; i < line.length - 1; i ++ ) { const x = X( line[ i ][ 0 ] ) - ax, y = Y( line[ i ][ 1 ] ) - ay, d = long > 0.01 ? Math.abs( x * dy - y * dx ) / long : Math.hypot( x, y ); if ( d > far ) far = d, at = i; }
	return far < most ? [ a, b ] : [ ...thinned( line.slice( 0, at + 1 ), most ).slice( 0, - 1 ), ...thinned( line.slice( at ), most ) ];

};
for ( const r of rows( 'plazas' ) ) for ( const polygon of r.the_geom.split( /\)\s*\)\s*,\s*\(\s*\(/ ) ) {

	const [ line ] = linesOf( `(${ polygon.replace( /^[^\d-]*/, '' ).replace( /\)[\s\S]*$/, '' ) })` );
	if ( ! line ) continue;
	const ring = thinned( line, 0.3 ).slice( 0, - 1 );
	let area = 0;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) area += X( ring[ j ][ 0 ] ) * Y( ring[ i ][ 1 ] ) - X( ring[ i ][ 0 ] ) * Y( ring[ j ][ 1 ] );
	if ( ring.length < 3 || Math.abs( area / 2 ) < 60 ) continue;
	const whole = ring.map( ( [ lon, lat ] ) => [ Math.round( ( lat - 40 ) * 1e6 ), Math.round( ( lon + 75 ) * 1e6 ) ] );
	plazas.push( whole.flatMap( ( p, i ) => i ? [ p[ 0 ] - whole[ i - 1 ][ 0 ], p[ 1 ] - whole[ i - 1 ][ 1 ] ] : p ) );

}

say( plazas.length, 'plazas,', plazas.reduce( ( sum, p ) => sum + p.length / 2, 0 ), 'corners' );

rmSync( OUT, { recursive: true, force: true } );
mkdirSync( OUT, { recursive: true } );
const has = {}, sums = {};
let bytes = 0, most = 0;
for ( const [ key, lists ] of [ ...tiles ].sort() ) {

	// (A tile with a tree or two of a park across the city's edge isn't worth a file.)
	if ( ( lists.lines?.length ?? 0 ) < 5 ) continue;
	const packed = packStreets( lists ), back = unpackStreets( packed );
	for ( const name in lists ) { sums[ name ] = ( sums[ name ] ?? 0 ) + lists[ name ].length; if ( back[ name ].length !== lists[ name ].length ) throw new Error( `${ key } ${ name }` ); }
	writeFileSync( join( OUT, `${ key }.bin` ), packed );
	bytes += packed.length;
	most = Math.max( most, packed.length );
	const [ x, y ] = key.split( '-' ).map( Number );
	( has[ x ] ??= [] ).push( y );

}

writeFileSync( join( REPO, 'src/drive-app/city/looks/new-york-streets.js' ), `// Written by scripts/new-york/streets.mjs: the map tiles (zoom 14, by x) there are New York's street records for, and the outlines of its plazas (street-records.js's plazaRing).\nexport default ${ JSON.stringify( has ) };\nexport const plazas = [\n${ plazas.map( p => `\t${ JSON.stringify( p ) },\n` ).join( '' ) }];\n` );
say( Object.values( has ).flat().length, 'tiles,', Math.round( bytes / 1024 ), 'KB, the biggest', Math.round( most / 1024 ), 'KB;', JSON.stringify( sums ) );
