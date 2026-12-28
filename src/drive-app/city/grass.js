import { CanvasTexture, Color, DataTexture, DoubleSide, FloatType, InstancedBufferGeometry, LinearFilter, Mesh, MeshLambertMaterial, NearestFilter, RedFormat, Vector2, Vector4, Float32BufferAttribute } from 'three';
import { mownRings } from './golf-plan.js';
import { WIND } from './wind.js';

// Grass near the camera: tufts of blades over the parks, meadows, marshes and scrub, swaying in the
// wind (wind.js), thinning out and shrinking away at the edge of their ring so they don't end in a
// line. One mesh whose tufts are all placed by the graphics card: a grid of them goes round with the
// camera, each grid square's tuft at its own spot in the world (so they don't swim as you move), set
// on the ground (the ground's own heights, on the same two triangles a grid square is drawn as) and
// left out where a map of where grass grows says it doesn't: off the streets and their sidewalks, the
// water and everything that isn't green. A phone gets fewer, plainer tufts, in a smaller ring.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The tufts' spacing (m), the ring's radius (m) and how many blades a tuft has.
const STEP = TOUCH ? 0.6 : 0.36;
const RADIUS = TOUCH ? 20 : 32;
const BLADES = TOUCH ? 4 : 6;
// How thick grass grows on each kind of ground (0 none). LAWN is mown: thick and short; what's over it
// grows long, what's under it is thin.
const LAWN = 0.75;
const YARD = 0x86ab6c;
const GROWS = { green: LAWN, meadow: 1, marsh: 0.95, scrub: 0.42, tundra: 0.38, crop: 0.28, forest: 0.24 };
// The map of where it grows: this many metres a pixel at most, and no more pixels a side than this.
// (A phone's is coarser: at 2 m Vancouver's is 51 MB of graphics memory.)
const MAP_M = TOUCH ? 3.5 : 2, MAP_MOST = 4096;

// One tuft: blades spread over the tuft's own patch, each a single leaning point, in the tuft's own frame
// (foot at 0, about 0.5 m tall at scale 1). up: 0 at a blade's foot to 1 at its tip; which: the blade's
// own number, for its shade; edge: from its middle out to its side (apart, so it can be widened far off).
function tuft() {

	const position = [], up = [], which = [], edge = [], index = [];
	let seed = 11;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let b = 0; b < BLADES; b ++ ) {

		const turn = ( b / BLADES + random() * 0.2 ) * Math.PI * 2, out = Math.sqrt( ( b + 0.4 ) / BLADES ) * STEP * 0.55, facing = random() * Math.PI * 2;
		const tall = 0.34 + random() * 0.3, wide = 0.008 + random() * 0.007, lean = ( 0.1 + random() * 0.2 ) * ( random() < 0.5 ? - 1 : 1 );
		const x = Math.cos( turn ) * out, z = Math.sin( turn ) * out, c = Math.cos( facing ), s = Math.sin( facing ), first = position.length / 3;
		position.push( x, 0, z, x, 0, z, x - s * lean, tall, z + c * lean );
		edge.push( - c * wide, - s * wide, c * wide, s * wide, 0, 0 );
		up.push( 0, 0, 1 );
		const own = random();
		which.push( own, own, own );
		index.push( first, first + 1, first + 2 );

	}
	const geometry = new InstancedBufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	// (Every blade's lit as flat ground is; without these three.js works out each blade's own.)
	geometry.setAttribute( 'normal', new Float32BufferAttribute( up.flatMap( () => [ 0, 1, 0 ] ), 3 ) );
	geometry.setAttribute( 'up', new Float32BufferAttribute( up, 1 ) );
	geometry.setAttribute( 'which', new Float32BufferAttribute( which, 1 ) );
	geometry.setAttribute( 'edge', new Float32BufferAttribute( edge, 2 ) );
	geometry.setIndex( index );
	return geometry;

}

// The map of where grass grows, and its colour there: red and green its green's, blue how thick it
// grows. city: the city record (its ground grid, streets and buildings); look: looks.js's (its own greens);
// the rest as buildGrass's.
function growthMap( city, { look = null, lots = [], paving = [], town = null } ) {

	const { columns, rows, spacing, west, north, kinds } = city.ground;
	const names = city.ground.kinds_names ?? [ 'land', 'sea', 'green', 'sand', 'lake' ];
	const wide = ( columns - 1 ) * spacing, high = ( rows - 1 ) * spacing;
	const per = Math.max( MAP_M, wide / MAP_MOST, high / MAP_MOST );
	const width = Math.ceil( wide / per ), height = Math.ceil( high / per );
	const canvas = document.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;
	const g = canvas.getContext( '2d' );
	const colour = new Color();
	const css = ( hex, grows ) => { colour.set( hex ); const n = colour.getHex(); return `rgb(${ n >> 16 },${ n >> 8 & 255 },${ Math.round( grows * 255 ) })`; };
	g.fillStyle = css( look?.ground?.yard ?? YARD, 0 );
	g.fillRect( 0, 0, width, height );
	const styles = names.map( name => {

		const grows = GROWS[ name ] ?? 0;
		if ( ! grows || look?.ground?.gravel && name !== 'green' ) return null;
		return css( look?.ground?.[ name ] ?? ( name === 'green' ? 0x7fa86a : name === 'meadow' ? 0x95b466 : name === 'marsh' ? 0x6c8c62 : name === 'forest' ? 0x4d6b40 : name === 'crop' ? 0xbfb56c : 0x8e9a62 ), grows );

	} );
	// Each ground point's square (centred on it, as the ground's colours blend).
	const cell = spacing / per, open = names.indexOf( 'land' ), lawn = look?.ground?.gravel ? null : css( look?.ground?.yard ?? YARD, LAWN ), paved = town ? null : pavedPoints( city );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		// (Plain land is lawn too, but where it's paved round the big buildings.)
		const i = r * columns + c, style = kinds[ i ] === open ? ( town ? town[ i ] > 0.3 : paved[ i ] ) ? null : lawn : styles[ kinds[ i ] ];
		if ( ! style ) continue;
		g.fillStyle = style;
		g.fillRect( ( c - 0.5 ) * cell, ( r - 0.5 ) * cell, cell + 0.5, cell + 0.5 );

	}
	// The buildings, car parks, and the yards' paths, driveways and patios: none. (Only how thick is taken
	// away, not the colour, or the blades along their edges are half black.)
	const NONE = '#ffff00';
	g.globalCompositeOperation = 'multiply';
	const ring = points => {

		g.beginPath();
		for ( let i = 0; i + 1 < points.length; i += 2 ) g.lineTo( ( points[ i ] / 10 - west ) / per, ( north - points[ i + 1 ] / 10 ) / per );
		g.closePath();
		g.fill();
		g.stroke();

	};
	g.fillStyle = g.strokeStyle = NONE;
	g.lineWidth = 0.8 / per;
	for ( const [ points ] of city.buildings ?? [] ) ring( points );
	for ( const points of lots ?? [] ) ring( points );
	for ( const [ made, points ] of city.lots ?? [] ) if ( made !== 2 ) ring( points );
	// (Nor on the rough close round a fairway.)
	g.lineWidth = ( look?.ground?.dry ?? 0 ) > 0.3 ? 9 / per : 0.8 / per;
	for ( const [ , points ] of mownRings( city.golf ) ) ring( points );
	g.lineWidth = 0.8 / per;
	for ( const [ e, n, heading, wide, long ] of paving ?? [] ) {

		g.save();
		g.translate( ( e - west ) / per, ( north - n ) / per );
		g.rotate( heading );
		g.fillRect( - wide / 2 / per - 0.3, - long / 2 / per - 0.3, wide / per + 0.6, long / per + 0.6 );
		g.restore();

	}
	// The streets and their sidewalks (2.5 m a side under the wider streets) and paths: none.
	g.lineCap = g.lineJoin = 'round';
	for ( const [ line, width, kind, , , , bored ] of city.roads ?? [] ) {

		// (Grass grows over a tunnel.)
		if ( bored === 1 || bored === 3 ) continue;
		g.lineWidth = ( width + ( kind === 'path' ? 0.8 : width < 6 ? 1.2 : 5.8 ) ) / per;
		g.beginPath();
		for ( let i = 0; i < line.length; i += 2 ) {

			const x = ( line[ i ] / 10 - west ) / per, y = ( north - line[ i + 1 ] / 10 ) / per;
			if ( i ) g.lineTo( x, y );
			else g.moveTo( x, y );

		}
		g.stroke();

	}
	// (An airport's pavement, and only stubble on what's mown round it.)
	if ( city.airport ) {

		const { runways, strips, aprons } = city.airport, spot = ( [ x, y ] ) => [ ( x - west ) / per, ( north - y ) / per ];
		g.lineCap = 'butt';
		for ( const { a, b, width } of runways ) { g.lineWidth = ( width + 2 ) / per; g.beginPath(); g.moveTo( ...spot( a ) ); g.lineTo( ...spot( b ) ); g.stroke(); }
		g.lineCap = 'round';
		for ( const [ line, width ] of strips ) { g.lineWidth = ( width + 1.5 ) / per; g.beginPath(); for ( let i = 0; i < line.length; i += 2 ) g.lineTo( ...spot( [ line[ i ] / 10, line[ i + 1 ] / 10 ] ) ); g.stroke(); }
		g.lineWidth = 1.5 / per;
		for ( const [ points ] of aprons ) ring( points );

	}
	g.globalCompositeOperation = 'source-over';
	const texture = new CanvasTexture( canvas );
	texture.flipY = false;
	texture.minFilter = texture.magFilter = LinearFilter;
	texture.generateMipmaps = false;
	return { texture, canvas, per, size: new Vector2( width * per, height * per ) };

}

// The ground's points round the big buildings, where plain land is paved (build.js's rule).
function pavedPoints( { ground, buildings } ) {

	const paved = new Uint8Array( ground.columns * ground.rows );
	for ( const [ ring, base, top ] of buildings ?? [] ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity, area = 0;
		for ( let i = 0; i + 1 < ring.length; i += 2 ) {

			const x = ring[ i ] / 10, y = ring[ i + 1 ] / 10, j = ( i + 2 ) % ring.length;
			x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y );
			area += x * ring[ j + 1 ] / 10 - ring[ j ] / 10 * y;

		}
		if ( ( top - base ) / 10 < 11 && Math.abs( area / 2 ) < 520 ) continue;
		const c0 = Math.max( 0, Math.ceil( ( x0 - 14 - ground.west ) / ground.spacing ) ), c1 = Math.min( ground.columns - 1, Math.floor( ( x1 + 14 - ground.west ) / ground.spacing ) );
		const r0 = Math.max( 0, Math.ceil( ( ground.north - y1 - 14 ) / ground.spacing ) ), r1 = Math.min( ground.rows - 1, Math.floor( ( ground.north - y0 + 14 ) / ground.spacing ) );
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) paved[ r * ground.columns + c ] = 1;

	}
	return paved;

}

// Where grass grows on a city's ground, and how high that is, as the blades read it. dx, dy: how far east
// and north its middle is in the scene.
function grassPlot( city, { look = null, lots = [], paving = [], town = null, dx = 0, dy = 0 } = {} ) {

	const ground = city?.ground;
	if ( ! ground?.heights || ! ground.kinds ) return null;
	const { columns, rows, spacing } = ground;
	const map = growthMap( city, { look, lots, paving, town } );
	const heights = new DataTexture( Float32Array.from( ground.heights ), columns, rows, RedFormat, FloatType );
	heights.minFilter = heights.magFilter = NearestFilter;
	heights.needsUpdate = true;
	return {
		map, heights, columns, rows, spacing, west: ground.west + dx, north: ground.north + dy, ground: ground.heights,
		// What it holds (bytes): the map's picture here and on the graphics card, and the heights.
		bytes: map.canvas.width * map.canvas.height * 8 + heights.image.data.byteLength * 2,
		dispose() { map.texture.dispose(); heights.dispose(); map.canvas.width = map.canvas.height = 0; },
	};

}

// lots: the car parks (rings, in decimetres); paving: district.js's paths, driveways and patios; town: how
// paved each of the ground's points is, 0 to 1, if something has worked it out (else as build.js does).
export function buildGrass( city, options = {} ) {

	const first = grassPlot( city, options );
	if ( ! first ) return null;
	// The plot the ring's over: the city's own, or a square's past a built place's first (dress.js). One
	// set of blades for them all: only the maps they read are changed.
	let plot = first;
	const grid = { value: new Vector4() }, corner = { value: new Vector4() }, grows = { value: null }, heightsAt = { value: null };
	const stand = to => {

		plot = to;
		grows.value = to.map.texture;
		heightsAt.value = to.heights;
		corner.value.set( to.west, to.north, to.map.size.x, to.map.size.y );
		grid.value.set( to.spacing, to.columns - 1.001, to.rows - 1.001, 0 );

	};
	stand( first );

	// (Only what's ahead: a square three quarters of the ring's width, its middle pushed out in front.)
	const across = Math.ceil( RADIUS * 1.5 / STEP );
	const geometry = tuft();
	geometry.instanceCount = across * across;
	const origin = { value: new Vector2() };
	const material = new MeshLambertMaterial( { side: DoubleSide } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, {
			grassOrigin: origin, grassMap: grows, grassHeights: heightsAt, grassCorner: corner, grassGrid: grid,
			windTime: WIND.time, windPush: WIND.push, windSpeed: WIND.speed,
		} );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
uniform vec2 grassOrigin;
uniform sampler2D grassMap;
uniform sampler2D grassHeights;
// (The plot's west and north edges and its map's size, m; its ground's spacing and last points.)
uniform vec4 grassCorner;
uniform vec4 grassGrid;
uniform float windTime;
uniform vec2 windPush;
uniform float windSpeed;
attribute float up;
attribute float which;
attribute vec2 edge;
varying vec3 vGrass;
// (A whole-number hash: sin() of big numbers isn't to be trusted on every graphics card.)
float grassHash( vec2 p, uint salt ) {
	uvec2 q = uvec2( ivec2( floor( p ) ) );
	uint h = q.x * 1664525u ^ ( q.y + salt ) * 1013904223u;
	h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
	return float( h & 0xffffffu ) / 16777216.0;
}
float groundAt( vec2 en ) {
	vec2 g = clamp( vec2( en.x - grassCorner.x, grassCorner.y - en.y ) / grassGrid.x, vec2( 0.0 ), grassGrid.yz );
	ivec2 i = ivec2( floor( g ) );
	vec2 f = g - vec2( i );
	float a = texelFetch( grassHeights, i, 0 ).r, b = texelFetch( grassHeights, i + ivec2( 1, 0 ), 0 ).r;
	float d = texelFetch( grassHeights, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( grassHeights, i + ivec2( 1, 1 ), 0 ).r;
	return f.x + f.y <= 1.0 ? a + ( b - a ) * f.x + ( d - a ) * f.y : e + ( d - e ) * ( 1.0 - f.x ) + ( b - e ) * ( 1.0 - f.y );
}` )
			.replace( '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );' )
			.replace( '#include <begin_vertex>', `
vec2 square = grassOrigin + vec2( float( gl_InstanceID % ${ across } ), float( gl_InstanceID / ${ across } ) );
float h1 = grassHash( square, 0u ), h2 = grassHash( square, 7919u ), h3 = grassHash( square, 15401u ), h4 = grassHash( square, 27361u );
vec2 spot = ( square + 0.1 + 0.8 * vec2( h1, h2 ) ) * ${ STEP.toFixed( 3 ) };
// (The scene's x is west: the map's east is -x.)
vec2 en = vec2( - spot.x, spot.y );
vec2 mapAt = vec2( en.x - grassCorner.x, grassCorner.y - en.y ) / grassCorner.zw;
vec4 grows = texture2D( grassMap, mapAt );
float inside = step( 0.02, grows.b ) * step( 0.0, mapAt.x ) * step( mapAt.x, 1.0 ) * step( 0.0, mapAt.y ) * step( mapAt.y, 1.0 );
float far = length( vec3( spot - cameraPosition.xz, 0.7 * max( 0.0, cameraPosition.y - groundAt( en ) - 3.0 ) ) ) / ${ RADIUS.toFixed( 1 ) };
// Clumps and gaps (a slow noise), thinner toward the ring's edge, where what's left grows a touch bigger.
float clump = 0.55 + 0.45 * sin( spot.x * 0.23 + sin( spot.y * 0.17 ) * 2.0 ) * sin( spot.y * 0.19 + spot.x * 0.05 );
// (Mown or long: by how thick the map says it is.)
float longer = smoothstep( 0.8, 0.92, grows.b );
float thick = min( 1.0, grows.b * 1.34 );
float keep = step( h3, thick * mix( 0.72 + 0.28 * clump, clump, longer ) * ( 1.0 - 0.45 * smoothstep( 0.35, 1.0, far ) ) ) * inside;
float size = keep * ( 1.0 - smoothstep( 0.78, 1.0, far ) ) * ( 0.65 + 0.7 * h4 );
float tall = mix( 0.15 + 0.08 * clump, 1.0, longer ) * ( 1.0 + 0.4 * far );
float turn = h4 * 6.2832 + h1 * 3.0;
// (A tuft's blades stay spread as far apart whatever their height; further off fewer, so a little wider.)
vec2 across = position.xz + edge * ( 1.0 + 3.0 * far ) * mix( 0.75, 1.5, longer );
vec3 transformed = vec3( across.x * cos( turn ) - across.y * sin( turn ), position.y * tall, across.x * sin( turn ) + across.y * cos( turn ) ) * size;
// In the wind: pushed over by how high up the blade it is, rippling across the field.
float gust = 0.6 + 0.4 * sin( windTime * 0.5 + dot( spot, vec2( 0.05, 0.04 ) ) );
float wave = sin( windTime * 2.2 - dot( spot, windPush ) * 0.35 + h1 * 1.5 ) * 0.5 + 0.5;
transformed.xz += windPush * up * up * size * tall * ( 0.04 + 0.018 * windSpeed ) * gust * ( 0.4 + 0.6 * wave );
transformed += vec3( spot.x, groundAt( en ) - 0.02, spot.y );
// Darker down in the tuft, lighter and a little yellower at the tips, no two tufts quite alike.
// (The map's colours are as written, sRGB; lit in linear.)
vec3 green = pow( vec3( grows.r, grows.g, grows.r * 0.72 ), vec3( 2.2 ) );
vGrass = green * mix( 0.38, 0.66, up ) * ( 0.84 + 0.3 * which ) * vec3( 1.0 + ( h2 - 0.5 ) * 0.16, 1.0 + ( h1 - 0.5 ) * 0.1, 0.9 + up * 0.12 );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vGrass;' )
			.replace( '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vGrass;' )
			// (Lit as the ground is, whichever side of a blade you see.)
			.replace( '#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;' );

	};
	material.customProgramCacheKey = () => `grass:${ across }:${ BLADES }:6`;
	const mesh = new Mesh( geometry, material );
	mesh.name = 'grass';
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	mesh.receiveShadow = true;
	// (After the ground and leaving no depth: the soft shade in corners, worked out from depth, blackened odd
	// blades.)
	material.depthWrite = false;
	mesh.renderOrder = 1;

	return {
		mesh,
		map: first.map,
		// A square's own plot of grass (its middle dx east and dy north), to be stood on with over().
		plot: grassPlot,
		// Which plot the camera's over: a square's, or none of them (the city's own).
		over( square ) { if ( ( square ?? first ) !== plot ) stand( square ?? first ); },
		// Each frame: the ring follows the camera (in whole grid squares, so each tuft keeps its spot).
		update( camera ) {

			const { x, y, z } = camera.position, m = camera.matrixWorld.elements, long = Math.hypot( m[ 8 ], m[ 10 ] ) || 1, ahead = RADIUS * 0.5 / long;
			origin.value.set( Math.floor( ( x - m[ 8 ] * ahead ) / STEP ) - Math.floor( across / 2 ), Math.floor( ( z - m[ 10 ] * ahead ) / STEP ) - Math.floor( across / 2 ) );
			// (None at all from up in the air.)
			const c = Math.round( ( - x - plot.west ) / plot.spacing ), r = Math.round( ( plot.north - z ) / plot.spacing );
			const floor = plot.ground[ Math.min( plot.rows - 1, Math.max( 0, r ) ) * plot.columns + Math.min( plot.columns - 1, Math.max( 0, c ) ) ];
			geometry.instanceCount = y - floor > RADIUS * 1.5 ? 0 : across * across;

		},
		dispose() {

			geometry.dispose();
			material.dispose();
			first.dispose();

		},
	};

}
