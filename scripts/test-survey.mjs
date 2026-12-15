// npm run test:survey: survey grids (src/survey.js) against PROJ's numbers (pyproj, EPSG codes).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gridOf, gridText, latLonToSite, mtmProjection, mtmZone, normaliseSurvey, siteToLatLon, tmForward, tmInverse, utmProjection, utmZone } from '../src/survey.js';

const close = ( a, b, tol, what ) => assert.ok( Math.abs( a - b ) < tol, `${ what }: ${ a } is not ${ b }` );
const NEPTUNE = { lat: 49.3054, lon: - 123.0491 };

test( 'UTM and MTM as PROJ has them, to the millimetre', () => {

	const [ e, n ] = tmForward( 49.3054, - 123.0491, utmProjection( 10 ) );
	close( e, 496430.7106, 0.001, 'UTM 10N E' );
	close( n, 5461407.7121, 0.001, 'UTM 10N N' );
	const [ me, mn ] = tmForward( 45.5017, - 73.5673, mtmProjection( 8 ) );
	close( me, 299540.6466, 0.001, 'MTM 8 E' );
	close( mn, 5040199.7831, 0.001, 'MTM 8 N' );
	const [ se, sn ] = tmForward( - 33.45, - 70.65, utmProjection( 19, true ) );
	close( se, 346642.6950, 0.001, 'UTM 19S E' );
	close( sn, 6297606.8325, 0.001, 'UTM 19S N' );
	const [ lat, lon ] = tmInverse( e, n, utmProjection( 10 ) );
	close( lat, 49.3054, 1e-8, 'lat back' );
	close( lon, - 123.0491, 1e-8, 'lon back' );

} );

test( 'zones', () => {

	assert.equal( utmZone( - 123.05 ), 10 );
	assert.equal( utmZone( 2.35 ), 31 );
	assert.equal( mtmZone( - 73.57 ), 8 );
	assert.equal( mtmZone( - 79.4 ), 10 );
	assert.equal( mtmZone( - 123 ), null );

} );

test( 'the site\'s plane: a point 500 m east and 300 m north, on UTM', () => {

	const [ lat, lon ] = siteToLatLon( NEPTUNE, 500, 300 );
	close( lat, 49.30809725690408, 1e-9, 'lat' );
	close( lon, - 123.0422242561966, 1e-9, 'lon' );
	const [ e, n ] = latLonToSite( NEPTUNE, lat, lon );
	close( e, 500, 1e-4, 'east back' );
	close( n, 300, 1e-4, 'north back' );
	const grid = gridOf( { kind: 'utm' }, NEPTUNE );
	assert.equal( grid.short, 'UTM zone 10N' );
	const [ E, N ] = grid.at( 500, 300 );
	close( E, 496930.7055, 0.002, 'E' );
	close( N, 5461707.2673, 0.002, 'N' );
	const [ eb, nb ] = grid.from( E, N );
	close( eb, 500, 0.001, 'from E' );
	close( nb, 300, 0.001, 'from N' );
	// West of the central meridian, grid north is west of true north; the scale is under 1.
	assert.ok( grid.convergence < 0 && grid.convergence > - 0.1, String( grid.convergence ) );
	assert.ok( grid.scale > 0.9996 && grid.scale < 0.99962, String( grid.scale ) );

} );

test( 'tied to a control point, and a site grid', () => {

	const tied = gridOf( { kind: 'utm', at: [ 496432, 5461406 ] }, NEPTUNE );
	const [ E, N ] = tied.at( 0, 0 );
	close( E, 496432, 1e-6, 'tied E' );
	close( N, 5461406, 1e-6, 'tied N' );
	const site = gridOf( { kind: 'site', at: [ 2757, 6409 ], rotation: 90 }, null );
	// Grid north east of true north by 90°: a point due east is grid north of the origin.
	const [ ge, gn ] = site.at( 10, 0 );
	close( ge, 2757, 1e-9, 'grid E' );
	close( gn, 6419, 1e-9, 'grid N' );
	const [ e, n ] = site.from( ge, gn );
	close( e, 10, 1e-9, 'back e' );
	close( n, 0, 1e-9, 'back n' );
	assert.equal( gridOf( { kind: 'utm' }, null ), null );
	assert.equal( normaliseSurvey( { kind: 'nope' } ), null );
	assert.deepEqual( normaliseSurvey( { kind: 'mtm', zone: '8', at: [ 1, 2 ] } ), { kind: 'mtm', zone: 8, at: [ 1, 2 ] } );
	assert.equal( gridText( [ 496430.7106, 5461407.7121 ] ), 'E 496 430.711  N 5 461 407.712' );

} );
