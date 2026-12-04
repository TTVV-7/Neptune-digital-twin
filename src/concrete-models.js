import {
	BoxGeometry,
	CylinderGeometry,
	DataTexture,
	DoubleSide,
	ExtrudeGeometry,
	LinearFilter,
	LinearMipmapLinearFilter,
	Matrix4,
	MeshStandardMaterial,
	Path,
	Quaternion,
	RepeatWrapping,
	Shape,
	Vector2,
	Vector3,
} from 'three';
import { PAINT } from './shoring-models.js';
import { FRAMES, LUMBER, TIES } from './concrete-sizes.js';

// Formwork members and the concrete at real size, in metres: plywood faces, studs, double walers,
// ties with their cones and wedges, kickers, stakes, spreaders, pipe braces with their foot plates
// and head brackets, aluminium and gang panels, footing side boards; a slab's deck, aluminium and H20
// joists and stringers, post shores, frames with their jacks and cross braces, mudsills, edge forms
// and their brackets; a column's clamps and yokes, fibre tube and round steel form; and the pour
// itself, each added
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
	// Steel post shores' red-orange enamel, frames' galvanizing, an H20's yellow-painted ends, a fibre
	// tube's waxed brown and its darker spiral seam.
	shore: paint( 0xc4512b, { metalness: 0.35, roughness: 0.55 } ),
	galv: paint( 0xa9b0b5, { metalness: 0.6, roughness: 0.45 } ),
	h20End: paint( 0xe2b119, { roughness: 0.7 } ),
	tube: paint( 0x9a8468, { roughness: 0.75 } ),
	seam: paint( 0x6e5c47, { roughness: 0.8 } ),
	// Reinforcing steel's mill-scale brown going to rust, a wire chair's bright steel, and a footing's
	// concrete blocks (dobies) a shade darker than the pour.
	rebar: paint( 0x7b4a32, { metalness: 0.35, roughness: 0.75 } ),
	chair: paint( 0x9ea4a8, { metalness: 0.6, roughness: 0.45 } ),
	dobie: paint( 0x8f8b83, { roughness: 0.95 } ),
	// Non-shrink grout's pale cement grey, on a pour's top or under a base plate.
	grout: paint( 0xd6d1c4, { roughness: 0.9 } ),
};
// Existing concrete, hatched as a drawing hatches it (45° lines, a 16 px tile made here, no DOM)
// in a flat grey; demo concrete red and see-through, to come out. An existing structure in its own
// colour takes the hatch too (existingPaint).
const HATCH = hatchTexture();
const hatched = new Map();
FORM_PAINT.existing = existingPaint( 0x9a9c9e );
FORM_PAINT.demo = paint( 0xd9412e, { roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide } );
for ( const [ name, material ] of Object.entries( FORM_PAINT ) ) material.name = `concrete ${ name }`;

// A hatched paint of a colour, shared by every existing thing of that colour.
export function existingPaint( color ) {

	if ( ! hatched.has( color ) ) {

		const material = paint( color, { roughness: 0.95, map: HATCH } );
		material.name = 'concrete existing';
		hatched.set( color, material );

	}

	return hatched.get( color );

}

// White with a darker 45° line through each tile, repeated four times a metre (the extruded faces'
// uv are metres). The line is anti-aliased (each texel shaded by how much of it the line covers)
// and the texture mipmapped and filtered, so it reads as straight lines near and far: a small
// tile sampled nearest drew them as stair-stepped zigzags.
function hatchTexture() {

	const size = 64;
	const half = 2.5; // the line's half width, in texels
	const data = new Uint8Array( size * size * 4 );
	for ( let y = 0; y < size; y ++ ) {

		for ( let x = 0; x < size; x ++ ) {

			// How far the texel's middle is from the line x + y = size / 2 (and its repeats), square to it.
			const d = Math.abs( ( ( x + y + 1 ) % size ) - size / 2 ) / Math.SQRT2;
			const cover = Math.min( 1, Math.max( 0, half + 0.5 - d ) );
			const v = Math.round( 255 - 135 * cover );
			data.set( [ v, v, v, 255 ], ( y * size + x ) * 4 );

		}

	}

	const texture = new DataTexture( data, size, size );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.repeat.set( 4, 4 );
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.anisotropy = 8;
	texture.needsUpdate = true;
	return texture;

}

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
// across every 0.3 m (hand-set aluminium, or a column's steel panel) or steel walers every 0.6 m on a
// ply face (gang).
export function formPanel( parts, m ) {

	const dir = unit( m );
	const length = span( m );
	const gang = m.kind === 'gang';
	const steel = m.kind === 'steel';
	const [ face, frame ] = gang ? [ FORM_PAINT.form, FORM_PAINT.gang ] : steel ? [ FORM_PAINT.gang, FORM_PAINT.gang ] : [ PAINT.aluminium, PAINT.aluminium ];
	const faceThick = gang ? 0.018 : steel ? 0.004 : 0.005;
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

// --- slab falsework ---------------------------------------------------------------------------------

// A level ring of plan points as a flat sheet `thick` thick, its top at y, with holes.
function sheet( parts, material, ring, holes, y, thick ) {

	const shape = new Shape( ring.map( ( [ u, v ] ) => new Vector2( u, v ) ) );
	for ( const hole of holes ) shape.holes.push( new Path( hole.map( ( [ u, v ] ) => new Vector2( u, v ) ) ) );
	const geometry = new ExtrudeGeometry( shape, { depth: thick, bevelEnabled: false } ).rotateX( - Math.PI / 2 ).translate( 0, y - thick, 0 );
	return parts.add( material, geometry );

}

// The deck: ply over the outline (less the drops' holes), its top at y.
export function deck( parts, m ) {

	sheet( parts, FORM_PAINT.form, m.outline, m.holes ?? [], m.y, m.thick );

}

// A joist or stringer from a to b, its top at y: an aluminium beam (its flanges, its web and the
// timber nailer strip in its top flange) or an H20 timber beam (glulam flanges, a web, its ends
// painted yellow). `depth` its depth; a stringer is the deeper.
export function slabBeam( parts, m ) {

	const dir = unit( m );
	const length = span( m );
	const across = [ - dir[ 1 ], dir[ 0 ] ];
	const d = m.depth;
	const flange = d > 0.2 ? 0.1 : 0.075;
	const box = ( material, width, y0, y1, from = 0, run = length ) => plank( parts, material, { from: [ m.a[ 0 ] + dir[ 0 ] * from - across[ 0 ] * width / 2, m.a[ 1 ] + dir[ 1 ] * from - across[ 1 ] * width / 2 ], dir, length: run, out: across, thick: width, y0, y1 } );
	const [ top, bottom ] = [ m.y, m.y - d ];
	if ( m.kind === 'timber' ) {

		box( FORM_PAINT.stud, 0.08, top - 0.04, top );
		box( FORM_PAINT.stud, 0.08, bottom, bottom + 0.04 );
		box( FORM_PAINT.waler, 0.028, bottom + 0.04, top - 0.04 );
		for ( const from of [ 0, Math.max( 0, length - 0.08 ) ] ) box( FORM_PAINT.h20End, 0.082, bottom, top, from, Math.min( 0.08, length ) );
		return;

	}

	box( PAINT.aluminium, flange, bottom, bottom + 0.012 );
	box( PAINT.aluminium, 0.008, bottom + 0.012, top - 0.03 );
	box( PAINT.aluminium, flange, top - 0.042, top - 0.03 );
	// The nailer in the top flange's channel, the deck's nails go into.
	box( FORM_PAINT.stud, 0.038, top - 0.03, top );

}

// A post shore from y0 (its base plate on the sill) up to y1 (its U-head under the stringer): the
// outer tube, the inner tube out of it with its pin and collar, base and head plates. Steel is
// enamelled red-orange; aluminium bare. A reshore is drawn the same.
export function postShore( parts, m ) {

	const material = m.kind === 'aluminium' ? PAINT.aluminium : FORM_PAINT.shore;
	const r = m.kind === 'aluminium' ? 0.042 : 0.03;
	const [ base, head ] = [ at3( m.at, m.y0 ), at3( m.at, m.y1 ) ];
	const split = m.y0 + Math.min( 1.6, ( m.y1 - m.y0 ) * 0.55 );
	plank( parts, FORM_PAINT.hardware, { from: [ m.at[ 0 ] - 0.075, m.at[ 1 ] - 0.075 ], dir: [ 1, 0 ], length: 0.15, out: [ 0, 1 ], thick: 0.15, y0: m.y0, y1: m.y0 + 0.008 } );
	rod( parts, material, r, base.clone().setY( m.y0 + 0.008 ), base.clone().setY( split ), 10 );
	rod( parts, material, r * 0.75, base.clone().setY( split - 0.1 ), head.clone().setY( m.y1 - 0.01 ), 10 );
	// The collar nut at the top of the outer tube, and the pin through the inner one.
	rod( parts, FORM_PAINT.hardware, r * 1.35, base.clone().setY( split - 0.04 ), base.clone().setY( split + 0.02 ), 10 );
	rod( parts, FORM_PAINT.hardware, 0.008, at3( [ m.at[ 0 ] - r * 1.6, m.at[ 1 ] ], split + 0.06 ), at3( [ m.at[ 0 ] + r * 1.6, m.at[ 1 ] ], split + 0.06 ), 6 );
	// The head: a fork the stringer sits in, its plate under it.
	plank( parts, FORM_PAINT.hardware, { from: [ m.at[ 0 ] - 0.08, m.at[ 1 ] - 0.08 ], dir: [ 1, 0 ], length: 0.16, out: [ 0, 1 ], thick: 0.16, y0: m.y1 - 0.01, y1: m.y1 } );

}

// A mudsill: a 2x10 flat on the ground from a to b ([ u, v, y ], y the ground), following its slope.
export function sill( parts, m ) {

	const { b, d } = LUMBER[ m.size ?? '2x10' ];
	const dir = unit( m );
	const [ a3, b3 ] = [ at3( m.a, m.a[ 2 ] + b / 2 ), at3( m.b, m.b[ 2 ] + b / 2 ) ];
	parts.beam( FORM_PAINT.waler, a3, b3, flat( [ - dir[ 1 ], dir[ 0 ] ] ), d, b );

}

// One frame of a tower: its two legs a to b (plan points), y0 to y1, with a rung top and bottom and
// ladder rungs between.
export function frame( parts, m ) {

	const r = FRAMES.tube / 2;
	for ( const leg of [ m.a, m.b ] ) rod( parts, FORM_PAINT.galv, r, at3( leg, m.y0 ), at3( leg, m.y1 ), 8 );
	const height = m.y1 - m.y0;
	const rungs = Math.max( 2, Math.round( height / 0.45 ) + 1 );
	for ( let k = 0; k < rungs; k ++ ) {

		const y = m.y0 + 0.04 + ( height - 0.08 ) * k / ( rungs - 1 );
		rod( parts, FORM_PAINT.galv, k === 0 || k === rungs - 1 ? r : r * 0.6, at3( m.a, y ), at3( m.b, y ), 6 );

	}

}

// A frame's cross brace: a flattened tube between two frames' legs.
export function crossBrace( parts, m ) {

	rod( parts, FORM_PAINT.galv, 0.0125, at3( m.a, m.a[ 2 ] ), at3( m.b, m.b[ 2 ] ), 6 );

}

// A screw jack from y0 to y1: its threaded rod and handle nut, a base plate (base jacks) or a U-head
// fork (heads) at its end.
export function jack( parts, m ) {

	rod( parts, FORM_PAINT.hardware, 0.017, at3( m.at, m.y0 ), at3( m.at, m.y1 ), 8 );
	const nut = m.head ? m.y0 + 0.03 : m.y1 - 0.06;
	rod( parts, FORM_PAINT.hardware, 0.035, at3( m.at, nut ), at3( m.at, nut + 0.03 ), 8 );
	if ( m.head ) {

		plank( parts, FORM_PAINT.hardware, { from: [ m.at[ 0 ] - 0.08, m.at[ 1 ] - 0.08 ], dir: [ 1, 0 ], length: 0.16, out: [ 0, 1 ], thick: 0.16, y0: m.y1 - 0.008, y1: m.y1 } );
		return;

	}

	plank( parts, FORM_PAINT.hardware, { from: [ m.at[ 0 ] - 0.075, m.at[ 1 ] - 0.075 ], dir: [ 1, 0 ], length: 0.15, out: [ 0, 1 ], thick: 0.15, y0: m.y0, y1: m.y0 + 0.008 } );

}

// An edge form: ply from a to b along the slab's edge (or round a drop's sides), `thick` out from the
// concrete, y0 to y1.
export function edgeForm( parts, m ) {

	plank( parts, FORM_PAINT.form, { from: m.a, dir: unit( m ), length: span( m ), out: m.out, thick: m.thick, y0: m.y0, y1: m.y1 } );

}

// An edge form's bracket: a 2x4 cleat up the back of the ply and a 2x4 kicker from near its top down
// at 45° to the deck outside it.
export function edgeBracket( parts, m ) {

	const { b, d } = LUMBER[ '2x4' ];
	const back = [ m.at[ 0 ] + m.out[ 0 ] * m.off, m.at[ 1 ] + m.out[ 1 ] * m.off ];
	plank( parts, FORM_PAINT.stud, { from: [ back[ 0 ] - m.dir[ 0 ] * b / 2, back[ 1 ] - m.dir[ 1 ] * b / 2 ], dir: m.dir, length: b, out: m.out, thick: d, y0: m.y0, y1: m.y1 } );
	const top = m.y1 - 0.04;
	const run = Math.max( 0.1, Math.min( top - m.y0, 0.18 ) );
	const from = at3( [ back[ 0 ] + m.out[ 0 ] * d, back[ 1 ] + m.out[ 1 ] * d ], top );
	const to = at3( [ back[ 0 ] + m.out[ 0 ] * ( d + run ), back[ 1 ] + m.out[ 1 ] * ( d + run ) ], m.y0 + b / 2 );
	parts.beam( FORM_PAINT.stud, from, to, flat( m.dir ), b, d );

}

// --- column forms ------------------------------------------------------------------------------------

// A column clamp (or a steel form's yoke) round the forms at y: four steel bars on edge, each
// against its side of the stiffeners (`width` across u, `length` along v outside them), running on
// past the corners where the next bar's wedged.
export function columnClamp( parts, m ) {

	const [ hw, hl ] = [ m.width / 2, m.length / 2 ];
	const [ thick, high, past ] = m.yoke ? [ 0.01, 0.08, 0.06 ] : [ 0.012, 0.05, 0.12 ];
	const material = m.yoke ? FORM_PAINT.gang : FORM_PAINT.hardware;
	const bars = [
		{ from: [ - hw - thick - past / 2, - hl ], dir: [ 1, 0 ], length: 2 * hw + 2 * thick + past, out: [ 0, - 1 ] },
		{ from: [ hw + thick + past / 2, hl ], dir: [ - 1, 0 ], length: 2 * hw + 2 * thick + past, out: [ 0, 1 ] },
		{ from: [ hw, - hl - thick - past / 2 ], dir: [ 0, 1 ], length: 2 * hl + 2 * thick + past, out: [ 1, 0 ] },
		{ from: [ - hw, hl + thick + past / 2 ], dir: [ 0, - 1 ], length: 2 * hl + 2 * thick + past, out: [ - 1, 0 ] },
	];
	for ( const bar of bars ) plank( parts, material, { ...bar, thick, y0: m.y - high / 2, y1: m.y + high / 2 } );
	if ( m.yoke ) return;
	// A wedge through the slot at each bar's far end.
	for ( const bar of bars ) {

		const end = [ bar.from[ 0 ] + bar.dir[ 0 ] * ( bar.length - past / 3 ), bar.from[ 1 ] + bar.dir[ 1 ] * ( bar.length - past / 3 ) ];
		plank( parts, FORM_PAINT.shore, { from: end, dir: bar.dir, length: 0.02, out: bar.out, offset: - 0.04, thick: 0.08, y0: m.y - high / 2 - 0.02, y1: m.y + high / 2 + 0.02 } );

	}

}

// An open cylinder of `radius` from y0 to y1, `wall` thick.
function shell( parts, material, radius, wall, y0, y1, segments = 40 ) {

	const shape = new Shape().absarc( 0, 0, radius + wall, 0, Math.PI * 2, false );
	shape.holes.push( new Path().absarc( 0, 0, radius, 0, Math.PI * 2, true ) );
	const geometry = new ExtrudeGeometry( shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: segments } ).rotateX( - Math.PI / 2 ).translate( 0, y0, 0 );
	return parts.add( material, geometry );

}

// A fibre tube (Sonotube-type) round a round column: its waxed wall and its spiral seam.
export function fibreTube( parts, m ) {

	const r = m.diameter / 2;
	shell( parts, FORM_PAINT.tube, r, m.wall, m.y0, m.y1 );
	// The seam winds up it, a turn every 0.6 m or so.
	const pitch = 0.6;
	const steps = 24;
	const out = r + m.wall + 0.001;
	let last = null;
	for ( let k = 0; ; k ++ ) {

		const y = m.y0 + pitch * k / steps;
		if ( y > m.y1 ) break;
		const angle = 2 * Math.PI * k / steps;
		const point = new Vector3( out * Math.cos( angle ), y, - out * Math.sin( angle ) );
		if ( last ) rod( parts, FORM_PAINT.seam, 0.004, last, point, 4 );
		last = point;

	}

}

// A two-piece round steel form: its shell, the two halves' flanges bolted together on opposite sides,
// and stiffening rings every 0.6 m.
export function roundForm( parts, m ) {

	const r = m.diameter / 2;
	shell( parts, FORM_PAINT.gang, r, m.wall, m.y0, m.y1 );
	for ( const side of [ - 1, 1 ] ) plank( parts, FORM_PAINT.gang, { from: [ side * ( r + m.wall ), - 0.006 ], dir: [ 0, 1 ], length: 0.012, out: [ side, 0 ], thick: 0.07, y0: m.y0, y1: m.y1 } );
	for ( let y = m.y0 + 0.3; y < m.y1 - 0.1; y += 0.6 ) shell( parts, FORM_PAINT.gang, r + m.wall, 0.04, y - 0.03, y + 0.03 );

}

// --- reinforcement ---------------------------------------------------------------------------------

// A bar along its run ([ [ x, y, z ], ... ] in the drawing, rebar-design.js), each straight length a
// rod of its diameter (at least 6 mm drawn); `segments` round (fewer for a pour of thousands of bars,
// the mats then reading as hatched sheets).
export function bar( parts, run, diameter, segments = 6 ) {

	const radius = Math.max( 0.003, diameter / 2 );
	for ( let k = 1; k < run.length; k ++ ) {

		_a.set( run[ k - 1 ][ 0 ], run[ k - 1 ][ 1 ], run[ k - 1 ][ 2 ] );
		_b.set( run[ k ][ 0 ], run[ k ][ 1 ], run[ k ][ 2 ] );
		if ( _a.distanceTo( _b ) < 1e-4 ) continue;
		rod( parts, FORM_PAINT.rebar, radius, _a.clone(), _b.clone(), segments );

	}

}

// A chair under the bars at [ x, y0, z ] up to y1: on the ground (a footing's), a 75 mm concrete
// block; on a deck, a wire chair: a ring of four legs splayed out from a saddle under the bar.
export function chair( parts, [ x, y0, z, y1 ], { block = false } = {} ) {

	if ( y1 - y0 < 0.005 ) return;
	if ( block ) {

		parts.box( FORM_PAINT.dobie, [ 0.075, y1 - y0, 0.075 ], [ x, y0, z ] );
		return;

	}

	const splay = Math.min( 0.04, ( y1 - y0 ) * 0.35 );
	// Its feet standing on the deck (or the mat under it), not through it.
	for ( const [ dx, dz ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ] ) rod( parts, FORM_PAINT.chair, 0.0018, new Vector3( x + dx * splay, y0 + 0.002, z + dz * splay ), new Vector3( x, y1, z ), 4 );
	rod( parts, FORM_PAINT.chair, 0.002, new Vector3( x - 0.03, y1 - 0.002, z ), new Vector3( x + 0.03, y1 - 0.002, z ), 4 );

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
