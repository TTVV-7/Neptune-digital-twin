import { box } from '../shape.mjs';

// The Spiral (66 Hudson Boulevard): a dark blue glass tower that draws in as it rises, its setbacks a
// stair of planted terraces winding round it from the street to the top, three times round.
const glass = { style: 'glass_fins', wall: '#5f6b75', glass: 'grey', floor: 4.1, bay: 3 }, green = { finish: 'stone', wall: '#5c7340' };
const X = 28.1, Z = 51.2, DX = 0.9, DZ = 8.2, FLOOR = 4.1, TURN = 24, FIRST = 18, TOP = 74;
const pieces = [ { ring: box( - X, - Z, X, Z ), y: [ 0, FIRST * FLOOR - 0.5 ], ...glass } ];
for ( let turn = 0; turn < 3; turn ++ ) {

	const x = X - turn * DX, z = Z - turn * DZ, xi = x - DX, zi = z - DZ;
	// (Clockwise as it climbs: the east side from north to south, the south side, the west, the north.)
	const sides = [
		[ 3, k => box( x - 2 * x * ( k + 1 ) / 3, zi, x - 2 * x * k / 3, z ) ],
		[ 5, k => box( - x, zi - 2 * zi * ( k + 1 ) / 5, - xi, zi - 2 * zi * k / 5 ) ],
		[ 3, k => box( - x + 2 * x * k / 3, - z, - x + 2 * x * ( k + 1 ) / 3, - zi ) ],
		[ 5, k => box( xi, - zi + 2 * zi * k / 5, x, - zi + 2 * zi * ( k + 1 ) / 5 ) ],
	];
	let step = 0;
	for ( const [ n, part ] of sides ) for ( let i = 0; i < n; i ++, step ++ ) {

		const r = part( i );
		const up = Math.min( TOP, FIRST + turn * TURN + Math.round( ( step + 1 ) * TURN / 16 ) ), top = up * FLOOR;
		pieces.push( { ring: r, y: [ FIRST * FLOOR - 0.5, top ], ...glass } );
		if ( up < TOP ) pieces.push( { ring: r, y: [ top, top + 1.4 ], ...green } );

	}

}

const cx = X - 3 * DX, cz = Z - 3 * DZ;
pieces.push( { ring: box( - cx, - cz, cx, cz ), y: [ FIRST * FLOOR - 0.5, TOP * FLOOR ], ...glass }, { ring: box( - cx + 2, - cz - 5, cx - 2, cz - 3 ), y: [ TOP * FLOOR, 317.3 ], ...glass, floor: 7, glass: 'smoke' } );
export default { id: 'the-spiral', at: [ 40.755248, - 73.99958 ], heading: 29.9, pieces };
