import {
	BufferGeometry,
	CanvasTexture,
	Float32BufferAttribute,
	LineLoop,
	ShapeUtils,
	Sprite,
	SpriteMaterial,
	Vector2,
} from 'three';
import { anticlockwise, insetBy, signedArea, tierRings } from './extrude-shape.js';

// The 3D of solids with steps and chamfers (extrude-shape.js): extruded pours (extrude.js) and
// existing structures (existing.js) with tiers, chamfered edges or a cut (partial demo), and the
// VERIFY ON SITE tag over existing work. Built in the item's frame: ( u, v ) on plan to ( u, y, -v ),
// y up from the solid's bottom.

// Each tier's body into parts (shoring-models.js's Parts) in `paint`; with cut (m above its bottom),
// `below` under it and `above` over it, capped at the cut on both sides.
export function solidInto( parts, tiers, { paint, cut = null, below = paint, above = paint } ) {

	for ( const tier of tiers ) {

		const stack = tierRings( tier ).map( ( { y, ring } ) => ( { y, ring: insetBy( ring, 0 ) } ) );
		// Bands between one ring and the next, split at the cut.
		const bands = [];
		for ( let i = 1; i < stack.length; i ++ ) {

			const [ a, b ] = [ stack[ i - 1 ], stack[ i ] ];
			if ( b.y - a.y < 1e-6 ) continue;
			if ( cut !== null && cut > a.y + 1e-6 && cut < b.y - 1e-6 ) {

				const k = ( cut - a.y ) / ( b.y - a.y );
				const mid = { y: cut, ring: a.ring.map( ( p, j ) => [ p[ 0 ] + ( b.ring[ j ][ 0 ] - p[ 0 ] ) * k, p[ 1 ] + ( b.ring[ j ][ 1 ] - p[ 1 ] ) * k ] ) };
				bands.push( [ a, mid ], [ mid, b ] );

			} else bands.push( [ a, b ] );

		}

		const paintOf = ( y0, y1 ) => cut === null ? paint : ( y0 + y1 ) / 2 < cut ? below : above;
		for ( const [ a, b ] of bands ) parts.add( paintOf( a.y, b.y ), band( a, b ) );
		// Its bottom and top, and both faces of the cut.
		parts.add( paintOf( stack[ 0 ].y, stack[ 0 ].y + 1e-3 ), cap( stack[ 0 ].ring, stack[ 0 ].y, false ) );
		const top = stack.at( - 1 );
		parts.add( paintOf( top.y - 1e-3, top.y ), cap( top.ring, top.y, true ) );
		if ( cut !== null && cut > tier.from + 1e-6 && cut < tier.to - 1e-6 ) {

			const at = bands.find( ( [ a ] ) => Math.abs( a.y - cut ) < 1e-9 )?.[ 0 ] ?? bands.find( ( [ a, b ] ) => cut >= a.y && cut <= b.y )?.[ 0 ];
			if ( at ) {

				parts.add( below, cap( at.ring, cut, true ) );
				parts.add( above, cap( at.ring, cut, false ) );

			}

		}

	}

	return parts;

}

// The sides between two rings of the same corners (anticlockwise), facing out.
function band( a, b ) {

	const positions = [];
	const n = a.ring.length;
	const at = ( p, y ) => [ p[ 0 ], y, - p[ 1 ] ];
	for ( let i = 0; i < n; i ++ ) {

		const j = ( i + 1 ) % n;
		const [ p0, q0, q1, p1 ] = [ at( a.ring[ i ], a.y ), at( a.ring[ j ], a.y ), at( b.ring[ j ], b.y ), at( b.ring[ i ], b.y ) ];
		positions.push( ...p0, ...q0, ...q1, ...p0, ...q1, ...p1 );

	}

	return withNormals( positions );

}

// A flat cap at y, facing up (or down).
function cap( ring, y, up ) {

	const contour = ring.map( ( [ u, v ] ) => new Vector2( u, v ) );
	const positions = [];
	for ( const tri of ShapeUtils.triangulateShape( contour, [] ) ) {

		let [ a, b, c ] = tri.map( k => ring[ k ] );
		// Anticlockwise on plan faces up.
		if ( ( signedArea( [ a, b, c ] ) > 0 ) !== up ) [ b, c ] = [ c, b ];
		for ( const p of [ a, b, c ] ) positions.push( p[ 0 ], y, - p[ 1 ] );

	}

	return withNormals( positions );

}

function withNormals( positions ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	geometry.computeVertexNormals();
	return geometry;

}

// Outlines round each tier's bottom and top (and at the cut), not clicked or collided with.
export function solidOutlines( tiers, material, cut = null ) {

	const lines = [];
	for ( const tier of tiers ) {

		const levels = [ [ tier.from, insetBy( tier.ring, tier.bottom ) ], [ tier.to, insetBy( tier.ring, tier.top ) ] ];
		if ( cut !== null && cut > tier.from && cut < tier.to ) levels.push( [ cut, anticlockwise( tier.ring ) ] );
		for ( const [ y, ring ] of levels ) {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new Float32BufferAttribute( ring.flatMap( ( [ u, v ] ) => [ u, y + 0.01, - v ] ), 3 ) );
			const line = new LineLoop( geometry, material );
			line.raycast = () => {};
			line.userData.noCollide = line.userData.buildOnly = true;
			lines.push( line );

		}

	}

	return lines;

}

// The VERIFY ON SITE tag: a sprite (always facing the camera, the same size on screen near or far
// within reason) over the top of what's to be checked.
let tagMaterial = null;
export function verifyTag( height ) {

	tagMaterial ??= makeTagMaterial();
	const sprite = new Sprite( tagMaterial );
	sprite.name = 'VERIFY ON SITE';
	sprite.center.set( 0.5, 0 );
	sprite.scale.set( 2.4, 0.4, 1 );
	sprite.position.y = height + 0.25;
	sprite.renderOrder = 1003;
	sprite.raycast = () => {};
	sprite.userData.noCollide = true;
	return sprite;

}

function makeTagMaterial() {

	const canvas = document.createElement( 'canvas' );
	[ canvas.width, canvas.height ] = [ 384, 64 ];
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#ffd60a';
	g.fillRect( 0, 0, 384, 64 );
	g.strokeStyle = '#1b1b1b';
	g.lineWidth = 6;
	g.strokeRect( 3, 3, 378, 58 );
	g.fillStyle = '#1b1b1b';
	g.font = 'bold 34px system-ui, sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText( 'VERIFY ON SITE', 192, 34 );
	const material = new SpriteMaterial( { map: new CanvasTexture( canvas ), depthTest: false, transparent: true } );
	material.userData.shared = true;
	material.name = 'verify tag';
	return material;

}
