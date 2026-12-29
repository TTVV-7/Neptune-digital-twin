// City Drive's underground (underground.js, tunnels.js, metro.js, parkade.js), without a browser:
// how deep the tunnels go, the ramps, what's cut out of the ground, the trains and the car parks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BufferAttribute, BufferGeometry, Raycaster, Vector2, Vector3 } from 'three';
import { HIGH, SLAB, letUnder, planUnderground, underRecord } from '../src/drive-app/city/underground.js';
import { buildTunnels, cutOpenings, openingTest, tubesOf } from '../src/drive-app/city/tunnels.js';
import { metroLines, runMetro } from '../src/drive-app/city/metro.js';
import { buildParkades, fitParkade } from '../src/drive-app/city/parkade.js';
import { lookUnder } from '../src/drive-app/city/below.js';
import { withoutStrips } from '../src/drive-app/city/place.js';

const steepest = ( line, y ) => { let most = 0; for ( let i = 1; i < y.length; i ++ ) most = Math.max( most, Math.abs( y[ i ] - y[ i - 1 ] ) / Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) ); return most; };

// A road under a crossing street on flat ground: tunnel from x = -60 to 60, streets on to both sides.
const flatCity = () => ( {
	tunnels: [ { line: [ [ - 60, 0 ], [ 60, 0 ] ], kind: 'road', level: 1, half: 6.2, width: 10, cls: 'minor', oneway: 0, name: 'Test Tunnel' } ],
	streets: [ { line: [ [ - 300, 0 ], [ - 60, 0 ] ], width: 10 }, { line: [ [ 60, 0 ], [ 300, 0 ] ], width: 10 }, { line: [ [ 0, - 200 ], [ 0, 200 ] ], width: 10 } ],
	ground: () => 20,
} );

test( 'a tunnel on flat ground goes under what crosses it, with ramps no steeper than a road', () => {

	const plan = planUnderground( flatCity() ), [ made ] = plan.tunnels;
	assert.ok( made, 'there is room for it' );
	const under = made.line.findIndex( ( [ x ] ) => Math.abs( x ) < 3 );
	assert.ok( 20 - made.y[ under ] >= HIGH.road + SLAB, `roofed under the crossing (${ 20 - made.y[ under ] } m down)` );
	assert.ok( steepest( made.line, made.y ) <= 0.145 );
	assert.equal( plan.ramps.length, 2 );
	for ( const ramp of plan.ramps ) {

		assert.ok( steepest( ramp.line, ramp.y ) <= 0.145 );
		assert.ok( Math.abs( ramp.y[ ramp.y.length - 1 ] - 20 ) < 0.15, 'back up on the street at its end' );
		const end = made.line.findIndex( p => Math.hypot( p[ 0 ] - ramp.line[ 0 ][ 0 ], p[ 1 ] - ramp.line[ 0 ][ 1 ] ) < 0.1 );
		assert.ok( Math.abs( made.y[ end ] - ramp.y[ 0 ] ) < 0.05, 'it meets the tunnel' );

	}

} );

test( "a ramp begins at the edge of the street it leaves, not out in its lanes", () => {

	const { tunnels, streets, ground } = flatCity(), wide = 14;
	const plan = planUnderground( { tunnels, ground, streets: [ { line: [ [ - 110, 0 ], [ - 60, 0 ] ], width: 10 }, streets[ 1 ], streets[ 2 ], { line: [ [ - 110, - 200 ], [ - 110, 0 ], [ - 110, 200 ] ], width: wide } ] } );
	assert.equal( plan.ramps.length, 2 );
	const ends = plan.ramps.map( ramp => ramp.line.at( - 1 )[ 0 ] ), left = Math.min( ...ends );
	assert.ok( left < - 60 && left > - 110 + wide / 2, `it starts at ${ left }` );

} );

test( 'a tunnel through a hill goes straight through', () => {

	const plan = planUnderground( { ...flatCity(), ground: x => 20 + 60 * Math.max( 0, 1 - Math.abs( x ) / 58 ) } );
	assert.ok( Math.max( ...plan.tunnels[ 0 ].y ) < 21 && Math.min( ...plan.tunnels[ 0 ].y ) > 12 );

} );

test( 'a gap in the map halfway through a mountain is no way out of its railway', () => {

	const rail = line => ( { line, rail: true, width: 3 } ), dig = line => ( { line, kind: 'rail', level: 1 } );
	const outside = [ rail( [ [ - 900, 0 ], [ - 600, 0 ] ] ), rail( [ [ 600, 0 ], [ 900, 0 ] ] ) ];
	const mountain = x => 20 + 200 * Math.max( 0, 1 - Math.abs( x ) / 580 );
	const plan = planUnderground( { tunnels: [ dig( [ [ - 600, 0 ], [ - 8, 0 ] ] ), dig( [ [ 8, 0 ], [ 600, 0 ] ] ) ], streets: [ ...outside, rail( [ [ - 8, 0 ], [ 8, 0 ] ] ) ], ground: mountain } );
	assert.equal( plan.count.mouths, 2, 'the real ones, either side of the mountain' );
	for ( const { line, y } of plan.tunnels ) assert.ok( line.every( ( [ x ], i ) => Math.abs( x ) > 540 || y[ i ] < mountain( x ) - 5 ) && Math.max( ...y ) < 60, `the tracks stay down in it (up to ${ Math.max( ...y ).toFixed( 1 ) } m)` );
	// (A line that climbs as railways do still comes out at both its ends.)
	const climbing = planUnderground( { tunnels: [ dig( [ [ - 600, 0 ], [ 600, 0 ] ] ) ], streets: outside, ground: x => 44 + x * 0.04 + 80 * Math.max( 0, 1 - Math.abs( x ) / 580 ) } ), { y } = climbing.tunnels[ 0 ];
	assert.equal( climbing.count.mouths, 2 );
	assert.ok( y[ y.length - 1 ] - y[ 0 ] > 40 );

} );

test( 'two tracks side by side run at one depth, with one station for both', () => {

	const track = ( y, level ) => ( { line: [ [ - 400, y ], [ 400, y ] ], kind: 'rail', level, metro: true } );
	const plan = planUnderground( { tunnels: [ track( 0, 1 ), track( 5, 3 ) ], stations: [ { x: 0, y: 2, name: 'Middle' } ], ground: () => 30, streets: [ { line: [ [ - 400, 40 ], [ 400, 40 ] ], width: 8 } ], inside: ( x, y ) => Math.abs( x ) < 399 && Math.abs( y ) < 399 } );
	assert.ok( Math.abs( plan.tunnels[ 0 ].y[ 40 ] - plan.tunnels[ 1 ].y[ 40 ] ) < 0.1 );
	assert.equal( plan.halls.length, 1 );
	assert.equal( plan.halls[ 0 ].tracks.length, 2 );
	assert.equal( plan.stairs.length, 1, 'a way down from the street' );

} );

function cityOf( { tunnels, streets, ...rest } ) {

	const plan = planUnderground( { tunnels, streets, ...rest } ), record = underRecord( plan, tunnels, 500, 500 );
	const roads = streets.map( ( { line, width } ) => [ line.flat().map( v => v * 10 ), width, 'minor' ] );
	roads.push( ...record.roads );
	const lanes = {}, under = letUnder( JSON.parse( JSON.stringify( record ) ), roads, [], lanes );
	return { roads, lanes, under };

}

test( 'the ramps are let into the streets, and the tunnel can be driven right through', () => {

	const city = cityOf( flatCity() );
	assert.equal( city.roads.filter( r => r[ 6 ] === 2 ).length, 2 );
	assert.ok( city.roads.some( r => ! r[ 6 ] && r[ 0 ][ 0 ] === - 3000 ), 'the rest of the street stays on the ground' );
	const built = buildTunnels( city, () => 20 );
	built.group.updateMatrixWorld( true );
	const ray = new Raycaster();
	for ( let x = - 58; x <= 58; x += 2 ) {

		const zone = built.zone( x, 1, 20 - 0.2 ) ?? built.zone( x, 1, 13.5 );
		assert.ok( zone, `in the tunnel at ${ x }` );
		ray.set( new Vector3( - x, zone.floor + 3, 1 ), new Vector3( 0, - 1, 0 ) );
		const hit = ray.intersectObject( built.group, true )[ 0 ];
		assert.ok( hit && Math.abs( hit.point.y - zone.floor ) < 0.45, `a floor at ${ x }` );

	}

	assert.equal( built.zone( 0, 1, 13 ).roofed, true );
	assert.equal( built.zone( 0, 100, 13 ), null );
	assert.ok( built.openings.length > 4 );
	assert.equal( openingTest( built.openings )( 0, 0 ), false, 'the crossing street keeps its ground' );
	assert.equal( openingTest( built.openings )( - 64, 0 ), true, 'and the ramp has none over it' );

} );

test( 'the ground is cut exactly along an opening', () => {

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, 5, 0, - 20, 5, 0, - 20, 5, 20, 0, 5, 20 ] ), 3 ) );
	g.setIndex( [ 0, 1, 2, 0, 2, 3 ] );
	const cut = cutOpenings( g, [ { ring: [ [ 4, 4 ], [ 12, 4 ], [ 12, 9 ], [ 4, 9 ] ], floor: 0, top: 5, deep: 5 } ] );
	assert.ok( cut > 0 );
	const p = g.attributes.position, i = g.index;
	let area = 0;
	for ( let t = 0; t < i.count; t += 3 ) { const [ a, b, c ] = [ 0, 1, 2 ].map( k => i.getX( t + k ) ); area += Math.abs( ( p.getX( b ) - p.getX( a ) ) * ( p.getZ( c ) - p.getZ( a ) ) - ( p.getX( c ) - p.getX( a ) ) * ( p.getZ( b ) - p.getZ( a ) ) ) / 2; }
	assert.ok( Math.abs( area - ( 400 - 40 ) ) < 0.05, `${ area } m² left of 400, less 40` );

} );

test( "Vancouver's own: its road tunnel, and trains that stop at its stations and for a car", () => {

	const under = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.under.json', import.meta.url ) ) );
	for ( const name of [ 'Waterfront', 'Burrard', 'Granville', 'Vancouver City Centre', 'Yaletown–Roundhouse' ] ) assert.ok( under.halls.some( h => h.name === name && ( h.stair || name === 'Granville' ) ), name );	// (Granville's hemmed in by buildings: along the track, or not at all.)
	assert.ok( under.roads.some( r => r[ 6 ] === 1 && r[ 2 ] !== 'path' && r[ 0 ].length > 100 ) );
	const lines = metroLines( under ), run = runMetro( lines, [ 21, 20, 21 ] );
	assert.ok( lines.some( l => l.long > 2000 && l.stops.length === 3 ) );
	const stood = new Set();
	for ( let i = 0; i < 4000; i ++ ) { run.update( 0.1, null ); for ( const t of run.trains ) if ( t.wait > 0 ) { stood.add( `${ t.id }:${ t.done }` ); assert.ok( Math.abs( Math.min( t.line.long, t.line.stops[ t.done ] + run.whole / 2 ) - t.front ) < 2, 'at the platform' ); } }
	assert.ok( stood.size >= lines.reduce( ( s, l ) => s + l.stops.length, 0 ), `every platform (${ [ ...stood ] })` );
	// A car left on the track: the next train stands short of it.
	const train = run.trains[ 0 ];
	train.wait = 0; train.front = 700; train.done = 1;
	const k = train.line.along.findIndex( d => d > 1000 ), [ east, north, y ] = train.line.points[ k ];
	for ( let i = 0; i < 900; i ++ ) run.update( 0.05, { east, north, y } );
	assert.ok( train.front < train.line.along[ k ] - 3 && train.front > train.line.along[ k ] - 60, `stopped ${ train.line.along[ k ] - train.front } m short` );

} );

test( 'a car park has two levels, with a floor all the way down', () => {

	const f = { p: [ [ 0, 0 ], [ 60, 0 ], [ 60, 70 ], [ 0, 70 ] ].map( p => new Vector2( ...p ) ), top: 30, foot: 0 };
	const way = { qx: 30, qy: 0, ux: 1, uy: 0, ox: 0, oy: - 1, half: 3, f }, hall = fitParkade( way );
	const built = buildParkades( [ { ...way, y: 10, hall } ] );
	built.colliders.updateMatrixWorld( true );
	const ray = new Raycaster(), [ spot ] = built.spots;
	let h = 10;
	const step = ( e, n ) => {

		ray.set( new Vector3( - e, h + 1.5, n ), new Vector3( 0, - 1, 0 ) );
		const y = ray.intersectObjects( built.colliders.children.filter( o => o.name === 'parkade' ), true )[ 0 ]?.point.y;
		assert.ok( y !== undefined && Math.abs( y - h ) < 0.45, `a floor at ${ e }, ${ n } (${ h } to ${ y })` );
		h = y;
		const zone = built.zone( e, n, h + 0.6 );
		assert.ok( zone && Math.abs( zone.floor - h ) < 0.1 && zone.ceiling > h + 2.4, `known to be inside at ${ e }, ${ n }` );

	};
	const drive = ( a, b ) => { const steps = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) ); for ( let i = 0; i <= steps; i ++ ) step( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * i / steps, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * i / steps ); };
	assert.equal( spot.levels.length, 2 );
	drive( [ 30, 1 ], [ 30, spot.well[ 0 ][ 1 ] ] );
	drive( [ 30, spot.well[ 0 ][ 1 ] ], spot.well[ 0 ] );
	drive( spot.well[ 0 ], spot.well[ 1 ] );
	assert.ok( Math.abs( h - spot.levels[ 1 ] ) < 0.05, 'down on the second level' );

} );

test( 'taking a car park\'s ramp fast, up in the air, the ground is looked for under its roof', () => {

	const f = { p: [ [ 0, 0 ], [ 60, 0 ], [ 60, 70 ], [ 0, 70 ] ].map( p => new Vector2( ...p ) ), top: 30, foot: 0 };
	const way = { qx: 30, qy: 0, ux: 1, uy: 0, ox: 0, oy: - 1, half: 3, f };
	const { zone } = buildParkades( [ { ...way, y: 10, hall: fitParkade( way ) } ] );
	const from = ( n, y, ahead = 2 ) => lookUnder( zone, 30, n + ahead, y + 4, { east: 30, north: n, y } );
	// (The floor falls 1 m in 5. Half a metre off it, 14 m in and in the hall: the street's at 10 m.)
	for ( const [ n, floor ] of [ [ 14, 7.2 ], [ 18, 6.7 ], [ 30, 6.7 ] ] ) for ( const up of [ 0, 0.5, 1 ] ) {

		const y = floor + up, look = from( n, y );
		assert.ok( look < 10 && look > y, `${ n } m in and ${ up } m up it looks from ${ look }` );

	}
	assert.equal( from( - 5, 10 ), 14, 'outside, from as high as ever' );
	assert.equal( from( 30, 10 ), 14, 'and on the street over the hall' );

} );

test( 'the streets are looked up without the tunnels, and one lookup is made for them all', async () => {

	const { roadGrid } = await import( '../src/drive-app/city/build.js' );
	const city = cityOf( flatCity() ), near = roadGrid( city );
	assert.ok( near( 0, 50 ), 'the street over it' );
	assert.ok( ! near( 40, 0 ), 'over the tunnel is ground' );
	// (Made anew for each of the city's builders, it held 130 MB more of a phone's memory.)
	const { Float32Array: made } = globalThis;
	let lists = 0;
	globalThis.Float32Array = class extends made { constructor( ...given ) { super( ...given ); lists ++; } };
	try { roadGrid( city ); roadGrid( city ); } finally { globalThis.Float32Array = made; }
	assert.equal( lists, 0 );

} );

// Two tracks over each other's lines, at a right angle, no station near.
test( 'a deeper track that crosses another goes under it, a tunnel and a floor apart', () => {

	const tunnels = [ { line: [ [ - 450, 0 ], [ 450, 0 ] ], kind: 'rail', level: 1, metro: true }, { line: [ [ 0, - 450 ], [ 0, 450 ] ], kind: 'rail', level: 2, metro: true } ];
	const plan = planUnderground( { tunnels, streets: [], stations: [], ground: () => 30, inside: ( x, y ) => Math.abs( x ) < 449 && Math.abs( y ) < 449 } );
	const at = ( { line, y } ) => y[ line.map( p => Math.hypot( ...p ) ).reduce( ( best, d, i, all ) => d < all[ best ] ? i : best, 0 ) ];
	assert.ok( Math.abs( at( plan.tunnels[ 0 ] ) - at( plan.tunnels[ 1 ] ) ) >= HIGH.rail + 0.3, `${ at( plan.tunnels[ 0 ] ) } and ${ at( plan.tunnels[ 1 ] ) }` );
	for ( const { line, y } of plan.tunnels ) { assert.ok( Math.max( ...y ) < 30 - HIGH.rail, 'both under the street' ); assert.ok( steepest( line, y ) <= 0.105 ); }

} );

test( "Vancouver's own: no two tracks cut through each other", () => {

	const under = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.under.json', import.meta.url ) ) ), cells = new Map(), key = ( x, y ) => `${ Math.floor( x / 6 ) },${ Math.floor( y / 6 ) }`;
	const spots = under.tracks.flatMap( ( [ line, y ], id ) => y.map( ( h, i ) => ( { id, x: line[ i * 2 ] / 10, y: line[ i * 2 + 1 ] / 10, h: h / 10 } ) ) );
	for ( const p of spots ) { const k = key( p.x, p.y ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( p ); }
	let through = 0;
	for ( const p of spots ) for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const q of cells.get( key( p.x + i * 6, p.y + j * 6 ) ) ?? [] ) if ( q.id > p.id && Math.hypot( p.x - q.x, p.y - q.y ) < 2 && Math.abs( p.h - q.h ) > 0.6 && Math.abs( p.h - q.h ) < HIGH.rail ) through ++;
	assert.ok( through < 6, `${ through } spots where one's half in the other` );

} );

test( 'a train on your track backs off before you, and hurries on ahead of you', () => {

	const points = Array.from( { length: 101 }, ( _, i ) => [ i * 10, 0, 5 ] ), line = { points, along: points.map( p => p[ 0 ] ), long: 1000, stops: [] };
	const run = runMetro( [ line ], [ 20, 20 ] ), [ train ] = run.trains;
	const ride = { east: 600, north: 0, y: 5, speed: - 14 };
	train.front = 560;
	for ( let i = 0; i < 600; i ++ ) { ride.east -= 14 / 30; run.update( 1 / 30, ride ); assert.ok( train.front < 5 || ride.east - train.front > 5, `never run into (${ ride.east - train.front } m)` ); }
	train.front = 300; train.speed = 0;
	Object.assign( ride, { east: 230, speed: 20 } );
	for ( let i = 0; i < 600; i ++ ) { ride.east += 20 / 30; run.update( 1 / 30, ride ); if ( train.front - run.whole > 0 && train.front > ride.east ) assert.ok( train.front - run.whole - ride.east > 5, `kept ahead of (${ train.front - run.whole - ride.east } m)` ); }

} );

test( 'a strip of nonsense in the heights is no ground, a deep valley is', () => {

	const land = withoutStrips( ( x, y ) => y === 10 ? - 320 : y === 11 ? - 160 : 4 );
	assert.equal( land( 5, 10 ), null );
	assert.equal( land( 5, 11 ), null );
	assert.equal( land( 5, 9 ), 4 );
	assert.equal( withoutStrips( ( x, y ) => - 300 - Math.abs( y ) )( 0, 0 ), - 300 );

} );

test( "a roof that hangs down into a tunnel is cut out of it, and one over it isn't", () => {

	const roof = h => { const g = new BufferGeometry(); g.setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, h, 0, - 20, h, 0, - 20, h, 20 ] ), 3 ) ); g.setIndex( [ 0, 1, 2 ] ); return g; };
	const { openings } = buildTunnels( cityOf( flatCity() ), () => 20 ), inside = openings.insides;
	assert.ok( inside.length > 4 );
	const [ { floor, top } ] = inside;
	assert.ok( cutOpenings( roof( ( floor + top ) / 2 ), inside, { over: - 0.5, above: 0, all: true } ) > 0 );
	assert.equal( cutOpenings( roof( top + 1 ), inside, { over: - 0.5, above: 0, all: true } ), 0 );

} );

test( 'a subway under a car park keeps its floor', async () => {

	const { passesHitFilters } = await import( '../src/walk.js' );
	const f = { p: [ [ 0, 0 ], [ 60, 0 ], [ 60, 70 ], [ 0, 70 ] ].map( p => new Vector2( ...p ) ), top: 30, foot: 0 }, way = { qx: 30, qy: 0, ux: 1, uy: 0, ox: 0, oy: - 1, half: 3, f }, hall = fitParkade( way );
	const built = buildParkades( [ { ...way, y: 10, hall } ] );
	assert.equal( built.spots.length, 1 );
	const hit = name => ( { object: { name, userData: {} }, point: new Vector3( - 30, 9.5, 5 ) } );	// (in its ramp)
	assert.equal( passesHitFilters( hit( 'tunnel-lining' ) ), true );
	assert.equal( passesHitFilters( hit( 'land' ) ), false );

} );

test( "a subway's straight runs are drawn in long pieces, its bends and stations as they are", () => {

	// 600 m straight on, then round a bend of 80 m, with a point every 5 m, to the decimetre; a station from 200 to 300 m.
	const line = [], heights = [];
	for ( let d = 0; d <= 600; d += 5 ) { line.push( Math.round( d * 10 ), 0 ); heights.push( - 120 ); }
	for ( let a = 5; a <= 125; a += 5 ) { line.push( Math.round( 6000 + 800 * Math.sin( a / 80 ) ), Math.round( 800 - 800 * Math.cos( a / 80 ) ) ); heights.push( - 120 ); }
	const tracks = [ [ line, heights, 0, 0, 0 ] ], halls = [ { line: [ 2000, 0, 3000, 0 ], y: [ - 120, - 120 ], half: 8, tracks: [ 0 ], name: 'Middle' } ];
	const [ tube ] = tubesOf( { roads: [], under: { tracks, halls } }, () => 0 ), { points, roofed, along } = tube;
	assert.equal( roofed.length, points.length - 1 );
	assert.ok( roofed.every( Boolean ) );
	assert.ok( Math.abs( along.at( - 1 ) - 725 ) < 1, 'as long as it was' );
	assert.ok( points.filter( p => p[ 0 ] < 190 ).length < 9, 'few along the straight' );
	assert.ok( points.filter( p => p[ 0 ] >= 195 && p[ 0 ] <= 305 ).length > 20, 'all in the station' );
	// No point of the old line is a hand's breadth off the new one.
	for ( let i = 0; i < line.length; i += 2 ) {

		const x = line[ i ] / 10, y = line[ i + 1 ] / 10;
		let off = Infinity;
		for ( let k = 0; k + 1 < points.length; k ++ ) { const [ a, b ] = [ points[ k ], points[ k + 1 ] ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy ) ) ); off = Math.min( off, Math.hypot( a[ 0 ] + dx * t - x, a[ 1 ] + dy * t - y ) ); }
		assert.ok( off < 0.08, `${ x }, ${ y }: ${ off }` );

	}

} );
