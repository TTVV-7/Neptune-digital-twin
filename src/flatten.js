import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	DataTexture,
	DoubleSide,
	EdgesGeometry,
	Group,
	InstancedMesh,
	LinearFilter,
	LinearMipmapLinearFilter,
	LineBasicMaterial,
	LineSegments,
	MathUtils,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	Quaternion,
	Raycaster,
	Sphere,
	RedFormat,
	RepeatWrapping,
	SRGBColorSpace,
	UnsignedByteType,
	Vector3,
} from 'three';
import { TileFlatteningPlugin } from '3d-tiles-renderer/plugins';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { registerKind } from './kinds.js';
import { fencePanel } from './fence-panel.js';
import { BATTERS, FALL, GRADES, MAX_GRADE, MAX_GRADED_SIDE, RIDGE_ALONG, SMOOTHING, STEPS, TOWARD, areaOutline, describeGrade, fitKey, gradeOffset, gradeRange, isGraded, normalizeGrade, pointHeights, pressedOnly, sameFit, saveGrade } from './grade.js';
import { MAX_POINTS, MIN_POINTS, POINT_HEIGHT, gridTriangles, insetPolygon, isSimple, perimeter, pointsOf, polygonArea, polygonBounds, rectPoints, triangulate, winding } from './polygon.js';

// Flatten areas: rectangles drawn in the library sidebar that press everything in Google's mesh
// inside them (rail cars, trucks, sheds) down flat onto the ground, to clear space for a layout.
// An area can keep what's overhead (keep: KEEPS), so what passes over it (a bridge deck, a viaduct,
// a canopy, a conveyor) is left standing while what's under it is cleared: everything above a height
// ("flatten up to"), or, auto, what has open space under it (Overheads, below), with the curtains
// Google's photogrammetry hangs from a deck's edge down to the ground hidden.
// An area can also be surfaced: gravel, asphalt or concrete laid over the flattened ground, so it
// reads as a finished pad instead of Google's photo of whatever stood there, smeared flat. The
// surface shows all the time, with no red box over it (a bare area's red box shows in build mode).
// It only changes what's drawn here; Google's data isn't touched. An area is a placed kind (see
// kinds.js), so it is saved, moved, turned and deleted like the rest.
//
// An area can be graded (grade.js) rather than dead level: following the ground's slope with the
// bumps smoothed out, one slope, a crown or a swale down the middle, or terraces. Google's mesh is
// pressed onto that shape, the surface and the fence lie on it, and round the edge terrain.js draws
// batters down to the ground (an embankment where the area is built up, a cut slope where it's dug
// in), as the ground you walk and drive on. Areas saved before grading are level, as they were;
// new ones follow the ground. A graded area snaps to a plane fitted through the ground under it
// (models.js, 'plane'), and one that follows the ground to the ground smoothed (models.js
// readSurface, grade.js fitSurface); what was fitted is kept in its params as `fit` while it's open
// (never saved).
//
// An area is a rectangle (width by length, its corner and edge handles resizing it) or, shaped by
// its points ('shape: by points' in the P panel, or 'by points' picked for its ground), any simple
// polygon: params.points, its corners [ east, north ] metres from its middle as if it faced north,
// each with a handle to drag it, a plus halfway along each edge to add one there, and a click and
// Delete to take one out (handles.js). A drag that would make two edges cross isn't taken. Each point
// can have a height (its third number, m from the area's height, set in the P panel or by dragging
// its handle up and down with Alt): with the 'by points' grade the area's ground is the triangles
// between its points, each a plane through its corners' heights (grade.js). The pad, the fence, the
// shape Google's mesh is pressed onto and terrain.js's batters all follow the outline; width and
// length are then the box round it. Areas saved as rectangles have no points, and are saved as
// they were.
//
// Other modules press Google's mesh onto their own surfaces with setShape() (earthworks uses it
// for pits), and originalHeight() reads the ground as Google made it, ignoring all of this.
// setEnabled( false ) puts Google's mesh back as it was, for the Before view (layers.js), and
// setEnabled( true ) flattens it all again.

export const ZONE_ID = 'flatten-zone';
// What an area keeps of what's overhead (the P panel's 'keep what's overhead': label → id):
//   off     nothing: everything above the floor is pressed flat, as areas always were
//   auto    what has open space under it at least CLEARANCE above the floor (a bridge deck, a viaduct,
//           a canopy), found in Google's mesh as it was (see Overheads), and the pillars under it
//   height  everything higher than `height` above the floor ("flatten up to"), as areas saved with
//           a height limit have
export const KEEPS = { 'nothing (flatten everything)': 'off', 'auto: decks, canopies (open space under)': 'auto', 'everything above a height': 'height' };
// Auto keeps what's at least this far above the floor (m): the lowest a deck or canopy can be.
export const CLEARANCE = 2.5;
// The height limit an area gets when 'everything above a height' is picked with none set.
const KEEP_HEIGHT = 5;
// Reading what's overhead (setUpFlattening's Overheads): on a grid this fine (m, every other node
// of terrain.js's), coarser over a large area so it's no more than OVERHEAD_NODES lines, for this long
// a frame (ms), and again this long (s) after more of Google's tiles have loaded.
const OVERHEAD_CELL = 1;
const OVERHEAD_NODES = 10000;
const OVERHEAD_BUDGET = 4;
const RESCAN = 3;
// Read again only while the camera is within this far (m) of the area: farther off, the tiles over it
// are coarse (or not loaded) and show no undersides. A read again from coarser tiles than the last
// (their geometric error, on average along its lines, more than RESCAN_COARSER times the last's), or
// that sees Google's mesh along fewer of its lines (less than RESCAN_SEEN of the last's: tiles not
// loaded), doesn't replace the last.
const RESCAN_NEAR = 300;
const RESCAN_COARSER = 1.1;
const RESCAN_SEEN = 0.9;
// A pillar (or a gap in a deck's underside) this far (m) inside a deck's edge is closed over; a deck
// or canopy smaller than MIN_DECK (m²) is flattened. A deck is kept from this far under its underside
// (m), and a pillar from this far above the floor. Google's mesh is pressed under the lowest of what's
// kept within PRESS_REACH (m).
const PILLAR_REACH = 3;
const MIN_DECK = 12;
const UNDER_MARGIN = 0.3;
const PILLAR_KEEP = 0.01;
const PRESS_REACH = 2;
// Raising and lowering an area (raise, finished; see raiseOf): how far either way from the ground's
// height it snaps to (m), and the steps the handle, the keys and the P panel's buttons take.
export const RAISE = { min: - 30, max: 30, step: 0.05, nudge: 0.25 };
// Exact finished heights an area can be set to (m, as 'up': above the site's origin).
const FINISHED = { min: - 500, max: 9000 };
// The volume drawn for an area with no height limit.
const VOLUME_HEIGHT = 8;
const MAX_HEIGHT = 200;
// Re-flattening re-processes every tile under a zone, so moves are applied a few times a second.
const UPDATE_INTERVAL = 0.2;

const fillMaterial = new MeshBasicMaterial( { color: 0xff5544, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false } );
const floorMaterial = new MeshBasicMaterial( { color: 0xff5544, transparent: true, opacity: 0.3, depthWrite: false } );
const edgeMaterial = new LineBasicMaterial( { color: 0xff3322 } );
// The top of an area with a height limit: nothing above it is touched.
const ceilingMaterial = new MeshBasicMaterial( { color: 0x7fd4ff, transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false } );
for ( const material of [ fillMaterial, floorMaterial, edgeMaterial, ceilingMaterial ] ) material.userData.shared = true;

// What a flattened area can be finished with. `tile` is how many metres one repeat of the texture
// covers; `colour` is the average, close to how each looks on Google's aerial photos; `grain` the
// stones' colours, `speck` how thickly they're scattered and `size` their radius range (pixels of a
// 256-pixel tile). `shade` gives each stone a shadow and a highlight (rounded or big stones, which
// read as stones rather than speckle); `angular` makes them broken rock rather than rounded. `gravel` is road base, as it was before there were others.
export const SURFACES = {
	gravel: { name: 'Gravel', label: 'road base (¾" minus)', tile: 3, colour: '#9a958b', grain: [ '#b8b2a6', '#7d786e', '#a9a294', '#6b665d', '#c9c3b6' ], speck: 0.55, size: [ 1, 3.2 ] },
	'clear-crush': { name: 'Clear crush', label: 'clear crush (¾" clean)', tile: 2.5, colour: '#7f7d78', grain: [ '#a7a49d', '#5f5d58', '#8f8c86', '#bdbab3', '#4e4c48' ], speck: 0.95, size: [ 1.4, 3 ], shade: true },
	'pea-gravel': { name: 'Pea gravel', label: 'pea gravel', tile: 2, colour: '#a2927a', grain: [ '#c9b89a', '#8c7a5f', '#ddd3c2', '#6f6250', '#b5a27f', '#9a8f86' ], speck: 1.1, size: [ 1.6, 2.8 ], shade: true },
	'drain-rock': { name: 'Drain rock', label: 'drain rock (1½")', tile: 3, colour: '#7d7870', grain: [ '#a39d93', '#66615a', '#8f877b', '#b8b1a5', '#575049' ], speck: 0.5, size: [ 2.8, 5 ], shade: true },
	'crusher-dust': { name: 'Crusher dust', label: 'crusher dust / screenings', tile: 2, colour: '#ada490', grain: [ '#c6bead', '#958c7a', '#bdb39f', '#8a8272' ], speck: 0.8, size: [ 0.5, 1.3 ] },
	'pit-run': { name: 'Pit run', label: 'pit run (brown, mixed)', tile: 4, colour: '#8a7a62', grain: [ '#a39177', '#6e604c', '#9a8f82', '#bba98c', '#5c5142', '#8f8a83' ], speck: 0.45, size: [ 0.8, 5 ], shade: true, angular: true },
	'recycled-concrete': { name: 'Recycled concrete', label: 'recycled concrete', tile: 3, colour: '#a8a59d', grain: [ '#cfccc4', '#8e8b84', '#b5b2aa', '#dcd9d1', '#77746e', '#c3c0b8', '#a5a29b', '#9c5a46' ], speck: 0.6, size: [ 1, 3.6 ] },
	'rip-rap': { name: 'Rip rap', label: 'rip rap (large rock)', tile: 5, colour: '#3f3c37', grain: [ '#7d786f', '#666159', '#8a847a', '#716c63', '#5a554e' ], speck: 0.045, size: [ 10, 19 ], shade: true, angular: true, detail: [ 0.18, 0.2, 0.22 ] },
	millings: { name: 'Asphalt millings', label: 'asphalt millings', tile: 2.5, colour: '#3f3e3b', grain: [ '#57544f', '#2d2c2a', '#6a665f', '#48463f' ], speck: 0.65, size: [ 0.8, 2.2 ] },
	asphalt: { name: 'Asphalt', label: 'asphalt', tile: 4, colour: '#4e5052', grain: [ '#5c5e60', '#424446', '#666769', '#393a3c' ], speck: 0.35, size: [ 0.6, 1.6 ], detail: [ 0.16, 0.12, 0.2 ] },
	concrete: { name: 'Concrete', label: 'concrete', tile: 6, colour: '#b4b1aa', grain: [ '#bdbab3', '#aaa7a0', '#c4c1ba' ], speck: 0.12, size: [ 0.6, 1.4 ], joints: true, detail: [ 0.12, 0.1, 0.16 ] },
};
// The detail laid over every surface, as World Drive's Moon lays it over its ground (src/drive-app/
// body.js): a fine grit close by that fades out with distance, so the pad is seen to have texture
// under the camera, and two broad, soft layers of lighter and darker patches (wheel-worn, damp,
// freshly dumped) at odd sizes and turned from the tile, so the tile's repeats don't line up into a
// grid from above. `detail` is how strong each is, [ fine, middle, broad ]; most surfaces use these.
const DETAIL = [ 0.32, 0.18, 0.22 ];
// An area's shape, in the P panel: label → id.
const SHAPES = { rectangle: 'rect', 'by points (any shape)': 'points' };
// The P panel's choices: label → id.
const SURFACE_OPTIONS = { ...Object.fromEntries( Object.entries( SURFACES ).map( ( [ id, { label } ] ) => [ label, id ] ) ), 'none (just flatten)': 'none' };
// A little above the flattened ground, so the surface covers it; the depth bias does the rest.
const SURFACE_LIFT = 0.03;
// How deep a surfaced pad's sides go (m): where the ground round it falls away, the pad shows as
// built up on it rather than a sheet in the air.
const SURFACE_SIDES = 2.5;

// Google's mesh is made of large triangles, and ones crossing an area's edge are pressed down on the
// inside and left up on the outside, so they slope up over the surface near its edges. The surface is
// drawn over them: after the ground (renderOrder 0: Google's tiles, each tile a group of its own, so
// group orders can't do it) and before what's placed (models.js's PLACED_ORDER), as if this much
// nearer the camera (m, plus a share of the distance), without writing its own depth, so what's
// placed on it is drawn against the ground as it is and stands on it, and a building in front still
// hides it.
const SURFACE_ORDER = 0.5;
const SURFACE_BIAS = 1.5;
const SURFACE_BIAS_SHARE = 0.01;
const SURFACE_DEPTH = /* glsl */`
	#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )

		gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( max( 1.0, vFragDepth * ${ ( 1 - SURFACE_BIAS_SHARE ).toFixed( 4 ) } - ${ SURFACE_BIAS.toFixed( 2 ) } ) ) * logDepthBufFC * 0.5;

	#endif
`;
const overGround = shader => {

	shader.fragmentShader = shader.fragmentShader.replace( '#include <logdepthbuf_fragment>', SURFACE_DEPTH );

};

const surfaceMaterials = new Map();
function surfaceMaterial( id ) {

	if ( surfaceMaterials.has( id ) ) return surfaceMaterials.get( id );
	// { top, sides }
	const spec = SURFACES[ id ];
	const map = new CanvasTexture( drawSurface( spec ) );
	map.wrapS = map.wrapT = RepeatWrapping;
	map.colorSpace = SRGBColorSpace;
	map.anisotropy = 8;
	// Unlit, like Google's photo-textured mesh around it, so it matches by day and night alike.
	const material = new MeshBasicMaterial( { map, depthWrite: false } );
	const [ fine, middle, broad ] = spec.detail ?? DETAIL;
	const uniforms = { surfaceDetail: { value: detailTexture() }, surfaceTile: { value: spec.tile }, surfaceStrength: { value: new Vector3( fine, middle, broad ) } };
	material.onBeforeCompile = shader => {

		overGround( shader );
		withDetail( shader, uniforms );

	};

	material.customProgramCacheKey = () => 'flatten-surface';
	material.userData.shared = true;
	// Its sides, a shade darker (the pad's edge in its own shadow), drawn as anything else is.
	const sides = new MeshBasicMaterial( { map, color: 0xa8a8a8 } );
	sides.onBeforeCompile = shader => withDetail( shader, uniforms );
	sides.customProgramCacheKey = () => 'flatten-surface-sides';
	sides.userData.shared = true;
	surfaceMaterials.set( id, { top: material, sides } );
	return surfaceMaterials.get( id );

}

// The surface's detail (see DETAIL), in its shader: the texture's coordinates are metres over the
// tile (buildSurface), so times the tile they're metres, and each layer is sampled at its own size,
// turned, and brightens or darkens the surface round its middle grey.
const DETAIL_FAR = 120;
function withDetail( shader, uniforms ) {

	Object.assign( shader.uniforms, uniforms );
	shader.vertexShader = shader.vertexShader
		.replace( '#include <common>', '#include <common>\nvarying float vSurfaceFar;' )
		.replace( '#include <project_vertex>', '#include <project_vertex>\nvSurfaceFar = - mvPosition.z;' );
	shader.fragmentShader = shader.fragmentShader
		.replace( '#include <common>', `#include <common>
			uniform sampler2D surfaceDetail;
			uniform float surfaceTile;
			uniform vec3 surfaceStrength;
			varying float vSurfaceFar;` )
		.replace( '#include <map_fragment>', `#include <map_fragment>
			#ifdef USE_MAP
				vec2 metres = vMapUv * surfaceTile;
				float near = 1.0 - smoothstep( ${ ( DETAIL_FAR * 0.25 ).toFixed( 1 ) }, ${ DETAIL_FAR.toFixed( 1 ) }, vSurfaceFar );
				float fine = texture2D( surfaceDetail, mat2( 0.8, 0.6, - 0.6, 0.8 ) * metres / 1.7 ).r;
				float middle = texture2D( surfaceDetail, mat2( 0.28, - 0.96, 0.96, 0.28 ) * metres / 11.3 ).r;
				float broad = texture2D( surfaceDetail, mat2( - 0.5, 0.866, - 0.866, - 0.5 ) * metres / 47.0 ).r;
				diffuseColor.rgb *= ( 1.0 + surfaceStrength.x * near * ( fine - 0.45 ) * 2.0 )
					* ( 1.0 + surfaceStrength.y * ( middle - 0.45 ) * 2.0 )
					* ( 1.0 + surfaceStrength.z * ( broad - 0.45 ) * 2.0 );
			#endif` );

}

// The detail's texture: soft blotches over four sizes, with pebbles on them (bright tops, dark
// undersides), seamless, made once. Its average is a little under middle grey (0.45).
let detail = null;
function detailTexture() {

	if ( detail ) return detail;
	const size = 256;
	let seed = 4242;
	const random = () => ( ( seed = Math.imul( seed ^ ( seed >>> 15 ), 0x2c1b3c6d ) + 0x6d2b79f5 | 0 ) >>> 0 ) / 0x100000000;
	const field = new Float32Array( size * size );
	for ( let octave = 0; octave < 4; octave ++ ) {

		const cells = 4 << octave;
		const values = Array.from( { length: cells * cells }, random );
		for ( let y = 0; y < size; y ++ ) for ( let x = 0; x < size; x ++ ) {

			const fx = x / size * cells, fy = y / size * cells;
			const ix = Math.floor( fx ), iy = Math.floor( fy );
			const sx = ( fx - ix ) ** 2 * ( 3 - 2 * ( fx - ix ) ), sy = ( fy - iy ) ** 2 * ( 3 - 2 * ( fy - iy ) );
			const v = ( i, j ) => values[ ( ( iy + j ) % cells ) * cells + ( ix + i ) % cells ];
			field[ y * size + x ] += ( ( v( 0, 0 ) * ( 1 - sx ) + v( 1, 0 ) * sx ) * ( 1 - sy ) + ( v( 0, 1 ) * ( 1 - sx ) + v( 1, 1 ) * sx ) * sy ) / ( 2 ** octave ) * 0.48;

		}

	}

	for ( let i = 0; i < 700; i ++ ) {

		const cx = random() * size, cy = random() * size, r = 0.8 + random() ** 3 * 3.5;
		for ( let y = Math.floor( cy - r - 2 ); y <= cy + r + 2; y ++ ) for ( let x = Math.floor( cx - r - 2 ); x <= cx + r + 2; x ++ ) {

			const d = Math.hypot( x - cx, y - cy ) / r;
			const k = ( ( y + size ) % size ) * size + ( x + size ) % size;
			if ( d < 1 ) field[ k ] += 0.25 * ( 1 - d * d ) * ( 1 - 0.6 * ( y - cy ) / r );
			else if ( d < 1.6 && y > cy ) field[ k ] -= 0.14 * ( 1.6 - d );

		}

	}

	const data = new Uint8Array( size * size );
	for ( let i = 0; i < data.length; i ++ ) data[ i ] = MathUtils.clamp( Math.round( field[ i ] * 255 ), 0, 255 );
	detail = new DataTexture( data, size, size, RedFormat, UnsignedByteType );
	detail.wrapS = detail.wrapT = RepeatWrapping;
	detail.minFilter = LinearMipmapLinearFilter;
	detail.magFilter = LinearFilter;
	detail.generateMipmaps = true;
	detail.anisotropy = 8;
	detail.needsUpdate = true;
	return detail;

}

// A seamless square of the surface: its average colour, then grains scattered over it (wrapped
// round the edges so repeats don't show a seam), and saw-cut joints for concrete.
export function drawSurface( { colour, grain, speck, size, joints, shade, angular } ) {

	const N = 256;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = N;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = colour;
	ctx.fillRect( 0, 0, N, N );
	// The same pattern every time, so a layout looks the same on each load.
	let seed = 12345;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const count = Math.round( N * N * speck * 0.12 );
	for ( let i = 0; i < count; i ++ ) {

		const x = random() * N;
		const y = random() * N;
		const r = size[ 0 ] + random() * ( size[ 1 ] - size[ 0 ] );
		const fill = grain[ Math.floor( random() * grain.length ) ];
		// A stone a little out of round (big ones more so), the same shape each time.
		const squash = shade || angular ? 0.75 + random() * 0.25 : 1;
		const tilt = shade || angular ? random() * Math.PI : 0;
		// Broken rock: six to eight corners at uneven distances.
		const sides = angular ? 6 + Math.floor( random() * 3 ) : 0;
		const corners = angular ? Array.from( { length: sides }, ( _, i ) => [ ( i + random() * 0.6 ) / sides * Math.PI * 2, 0.7 + random() * 0.4 ] ) : null;
		for ( const dx of [ - N, 0, N ] ) for ( const dy of [ - N, 0, N ] ) {

			const cx = x + dx, cy = y + dy;
			if ( cx + r * 1.3 < 0 || cx - r * 1.3 > N || cy + r * 1.3 < 0 || cy - r * 1.3 > N ) continue;
			const stone = ( ox, oy, k ) => {

				ctx.beginPath();
				if ( corners ) {

					for ( const [ a, d ] of corners ) {

						const u = Math.cos( a + tilt ) * r * k * d, v = Math.sin( a + tilt ) * r * k * d * squash;
						ctx.lineTo( cx + ox + u, cy + oy + v );

					}

					ctx.closePath();

				} else ctx.ellipse( cx + ox, cy + oy, r * k, r * k * squash, tilt, 0, Math.PI * 2 );
				ctx.fill();

			};

			if ( shade ) {

				// Its shadow down and to the right, the stone, and light on its upper left.
				ctx.fillStyle = 'rgba( 25, 22, 18, 0.45 )';
				stone( r * 0.18, r * 0.22, 1.05 );
				ctx.fillStyle = fill;
				stone( 0, 0, 1 );
				ctx.fillStyle = `rgba( 255, 255, 255, ${ corners ? 0.09 : 0.14 } )`;
				stone( - r * 0.25, - r * 0.28, 0.5 );

			} else {

				ctx.fillStyle = fill;
				stone( 0, 0, 1 );

			}

		}

	}

	if ( joints ) {

		ctx.strokeStyle = 'rgba( 70, 68, 64, 0.55 )';
		ctx.lineWidth = 1.5;
		ctx.strokeRect( 0.75, 0.75, N - 1.5, N - 1.5 );

	}

	return canvas;

}

// The surface over an area's floor: one plane with its texture repeating every `tile` metres, and
// its four sides going down SURFACE_SIDES. On a graded area (`offset`, its height at (x, z) in the
// area's frame) the plane is a grid lying on the graded shape, and the sides are a thin edge along
// it: the batters terrain.js draws round it take the place of deep sides.
function buildSurface( width, length, id, offset = null, sides = SURFACE_SIDES, outline = null ) {

	const { tile } = SURFACES[ id ];
	const materials = surfaceMaterial( id );
	const group = new Group();
	const geometry = outline ? outlineSheet( outline, offset, gradeCell( width, length ) ) : offset ? gradedPlane( width, length, offset ) : new PlaneGeometry( width, length ).rotateX( - Math.PI / 2 );
	const uv = geometry.attributes.uv;
	for ( let i = 0; i < uv.count; i ++ ) uv.setXY( i, uv.getX( i ) * width / tile, uv.getY( i ) * length / tile );
	const top = new Mesh( geometry, materials.top );
	top.name = `${ SURFACES[ id ].name } surface`;
	top.position.y = SURFACE_LIFT;
	// After Google's tiles and before what's placed (see SURFACE_BIAS).
	top.renderOrder = SURFACE_ORDER;
	group.add( top );
	const depth = offset ? GRADED_SIDES : sides;
	if ( outline ) {

		// Its sides along each edge of its outline, the texture running along them.
		const mesh = new Mesh( outlineSides( outline, depth, offset, tile ), materials.sides );
		mesh.position.y = SURFACE_LIFT;
		group.add( mesh );

	}

	for ( const [ along, across, x, z, turn ] of outline ? [] : [ [ width, length, 0, length / 2, 0 ], [ width, length, 0, - length / 2, Math.PI ], [ length, width, width / 2, 0, Math.PI / 2 ], [ length, width, - width / 2, 0, - Math.PI / 2 ] ] ) {

		const side = offset ? gradedSide( along, depth, x, z, turn, offset ) : new PlaneGeometry( along, depth );
		const sideUv = side.attributes.uv;
		for ( let i = 0; i < sideUv.count; i ++ ) sideUv.setXY( i, sideUv.getX( i ) * along / tile, sideUv.getY( i ) * depth / tile );
		const mesh = new Mesh( side, materials.sides );
		mesh.position.set( x, SURFACE_LIFT - ( offset ? 0 : depth / 2 ), z );
		mesh.rotation.y = turn;
		group.add( mesh );

	}

	// Not what's walked and driven on: the ground under it is (terrain.js holds an area's floor in
	// chunks of its own, built up where the pad is over lower ground), 3 cm below its top.
	group.traverse( o => o.userData.noCollide = true );
	return group;

}

// How finely a graded area's surface (and the shape Google's mesh is pressed onto) follows its
// shape: about a cell a metre, at most GRADE_CELLS a side, always an even number so a crown's ridge
// runs along a row of vertices.
const GRADE_CELLS = 96;
const GRADED_SIDES = 0.25;
function gradeCells( size ) {

	return Math.min( GRADE_CELLS, Math.max( 2, Math.ceil( size / 1.5 / 2 ) * 2 ) );

}

// A width × length grid lying flat (x across, z along), each vertex at offset( x, z ).
function gradedPlane( width, length, offset ) {

	const geometry = new PlaneGeometry( width, length, gradeCells( width ), gradeCells( length ) ).rotateX( - Math.PI / 2 );
	const position = geometry.attributes.position;
	for ( let i = 0; i < position.count; i ++ ) position.setY( i, offset( position.getX( i ), position.getZ( i ) ) );
	geometry.computeVertexNormals();
	return geometry;

}

// One side of a graded surface's edge: a strip `depth` deep hanging from the edge, which runs
// `along` metres through (x, z) turned by `turn`, as the flat sides are.
function gradedSide( along, depth, x, z, turn, offset ) {

	const geometry = new PlaneGeometry( along, depth, gradeCells( along ), 1 );
	const position = geometry.attributes.position;
	const c = Math.cos( turn ), sn = Math.sin( turn );
	for ( let i = 0; i < position.count; i ++ ) {

		// Where along the edge this vertex is, in the area's frame (the strip's x turned by `turn`).
		const a = position.getX( i );
		const top = position.getY( i ) > 0;
		const y = offset( x + a * c, z - a * sn );
		position.setY( i, top ? y : y - depth );

	}

	return geometry;

}

// How finely a graded area shaped by its points is cut (m): as gradeCells cuts a rectangle.
function gradeCell( width, length ) {

	return Math.max( width / gradeCells( width ), length / gradeCells( length ) );

}

// A sheet over an outline ([ x, z ] corners in the area's frame), facing up: its triangles, or on a
// graded area those cut into `cell` m squares (polygon.js gridTriangles), each vertex at
// offset( x, z ). Its uvs run 0 to 1 over the box round it, as a rectangle's plane's do.
function outlineSheet( outline, offset = null, cell = 1.5 ) {

	const triangles = offset ? gridTriangles( outline, cell ) : triangulate( outline ).map( t => t.map( i => outline[ i ] ) );
	const { minX, maxX, minY, maxY } = polygonBounds( outline );
	const w = maxX - minX || 1, l = maxY - minY || 1;
	const positions = [], uvs = [], indices = [];
	const seen = new Map();
	const vertex = ( [ x, z ] ) => {

		const key = `${ Math.round( x * 1000 ) },${ Math.round( z * 1000 ) }`;
		let i = seen.get( key );
		if ( i === undefined ) {

			i = positions.length / 3;
			seen.set( key, i );
			positions.push( x, offset ? offset( x, z ) : 0, z );
			uvs.push( ( x - minX ) / w, 1 - ( z - minY ) / l );

		}

		return i;

	};

	for ( const [ a, b, c ] of triangles ) {

		// Facing up: (b - a) × (c - a) has y > 0.
		const up = ( b[ 1 ] - a[ 1 ] ) * ( c[ 0 ] - a[ 0 ] ) - ( b[ 0 ] - a[ 0 ] ) * ( c[ 1 ] - a[ 1 ] ) > 0;
		const [ ia, ib, ic ] = [ vertex( a ), vertex( b ), vertex( c ) ];
		if ( ia === ib || ib === ic || ia === ic ) continue;
		indices.push( ...( up ? [ ia, ib, ic ] : [ ia, ic, ib ] ) );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( positions ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uvs ), 2 ) );
	geometry.setIndex( indices );
	geometry.computeVertexNormals();
	return geometry;

}

// Strips `depth` deep hanging from each edge of an outline, facing out: straight down from it, or
// on a graded area from its shape along the edge (offset), cut about every 1.5 m to follow it. Its
// uvs in metres over `tile`, along the edge and down.
function outlineSides( outline, depth, offset = null, tile = 1 ) {

	const turn = winding( outline );
	const positions = [], uvs = [], indices = [];
	const n = outline.length;
	for ( let i = 0; i < n; i ++ ) {

		const [ ax, az ] = outline[ i ], [ bx, bz ] = outline[ ( i + 1 ) % n ];
		const run = Math.hypot( bx - ax, bz - az );
		const steps = offset ? Math.max( 1, Math.ceil( run / 1.5 ) ) : 1;
		const start = positions.length / 3;
		for ( let k = 0; k <= steps; k ++ ) {

			const x = ax + ( bx - ax ) * k / steps, z = az + ( bz - az ) * k / steps;
			const y = offset ? offset( x, z ) : 0;
			positions.push( x, y, z, x, y - depth, z );
			uvs.push( run * k / steps / tile, 0, run * k / steps / tile, - depth / tile );

		}

		// Out from an edge (dx, dz) is (dz, -dx) round an outline going anticlockwise in (x, z)
		// (winding 1), and the other way otherwise: each quad's corners in the order that faces it out.
		for ( let k = 0; k < steps; k ++ ) {

			const top0 = start + 2 * k, bottom0 = top0 + 1, top1 = top0 + 2, bottom1 = top0 + 3;
			if ( turn > 0 ) indices.push( top0, top1, bottom0, top1, bottom1, bottom0 );
			else indices.push( top0, bottom0, top1, top1, bottom0, bottom1 );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( positions ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uvs ), 2 ) );
	geometry.setIndex( indices );
	geometry.computeVertexNormals();
	return geometry;

}

// An outline stood up from y = bottom to y = top: its sides and both ends, for a bare area's red
// volume and the lines round it.
function outlinePrism( outline, bottom, top ) {

	const sides = outlineSides( outline, top - bottom );
	sides.translate( 0, top, 0 );
	const caps = [ outlineSheet( outline ), outlineSheet( outline ) ];
	caps[ 0 ].translate( 0, top, 0 );
	caps[ 1 ].translate( 0, bottom, 0 );
	const positions = [], indices = [];
	for ( const part of [ sides, ...caps ] ) {

		const offset = positions.length / 3;
		positions.push( ...part.attributes.position.array );
		indices.push( ...part.index.array.map( i => i + offset ) );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( positions ), 3 ) );
	geometry.setIndex( indices );
	geometry.computeVertexNormals();
	return geometry;

}

// --- temporary fencing round an area ---------------------------------------------------------
//
// An area can be fenced all round its edge, with `gates` entrances. The kinds:
//   mesh        10 ft chain-link panels on feet, see-through
//   screened    the same with a green privacy screen facing out (or `screened-black`)
//   mesh-silt   chain-link panels with a silt fence along their outside foot
//   silt        silt fence alone: black geotextile on wooden stakes, its foot dug in
//   safety      orange plastic safety fence on steel T-posts, see-through
// An entrance in panel fencing is a 24 ft double drive gate standing open outward; in silt or safety
// fence, a gap. Entrances go one to a side, front first (the side the area faces), then the back,
// right and left, and round again: a fifth goes on the front beside the first. Panels between are
// stretched or squeezed a little so each run ends exactly at a gate or a corner, as crews cut one in
// on site. Every panel is one instance of the panel's parts, so a long fence is a few draw calls.

export const FENCES = {
	none: 'none',
	'temp fence, chain-link (see-through)': 'mesh',
	'temp fence, green privacy screen': 'screened',
	'temp fence, black privacy screen': 'screened-black',
	'temp fence with silt fence at its foot': 'mesh-silt',
	'silt fence only': 'silt',
	'orange safety fence on T-posts (see-through)': 'safety',
};
const PANEL = 10 * 0.3048;
const PANEL_HEIGHT = 6 * 0.3048;
// A double drive gate's opening (m): two 12 ft leaves.
export const GATE_WIDTH = 24 * 0.3048;
const MAX_GATES = 8;
// The fence line, this far in from the area's edge.
const FENCE_INSET = 0.3;
// How far round from closed the gate leaves stand (degrees): wide open, outward.
const GATE_OPEN = 100;
// Kinds that have gates (the others leave a gap) and that are panels.
const PANELLED = [ 'mesh', 'screened', 'screened-black', 'mesh-silt' ];

const fenceMaterial = ( colour, extra = {} ) => {

	const m = new MeshStandardMaterial( { color: colour, roughness: 0.9, ...extra } );
	m.userData.shared = true;
	return m;

};
let fenceMaterials = null;
function fenceMaterialsOf() {

	if ( fenceMaterials ) return fenceMaterials;
	// The safety fence's orange mesh: oval holes, as the extruded plastic has.
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#ff6a13';
	ctx.fillRect( 0, 0, 64, 64 );
	ctx.globalCompositeOperation = 'destination-out';
	for ( const [ x, y ] of [ [ 16, 16 ], [ 48, 16 ], [ 0, 48 ], [ 32, 48 ], [ 64, 48 ] ] ) {

		ctx.beginPath();
		ctx.ellipse( x, y, 14, 11, 0, 0, Math.PI * 2 );
		ctx.fill();

	}

	const map = new CanvasTexture( canvas );
	map.wrapS = map.wrapT = RepeatWrapping;
	map.colorSpace = SRGBColorSpace;
	map.repeat.set( PANEL / 0.1, 1.2 / 0.1 );
	// No smaller copies: averaged down, the holes would fill in and the fence look solid from afar.
	map.generateMipmaps = false;
	map.minFilter = LinearFilter;
	fenceMaterials = {
		green: fenceMaterial( 0x1f3b2a, { side: DoubleSide } ),
		black: fenceMaterial( 0x1b1c1d, { side: DoubleSide } ),
		hem: fenceMaterial( 0x111213 ),
		geotextile: fenceMaterial( 0x161616, { side: DoubleSide, roughness: 1 } ),
		stake: fenceMaterial( 0x9a7a52 ),
		soil: fenceMaterial( 0x5d4a37, { roughness: 1 } ),
		tpost: fenceMaterial( 0x2f5d3a, { metalness: 0.4, roughness: 0.6 } ),
		orange: fenceMaterial( 0xffffff, { map, side: DoubleSide, alphaTest: 0.35, roughness: 0.8 } ),
	};
	return fenceMaterials;

}

const block = ( group, material, [ w, h, d ], [ x, y, z ] ) => {

	const mesh = new Mesh( new BoxGeometry( w, h, d ), material );
	mesh.position.set( x, y + h / 2, z );
	group.add( mesh );
	return mesh;

};

// One panel's length of a fence kind (along x, its outside towards -z), with no stays: a chain-link
// panel stands on its feet, as on most sites.
function fencePiece( style, gate = false ) {

	const m = fenceMaterialsOf();
	const group = new Group();
	if ( PANELLED.includes( style ) ) group.add( fencePanel() );
	if ( style === 'screened' || style === 'screened-black' ) {

		const sh = PANEL_HEIGHT - 0.1;
		block( group, style === 'screened' ? m.green : m.black, [ PANEL - 0.1, sh, 0.004 ], [ 0, 0.13, - 0.025 ] );
		for ( const y of [ 0.13, 0.13 + sh - 0.04 ] ) block( group, m.hem, [ PANEL - 0.1, 0.04, 0.006 ], [ 0, y, - 0.027 ] );

	}

	// Silt fence: 0.75 m of geotextile on stakes every half panel, its foot buried in a trench whose
	// spoil is the strip of soil along it. Along a panel fence, just outside its feet.
	if ( ! gate && ( style === 'silt' || style === 'mesh-silt' ) ) {

		const z = style === 'silt' ? 0 : - 0.45;
		block( group, m.geotextile, [ PANEL, 0.75, 0.01 ], [ 0, 0, z ] );
		for ( const x of [ - PANEL / 4, PANEL / 4 ] ) block( group, m.stake, [ 0.05, 0.95, 0.05 ], [ x, 0, z + 0.04 ] );
		block( group, m.soil, [ PANEL, 0.08, 0.3 ], [ 0, 0, z - 0.17 ] );

	}

	// Safety fence: 1.2 m of orange mesh tied to a T-post at each panel's end.
	if ( style === 'safety' ) {

		const mesh = new Mesh( new PlaneGeometry( PANEL, 1.2 ), m.orange );
		mesh.position.set( 0, 0.65, 0 );
		group.add( mesh );
		block( group, m.tpost, [ 0.05, 1.5, 0.05 ], [ - PANEL / 2, 0, 0.03 ] );

	}

	return group;

}

const fenceTemplates = new Map();
function fenceTemplate( style, gate = false ) {

	// [ { geometry, material, matrix } ]: each part of one panel's length, where it sits in it.
	const key = `${ style }${ gate ? ' gate' : '' }`;
	if ( fenceTemplates.has( key ) ) return fenceTemplates.get( key );
	const piece = fencePiece( style, gate );
	piece.updateMatrixWorld( true );
	const parts = [];
	piece.traverse( o => {

		if ( ! o.isMesh ) return;
		o.geometry.userData.shared = true;
		for ( const m of [ o.material ].flat() ) m.userData.shared = true;
		parts.push( { geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() } );

	} );
	fenceTemplates.set( key, parts );
	return parts;

}

// Where the gates go: for each side (front, back, right, left), how many.
function gatesBySide( gates ) {

	const count = [ 0, 0, 0, 0 ];
	for ( let i = 0; i < gates; i ++ ) count[ i % 4 ] ++;
	return count;

}

// An outline's edges, FENCE_INSET inside it, as buildFence's sides: { from, to, out }.
function outlineSidesOf( outline ) {

	const line = insetPolygon( outline, FENCE_INSET );
	const turn = winding( outline );
	return line.map( ( from, i ) => {

		const to = line[ ( i + 1 ) % line.length ];
		const dx = to[ 0 ] - from[ 0 ], dz = to[ 1 ] - from[ 1 ];
		const run = Math.hypot( dx, dz ) || 1;
		// Out from it (see outlineSides).
		return { from, to, out: [ dz / run * turn, - dx / run * turn ] };

	} );

}

// How many entrances go on each of an outline's edges: one to an edge, the longest first, and round again.
function gatesByEdge( sides, gates ) {

	const count = sides.map( () => 0 );
	const order = sides.map( ( side, i ) => [ Math.hypot( side.to[ 0 ] - side.from[ 0 ], side.to[ 1 ] - side.from[ 1 ] ), i ] ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] );
	for ( let i = 0; i < gates; i ++ ) count[ order[ i % order.length ][ 1 ] ] ++;
	return count;

}

// On a graded area `offset` gives the ground's height at (x, z) in the area's frame: each panel
// stands on it, tilted to the ground under its two ends, and each gate leaf at its hinge. An area
// shaped by its points (`outline`, its [ x, z ] corners) is fenced along each of its edges, FENCE_INSET
// inside, its entrances one to an edge, the longest first, and round again.
export function buildFence( width, length, style, gates = 0, offset = null, outline = null ) {

	const group = new Group();
	group.name = 'Temporary fence';
	if ( ! Object.values( FENCES ).includes( style ) || style === 'none' ) return group;
	const w = Math.max( 0.5, width / 2 - FENCE_INSET );
	const l = Math.max( 0.5, length / 2 - FENCE_INSET );
	// Each side from one corner to the next, going round, with the way out from it: the front is -z.
	const sides = outline ? outlineSidesOf( outline ) : [
		{ from: [ - w, - l ], to: [ w, - l ], out: [ 0, - 1 ] },
		{ from: [ w, l ], to: [ - w, l ], out: [ 0, 1 ] },
		{ from: [ w, - l ], to: [ w, l ], out: [ 1, 0 ] },
		{ from: [ - w, l ], to: [ - w, - l ], out: [ - 1, 0 ] },
	];
	const count = Math.min( MAX_GATES, Math.max( 0, Math.round( gates ) ) );
	const perSide = outline ? gatesByEdge( sides, count ) : gatesBySide( count );
	const placements = [];
	const leaves = [];
	const yAxis = new Vector3( 0, 1, 0 );
	const zAxis = new Vector3( 0, 0, 1 );
	const place = ( x, z, yaw, stretch, into = placements, hinge = null ) => {

		const turn = new Quaternion().setFromAxisAngle( yAxis, yaw );
		let y = 0;
		if ( offset ) {

			// The piece runs along its own x, which the turn points along (cos yaw, -sin yaw).
			const half = stretch * PANEL / 2;
			const ex = Math.cos( yaw ) * half, ez = - Math.sin( yaw ) * half;
			const a = offset( x - ex, z - ez ), b = offset( x + ex, z + ez );
			y = hinge ? offset( ...hinge ) : ( a + b ) / 2;
			if ( ! hinge ) turn.multiply( new Quaternion().setFromAxisAngle( zAxis, Math.atan2( b - a, 2 * half ) ) );

		}

		into.push( new Matrix4().compose( new Vector3( x, y, z ), turn, new Vector3( stretch, 1, 1 ) ) );

	};

	sides.forEach( ( side, i ) => {

		const [ ax, az ] = side.from, [ bx, bz ] = side.to;
		const run = Math.hypot( bx - ax, bz - az );
		// (A very short edge of an outline, inset to nothing: no fence.)
		if ( run < 0.3 ) return;
		const dx = ( bx - ax ) / run, dz = ( bz - az ) / run;
		// A panel's outside (-z, where the screen hangs and the silt fence runs) faces out.
		const yaw = Math.atan2( - side.out[ 0 ], - side.out[ 1 ] );
		// The openings along this side, spread evenly, never wider than it.
		const n = perSide[ i ];
		const gate = Math.min( GATE_WIDTH, run / Math.max( 1, n ) * 0.8 );
		const openings = Array.from( { length: n }, ( _, k ) => ( k + 0.5 ) / n * run ).map( at => [ at - gate / 2, at + gate / 2 ] );
		// Fence between the openings.
		let start = 0;
		for ( const [ a, b ] of [ ...openings, [ run, run ] ] ) {

			const stretch = a - start;
			if ( stretch > 0.3 ) {

				const panels = Math.max( 1, Math.round( stretch / PANEL ) );
				const each = stretch / panels;
				for ( let k = 0; k < panels; k ++ ) {

					const at = start + ( k + 0.5 ) * each;
					place( ax + dx * at, az + dz * at, yaw, each / PANEL );

				}

			}

			start = b;

		}

		// Each gate's two leaves, hinged at the opening's ends and swung out (panel fences only).
		for ( const [ a, b ] of PANELLED.includes( style ) ? openings : [] ) {

			const leaf = ( b - a ) / 2;
			for ( const [ hinge, toward ] of [ [ a, 1 ], [ b, - 1 ] ] ) {

				const hx = ax + dx * hinge, hz = az + dz * hinge;
				// Closed, the leaf runs from the hinge along the side; open, it turns out of the area.
				const swing = MathUtils.degToRad( GATE_OPEN ) * toward * ( ( dx * side.out[ 1 ] - dz * side.out[ 0 ] ) > 0 ? 1 : - 1 );
				const ux = dx * toward, uz = dz * toward;
				const c = Math.cos( swing ), sn = Math.sin( swing );
				const ox = ux * c + uz * sn, oz = - ux * sn + uz * c;
				place( hx + ox * leaf / 2, hz + oz * leaf / 2, yaw + swing, leaf / PANEL, leaves, [ hx, hz ] );

			}

		}

	} );

	for ( const [ list, parts ] of [ [ placements, fenceTemplate( style ) ], [ leaves, leaves.length ? fenceTemplate( style, true ) : [] ] ] ) for ( const part of parts ) {

		if ( ! list.length ) continue;
		const mesh = new InstancedMesh( part.geometry, part.material, list.length );
		list.forEach( ( m, i ) => mesh.setMatrixAt( i, new Matrix4().multiplyMatrices( m, part.matrix ) ) );
		mesh.instanceMatrix.needsUpdate = true;
		mesh.computeBoundingSphere();
		mesh.castShadow = true;
		mesh.userData.noCollide = true;
		group.add( mesh );

	}

	return group;

}

// The zone as drawn in build mode: a see-through volume over the area, with a floor you can
// click to select it, up to its height limit if it has one (with a blue ceiling: what's above is
// left alone). None of it blocks walking or driving. A graded area's floor and ceiling lie on its
// shape (grade.js), and its volume reaches from the lowest point of it. One shaped by its points
// (`outline`, its [ x, z ] corners) is that shape all through: its volume, floor, pad and fence.
export function buildZone( width, length, height = 0, surface = 'none', fence = 'none', gates = 0, grading = null, sides = SURFACE_SIDES, outline = null ) {

	const group = new Group();
	group.name = SURFACES[ surface ] ? `${ SURFACES[ surface ].name } pad` : 'Flattened area';
	group.userData.zone = true;
	// grading: { params, slope } of a graded area.
	const offset = grading && isGraded( grading.params ) ? ( x, z ) => gradeOffset( grading.params, grading.slope, x, z ) : null;
	const range = offset ? gradeRange( grading.params, grading.slope ) : { min: 0, max: 0 };

	const top = ( height > 0 ? height : VOLUME_HEIGHT ) + range.max - range.min;
	const volume = new Mesh( outline ? outlinePrism( outline, - top / 2, top / 2 ) : new BoxGeometry( width, top, length ), fillMaterial );
	volume.position.y = range.min + top / 2;
	volume.raycast = () => {};
	const edges = new LineSegments( new EdgesGeometry( volume.geometry ), edgeMaterial );
	edges.position.copy( volume.position );
	edges.raycast = () => {};

	const sheet = () => outline ? outlineSheet( outline, offset, gradeCell( width, length ) ) : offset ? gradedPlane( width, length, offset ) : new PlaneGeometry( width, length ).rotateX( - Math.PI / 2 );
	const floor = new Mesh( sheet(), floorMaterial );
	floor.position.y = 0.05;
	floor.renderOrder = 1;

	for ( const mesh of [ volume, edges, floor ] ) mesh.userData.noCollide = true;
	// The red box is only for laying a bare area out: shown in build mode (see models.js). A
	// surfaced one is just its gravel, asphalt or concrete (clicked on to select it), no box.
	for ( const mesh of [ volume, edges, floor ] ) mesh.userData.buildOnly = true;
	if ( SURFACES[ surface ] ) group.add( buildSurface( width, length, surface, offset, sides, outline ) );
	else group.add( volume, edges, floor );
	if ( fence !== 'none' ) group.add( buildFence( width, length, fence, gates, offset, outline ) );
	if ( height > 0 ) {

		const ceiling = new Mesh( sheet(), ceilingMaterial );
		ceiling.position.y = height;
		ceiling.raycast = () => {};
		ceiling.userData.noCollide = true;
		ceiling.userData.buildOnly = true;
		group.add( ceiling );

	}

	return group;

}

// What was fitted kept in an area's params while it's open (see the top): { gx, gz } and, for the
// smoothed ground, its smoothing and grid (the same object, so what's made from it is kept), or null.
function fitOf( fit ) {

	if ( ! Number.isFinite( fit?.gx ) || ! Number.isFinite( fit?.gz ) ) return null;
	return Array.isArray( fit.grid?.h ) ? fit : { gx: fit.gx, gz: fit.gz };

}

// Grades whose shape depends on the ground under them, and so on what was fitted.
const FITTED = [ 'follow', 'plane', 'terraces' ];
const graded = p => isGraded( p );

registerKind( ZONE_ID, {
	label: 'Flattened area',
	layer: 'Flatten areas',
	// A level pad raised over the ground shows its sides down to it (as deep as it's raised, or
	// FINISHED's worth for an exact height, which may be anywhere; they're in the ground below it).
	build: params => buildZone( params.width, params.length, limitOf( params ), params.surface, params.fence, params.gates, { params, slope: params.fit }, SURFACE_SIDES + ( params.finished !== null ? MAX_SIDES : Math.max( 0, params.raise ) ), areaOutline( params ) ),
	// Areas saved before surfaces existed have none, and are saved again without one.
	// And without a fence, which areas saved without one leave out of what's saved. And level,
	// as areas saved before grading were, with nothing about grading saved. And rectangles, as
	// areas saved before they could be shaped by their points were, with no points saved.
	normalize: p => normalizeArea( p ),
	// A height limit is saved as it always was (the height, with nothing else); auto as keep.
	save: ( { surface, fence, gates, grade, fall, toward, ridgeAlong, steps, maxGrade, smoothing, batter, fit, keep, height, raise, finished, points, ...rest } ) => ( {
		...rest, height: keep === 'height' ? height : 0, ...( keep === 'auto' ? { keep } : {} ),
		...( finished !== null ? { finished } : raise ? { raise } : {} ),
		...( surface === 'none' ? {} : { surface } ), ...( fence === 'none' ? {} : { fence, gates } ),
		...saveGrade( { grade, fall, toward, ridgeAlong, steps, maxGrade, smoothing, batter } ),
		...( points ? { points } : {} ),
	} ),
	// Down to the lowest ground around it as Google made it, so flattening doesn't drag it lower, and
	// whatever stands in it is cleared. A surfaced one (a pad of gravel, asphalt or concrete) at the
	// ground's usual height round it instead, so it isn't a pit; what stands on it is pressed flat
	// all the same, and what's lower is under the pad. A graded one at the middle of a plane fitted
	// through the ground under it, which a graded area lies along; one that follows the ground at
	// the middle of the ground smoothed (snapSmoothing: models.js reads it on a finer grid).
	snap: p => graded( p ) ? 'plane-original' : SURFACES[ p.surface ] ? 'median-original' : 'lowest-original',
	snapSmoothing: p => p.grade === 'follow' ? p.smoothing : 0,
	// Raised or lowered from the ground it snaps to, or at an exact height (models.js snap()).
	snapLift: ( p, ground ) => liftOf( p, ground ),
	snapRect: ( { width, length } ) => ( { width, length } ),
	solid: false,
	buildOnly: true,
	// A surfaced area's gravel or asphalt stays in view outside build mode (it has no red box).
	shownOutsideBuild: params => params.surface !== 'none' || params.fence !== 'none',
	altersMap: true,
	fields: [
		{ key: 'surface', label: 'surface', options: SURFACE_OPTIONS, size: true, editor: true },
		{ key: 'fence', label: 'fence', options: FENCES, size: true, editor: true },
		{ key: 'gates', label: 'entrances (24 ft)', min: 0, max: MAX_GATES, step: 1, size: true, when: p => p.fence !== 'none' },
		// A rectangle, or shaped by its points (a handle on each corner, handles.js). Back to a
		// rectangle, it's the box round them (and no longer graded by their heights).
		{ key: 'shape', label: 'shape', options: SHAPES, size: true, wide: true, undoable: true, get: p => p.points ? 'points' : 'rect', patch: ( v, p ) => v === 'points' ? { points: rectPoints( p ) } : { points: null, ...( p.grade === 'points' ? { grade: 'follow' } : {} ) } },
		// Its points by the numbers (placement.js): east and north, each edge's length and each
		// corner's angle, to type in, and points added mid-edge or taken out.
		{ key: 'points', label: 'points (E, N from the site point)', type: 'points', size: true, when: p => !! p.points },
		{ key: 'width', label: 'width (m)', min: 1, step: 0.5, size: true, when: p => ! p.points },
		{ key: 'length', label: 'length (m)', min: 1, step: 0.5, size: true, when: p => ! p.points },
		{ key: 'keep', label: 'keep what\'s overhead', options: KEEPS, size: true, editor: true },
		// 0 flattens everything above the floor, as areas always did (and saved ones still do).
		{ key: 'height', label: 'flatten up to (m above the floor)', min: 0, max: MAX_HEIGHT, step: 0.5, size: true, when: p => p.keep === 'height' },
		{ key: 'grade', label: 'ground', options: GRADES, size: true, editor: true },
		{ key: 'smoothing', label: 'smoothing (m)', min: SMOOTHING.min, max: SMOOTHING.max, step: SMOOTHING.step, size: true, when: p => p.grade === 'follow' },
		{ key: 'maxGrade', label: 'steepest (%, 0 = as the ground)', min: 0, max: MAX_GRADE, step: 0.5, size: true, when: p => p.grade === 'follow' || p.grade === 'plane' },
		{ key: 'fall', label: 'fall (%)', min: FALL.min, max: FALL.max, step: FALL.step, size: true, when: p => [ 'slope', 'ridge', 'valley' ].includes( p.grade ) },
		{ key: 'toward', label: 'falling toward', options: TOWARD, size: true, when: p => p.grade === 'slope' },
		{ key: 'ridgeAlong', label: p => p.grade === 'valley' ? 'swale runs' : 'ridge runs', options: RIDGE_ALONG, size: true, when: p => p.grade === 'ridge' || p.grade === 'valley' },
		{ key: 'steps', label: 'benches', min: STEPS.min, max: STEPS.max, step: 1, size: true, when: p => p.grade === 'terraces' },
		{ key: 'batter', label: 'edge batters (h : v)', options: BATTERS, size: true, when: graded },
		// Each point's height (m from the area's height), blank for none: what the 'by points' grade
		// goes through. Setting one picks that grade.
		...Array.from( { length: MAX_POINTS }, ( _, i ) => ( {
			key: `point${ i + 1 }`,
			type: 'text',
			group: 'heights at its points (m)',
			label: p => `point ${ i + 1 }${ p.grade === 'points' ? '' : ' (by points)' }`,
			when: p => p.points?.length > i,
			get: p => Number.isFinite( p.points?.[ i ]?.[ 2 ] ) ? p.points[ i ][ 2 ].toFixed( 2 ) : '',
			placeholder: p => p.points?.length > i ? `${ pointHeights( p )[ i ].toFixed( 2 ) } (none set)` : '',
			patch: ( v, p ) => withHeight( p, i, v ),
			undoable: true,
		} ) ),
		// Raising and lowering it (raise.js keeps each change for undo): from the ground's height, or
		// an exact finished height, as 'up' (m above the site's origin), which stays where it is
		// wherever the area goes.
		{ key: 'raise', label: 'raise / lower (m)', step: 0.01, nudge: RAISE.nudge, undoable: true, when: p => p.finished === null },
		{ key: 'exact', label: 'exact finished height', type: 'boolean', undoable: true, get: p => p.finished !== null, patch: ( on, p, entry ) => on ? { finished: entry.state.up } : { finished: null, raise: clampRaise( entry.state.up - ( entry.groundUp ?? entry.state.up ) ) } },
		{ key: 'finished', label: 'finished height (m, as up)', step: 0.01, nudge: RAISE.nudge, undoable: true, when: p => p.finished !== null, get: p => p.finished ?? 0, patch: v => ( { finished: v } ) },
	],
	actions: [
		{ label: 'Back to the ground\'s height', undoable: true, when: p => p.raise !== 0 || p.finished !== null, run: entry => ( { raise: 0, finished: null } ) },
	],
	// How it's graded, and the earth it moves (terrain.js works it out with the batters, as
	// gradeVolume on the entry). Too large for that, it's only pressed down onto its shape.
	readouts: [
		{ label: 'grade', get: entry => graded( entry.params ) ? describeGrade( entry.params, entry.params.fit ?? entry.groundSlope, entry.state.heading ) + ( pressedOnly( entry.params ) ? ` (over ${ MAX_GRADED_SIDE } m: pressed down only, no batters or earth reckoned)` : '' ) : '' },
		{ label: 'cut (bank)', get: entry => graded( entry.params ) && entry.gradeVolume ? `${ Math.round( entry.gradeVolume.cut ).toLocaleString( 'en-CA' ) } m³` : '' },
		{ label: 'fill (compacted)', get: entry => graded( entry.params ) && entry.gradeVolume ? `${ Math.round( entry.gradeVolume.fill ).toLocaleString( 'en-CA' ) } m³` : '' },
		{ label: 'raised / lowered', get: entry => describeRaise( entry ) },
	],
	// A box is cheap to rebuild, and the flattening itself catches up a few times a second.
	resize: {
		// A rectangle's corners and edges resize it; one shaped by its points has a handle on each
		// point, a plus on each edge (the last to the first too: closed), and an edge may not cross another.
		shape: p => p.points ? 'points' : 'rect',
		closed: true,
		points: p => p.points ?? [],
		// Dragged up or down with Alt, a point's height is set, which picks the 'by points' grade.
		withPoints: ( p, points, { height = false } = {} ) => points.length > MAX_POINTS ? p : { ...p, points, ...( height && p.grade !== 'points' ? { grade: 'points' } : {} ) },
		valid: p => ! p.points || isSimple( p.points ),
		// Each edge's length written beside it, to type in, and the picked point's angle and place.
		dimensions: true,
		// Each point's handle on the finished ground there.
		heights: entry => ( entry.params.points ?? [] ).map( ( [ e, n ] ) => graded( entry.params ) ? gradeOffset( entry.params, entry.params.fit, e, - n ) : 0 ),
		pointHeight: ( p, i ) => pointHeights( p )[ i ] ?? 0,
		live: true,
		// The arrow in the middle raises and lowers it (handles.js), with what that comes to.
		raise: true,
		raiseLabel: ( p, entry ) => raiseLabel( p, entry ),
		label: ( p, heading = 0 ) => `${ p.points ? `${ p.points.length } points · ${ perimeter( p.points ).toFixed( 1 ) } m round` : `${ p.width.toFixed( 1 ) } × ${ p.length.toFixed( 1 ) } m` } · ${ Math.round( p.points ? polygonArea( p.points ) : p.width * p.length ).toLocaleString( 'en-CA' ) } m²${ SURFACES[ p.surface ] ? ` · ${ SURFACES[ p.surface ].name.toLowerCase() }` : '' }${ graded( p ) ? ` · ${ describeGrade( p, p.fit, heading ) }` : '' }${ p.fence !== 'none' ? ' · fenced' : '' }${ limitOf( p ) > 0 ? ` · up to ${ p.height.toFixed( 1 ) } m` : p.keep === 'auto' ? ' · keeps what\'s overhead' : '' }`,
	},
} );

// The grading the next area drawn gets: the one last chosen for an area, following the ground to
// begin with (areas loaded without one are level, as they were saved).
let nextGrade = 'follow';
export function defaultGrade() {

	return nextGrade;

}

export function rememberGrade( grade ) {

	// Not 'by points', which would shape every rectangle drawn after by its corners.
	if ( Object.values( GRADES ).includes( grade ) && grade !== 'points' ) nextGrade = grade;

}

// The surface the next area drawn gets: the one last chosen for an area, gravel to begin with.
let nextSurface = 'gravel';
export function defaultSurface() {

	return nextSurface;

}

export function rememberSurface( surface ) {

	if ( SURFACES[ surface ] || surface === 'none' ) nextSurface = surface;

}

function clampRaise( v ) {

	return Math.min( RAISE.max, Math.max( RAISE.min, Math.round( ( Number( v ) || 0 ) * 100 ) / 100 ) );

}

// How deep a level pad's sides go below it at most (m), set to an exact height.
const MAX_SIDES = 30;

// How far above the ground's height (as it snaps to it, `ground`) an area is: its raise, or for
// an exact finished height, what that is above it.
export function liftOf( p, ground ) {

	return p.finished !== null && p.finished !== undefined ? p.finished - ground : p.raise ?? 0;

}

// How far an area is now above the ground's height it snapped to (m): 0 before it has snapped.
export function liftNow( entry ) {

	return Number.isFinite( entry.groundUp ) ? entry.state.up - entry.groundUp : entry.params.finished !== null ? 0 : entry.params.raise;

}

const signed = v => `${ v > 0 ? '+' : v < 0 ? '−' : '±' }${ Math.abs( v ).toFixed( 2 ) } m`;

// The P panel's line: '+0.75 m from the ground's height', or the exact height and that.
export function describeRaise( entry ) {

	const p = entry.params;
	const lift = liftNow( entry );
	if ( p.finished !== null ) return `finished at ${ p.finished.toFixed( 2 ) } m (${ signed( lift ) } from the ground's height)`;
	return p.raise ? `${ signed( p.raise ) } from the ground's height` : '';

}

// The label beside the arrow while it's dragged: "+0.75 m (cut 120 m³ / fill 340 m³)", the earth
// moved as terrain.js works it out (a graded area; a level one has no batters).
export function raiseLabel( p, entry ) {

	const lift = p.finished !== null ? p.finished - ( entry?.groundUp ?? p.finished ) : p.raise;
	const head = p.finished !== null ? `finished ${ p.finished.toFixed( 2 ) } m (${ signed( lift ) })` : signed( p.raise );
	const volume = graded( p ) && entry?.gradeVolume;
	return volume ? `${ head } (cut ${ Math.round( volume.cut ).toLocaleString( 'en-CA' ) } m³ / fill ${ Math.round( volume.fill ).toLocaleString( 'en-CA' ) } m³)` : head;

}

function clampSize( v ) {

	return Math.min( 2000, Math.max( 1, Number( v ) || 10 ) );

}

// Every param filled in and clamped (see the kind's normalize).
function normalizeArea( p ) {

	const grading = normalizeGrade( p );
	// 'By points' picked for a rectangle: shaped by its four corners, to set their heights.
	const points = pointsOf( p.points ) ?? ( grading.grade === 'points' ? rectPoints( p ) : null );
	// The box round them, about its middle: they're kept centred on it (handles.js, the MCP server),
	// and one that isn't is covered all the same.
	const reach = k => 2 * Math.max( ...points.map( point => Math.abs( point[ k ] ) ) );
	return {
		width: clampSize( points ? reach( 0 ) : p.width ), length: clampSize( points ? reach( 1 ) : p.length ), height: clampHeight( p.height ), surface: SURFACES[ p.surface ] ? p.surface : 'none',
		// Areas saved before there was a choice kept what's above their height limit, if they had one.
		keep: Object.values( KEEPS ).includes( p.keep ) ? p.keep : clampHeight( p.height ) > 0 ? 'height' : 'off',
		fence: Object.values( FENCES ).includes( p.fence ) ? p.fence : 'none', gates: Math.min( MAX_GATES, Math.max( 0, Math.round( Number( p.gates ) || 0 ) ) ),
		...grading,
		// Raised or lowered from the ground's height it snaps to, or an exact finished height (as
		// 'up'); areas saved before neither (raise 0).
		raise: clampRaise( p.raise ),
		finished: Number.isFinite( p.finished ) && p.finished !== null ? Math.min( FINISHED.max, Math.max( FINISHED.min, Math.round( p.finished * 100 ) / 100 ) ) : null,
		fit: fitOf( p.fit ),
		points,
	};

}

// How high (or low) a point can be set from the area's height (m). Points are read with pointsOf and
// a rectangle's made with rectPoints (polygon.js).
export { POINT_HEIGHT };
const cm = v => Math.round( v * 100 ) / 100;

// The params with point i's height set from what was typed ('' takes it away); a height set picks
// the 'by points' grade, which is what uses it.
function withHeight( p, i, text ) {

	const value = String( text ?? '' ).trim().replace( ',', '.' ).replace( /^\+/, '' ).replace( /^−/, '-' );
	const number = value === '' ? null : Number( value );
	if ( number !== null && ! Number.isFinite( number ) ) return {};
	const points = p.points.map( ( point, k ) => k !== i ? point : number === null ? point.slice( 0, 2 ) : [ point[ 0 ], point[ 1 ], cm( Math.min( POINT_HEIGHT, Math.max( - POINT_HEIGHT, number ) ) ) ] );
	return number === null || p.grade === 'points' ? { points } : { points, grade: 'points' };

}


// The height an area flattens up to (m above its floor), 0 for all of it: auto works it out per
// place (keepAbove).
export function limitOf( p ) {

	return p.keep === 'height' ? p.height : 0;

}

function clampHeight( v ) {

	return Math.min( MAX_HEIGHT, Math.max( 0, Number( v ) || 0 ) );

}

// What a graded area's shape depends on, to tell when it must be made again.
function shapeKey( p ) {

	return JSON.stringify( [ p.width, p.length, saveGrade( p ), FITTED.includes( p.grade ) ? fitKey( p.fit ) : null, p.points ?? null ] );

}

// The shape Google's mesh is pressed onto under a graded area: a grid over the unit square (the
// area's matrix scales it to its width and length, as the level square), each vertex at the graded
// height in metres. With a bounds tree, as the plugin raycasts it once per tile vertex. For an area
// shaped by its points, its outline (level, or cut into a grid on its graded shape), likewise
// scaled down to the unit square.
function gradedShape( params ) {

	const { width, length } = params;
	const outline = areaOutline( params );
	let geometry;
	if ( outline ) {

		geometry = outlineSheet( outline, graded( params ) ? ( x, z ) => gradeOffset( params, params.fit, x, z ) : null, gradeCell( width, length ) );
		geometry.scale( 1 / width, 1, 1 / length );

	} else {

		geometry = new PlaneGeometry( 1, 1, gradeCells( width ), gradeCells( length ) ).rotateX( - Math.PI / 2 );
		const position = geometry.attributes.position;
		for ( let i = 0; i < position.count; i ++ ) position.setY( i, gradeOffset( params, params.fit, position.getX( i ) * width, position.getZ( i ) * length ) );

	}

	geometry.computeBoundingBox();
	geometry.computeBoundingSphere();
	geometry.boundsTree = new MeshBVH( geometry );
	return geometry;

}

// The plugin raycasts its shapes once per tile vertex. A clone of a plain Mesh loses any
// per-object raycast override, so shapes with many triangles use this class to keep the BVH.
export class ShapeMesh extends Mesh {

	raycast( raycaster, intersects ) {

		if ( this.geometry.boundsTree ) acceleratedRaycast.call( this, raycaster, intersects );
		else super.raycast( raycaster, intersects );

	}

}

// TileFlatteningPlugin, with a shape's height limit worked out per vertex: `limitAt( point )` (the
// point on the shape under the vertex, in the tileset's frame) gives how far above the shape a vertex
// is left where it is, in place of one `threshold` for the whole shape. An area that keeps what's
// overhead automatically (Overheads) keeps a deck from its underside up, its pillars whole, and
// presses everything else. Otherwise _updateTile is the plugin's own (3d-tiles-renderer 0.4).
const _sphere = new Sphere();
const _vec = new Vector3();
const _matrix = new Matrix4();
const _invMatrix = new Matrix4();
const _shapeRay = new Raycaster();
const RAYCAST_DISTANCE = 1e5;
class AreaFlatteningPlugin extends TileFlatteningPlugin {

	_updateTile( tile ) {

		const { positionsUpdated, positionsMap, shapes, tiles } = this;
		positionsUpdated.add( tile );
		const scene = tile.engineData.scene;
		if ( ! positionsMap.has( tile ) ) {

			// Our city model's squares (city-map/) are big, and most have nothing over them: no copy of those.
			if ( tiles.isCityMap && ! this._reached( scene ) ) return;

			const geomMap = new Map();
			positionsMap.set( tile, geomMap );
			scene.traverse( c => {

				if ( c.geometry ) geomMap.set( c.geometry, c.geometry.attributes.position.array.slice() );

			} );

		} else {

			const geomMap = positionsMap.get( tile );
			scene.traverse( c => {

				const buffer = c.geometry && geomMap.get( c.geometry );
				if ( buffer ) {

					c.geometry.attributes.position.array.set( buffer );
					c.geometry.attributes.position.needsUpdate = true;

				}

			} );

		}

		scene.updateMatrixWorld( true );
		scene.traverse( c => {

			const { geometry } = c;
			if ( ! geometry ) return;
			_matrix.copy( c.matrixWorld );
			if ( scene.parent !== null ) _matrix.premultiply( tiles.group.matrixWorldInverse );
			_invMatrix.copy( _matrix ).invert();
			if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
			_sphere.copy( geometry.boundingSphere ).applyMatrix4( _matrix );
			shapes.forEach( ( { shape, direction, sphere, thresholdMode, threshold, flattenRange, limitAt } ) => {

				_vec.subVectors( _sphere.center, sphere.center );
				_vec.addScaledVector( direction, - direction.dot( _vec ) );
				if ( _vec.lengthSq() > ( _sphere.radius + sphere.radius ) ** 2 ) return;
				const { position } = geometry.attributes;
				const { ray } = _shapeRay;
				ray.direction.copy( direction ).multiplyScalar( - 1 );
				for ( let i = 0, l = position.count; i < l; i ++ ) {

					ray.origin.fromBufferAttribute( position, i ).applyMatrix4( _matrix ).addScaledVector( direction, RAYCAST_DISTANCE );
					_shapeRay.far = RAYCAST_DISTANCE;
					const hit = _shapeRay.intersectObject( shape )[ 0 ];
					if ( ! hit ) continue;
					const limit = limitAt ? limitAt( hit.point ) : threshold;
					let rangeAlpha = ( RAYCAST_DISTANCE - hit.distance ) / limit;
					const aboveThreshold = rangeAlpha >= 1;
					if ( aboveThreshold && thresholdMode !== 'flatten' ) continue;
					rangeAlpha = Math.min( rangeAlpha, 1 );
					hit.point.addScaledVector( ray.direction, MathUtils.mapLinear( rangeAlpha, 0, 1, - flattenRange, 0 ) );
					hit.point.applyMatrix4( _invMatrix );
					position.setXYZ( i, ...hit.point );

				}

			} );

		} );

		tiles.dispatchEvent( { type: 'needs-render' } );

	}

	// Whether any shape is over a tile, by their spheres, as above.
	_reached( scene ) {

		if ( ! this.shapes.size ) return false;
		scene.updateMatrixWorld( true );
		let reached = false;
		scene.traverse( ( { geometry, matrixWorld } ) => {

			if ( ! geometry || reached ) return;
			if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
			_sphere.copy( geometry.boundingSphere ).applyMatrix4( _matrix.copy( matrixWorld ).premultiply( this.tiles.group.matrixWorldInverse ) );
			for ( const { sphere, direction } of this.shapes.values() ) {

				_vec.subVectors( _sphere.center, sphere.center );
				_vec.addScaledVector( direction, - direction.dot( _vec ) );
				if ( _vec.lengthSq() <= ( _sphere.radius + sphere.radius ) ** 2 ) return void ( reached = true );

			}

		} );
		return reached;

	}

	updateShape( mesh ) {

		const { direction, threshold, thresholdMode, flattenRange, limitAt } = this.shapes.get( mesh );
		this.deleteShape( mesh );
		this.addShape( mesh, direction, { threshold, thresholdMode, flattenRange, limitAt } );

	}

}

// Keeps TileFlatteningPlugin shapes in step with flatten areas and with shapes other modules set.
// Does nothing without Google tiles, apart from originalHeight().
export function setUpFlattening( { tiles, models, camera = null } ) {

	const plugin = tiles ? new AreaFlatteningPlugin() : null;
	if ( plugin ) tiles.registerPlugin( plugin );

	const shapes = new Map(); // key (an entry, or another module's key) -> shape in the tileset's frame
	const sources = new Map(); // other modules' key -> their mesh, in the scene's frame
	const dirty = new Set();
	const scale = new Matrix4();
	const down = new Vector3();
	// Where the tileset stood when the shapes were last made (see update()).
	const frame = new Matrix4();
	let timer = 0;
	// Off: no shape is in the plugin, which then gives every tile its original vertices back.
	// Shapes keep up with their areas meanwhile, and go back in when it's turned on.
	let enabled = true;

	const toTileset = () => {

		tiles.group.updateWorldMatrix( true, false );
		return scale.copy( tiles.group.matrixWorld ).invert();

	};

	// `threshold`: how far above the shape the plugin presses vertices down onto it (an area's
	// height limit); higher ones are left where they are.
	// `limitAt`: the height limit per vertex instead (AreaFlatteningPlugin), for auto.
	const commit = ( key, shape, threshold = Infinity, limitAt = null ) => {

		// The plugin presses vertices along this direction onto the shape; pointing down, it
		// flattens what's above the floor and leaves what's below (e.g. water under a deck).
		down.set( 0, - 1, 0 ).transformDirection( toTileset() );
		const current = plugin.shapes.get( shape );
		if ( current && current.direction.distanceToSquared( down ) < 1e-12 && current.threshold === threshold && ( current.limitAt ?? null ) === limitAt ) {

			plugin.updateShape( shape );
			return;

		}

		// New, or the frame or the height limit has changed since (the plugin keeps both from
		// when the shape was added): add it afresh. A saved layout's areas are made before
		// Google's root tileset has loaded and been turned to the site, when "down" in the
		// tileset's frame points somewhere else entirely; update() makes them again once it is.
		if ( current ) plugin.deleteShape( shape );
		plugin.addShape( shape, down, { threshold, limitAt } );
		shapes.set( key, shape );

	};

	const remove = key => {

		const shape = shapes.get( key );
		if ( ! shape ) return;
		if ( plugin.hasShape( shape ) ) plugin.deleteShape( shape );
		shapes.delete( key );

	};

	const sync = key => {

		if ( ! plugin || ! enabled ) return;
		const source = sources.get( key );
		if ( source !== undefined ) {

			if ( ! source ) {

				remove( key );
				sources.delete( key );
				return;

			}

			// The plugin works in the tileset's own frame, so bring the shape into it.
			const { geometry } = source;
			geometry.computeBoundingBox();
			geometry.computeBoundingSphere();
			let shape = shapes.get( key );
			if ( ! shape || shape.geometry !== geometry ) {

				remove( key );
				shape = new ShapeMesh( geometry );
				shape.matrixAutoUpdate = false;

			}

			source.updateWorldMatrix( true, false );
			shape.matrix.multiplyMatrices( toTileset(), source.matrixWorld );
			shape.matrixWorld.copy( shape.matrix );
			commit( key, shape );
			return;

		}

		const entry = key;
		if ( ! models.entries.includes( entry ) ) return;
		// A level area's floor is one square; a graded one's is a grid on its shape (grade.js), made
		// again when the shape changes.
		const form = graded( entry.params ) || entry.params.points ? shapeKey( entry.params ) : 'level';
		let shape = shapes.get( entry );
		if ( shape && shape.userData.form !== form ) {

			remove( entry );
			shape = null;

		}

		if ( ! shape ) {

			shape = form === 'level' ? new Mesh( new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ) ) : new ShapeMesh( gradedShape( entry.params ) );
			shape.userData.form = form;
			shape.matrixAutoUpdate = false;

		}

		// The area's floor, in the tileset's frame.
		const { pivot, params } = entry;
		pivot.updateWorldMatrix( true, false );
		shape.matrix.multiplyMatrices( toTileset(), pivot.matrixWorld )
			.multiply( new Matrix4().makeScale( params.width, 1, params.length ) );
		shape.matrixWorld.copy( shape.matrix );
		commit( entry, shape, limitOf( params ) > 0 ? params.height : Infinity, params.keep === 'auto' ? limitFor( entry ) : null );

	};

	const mark = ( { entry } ) => {

		if ( entry.kind === ZONE_ID && ! entry.placing ) dirty.add( entry );

	};

	// An area's surface as last seen: when it's changed in the P panel, the next area drawn
	// gets the same (gravel, then asphalt all evening, say). Loading a layout doesn't count.
	const surfaces = new WeakMap();
	const grades = new WeakMap();
	const keeps = new WeakMap();
	models.addEventListener( 'add', e => {

		mark( e );
		if ( e.entry.kind === ZONE_ID ) surfaces.set( e.entry, e.entry.params.surface );
		if ( e.entry.kind === ZONE_ID ) grades.set( e.entry, e.entry.params.grade );
		if ( e.entry.kind === ZONE_ID ) keeps.set( e.entry, e.entry.params.keep );

	} );
	models.addEventListener( 'change', e => {

		mark( e );
		const { entry } = e;
		if ( entry.kind !== ZONE_ID ) return;
		const before = surfaces.get( entry );
		if ( before !== undefined && before !== entry.params.surface ) rememberSurface( entry.params.surface );
		surfaces.set( entry, entry.params.surface );
		const grade = grades.get( entry );
		if ( grade !== undefined && grade !== entry.params.grade ) rememberGrade( entry.params.grade );
		grades.set( entry, entry.params.grade );
		// The ground under an area that follows it (or is terraced down it) was fitted afresh
		// (models.js): build it on the new fit. That change comes back here with them the same.
		const fit = entry.groundSlope ?? null;
		const { params } = entry;
		if ( FITTED.includes( params.grade ) && fit && ! sameFit( params.fit, fit ) ) models.setParams( entry, { fit } );
		// 'Everything above a height' picked with no height: a height to start from.
		const kept = keeps.get( entry );
		keeps.set( entry, params.keep );
		if ( kept !== undefined && kept !== 'height' && params.keep === 'height' && ! ( params.height > 0 ) ) models.setParams( entry, { height: KEEP_HEIGHT } );

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		dirty.delete( entry );
		scans.delete( entry );
		if ( plugin ) remove( entry );

	} );

	// Google's tiles as loaded, before any flattening: the plugin keeps each tile's original
	// vertex positions so it can redo the flattening. geometry -> original positions array.
	const originals = new WeakMap();
	const findOriginal = geometry => {

		if ( ! plugin ) return null;
		if ( ! originals.has( geometry ) ) {

			for ( const geomMap of plugin.positionsMap.values() ) for ( const [ g, buffer ] of geomMap ) originals.set( g, buffer );

		}

		return originals.get( geometry ) ?? null;

	};

	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;
	const DOWN = new Vector3( 0, - 1, 0 );
	const UP = new Vector3( 0, 1, 0 );
	const corners = [ new Vector3(), new Vector3(), new Vector3() ];
	const before = [ new Vector3(), new Vector3(), new Vector3() ];
	const _ab = new Vector3(), _cb = new Vector3();

	// Where a vertical ray hit Google's mesh, as Google made it: { y, ny } (the height, and how far
	// its triangle faces up, -1 for straight down). Flattening only moves vertices up and down, so a
	// vertical ray crosses the same triangles before and after, from the same side, at the same place
	// across each: read from the original corners.
	const asMade = hit => {

		const original = hit.face && findOriginal( hit.object.geometry );
		if ( ! original ) {

			const ny = hit.face ? _ab.copy( hit.face.normal ).transformDirection( hit.object.matrixWorld ).y : 0;
			return { y: hit.point.y, ny };

		}

		const { position } = hit.object.geometry.attributes;
		const ids = [ hit.face.a, hit.face.b, hit.face.c ];
		ids.forEach( ( id, i ) => {

			corners[ i ].fromBufferAttribute( position, id ).applyMatrix4( hit.object.matrixWorld );
			before[ i ].set( ...[ 0, 1, 2 ].map( k => readValue( original, id * 3 + k, position ) ) ).applyMatrix4( hit.object.matrixWorld );

		} );
		const w = barycentricXZ( hit.point, corners );
		if ( ! w ) return { y: hit.point.y, ny: 0 };
		// The triangle's normal as three.js works it out (Triangle.getNormal), from the original corners.
		const n = _cb.subVectors( before[ 2 ], before[ 1 ] ).cross( _ab.subVectors( before[ 0 ], before[ 1 ] ) ).normalize();
		return { y: before[ 0 ].y * w[ 0 ] + before[ 1 ].y * w[ 1 ] + before[ 2 ].y * w[ 2 ], ny: n.y };

	};

	// --- what's overhead, for areas that keep it automatically ---------------------------------
	//
	// Over each area that keeps what's overhead automatically (keep 'auto'), Google's mesh as it was
	// is read along vertical lines on a grid: a surface facing down (an underside) at least CLEARANCE
	// above the floor has open space under it, so it and what's above it are a deck or a canopy, kept;
	// anything else is pressed flat, as ever. Google's photogrammetry hangs curtains from a deck's edge
	// down to the ground (and skirts round its pillars): their feet are pressed, and terrain.js's mask
	// hides what's left of them below the underside (keepAbove gives it that height), and walking and
	// driving pass through them there (terrain.js covers()). Within PILLAR_REACH under a deck, a line
	// with something above the clearance but no underside (a pillar, or the deck over one) is kept
	// whole, so pillars stand under the deck as obstacles; a gap in the underside Google didn't
	// capture takes the underside round it. Decks smaller than MIN_DECK (a tree's crown, a sign) are
	// flattened. Read again a few seconds after more of Google's tiles load, as finer ones come in,
	// while the camera is near it (RESCAN_NEAR), keeping the last read where the new one is coarser;
	// and from scratch when the area moves.
	const scans = new Map(); // entry -> { key, cell, i0, j0, w, h, floor, under, above, next, result }
	const overheadRoots = tiles ? [ tiles.group ] : [];
	const overheadListeners = [];
	let tileLoads = 0;
	let reads = 0;
	let lastFrame = 0;
	tiles?.addEventListener( 'load-model', () => tileLoads ++ );
	const limits = new WeakMap();
	const _tilePoint = new Vector3();
	// The plugin's height limit for an auto area's vertex, from the point on its shape under it.
	const limitFor = entry => {

		if ( ! limits.has( entry ) ) limits.set( entry, point => {

			_tilePoint.copy( point ).applyMatrix4( tiles.group.matrixWorld );
			return keepAbove( entry, _tilePoint.x, _tilePoint.z, true );

		} );
		return limits.get( entry );

	};

	// How far above an area's floor at (x, z) Google's mesh is left as it is: Infinity where it's all
	// pressed flat. For auto, what was found there (CLEARANCE until it has been read).
	const keepAbove = ( entry, x, z, pressing = false ) => {

		const p = entry.params;
		if ( p.keep === 'height' ) return p.height > 0 ? p.height : Infinity;
		if ( p.keep !== 'auto' ) return Infinity;
		const found = scans.get( entry )?.result;
		if ( ! found ) return overheadRoots.length ? CLEARANCE : Infinity;
		const i = Math.round( x / found.cell ) - found.i0, j = Math.round( z / found.cell ) - found.j0;
		if ( i < 0 || j < 0 || i >= found.w || j >= found.h ) return Infinity;
		const v = ( pressing ? found.press : found.keep )[ j * found.w + i ];
		return Number.isNaN( v ) ? Infinity : v;

	};

	const scanKey = ( { state, params } ) => JSON.stringify( [ state.east, state.north, state.up, state.heading, params.width, params.length, graded( params ) || params.points ? shapeKey( params ) : 'level' ] );
	const columnRay = new Raycaster();
	columnRay.firstHitOnly = true;
	const _from = new Vector3();
	const visible = object => {

		for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
		return true;

	};

	// Read one grid line: the lowest underside above the clearance (looking up from there, past
	// whatever else faces down a little: the bottom of a tree's crown, a curtain), and whether the
	// top of what's there (looking down) was above it. First hits only: reading every surface along
	// the line costs several times as much, and an area has thousands of lines.
	const readColumn = ( scan, k ) => {

		const floor = scan.floor[ k ];
		if ( Number.isNaN( floor ) ) return;
		const x = ( scan.i0 + k % scan.w ) * scan.cell, z = ( scan.j0 + Math.floor( k / scan.w ) ) * scan.cell;
		const first = ( y0, dir, far ) => {

			columnRay.set( _from.set( x, y0, z ), dir );
			columnRay.far = far;
			return columnRay.intersectObjects( overheadRoots, true ).find( hit => hit.object.isMesh && hit.face && visible( hit.object ) ) ?? null;

		};

		const top = first( floor + 2000, DOWN, 4000 );
		if ( top ) {

			scan.seen ++;
			scan.error += top.object.userData.tile?.geometricError ?? 0;

		}

		scan.above[ k ] = top && asMade( top ).y > floor + CLEARANCE ? 1 : 0;
		let under = Infinity;
		let from = floor + CLEARANCE;
		for ( let tries = 0; tries < 4 && scan.above[ k ]; tries ++ ) {

			const hit = first( from, UP, 500 );
			if ( ! hit ) break;
			const { y, ny } = asMade( hit );
			if ( ny < - 0.7 && y > floor + CLEARANCE ) {

				under = y;
				break;

			}

			from = hit.point.y + 0.05;

		}

		scan.under[ k ] = under;

	};

	const startScan = ( entry, old ) => {

		const { pivot, params } = entry;
		pivot.updateWorldMatrix( true, false );
		const toLocal = pivot.matrixWorld.clone().invert();
		const hw = params.width / 2, hl = params.length / 2;
		const cell = Math.max( OVERHEAD_CELL, Math.ceil( Math.sqrt( params.width * params.length / OVERHEAD_NODES ) / OVERHEAD_CELL ) * OVERHEAD_CELL );
		const box = { minX: Infinity, maxX: - Infinity, minZ: Infinity, maxZ: - Infinity };
		const c = new Vector3();
		for ( const [ a, b ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ) {

			c.set( a * ( hw + cell ), 0, b * ( hl + cell ) ).applyMatrix4( pivot.matrixWorld );
			box.minX = Math.min( box.minX, c.x );
			box.maxX = Math.max( box.maxX, c.x );
			box.minZ = Math.min( box.minZ, c.z );
			box.maxZ = Math.max( box.maxZ, c.z );

		}

		const i0 = Math.floor( box.minX / cell ), j0 = Math.floor( box.minZ / cell );
		const w = Math.ceil( box.maxX / cell ) - i0 + 1, h = Math.ceil( box.maxZ / cell ) - j0 + 1;
		const floor = new Float32Array( w * h ).fill( NaN );
		for ( let k = 0; k < w * h; k ++ ) {

			c.set( ( i0 + k % w ) * cell, 0, ( j0 + Math.floor( k / w ) ) * cell ).applyMatrix4( toLocal );
			// Inside the area, and a node round it (a deck's edge just outside is kept too).
			if ( Math.abs( c.x ) > hw + cell || Math.abs( c.z ) > hl + cell ) continue;
			const lift = graded( params ) ? gradeOffset( params, params.fit, MathUtils.clamp( c.x, - hw, hw ), MathUtils.clamp( c.z, - hl, hl ) ) : 0;
			floor[ k ] = c.setY( lift ).applyMatrix4( pivot.matrixWorld ).y;

		}

		reads ++;
		const scan = { key: scanKey( entry ), cell, i0, j0, w, h, floor, under: new Float32Array( w * h ).fill( Infinity ), above: new Uint8Array( w * h ), next: 0, seen: 0, error: 0, loads: tileLoads, result: old?.result ?? null, finished: 0 };
		scans.set( entry, scan );
		return scan;

	};

	// Once every line is read: what's kept above the floor at each node (see the section's top).
	const finishScan = scan => {

		const { w, h, cell, under, above, floor } = scan;
		const n = w * h;
		const deck = new Uint8Array( n );
		for ( let k = 0; k < n; k ++ ) deck[ k ] = under[ k ] < Infinity ? 1 : 0;
		const reach = Math.max( 1, Math.round( PILLAR_REACH / cell ) );
		// Pillars and gaps closed over (grown by the reach, then shrunk back by it).
		const closed = squareFilter( squareFilter( deck, w, h, reach, 1 ), w, h, reach, 0 );
		for ( let k = 0; k < n; k ++ ) if ( deck[ k ] ) closed[ k ] = 1;
		// Too small to be a deck or a canopy.
		dropSmall( closed, w, h, Math.ceil( MIN_DECK / ( cell * cell ) ) );
		const lowest = minFilter( under, w, h, reach );
		const keep = new Float32Array( n ).fill( NaN );
		for ( let k = 0; k < n; k ++ ) {

			if ( ! closed[ k ] || Number.isNaN( floor[ k ] ) ) continue;
			if ( deck[ k ] ) keep[ k ] = under[ k ] - floor[ k ] - UNDER_MARGIN;
			else if ( above[ k ] ) keep[ k ] = PILLAR_KEEP;
			else if ( lowest[ k ] < Infinity ) keep[ k ] = lowest[ k ] - floor[ k ] - UNDER_MARGIN;

		}

		// A node round the decks too, so their edges stay where they are.
		const edge = minFilter( keep.map( ( v, k ) => Number.isNaN( v ) || v === PILLAR_KEEP ? Infinity : v + floor[ k ] ), w, h, 1 );
		for ( let k = 0; k < n; k ++ ) if ( Number.isNaN( keep[ k ] ) && edge[ k ] < Infinity && ! Number.isNaN( floor[ k ] ) ) keep[ k ] = edge[ k ] - floor[ k ];
		for ( let k = 0; k < n; k ++ ) if ( ! Number.isNaN( keep[ k ] ) ) keep[ k ] = Math.max( PILLAR_KEEP, keep[ k ] );
		// The flattening keeps the lowest of that within PRESS_REACH: a deck's underside is anything but
		// flat (beams, girders, a pier's cap), and a vertex of it pressed to the floor would drag its
		// triangles down into a spike, out past the area's edge where nothing hides it.
		const reachPress = Math.max( 1, Math.round( PRESS_REACH / cell ) );
		const low = minFilter( keep.map( ( v, k ) => Number.isNaN( v ) ? Infinity : v + floor[ k ] ), w, h, reachPress );
		const press = keep.map( ( v, k ) => Number.isNaN( floor[ k ] ) || low[ k ] === Infinity ? NaN : Math.max( PILLAR_KEEP, low[ k ] - floor[ k ] ) );
		const error = scan.seen ? scan.error / scan.seen : Infinity;
		const result = { cell, i0: scan.i0, j0: scan.j0, w, h, keep, press, seen: scan.seen, error };
		const old = scan.result;
		const grid = old && old.cell === cell && old.i0 === result.i0 && old.j0 === result.j0 && old.w === w && old.h === h;
		scan.next = - 1;
		scan.finished = performance.now();
		// Read again with coarser tiles over it (or fewer of them) than last time: the last stands.
		if ( grid && ( error > RESCAN_COARSER * old.error + 0.01 || result.seen < RESCAN_SEEN * old.seen ) ) return false;
		const same = grid && keep.every( ( v, k ) => Number.isNaN( v ) ? Number.isNaN( old.keep[ k ] ) : Math.abs( v - old.keep[ k ] ) < 0.1 );
		scan.result = result;
		return ! same;

	};

	const notify = entry => {

		dirty.add( entry );
		for ( const listener of overheadListeners ) listener( entry );

	};

	// Whether the camera is near enough an area for the tiles over it to be fine ones (RESCAN_NEAR).
	const _centre = new Vector3();
	const near = entry => {

		if ( ! camera ) return true;
		entry.pivot.getWorldPosition( _centre );
		const reach = Math.hypot( entry.params.width, entry.params.length ) / 2;
		return camera.getWorldPosition( _cameraAt ).distanceTo( _centre ) - reach < RESCAN_NEAR;

	};
	const _cameraAt = new Vector3();

	// A few milliseconds a frame of reading, for every auto area that needs it.
	const scanOverheads = () => {

		// More when frames are slow anyway (a quarter of the last one), so it isn't minutes there.
		const end = performance.now() + MathUtils.clamp( lastFrame / 4, OVERHEAD_BUDGET, 4 * OVERHEAD_BUDGET );
		for ( const entry of models.entries ) {

			if ( entry.kind !== ZONE_ID || entry.params.keep !== 'auto' || entry.placing || ! Number.isFinite( entry.state.up ) ) continue;
			let scan = scans.get( entry );
			if ( ! scan || scan.key !== scanKey( entry ) ) {

				// New, moved or reshaped: what was found no longer applies.
				if ( scan ) scan.result = null;
				scan = startScan( entry, scan );
				notify( entry );

			} else if ( scan.next < 0 && tileLoads > scan.loads && performance.now() - scan.finished > RESCAN * 1000 && near( entry ) ) {

				scan = startScan( entry, scan );

			}

			if ( scan.next < 0 ) continue;
			while ( scan.next < scan.w * scan.h && performance.now() < end ) readColumn( scan, scan.next ++ );
			if ( scan.next < scan.w * scan.h ) return;
			if ( finishScan( scan ) ) notify( entry );

		}

		for ( const entry of scans.keys() ) if ( entry.params.keep !== 'auto' ) scans.delete( entry );

	};

	return {

		update( dt ) {

			// Whenever Google's tileset is turned to a site (when its root loads, or turned again
			// later), make every shape again in its new frame.
			if ( plugin && ! frame.equals( tiles.group.matrixWorld ) ) {

				frame.copy( tiles.group.matrixWorld );
				for ( const key of shapes.keys() ) dirty.add( key );

			}

			lastFrame = dt * 1000;
			if ( enabled ) scanOverheads();

			timer -= dt;
			if ( ! enabled || timer > 0 || dirty.size === 0 ) return;
			timer = UPDATE_INTERVAL;
			for ( const key of dirty ) sync( key );
			dirty.clear();

		},

		// Off puts Google's mesh back as it was everywhere; on flattens it again, at once. The plugin
		// keeps each tile's original vertices, so neither way loses anything.
		setEnabled( on ) {

			if ( on === enabled ) return;
			enabled = on;
			if ( ! plugin ) return;
			if ( on ) {

				// Made again from the areas and other modules' meshes as they are now.
				for ( const key of shapes.keys() ) dirty.add( key );
				for ( const key of sources.keys() ) dirty.add( key );
				for ( const key of dirty ) sync( key );
				dirty.clear();
				return;

			}

			for ( const shape of shapes.values() ) if ( plugin.hasShape( shape ) ) plugin.deleteShape( shape );

		},

		get enabled() {

			return enabled;

		},

		// How many shapes press Google's mesh flat now (none while it's turned off).
		get shapeCount() {

			return plugin ? plugin.shapes.size : 0;

		},

		// Press Google's mesh down onto `mesh` (in the scene's frame, e.g. the floor of a pit)
		// wherever the mesh lies under it; null removes it. Call again after changing the mesh
		// or moving it. Changes are applied a few times a second, as each one reworks every tile
		// under the shapes. Shapes with many triangles should be a ShapeMesh with a boundsTree.
		setShape( key, mesh ) {

			sources.set( key, mesh );
			dirty.add( key );

		},

		// Ground height at local (x, z) as Google (or the stand-in ground) made it, ignoring
		// flatten areas and pits. Null where there's no ground. With `detail`, detail.error says
		// how coarse that ground is: the geometric error in metres of the Google tile it's from
		// (0 for other ground, Infinity for none). Tiles far from the camera, and those that load
		// first, are coarse, and the ground can be metres out on them.
		originalHeight( x, z, ground = tiles?.group, detail = null ) {

			if ( detail ) detail.error = Infinity;
			if ( ! ground ) return null;
			raycaster.set( new Vector3( x, 5000, z ), DOWN );
			raycaster.far = 10000;
			// The finest tile along the line: while tiles refine (and fade, TilesFadePlugin), a coarse
			// parent is still there with its children, and the coarsest of Google's (the globe's first
			// levels, a geometric error of kilometres) lies some 1,500 m above the ground round here.
			let hit = null;
			for ( const h of raycaster.intersectObject( ground, true ) ) {

				if ( ! h.object.isMesh ) continue;
				// Our own map (vancouver/own-map.js) knows its buildings and bridges from its ground.
				if ( h.object.userData.standing ) continue;
				if ( ! hit || ( h.object.userData.tile?.geometricError ?? 0 ) < ( hit.object.userData.tile?.geometricError ?? 0 ) ) hit = h;

			}

			if ( ! hit ) return null;
			if ( detail ) detail.error = hit.object.userData.tile?.geometricError ?? 0;
			const original = hit.face && findOriginal( hit.object.geometry );
			if ( ! original ) return hit.point.y;

			// Flattening only moves vertices up and down, so the hit's place across the triangle
			// is the same before and after; read the height there from the original corners.
			const { position } = hit.object.geometry.attributes;
			const ids = [ hit.face.a, hit.face.b, hit.face.c ];
			ids.forEach( ( id, i ) => {

				corners[ i ].fromBufferAttribute( position, id ).applyMatrix4( hit.object.matrixWorld );
				before[ i ].set( ...[ 0, 1, 2 ].map( k => readValue( original, id * 3 + k, position ) ) ).applyMatrix4( hit.object.matrixWorld );

			} );
			const w = barycentricXZ( hit.point, corners );
			if ( ! w ) return hit.point.y;
			return before[ 0 ].y * w[ 0 ] + before[ 1 ].y * w[ 1 ] + before[ 2 ].y * w[ 2 ];

		},

			get active() {

			return enabled && shapes.size > 0;

		},

		// How far above an area's floor at (x, z) Google's mesh is left as it is (Infinity: none of
		// it), as the flattening leaves it: terrain.js hides it up to there.
		// `wide`: the lowest kept within PRESS_REACH, as the flattening presses.
		keepAbove( entry, x, z, wide = false ) {

			return keepAbove( entry, x, z, wide );

		},

		// Called with an area's entry when what's kept over it has been worked out again.
		onOverhead( listener ) {

			overheadListeners.push( listener );

		},

		// Whether every auto area's overhead has been read (tests wait for it).
		get overheadsRead() {

			return models.entries.every( entry => {

				const scan = scans.get( entry );
				return entry.kind !== ZONE_ID || entry.params.keep !== 'auto' || ( scan?.next < 0 && scan.key === scanKey( entry ) );

			} );

		},

		// Other ground to look for decks in, beside Google's tiles (the tests' stand-in overpass).
		addOverheadRoot( object ) {

			overheadRoots.push( object );
			for ( const scan of scans.values() ) scan.key = null;

		},

		// That ground has changed, as when more of Google's tiles load: auto areas near the camera
		// are read again a few seconds on (the tests' stand-in overpass).
		overheadChanged() {

			tileLoads ++;

		},

		// How many times auto areas' overheads have been started reading (tests).
		get overheadReads() {

			return reads;

		},

	};

}

function readValue( array, index, attribute ) {

	const value = array[ index ];
	return attribute.normalized ? MathUtils.denormalize( value, array ) : value;

}

// Weights of p's position across triangle t, looking straight down, or null if t is a sliver.
function barycentricXZ( p, [ a, b, c ] ) {

	const d = ( b.z - c.z ) * ( a.x - c.x ) + ( c.x - b.x ) * ( a.z - c.z );
	if ( Math.abs( d ) < 1e-9 ) return null;
	const u = ( ( b.z - c.z ) * ( p.x - c.x ) + ( c.x - b.x ) * ( p.z - c.z ) ) / d;
	const v = ( ( c.z - a.z ) * ( p.x - c.x ) + ( a.x - c.x ) * ( p.z - c.z ) ) / d;
	return [ u, v, 1 - u - v ];

}

// A grid of 0s and 1s (w × h) grown (`value` 1: a node is 1 if any within `reach` is) or shrunk
// (`value` 0: 0 if any within reach is 0), over squares: done along rows, then columns.
function squareFilter( grid, w, h, reach, value ) {

	const pass = ( from, along ) => {

		const out = new Uint8Array( w * h );
		for ( let j = 0; j < h; j ++ ) {

			for ( let i = 0; i < w; i ++ ) {

				let v = 1 - value;
				for ( let d = - reach; d <= reach && v !== value; d ++ ) {

					const a = along ? i + d : i, b = along ? j : j + d;
					// Off the grid counts as empty when growing, and as full when shrinking.
					const t = a < 0 || b < 0 || a >= w || b >= h ? 1 - value : from[ b * w + a ];
					if ( t === value ) v = value;

				}

				out[ j * w + i ] = v;

			}

		}

		return out;

	};

	return pass( pass( grid, true ), false );

}

// The lowest value within `reach` nodes (a square) of each node of a w × h grid.
function minFilter( grid, w, h, reach ) {

	const pass = ( from, along ) => {

		const out = new Float32Array( w * h );
		for ( let j = 0; j < h; j ++ ) {

			for ( let i = 0; i < w; i ++ ) {

				let v = Infinity;
				for ( let d = - reach; d <= reach; d ++ ) {

					const a = along ? i + d : i, b = along ? j : j + d;
					if ( a >= 0 && b >= 0 && a < w && b < h && from[ b * w + a ] < v ) v = from[ b * w + a ];

				}

				out[ j * w + i ] = v;

			}

		}

		return out;

	};

	return pass( pass( grid, true ), false );

}

// Clear the patches of 1s (side by side) in a w × h grid that have fewer than `least` nodes.
function dropSmall( grid, w, h, least ) {

	const seen = new Uint8Array( w * h );
	for ( let start = 0; start < w * h; start ++ ) {

		if ( ! grid[ start ] || seen[ start ] ) continue;
		const patch = [ start ];
		seen[ start ] = 1;
		for ( let n = 0; n < patch.length; n ++ ) {

			const k = patch[ n ], i = k % w, j = Math.floor( k / w );
			for ( const [ a, b ] of [ [ i - 1, j ], [ i + 1, j ], [ i, j - 1 ], [ i, j + 1 ] ] ) {

				const next = b * w + a;
				if ( a < 0 || b < 0 || a >= w || b >= h || seen[ next ] || ! grid[ next ] ) continue;
				seen[ next ] = 1;
				patch.push( next );

			}

		}

		if ( patch.length < least ) for ( const k of patch ) grid[ k ] = 0;

	}

}
