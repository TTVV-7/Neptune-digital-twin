import { Color, ShapeUtils, Vector2 } from 'three';
import { pullIn } from './regions.js';
import { PLAIN } from './walls.js';

// Fountains and formal pools: the small waters the map has on a city's squares and in its gardens (Rome alone has hundreds). The ground's
// grid is 10 m, so painted on it they're a blue patch, or nothing. Here each is what it is: a stone rim round its own outline, water in it,
// and by its size something in the middle: bowls one over another, a figure on a plinth, an obelisk on rocks, jets.
//   basinOf       place.js: whether a water on the map is one, and its outline ([ e, n ] in m), round ones made round again
//   raiseBasins   build.js: their stone, into the walls' plain mesh
//   basinWaters   shore.js: their water's triangles, with the ponds'

const PALE = new Color( '#cfc7b6' ), WORN = new Color( '#b3aa98' ), FIGURE = new Color( '#d9d3c6' ), ROCK = new Color( '#a89d88' ), BRONZE = new Color( '#4c5a4e' ), SPRAY = new Color( '#e6f2f6' ), GRANITE = new Color( '#a98672' );
const TAU = Math.PI * 2;
const NATURAL = /^(pond|lake|river|stream|canal|swimming_pool|wastewater|salt_pool|oxbow|lagoon|dock|moat|water_storage)$/;

function measure( ring ) {

	let area = 0, cx = 0, cy = 0;
	for ( let i = 0; i < ring.length; i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ ( i + 1 ) % ring.length ], k = ax * by - bx * ay;
		area += k / 2; cx += ( ax + bx ) * k / 6; cy += ( ay + by ) * k / 6;

	}
	const at = area ? [ cx / area, cy / area ] : ring[ 0 ];
	// (How far the nearest edge is from its middle, and the furthest corner.)
	let near = Infinity, far = 0;
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
		const t = Math.max( 0, Math.min( 1, ( ( at[ 0 ] - a[ 0 ] ) * dx + ( at[ 1 ] - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		near = Math.min( near, Math.hypot( a[ 0 ] + dx * t - at[ 0 ], a[ 1 ] + dy * t - at[ 1 ] ) );
		far = Math.max( far, Math.hypot( a[ 0 ] - at[ 0 ], a[ 1 ] - at[ 1 ] ) );

	}
	return { area: Math.abs( area ), at, near: holds( ring, ...at ) ? near : 0, far };

}

const holds = ( ring, x, y ) => {

	let inside = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ];
		if ( ( ay > y ) !== ( by > y ) && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) inside = ! inside;

	}
	return inside;

};

/** A water's outline as a basin's, or null. `kind`: the map's word for it; `paved`: whether the ground round it is a square's, not a park's. */
export function basinOf( points, { kind = '', paved = false } = {} ) {

	const ring = points.filter( ( q, i ) => { const p = points[ ( i + points.length - 1 ) % points.length ]; return Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) > 0.15; } );
	if ( ring.length < 3 || NATURAL.test( kind ) && ! ( paved && kind === 'pond' ) ) return null;
	const { area, at, near, far } = measure( ring );
	if ( area < 3 || area > ( paved ? 3200 : 3600 ) ) return null;
	// (What nobody said the kind of, in a park, is a pond unless it's laid out with a compass or a ruler.)
	const round = near > 0 && ( area < 45 && ring.length < 7 || ring.length > 4 && far / near < 1.32 );
	if ( ! paved && ! /^(basin|fountain|reflecting_pool|reservoir)$/.test( kind ) && ! round && ( ring.length > 8 || area > 1500 ) ) return null;
	if ( ! round ) return ring;
	const r = Math.sqrt( area / Math.PI ), n = r < 4 ? 14 : r < 9 ? 22 : 32;
	return Array.from( { length: n }, ( _, i ) => [ at[ 0 ] + Math.cos( i / n * TAU ) * r, at[ 1 ] + Math.sin( i / n * TAU ) * r ] );

}

// How high its rim is, and its water.
function levels( ring, at ) {

	const ground = ring.map( ( [ e, n ] ) => at( e, n ) ), low = Math.min( ...ground ), high = Math.max( ...ground );
	const { area } = measure( ring ), top = high + ( area < 20 ? 0.62 : area < 500 ? 0.52 : 0.4 );
	return { low, top, water: top - 0.13, wide: area < 20 ? 0.24 : area < 80 ? 0.36 : 0.52 };

}

export function basinWaters( basins, at ) {

	const position = [];
	for ( const flat of basins ) {

		const ring = unflat( flat ), { water, wide } = levels( ring, at ), p = pullIn( ring, wide * 0.6 ) ?? ring, points = p.map( q => new Vector2( ...q ) );
		for ( const triangle of ShapeUtils.triangulateShape( points, [] ) ) for ( const i of ShapeUtils.area( points ) > 0 ? triangle : [ ...triangle ].reverse() ) position.push( - points[ i ].x, water, points[ i ].y );

	}
	return position;

}

const unflat = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 100, flat[ i * 2 + 1 ] / 100 ] );

/** Their stone and what stands in them. plain: build.js's Walls. */
export function raiseBasins( plain, basins, at, region = null ) {

	const put = ( e, n, y ) => [ - e, y, n ];
	// A profile [ r, y ] turned about an upright axis, in `sides` flats.
	const turned = ( e, n, y, profile, sides, colour, turn = 0, squash = 1 ) => {

		const spot = ( i, [ r, h ] ) => put( e + Math.cos( turn + i / sides * TAU ) * r, n + Math.sin( turn + i / sides * TAU ) * r * squash, y + h );
		for ( let k = 0; k + 1 < profile.length; k ++ ) for ( let i = 0; i < sides; i ++ ) {

			const a = profile[ k ], b = profile[ k + 1 ];
			if ( b[ 0 ] < 0.005 ) plain.tri( spot( i, a ), spot( i + 1, a ), spot( i, b ), [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ], PLAIN, colour );
			else plain.slab( spot( i, a ), spot( i + 1, a ), spot( i + 1, b ), spot( i, b ), colour );

		}

	};
	const jet = ( e, n, y, high, r = 0.07 ) => turned( e, n, y, [ [ r, 0 ], [ r * 1.5, high * 0.7 ], [ r * 2.4, high * 0.86 ], [ 0, high ] ], 5, SPRAY );
	// A bowl on a stem, brimming.
	const bowl = ( e, n, y, r, high, colour ) => {

		turned( e, n, y, [ [ r * 0.34, 0 ], [ r * 0.22, high * 0.2 ], [ r * 0.16, high * 0.62 ], [ r * 0.5, high * 0.76 ], [ r, high * 0.96 ], [ r, high ], [ r * 0.92, high ] ], 12, colour );
		turned( e, n, y + high - 0.03, [ [ r * 0.92, 0 ], [ 0, 0.01 ] ], 12, SPRAY );

	};
	// Somebody in a long robe, one arm up.
	const figure = ( e, n, y, s, colour, turn ) => {

		turned( e, n, y, [ [ 0.36, 0 ], [ 0.3, 0.6 ], [ 0.2, 1.05 ], [ 0.27, 1.4 ], [ 0.22, 1.58 ], [ 0.07, 1.66 ], [ 0.13, 1.78 ], [ 0.12, 1.92 ], [ 0, 2.02 ] ].map( ( [ r, h ] ) => [ r * s, h * s ] ), 8, colour, turn, 0.8 );
		const c = Math.cos( turn ), d = Math.sin( turn ), q = ( u, v, h ) => put( e + ( c * u - d * v ) * s, n + ( d * u + c * v ) * s, y + h * s );
		for ( const v of [ - 0.06, 0.06 ] ) plain.slab( q( 0.18, v, 1.36 ), q( 0.26, v, 1.5 ), q( 0.62, v, 2.0 ), q( 0.54, v, 2.02 ), colour );

	};
	const plinth = ( e, n, y, w, high, colour, turn ) => turned( e, n, y, [ [ w * 1.2, 0 ], [ w * 1.2, high * 0.16 ], [ w, high * 0.2 ], [ w, high * 0.84 ], [ w * 1.14, high * 0.9 ], [ w * 1.14, high ], [ 0, high ] ], 4, colour, turn );

	for ( const flat of basins ) {

		const ring = unflat( flat ), { area, at: [ e, n ], near, far } = measure( ring ), { low, top, water, wide } = levels( ring, at );
		const inner = pullIn( ring, wide ), brim = pullIn( ring, - 0.06 ) ?? ring, m = ring.length, seed = Math.abs( Math.round( e * 7.3 ) * 31 + Math.round( n * 5.9 ) );
		for ( let i = 0; i < m; i ++ ) {

			const j = ( i + 1 ) % m, a = ring[ i ], b = ring[ j ], c = brim[ i ], d = brim[ j ];
			plain.slab( put( ...a, low - 0.6 ), put( ...b, low - 0.6 ), put( ...b, top - 0.12 ), put( ...a, top - 0.12 ), WORN );
			plain.slab( put( ...c, top - 0.13 ), put( ...d, top - 0.13 ), put( ...d, top ), put( ...c, top ), PALE );
			if ( ! inner ) continue;
			plain.slab( put( ...c, top ), put( ...d, top ), put( ...inner[ j ], top ), put( ...inner[ i ], top ), PALE );
			plain.slab( put( ...inner[ i ], water - 0.3 ), put( ...inner[ j ], water - 0.3 ), put( ...inner[ j ], top ), put( ...inner[ i ], top ), WORN );

		}

		const r = near - wide;
		if ( r < 0.45 ) continue;
		// A long pool: a row of jets down it.
		let axis = 0;
		for ( let i = 0, best = 0; i < m; i ++ ) { const a = ring[ i ], b = ring[ ( i + 1 ) % m ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); if ( l > best ) { best = l; axis = Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ); } }
		if ( far / near > 2.1 ) {

			const reach = far - near * 1.1, step = Math.max( 2.6, near * 1.1 ), k = Math.max( 1, Math.floor( reach / step ) );
			for ( let i = - k; i <= k; i ++ ) jet( e + Math.cos( axis ) * i * reach / k, n + Math.sin( axis ) * i * reach / k, water, Math.min( 2.6, 0.8 + near * 0.3 ) );
			continue;

		}
		const ringOf = ( count, far_, high ) => { for ( let i = 0; i < count; i ++ ) jet( e + Math.cos( i / count * TAU ) * far_, n + Math.sin( i / count * TAU ) * far_, water, high, 0.05 ); };
		if ( r < 1.3 ) { turned( e, n, water - 0.3, [ [ 0.2, 0 ], [ 0.13, 0.3 ], [ 0.12, 1.1 ], [ 0.24, 1.2 ], [ 0.24, 1.3 ], [ 0, 1.34 ] ].map( ( [ w, h ] ) => [ w * Math.max( 0.7, r ), h ] ), 8, PALE ); jet( e, n, water + 1, 0.55, 0.035 ); continue; }
		if ( region === 'rome' && area > 195 && area < 260 ) {

			// (The Four Rivers' kind: an obelisk on a rock with the sea running out from under it, a river god at each corner.)
			turned( e, n, water - 0.4, [ [ r * 0.62, 0 ], [ r * 0.56, 1.1 ], [ r * 0.4, 2.4 ], [ r * 0.3, 3.9 ], [ r * 0.27, 4.2 ] ], 7, ROCK, 0.4 );
			for ( let i = 0; i < 4; i ++ ) { const a = axis + ( i + 0.5 ) * TAU / 4; figure( e + Math.cos( a ) * r * 0.47, n + Math.sin( a ) * r * 0.47, water + 1.1, 1.5, FIGURE, a ); }
			plinth( e, n, water + 3.7, 1.5, 2.8, GRANITE, axis + TAU / 8 );
			turned( e, n, water + 6.5, [ [ 1.05, 0 ], [ 0.72, 15 ], [ 0, 16.4 ] ], 4, GRANITE, axis + TAU / 8 );
			turned( e, n, water + 22.7, [ [ 0.1, 0 ], [ 0.3, 0.5 ], [ 0, 1.2 ] ], 6, BRONZE );
			continue;

		}
		if ( r > 7.5 ) {

			jet( e, n, water, Math.min( 11, r * 0.8 ), 0.13 );
			ringOf( 10, Math.min( r * 0.3, 4 ), Math.min( 4, r * 0.3 ) );
			continue;

		}
		const s = Math.min( 1.25, r / 3.2 ), turn = axis + TAU / 8;
		if ( seed % 3 === 0 ) {

			plinth( e, n, water - 0.3, 0.95 * s, 2.1 * s + 0.3, PALE, turn );
			figure( e, n, water + 2.1 * s, 1.15 * s, seed % 2 ? FIGURE : BRONZE, seed % 7 );
			ringOf( 6, r * 0.62, 0.7 * s );

		} else {

			bowl( e, n, water - 0.3, 1.55 * s, 1.5 * s + 0.3, PALE );
			bowl( e, n, water + 1.5 * s - 0.04, 0.85 * s, 1.15 * s, PALE );
			jet( e, n, water + 2.6 * s, 0.9 * s, 0.05 );
			if ( r > 3 ) ringOf( 8, r * 0.7, 0.9 );

		}

	}

}
