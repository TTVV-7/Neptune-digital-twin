// New York's big bridges: their roads laid where they run (own-bridges.js), and their shapes over them (new-york-bridges.js), whole and
// in the pieces two squares have. node --test scripts/test-city-new-york-bridges.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deckHeights } from '../src/drive-app/city/decks.js';
import { newYorkBridge } from '../src/drive-app/city/new-york-bridges.js';
import { OWN_BRIDGES, layBridge, layWay } from '../src/drive-app/city/own-bridges.js';

const NAMES = [ 'brooklyn', 'manhattan', 'williamsburg', 'queensboro', 'george-washington', 'verrazzano', 'triborough', 'whitestone', 'throgs-neck', 'bayonne', 'washington', 'high-bridge' ];
// Its towers' own middle at the middle of the map.
const laid = own => {

	const entry = OWN_BRIDGES.find( b => b.own === own ), [ [ a, b ], [ c, d ] ] = entry.at, lat = ( a + c ) / 2, lon = ( b + d ) / 2;
	return layBridge( entry, ( y, x ) => [ ( x - lon ) * 111195 * Math.cos( lat * Math.PI / 180 ), ( y - lat ) * 111195 ] );

};
const record = ( b, part = [ 0, b.long ] ) => ( { id: `bridge-${ b.own }`, name: b.own, own: b.own, side: b.side, lead: b.lead, part, wide: b.half, line: [ ...b.place( 0, 0 ), ...b.place( b.long, 0 ) ], length: b.long, towers: [ b.t0, b.t1 ], tower_top: b.top,
	deck: Array.from( { length: Math.ceil( b.long / 10 ) + 1 }, ( _, i ) => [ i * 10, b.road( i * 10 ) ] ) } );
const meshes = ( b, part ) => { const group = newYorkBridge( record( b, part ), {}, { at: () => - 4 } ), found = []; group.updateMatrixWorld( true ); group.traverse( o => { if ( o.isMesh ) found.push( o ); } ); return found; };
const count = o => ( o.geometry.index?.count ?? o.geometry.attributes.position.count ) / 3;
const wholes = new Map( NAMES.map( own => { const b = laid( own ); return [ own, { b, list: meshes( b ) } ]; } ) );

for ( const [ own, { b, list } ] of wholes ) {

	test( `${ own }: as high and as long as it is, and light enough to draw`, () => {

		let top = - Infinity, first = Infinity, last = - Infinity, triangles = 0;
		for ( const o of list ) {

			const p = o.geometry.attributes.position;
			triangles += count( o );
			assert.ok( p.count < 60000, `${ o.name }: ${ p.count } points in one mesh` );
			for ( let i = 0; i < p.count; i ++ ) {

				const x = p.getX( i ), y = p.getY( i ), z = p.getZ( i );
				assert.ok( Number.isFinite( x + y + z ), `${ o.name } has a corner nowhere` );
				const [ d, s ] = b.spot( - x, z );
				assert.ok( Math.abs( s ) < 40, `${ o.name } is ${ s.toFixed() } m off its middle` );
				top = Math.max( top, y ); first = Math.min( first, d ); last = Math.max( last, d );

			}

		}

		// (The Brooklyn's towers are a model, which isn't loaded here.)
		if ( own !== 'brooklyn' ) assert.ok( Math.abs( top - b.top ) < 13, `its top is ${ top.toFixed() } m up, not ${ b.top }` );
		assert.ok( first < 12 && last > b.long - 12, `from ${ first.toFixed() } to ${ last.toFixed() } of ${ b.long.toFixed() } m` );
		assert.ok( triangles < 90000, `${ triangles } triangles` );

	} );

	test( `${ own }: two squares have it between them, and neither has the other's`, () => {

		const half = b.long * 0.45, sum = list => list.reduce( ( n, o ) => n + count( o ), 0 ), [ near, far ] = [ meshes( b, [ 0, half ] ), meshes( b, [ half, b.long ] ) ];
		assert.ok( Math.abs( sum( near ) + sum( far ) - sum( list ) ) < sum( list ) * 0.04, `${ sum( near ) } and ${ sum( far ) } of ${ sum( list ) }` );

	} );

	test( `${ own }: every road and walk on it is clear to drive or walk`, () => {

		// Each way it carries, by what the map says of it. (The Brooklyn's walk narrows where it goes round a tower's middle pier; the Queensboro's
		// and the Manhattan's towers stand half a metre into the road's edge.)
		const ways = [];
		for ( const path of [ false, true ] ) for ( const level of [ 1, 3 ] ) for ( const side of [ - 14.7, - 8, - 4, 4, 8, 14.7 ] ) {

			const on = b.lanes( { path, level, side }, b.long / 2, b );
			if ( ! on ) continue;
			const wide = path && own === 'brooklyn' ? 2.8 : b.wide( { path, level, side }, Math.abs( on[ 0 ] ) );
			if ( ! ways.some( w => w.path === path && Math.abs( w.on[ 0 ] - on[ 0 ] ) < 0.5 && Math.abs( w.on[ 1 ] - on[ 1 ] ) < 0.5 ) ) ways.push( { path, level, side, on, wide } );

		}

		assert.ok( ways.length >= 2 );
		for ( const o of list ) {

			const p = o.geometry.attributes.position, index = o.geometry.index, at = k => { const i = index ? index.getX( k ) : k; return [ - p.getX( i ), p.getZ( i ), p.getY( i ) ]; };
			for ( let k = 0; k < count( o ) * 3; k += 3 ) {

				const [ q, r, s ] = [ at( k ), at( k + 1 ), at( k + 2 ) ], long = Math.max( Math.hypot( ...q.map( ( v, i ) => v - r[ i ] ) ), Math.hypot( ...q.map( ( v, i ) => v - s[ i ] ) ), Math.hypot( ...r.map( ( v, i ) => v - s[ i ] ) ) ), n = Math.min( 40, Math.ceil( long / 1.2 ) );
				for ( let i = 0; i <= n; i ++ ) for ( let j = 0; j <= n - i; j ++ ) {

					const u = i / n, v = j / n, w = 1 - u - v, [ x, y, h ] = [ 0, 1, 2 ].map( c => q[ c ] * u + r[ c ] * v + s[ c ] * w ), [ d, across ] = b.spot( x, y );
					if ( d < 80 || d > b.long - 80 ) continue;
					const over = h - b.road( d ), off = Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) );
					for ( const way of ways ) {

						// (Where the Brooklyn's walk parts to go round a pier, the railing has a nose between the two.)
						if ( way.path && own === 'brooklyn' && off > 8 && off < 16 ) continue;
						const [ side, up ] = b.lanes( way, d, b );
						if ( Math.abs( across - side ) > way.wide / 2 - 0.65 ) continue;
						const above = over - up;
						assert.ok( above < 0.35 || above > ( way.path ? 2.2 : 4 ), `${ o.name } is in the way ${ above.toFixed( 1 ) } m over the ${ way.path ? 'walk' : 'road' } ${ side.toFixed( 1 ) } m out, at ${ d.toFixed() }` );

					}

				}

			}

		}

	} );

	test( `${ own }: a road over it on the map is laid in its lane, and off it left where it was`, () => {

		// (The George Washington's lower road goes into the rock off its near end: the next test.)
		const level = own === 'george-washington' ? 2 : 1, line = [ b.place( - 120, 5 ), b.place( b.long / 2, 6.5 ), b.place( b.long + 120, 5 ) ], pieces = layWay( b, line, { path: false, bike: false, level } );
		// (Off it as the map has them, but for the last 30 m, a step narrower every 5.)
		assert.equal( pieces.length, 15 );
		assert.equal( pieces[ 0 ].on, null );
		assert.ok( ! pieces[ 0 ].by && ! pieces[ 14 ].by );
		for ( const near of [ pieces.slice( 1, 7 ).reverse(), pieces.slice( 8, 14 ) ] ) near.forEach( ( { on, by }, i ) => { assert.equal( on, null ); assert.ok( Math.abs( by.t - ( i + 0.5 ) / 6 ) < 1e-9 && by.wide === pieces[ 7 ].on.wide ); } );
		assert.equal( layWay( b, line, { path: true, bike: false, level } ).length, 3 );
		assert.deepEqual( pieces[ 0 ].line[ 0 ], line[ 0 ] );
		const over = pieces[ 7 ];
		assert.equal( over.on.bridge, own );
		const [ side, up ] = b.lanes( { path: false, level, side: 5.8 }, b.long / 2, b ), middle = over.line[ Math.floor( over.line.length / 2 ) ];
		assert.ok( Math.abs( b.spot( ...middle )[ 1 ] - side ) < 0.1 );
		assert.ok( Math.abs( over.on.rise( ...middle ) - b.road( b.spot( ...middle )[ 0 ] ) - up ) < 0.1 );
		// (Each piece begins where the one before it ends.)
		for ( let i = 1; i < 15; i ++ ) assert.ok( Math.hypot( ...pieces[ i ].line[ 0 ].map( ( v, k ) => v - pieces[ i - 1 ].line.at( - 1 )[ k ] ) ) < 0.05 );
		assert.equal( layWay( b, [ b.place( 200, 90 ), b.place( 400, 90 ) ], { path: false, level } ), null );

	} );

}

test( 'the George Washington\'s lower road goes on into the rock, and comes up out of it', () => {

	const b = laid( 'george-washington' ), pieces = layWay( b, [ b.place( - 600, 30 ), b.place( - 300, 20 ), b.place( 0, 9 ), b.place( 300, 6 ) ], { path: false, bike: false, name: 'George Washington Bridge Lower Level', level: 1 } );
	const dug = pieces.filter( p => p.dug );
	assert.equal( dug.length, 1 );
	assert.ok( Math.abs( b.spot( ...dug[ 0 ].line[ 0 ] )[ 0 ] + 430 ) < 0.1 && Math.abs( b.spot( ...dug[ 0 ].line.at( - 1 ) )[ 0 ] ) < 0.1 );
	const at = d => dug[ 0 ].dug( ...b.place( d, 9 ), 88 );
	// (From the bridge's own lower floor, under the upper road till it's clear of that, no steeper than a road goes; level with the ground at its end.)
	assert.ok( Math.abs( at( 0 ) - b.road( 0 ) - b.lanes( { level: 1, side: 6 }, 0, b )[ 1 ] ) < 0.1 && at( - 200 ) < 75 && Math.abs( at( - 430 ) - 88 ) < 0.1 );
	for ( let d = 0; d > - 425; d -= 5 ) assert.ok( Math.abs( at( d ) - at( d - 5 ) ) / 5 < 0.1, `${ d }: ${ at( d ) } to ${ at( d - 5 ) }` );
	assert.ok( ! layWay( b, [ b.place( - 600, 6 ), b.place( 300, 6 ) ], { path: false, bike: false, name: 'George Washington Bridge Upper Level', level: 1 } ).some( p => p.dug ) );

} );

test( 'the blocks their cables are held in stay under the roads that go down over them, and the walk between those', () => {

	const at = ( v, i ) => [ - v.getX( i ), v.getZ( i ), v.getY( i ) ];
	for ( const [ own, long, fall ] of [ [ 'brooklyn', 42, [ [ 0.084, 0.162, 0.3 ], [ 0.056, 0.161, - 0.6 ] ] ], [ 'manhattan', 58, [ [ 0.053 ], [ 0.06 ] ] ], [ 'williamsburg', 36, [ [ 0.03 ], [ 0.03 ] ] ] ] ) {

		const b = laid( own ), found = [];
		newYorkBridge( { ...record( b ), fall }, {}, { at: () => 2 } ).traverse( o => { if ( o.isMesh && /anchorage/.test( o.name ) ) found.push( o ); } );
		const seen = [ 0, 0 ];
		for ( const o of found ) {

			const p = o.geometry.attributes.position, index = o.geometry.index, n = ( index ?? p ).count;
			for ( let k = 0; k < n; k += 3 ) {

				const [ q, r, s ] = [ 0, 1, 2 ].map( c => at( p, index ? index.getX( k + c ) : k + c ) );
				for ( let i = 0; i <= 24; i ++ ) for ( let j = 0; j <= 24 - i; j ++ ) {

					const [ x, y, h ] = [ 0, 1, 2 ].map( c => q[ c ] + ( r[ c ] - q[ c ] ) * i / 24 + ( s[ c ] - q[ c ] ) * j / 24 ), [ d, across ] = b.spot( x, y ), end = d < b.long / 2 ? 0 : 1, out = end ? d - b.long : - d;
					assert.ok( out > - 1 && out < long + 1 );
					const [ steep, dip, off ] = fall[ end ], road = b.ends[ end ] - out * steep;
					if ( Math.abs( across ) < b.half - 1 ) { assert.ok( h < road - 0.9, `${ own }: ${ ( h - road ).toFixed( 1 ) } m by the road ${ out.toFixed() } m off its end` ); seen[ end ] = Math.max( seen[ end ], h ); }
					if ( dip && Math.abs( across - off ) < 1.4 ) assert.ok( h < b.ends[ end ] - out * dip - 0.8, `${ own }: in the walk ${ out.toFixed() } m off its end` );

				}

			}

		}

		assert.ok( seen.every( ( h, end ) => h > b.ends[ end ] - 2 ), `${ own }: ${ seen }` );

	}

} );

test( 'a deck whose height is known keeps it, and the ramp beside it comes up to it', () => {

	const pin = ( x ) => 30 + x * 0.01, way = ( line, more ) => ( { line, deck: true, level: 1, path: false, rail: false, width: 9, rise: 0, ...more } );
	const { heights } = deckHeights( [ way( [ [ 0, 0 ], [ 100, 0 ], [ 200, 0 ] ], { pin } ), way( [ [ 200, 0 ], [ 420, 0 ] ] ), { ...way( [ [ 420, 0 ], [ 600, 0 ] ] ), deck: false, level: 0 } ], { ground: () => 5 } );
	const own = heights[ 0 ];
	own.line.forEach( ( [ x ], i ) => assert.ok( Math.abs( own.y[ i ] - pin( x ) ) < 0.05, `${ own.y[ i ] } at ${ x }` ) );
	const start = heights[ 1 ].line.findIndex( ( [ x ] ) => Math.abs( x - 200 ) < 0.1 );
	assert.ok( Math.abs( heights[ 1 ].y[ start ] - pin( 200 ) ) < 0.3, `the ramp starts ${ heights[ 1 ].y[ start ] } up` );

} );
