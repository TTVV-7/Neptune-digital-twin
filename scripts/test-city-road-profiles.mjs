// The streets' own smooth heights (src/drive-app/city/road-profiles.js), and the land brought to them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bedHeight, bedsOf, meetingAt, roadProfiles } from '../src/drive-app/city/road-profiles.js';
import { groundHeight, landHeight } from '../src/drive-app/city/build.js';
import { streetField } from '../src/drive-app/city/pavement.js';

const half = 300, spacing = 10, columns = 61, rows = 61;
// A steep hillside, as rough as an open height map has it: some metres up or down every 30 m or so.
const rough = ( x, y ) => 100 + x * 0.5 + 3 * Math.sin( x / 9 ) * Math.cos( y / 11 ) + 2 * Math.sin( y / 6 );
const landOf = high => Float32Array.from( { length: columns * rows }, ( _, i ) => high( - half + i % columns * spacing, half - Math.floor( i / columns ) * spacing ) );
const jolt = ( line, at ) => {

	// (As a car at 20 m/s feels it, m/s2 up or down: the worst along the line.)
	let most = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], long = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / long, uy = ( by - ay ) / long;
		for ( let d = 5; d < long - 5; d += 1 ) { const h = o => at( ax + ux * ( d + o ), ay + uy * ( d + o ) ); most = Math.max( most, Math.abs( h( - 5 ) - 2 * h( 0 ) + h( 5 ) ) / 25 * 400 ); }

	}

	return most;

};
const lay = ( lines, high, wide = 3, shelf = 0.3 ) => {

	const heights = landOf( high ), grid = { heights, columns, rows, spacing, west: - half, north: half, kinds: new Uint8Array( columns * rows ) };
	const was = heights.slice(), before = ( x, y ) => landHeight( { ...grid, heights: was }, x, y );
	const streets = lines.map( ( line, id ) => ( { id, line, wide, shelf } ) ), profiles = roadProfiles( streets, before, half );
	const beds = bedsOf( streets.map( one => ( { ...one, profile: profiles.get( one.id ) } ) ), { heights, columns, rows, spacing, half, still: () => false } );
	return { ground: { ...grid, ...( beds.length ? { beds } : {} ) }, before, beds, profiles };

};

test( 'a mountain road loses its jolts and keeps its climb', () => {

	const line = [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ], { ground, before } = lay( [ line ], rough );
	const inside = [ [ 24, - 243 ], [ 60, 0 ], [ 24, 243 ] ];
	assert.ok( jolt( inside, before ) > 8, `${ jolt( inside, before ) }` );
	assert.ok( jolt( inside, ( x, y ) => groundHeight( ground, x, y ) ) < 1.5, `${ jolt( inside, ( x, y ) => groundHeight( ground, x, y ) ) }` );
	assert.ok( groundHeight( ground, 60, 0 ) - groundHeight( ground, 20, - 270 ) > 12 );

} );

test( 'it is level across, with no land over it', () => {

	const { ground } = lay( [ [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ] ], rough );
	for ( let y = - 240; y <= 240; y += 7 ) {

		const x = 60 - Math.abs( y ) * 40 / 270, middle = groundHeight( ground, x, y );
		for ( const o of [ - 2.8, 2.8 ] ) { assert.ok( Math.abs( groundHeight( ground, x + o, y ) - middle ) < 0.15 ); assert.ok( landHeight( ground, x + o, y ) < middle + 0.15, `${ landHeight( ground, x + o, y ) - middle } at ${ y }` ); }

	}

} );

test( 'beside it the bank comes down to the land, with no step', () => {

	const { ground } = lay( [ [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ] ], rough );
	for ( let y = - 200; y <= 200; y += 13 ) for ( let o = 3.4, last = null; o < 14; o += 0.1 ) { const h = groundHeight( ground, 60 - Math.abs( y ) * 40 / 270 - o, y ); if ( last !== null ) assert.ok( Math.abs( h - last ) < 0.35, `${ h - last } at ${ y }, ${ o }` ); last = h; }
	assert.equal( groundHeight( ground, - 200, 0 ), landHeight( ground, - 200, 0 ) );

} );

test( 'a flat town stays as it is', () => {

	const flat = ( x, y ) => 20 + x * 0.01, { ground, beds } = lay( [ [ [ - 270, 0 ], [ 270, 0 ] ], [ [ 0, - 270 ], [ 0, 0 ], [ 0, 270 ] ] ], flat );
	assert.equal( beds.length, 0 );
	for ( const x of [ - 200, 3, 150 ] ) assert.ok( Math.abs( groundHeight( ground, x, 1 ) - flat( x ) ) < 0.08, `${ groundHeight( ground, x, 1 ) - flat( x ) } at ${ x }` );

} );

test( 'streets meet at one height, a side road the map leaves a little short too', () => {

	const { profiles, ground } = lay( [ [ [ 0, - 270 ], [ 0, 270 ] ], [ [ 1, 40 ], [ 200, 60 ] ], [ [ 0, 270 ], [ 0, 280 ] ] ], rough );
	assert.ok( Math.abs( profiles.get( 1 )( 0 ) - profiles.get( 0 )( 310 ) ) < 0.15 );
	assert.ok( Math.abs( groundHeight( ground, 0, 40 ) - profiles.get( 0 )( 310 ) ) < 0.2 );

} );

test( 'by the edge of the square it keeps the land\'s height, so the next one\'s road meets it', () => {

	const { profiles, before } = lay( [ [ [ 0, - 300 ], [ 0, 300 ] ] ], rough );
	assert.ok( Math.abs( profiles.get( 0 )( 0 ) - before( 0, - 300 ) ) < 0.01 );
	assert.ok( Math.abs( profiles.get( 0 )( 600 ) - before( 0, 300 ) ) < 0.01 );

} );

test( 'a street with sidewalks has them level with it', () => {

	const { ground } = lay( [ [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ] ], rough, 4, 2.8 );
	for ( let y = - 240; y <= 240; y += 7 ) for ( const o of [ - 6.4, 6.4 ] ) { const x = 60 - Math.abs( y ) * 40 / 270; assert.ok( Math.abs( groundHeight( ground, x + o, y ) - groundHeight( ground, x, y ) ) < 0.25 ); }

} );

test( 'inside a steep bend there is no step', () => {

	// A hairpin climbing 1 in 7, the ground asked for on the sidewalk inside it, every 0.2 m along.
	const beds = [], at = a => [ Math.round( 90 * Math.cos( a ) ), Math.round( 90 * Math.sin( a ) ) ];
	for ( let k = 0; k < 4; k ++ ) beds.push( 0, ...at( k * Math.PI / 4 ), 1000 + k * 100, ...at( ( k + 1 ) * Math.PI / 4 ), 1100 + k * 100, 40, 28 );
	let last = null;
	for ( let a = 0.2; a < 2.9; a += 0.05 ) { const h = bedHeight( beds, 4 * Math.cos( a ), 4 * Math.sin( a ), 0 ); if ( last !== null ) assert.ok( Math.abs( h - last ) < 0.16, `${ a }: ${ h - last }` ); last = h; }
	for ( const k of [ 0.5, 1.5, 2.5 ] ) { const [ x, y ] = [ 0, 1 ].map( i => ( at( ( k - 0.5 ) * Math.PI / 4 )[ i ] + at( ( k + 0.5 ) * Math.PI / 4 )[ i ] ) / 20 ); assert.ok( Math.abs( bedHeight( beds, x, y, 0 ) - 10 - k ) < 0.02 ); }

} );

test( 'no beds, no change', () => assert.equal( bedHeight( [ 0, 0, 0, 500, 100, 0, 500, 30, 3 ], 400, 400, 7 ), 7 ) );

test( 'a street at the foot of a wall is level up to its edge, whatever runs along the top', () => {

	// 8 m wide with sidewalks at 10 m; its neighbour 5.5 m wide with none, 6 m higher, their edges a hand over each other.
	const beds = [ 0, 0, 0, 1000, 1000, 0, 1000, 40, 28, 1, 0, 66, 1600, 1000, 66, 1600, 28, 3 ];
	for ( const y of [ 0, 2, 3.5, 3.95 ] ) assert.ok( Math.abs( bedHeight( beds, 50, y, 0 ) - 10 ) < 0.1, `${ y }: ${ bedHeight( beds, 50, y, 0 ) }` );

} );

test( 'a slip road beside the end of a bridge lies level, clear of the bank under that', () => {

	// 7 m wide with no sidewalk; past its edge a street with sidewalks ends, 10 m higher.
	const beds = [ 0, -1000, 0, 5000, 1000, 0, 5000, 35, 3, 1, 30, 120, 6000, 30, 800, 6000, 60, 28 ];
	for ( const y of [ - 3.5, 0, 2, 3.5 ] ) assert.ok( Math.abs( bedHeight( beds, 3, y, 50 ) - 50 ) < 0.3, `${ y }: ${ bedHeight( beds, 3, y, 50 ) }` );
	assert.ok( bedHeight( beds, 3, 13, 50 ) > 59.5 );

} );

test( 'a driveway leaves a street along a hillside level with it', () => {

	const slope = x => 100 + x * 0.25, heights = landOf( slope ), grid = { heights, columns, rows, spacing, west: - half, north: half };
	const profiles = roadProfiles( [ { id: 0, line: [ [ 0, - 270 ], [ 0, 270 ] ], wide: 4 }, { id: 1, line: [ [ 0, 5 ], [ 60, 5 ] ], wide: 2.5 } ], ( x, y ) => landHeight( grid, x, y ), half );
	assert.ok( Math.abs( profiles.get( 1 )( 4 ) - profiles.get( 0 )( 275 ) ) < 0.05 );
	assert.ok( profiles.get( 1 )( 60 ) > 114 );
	assert.ok( Math.abs( profiles.get( 0 )( 275 ) - 100 ) < 0.05 );

} );

test( 'round a steep bend the curb is as high as the road is there', () => {

	// 1 in 5 up to the north, a street round a corner of 40 degrees; build.js lays the road to the line that halves it.
	const at = ( x, y ) => y * 0.2, field = streetField( [ [ [ 0, - 200, 0, 0, - 129, 153 ], 8, 'minor', null ] ], at ), [ a, b ] = field.segments;
	assert.ok( a.after === b && b.before === a );
	const t = Math.tan( 20 * Math.PI / 180 ), inner = [ - 4, - 4 * t ];
	for ( const s of [ a, b ] ) assert.ok( Math.abs( field.laid( s, ...inner ) - Math.max( 0, at( ...inner ) ) - s.lift ) < 0.03, `${ field.laid( s, ...inner ) }` );
	for ( let d = 0; d < 6; d += 0.5 ) assert.ok( Math.abs( field.laid( a, - 3.8, - 4 * t - d ) - field.height( a, - 3.8, - 4 * t - d ) ) < 0.12 );

} );

test( 'the two halves of one wide road are as high as each other; a terrace above another street stays up there', () => {

	const run = ( tilt, names, apart = 10 ) => {

		const heights = landOf( x => 100 + x * tilt ), grid = { heights, columns, rows, spacing, west: - half, north: half };
		const p = roadProfiles( [ { id: 0, line: [ [ - apart / 2, - 295 ], [ - apart / 2, 295 ] ], wide: 4, name: names[ 0 ] }, { id: 1, line: [ [ apart / 2, 295 ], [ apart / 2, - 295 ] ], wide: 4, name: names[ 1 ] } ], ( x, y ) => landHeight( grid, x, y ), half );
		return Math.abs( p.get( 0 )( 295 ) - p.get( 1 )( 295 ) );

	};

	assert.ok( run( 0.1, [ 'King Street', 'King Street' ] ) < 0.05, `${ run( 0.1, [ 'King Street', 'King Street' ] ) }` );
	assert.ok( run( 0.25, [ 'King Street', 'King Street' ] ) < 0.1 );
	assert.ok( run( 0.3, [ 'Upper Road', 'Lower Road' ] ) > 2.5 );
	assert.ok( run( 0.1, [ 'King Street', 'King Street' ], 20 ) < 0.1 );	// (tram tracks between)
	assert.ok( run( 0.1, [ 'King Street', 'Queen Street' ], 20 ) > 1.8 );
	assert.ok( run( 0.05, [ 'King Street', 'King Street' ], 30 ) > 1.4 );	// (a wide strip of grass)

} );

test( 'a street that lies over the edge of another it never meets is as high as that is there', () => {

	// (A bank of 1.4 m between the two of them, 7 m apart; each 8 m wide.)
	const bank = ( x, y ) => 30 + 1.4 * Math.max( 0, Math.min( 1, ( y + 2 ) / 9 ) );
	const streets = [ { id: 0, line: [ [ - 270, 0 ], [ 270, 0 ] ], wide: 5 }, { id: 1, line: [ [ - 60, 200 ], [ - 20, 7 ], [ 20, 7 ], [ 60, 200 ] ], wide: 3 } ];
	const profiles = roadProfiles( streets, bank, half ), first = Math.hypot( 40, 193 );
	for ( const x of [ - 12, 0, 12 ] ) assert.ok( Math.abs( profiles.get( 1 )( first + 20 + x ) - profiles.get( 0 )( 270 + x ) ) < 0.35, `${ profiles.get( 1 )( first + 20 + x ) - profiles.get( 0 )( 270 + x ) } at ${ x }` );
	// (Far from it, it's on its own ground.)
	assert.ok( Math.abs( profiles.get( 1 )( 20 ) - 31.4 ) < 0.15 );
	// Two at a street's height apart, an upper one on a wall, stay so.
	const wall = ( x, y ) => 30 + 5 * Math.max( 0, Math.min( 1, ( y + 2 ) / 9 ) ), split = roadProfiles( streets, wall, half );
	assert.ok( split.get( 1 )( first + 20 ) - split.get( 0 )( 270 ) > 3.5 );

} );

test( 'where two steep streets meet, both are laid at one height round the corner', () => {

	// (One climbs north from the junction, the other falls east: 8 m wide each, with sidewalks. A third runs by on a wall.)
	const beds = [];
	const bed = ( id, high, points ) => { for ( let i = 1; i < points.length; i ++ ) { const [ [ ax, ay ], [ bx, by ] ] = [ points[ i - 1 ], points[ i ] ]; beds.push( id, ax * 10, ay * 10, Math.round( high( ax, ay ) * 100 ), bx * 10, by * 10, Math.round( high( bx, by ) * 100 ), 40, 28 ); } };
	bed( 1, ( x, y ) => 30 + y * 0.15, [ [ 0, 0 ], [ 0, 5 ], [ 0, 10 ], [ 0, 15 ], [ 0, 20 ], [ 0, 40 ] ] );
	bed( 2, x => 30 - x * 0.15, [ [ - 40, 0 ], [ - 5, 0 ], [ 0, 0 ], [ 5, 0 ], [ 10, 0 ], [ 40, 0 ] ] );
	bed( 3, () => 38, [ [ - 11, 40 ], [ - 11, 8 ] ] );
	// By the corner the two are laid at one height: each level across to its own edge, there was a lip between them.
	const roads = [ [ [], 0, 'path' ], [ [ 0, 0, 0, 400 ], 8, 'minor', null ], [ [ - 400, 0, 400, 0 ], 8, 'minor', null ] ], high = ( x, y ) => bedHeight( beds, x, y, 20 );
	const apart = at => { const { segments, height } = streetField( roads, at ), [ one, two ] = [ 1, 2 ].map( road => segments.find( s => s.road === road ) ); return Math.abs( height( one, 4.3, 4.3 ) - height( two, 4.3, 4.3 ) - one.lift + two.lift ); };
	assert.ok( apart( high ) > 0.5, `${ apart( high ) }` );
	assert.ok( apart( Object.assign( high, { meeting: ( x, y, street ) => meetingAt( beds, x, y, street ) } ) ) < 0.03 );
	assert.equal( meetingAt( beds, 3, 3, 1 ), 1 );
	assert.equal( meetingAt( beds, 0, 30, 1 ), 0 );
	// (The one on the wall isn't in it: it stays level across.)
	assert.equal( meetingAt( beds, - 8, 8, 3 ), 0 );
	assert.ok( Math.abs( bedHeight( beds, - 11, 14, 20 ) - 38 ) < 0.05 );

} );

test( 'a driveway out onto a steep street lies on that one\'s slope across the sidewalk, and on its own past it', () => {

	// (The street climbs north, 1 in 5; the driveway leaves it to the east, level.)
	const beds = [ 1, 0, - 400, 2200, 0, 0, 3000, 40, 28, 1, 0, 0, 3000, 0, 400, 3800, 40, 28, 2, 0, 0, 3000, 200, 0, 3000, 25, 3, 2, 200, 0, 3000, 400, 0, 3000, 25, 3 ];
	const high = ( x, y ) => bedHeight( beds, x, y, 10 );
	for ( const y of [ - 2, 0, 2 ] ) {

		assert.ok( Math.abs( high( 6, y ) - ( 30 + y * 0.2 ) ) < 0.05, `${ high( 6, y ) } at ${ y }` );
		assert.ok( Math.abs( high( 14, y ) - 30 ) < 0.05, `${ high( 14, y ) } at ${ y }` );

	}

} );

test( 'a lane goes by a land of its own if it has one, but for where it meets a street', () => {

	const profiles = roadProfiles( [ { id: 0, line: [ [ - 250, 0 ], [ 0, 0 ], [ 250, 0 ] ], wide: 4 }, { id: 1, line: [ [ 0, 0 ], [ 0, 120 ] ], wide: 2.5, land: () => 21 } ], () => 20, half );
	assert.ok( Math.abs( profiles.get( 0 )( 100 ) - 20 ) < 0.1 );
	assert.ok( Math.abs( profiles.get( 1 )( 90 ) - 21 ) < 0.1 );
	assert.ok( Math.abs( profiles.get( 1 )( 0 ) - profiles.get( 0 )( 250 ) ) < 0.01 );

} );

test( 'no street climbs a cliff the height map has, but a steep one stays as steep as it is', () => {

	const worst = high => {

		const line = [ [ 0, - 200 ], [ 0, 200 ] ], profile = roadProfiles( [ { id: 0, line, wide: 4 } ], ( x, y ) => high( y ), 300 ).get( 0 );
		let most = 0;
		for ( let d = 5; d <= 400; d += 5 ) most = Math.max( most, Math.abs( profile( d ) - profile( d - 5 ) ) / 5 );
		return { most, climb: profile( 400 ) - profile( 0 ), middle: profile( 200 ) };

	};
	// 60 m up over 60 m, flat either side.
	const cliff = worst( y => 100 + Math.max( - 30, Math.min( 30, y ) ) );
	assert.ok( cliff.most < 0.33, `${ cliff.most }` );
	assert.ok( Math.abs( cliff.climb - 60 ) < 0.5 && Math.abs( cliff.middle - 100 ) < 1, JSON.stringify( cliff ) );
	// A quarter up all the way.
	const steep = worst( y => 100 + y * 0.25 );
	assert.ok( Math.abs( steep.most - 0.25 ) < 0.005, `${ steep.most }` );

} );

test( 'two streets that leave a junction side by side stay as high as each other till there is room between them', () => {

	// A hillside that climbs to the east; one goes on level along it, one bears off up it.
	const streets = [ { id: 0, line: [ [ 0, - 100 ], [ 0, 0 ], [ 0, 100 ] ], wide: 4 }, { id: 1, line: [ [ 0, 0 ], [ 40, 80 ] ], wide: 3.5 } ];
	const profiles = roadProfiles( streets, ( x, y ) => 100 + Math.max( 0, x ) * 0.6, 300 ), up = d => profiles.get( 1 )( d ) - 100;
	// (Ten metres along they're 4.5 m apart, middle to middle: one road still.)
	assert.ok( Math.abs( up( 10 ) ) < 0.5, `${ up( 10 ) }` );
	assert.ok( up( 80 ) > 15, `${ up( 80 ) }` );
	// One that carries on where the other ends isn't beside it: a steady climb over a junction stays one.
	const on = roadProfiles( [ { id: 0, line: [ [ 0, - 100 ], [ 0, 0 ] ], wide: 4 }, { id: 1, line: [ [ 0, 0 ], [ 0, 100 ] ], wide: 4 }, { id: 2, line: [ [ 0, 0 ], [ 60, 0 ] ], wide: 4 } ], ( x, y ) => 100 + y * 0.1, 300 );
	for ( const d of [ 5, 10, 20 ] ) assert.ok( Math.abs( on.get( 1 )( d ) - 100 - d * 0.1 ) < 0.05, `${ on.get( 1 )( d ) }` );

} );
