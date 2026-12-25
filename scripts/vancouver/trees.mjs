// The North Shore's trees (trees.py) packed for the game: real-trees.js's files, one to a map tile, and which tiles there are.
//   node scripts/vancouver/trees.mjs ~/.cache/vancouver-metro
//   node scripts/vancouver/trees.mjs <folder of scripts/burnaby/footprints.py> burnaby      (New Westminster too)
//   node scripts/vancouver/trees.mjs <folder of scripts/surrey/footprints.py> surrey            (White Rock too)
// A tree's kind by how it stands: a cone is a fir, a cedar or a spruce, a dome a maple, an oak, a birch or (low) a cherry.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { packStreets } from '../../src/drive-app/city/street-records.js';
import { realRing, within } from '../../src/drive-app/city/real-trees.js';

const area = process.argv[ 3 ] ?? 'vancouver', WEST = area === 'burnaby', ROCK = area === 'surrey';
const Z = 14, STEP = 3, out = new URL( `../../drive/public/cities/trees/${ area }/`, import.meta.url ).pathname, ring = realRing( ROCK ? 'northwest' : 'vancouver', WEST ? 1 : 0 );
const tiles = new Map(), count = {};
// What the lidar has as tall as trees and isn't: the two bridges, and the port's trains, cranes, stacks and heaps. [ lat, lon, ... ] round each.
const NOT = ROCK ? [
	// The Fraser along the north side (its bridges).
	[ 49.1990, - 122.9180, 49.2025, - 122.9040, 49.2075, - 122.8940, 49.2110, - 122.8890, 49.2060, - 122.8840, 49.1990, - 122.8950, 49.1930, - 122.9150, 49.1840, - 122.9400, 49.1880, - 122.9450, 49.1950, - 122.9250 ],
	// Semiahmoo Bay, seaward of the railway along the beach (the pier and its lamps).
	[ 49.02475, - 122.85219, 49.02472, - 122.84253, 49.02539, - 122.83338, 49.02510, - 122.82324, 49.02359, - 122.81444, 49.02211, - 122.80945, 49.02013, - 122.80274, 49.01800, - 122.79553, 49.01647, - 122.79038, 49.01395, - 122.78184, 49.01144, - 122.77341, 49.00651, - 122.76331, 48.99000, - 122.76100, 48.99000, - 122.85700 ],
] : WEST ? [
	// The Fraser under the bridges (SkyBridge, Pattullo, the rail bridge).
	[ 49.1990, - 122.9180, 49.2025, - 122.9040, 49.2075, - 122.8940, 49.2110, - 122.8890, 49.2060, - 122.8840, 49.1990, - 122.8950, 49.1930, - 122.9150, 49.1840, - 122.9400, 49.1880, - 122.9450, 49.1950, - 122.9250 ],
	// Burnaby's refinery and the tank farm on the mountain's south side.
	[ 49.2830, - 123.0050, 49.2945, - 123.0050, 49.2945, - 122.9860, 49.2830, - 122.9860 ],
	[ 49.2615, - 122.9460, 49.2700, - 122.9460, 49.2700, - 122.9280, 49.2615, - 122.9280 ],
] : [
	[ 49.3146, - 123.1396, 49.3180, - 123.1368, 49.3212, - 123.1336, 49.3208, - 123.1329, 49.3176, - 123.1361, 49.3142, - 123.1388 ],
	[ 49.2922, - 123.0274, 49.3018, - 123.0274, 49.3018, - 123.0254, 49.2988, - 123.0236, 49.2922, - 123.0236 ],
	[ 49.3147, - 123.1268, 49.3160, - 123.1245, 49.3163, - 123.1180, 49.3155, - 123.1140, 49.3150, - 123.1105, 49.3152, - 123.1065, 49.3146, - 123.1037, 49.3131, - 123.1030, 49.3132, - 123.0935, 49.3135, - 123.0918, 49.3095, - 123.0895, 49.3060, - 123.1000, 49.3070, - 123.1300 ],
	[ 49.3101, - 123.0850, 49.3100, - 123.0812, 49.3101, - 123.0801, 49.3103, - 123.0784, 49.3092, - 123.0777, 49.3084, - 123.0762, 49.3078, - 123.0735, 49.3070, - 123.0718, 49.3061, - 123.0695, 49.3060, - 123.0650, 49.3067, - 123.0610, 49.3072, - 123.0575, 49.3079, - 123.0540, 49.3081, - 123.0500, 49.3081, - 123.0450, 49.3068, - 123.0405, 49.3052, - 123.0398, 49.3010, - 123.0388, 49.3010, - 123.0372, 49.3003, - 123.0300, 49.2990, - 123.0275, 49.2930, - 123.0275, 49.2930, - 123.0450, 49.3020, - 123.0700, 49.3040, - 123.0850 ],
];
const inside = ( ring, y, x ) => { let odd = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ring[ i ] > y !== ring[ j ] > y && x < ( ring[ j + 1 ] - ring[ i + 1 ] ) * ( y - ring[ i ] ) / ( ring[ j ] - ring[ i ] ) + ring[ i + 1 ] ) odd = ! odd; return odd; };
// And a tower's own edge, where its walls stand a little off its outline: nothing over 14 m within 3 m of a building.
const R = 111195, [ LAT, LON ] = ROCK ? [ 49.11, - 122.80 ] : WEST ? [ 49.25, - 122.95 ] : [ 49.245, - 123.03 ], COS = Math.cos( LAT * Math.PI / 180 ), CELL = 60, towers = new Map();
for ( const b of JSON.parse( readFileSync( join( process.argv[ 2 ], 'buildings.json' ), 'utf8' ) ) ) {

	if ( ! WEST && ! ROCK && ( b.lat < 49.294 || b.lon < - 123.3 ) ) continue;
	const xs = b.ring.map( q => q[ 0 ] ), ys = b.ring.map( q => q[ 1 ] );
	for ( let i = Math.floor( ( Math.min( ...xs ) - 3 ) / CELL ); i <= Math.floor( ( Math.max( ...xs ) + 3 ) / CELL ); i ++ ) for ( let j = Math.floor( ( Math.min( ...ys ) - 3 ) / CELL ); j <= Math.floor( ( Math.max( ...ys ) + 3 ) / CELL ); j ++ ) { const key = `${ i },${ j }`; if ( ! towers.has( key ) ) towers.set( key, [] ); towers.get( key ).push( b.ring.flat() ); }

}
const near = ( ring, x, y, r ) => { for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) { const dx = ring[ j ] - ring[ i ], dy = ring[ j + 1 ] - ring[ i + 1 ], t = Math.max( 0, Math.min( 1, ( ( x - ring[ i ] ) * dx + ( y - ring[ i + 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( ring[ i ] + dx * t - x, ring[ i + 1 ] + dy * t - y ) < r ) return true; } return inside( ring, x, y ); };
const onBuilding = ( lat, lon, r ) => { const x = ( lon - LON ) * R * COS, y = ( lat - LAT ) * R; return ( towers.get( `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }` ) ?? [] ).some( ring => near( ring, x, y, r ) ); };
let left = [ 0, 0 ];
// The shopping streets' own trees are maples and cherries, however pointed a small one reads. [ south, west, north, east ]
const TOWN = [ [ 49.3085, - 123.0860, 49.3345, - 123.0685 ], [ 49.3240, - 123.1640, 49.3295, - 123.1330 ], [ 49.3325, - 123.1880, 49.3365, - 123.1790 ], [ 49.3350, - 123.1035, 49.3385, - 123.0985 ] ];
const roll = ( a, b, c ) => { let h = Math.imul( Math.round( a * 1e6 ), 374761393 ) ^ Math.imul( Math.round( b * 1e6 ), 668265263 ) ^ Math.imul( c, 2147483647 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( ( h ^ h >>> 16 ) >>> 0 ) / 4294967296; };
for ( const line of readFileSync( join( process.argv[ 2 ], 'trees.jsonl' ), 'utf8' ).split( '\n' ).filter( Boolean ) ) for ( const [ lat, lon, height, cone ] of JSON.parse( line ) ) {

	if ( ! within( ring, lat, lon ) ) continue;
	if ( NOT.some( area => inside( area, lat, lon ) ) ) { left[ 0 ] ++; continue; }
	// (Lonsdale's foot is new since its shipyard closed: young street trees, and what's tall there is a crane or a tower.)
	if ( height > 14 && lat < 49.3119 && lat > 49.3085 && lon > - 123.0850 && lon < - 123.0755 ) { left[ 1 ] ++; continue; }
	if ( onBuilding( lat, lon, height > 14 ? 3 : 0.1 ) ) { left[ 1 ] ++; continue; }
	const r = roll( lat, lon, 1 );
	// (Over 24 m here nearly everything is a conifer, however its crown reads at a metre a dot.)
	const town = height < 20 && ( TOWN.some( ( [ a, b, c, d ] ) => lat > a && lat < c && lon > b && lon < d ) );
	const conifer = town ? height > 15 && cone > 0.6 : height > 26 ? true : height > 24 ? r < 0.94 : height > 15 ? cone > 0.22 || r < 0.45 : cone > 0.45 || r < 0.12, s = roll( lat, lon, 2 );
	const kind = conifer ? s < 0.5 ? 'fir' : s < 0.88 ? 'cedar' : 'spruce' : height < 8 && s < 0.35 ? 'cherry' : s < 0.72 ? 'maple' : s < 0.86 ? 'oak' : 'birch';
	const x = ( lon + 180 ) / 360 * 2 ** Z, y = ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z, key = `${ Math.floor( x ) }-${ Math.floor( y ) }`;
	if ( ! tiles.has( key ) ) tiles.set( key, [] );
	tiles.get( key ).push( { x: x % 1, y: y % 1, kind, height } );
	count[ kind ] = ( count[ kind ] ?? 0 ) + 1;

}

mkdirSync( out, { recursive: true } );
for ( const file of readdirSync( out ) ) if ( /^\d+-\d+\.bin$/.test( file ) ) rmSync( join( out, file ) );
const has = {};
let bytes = 0;
for ( const [ key, trees ] of [ ...tiles ].sort( ( [ a ], [ b ] ) => a < b ? - 1 : 1 ) ) {

	const [ x, y ] = key.split( '-' ).map( Number ), file = packStreets( { trees }, STEP );
	writeFileSync( join( out, key + '.bin' ), file );
	( has[ x ] ??= [] ).push( y );
	bytes += file.length;

}
writeFileSync( new URL( `../../src/drive-app/city/looks/${ area }-trees.js`, import.meta.url ), `// Made by scripts/vancouver/trees.mjs: the map tiles (zoom 14) with a file of real trees. What's in here: ../real-trees.js.\nexport default ${ JSON.stringify( has ) };\n` );
console.log( 'left out', left, count, tiles.size, 'tiles,', bytes >> 10, 'KB, the most in one', Math.max( ...[ ...tiles.values() ].map( t => t.length ) ) );
