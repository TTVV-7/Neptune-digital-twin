import {
	BoxGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	Matrix4,
	MeshStandardMaterial,
	Path,
	Quaternion,
	Shape,
	Vector2,
	Vector3,
} from 'three';
import { PAINT } from './shoring-models.js';
import { LUMBER, TIES } from './concrete-sizes.js';

// Formwork members and the concrete at real size, in metres: plywood faces, studs, double walers,
// ties with their cones and wedges, kickers, stakes, spreaders, pipe braces with their foot plates
// and head brackets, aluminium and gang panels, footing side boards, and the pour itself, each added
// to shoring-models.js's Parts so a form's hundreds of studs and ties are a handful of meshes.
// formwork-runs.js places them where a form plan (formwork-design.js) puts them. No DOM.
//
// Positions are in the pour's frame as the plans give them: plan points [ u, v ], heights y. In the
// drawing x = u, z = -v (as a trench's content), y up.

function paint( color, options = {} ) {

	const material = new MeshStandardMaterial( { color, roughness: 0.8, metalness: 0, ...options } );
	// Shared by every copy; models.js leaves shared materials alone when it disposes an item.
	material.userData.shared = true;
	return material;

}

// Paints of the concrete's own, alongside shoring-models.js's: oiled form ply's warm orange, a
// waler's darker lumber, the blue-grey of a gang panel's steel frame, black tie hardware, and fresh
// concrete a shade lighter than the shoring's cast concrete.
export const FORM_PAINT = {
	form: paint( 0xc9813a, { roughness: 0.7 } ),
	formEdge: paint( 0xa8692c, { roughness: 0.75 } ),
	stud: paint( 0xb89463, { roughness: 0.9 } ),
	waler: paint( 0x9a764b, { roughness: 0.9 } ),
	gang: paint( 0x52687c, { metalness: 0.45, roughness: 0.55 } ),
	hardware: paint( 0x2b2d30, { metalness: 0.5, roughness: 0.5 } ),
	cone: paint( 0x3c6fb0, { roughness: 0.6 } ),
	concrete: paint( 0xb5b1a8, { roughness: 0.95 } ),
	patch: paint( 0x8d8a83, { roughness: 0.95 } ),
	brace: paint( 0x3a8a4c, { metalness: 0.5, roughness: 0.45 } ),
};
for ( const [ name, material ] of Object.entries( FORM_PAINT ) ) material.name = `concrete ${ name }`;

const UNIT_BOX = new BoxGeometry( 1, 1, 1 ).toNonIndexed();
const UP = new Vector3( 0, 1, 0 );
const _m = new Matrix4();
const _q = new Quaternion();
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _s = new Vector3();

// A plan direction [ du, dv ] in the drawing.
const flat = ( [ du, dv ] ) => new Vector3( du, 0, - dv );

// A box with its own axes: `length` along `dir` (a plan direction) from `from` (a plan point), `thick`
// along `out` (a plan direction square to it) from `offset` out, and from y0 up to y1. Every plank,
// face and rail below is one of these.
export function plank( parts, material, { from, dir, length, out, offset = 0, thick, y0, y1 } ) {

	_a.copy( flat( dir ) ).multiplyScalar( length );
	_b.set( 0, y1 - y0, 0 );
	_c.copy( flat( out ) ).multiplyScalar( thick );
	_m.makeBasis( _a, _b, _c );
	const mid = [ from[ 0 ] + dir[ 0 ] * length / 2 + out[ 0 ] * ( offset + thick / 2 ), from[ 1 ] + dir[ 1 ] * length / 2 + out[ 1 ] * ( offset + thick / 2 ) ];
	_m.setPosition( mid[ 0 ], ( y0 + y1 ) / 2, - mid[ 1 ] );
	return parts.add( material, UNIT_BOX.clone().applyMatrix4( _m ) );

}

// A round bar or pipe between two drawing points.
export function rod( parts, material, radius, a, b, segments = 8 ) {

	_c.subVectors( b, a );
	const length = _c.length();
	_q.setFromUnitVectors( UP, _c.normalize() );
	_m.compose( _a.addVectors( a, b ).multiplyScalar( 0.5 ), _q, _s.set( radius, length, radius ) );
	return parts.add( material, new CylinderGeometry( 1, 1, 1, segments ).toNonIndexed().applyMatrix4( _m ) );

}

const at3 = ( [ u, v ], y ) => new Vector3( u, y, - v );
const span = m => Math.hypot( m.b[ 0 ] - m.a[ 0 ], m.b[ 1 ] - m.a[ 1 ] );
const unit = m => {

	const length = span( m ) || 1;
	return [ ( m.b[ 0 ] - m.a[ 0 ] ) / length, ( m.b[ 1 ] - m.a[ 1 ] ) / length ];

};

// --- members -------------------------------------------------------------------------------------

// A plywood face from a to b along the concrete, `thick` out from it, y0 to y1; the sheets' joints
// marked every 1.22 m along and 2.44 m up with a darker line on the back.
export function plyFace( parts, m ) {

	const dir = unit( m );
	const length = span( m );
	plank( parts, FORM_PAINT.form, { from: m.a, dir, length, out: m.out, thick: m.thick, y0: m.y0, y1: m.y1 } );
	for ( let s = 1.2192; s < length - 0.05; s += 1.2192 ) plank( parts, FORM_PAINT.formEdge, { from: [ m.a[ 0 ] + dir[ 0 ] * ( s - 0.004 ), m.a[ 1 ] + dir[ 1 ] * ( s - 0.004 ) ], dir, length: 0.008, out: m.out, offset: m.thick, thick: 0.002, y0: m.y0, y1: m.y1 } );

}

// A stud on edge: its 38 mm along the face, its depth out from the ply, standing y0 to y1.
export function stud( parts, m ) {

	const { b, d } = LUMBER[ m.size ];
	plank( parts, FORM_PAINT.stud, { from: [ m.at[ 0 ] - m.dir[ 0 ] * b / 2, m.at[ 1 ] - m.dir[ 1 ] * b / 2 ], dir: m.dir, length: b, out: m.out, thick: d, y0: m.y0, y1: m.y1 } );

}

// A double waler: two pieces on edge, one above the other with a 13 mm gap for the ties, its middle
// at y.
export function waler( parts, m, gap = 0.013 ) {

	const { b, d } = LUMBER[ m.size ];
	for ( const [ y0, y1 ] of [ [ m.y - gap / 2 - b, m.y - gap / 2 ], [ m.y + gap / 2, m.y + gap / 2 + b ] ] ) plank( parts, FORM_PAINT.waler, { from: m.a, dir: unit( m ), length: span( m ), out: m.out, thick: d, y0, y1 } );

}

// A tie through the wall: its rod, a cone (or a snap tie's plastic cone) at each face of the
// concrete, and a wedge or nut and washer on the outside of each form.
export function tie( parts, m ) {

	const spec = TIES[ m.kind ] ?? { rod: 0.006, cone: true };
	const r = Math.max( 0.003, spec.rod / 2 );
	const [ a, b ] = [ - m.reach, m.reach ].map( e => at3( [ m.at[ 0 ] + m.across[ 0 ] * e, m.at[ 1 ] + m.across[ 1 ] * e ], m.y ) );
	rod( parts, PAINT.rod, r, a, b, 6 );
	for ( const side of [ - 1, 1 ] ) {

		const out = m.across.map( x => x * side );
		// The cone, set into the concrete's face.
		const face = [ m.at[ 0 ] + out[ 0 ] * m.face, m.at[ 1 ] + out[ 1 ] * m.face ];
		plank( parts, FORM_PAINT.cone, { from: [ face[ 0 ] - m.across[ 1 ] * 0.0125, face[ 1 ] + m.across[ 0 ] * 0.0125 ], dir: [ m.across[ 1 ], - m.across[ 0 ] ], length: 0.025, out: out.map( x => - x ), thick: 0.025, y0: m.y - 0.0125, y1: m.y + 0.0125 } );
		// The wedge or washer on the waler's (or panel's) outside.
		const end = [ m.at[ 0 ] + out[ 0 ] * ( m.reach - 0.04 ), m.at[ 1 ] + out[ 1 ] * ( m.reach - 0.04 ) ];
		plank( parts, FORM_PAINT.hardware, { from: [ end[ 0 ] - m.across[ 1 ] * 0.04, end[ 1 ] + m.across[ 0 ] * 0.04 ], dir: [ m.across[ 1 ], - m.across[ 0 ] ], length: 0.08, out, thick: 0.012, y0: m.y - 0.025, y1: m.y + 0.025 } );

	}

}

// A strongback: two pieces on edge side by side (a double 2x6), standing over the walers where a
// pipe brace's bracket goes.
export function strongback( parts, m ) {

	const { b, d } = LUMBER[ m.size ];
	plank( parts, FORM_PAINT.waler, { from: [ m.at[ 0 ] - m.dir[ 0 ] * b, m.at[ 1 ] - m.dir[ 1 ] * b ], dir: m.dir, length: 2 * b, out: m.out, thick: d, y0: m.y0, y1: m.y1 } );

}

// A 2x4 kicker cleat flat along the foot of a form, outside its studs; or, given `from` and `to`
// ([ u, v, y ]), a 2x4 kicker down from a stake to the ground.
export function kicker( parts, m ) {

	const { b, d } = LUMBER[ '2x4' ];
	if ( m.from ) {

		const [ a, c ] = [ at3( m.from, m.from[ 2 ] ), at3( m.to, m.to[ 2 ] ) ];
		parts.beam( FORM_PAINT.stud, a, c, flat( m.dir ), b, d );
		return;

	}

	plank( parts, FORM_PAINT.stud, { from: m.a, dir: unit( m ), length: span( m ), out: m.out, thick: d, y0: 0, y1: b } );

}

// A 2x4 stake: its 89 mm along the face, 38 mm out, from `bottom` (driven) to `top`.
export function stake( parts, m ) {

	const { b, d } = LUMBER[ '2x4' ];
	plank( parts, FORM_PAINT.stud, { from: [ m.at[ 0 ] - m.dir[ 0 ] * d / 2, m.at[ 1 ] - m.dir[ 1 ] * d / 2 ], dir: m.dir, length: d, out: m.out, thick: b, y0: m.bottom, y1: m.top } );

}

// A bulkhead's 2x4 cleat, standing on the end's ply.
export function cleat( parts, m ) {

	const { b, d } = LUMBER[ '2x4' ];
	plank( parts, FORM_PAINT.stud, { from: [ m.at[ 0 ] - m.dir[ 0 ] * d / 2, m.at[ 1 ] - m.dir[ 1 ] * d / 2 ], dir: m.dir, length: d, out: m.out, thick: b, y0: m.y0, y1: m.y1 } );

}

// A 2x4 spreader flat across the top of a footing's boards, a to b, its underside at y.
export function spreader( parts, m ) {

	const { b, d } = LUMBER[ '2x4' ];
	const dir = unit( m );
	plank( parts, FORM_PAINT.stud, { from: m.a, dir, length: span( m ), out: [ dir[ 1 ], - dir[ 0 ] ], offset: - d / 2, thick: d, y0: m.y, y1: m.y + b } );

}

// A footing's side board on edge, a to b, 38 mm out from the concrete, y0 to y1.
export function board( parts, m ) {

	plank( parts, FORM_PAINT.stud, { from: m.a, dir: unit( m ), length: span( m ), out: m.out, thick: LUMBER[ '2x4' ].b, y0: m.y0, y1: m.y1 } );

}

// A pipe brace (a push-pull prop): a 48 mm pipe from a plate anchored on the ground to a bracket on
// the form, its screw collar near the foot.
export function pipeBrace( parts, m ) {

	const [ foot, head ] = [ at3( m.foot, m.foot[ 2 ] ), at3( m.head, m.head[ 2 ] ) ];
	const r = 0.024;
	rod( parts, FORM_PAINT.brace, r, foot.clone().lerp( head, 0.02 ), head.clone().lerp( foot, 0.03 ), 10 );
	// The adjusting collar, a third of the way up.
	rod( parts, FORM_PAINT.hardware, r * 1.5, foot.clone().lerp( head, 0.25 ), foot.clone().lerp( head, 0.3 ), 10 );
	const across = [ m.dir[ 0 ], m.dir[ 1 ] ];
	// The foot plate, flat on the ground, and the head's bracket on the form.
	plank( parts, FORM_PAINT.hardware, { from: [ m.foot[ 0 ] - across[ 0 ] * 0.075 - m.out[ 0 ] * 0.075, m.foot[ 1 ] - across[ 1 ] * 0.075 - m.out[ 1 ] * 0.075 ], dir: across, length: 0.15, out: m.out, thick: 0.15, y0: m.foot[ 2 ], y1: m.foot[ 2 ] + 0.012 } );
	plank( parts, FORM_PAINT.hardware, { from: [ m.head[ 0 ] - across[ 0 ] * 0.04, m.head[ 1 ] - across[ 1 ] * 0.04 ], dir: across, length: 0.08, out: m.out, thick: 0.04, y0: m.head[ 2 ] - 0.06, y1: m.head[ 2 ] + 0.06 } );

}

// A modular panel: its face against the concrete, a frame round its back `depth` deep, and ribs
// across every 0.3 m (hand-set aluminium) or steel walers every 0.6 m on a ply face (gang).
export function formPanel( parts, m ) {

	const dir = unit( m );
	const length = span( m );
	const gang = m.kind === 'gang';
	const [ face, frame ] = gang ? [ FORM_PAINT.form, FORM_PAINT.gang ] : [ PAINT.aluminium, PAINT.aluminium ];
	const faceThick = gang ? 0.018 : 0.005;
	const rail = gang ? 0.012 : 0.008;
	plank( parts, face, { from: m.a, dir, length, out: m.out, thick: faceThick, y0: m.y0, y1: m.y1 } );
	const back = { out: m.out, offset: faceThick, thick: m.depth - faceThick };
	// Its sides, standing, a little in from each edge so neighbours' frames meet.
	for ( const s of [ 0, length - rail ] ) plank( parts, frame, { from: [ m.a[ 0 ] + dir[ 0 ] * s, m.a[ 1 ] + dir[ 1 ] * s ], dir, length: rail, ...back, y0: m.y0, y1: m.y1 } );
	// Its top and bottom, and ribs or walers between.
	const step = gang ? 0.6 : 0.3;
	const ys = [ m.y0, m.y1 - rail ];
	for ( let y = m.y0 + step; y < m.y1 - step / 2; y += step ) ys.push( y - rail / 2 );
	for ( const y of ys ) plank( parts, frame, { from: m.a, dir, length, ...back, y0: y, y1: y + rail } );

}

// --- the pour --------------------------------------------------------------------------------------

// A tie's holes in the stripped concrete: a cone's recess (patched) or a snap tie's broken-back end,
// a small dark square just proud of each face.
export function tieHoles( parts, m ) {

	const along = [ m.across[ 1 ], - m.across[ 0 ] ];
	for ( const side of [ - 1, 1 ] ) {

		const out = m.across.map( x => x * side );
		const face = [ m.at[ 0 ] + out[ 0 ] * m.face, m.at[ 1 ] + out[ 1 ] * m.face ];
		plank( parts, FORM_PAINT.patch, { from: [ face[ 0 ] - along[ 0 ] * 0.0125, face[ 1 ] - along[ 1 ] * 0.0125 ], dir: along, length: 0.025, out, thick: 0.002, y0: m.y - 0.0125, y1: m.y + 0.0125 } );

	}

}

// The concrete: its outline rings (concrete-design.js: [ ring ], or a loop's two, the larger outside)
// extruded from y0 up to y1.
export function pour( parts, rings, y0, y1, material = FORM_PAINT.concrete ) {

	const area = ring => Math.abs( ring.reduce( ( sum, [ x, y ], i ) => {

		const [ x2, y2 ] = ring[ ( i + 1 ) % ring.length ];
		return sum + x * y2 - x2 * y;

	}, 0 ) / 2 );
	const sorted = [ ...rings ].sort( ( a, b ) => area( b ) - area( a ) );
	const shape = new Shape( sorted[ 0 ].map( ( [ u, v ] ) => new Vector2( u, v ) ) );
	for ( const hole of sorted.slice( 1 ) ) shape.holes.push( new Path( hole.map( ( [ u, v ] ) => new Vector2( u, v ) ) ) );
	// Extruded along z, then stood up: ( u, v, z ) -> ( u, z, -v ).
	const geometry = new ExtrudeGeometry( shape, { depth: y1 - y0, bevelEnabled: false } ).rotateX( - Math.PI / 2 ).translate( 0, y0, 0 );
	return parts.add( material, geometry );

}
