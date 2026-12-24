// The parks up on an old railway's viaduct (sky-parks.js), without a browser: where the High Line runs and how high, the room made
// for it among the buildings, its columns and stairs kept out of the streets, what grows on it, and that it can be drawn.
//   npm run test:city-sky-parks
import assert from 'node:assert/strict';
import test from 'node:test';
import { SKY_PARKS, ZONES, across, clearWay, layPark, onPark, openGround, parkRecord, skyFolk, skyPlants, skyTrees, stretch, underPark, zoneAt } from '../src/drive-app/city/sky-parks.js';
import { buildSkyParks } from '../src/drive-app/city/sky-park-parts.js';

const R = 6371008.8, [ lat, lon ] = SKY_PARKS[ 0 ].from, cos = Math.cos( lat * Math.PI / 180 );
const project = ( la, lo ) => [ ( lo - lon ) * Math.PI / 180 * R * cos, ( la - lat ) * Math.PI / 180 * R ];
const GROUND = 3, ground = () => GROUND, park = layPark( SKY_PARKS[ 0 ], project, ground ), [ main, spur ] = park.lines;
const box = ( e, n, w, h, from, to, ...more ) => [ [ e - w, n - h, e + w, n - h, e + w, n + h, e - w, n + h ].map( v => Math.round( v * 10 ) ), from, to, '#888888', 3, 0, ...more ];
const spotAt = ( line, d ) => line.points.reduce( ( best, p ) => Math.abs( p.d - d ) < Math.abs( best.d - d ) ? p : best );

test( 'It runs a mile and a half, level over the streets, and comes down to 34th Street at the end', () => {

	assert.ok( main.long > 2200 && main.long < 2350, `${ main.long } m` );
	assert.ok( spur.long > 150 && spur.long < 180 );
	for ( const { points } of park.lines ) for ( let i = 1; i < points.length; i ++ ) {

		const a = points[ i - 1 ], b = points[ i ];
		assert.ok( Math.hypot( b.e - a.e, b.n - a.n ) < 3.3, 'no jump along it' );
		assert.ok( Math.abs( b.h - a.h ) < 0.17, `no steeper than a ramp at ${ b.d }` );
		assert.ok( a.ue * b.ue + a.un * b.un > 0.9, `no kink at ${ b.d }` );

	}
	for ( const p of main.points ) if ( p.d < 2000 ) assert.ok( p.h - GROUND > 7.5, `high over the street at ${ p.d }` );
	const end = main.points[ main.points.length - 1 ];
	assert.ok( Math.abs( end.h - GROUND - 0.12 ) < 0.02, 'down on the street at the end' );
	assert.ok( Math.abs( spur.points[ 0 ].h - park.near( spur.points[ 0 ].e, spur.points[ 0 ].n, 3, 1 ).h ) < 0.05, 'the spur leaves it at its own height' );

} );

test( 'A spot on it is found, and what the map has up there', () => {

	const p = spotAt( main, 900 ), at = park.near( p.e + p.un * 2, p.n - p.ue * 2 );
	assert.ok( Math.abs( at.d - 900 ) < 2 && Math.abs( at.s - 2 ) < 0.2 );
	assert.equal( park.near( p.e + 60, p.n + 10 ), null );
	const way = main.points.slice( 300, 330 ).map( q => [ q.e, q.n ] );
	assert.ok( onPark( park, way ) );
	assert.ok( ! onPark( park, [ [ p.e - 60, p.n ], [ p.e + 60, p.n ] ] ), 'not a street that crosses under it' );
	assert.equal( zoneAt( main.line, 520 ), 'steps' );

} );

test( 'Room is made for it: its own low blocks go, one it runs through opens round it, one over it stays', () => {

	const p = spotAt( main, 1000 ), low = box( p.e, p.n, 4, 4, 0, 55 ), through = box( p.e, p.n, 30, 20, 0, 400, - 1, { g: 2, f: 40, b: 30, t: [ 1, 2, 3 ] } ), over = box( p.e, p.n, 30, 20, 160, 400 ), beside = box( p.e + 60, p.n, 12, 12, 0, 200 );
	const { gone, made } = clearWay( park, [ low, through, over, beside ], ground );
	assert.deepEqual( gone, [ low, through ] );
	assert.ok( made.length === 3, `${ made.length } pieces left of it` );
	assert.equal( made.filter( b => b[ 1 ] > 130 ).length, 1, 'and what is over it begins well up' );
	for ( const b of made ) {

		assert.equal( b[ 3 ], '#888888' );
		assert.equal( b[ 7 ].t, undefined, 'no tower of the whole one on a piece of it' );
		if ( b[ 1 ] ) continue;
		const n = b[ 0 ].length / 2, mid = b[ 0 ].reduce( ( m, v, i ) => { m[ i % 2 ] += v / 10 / n; return m; }, [ 0, 0 ] );
		assert.equal( park.near( ...mid ), null, 'nothing left standing in it' );

	}

} );

test( 'Its columns and stairs stand clear of the streets', () => {

	const cross = spotAt( main, 900 ), street = [ [ cross.e - 90, cross.n, cross.e + 90, cross.n ].map( v => v * 10 ), 14, 'minor' ];
	const free = openGround( park, [ street ], [] ), [ first, second ] = parkRecord( park, 3000, free, ground );
	assert.deepEqual( [ first.of, second.of ], [ 0, 1 ] );
	assert.deepEqual( JSON.parse( JSON.stringify( first ) ), first, 'plain numbers' );
	assert.ok( first.posts.length > 150 && second.posts.length > 8 );
	const it = stretch( first );
	for ( const [ d, ...feet ] of first.posts ) for ( const s of feet ) assert.ok( Math.abs( it.spot( d, s )[ 1 ] - cross.n ) > 7.6 || d < 800 || d > 1000, `a column in the street at ${ d }` );
	assert.ok( first.stairs.length >= 8 );
	assert.ok( first.open.some( ( [ , a ] ) => a > 1580 && a < 1640 ), 'its parapet is open where the spur leaves' );
	assert.deepEqual( [ first.ends, second.ends ], [ [ true, true ], [ false, true ] ] );

} );

test( 'Squares side by side each have their own part of it', () => {

	const shifted = dn => layPark( SKY_PARKS[ 0 ], ( la, lo ) => { const [ e, n ] = project( la, lo ); return [ e, n - dn ]; }, ground );
	const a = parkRecord( shifted( 0 ), 400, undefined, ground ), b = parkRecord( shifted( 800 ), 400, undefined, ground );
	const posts = runs => runs.filter( r => ! r.of ).flatMap( r => r.posts.map( ( [ d ] ) => d ) ), both = posts( a ).filter( d => posts( b ).includes( d ) );
	assert.ok( both.length > 1, 'they agree where its columns are along the edge between them' );
	assert.equal( parkRecord( shifted( 9000 ), 400, undefined, ground ), null );

} );

const runs = parkRecord( park, 3000, undefined, ground );

test( 'What is planted grows in its beds, not on its walk', () => {

	const trees = skyTrees( runs, 3000 ), plants = skyPlants( runs, 3000 );
	assert.ok( trees.length > 200 && trees.length < 500, `${ trees.length } trees` );
	assert.ok( plants.length > 6000 && plants.length < 14000, `${ plants.length } plants` );
	assert.ok( skyPlants( runs, 3000, true ).length < plants.length * 0.7, 'fewer on a phone' );
	for ( const [ , e, y, n ] of [ ...trees, ...plants ] ) {

		const at = park.near( e, n, 0.5 );
		assert.ok( at && Math.abs( y - at.h ) < 0.5, 'on it' );
		const { points, line } = park.lines[ at.of ], p = spotAt( park.lines[ at.of ], at.d ), plan = across( line, at.d, p.half, p.walk );
		// (Where one sort of planting gives way to the next, its planks end in points among the plants.)
		if ( ! plan.lift && ! line.zones.some( ( [ to ] ) => Math.abs( to - at.d ) < 3.2 ) ) assert.ok( at.s > p.walk + plan.hi * 0.3 - 0.4 || at.s < p.walk + plan.lo * 0.3 + 0.4, `on the walk at ${ at.d } of ${ points.length }` );

	}
	const folk = skyFolk( runs, 3000 );
	assert.ok( folk.length > 150 && folk.length < 400, `${ folk.length } people` );
	for ( const [ e, n, , high ] of folk ) {

		const at = park.near( e, n ), { line, points } = park.lines[ at.of ], p = spotAt( { points }, at.d ), plan = across( line, at.d, p.half, p.walk );
		assert.ok( Math.abs( high - at.h - plan.lift ) < 0.4, `at ${ at.d }` );
		if ( ! line.zones.some( ( [ to ] ) => Math.abs( to - at.d ) < 3.2 ) ) assert.ok( at.s < p.walk + plan.hi * 0.3 + 0.3 && at.s > p.walk + plan.lo * 0.3 - 0.3, `on its walk at ${ at.d }` );

	}
	const beneath = underPark( runs ), p = spotAt( main, 700 );
	assert.ok( beneath( p.e, p.n ) && ! beneath( p.e + 60, p.n ) );
	assert.ok( ! underPark( undefined )( 0, 0 ) );
	for ( const [ , zone ] of [ ...main.line.zones, ...spur.line.zones ] ) assert.ok( ZONES[ zone ], zone );

} );

test( 'It is drawn: whole numbers of triangles, its walk facing up, nothing past what a phone can hold', () => {

	const group = buildSkyParks( runs, { at: ground, half: 3000 } );
	let triangles = 0, bytes = 0;
	group.traverse( ( { geometry: g, name } ) => {

		if ( ! g ) return;
		triangles += ( g.index?.count ?? g.attributes.position.count ) / 3;
		bytes += ( g.index?.array.byteLength ?? 0 ) + Object.values( g.attributes ).reduce( ( sum, a ) => sum + a.array.byteLength, 0 );
		const v = g.attributes.position.array;
		assert.ok( v.every( Number.isFinite ), name );
		if ( ! /walk$/.test( name ) ) return;
		for ( let i = 0; i < g.index.count; i += 3 ) {

			const [ a, b, c ] = [ 0, 1, 2 ].map( k => g.index.array[ i + k ] * 3 );
			const up = ( v[ b + 2 ] - v[ a + 2 ] ) * ( v[ c ] - v[ a ] ) - ( v[ b ] - v[ a ] ) * ( v[ c + 2 ] - v[ a + 2 ] );
			assert.ok( up > - 1e-4, 'a plank facing down' );

		}

	} );
	assert.ok( Number.isInteger( triangles ) && triangles > 60000 && triangles < 150000, `${ triangles } triangles` );
	assert.ok( bytes < 9e6, `${ bytes } bytes` );

} );
