// The view cube's and the elevations' numbers (view-cube.js, plan-view.js), as plain numbers with
// no three.js and no page, so Node tests can import them. Directions are [ east, north, up ] unit
// vectors; headings are degrees clockwise from north, as everywhere in the editor.
//
// The cube's faces name the views, as AutoCAD's ViewCube does: TOP (plan view), BOTTOM (looking up
// from under the ground), and FRONT, RIGHT, BACK and LEFT, the four elevations. Which way is the
// front is the cube's frame, a heading:
// - The site (heading 0, the default): FRONT looks north, at the site's south elevation, as a
//   drawing set's elevations are named and as Claude's view_site and view_section have north up.
//   RIGHT looks west (the east elevation), BACK south, LEFT east.
// - An item (its own heading, when the cube is set to Item and one thing is selected): FRONT looks
//   at the item's front face, the way it faces, as its P panel and its forms name its faces.

export const FACES = [ 'top', 'front', 'right', 'back', 'left', 'bottom' ];
export const SIDES = [ 'front', 'right', 'back', 'left' ];
export const FACE_NAMES = { top: 'Top', bottom: 'Bottom', front: 'Front', right: 'Right', back: 'Back', left: 'Left' };
// The keys for them (Digit and Numpad alike), clear of every other key in the editor: 1 to 4 round
// the sides, 5 the top, 6 the bottom, 0 home. [ and ] turn an elevation to the next side.
export const FACE_KEYS = { 1: 'front', 2: 'right', 3: 'back', 4: 'left', 5: 'top', 6: 'bottom' };
// How far (degrees) each side's view is turned from the front's, looking from above: clockwise.
const SIDE_TURN = { front: 0, right: 270, back: 180, left: 90 };
const DEG = Math.PI / 180;

const wrap = degrees => ( ( degrees % 360 ) + 360 ) % 360;
const tidy = v => Math.abs( v ) < 1e-12 ? 0 : v;

// The compass point a heading is nearest of eight, as a word ("north-east").
const POINTS = [ 'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west' ];
export function headingWords( heading ) {

	return POINTS[ Math.round( wrap( heading ) / 45 ) % 8 ];

}

// The heading a side's view looks along, the front being `front` (the frame's heading: 0 for the
// site). Null for the top and the bottom.
export function lookHeading( face, front = 0 ) {

	return Object.hasOwn( SIDE_TURN, face ) ? wrap( front + SIDE_TURN[ face ] ) : null;

}

// The elevation a side's view shows, by the compass: looking north is the south elevation.
export function elevationName( heading ) {

	return `${ headingWords( heading + 180 ) } elevation`;

}

// The side next round from `face`: by +1 the camera goes round to the right (front, right, back,
// left), by -1 to the left. The top and bottom have none.
export function nextSide( face, by ) {

	const i = SIDES.indexOf( face );
	if ( i < 0 ) return null;
	return SIDES[ ( ( i + Math.sign( by ) ) % 4 + 4 ) % 4 ];

}

// The view's axes, [ east, north, up ] each: forward (the way it looks), up the screen and right
// across it. A side looks along `heading`, level; the top looks straight down with north up; the
// bottom straight up, north up the screen and so east on the left, as looking up at a drawing held
// overhead.
export function viewBasis( face, front = 0 ) {

	if ( face === 'top' ) return { forward: [ 0, 0, - 1 ], up: [ 0, 1, 0 ], right: [ 1, 0, 0 ] };
	if ( face === 'bottom' ) return { forward: [ 0, 0, 1 ], up: [ 0, 1, 0 ], right: [ - 1, 0, 0 ] };
	const h = lookHeading( face, front ) * DEG;
	return { forward: [ tidy( Math.sin( h ) ), tidy( Math.cos( h ) ), 0 ], up: [ 0, 0, 1 ], right: [ tidy( Math.cos( h ) ), tidy( - Math.sin( h ) ), 0 ] };

}

export function dot( a, b ) {

	return a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];

}

// A point [ east, north, up ] in a view's own terms: [ across (m along its right), height (m along
// its up), depth (m along the way it looks) ], from the site point. And back.
export function toView( basis, p ) {

	return [ dot( p, basis.right ), dot( p, basis.up ), dot( p, basis.forward ) ];

}

export function fromView( basis, [ a, b, d ] ) {

	return [ 0, 1, 2 ].map( i => tidy( a * basis.right[ i ] + b * basis.up[ i ] + d * basis.forward[ i ] ) );

}

// The cube's frame turned to the site: a direction in the cube's own terms ([ x right of the front,
// y from the front to the back, z up ]) as [ east, north, up ]. The front looks along `front`, so
// the cube's y is that heading and its x a quarter turn clockwise from it.
export function cubeToSite( [ x, y, z ], front = 0 ) {

	const h = front * DEG;
	const back = [ Math.sin( h ), Math.cos( h ) ];
	const right = [ Math.cos( h ), - Math.sin( h ) ];
	return [ tidy( x * right[ 0 ] + y * back[ 0 ] ), tidy( x * right[ 1 ] + y * back[ 1 ] ), z ];

}

export function siteToCube( [ e, n, u ], front = 0 ) {

	const h = front * DEG;
	return [ tidy( e * Math.cos( h ) - n * Math.sin( h ) ), tidy( e * Math.sin( h ) + n * Math.cos( h ) ), u ];

}

// Each face of the cube, in its own terms: its outward normal, and across and down its label as it
// reads (so the words read the right way up from outside, as the view it gives shows the site).
export const CUBE_FACES = {
	top: { normal: [ 0, 0, 1 ], across: [ 1, 0, 0 ], down: [ 0, - 1, 0 ] },
	bottom: { normal: [ 0, 0, - 1 ], across: [ - 1, 0, 0 ], down: [ 0, - 1, 0 ] },
	front: { normal: [ 0, - 1, 0 ], across: [ 1, 0, 0 ], down: [ 0, 0, - 1 ] },
	back: { normal: [ 0, 1, 0 ], across: [ - 1, 0, 0 ], down: [ 0, 0, - 1 ] },
	right: { normal: [ 1, 0, 0 ], across: [ 0, 1, 0 ], down: [ 0, 0, - 1 ] },
	left: { normal: [ - 1, 0, 0 ], across: [ 0, - 1, 0 ], down: [ 0, 0, - 1 ] },
};

// What a cell of a face's 3 by 3 does: column and row -1, 0 or 1 (left to right, top to bottom as
// the face reads). The middle is the face's own view; the rest an edge or a corner, a 3D view from
// that way: { face } or { from: [ x, y, z ] } (the direction from the middle to the camera, in the
// cube's terms, each -1, 0 or 1).
export function cellAction( face, column, row ) {

	if ( column === 0 && row === 0 ) return { face };
	const { normal, across, down } = CUBE_FACES[ face ];
	return { from: [ 0, 1, 2 ].map( i => normal[ i ] + column * across[ i ] + row * down[ i ] ) };

}

// The heading and pitch (degrees) of a camera looking at the middle from `from` ([ east, north,
// up ], any length): heading the way it looks, pitch up from level (negative looking down).
export function lookFrom( from ) {

	const [ e, n, u ] = from;
	const flat = Math.hypot( e, n );
	return { heading: flat < 1e-9 ? 0 : wrap( Math.atan2( - e, - n ) / DEG ), pitch: Math.atan2( - u, flat ) / DEG };

}

// The face a camera looking along `forward` ([ east, north, up ]) is nearest square to, in the
// cube's frame `front`: the cube shows it picked out.
export function nearestFace( forward, front = 0 ) {

	const [ x, y, z ] = siteToCube( forward, front );
	const ax = Math.abs( x ), ay = Math.abs( y ), az = Math.abs( z );
	if ( az >= ax && az >= ay ) return z < 0 ? 'top' : 'bottom';
	if ( ay >= ax ) return y > 0 ? 'front' : 'back';
	return x < 0 ? 'right' : 'left';

}

// An axis of an orthographic view's grid: what the lines along the screen's right (or up) are
// labelled by. dir is the screen's right or up ([ east, north, up ]); el the project's datum (the
// site point's EL) or null. { kind: 'east' | 'north' | 'up' | 'along', sign, offset }: a point p is
// labelled sign * (p . dir) + offset (east, north, a level, or metres along).
export function gridAxis( dir, el = null ) {

	if ( Math.abs( dir[ 2 ] ) > 0.999 ) return { kind: 'up', sign: Math.sign( dir[ 2 ] ), offset: Number.isFinite( el ) ? el : 0, datum: Number.isFinite( el ) };
	if ( Math.abs( dir[ 0 ] ) > 0.999 ) return { kind: 'east', sign: Math.sign( dir[ 0 ] ), offset: 0 };
	if ( Math.abs( dir[ 1 ] ) > 0.999 ) return { kind: 'north', sign: Math.sign( dir[ 1 ] ), offset: 0 };
	return { kind: 'along', sign: 1, offset: 0 };

}

// A grid line's label on an axis: E+20, N-15 (as plan view's), a level (+2.5, or EL 102.5 with a
// datum) or metres along (+20 m).
export function axisLabel( value, axis ) {

	const v = Number( value.toFixed( 3 ) ) || 0;
	const signed = `${ v > 0 ? '+' : '' }${ v }`;
	if ( axis.kind === 'east' ) return `E${ signed }`;
	if ( axis.kind === 'north' ) return `N${ signed }`;
	if ( axis.kind === 'up' ) return axis.datum ? `EL ${ v }` : signed;
	return `${ signed } m`;

}

// Where along a view's axis (m, p . dir) a label value is: the line labelled `value`.
export function axisAt( value, axis ) {

	return ( value - axis.offset ) * axis.sign;

}

// A point's label value on an axis, from where it is along it (m, p . dir).
export function axisValue( along, axis ) {

	return along * axis.sign + axis.offset;

}

// The nearest grid point to [ across, height ] (m along a view's right and up) on a grid `step`
// apart, its lines where the axes' labels are whole steps (a datum's EL, not the site point's
// level, on the up axis).
export function gridSnap( [ a, b ], step, axes ) {

	const snap = ( v, axis ) => axisAt( Math.round( axisValue( v, axis ) / step ) * step, axis );
	return [ snap( a, axes.right ), snap( b, axes.up ) ].map( v => tidy( Number( v.toFixed( 9 ) ) ) );

}

// What's seen in an elevation, as plain rectangles to snap to: a box of eight corners ([ east,
// north, up ] each) seen along `basis`, as its outline on the view (the box round them on the
// screen, the corners [ across, height ] and its depth the middle of theirs). Null for none.
export function viewRect( corners, basis ) {

	if ( ! corners?.length ) return null;
	const seen = corners.map( p => toView( basis, p ) );
	const across = seen.map( p => p[ 0 ] ), height = seen.map( p => p[ 1 ] ), depth = seen.map( p => p[ 2 ] );
	return {
		a0: Math.min( ...across ), a1: Math.max( ...across ),
		b0: Math.min( ...height ), b1: Math.max( ...height ),
		depth: ( Math.min( ...depth ) + Math.max( ...depth ) ) / 2,
		near: Math.min( ...depth ),
		far: Math.max( ...depth ),
	};

}
