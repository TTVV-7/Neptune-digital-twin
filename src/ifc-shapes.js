import { Color, Matrix4, Quaternion, SRGBColorSpace, Vector3 } from 'three';

// The shapes of placed equipment (library items, your own models, a tower crane, a row of an item)
// for the IFC export (ifc-export.js), which knows nothing of the scene: each model's meshes baked
// into the item's own frame (metres, x to its right, y the way it faces, z up from its base), one
// face set a colour, thinned to what a drawing needs (a library model can be 200,000 triangles),
// and where it stands. The same library item placed ten times is one shape, used ten times.
//
// Thinned with meshoptimizer's simplifier (already here for the models' compression): no surface
// moves more than ERRORS (10 cm at most, less on small things), and its size stays as it was.

// A model is thinned to about this many triangles where it can be within the errors below (m).
export const MOST_TRIANGLES = 8000;
const ERRORS = [ 0.01, 0.025, 0.05, 0.1 ];
// But never by more than this share of its longest side: a cone or a bin keeps its shape.
const ERROR_SHARE = 0.01;
// Fainter than this isn't part of the thing (a pick volume, a glow).
const LEAST_OPACITY = 0.05;
// Corners closer than this (m) are one point.
const WELD = 0.0005;

const _v = new Vector3();
const _m = new Matrix4();
const _instance = new Matrix4();
const _colour = new Color();

// The scene's x west, y up, z north (geo.js) to east, north, up; and an item's own frame in it (its
// front -z, models.js) to right, ahead, up: with a heading of 0 the two line up. Both rotations, so
// faces keep their winding.
const toEnu = ( { x, y, z } ) => [ - x, z, y ];
const toOwn = ( { x, y, z } ) => [ x, - z, y ];

// Loads the simplifier: once, and only when something's exported.
let loading = null;
export function loadSimplifier() {

	loading ??= import( 'meshoptimizer/simplifier' ).then( async ( { MeshoptSimplifier } ) => {

		await MeshoptSimplifier.ready;
		return MeshoptSimplifier;

	} );
	return loading;

}

// What draws an entry: its shown meshes, without what's only drawn for the editor (a crane's reach
// circle, a logo: noCollide).
function meshesOf( entry ) {

	const out = [];
	const visit = object => {

		if ( object !== entry.pivot && ! object.visible ) return;
		if ( object.isMesh && ! object.userData.noCollide && object.geometry?.attributes?.position ) out.push( object );
		for ( const child of object.children ) visit( child );

	};
	visit( entry.pivot );
	return out;

}

// The mean colour of a texture where a mesh uses it: read at the middle of its triangles, by their
// area, from a small copy. null where it can't be read (a compressed texture, no canvas).
const small = new WeakMap();
function pixelsOf( texture ) {

	const { image } = texture;
	if ( ! image ) return null;
	if ( small.has( image ) ) return small.get( image );
	let pixels = null;
	try {

		const size = 64;
		const canvas = document.createElement( 'canvas' );
		canvas.width = canvas.height = size;
		const context = canvas.getContext( '2d', { willReadFrequently: true } );
		context.drawImage( image, 0, 0, size, size );
		pixels = { size, data: context.getImageData( 0, 0, size, size ).data };

	} catch {

		// Its material's own colour, then.

	}

	small.set( image, pixels );
	return pixels;

}

// A material's colour over a run of a mesh's triangles: [ r, g, b, transparency ], 0-1, as seen
// (sRGB): its own, times its texture's and its vertices' means.
function colourOf( mesh, material, start, count ) {

	const { geometry } = mesh;
	const { index, attributes: { position, uv, color } } = geometry;
	const at = i => index ? index.getX( i ) : i;
	const rgb = [ 1, 1, 1 ];
	material.color?.getRGB( _colour, SRGBColorSpace ).toArray( rgb );
	const pixels = material.map && uv ? pixelsOf( material.map ) : null;
	const vertexColours = material.vertexColors && color ? color : null;
	if ( pixels || vertexColours ) {

		const texture = [ 0, 0, 0 ], painted = [ 0, 0, 0 ];
		let total = 0;
		const [ a, b, c ] = [ new Vector3(), new Vector3(), new Vector3() ];
		// (At most a few thousand of them: it's a mean.)
		const step = Math.max( 1, Math.ceil( count / 3 / 4000 ) ) * 3;
		if ( pixels ) material.map.updateMatrix();
		for ( let i = start; i + 2 < start + count; i += step ) {

			const [ p, q, r ] = [ at( i ), at( i + 1 ), at( i + 2 ) ];
			a.fromBufferAttribute( position, p );
			b.fromBufferAttribute( position, q ).sub( a );
			c.fromBufferAttribute( position, r ).sub( a );
			const area = b.cross( c ).length();
			if ( ! ( area > 0 ) ) continue;
			total += area;
			if ( pixels ) {

				const e = material.map.matrix.elements;
				const [ u0, v0 ] = [ ( uv.getX( p ) + uv.getX( q ) + uv.getX( r ) ) / 3, ( uv.getY( p ) + uv.getY( q ) + uv.getY( r ) ) / 3 ];
				const u = e[ 0 ] * u0 + e[ 3 ] * v0 + e[ 6 ], v = e[ 1 ] * u0 + e[ 4 ] * v0 + e[ 7 ];
				const x = Math.floor( ( u - Math.floor( u ) ) * pixels.size ) % pixels.size;
				const row = v - Math.floor( v );
				const y = Math.min( pixels.size - 1, Math.floor( ( material.map.flipY ? 1 - row : row ) * pixels.size ) );
				for ( let k = 0; k < 3; k ++ ) texture[ k ] += area * pixels.data[ ( y * pixels.size + x ) * 4 + k ] / 255;

			}

			if ( vertexColours ) for ( const i of [ p, q, r ] ) {

				painted[ 0 ] += area * color.getX( i ) / 3;
				painted[ 1 ] += area * color.getY( i ) / 3;
				painted[ 2 ] += area * color.getZ( i ) / 3;

			}

		}

		if ( total > 0 ) {

			// (Vertex colours are linear.)
			const mean = vertexColours ? _colour.setRGB( ...painted.map( v => v / total ) ).getRGB( new Color(), SRGBColorSpace ).toArray() : [ 1, 1, 1 ];
			for ( let k = 0; k < 3; k ++ ) rgb[ k ] *= ( pixels ? texture[ k ] / total : 1 ) * mean[ k ];

		}

	}

	const seen = material.transparent ? material.opacity ?? 1 : 1;
	// Near enough the same colour is one colour (32 steps), so a model is a few face sets, not a hundred.
	return [ ...rgb.map( v => Math.round( Math.min( 1, Math.max( 0, v ) ) * 32 ) / 32 ), Math.round( ( 1 - seen ) * 10 ) / 10 ];

}

// An entry's triangles by colour, in its own frame at its real size: Map of 'r,g,b,t' ->
// { colour, points: [ x, y, z, ... ], tris: [ i, ... ] }, points within WELD of each other one.
// instance: of a row's copies, which to take (0 the first); null for every instance there is.
function bake( entry, meshes, instance = null ) {

	const { pivot } = entry;
	const scale = pivot.scale.x;
	const toPivot = new Matrix4().copy( pivot.matrixWorld ).invert();
	const sets = new Map();
	for ( const mesh of meshes ) {

		const { geometry } = mesh;
		const { index, attributes: { position } } = geometry;
		const total = index ? index.count : position.count;
		const materials = [ mesh.material ].flat();
		const from = geometry.drawRange.start, to = Math.min( total, from + geometry.drawRange.count );
		const groups = Array.isArray( mesh.material ) ? geometry.groups : [ { start: 0, count: total, materialIndex: 0 } ];
		const copies = mesh.isInstancedMesh ? instance === null ? Array.from( { length: mesh.count }, ( _, i ) => i ) : [ instance ] : [ null ];
		for ( const group of groups ) {

			const material = materials[ group.materialIndex ?? 0 ];
			const start = Math.max( from, group.start ), end = Math.min( to, group.start + group.count );
			if ( ! material || material.visible === false || end - start < 3 ) continue;
			if ( material.transparent && ( material.opacity ?? 1 ) < LEAST_OPACITY ) continue;
			const colour = colourOf( mesh, material, start, end - start );
			const key = colour.join( ',' );
			if ( ! sets.has( key ) ) sets.set( key, { colour, points: [], tris: [], seen: new Map() } );
			const set = sets.get( key );
			for ( const copy of copies ) {

				_m.multiplyMatrices( toPivot, mesh.matrixWorld );
				if ( copy !== null ) {

					mesh.getMatrixAt( copy, _instance );
					_m.multiply( _instance );

				}

				const mirrored = _m.determinant() < 0;
				const made = new Map();
				const pointOf = i => {

					if ( made.has( i ) ) return made.get( i );
					mesh.getVertexPosition( i, _v ).applyMatrix4( _m ).multiplyScalar( scale );
					const p = toOwn( _v );
					const where = p.map( v => Math.round( v / WELD ) ).join( ',' );
					if ( ! set.seen.has( where ) ) {

						set.seen.set( where, set.points.length / 3 );
						set.points.push( ...p );

					}

					made.set( i, set.seen.get( where ) );
					return made.get( i );

				};
				for ( let i = start; i + 2 < end; i += 3 ) {

					const [ a, b, c ] = [ 0, 1, 2 ].map( k => pointOf( index ? index.getX( i + k ) : i + k ) );
					if ( a === b || b === c || c === a ) continue;
					set.tris.push( a, ...mirrored ? [ c, b ] : [ b, c ] );

				}

			}

		}

	}

	for ( const [ key, set ] of sets ) if ( ! set.tris.length ) sets.delete( key );
	return [ ...sets.values() ];

}

// The box round some face sets: its size [ x, y, z ] and its lowest corner.
function boundsOf( sets ) {

	const min = [ Infinity, Infinity, Infinity ], max = [ - Infinity, - Infinity, - Infinity ];
	for ( const { points, tris } of sets ) for ( const i of tris ) for ( let k = 0; k < 3; k ++ ) {

		const v = points[ i * 3 + k ];
		if ( v < min[ k ] ) min[ k ] = v;
		if ( v > max[ k ] ) max[ k ] = v;

	}

	return { min, size: max.map( ( v, k ) => v - min[ k ] ) };

}

// Face sets thinned to about `most` triangles between them, and to the points they still use.
export function thin( sets, simplifier, most = MOST_TRIANGLES ) {

	const total = sets.reduce( ( sum, s ) => sum + s.tris.length / 3, 0 );
	const { size } = boundsOf( sets );
	const allowed = ERROR_SHARE * Math.max( ...size );
	return sets.map( ( { colour, points, tris } ) => {

		const whole = Uint32Array.from( tris );
		let kept = whole;
		const target = Math.max( 12, Math.floor( tris.length / 3 * most / total ) ) * 3;
		if ( simplifier && total > most && whole.length > target ) {

			const positions = Float32Array.from( points );
			const box = boundsOf( [ { points, tris } ] );
			// As big as it was, all ways: a hook on its line or a mast's tip isn't lost.
			const sameSize = less => {

				if ( ! less.length ) return false;
				const now = boundsOf( [ { points, tris: less } ] );
				return [ 0, 1, 2 ].every( k => Math.abs( now.min[ k ] - box.min[ k ] ) <= allowed && Math.abs( now.min[ k ] + now.size[ k ] - box.min[ k ] - box.size[ k ] ) <= allowed );

			};
			for ( const error of ERRORS ) {

				// Bits smaller than the error (bolts) left out too, if that keeps its size.
				for ( const flags of [ [ 'ErrorAbsolute', 'Prune' ], [ 'ErrorAbsolute' ] ] ) {

					const [ less ] = simplifier.simplify( whole, positions, 3, target, Math.min( error, allowed ), flags );
					if ( ! sameSize( less ) ) continue;
					if ( less.length < kept.length ) kept = less;
					break;

				}

				if ( kept.length <= target * 1.1 || error >= allowed ) break;

			}

		}

		const used = new Map();
		const out = { colour, points: [], tris: [] };
		for ( let i = 0; i < kept.length; i += 3 ) out.tris.push( [ 0, 1, 2 ].map( k => {

			const p = kept[ i + k ];
			if ( ! used.has( p ) ) {

				used.set( p, out.points.length );
				out.points.push( [ points[ p * 3 ], points[ p * 3 + 1 ], points[ p * 3 + 2 ] ] );

			}

			return used.get( p );

		} ) );
		return out;

	} );

}

// Where an item's own frame lies, once turned and moved: its origin, and its x and z axes, on the
// site ([ east, north, up ], to = toEnu) or in another item's own frame (toOwn).
function frameOf( position, quaternion, to ) {

	const axis = ( x, y, z ) => to( _v.set( x, y, z ).applyQuaternion( quaternion ) );
	return { o: to( position ), x: axis( 1, 0, 0 ), z: axis( 0, 1, 0 ) };

}

// The equipment among the entries as shapes: Map of entry -> { shape: { sets, size }, frame, copies }.
// shape: the same object for every copy of a library item; frame: where it stands (o, x, z);
// copies: a row's, each a frame in the item's own, or null. An entry with nothing to draw (a row
// whose item hasn't loaded) isn't in it.
export function shapesOf( entries, { simplifier = null, isRow = () => false } = {} ) {

	const out = new Map();
	const shared = new Map();
	const position = new Vector3();
	const turn = new Quaternion();
	const scale = new Vector3();
	for ( const entry of entries ) {

		const meshes = meshesOf( entry );
		if ( ! meshes.length ) continue;
		entry.pivot.updateWorldMatrix( true, true );
		const row = isRow( entry );
		const points = meshes.reduce( ( sum, m ) => sum + m.geometry.attributes.position.count, 0 );
		// (Not a kind's: made to its own params.)
		const source = entry.kind ? null : entry.procedural ?? entry.url;
		const key = source && [ source, entry.front, entry.pivotAhead, entry.state.scale, points ].join( '|' );
		let shape = key ? shared.get( key ) : null;
		if ( ! shape ) {

			const sets = thin( bake( entry, meshes, row ? 0 : null ), simplifier );
			if ( ! sets.length ) continue;
			shape = { sets, size: boundsOf( sets.map( s => ( { points: s.points.flat(), tris: s.tris.flat() } ) ) ).size };
			if ( key ) shared.set( key, shape );

		}

		entry.pivot.matrixWorld.decompose( position, turn, scale );
		const frame = frameOf( position, turn, toEnu );
		const size = entry.pivot.scale.x;
		let copies = null;
		if ( row ) {

			// Each copy from the first, which the shape is: all its parts move together.
			const [ part ] = meshes.filter( m => m.isInstancedMesh );
			const toPivot = new Matrix4().copy( entry.pivot.matrixWorld ).invert().multiply( part.matrixWorld );
			part.getMatrixAt( 0, _instance );
			const first = new Matrix4().multiplyMatrices( toPivot, _instance ).invert();
			copies = Array.from( { length: part.count }, ( _, i ) => {

				part.getMatrixAt( i, _instance );
				_m.multiplyMatrices( toPivot, _instance ).multiply( first ).decompose( position, turn, scale );
				return frameOf( position.multiplyScalar( size ), turn, toOwn );

			} );

		}

		out.set( entry, { shape, frame, copies } );

	}

	return out;

}
