import { BoxGeometry, BufferAttribute, BufferGeometry, Color, IcosahedronGeometry, MeshLambertMaterial, OctahedronGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LEAVES, loadFoliage } from './foliage.js';

// Leaves for the small planting that's part of other things: shrubs in a bed or a planter, flowers, a
// clipped hedge, a planter's little tree. They're painted parts like a bench's or a wall's (rooftops.js's
// `part`), merged into the same meshes and drawn with the same material, with one more thing at each
// corner, `leaf`: where in the leaf picture (foliage.webp's shrub) it is, and how it's used there:
//   0     not a leaf at all, plain paint
//   0.5   the leaves painted on, nothing cut away (a hedge's sides, the dark middle of a bush)
//   1     cut out to the leaves' shape (the cards round a bush and along a hedge's top)
// The paint's (and the copy's own) colour is the leaves' colour: only their light and dark come from the
// picture, so one bush can be any green, or in flower.

const PAINTED = 128, CUT = 255;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// A geometry with its colour and `leaf` at each corner. corners: [ [ position, normal, shade, u, v ], ... ].
function made( corners, hex, how ) {

	const n = corners.length, c = new Color( hex ), g = new BufferGeometry();
	const position = new Float32Array( n * 3 ), normal = new Float32Array( n * 3 ), colour = new Uint8Array( n * 3 ), leaf = new Uint8Array( n * 4 );
	corners.forEach( ( [ p, d, shade, u, v ], i ) => {

		position.set( p, i * 3 );
		normal.set( d, i * 3 );
		colour.set( [ c.r, c.g, c.b ].map( k => Math.min( 255, k * shade * 255 ) ), i * 3 );
		leaf.set( [ u * 255, v * 255, how, 0 ], i * 4 );

	} );
	g.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	g.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
	g.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
	g.setAttribute( 'leaf', new BufferAttribute( leaf, 4, true ) );
	return g;

}

// Two triangles of a card: its middle, half its width and height as vectors, which way it shades, and
// the bit of the leaf picture on it.
function card( at, across, up, shadeAt, [ u0, u1, v0, v1 ] ) {

	const corner = ( s, t ) => {

		const p = at.clone().addScaledVector( across, s ).addScaledVector( up, t );
		const { normal, shade } = shadeAt( p );
		return [ p.toArray(), normal.toArray(), shade, s < 0 ? u0 : u1, t > 0 ? v0 : v1 ];

	};
	const a = corner( - 1, - 1 ), b = corner( 1, - 1 ), c = corner( 1, 1 ), d = corner( - 1, 1 );
	return [ a, b, c, a, c, d ];

}

// A bush: a ball of leaf cards round a dark leafy middle, `r` its radius, (x, y, z) its middle.
export function bush( r, hex, x, y, z ) {

	if ( ! LEAVES ) return plain( new IcosahedronGeometry( r, 0 ).scale( 1, 0.8, 1 ).translate( x, y, z ), hex );
	const middle = new Vector3( x, y, z ), cards = r < 0.28 ? 4 : r < 1.05 ? 9 : 18, corners = [];
	const seed = x * 7.3 + z * 3.1 + r * 17;
	const shadeAt = p => {

		const normal = p.clone().sub( middle );
		normal.y = normal.y * 1.2 + r * 0.25;
		return { shade: 0.62 + 0.5 * Math.min( 1, Math.max( 0, ( p.y - y ) / r * 0.5 + 0.5 ) ), normal: normal.normalize() };

	};
	for ( let i = 0; i < cards; i ++ ) {

		// (Spread evenly over the ball but for its underneath, each leaning its own way.)
		const h = 1 - ( i + 0.5 ) / cards * 1.45, a = i * 2.39996 + hash( seed, 1 ) * 6.28, w = Math.sqrt( 1 - h * h );
		const out = new Vector3( Math.cos( a ) * w, h, Math.sin( a ) * w );
		const face = out.clone().add( new Vector3( hash( seed, i + 2 ) - 0.5, hash( seed, i + 22 ) - 0.5, hash( seed, i + 42 ) - 0.5 ).multiplyScalar( 1.1 ) ).normalize();
		const across = new Vector3( 0, 1, 0 ).cross( face ).add( new Vector3( 0.001, 0, 0 ) ).normalize(), up = face.clone().cross( across );
		const size = r * ( cards > 9 ? 0.56 : 0.72 ) * ( 0.9 + hash( seed, i + 62 ) * 0.3 );
		const at = middle.clone().add( out.clone().multiplyScalar( r * 0.62 ).multiply( new Vector3( 1, 0.8, 1 ) ) );
		corners.push( ...card( at, across.multiplyScalar( hash( seed, i + 82 ) < 0.5 ? size : - size ), up.multiplyScalar( size ), shadeAt, [ 0.08, 0.92, 0.04, 0.82 ] ) );

	}
	const core = new OctahedronGeometry( r * 0.74, 0 ).scale( 1, 0.8, 1 ).translate( x, y, z ), p = core.attributes.position, inside = [];
	for ( let i = 0; i < p.count; i ++ ) {

		const at = new Vector3().fromBufferAttribute( p, i ), { normal, shade } = shadeAt( at );
		inside.push( [ at.toArray(), normal.toArray(), shade * 0.62, [ 0.25, 0.75, 0.5 ][ i % 3 ], [ 0.6, 0.6, 0.2 ][ i % 3 ] ] );

	}
	return mergeGeometries( [ made( corners, hex, CUT ), made( inside, hex, PAINTED ) ] );

}

// A clipped hedge along `along` ('x' or 'z'), `long` by `tall` by `deep`, standing on y with its middle at
// (x, z): leaves painted on its sides and top, and a fringe of them along its top so its edge isn't ruled.
export function hedge( long, tall, deep, hex, x, y, z, along = 'z', { fringe = 0.16, across = 1, up = 1, cards: count = Math.max( 2, Math.round( long / 0.8 ) ) } = {} ) {

	const g = new BoxGeometry( deep, tall, long ).translate( 0, tall / 2, 0 ).toNonIndexed();
	if ( ! LEAVES ) return plain( ( along === 'x' ? g.rotateY( Math.PI / 2 ) : g ).translate( x, y, z ), hex );
	const p = g.attributes.position, d = g.attributes.normal, sides = [];
	for ( let i = 0; i < p.count; i ++ ) {

		const [ a, b, c ] = [ p.getX( i ), p.getY( i ), p.getZ( i ) ], [ nx, ny, nz ] = [ d.getX( i ), d.getY( i ), d.getZ( i ) ];
		// (Shaded as if its top edges were rounded.)
		const normal = new Vector3( nx + Math.sign( a ) * 0.35 * Math.abs( ny ), ny + ( b > 0 && ! ny ? 0.5 : 0 ) + 0.1, nz ).normalize();
		sides.push( [ [ a, b, c ], normal.toArray(), ny > 0.5 ? 1.12 : 0.6 + 0.42 * Math.min( 1, b / tall ), 0.5 + 0.34 * ( ny || nx ? c / long * 2 : a / deep * 2 ), ny ? 0.42 + 0.3 * a / deep * 2 : 0.72 - 0.56 * b / tall ] );

	}
	const parts = [ made( sides, hex, PAINTED ) ];
	if ( fringe ) {

		// (across, up: how much a copy's stretched those ways, for a fringe as deep one way as the other.)
		const cards = [], n = count;
		const lit = () => ( { normal: new Vector3( 0, 1, 0 ), shade: 1.08 } );
		for ( const side of [ - 1, 1 ] ) for ( let i = 0; i < n; i ++ ) {

			const lean = new Vector3( side * 0.55 / across, 0.85 / up, 0 ).multiplyScalar( fringe );
			const at = new Vector3( side * deep * 0.47, tall, ( ( i + 0.5 ) / n - 0.5 ) * long ).addScaledVector( lean, 0.25 );
			cards.push( ...card( at, new Vector3( 0, 0, long / n * 0.56 ), lean, lit, i % 2 ? [ 0.12, 0.88, 0.06, 0.36 ] : [ 0.88, 0.12, 0.1, 0.42 ] ) );

		}
		parts.push( made( cards, hex, CUT ) );

	}
	const whole = mergeGeometries( parts );
	return ( along === 'x' ? whole.rotateY( Math.PI / 2 ) : whole ).translate( x, y, z );

}

function plain( geometry, hex ) {

	const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new Color( hex ), colour = new Uint8Array( g.attributes.position.count * 3 );
	for ( let i = 0; i < colour.length; i += 3 ) colour.set( [ c.r * 255, c.g * 255, c.b * 255 ], i );
	g.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
	g.deleteAttribute( 'uv' );
	g.setAttribute( 'leaf', new BufferAttribute( new Uint8Array( g.attributes.position.count * 4 ), 4, true ) );
	return g;

}

// The painted things' material, with their leaves: instead of `new MeshLambertMaterial( { vertexColors: true } )`.
// One for them all. (Its leaf picture is the trees'; till it's there, they're plain round blobs.)
let material = null;
const picture = { value: null }, ready = { value: 0 };

export function paintedMaterial() {

	if ( ! LEAVES ) return new MeshLambertMaterial( { vertexColors: true } );
	if ( material ) return material;
	loadFoliage().then( foliage => { if ( foliage ) { picture.value = foliage.leaves; ready.value = 1; } } );
	const patch = shader => {

		Object.assign( shader.uniforms, { leafPicture: picture, leafReady: ready } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 leaf;\nvarying vec3 vLeaf;\nvarying float vOwn;' )
			// (Paint that's its own, whatever colour the copy is: rooftops.js's ownPaint. A half: a shape without a `leaf` reads as 1.)
			.replace( '#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nif ( abs( leaf.w - 0.5 ) < 0.1 ) vColor.rgb = color;\n#endif' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf.xyz;\nvOwn = abs( leaf.w - 0.5 ) < 0.1 ? 1.0 : 0.0;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vLeaf;\nvarying float vOwn;\nuniform sampler2D leafPicture;\nuniform float leafReady;' )
			.replace( 'vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( diffuse, vec3( 1.0 ), vOwn ), opacity );' )
			.replace( '#include <map_fragment>', `#include <map_fragment>
// (The picture looked up whether it's a leaf or not, so its small copies are chosen right on every card.)
vec2 leafAt = vec2( vLeaf.x * 0.25, ( 3.0 + vLeaf.y ) * 0.2 );
vec4 leafTexel = texture2D( leafPicture, leafAt );
vec2 leafSize = vec2( textureSize( leafPicture, 0 ) ), leafDx = dFdx( leafAt ) * leafSize, leafDy = dFdy( leafAt ) * leafSize;
if ( vLeaf.z > 0.25 ) {
	float leafMip = max( 0.0, 0.5 * log2( max( max( dot( leafDx, leafDx ), dot( leafDy, leafDy ) ), 1e-6 ) ) );
	float leafLight = dot( leafTexel.rgb, vec3( 0.3, 0.6, 0.1 ) ) / 0.14;
	if ( vLeaf.z > 0.75 ) {
		if ( leafReady > 0.5 ? leafTexel.a * ( 1.0 + 0.28 * min( leafMip, 5.0 ) ) < 0.42 : distance( vLeaf.xy, vec2( 0.5, 0.43 ) ) > 0.36 ) discard;
	} else leafLight *= mix( 0.45, 1.0, smoothstep( 0.25, 0.6, leafTexel.a ) );
	if ( leafReady > 0.5 ) diffuseColor.rgb *= 0.3 + 0.8 * leafLight;
}` )
			// (A card's normals are its bush's, whichever side of it you see.)
			.replace( '#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;' );

	};
	const make = () => {

		const own = new MeshLambertMaterial( { vertexColors: true, side: 2 } );
		own.onBeforeCompile = patch;
		own.customProgramCacheKey = () => 'painted-leaves-own';
		// (A copy for one that's knocked loose, smash.js.)
		own.loose = hex => { const copy = make(); copy.color.set( hex ); return copy; };
		return own;

	};
	return material = make();

}
