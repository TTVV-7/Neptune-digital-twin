// Where a ride can be put down on a street: with no building over any of it. Some streets run under one
// (an arcade, a lane beneath a block, a square's colonnade), and a ride is put on the topmost thing at
// its spot, which there is the roof; a lane along a wall can have it half on.

// How much has to be open (m): from behind its middle to ahead of it (room to set off), and to each side.
const BEHIND = 4, AHEAD = 12, SIDE = 1.4;

// inBuilding: ( east, north ) => whether a spot's in a building. Answers ( [ east, north ], heading in
// degrees from north ) => whether a ride there would be clear of them all.
export function roomFor( inBuilding ) {

	return ( [ east, north ], heading ) => {

		const ux = Math.sin( heading * Math.PI / 180 ), uy = Math.cos( heading * Math.PI / 180 );
		for ( let along = - BEHIND; along <= AHEAD; along += 2 ) for ( const side of [ 0, - SIDE, SIDE ] ) {

			if ( inBuilding( east + ux * along + uy * side, north + uy * along - ux * side ) ) return false;

		}

		return true;

	};

}

// The best of the spots a drive could start at ([ { d, at, heading } ], sorted here by `d`, the least
// first) with room for a ride among a city record's buildings ([ ring in 0.1 m, ... ]); the best of
// them all if none of the nearest few hundred has, null if there are none.
export function openStart( spots, buildings ) {

	const boxes = buildings.map( ( [ ring ] ) => {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i < ring.length; i += 2 ) {

			x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] );
			y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] );

		}

		return { ring, x0, y0, x1, y1 };

	} );
	const clear = roomFor( ( east, north ) => {

		const x = east * 10, y = north * 10;
		return boxes.some( b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && inRing( b.ring, x, y ) );

	} );
	spots.sort( ( a, b ) => a.d - b.d );
	return spots.slice( 0, 400 ).find( spot => clear( spot.at, spot.heading ) ) ?? spots[ 0 ] ?? null;

}

function inRing( ring, x, y ) {

	let is = false;
	for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) {

		const xi = ring[ i ], yi = ring[ i + 1 ], xj = ring[ j ], yj = ring[ j + 1 ];
		if ( ( yi > y ) !== ( yj > y ) && x < ( xj - xi ) * ( y - yi ) / ( yj - yi ) + xi ) is = ! is;

	}

	return is;

}
