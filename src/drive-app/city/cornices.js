import { FrontCopies, Shape } from './front-kit.js';
import { chance } from './front-walls.js';
import { BAYS } from './walls.js';

// The pressed-tin cornices along the tops of old walk-ups and brownstones: a frieze with panels under the roof's
// edge (build.js's flatTop, which runs all round), and brackets holding it up, a big one between each pair
// of windows and little ones between. On the walls that face a street only, and near by.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 100, CORNICES_TO = TOUCH ? 55 : 110;
// How many lengths of it there are to a bay of a style's wall (its windows stand between the big brackets).
const LENGTHS = { brownstone: 3 };
const LENGTH = 1.8, UP = 3.2;

// One length, as built for a floor UP high: y 0 is the roof's edge, z 0 the wall, a big bracket at its left end.
let kit = null;
function lengthOf( plain ) {

	const s = new Shape(), h = LENGTH / 2, WHITE = 0xffffff, SOFT = 0xd8d8d8, SHADE = 0x9c9c9c;
	// The frieze, a moulding along its foot and one along its head, and a sunk panel.
	s.face( [ [ - h, - 0.66, 0.07 ], [ h, - 0.66, 0.07 ], [ h, 0, 0.07 ], [ - h, 0, 0.07 ] ], [ SOFT, SHADE ] );
	s.block( - h, h, - 0.7, - 0.62, 0, 0.13, WHITE, { sides: 'fbt' } );
	if ( ! plain ) {

		s.face( [ [ - h + 0.3, - 0.56, 0.085 ], [ h - 0.3, - 0.56, 0.085 ], [ h - 0.3, - 0.36, 0.085 ], [ - h + 0.3, - 0.36, 0.085 ] ], SHADE );
		s.face( [ [ - h + 0.34, - 0.54, 0.09 ], [ h - 0.34, - 0.54, 0.09 ], [ h - 0.34, - 0.4, 0.09 ], [ - h + 0.34, - 0.4, 0.09 ] ], WHITE );

	}
	// A bracket: its sides, and the curve of its front, from the soffit in and down to the wall.
	const bracket = ( x, w, curve ) => {

		for ( const k of [ - 1, 1 ] ) for ( let i = 0; i + 1 < curve.length; i ++ ) {

			const [ z0, y0 ] = curve[ i ], [ z1, y1 ] = curve[ i + 1 ];
			s.face( [ [ x + k * w, y0, 0.05 ], [ x + k * w, y0, z0 ], [ x + k * w, y1, z1 ], [ x + k * w, y1, 0.05 ] ], SOFT );

		}
		for ( let i = 0; i + 1 < curve.length; i ++ ) { const [ z0, y0 ] = curve[ i ], [ z1, y1 ] = curve[ i + 1 ]; s.face( [ [ x - w, y1, z1 ], [ x + w, y1, z1 ], [ x + w, y0, z0 ], [ x - w, y0, z0 ] ], i ? WHITE : [ SOFT, WHITE ] ); }

	};
	bracket( - h, 0.1, plain ? [ [ 0.54, - 0.2 ], [ 0.46, - 0.5 ], [ 0.14, - 0.95 ] ] : [ [ 0.55, - 0.2 ], [ 0.5, - 0.46 ], [ 0.24, - 0.66 ], [ 0.2, - 0.84 ], [ 0.08, - 0.98 ] ] );
	for ( const x of plain ? [ 0 ] : [ - h / 2, 0, h / 2 ] ) bracket( x, 0.05, [ [ 0.46, - 0.2 ], [ 0.12, - 0.4 ] ] );
	return s.geometry();

}

/**
 * The cornices of a square's houses, a part at a time (slices.js).
 * @param wallsOf( f ) a building's walls that face a street (front-walls.js's streetWalls)
 */
export function* corniceParts( footprints, { wallsOf, group, cells } ) {

	kit ??= { fine: lengthOf( TOUCH ), plain: lengthOf( true ) };
	const copies = new FrontCopies( kit.fine, { plain: kit.plain, near: 45, size: CELL } );
	let k = 0, metres = 0;
	for ( const f of footprints ) {

		const front = f.front;
		if ( ! front?.cornice ) continue;
		if ( ++ k % 40 === 0 ) yield;
		// (Some lost theirs, and have the plain edge.)
		if ( chance( f.p[ 0 ].x, f.p[ 0 ].y, 60 ) > 0.86 ) continue;
		const deep = front.cornice / 0.6, tall = Math.min( 1.15, front.up / UP );
		for ( const { a, long, ux, uy, ox, oy } of wallsOf( f ) ) {

			if ( long < 1.6 ) continue;
			const lengths = Math.max( 1, Math.round( long / ( BAYS[ front.style ] ?? 4.5 ) ) ) * ( LENGTHS[ front.style ] ?? 2 ), each = long / lengths, heading = Math.atan2( ox, oy );
			for ( let i = 0; i < lengths; i ++ ) copies.add( a.x + ux * each * ( i + 0.5 ), f.eave - 0.02, a.y + uy * each * ( i + 0.5 ), heading, 0, each / LENGTH, tall, deep, front.trim );
			metres += long;

		}

	}

	yield* copies.building( group, cells, false, CORNICES_TO );
	return { cornices: Math.round( metres ) };

}
