// The sports fields and playgrounds of a place built on the spot (sports-plan.js), and how sports.js draws each kind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boxRound, gradePitches, planSports } from '../src/drive-app/city/sports-plan.js';
import { buildSports } from '../src/drive-app/city/sports.js';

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
