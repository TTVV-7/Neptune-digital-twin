// Where a city's ground is known to be flat and the height map isn't. It was measured from above, so a district of towers packed
// close on made ground comes out as a hill of their roofs, 90 m high in Singapore's middle, and nothing of the street is left to
// find among them (regions.js's `even` and `lows` need some). Each: how high the ground is (m), how steeply the land may rise
// from its edge, and its outline ( lat, lon ), out over the water where it meets it.
const FLATS = {
	hongkong: [
		// The island's north shore, below Queen's Road and what follows it.
		[ 4.5, 0.36, [ [ 22.2815, 114.127 ], [ 22.287, 114.137 ], [ 22.2866, 114.1455 ], [ 22.2838, 114.1545 ], [ 22.2805, 114.159 ], [ 22.2775, 114.165 ], [ 22.275, 114.172 ], [ 22.276, 114.18 ], [ 22.277, 114.185 ], [ 22.2815, 114.192 ], [ 22.288, 114.195 ], [ 22.289, 114.205 ], [ 22.285, 114.213 ], [ 22.2825, 114.223 ], [ 22.278, 114.23 ], [ 22.29, 114.235 ], [ 22.305, 114.2 ], [ 22.296, 114.165 ], [ 22.295, 114.125 ] ] ],
		// Kowloon's west side, Tsim Sha Tsui to Lai Chi Kok.
		[ 5, 0.2, [ [ 22.291, 114.15 ], [ 22.2925, 114.18 ], [ 22.305, 114.1935 ], [ 22.31, 114.189 ], [ 22.305, 114.179 ], [ 22.3045, 114.174 ], [ 22.312, 114.1735 ], [ 22.32, 114.1735 ], [ 22.3245, 114.1705 ], [ 22.331, 114.165 ], [ 22.335, 114.159 ], [ 22.34, 114.151 ], [ 22.339, 114.143 ], [ 22.325, 114.14 ], [ 22.31, 114.148 ] ] ],
		// And its east: To Kwa Wan, Kowloon City, San Po Kong, Kwun Tong.
		[ 5, 0.2, [ [ 22.312, 114.187 ], [ 22.32, 114.187 ], [ 22.335, 114.188 ], [ 22.338, 114.198 ], [ 22.329, 114.208 ], [ 22.318, 114.218 ], [ 22.308, 114.223 ], [ 22.302, 114.214 ], [ 22.309, 114.198 ] ] ],
	],
	seoul: [
		// Yeouido, an island of sand in the river.
		[ 10, 0.15, [ [ 37.5335, 126.9165 ], [ 37.5325, 126.9285 ], [ 37.5265, 126.9365 ], [ 37.5185, 126.9405 ], [ 37.5165, 126.934 ], [ 37.5185, 126.922 ], [ 37.525, 126.912 ], [ 37.532, 126.909 ] ] ],
		// Jamsil, the same once.
		[ 11, 0.15, [ [ 37.5195, 127.078 ], [ 37.5205, 127.09 ], [ 37.5265, 127.102 ], [ 37.528, 127.112 ], [ 37.514, 127.112 ], [ 37.505, 127.1 ], [ 37.506, 127.078 ] ] ],
	],
	singapore: [
		// The river's mouth, Marina Bay and the shore east of it, round the foot of Fort Canning.
		[ 3.6, 0.12, [ [ 1.27, 103.844 ], [ 1.276, 103.8425 ], [ 1.2815, 103.843 ], [ 1.287, 103.842 ], [ 1.2895, 103.847 ], [ 1.2945, 103.8498 ], [ 1.2985, 103.85 ], [ 1.301, 103.853 ], [ 1.306, 103.853 ], [ 1.313, 103.857 ], [ 1.315, 103.88 ], [ 1.3, 103.9 ], [ 1.27, 103.875 ], [ 1.262, 103.85 ], [ 1.265, 103.84 ] ] ],
	],
};

// ( lat, lon, h ) => the ground's height there, no higher than its city's flat land lets it be; null for a region with none.
export function flatLand( region ) {

	const flats = FLATS[ region ]?.map( ( [ level, rise, ring ] ) => {

		const [ lat0, lon0 ] = ring[ 0 ], north = 111195, east = north * Math.cos( lat0 * Math.PI / 180 );
		const pts = ring.map( ( [ la, lo ] ) => [ ( lo - lon0 ) * east, ( la - lat0 ) * north ] );
		return { level, rise, lat0, lon0, north, east, pts };

	} );
	if ( ! flats ) return null;
	return ( lat, lon, h ) => {

		for ( const { level, rise, lat0, lon0, north, east, pts } of flats ) {

			if ( h <= level ) return h;
			const x = ( lon - lon0 ) * east, y = ( lat - lat0 ) * north;
			let inside = false, near = Infinity;
			for ( let i = 0, j = pts.length - 1; i < pts.length; j = i ++ ) {

				const [ ax, ay ] = pts[ j ], [ bx, by ] = pts[ i ], dx = bx - ax, dy = by - ay;
				if ( ( ay > y ) !== ( by > y ) && x < ax + ( y - ay ) / dy * dx ) inside = ! inside;
				const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy ) ) );
				near = Math.min( near, Math.hypot( ax + dx * t - x, ay + dy * t - y ) );

			}
			h = Math.min( h, inside ? level : level + near * rise );

		}
		return h;

	};

}
