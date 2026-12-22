// New York's shopfronts (york-fronts.js, york-shops.js, york-goods.js) and Times Square's lowest signs
// (york-screens.js): where they go and where they don't. npm run test:city-york
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? text => ( { width: String( text ).length * 30 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
globalThis.location = { search: '' };
console.info = () => {};
const { Vector2, Vector3 } = await import( 'three' );
const { roadGrid } = await import( '../src/drive-app/city/build.js' );
const { buildingTest } = await import( '../src/drive-app/city/district.js' );
const { bigRoads, shareOut, straightWalls, typeOf, yorkFronts } = await import( '../src/drive-app/city/york-fronts.js' );
const { buildShops } = await import( '../src/drive-app/city/shops.js' );
const { setGoods } = await import( '../src/drive-app/city/york-goods.js' );
const { screensIn } = await import( '../src/drive-app/city/signs.js' );

// A block of Manhattan: an avenue up the west side (x = 0), a side street along the south (y = 0), row
// houses back to back between, and on each corner a taller one. ( Metres; the avenue's sidewalk is 5 m wide. )
const AVENUE = 20, STREET = 10;
const house = ( x0, y0, x1, y1, tall = 16, more ) => ( { p: [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ].map( ( [ x, y ] ) => new Vector2( x, y ) ), ccw: true, foot: 0, low: 0, top: tall, index: 0, style: 'tenement', storey: 3.7, ...more } );
const block = () => {

	const list = [];
	for ( let k = 0; k < 8; k ++ ) list.push( house( 15, 9 + k * 7.6, 33, 9 + ( k + 1 ) * 7.6 ) );
	for ( let k = 0; k < 14; k ++ ) list.push( house( 33 + k * 6, 9, 33 + ( k + 1 ) * 6, 22 ) );
	return list;

};
const roads = [ [ [ 0, - 3000, 0, 3000 ], AVENUE, 'major' ], [ [ - 3000, 0, 3000, 0 ], STREET, 'minor' ] ];
const city = ( region, origin = [ 40.7280, - 73.9850 ] ) => ( { region, origin, size: [ 600, 600 ], cos: Math.cos( origin[ 0 ] * Math.PI / 180 ), roads, starts: [ { at: [ 0, 0 ] } ] } );
const place = ( shops, footprints, region = 'nyc', origin ) => {

	const data = city( region, origin ), it = yorkFronts( shops, footprints, { region, origin: data.origin, cos: data.cos, street: roadGrid( { roads } ), main: roadGrid( { roads: bigRoads( roads ) } ), built: buildingTest( footprints ) } );
	for ( ;; ) { const step = it.next(); if ( step.done ) return step.value; }

};
const covered = fronts => fronts.reduce( ( sum, f ) => sum + f.t1 - f.t0, 0 );

test( 'an avenue\'s ground floor is one front after another; the houses down the side street keep their stoops', () => {

	const footprints = block(), fronts = place( null, footprints );
	const avenue = fronts.filter( f => f.ox < - 0.9 ), side = fronts.filter( f => f.oy < - 0.9 );
	assert.ok( covered( avenue ) > 8 * 7.6 * 0.9, `${ covered( avenue ).toFixed( 1 ) } m of 60.8` );
	assert.equal( avenue.length + side.length, fronts.length, 'none on a back or party wall' );
	assert.ok( side.every( f => f.round || f.f.p[ 0 ].x < 34 ), 'only the corner\'s own go round it' );
	assert.ok( avenue.some( f => f.type === 'doorway' ), 'with ways up to the flats between' );
	// No two of them over one another.
	for ( const f of footprints ) { const own = avenue.filter( front => front.f === f ).sort( ( p, q ) => p.t0 - q.t0 ); own.forEach( ( front, i ) => assert.ok( ! i || front.t0 >= own[ i - 1 ].t1 - 1e-6 ) ); }

} );

test( 'the map\'s shops come first, each in its own building; a side street with many has the rest filled in', () => {

	const footprints = block(), shops = [ [ 200, 130, 'Rosa\'s Pizza', 'food', 'food' ], ...Array.from( { length: 9 }, ( _, k ) => [ ( 36 + k * 6 ) * 10, 110, `Shop ${ k }`, 'shop', 'goods' ] ) ];
	const fronts = place( shops, footprints ), real = fronts.filter( f => f.real );
	assert.equal( real.length, shops.length );
	const pizza = real.find( f => /Rosa/.test( f.name ) );
	assert.equal( pizza.type, 'pizza' );
	assert.equal( pizza.f, footprints[ 0 ] );
	assert.ok( covered( fronts.filter( f => f.oy < - 0.9 ) ) > 60 );

} );

test( 'none on a building with no street before it, on stilts, or out over water', () => {

	const back = house( 60, 60, 80, 80 );
	assert.equal( place( null, [ back ] ).length, 0 );
	for ( const more of [ { raised: true }, { parkade: true }, { wet: true }, { leans: true } ] ) assert.equal( place( null, [ house( 15, 9, 33, 40, 16, more ) ] ).length, 0 );
	assert.equal( place( null, [ house( 15, 9, 33, 40, 3 ) ] ).length, 0, 'nor on a shed' );

} );

test( 'a wall is shared out from end to end, and corners in one line are one wall', () => {

	for ( const long of [ 3.4, 5.2, 7.6, 12, 25, 61 ] ) for ( const tall of [ 12, 60 ] ) for ( const part of [ 'village', 'midtown', 'square', 'soho' ] ) {

		const bays = shareOut( long, { n: long * 7, part, tall } );
		assert.ok( bays[ 0 ].t0 >= 0.1 && bays.at( - 1 ).t1 <= long - 0.1 + 1e-6 );
		bays.forEach( ( bay, i ) => { assert.ok( bay.t1 - bay.t0 > 1.2 ); if ( i ) assert.ok( Math.abs( bay.t0 - bays[ i - 1 ].t1 ) < 1e-6 ); } );

	}
	const split = { p: [ [ 0, 0 ], [ 4, 0.02 ], [ 9, 0 ], [ 9, 9 ], [ 0, 9 ] ].map( ( [ x, y ] ) => new Vector2( x, y ) ), ccw: true };
	assert.deepEqual( straightWalls( split ).map( w => + w.length.toFixed( 2 ) ).sort(), [ 9, 9, 9, 9 ] );

} );

test( 'Brooklyn\'s wide streets are its avenues, though the map calls them all minor', () => {

	const wide = [ [ 0, 0, 0, 5000 ], 13, 'minor' ], list = [ wide, ...Array.from( { length: 9 }, ( _, k ) => [ [ 0, k * 500, 6000, k * 500 ], 9, 'minor' ] ) ];
	assert.deepEqual( bigRoads( list ), [ wide ] );

} );

test( 'what a shop is comes from its name, or else from what the map says', () => {

	assert.equal( typeOf( 'Park Slope Pharmacy', 'health', 'health', 'boroughs' ), 'pharmacy' );
	assert.equal( typeOf( 'Bank Street Books', 'shop', 'goods', 'village' ), 'bank' === typeOf( 'x', 'bank', 'office' ) ? typeOf( 'Bank Street Books', 'shop', 'goods', 'village' ) : null );
	assert.equal( typeOf( 'Corner Bistro', 'food', 'food', 'village' ), 'restaurant' );
	assert.equal( typeOf( 'Hale', 'shop', 'fashion', 'fifth', 9 ), 'flagship' );

} );

test( 'an old advert is painted only on a side wall that shows: over a lower house, never beside a street', () => {

	let painted = 0;
	for ( let k = 0; k < 40; k ++ ) {

		const tall = house( 15, 40, 33, 48, 24 ), row = [ ...Array.from( { length: k }, () => house( 200, 200, 203, 203, 3 ) ), tall, house( 15, 48, 33, 56, 11 ), house( 15, 32, 33, 40, 24 ) ];
		for ( const { painted: it, f } of place( null, row ) ) if ( it ) {

			// ( The tall one's shows over the lower house's roof. The last house's other side has nothing by it. )
			if ( f === tall ) { painted ++; assert.ok( it.from > 11, 'over the lower roof' ); } else assert.ok( f.p[ 0 ].y === 32 && it.from < 11, 'on its open side' );
			assert.ok( it.to < 24 && it.to - it.from >= 3 && it.deep < 18 );

		}
		// Between two as high as each other there's no wall to see.
		const level = place( null, [ ...row.slice( 0, k ), house( 15, 24, 33, 32, 24 ), tall, house( 15, 32, 33, 40, 24 ), house( 15, 48, 33, 56, 24 ) ] );
		assert.ok( level.every( ( { painted: it, f } ) => ! it || ( f !== tall && f.p[ 0 ].y !== 32 ) ) );
		// The same house on a corner: its side is a front.
		for ( const it of place( null, [ ...Array.from( { length: k }, () => house( 200, 200, 203, 203, 3 ) ), house( 15, 9, 33, 17, 24 ), house( 15, 17, 33, 25, 24 ) ] ) ) assert.ok( ! it.painted || it.f.p[ 0 ].y > 10 );

	}
	assert.ok( painted > 5, `${ painted }` );

} );

const ground = () => 0;
test( 'they are drawn round the ride, no more than there is room for, and let go of behind it', () => {

	const footprints = [];
	for ( let k = 0; k < 160; k ++ ) footprints.push( house( 15, 9 + k * 7.6, 33, 9 + ( k + 1 ) * 7.6 ) );
	const long = { ...city( 'nyc' ), roads: [ [ [ 0, - 30000, 0, 30000 ], AVENUE, 'major' ] ] }, shops = buildShops( null, footprints, ground, { place: long } );
	assert.ok( shops.count > 250 );
	const near = new Vector3( 0, 3, 40 );
	shops.update( near, 1000 );
	const drawn = shops.drawn;
	assert.ok( drawn.far > 0 && drawn.near > 0 );
	assert.deepEqual( [ drawn.missed.glass, drawn.missed.solid, drawn.missed.signs ], [ 0, 0, 0 ], 'room for all of each' );
	// Every point of theirs: over the sidewalk or the wall, never out in the road, nor deep in the building.
	const each = fn => shops.group.traverse( o => { const at = o.geometry?.attributes.position.array; if ( at ) for ( let i = 0; i < at.length; i += 3 ) if ( at[ i ] || at[ i + 1 ] || at[ i + 2 ] ) fn( - at[ i ], at[ i + 2 ], at[ i + 1 ], o.name ); } );
	// ( But for the old advert painted high on the side of the last house. )
	each( ( e, n, y, name ) => { if ( name === 'shop signs' && y > 6 && ( n < 9 || n > 9 + 160 * 7.6 ) ) return; assert.ok( e < 15.1 && e > AVENUE / 2 + 1, `${ e }` ); assert.ok( y < 14 && y > - 1.3 ); } );
	for ( let k = 0; k < 60; k ++ ) shops.update( near.set( 0, 3, 40 + k * 18 ), 2000 + k * 600 );
	for ( let k = 0; k < 60; k ++ ) shops.update( near, 60000 + k * 600 );
	// ( On an avenue they're drawn out to 520 / 0.62 = 839 m: down it you see far. The ride's 1102 m north now. )
	let behind = 0;
	each( ( e, n ) => { if ( n < 40 + 59 * 18 - 839 - 8 ) behind ++; } );
	assert.ok( drawn.far > 0 && 40 + 59 * 18 - 839 - 8 > 200, 'some were drawn back there at the start' );
	assert.equal( behind, 0, 'none left standing far behind' );

} );

test( 'only in New York: another city keeps its own shopfronts', () => {

	const shops = buildShops( null, block(), ground, { place: { ...city( undefined, [ 41.88, - 87.63 ] ), region: 'chicago' } } );
	assert.ok( shops.fronts.length && shops.fronts.every( f => f.type === undefined ) );
	assert.ok( buildShops( null, block(), ground, { place: city( 'boroughs', [ 40.69, - 73.92 ] ) } ).fronts.every( f => f.type ) );

} );

test( 'a deli\'s fruit stands clear of its door, within its own front, and leaves room to walk by', () => {

	for ( let i = 0; i < 200; i ++ ) for ( const type of [ 'deli', 'market', 'florist' ] ) {

		const width = 3.4 + i % 9, front = { type, width, door: i % 2 ? 1 : width / 2, off: 0 };
		setGoods( front, i, 5, ( name, along, out ) => {

			assert.ok( along > 0.6 && along < width - 0.6 && Math.abs( along - front.door ) > 1.2, `${ name } at ${ along } of ${ width }` );
			assert.ok( out < 1.2 );

		} );
		setGoods( front, i, 2, () => assert.fail( 'none on a narrow sidewalk' ) );

	}
	assert.equal( setGoods( { type: 'bank', width: 9, door: 1 }, 1, 5, () => assert.fail() ), false );

} );

test( 'Times Square\'s lowest screens and words hang from its shopfronts\' tops up, round its corners; nowhere else has them', () => {

	const tower = { ...house( 15, 9, 60, 50, 90 ), finish: 0 }, shape = { footprints: [ tower ], built: buildingTest( [ tower ] ), road: roadGrid( { roads } ) };
	const data = city( 'nyc', [ 40.7580, - 73.98555 ] ), shops = buildShops( null, [ tower ], ground, { place: data } );
	const screens = screensIn( data, { ...shape, shops } ), top = Math.max( ...shops.fronts.map( f => f.top ) );
	assert.ok( screens.some( s => s.wideOne ) && screens.ribbons.length && screens.fins.length );
	for ( const s of [ ...screens, ...screens.ribbons, ...screens.fins ] ) assert.ok( s.low >= 4.7 && s.low + s.high < 90, `${ s.low }` );
	// Down the side street they stop a little way round the corner, and no two alike hang side by side.
	for ( const s of [ ...screens, ...screens.ribbons, ...screens.fins ] ) if ( s.ny < - 0.9 ) assert.ok( s.x + ( s.wide ?? 0 ) / 2 < 15 + 33, `${ s.x }` );
	const wides = screens.filter( s => s.wideOne ).map( ( s, i ) => [ s, ( s.tile + i % 2 * 3 ) % 8 ] );
	for ( const [ s, kind ] of wides ) for ( const [ o, other ] of wides ) if ( o !== s && Math.hypot( o.x - s.x, o.y - s.y ) < 20 ) assert.notEqual( kind, other );
	const avenue = screens.ribbons.find( s => s.nx < - 0.9 );
	assert.ok( avenue.low >= Math.max( ...shops.fronts.filter( f => f.out[ 0 ] < - 0.9 ).map( f => f.top ) ) && avenue.low < top + 1.5 );
	assert.ok( avenue.wide > 41 - 0.6, 'right along its wall' );
	assert.ok( Math.min( ...screens.filter( s => s.nx < - 0.9 ).map( s => s.low ) ) < 11, 'low enough to see from a car' );
	const london = screensIn( city( undefined, [ 51.51, - 0.1347 ] ), shape );
	assert.equal( london.ribbons.length + london.fins.length + london.filter( s => s.wideOne ).length, 0 );

} );
