// The sports fields and playgrounds of a place built on the spot (sports-plan.js), and how sports.js draws each kind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boxRound, gradePitches, planSports } from '../src/drive-app/city/sports-plan.js';
import { buildSports } from '../src/drive-app/city/sports.js';
import { drawBmx, planBmx, race, racersOf } from '../src/drive-app/city/bmx-track.js';
import { drawSkatePark, planSkatePark } from '../src/drive-app/city/skate-park.js';
import { ride, ridersOf } from '../src/drive-app/city/skate-riders.js';

const turned = ( points, a, x = 0, y = 0 ) => points.map( ( [ u, v ] ) => [ x + u * Math.cos( a ) - v * Math.sin( a ), y + u * Math.sin( a ) + v * Math.cos( a ) ] );
const field = ( L, W ) => [ [ - L, - W ], [ L, - W ], [ L, W ], [ - L, W ] ];
const pitch = ( id, ring, tags, kind = 'pitch' ) => [ 3, ring, { id, class: kind, source_tags: JSON.stringify( tags ) } ];

test( 'the smallest rectangle round a turned field is the field', () => {

	const box = boxRound( turned( field( 50, 32 ), 0.7, 120, - 40 ) );
	assert.ok( Math.abs( box.long - 50 ) < 0.01 && Math.abs( box.wide - 32 ) < 0.01 );
	assert.ok( Math.hypot( box.x - 120, box.y + 40 ) < 0.01 );
	assert.ok( Math.abs( Math.abs( box.dir[ 0 ] * Math.cos( 0.7 ) + box.dir[ 1 ] * Math.sin( 0.7 ) ) - 1 ) < 1e-6 );

} );

test( 'a field in two pieces, either side of a map tile\'s edge, is one', () => {

	const { pitches } = planSports( [ pitch( 'a', [ [ - 50, - 30 ], [ 0, - 30 ], [ 0, 30 ], [ - 50, 30 ] ], { sport: 'soccer' } ), pitch( 'a', [ [ 0, - 30 ], [ 50, - 30 ], [ 50, 30 ], [ 0, 30 ] ], { sport: 'soccer' } ) ], 500 );
	assert.deepEqual( pitches.map( p => [ p[ 0 ], p[ 1 ], p[ 2 ], p[ 3 ], p[ 5 ] ] ), [ [ 0, 0, 50, 30, 'soccer' ] ] );

} );

test( 'a ball diamond\'s home is the corner its outfield fans out from, whichever way it lies', () => {

	for ( const a of [ 0, 0.4, 1.9, 3.3, 5 ] ) {

		// (A quarter circle of 90 m, home at its point.)
		const wedge = [ [ 0, 0 ], ...Array.from( { length: 13 }, ( _, i ) => [ Math.cos( i / 12 * Math.PI / 2 ) * 90, Math.sin( i / 12 * Math.PI / 2 ) * 90 ] ) ];
		const [ [ x, y, long, wide, turn ] ] = planSports( [ pitch( 'b', turned( wedge, a, 10, 20 ), { sport: 'baseball' } ) ], 500 ).pitches;
		const dx = Math.sin( turn / 100 ), dy = Math.cos( turn / 100 ), home = [ x / 10 - dx * long - dy * wide, y / 10 - dy * long + dx * wide ];
		assert.ok( Math.hypot( home[ 0 ] - 10, home[ 1 ] - 20 ) < 2, `${ a }: ${ home }` );

	}

} );

test( 'each belongs to the square its middle is in, and none indoors or of what there\'s nothing to draw', () => {

	const at = ( x, tags, id = String( x ) + JSON.stringify( tags ) ) => pitch( id, turned( field( 20, 12 ), 0, x, 0 ), tags );
	assert.equal( planSports( [ at( 510, { sport: 'soccer' } ) ], 500 ).pitches.length, 0 );
	assert.equal( planSports( [ at( 490, { sport: 'soccer' } ) ], 500 ).pitches.length, 1 );
	assert.equal( planSports( [ at( 0, { sport: 'tennis', indoor: 'yes' } ), at( 100, { sport: 'table_tennis' } ), at( 200, { sport: 'basketball', location: 'roof' } ) ], 500 ).pitches.length, 0 );

} );

test( 'a school\'s nameless ground gives way to the courts on it, and a field stays in its running track', () => {

	const uses = [ pitch( 'all', field( 60, 40 ), { sport: 'multi' } ), pitch( 'court', turned( field( 14, 8 ), 0, 5, 5 ), { sport: 'basketball' } ) ];
	assert.deepEqual( planSports( uses, 500 ).pitches.map( p => p[ 5 ] ), [ 'basketball' ] );
	const stadium = [ pitch( 't', field( 88, 46 ), { sport: 'athletics' }, 'track' ), pitch( 'f', field( 52, 33 ), { sport: 'football', lit: 'yes', surface: 'grass' } ) ];
	assert.deepEqual( planSports( stadium, 500 ).pitches.map( p => p.slice( 5 ) ), [ [ 'track' ], [ 'soccer', 'grass', 1 ] ] );
	assert.equal( planSports( [ pitch( 'h', field( 400, 150 ), { sport: 'horse_racing' }, 'track' ) ], 1000 ).pitches.length, 0 );

} );

test( 'the ground under one is made even, a hillside\'s is left, and the square\'s edge stays put', () => {

	const spacing = 10, half = 200, columns = 41, rows = 41, land = slope => Float32Array.from( { length: columns * rows }, ( _, i ) => 20 + ( i % columns ) * spacing * slope + Math.sin( i * 1.7 ) * 0.4 );
	const range = ( h, L, W ) => { let low = Infinity, high = - Infinity; for ( let i = 0; i < h.length; i ++ ) { const x = - half + i % columns * spacing, y = half - Math.floor( i / columns ) * spacing; if ( Math.abs( x ) <= L && Math.abs( y ) <= W ) { low = Math.min( low, h[ i ] ); high = Math.max( high, h[ i ] ); } } return high - low; };
	const list = [ [ 0, 0, 50, 30, 157, 'soccer' ] ], how = { columns, rows, spacing, half }, easy = land( 0.004 ), hill = land( 0.3 ), before = hill.slice();
	assert.ok( gradePitches( list, { ...how, heights: easy } ) > 60 );
	assert.ok( range( easy, 50, 30 ) < 0.05, `${ range( easy, 50, 30 ) } m` );
	gradePitches( list, { ...how, heights: hill } );
	assert.deepEqual( hill, before );
	const rim = land( 0.01 ), was = rim.slice();
	gradePitches( [ [ 1700, 0, 50, 30, 157, 'soccer' ] ], { ...how, heights: rim } );
	for ( let r = 0; r < rows; r ++ ) assert.equal( rim[ r * columns + columns - 1 ], was[ r * columns + columns - 1 ] );

} );

test( 'every kind is drawn, on the ground, facing up, and light enough for a phone', () => {

	const kinds = [ 'soccer', 'field', 'american_football', 'rugby', 'baseball', 'cricket', 'australian_football', 'field_hockey', 'track', 'tennis', 'basketball', 'beachvolleyball', 'bowls', 'boules', 'equestrian', 'skateboard' ];
	for ( const sport of kinds ) for ( const tilt of [ 0, 0.05 ] ) {

		// (Courts in twos and threes, fields at their full size.)
		const small = /tennis|basket|volley|bowls|boules|skate/.test( sport ), { group, on, count } = buildSports( [ [ 0, 0, small ? 26 : 80, small ? 17 : 42, 30, sport, '', 1 ] ], ( e, n ) => 10 + e * tilt, { graded: true } );
		assert.equal( count[ sport ], 1, sport );
		assert.ok( on( 0, 0 ) && ! on( 200, 0 ) );
		let bytes = 0;
		group.traverse( o => {

			if ( ! o.isMesh ) return;
			const { position, normal } = o.geometry.attributes;
			for ( const name in o.geometry.attributes ) bytes += o.geometry.attributes[ name ].array.byteLength;
			for ( let i = 0; i < position.count; i ++ ) assert.ok( Number.isFinite( position.array[ i * 3 + 1 ] ), sport );
			if ( o.name === 'pitches' ) for ( let i = 0; i < position.count; i ++ ) {

				assert.ok( normal.getY( i ) === 1 );
				assert.ok( position.getY( i ) > 10 - position.getX( i ) * tilt, `${ sport } under its ground` );

			}

		} );
		assert.ok( bytes < 260_000, `${ sport } ${ tilt }: ${ bytes }` );

	}

} );

test( 'a skate park of any size has its pieces on the slab and out of each other\'s way, and whoever rides stays on it', () => {

	for ( const [ L, W ] of [ [ 6, 4 ], [ 8, 5 ], [ 11, 7 ], [ 18.3, 8.9 ], [ 23.5, 15.8 ], [ 33, 15 ], [ 45, 30 ] ] ) {

		const plan = planSkatePark( L, W, 3 ), name = `${ L } x ${ W }`;
		const u = [], v = [], y = [], put = p => { assert.ok( p.every( Number.isFinite ), name ); u.push( p[ 0 ] ); v.push( p[ 1 ] ); y.push( p[ 2 ] ); };
		drawSkatePark( plan, L, W, { face: corners => corners.forEach( put ), box: ( a, b, y0, y1, hl, hw ) => { assert.ok( y1 > y0, name ); put( [ a - hl, b - hw, y0 ] ); put( [ a + hl, b + hw, y1 ] ); } } );
		assert.ok( Math.max( ...u.map( Math.abs ) ) <= L + 0.01 && Math.max( ...v.map( Math.abs ) ) <= W + 0.01, `${ name }: ${ Math.max( ...u.map( Math.abs ) ) } ${ Math.max( ...v.map( Math.abs ) ) }` );
		assert.ok( Math.min( ...y ) >= - 0.01 && Math.max( ...y ) < 3.2, name );
		const things = [ plan.box, plan.ledge, plan.rail, plan.pad ].filter( Boolean );
		for ( const a of things ) for ( const b of things ) if ( a !== b ) assert.ok( Math.abs( a.u - b.u ) > a.long + b.long - 0.01 || Math.abs( a.v - b.v ) > ( a.wide ?? 0.1 ) + ( b.wide ?? 0.1 ), name );
		const folk = ridersOf( plan, L, W, 3 ), now = {};
		assert.ok( folk.length >= 1, name );
		for ( const who of folk ) {

			let low = Infinity, high = - Infinity, before = null;
			for ( let t = 0; t < 1800; t ++ ) {

				ride( who, 1 / 30, plan, L, now );
				assert.ok( Math.abs( now.u ) < L && Math.abs( now.v ) < W && now.y >= 0 && now.y <= plan.high + 0.05, `${ name } ${ who.kind } at ${ now.u }, ${ now.v }, ${ now.y }` );
				if ( before ) assert.ok( Math.hypot( now.u - before[ 0 ], now.v - before[ 1 ], now.y - before[ 2 ] ) < 0.5, `${ name } ${ who.kind } jumps` );
				before = [ now.u, now.v, now.y ];
				low = Math.min( low, now.u ); high = Math.max( high, now.u );

			}

			if ( who.kind !== 'deck' ) assert.ok( high - low > 2, `${ name } ${ who.kind } goes nowhere` );

		}

	}

} );

test( 'a BMX track keeps to its ground, joins up, and its riders stay on it', () => {

	for ( const [ L, W ] of [ [ 42.6, 6.4 ], [ 35, 14 ], [ 24, 9.5 ], [ 16, 13 ], [ 60, 30 ], [ 14, 6.6 ], [ 20, 12 ], [ 20, 4 ], [ 8, 4 ], [ 12, 11 ] ] ) {

		const all = [], plan = planBmx( L, W, 1 ), { points, closed } = plan, size = `${ L } x ${ W }`;
		drawBmx( plan, { box: () => {}, face: corners => { for ( const p of corners ) { assert.ok( p.every( Number.isFinite ) ); all.push( p ); } } } );
		assert.ok( all.length > 40 );
		for ( const [ u, v, y ] of all ) assert.ok( Math.abs( u ) <= L + 0.6 && Math.abs( v ) <= W + 0.6 && y >= 0 && y < 3.4, `${ size }: ${ u }, ${ v }, ${ y }` );
		for ( let i = 0; i < points.length - ( closed ? 0 : 1 ); i ++ ) { const p = points[ i ], q = points[ ( i + 1 ) % points.length ]; assert.ok( Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) < 2.2 && Math.abs( p[ 2 ] - q[ 2 ] ) < 0.8, `${ size }, a gap at ${ i }: ${ p } to ${ q }` ); }
		// Nearly four minutes of riding: nobody off the ground's edge, under it, or gone in a jump.
		const folk = racersOf( plan ), last = folk.map( () => null ), states = new Set(), now = {};
		assert.equal( folk.length > 0, plan.small ? closed : true );
		for ( let t = 0; t < 220; t += 1 / 60 ) folk.forEach( ( who, i ) => {

			race( who, folk, 1 / 60, plan, now ); states.add( who.state );
			assert.ok( Math.abs( now.u ) <= L && Math.abs( now.v ) <= W && now.y > 0 && now.y < 4.2, `${ size }, rider ${ i } at ${ t }: ${ now.u }, ${ now.v }, ${ now.y }, ${ who.state }` );
			if ( last[ i ] ) assert.ok( Math.hypot( now.u - last[ i ][ 0 ], now.v - last[ i ][ 1 ] ) < 0.75, `${ size }, rider ${ i } jumps at ${ t } from ${ last[ i ] } to ${ now.u }, ${ now.v }, ${ who.state }` );
			last[ i ] = [ now.u, now.v ];

		} );
		if ( ! plan.small ) for ( const state of [ 'race', 'back', 'up', 'gate' ] ) assert.ok( states.has( state ), `${ size }: nobody's ever at ${ state }` );

	}

} );

test( 'a skate park of any shape is one: as much room as it has, not left out for its curves', () => {

	const ring = Array.from( { length: 24 }, ( _, i ) => { const a = i / 24 * Math.PI * 2, r = 14 + 7 * Math.cos( 3 * a ); return [ Math.cos( a ) * r * 1.6, Math.sin( a ) * r ]; } );
	const { pitches: [ park ] } = planSports( [ pitch( 'v', ring, { sport: 'skateboard' } ) ], 200 );
	assert.equal( park?.[ 5 ], 'skateboard' );
	let area = 0;
	for ( let i = 0; i < ring.length; i ++ ) { const p = ring[ i ], q = ring[ ( i + 1 ) % ring.length ]; area += ( p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ] ) / 2; }
	assert.ok( Math.abs( park[ 2 ] * park[ 3 ] * 4 - area ) < area * 0.1, `${ park[ 2 ] * park[ 3 ] * 4 } of ${ area } m2` );

} );

test( 'a path through a skate park\'s ground moves it aside, not away', () => {

	const path = ( e, n, room = 0 ) => Math.abs( n - 3 ) < 1 + room, { group, on, count } = buildSports( [ [ 0, 0, 26, 19, 157, 'skateboard' ] ], () => 0, { roadsNear: path, graded: true } );
	assert.equal( count.skateboard, 1 );
	assert.ok( ! on( 0, 3 ) );
	group.traverse( o => { if ( o.isMesh ) for ( let i = 0; i < o.geometry.attributes.position.count; i ++ ) assert.ok( ! path( 0, o.geometry.attributes.position.getZ( i ) ) ); } );
	assert.equal( buildSports( [ [ 0, 0, 26, 19, 157, 'soccer' ] ], () => 0, { roadsNear: path, graded: true } ).count.soccer, undefined, 'a field stays where it is, or is left out' );

} );

test( 'a splash pad: hoops, jets and running water on the pad, children who stay on it, and no whole water parks', async () => {

	const { childrenOf, planSplashPad, play } = await import( '../src/drive-app/city/splash-pad.js' );
	for ( const [ l, w ] of [ [ 3, 3 ], [ 6, 5 ], [ 15, 12 ] ] ) {

		const plan = planSplashPad( l, w );
		for ( const { u, v } of [ ...plan.hoops, ...plan.jets, plan.mushroom, plan.bucket ].filter( Boolean ) ) assert.ok( Math.hypot( u / l, v / w ) < 1 );
		for ( const who of childrenOf( plan ) ) for ( let i = 0; i < 300; i ++ ) { const at = play( who, 0.05, plan ); assert.ok( Math.hypot( at.u / l, at.v / w ) < 1 && Number.isFinite( at.yaw ) ); }

	}

	const { group, count } = buildSports( [ [ 0, 0, 7, 6, 40, 'splash' ] ], () => 2, { graded: true } ), water = group.getObjectByName( 'splash' );
	assert.equal( count.splash, 1 );
	water.geometry.computeBoundingBox();
	assert.ok( water.geometry.boundingBox.min.y > 2 && water.geometry.boundingBox.max.y < 6 );
	const ring = r => Array.from( { length: 20 }, ( _, i ) => [ Math.cos( i / 10 * Math.PI ) * r, Math.sin( i / 10 * Math.PI ) * r ] );
	const plan = ( r, tags, cls = 'water_park' ) => planSports( [ [ 3, ring( r ), { class: cls, source_tags: JSON.stringify( tags ) } ] ], 700 ).pitches;
	assert.equal( plan( 9, {} )[ 0 ][ 5 ], 'splash' );
	assert.equal( plan( 60, {} ).length, 0, 'slides and pools' );
	assert.equal( plan( 40, { fountain: 'splash_pad' } )[ 0 ][ 2 ], 15 );
	assert.equal( plan( 6, { fountain: 'splash_pad' }, 'fountain' ).length, 1 );
	assert.equal( plan( 6, {}, 'fountain' ).length, 0 );

} );

test( 'a whole water park: slides where there\'s room, off its buildings, pools and streets, and all of them inside it', async () => {

	const { planSlides } = await import( '../src/drive-app/city/sports-plan.js' ), { planWaterSlides } = await import( '../src/drive-app/city/water-slides.js' );
	const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], park = [ [ 3, box( - 100, - 80, 100, 80 ), { class: 'water_park', id: 'a' } ] ];
	const pool = box( - 20, - 20, 30, 20 ), sets = planSlides( park, 700, { shut: [ pool ], lines: [ [ [ [ - 100, 60 ], [ 100, 60 ] ], 5 ] ] } );
	assert.ok( sets.length > 1 && sets.length <= 4, `${ sets.length }` );
	for ( const [ x, y, l, w, turn ] of sets ) for ( const i of [ - 1, 0, 1 ] ) for ( const j of [ - 1, 0, 1 ] ) {

		const e = x / 10 + Math.sin( turn / 100 ) * i * l + Math.cos( turn / 100 ) * j * w, n = y / 10 + Math.cos( turn / 100 ) * i * l - Math.sin( turn / 100 ) * j * w;
		assert.ok( Math.abs( e ) <= 100.5 && n >= - 80.5 && n < 56 && ! ( e > - 20 && e < 30 && Math.abs( n ) < 20 ), `${ e },${ n }` );

	}

	assert.equal( planSlides( park, 700, { shut: [ box( - 99, - 79, 99, 79 ) ] } ).length, 0 );
	const plan = planWaterSlides();
	for ( const line of [ plan.racer, plan.flume, plan.tube ] ) {

		for ( const [ u, v ] of line ) assert.ok( Math.abs( u ) < 23 && Math.abs( v ) < 14 );
		const [ u, v ] = line.at( - 1 );
		assert.ok( u > plan.pool.u0 && u < plan.pool.u1 && v > plan.pool.v0 && v < plan.pool.v1 && line[ 0 ][ 2 ] > 6, 'from the top into the pool' );

	}

	// (The flume and the tube keep clear of each other where they're at the same height.)
	for ( const a of plan.flume.slice( 6 ) ) for ( const b of plan.tube.slice( 6 ) ) assert.ok( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) > 1.3 || Math.abs( a[ 2 ] - b[ 2 ] ) > 1.6, `${ a } ${ b }` );
	const { group, count } = buildSports( [ [ 0, 0, 23, 14, 40, 'slides' ] ], () => 2, { graded: true } );
	assert.equal( count.slides, 1 );
	const water = group.getObjectByName( 'slides water' );
	assert.ok( water.geometry.attributes.position.array.every( Number.isFinite ) );
	group.traverse( o => { if ( o.isMesh && o !== water ) assert.ok( o.geometry.attributes.position.array.every( Number.isFinite ), o.name ); } );

} );
