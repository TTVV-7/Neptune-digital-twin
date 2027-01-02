// Oil wells, off the open map's oil fields and well sites (its industrial land): where each pumping jack stands, which way it looks, and
// which have tanks beside them; wells.js draws them. Plain sums.
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ a, b ] = ring[ i ], [ c, d ] = ring[ j ]; if ( b > y !== d > y && x < ( c - a ) * ( y - b ) / ( d - b ) + a ) hit = ! hit; } return hit; };
const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };

// How far apart they stand over a field and on one site (m), and how big a piece of ground is a site, not a field (m2).
const FIELD = 105, SITE = 24, BIG = 45000;
export const JACK = 0, TANKS = 1;

/** Whether the map's land use is an oil field or a well's site: 'field', 'site', or null (a refinery, a gas plant, a water well). */
export function oilOf( p ) {

	const tags = `${ p.source_tags ?? '' }`.replace( /\\/g, '' ), name = p[ '@name' ] ?? '', works = /"industrial":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '';
	if ( /refinery|depot|terminal|gas (plant|works|storage)|tank farm|offshore/i.test( name ) || /"substance":"(gas|water|natural_gas)"/.test( tags ) ) return null;
	if ( /\boil ?fields?\b/i.test( name ) || /^(oil_?field|oil|petroleum)$/.test( works ) ) return 'field';
	return /^(well_?site|oil_well|well_cluster|well_pad|wellpad)$/.test( works ) ? 'site' : null;

}

/**
 * @param lands [ { ring: [ [ x, y ] ] (m), kind: oilOf()'s } ]
 * @param free( x, y, room ) whether a spot and so much round it is off the streets, the houses and the water
 * @returns [ [ x, y (dm), heading (hundredths of a radian, from north), JACK or TANKS, pick (0 to 99) ] ]
 */
export function planWells( lands, { free = () => true, half = Infinity, most = 260 } = {} ) {

	const out = [], near = ( x, y, r ) => out.some( q => Math.hypot( q[ 0 ] / 10 - x, q[ 1 ] / 10 - y ) < r );
	const put = ( x, y, turn, what, room ) => {

		if ( out.length >= most || Math.abs( x ) > half || Math.abs( y ) > half || ! free( x, y, room ) ) return false;
		out.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( turn * 100 ), what, Math.floor( hash( x, y ) * 100 ) ] );
		return true;

	};
	for ( const { ring, kind } of [ ...lands ].sort( ( a, b ) => areaOf( a.ring ) - areaOf( b.ring ) ) ) {

		const area = areaOf( ring ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), [ x0, x1, y0, y1 ] = [ Math.min( ...xs ), Math.max( ...xs ), Math.min( ...ys ), Math.max( ...ys ) ];
		if ( area < 250 ) continue;
		const pad = kind === 'site' || area < BIG, fits = ( x, y, r ) => [ [ 0, 0 ], [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].every( ( [ a, b ] ) => inside( ring, x + a, y + b ) );
		if ( pad ) {

			// (A site's jacks are in a row along its longest side, all one way; its tanks at the far end of a big one.)
			let long = 0, ux = 1, uy = 0;
			ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); if ( l > long ) { long = l; ux = ( b[ 0 ] - a[ 0 ] ) / l; uy = ( b[ 1 ] - a[ 1 ] ) / l; } } );
			const mx = ( x0 + x1 ) / 2, my = ( y0 + y1 ) / 2, many = Math.max( 1, Math.min( 6, Math.round( area / 4500 ) ) ), turn = Math.atan2( - uy, ux ) + ( hash( mx, my ) < 0.5 ? Math.PI : 0 ), side = hash( my, mx ) < 0.5 ? 1 : - 1;
			const row = Math.min( SITE, long * 0.7 / many );
			if ( near( mx, my, 20 ) ) continue;
			for ( let k = 0; k < many; k ++ ) { const at = ( k - ( many - 1 ) / 2 ) * ( many > 1 ? Math.max( 11, row ) : 0 ), x = mx + ux * at, y = my + uy * at; if ( fits( x, y, 5 ) && ! near( x, y, 10 ) ) put( x, y, turn, JACK, 8 ); }
			if ( area > 2600 ) for ( const [ a, s ] of [ [ long * 0.3, side * 17 ], [ - long * 0.3, side * 17 ], [ long * 0.3, - side * 17 ], [ - long * 0.3, - side * 17 ] ] ) { const x = mx + ux * a - uy * s, y = my + uy * a + ux * s; if ( fits( x, y, 8 ) && ! near( x, y, 15 ) && put( x, y, Math.atan2( ux, uy ), TANKS, 10 ) ) break; }
			continue;

		}

		// (A field's are scattered a hundred metres apart, each its own way; one in nine has the tanks for those round it.)
		const reach = Math.min( half, 1e5 );
		for ( let i = Math.floor( Math.max( x0, - reach ) / FIELD ); i * FIELD < Math.min( x1, reach ); i ++ ) for ( let j = Math.floor( Math.max( y0, - reach ) / FIELD ); j * FIELD < Math.min( y1, reach ); j ++ ) for ( let k = 0; k < 3; k ++ ) {

			const x = ( i + 0.15 + 0.7 * hash( i + k * 31, j ) ) * FIELD, y = ( j + 0.15 + 0.7 * hash( j, i + k * 17 ) ) * FIELD, tanks = ( i * 7 + j * 5 + 900000 ) % 9 === 0;
			if ( inside( ring, x, y ) && ! near( x, y, 32 ) && put( x, y, Math.floor( hash( x, y + 3 ) * 8 ) * Math.PI / 4 + 0.2 * hash( y, x ), tanks ? TANKS : JACK, tanks ? 12 : 9 ) ) break;

		}

	}
	return out;

}

/** Whether a spot's among a jack's or the tanks' things: ( e, n ) => bool, or null for a place with none. */
export function wellTest( list ) {

	return list?.length ? ( e, n ) => list.some( ( [ x, y, , what ] ) => Math.hypot( x / 10 - e, y / 10 - n ) < ( what === TANKS ? 11 : 7.5 ) ) : null;

}
