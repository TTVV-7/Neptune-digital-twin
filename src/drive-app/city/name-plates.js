// A street's name on the walls at its corners, as the cities of Europe have it: where on the wall each goes. What the plates
// look like is their city's own kit's (london-kit.js, paris-kit.js, rome-kit.js); which part of the city a spot's in, by the
// nearest of a list of them: [ lat, lon, name ].

export function partsOf( city, parts, most = 0.03 ) {

	const [ lat, lon ] = city.origin, cos = Math.cos( lat * Math.PI / 180 );
	return ( e, n ) => {

		const a = lat + n / 111320, b = lon + e / ( 111320 * cos );
		let part = '', near = most;
		for ( const [ x, y, name ] of parts ) { const far = Math.hypot( x - a, ( y - b ) * cos ); if ( far < near ) near = far, part = name; }
		return part;

	};

}

/**
 * One corner's plates, one to each of its two streets.
 * @param kind the plate's sort (new-york-kit.js's WORDED); high, shop: how high it's hung, and over a shop's own sign
 * @param done the plates up already (a Set), so that a street's name isn't twice on one wall
 */
export function hangPlates( { corner, sides, share, kind, done, part, named, built, put, shop, high = 2.75, over = 4.7 } ) {

	for ( const [ i, side ] of sides.entries() ) {

		const said = named( side.edge.road );
		if ( ! said || share( i ) ) continue;
		for ( const far of [ 3.2, 5, 7.5, 10 ] ) {

			// (Straight in from the kerb to the first wall, if there's one near.)
			const x = corner.e + side.way[ 0 ] * far, y = corner.n + side.way[ 1 ] * far;
			let d = 0.6;
			while ( d < 6 && ! built( x + side.out[ 0 ] * d, y + side.out[ 1 ] * d, null, 0 ) ) d += 0.2;
			if ( d >= 6 || d < 1 ) continue;
			for ( let k = 0; k < 6; k ++ ) if ( built( x + side.out[ 0 ] * ( d - 0.04 ), y + side.out[ 1 ] * ( d - 0.04 ), null, 0 ) ) d -= 0.04;
			// (Square to it: the wall's as far a step along.)
			if ( [ - 0.7, 0.7 ].some( s => built( x + side.way[ 0 ] * s + side.out[ 0 ] * ( d - 0.12 ), y + side.way[ 1 ] * s + side.out[ 1 ] * ( d - 0.12 ), null, 0 ) || ! built( x + side.way[ 0 ] * s + side.out[ 0 ] * ( d + 0.12 ), y + side.way[ 1 ] * s + side.out[ 1 ] * ( d + 0.12 ), null, 0 ) ) ) continue;
			const e = x + side.out[ 0 ] * ( d - 0.22 ), n = y + side.out[ 1 ] * ( d - 0.22 ), key = `${ said } ${ Math.round( e / 14 ) },${ Math.round( n / 14 ) }`;
			if ( done.has( key ) ) break;
			done.add( key );
			// (Over a shop's own sign and awning, where there's a shop.)
			put( `${ kind }:${ said }:${ part( e, n ) }`, e, n, Math.atan2( - side.out[ 0 ], - side.out[ 1 ] ), 0, { up: shop?.( e, n ) ? over : high, fixed: true } );
			break;

		}

	}

}
