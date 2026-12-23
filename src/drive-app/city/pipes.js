import { BufferAttribute, BufferGeometry, Color, DataTexture, DepthTexture, DoubleSide, HalfFloatType, DataUtils, LinearFilter, MathUtils, Matrix4, Mesh, NearestFilter, NoBlending, NoToneMapping, OrthographicCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import './pipes.css';
import { GRADE } from './grade.js';
import { KINDS, awayFrom, covers, fromSpot, readPipes, squaresNear, widthOf, wordsOf } from './pipes-data.js';
import { isTyping } from '../../walk.js';

// Under the street (J, or the Below chip), where a city has published what's buried: the ground goes
// see-through and the real pipes show beneath it, water mains blue, sewers green and so on, each
// where it is, about as deep as it is, with what flows in the drains going the way it really goes;
// and a line says what's under you now. Vancouver and Surrey have it (pipes-data.js).
//
// The city's drawn as ever into a picture that keeps its depth, the pipes into one of their own, and
// the two are put together: wherever a spot of the city's picture lies on the ground (its height is
// the ground's there), the pipes show through it. So nothing in the city's own materials changes, and
// it costs nothing while it's off.

// How far pipes are drawn (m), and loaded.
const FAR = { small: 190, big: 320 };
// The ground's heights round the ride: a picture this wide (m), so many each way, made again past
// this far from its middle, this many rows of it a frame.
const SPAN = 800, MESH = 240, MOVED = 60, ROWS = 10;
const SIDES = 6;
// How long a frame's given to making them (ms).
const SLICE = 3;
// A pipe follows the ground over it, looked at this often (m).
const RUN = 14;
// How far to the side of you a pipe's still told of (m): the far lane's.
const NEAR = 9;
const OLDEST = 'world-drive.oldest-pipe';

/**
 * @param renderer, scene, camera, driver, game, hud the page's
 * @param small a phone or tablet
 * @param city () => the city open, or null
 * @param whereIs ( east, north ) => { lat, lon }; spotOf ( lat, lon ) => [ east, north ]
 * @param busy () => something else has the picture now (the city from above, a tunnel)
 * @param stats the play stats
 */
export function createPipes( { renderer, scene, camera, driver, game, hud, small, city, whereIs, spotOf, busy, stats } ) {

	const chip = document.getElementById( 'below' ), card = document.getElementById( 'pipes-card' );
	const far = small ? FAR.small : FAR.big;
	let on = false, shown = 0, index = null, asking = null, told = 0, clock = 0, failed = false;
	const squares = new Map(), pipesIn = new Scene(), at = new Vector3();
	let oldest = 0;
	try { oldest = Number( localStorage.getItem( OLDEST ) ) || 0; } catch { /* private mode */ }

	card.querySelector( 'ul' ).append( ...KINDS.filter( k => [ 'water', 'sanitary', 'storm', 'cable', 'dead' ].includes( k.id ) ).map( k => {

		const row = document.createElement( 'li' );
		row.style.setProperty( '--colour', `#${ k.colour.toString( 16 ).padStart( 6, '0' ) }` );
		row.textContent = { water: 'Water', sanitary: 'Sewer', storm: 'Rain drain', cable: 'Electrical', dead: 'Abandoned' }[ k.id ];
		return row;

	} ) );

	// --- the files -----------------------------------------------------------------------------------

	const fetchJson = async ( url, packed ) => {

		const res = await fetch( url );
		if ( ! res.ok ) throw new Error( `${ url }: ${ res.status }` );
		if ( ! packed ) return res.json();
		const bytes = new Uint8Array( await res.arrayBuffer() );
		// (Some servers unzip a .gz on its way.)
		if ( bytes[ 0 ] !== 0x1f || bytes[ 1 ] !== 0x8b ) return JSON.parse( new TextDecoder().decode( bytes ) );
		return new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).json();

	};

	const material = new ShaderMaterial( {
		side: DoubleSide, blending: NoBlending, toneMapped: false,
		uniforms: { reach: { value: far }, time: { value: 0 }, grow: { value: 0 } },
		vertexShader: /* glsl */`
			attribute vec4 pipe;	// its half width (m), how far along it (m), how far under the ground (m), which way it flows (0 none)
			attribute vec3 colour;
			uniform float grow;
			varying vec3 vColour, vNormal2, vToEye;
			varying vec3 vPipe;
			varying float vAway;
			void main() {
				vec3 p = position;
				vec4 w = modelMatrix * vec4( p, 1.0 );
				vAway = distance( w.xyz, cameraPosition );
				// (A thin one's drawn a little wider the further off it is, never under a pixel or two.)
				w.xyz += normal * ( max( pipe.x, 0.0021 * vAway ) * grow );
				vColour = colour;
				vNormal2 = normal;
				vToEye = cameraPosition - w.xyz;
				vPipe = pipe.yzw;
				gl_Position = projectionMatrix * viewMatrix * w;
			}`,
		fragmentShader: /* glsl */`
			uniform float reach, time;
			varying vec3 vColour, vNormal2, vToEye;
			varying vec3 vPipe;
			varying float vAway;
			void main() {
				vec3 n = normalize( vNormal2 ), e = normalize( vToEye );
				float facing = abs( dot( n, e ) );
				float light = 0.42 + 0.38 * max( n.y, 0.0 ) + 0.30 * facing;
				// (What's in it, going along it.)
				float run = fract( vPipe.x / 22.0 - time * 0.22 );
				float pulse = vPipe.z * smoothstep( 0.72, 0.98, run ) * ( 1.0 - smoothstep( 0.98, 1.0, run ) );
				vec3 c = vColour * light + vColour * 0.35 * pow( 1.0 - facing, 2.0 ) + mix( vColour, vec3( 1.0 ), 0.55 ) * 0.8 * pulse;
				// (The deeper, the dimmer.)
				c *= mix( 1.0, 0.5, smoothstep( 1.0, 9.0, vPipe.y ) );
				float seen = 1.0 - smoothstep( reach * 0.55, reach * 0.98, vAway );
				gl_FragColor = vec4( min( c, vec3( 1.0 ) ) * seen, seen );
			}`,
	} );

	// A square's pipes as one mesh, standing in the city's own metres under the city's own ground. Made a
	// little at a time (a generator), so that a street of them is no stutter.
	function* meshOf( { city: of, x, y }, data ) {

		const corner = fromSpot( of, x, y ), end = fromSpot( of, x + 500, y + 500 );
		const [ e0, n0 ] = spotOf( corner.lat, corner.lon ), [ e1, n1 ] = spotOf( end.lat, end.lon );
		const sx = ( e1 - e0 ) / 500, sy = ( n1 - n0 ) / 500;
		const ground = ( px, py ) => city().heightAt( e0 + px * sx, n0 + py * sy );
		const base = ground( 250, 250 );
		const spots = [], normals = [], pipe = [], colours = [], faces = [], tint = new Color();
		const paint = KINDS.map( k => tint.setHex( k.colour ).toArray() );
		// Rings along `line`: [ x, y, height, how deep ].
		const tube = ( line, half, colour, flow, along = 0 ) => {

			const first = spots.length / 3;
			line.forEach( ( p, k ) => {

				const a = line[ Math.max( 0, k - 1 ) ], b = line[ Math.min( line.length - 1, k + 1 ) ];
				const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], dh = b[ 2 ] - a[ 2 ], flat = Math.hypot( dx, dy );
				// Two ways square to it: one level, one up (for a shaft straight down, both level).
				const sideX = flat > 0.01 ? - dy / flat : 1, sideY = flat > 0.01 ? dx / flat : 0, long = Math.hypot( flat, dh ) || 1;
				const upX = flat > 0.01 ? - dx / flat * dh / long : 0, upY = flat > 0.01 ? - dy / flat * dh / long : 1, upH = flat > 0.01 ? flat / long : 0;
				if ( k ) along += Math.hypot( p[ 0 ] - line[ k - 1 ][ 0 ], p[ 1 ] - line[ k - 1 ][ 1 ] );
				for ( let s = 0; s < SIDES; s ++ ) {

					const c = Math.cos( s / SIDES * 2 * Math.PI ), t = Math.sin( s / SIDES * 2 * Math.PI );
					spots.push( - p[ 0 ] * sx, p[ 2 ] - base, p[ 1 ] * sy );
					normals.push( - ( sideX * c + upX * t ), upH * t, sideY * c + upY * t );
					pipe.push( half, along, p[ 3 ], flow );
					colours.push( ...colour );

				}

			} );
			for ( let k = 0; k + 1 < line.length; k ++ ) for ( let s = 0; s < SIDES; s ++ ) {

				const a = first + k * SIDES + s, b = first + k * SIDES + ( s + 1 ) % SIDES;
				faces.push( a, b, a + SIDES, b, b + SIDES, a + SIDES );

			}

		};

		let done = 0;
		for ( const p of data.pipes ) {

			if ( ++ done % 40 === 0 ) yield;
			const kind = KINDS[ p.kind ], half = Math.max( 0.07, widthOf( p ) / 2 ), line = [];
			p.points.forEach( ( [ px, py ], k ) => {

				const deep = i => p.depths ? Math.max( half, p.depths[ i ] - half ) : kind.cover + half;
				if ( k ) {

					const [ qx, qy ] = p.points[ k - 1 ], n = Math.ceil( Math.hypot( px - qx, py - qy ) / RUN );
					for ( let s = 1; s < n; s ++ ) { const mx = qx + ( px - qx ) * s / n, my = qy + ( py - qy ) * s / n, d = deep( k - 1 ) + ( deep( k ) - deep( k - 1 ) ) * s / n; line.push( [ mx, my, ground( mx, my ) - d, d ] ); }

				}

				line.push( [ px, py, ground( px, py ) - deep( k ), deep( k ) ] );

			} );
			tube( line, half, paint[ p.kind ], [ 'sanitary', 'storm', 'combined', 'trunk' ].includes( kind.id ) ? 1 : 0 );

		}

		yield;
		for ( const { x: hx, y: hy, storm, deep } of data.holes ) {

			const top = ground( hx, hy ), down = deep || ( storm ? 2.5 : 3.1 );
			tube( [ [ hx, hy, top - 0.25, 0.25 ], [ hx, hy, top - down, down ] ], 0.42, paint[ storm ? 2 : 1 ].map( c => c * 0.6 ), 0 );

		}

		yield;
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( spots ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Int8Array( normals.map( v => Math.round( v * 127 ) ) ), 3, true ) );
		yield;
		geometry.setAttribute( 'pipe', new BufferAttribute( new Float32Array( pipe ), 4 ) );
		geometry.setAttribute( 'colour', new BufferAttribute( new Uint8Array( colours.map( v => Math.round( v * 255 ) ) ), 3, true ) );
		geometry.setIndex( spots.length / 3 > 65535 ? new BufferAttribute( new Uint32Array( faces ), 1 ) : new BufferAttribute( new Uint16Array( faces ), 1 ) );
		geometry.computeBoundingSphere();
		const mesh = new Mesh( geometry, material );
		mesh.position.set( - e0, base, n0 );
		mesh.updateMatrixWorld();
		return { mesh, e0, n0, sx, sy, felt: feel( { e0, n0, sx, sy } ) };

	}

	// The ground at a few spots of a square, to tell when it's changed under it: the city past the first
	// square is built as it's driven into, with ground of its own.
	const feel = ( { e0, n0, sx, sy } ) => [ 30, 250, 470 ].flatMap( x => [ 30, 250, 470 ].map( y => city().heightAt( e0 + x * sx, n0 + y * sy ) ) );
	let feltAt = 0;
	function feelAgain() {

		if ( clock - feltAt < 1.5 ) return;
		feltAt = clock;
		for ( const made of squares.values() ) if ( made.mesh && ! made.making && feel( made ).some( ( h, k ) => Math.abs( h - made.felt[ k ] ) > 0.25 ) ) {

			made.stale = true;
			ground.from = null;

		}

	}

	// The squares round here: asked for as they come near, built one a frame, let go well behind.
	function load( here ) {

		const { lat, lon } = whereIs( here.east, here.north );
		const near = squaresNear( index, lat, lon, far ), names = new Set( near.map( s => `${ s.city.id }/${ s.name }` ) );
		for ( const square of near ) {

			const key = `${ square.city.id }/${ square.name }`;
			if ( squares.has( key ) ) continue;
			const made = { square, data: null, mesh: null };
			squares.set( key, made );
			fetchJson( `/cities/pipes/${ square.city.id }/${ square.name }.gz`, true ).then( words => { made.data = readPipes( words ); }, () => { made.failed = clock; } );

		}

		for ( const [ key, made ] of squares ) {

			// (One that didn't come is asked for again in a while.)
			if ( made.failed && clock - made.failed > 10 ) squares.delete( key );
			if ( names.has( key ) || squares.size <= 12 ) continue;
			drop( made );
			squares.delete( key );

		}

		const next = near.map( s => squares.get( `${ s.city.id }/${ s.name }` ) ).find( made => made?.data && ( ! made.mesh || made.stale ) );
		if ( ! next ) return;
		next.making ??= meshOf( next.square, next.data );
		for ( const until = performance.now() + SLICE; performance.now() < until; ) {

			const { done, value } = next.making.next();
			if ( ! done ) continue;
			drop( next );
			Object.assign( next, value, { making: null, stale: false } );
			pipesIn.add( next.mesh );
			return;

		}

	}

	function drop( made ) {

		if ( ! made.mesh ) return;
		pipesIn.remove( made.mesh );
		made.mesh.geometry.dispose();

	}

	// --- the ground ----------------------------------------------------------------------------------

	const ground = { texture: null, values: null, made: null, from: null, row: 0, box: new Vector4(), base: 0 };
	function survey( here ) {

		const step = SPAN / MESH;
		if ( ! ground.made && ( ! ground.from || Math.hypot( here.east - ground.from[ 0 ], here.north - ground.from[ 1 ] ) > MOVED ) ) {

			ground.made = { east: Math.round( here.east ), north: Math.round( here.north ), base: Math.round( here.y ), values: new Uint16Array( MESH * MESH ) };
			ground.row = 0;

		}

		if ( ! ground.made ) return;
		const { east, north, base, values } = ground.made;
		// (The first all at once; after that a few rows a frame.)
		for ( const end = ground.texture ? Math.min( MESH, ground.row + ROWS ) : MESH; ground.row < end; ground.row ++ ) for ( let c = 0; c < MESH; c ++ ) {

			const h = city().heightAt( east + ( c + 0.5 - MESH / 2 ) * step, north + ( ground.row + 0.5 - MESH / 2 ) * step );
			values[ ground.row * MESH + c ] = DataUtils.toHalfFloat( Number.isFinite( h ) ? MathUtils.clamp( h - base, - 900, 900 ) : - 999 );

		}

		if ( ground.row < MESH ) return;
		if ( ! ground.texture ) {

			ground.texture = new DataTexture( values, MESH, MESH, RedFormat, HalfFloatType );
			ground.texture.magFilter = ground.texture.minFilter = LinearFilter;

		} else ground.texture.image.data = values;
		ground.texture.needsUpdate = true;
		ground.box.set( east - SPAN / 2, north - SPAN / 2, 1 / SPAN, base );
		ground.from = [ east, north ];
		ground.made = null;

	}

	// --- the picture ---------------------------------------------------------------------------------

	let pass = null;
	function makePass() {

		const samples = small ? 0 : 4;
		const target = new WebGLRenderTarget( 4, 4, { type: HalfFloatType, samples, depthTexture: new DepthTexture( 4, 4, UnsignedIntType ) } );
		target.depthTexture.minFilter = target.depthTexture.magFilter = NearestFilter;
		const under = new WebGLRenderTarget( 4, 4, { type: HalfFloatType, samples: small ? 2 : 4 } );
		const uniforms = { picture: { value: target.texture }, depth: { value: target.depthTexture }, pipes: { value: under.texture }, heights: { value: null }, box: { value: ground.box }, back: { value: new Matrix4() }, eye: { value: new Vector3() }, exposure: { value: 1 }, share: { value: 0 }, lens: { value: new Vector2() } };
		const quad = new Scene();
		const mesh = new Mesh( new PlaneGeometry( 2, 2 ), new ShaderMaterial( {
			uniforms, depthTest: false, depthWrite: false, toneMapped: false,
			vertexShader: 'varying vec2 at;\nvoid main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
			fragmentShader: /* glsl */`
				varying vec2 at;
				uniform sampler2D picture, pipes, heights;
				uniform highp sampler2D depth;
				uniform vec4 box;
				uniform mat4 back;
				uniform vec3 eye;
				uniform float exposure, share;
				uniform vec2 lens;
				${ GRADE }
				float greyAt( vec2 where ) { return dot( cityGrade( texture2D( picture, where ).rgb * exposure ), vec3( 0.2126, 0.7152, 0.0722 ) ); }
				void main() {
					float d = texture2D( depth, at ).r;
					vec4 w = back * vec4( vec3( at, d ) * 2.0 - 1.0, 1.0 );
					w /= w.w;
					vec2 p = ( vec2( - w.x, w.z ) - box.xy ) * box.z;
					vec2 rim = min( p, 1.0 - p );
					float away = distance( w.xyz, eye );
					// On the ground: at its height there, give or take a kerb, and more far off.
					float over = w.y - box.w - texture2D( heights, clamp( p, 0.0, 1.0 ) ).r, give = 0.42 + 0.012 * away;
					float open = ( 1.0 - smoothstep( give * 0.7, give, abs( over ) ) ) * step( 0.0, min( rim.x, rim.y ) ) * step( d, 0.99999 );
					vec3 day = cityGrade( texture2D( picture, at ).rgb * exposure );
					float grey = dot( day, vec3( 0.2126, 0.7152, 0.0722 ) );
					// What stands on it goes quiet; the ground turns to dark glass, its paint still there to steer by.
					vec3 quiet = mix( vec3( grey ) * vec3( 0.62, 0.76, 1.0 ), day, 0.45 ) * 0.62;
					// (Paint's a thin bright line, darker 35 cm to both sides: a sunny sidewalk's as bright, and isn't.)
					float paint = 0.0;
					if ( open > 0.0 && grey > 0.3 ) {

						vec2 side = vec2( 0.35 * lens.x / away, 0.0 ), ahead = vec2( 0.0, 0.35 * lens.y * clamp( ( eye.y - w.y ) / away, 0.05, 1.0 ) / away );
						float around = min( max( greyAt( at + side ), greyAt( at - side ) ), max( greyAt( at + ahead ), greyAt( at - ahead ) ) );
						paint = smoothstep( 0.3, 0.6, grey ) * smoothstep( 0.08, 0.25, grey - around );

					}
					vec3 glass = vec3( 0.006, 0.012, 0.027 ) + vec3( 0.42, 0.55, 0.78 ) * ( 0.07 * grey + 0.5 * paint );
					vec4 below = texture2D( pipes, at );
					glass = glass * ( 1.0 - 0.82 * below.a ) + below.rgb;
					gl_FragColor = vec4( mix( day, mix( quiet, glass, open ), share ), 1.0 );
					#include <colorspace_fragment>
				}`,
		} ) );
		mesh.frustumCulled = false;
		quad.add( mesh );
		return { target, under, uniforms, quad, eye: new OrthographicCamera() };

	}

	const size = new Vector4(), clear = new Color();
	function draw() {

		pass ??= makePass();
		const { target, under, uniforms } = pass, tone = renderer.toneMapping, alpha = renderer.getClearAlpha();
		renderer.getDrawingBufferSize( size );
		if ( target.width !== size.x || target.height !== size.y ) { target.setSize( size.x, size.y ); under.setSize( size.x, size.y ); }
		renderer.getClearColor( clear );
		renderer.toneMapping = NoToneMapping;
		try {

			renderer.setRenderTarget( target );
			renderer.render( scene, camera );
			renderer.setClearColor( 0x000000, 0 );
			renderer.setRenderTarget( under );
			renderer.render( pipesIn, camera );
			uniforms.heights.value = ground.texture;
			uniforms.back.value.multiplyMatrices( camera.matrixWorld, camera.projectionMatrixInverse );
			uniforms.eye.value.copy( camera.position );
			uniforms.lens.value.set( camera.projectionMatrix.elements[ 0 ], camera.projectionMatrix.elements[ 5 ] ).multiplyScalar( 0.5 );
			uniforms.exposure.value = renderer.toneMappingExposure;
			uniforms.share.value = MathUtils.smoothstep( shown, 0, 1 );
			renderer.setRenderTarget( null );
			renderer.render( pass.quad, pass.eye );

		} finally {

			renderer.setRenderTarget( null );
			renderer.setClearColor( clear, alpha );
			renderer.toneMapping = tone;

		}

	}

	// --- what's said ---------------------------------------------------------------------------------

	// The pipe under a spot (or the nearest within a lane of it): the biggest of those right there.
	function under( here ) {

		let best = null;
		for ( const { data, mesh, e0, n0, sx, sy } of squares.values() ) {

			if ( ! mesh ) continue;
			const x = ( here.east - e0 ) / sx, y = ( here.north - n0 ) / sy;
			if ( x < - 120 || y < - 120 || x > 620 || y > 620 ) continue;
			for ( const pipe of data.pipes ) {

				if ( ! pipe.points.some( ( [ px, py ], k ) => k && Math.min( px, pipe.points[ k - 1 ][ 0 ] ) < x + NEAR && Math.max( px, pipe.points[ k - 1 ][ 0 ] ) > x - NEAR && Math.min( py, pipe.points[ k - 1 ][ 1 ] ) < y + NEAR && Math.max( py, pipe.points[ k - 1 ][ 1 ] ) > y - NEAR ) ) continue;
				const { away, deep } = awayFrom( pipe, x, y );
				// (One with something to tell of comes before one without.)
				const rank = Math.max( 0, away - widthOf( pipe ) / 2 ) - ( pipe.year ? 1.5 : 0 );
				if ( away < NEAR && ( ! best || rank < best.rank ) ) best = { pipe, deep, rank };

			}

		}

		return best;

	}

	let words = '';
	function say( here ) {

		const found = under( here );
		const [ name, rest ] = found ? wordsOf( found.pipe, found.deep ) : [ 'Nothing under here', 'The pipes follow the streets' ];
		const year = found?.pipe.year ?? 0;
		if ( year && ( ! oldest || year < oldest ) ) {

			// (The first one's no news.)
			if ( oldest && year < 1950 ) hud.flash?.( `Your oldest pipe yet: ${ year }` );
			oldest = year;
			try { localStorage.setItem( OLDEST, String( year ) ); } catch { /* private mode */ }

		}

		const text = [ name, rest, oldest ].join( '|' );
		if ( text === words ) return;
		words = text;
		card.querySelector( 'b' ).textContent = name;
		card.querySelector( '.what' ).textContent = rest;
		card.querySelector( '.oldest' ).textContent = oldest ? `Oldest you've driven over: ${ oldest }` : '';
		card.style.setProperty( '--colour', found ? `#${ KINDS[ found.pipe.kind ].colour.toString( 16 ).padStart( 6, '0' ) }` : '#5b6675' );

	}

	// --- on and off ----------------------------------------------------------------------------------

	const here = () => { const h = game.here(); return h ? { east: h.east, north: h.north, y: h.y } : { east: driver.east, north: driver.north, y: driver.y }; };
	const has = () => { if ( ! city()?.data?.origin || failed ) return false; const h = here(), { lat, lon } = whereIs( h.east, h.north ); return covers( lat, lon ); };
	function label() {

		chip.replaceChildren( Object.assign( document.createElement( 'span' ), { textContent: 'Below' } ), on ? 'Pipes' : 'Off' );
		chip.setAttribute( 'aria-pressed', String( on ) );

	}

	function set( to ) {

		if ( to && ! has() ) return;
		on = to;
		label();
		if ( ! on ) { card.hidden = true; return; }
		stats.once( 'city', 'pipes' );
		asking ??= index ? null : fetchJson( '/cities/pipes/index.json' ).then( words => { index = Object.fromEntries( Object.entries( words ).map( ( [ id, list ] ) => [ id, new Set( list ) ] ) ); }, () => {

			on = false;
			label();
			hud.flash?.( 'The pipes didn\'t load. Try again.' );

		} ).finally( () => { asking = null; } );

	}

	chip.addEventListener( 'click', e => { set( ! on ); e.currentTarget.blur(); } );
	addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyJ' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping( e ) || ! game.here() || chip.hidden || document.querySelector( 'dialog[open]' ) ) return;
		set( ! on );

	} );
	label();

	return {
		get on() { return on; },
		// Whether the picture's this one's to draw now.
		get drawing() { return shown > 0 && !! ground.texture && ! busy(); },
		set,
		squares,
		// Another city's opened: none of the last one's are of use.
		opened() {

			for ( const made of squares.values() ) drop( made );
			squares.clear();
			Object.assign( ground, { from: null, made: null } );
			ground.texture?.dispose();
			ground.texture = null;
			if ( ! has() ) set( false ), shown = 0;
			chip.hidden = ! has();
			if ( ! chip.hidden && new URLSearchParams( location.search ).get( 'pipes' ) === '1' ) set( true );

		},
		update( dt ) {

			clock += dt;
			if ( ( told -= dt ) <= 0 ) {

				told = 0.35;
				const there = has();
				if ( chip.hidden === there ) chip.hidden = ! there;
				if ( on && ! there ) set( false );
				const quiet = ! on || ! game.here() || busy();
				if ( card.hidden !== quiet ) card.hidden = quiet;
				if ( ! quiet && index ) say( here() );

			}

			const goal = on && index ? 1 : 0;
			shown = MathUtils.clamp( shown + Math.sign( goal - shown ) * dt * 2.2, 0, 1 );
			if ( ! on && shown === 0 ) return;
			material.uniforms.time.value = clock % 1000;
			material.uniforms.grow.value = 1;
			if ( ! index || busy() ) return;
			feelAgain();
			survey( here() );
			load( here() );

		},
		draw,
	};

}
