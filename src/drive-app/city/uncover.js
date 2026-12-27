import { CanvasTexture, DepthTexture, HalfFloatType, LinearFilter, MathUtils, Matrix4, Mesh, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget } from 'three';
import './uncover.css';
import { GRADE } from './grade.js';
import { STRENGTH, litUniforms } from './lit-road.js';
import { createAreas } from './areas.js';
import { areasOf, createLit, createStreets, gridOf, kmText, passed, percent, shareOf } from './uncover-rules.js';
import { isTyping } from '../../walk.js';

// Uncover the Earth, in City Drive: every street you drive, jump or fly over turns gold and stays that way, in this
// browser, wherever on Earth it is (uncover-rules.js says what counts). Three things show it:
//
// - the street itself, while you drive (lit-road.js's gold, from a picture of the streets round you
//   drawn here) if the menu's switch for it is on (it starts off), and the same streets on the small map, with how much of where you are is uncovered;
// - a word when a quarter, a half, three quarters or all of a neighbourhood's done;
// - the city from above (U, or a tap on the percent): what you've driven in full colour, its streets
//   gold, and everything else in the dark, with each neighbourhood's percent on it. The city's drawn as
//   ever, then darkened as a picture, by where each spot lies: nothing in the city's own materials.
//   It opens by itself when the last of a neighbourhood's streets is lit.
//
// The neighbourhoods are the open map's own, anywhere on Earth, and a percent is of all of one's streets,
// not only those built round you (areas.js). Till they're read, or with no connection, it's what's built
// that's counted, by city. The streets driven, not only flown over, go up to the boards (driven.js).

const KEPT = 'world-drive.lit.', DRIVEN = 'world-drive.driven.', GOLD_KEPT = 'world-drive.gold-road';
// The picture round the car: its side (m), and in pixels; drawn afresh past this far from its middle.
const PATCH = 720, MOVED = 130;
// How far a street's edge is ramped in it, each way (m).
const RAMP = 2.5;
// Looked for under the car every so often (m); a longer jump than that is the map's doing.
const STEP = 4, JUMP = 60;
// Flying, the streets this near under you light up, whichever way they run: a street's worth to a
// pass, so a whole neighbourhood is still a few turns over it. Looked for this often (m).
const WING = 30, FLOWN = 10;
// The city from above: the nearest it's looked at from (m).
const NEAREST = 450;
const GOLD = '#ffc531';
// Names are read this far round the car (m), again past half of it; an area's streets once it's been in
// one this long (s): not every one that's flown over.
const NAMED = 4000, STAY = 3;
// A street driven before its area's name is known waits for it no longer than this (s).
const NAMELESS = 40;

const kept = prefix => ( {
	get( key ) { try { return localStorage.getItem( prefix + key ); } catch { return null; } },
	set( key, text ) { try { localStorage.setItem( prefix + key, text ); return true; } catch { return false; } },
	clear() { try { for ( const key of Object.keys( localStorage ) ) if ( key.startsWith( prefix ) ) localStorage.removeItem( key ); } catch { /* private mode */ } },
} );

/**
 * @param renderer, scene, camera, driver, hud, game the page's
 * @param small a phone or tablet: smaller pictures, less far
 * @param city () => the city open, or null; outskirts () => the squares past it, or null
 * @param whereIs ( east, north ) => { lat, lon }
 * @param afloat () => the ride's a boat now
 * @param resume () => void, on with the drive
 * @param stats the play stats
 * @param boards the streets' board: { driven: driven.js's, standing( area ) => a promise of { rank, total } or null, open( area ) }
 */
export function createUncover( { renderer, scene, camera, driver, hud, game, small, city, outskirts, whereIs, afloat, resume, stats, boards = null, high = () => false, areas = createAreas() } ) {

	const $ = id => document.getElementById( id );
	const pill = $( 'lit' ), view = $( 'uncover' ), map = $( 'map' );
	const lit = createLit( kept( KEPT ) ), drove = createLit( kept( DRIVEN ) );
	// The city's own streets, and by square those of the ones past it: { streets, dx, dy, version }.
	let of = null, own = null;
	const squares = new Map();
	let unsaved = 0, fresh = 0, freshFor = 0, paint = null;
	// Where you are: { label, name, id, town } (area-rules.js's, or only a label and a name, the city's or its
	// own part of it, till the map's are read), and for how long (s).
	let areaNow = null, stayed = 0;

	// --- what's lit ----------------------------------------------------------------------------------

	const make = ( roads, dx, dy, areaOf ) => {

		const where = ( e, n ) => whereIs( e + dx, n + dy );
		const streets = createStreets( { roads, lit, areaOf, whereIs: where, driven: drove, onDriven: pieces => {

			for ( const p of pieces ) nameless.push( { ...where( ( p.ax + p.bx ) / 2, ( p.ay + p.by ) / 2 ), since: clock, piece: { block: p.block, cell: p.cell, length: p.length } } );

		} } );
		boards?.driven.want( streets.blocks );
		return { dx, dy, streets };

	};

	// A city's been opened: its streets, with what was lit of them before.
	function opened() {

		squares.clear();
		of = city();
		own = of?.data?.roads && of.data.origin ? make( of.data.roads, 0, 0, areasOf( of.data.id, of.spec.name ) ) : null;
		areaNow = null;
		// (Where you are is looked up again before it's said.)
		placed = 0;
		naming.at = null;
		patch.at = null;
		whole.of = null;

	}

	// The streets a spot's on: the city's own or a square's past it, and the spot in its metres.
	function under( east, north ) {

		const tile = outskirts()?.under( east, north )?.tile;
		if ( ! tile ) return own;
		return squares.get( tile ) ?? null;

	}

	// --- the areas' names ----------------------------------------------------------------------------

	// The map's areas come to so far, by label.
	const named = new Map();
	const naming = { at: null, busy: false, wait: 0, squares: 0 };
	let clock = 0, nameless = [];
	const breath = () => new Promise( done => setTimeout( done, 0 ) );

	// The names round a spot, read; then each piece of street put in its area, a few ms at a time.
	async function nameRound( east, north ) {

		const ours = own, { lat, lon } = whereIs( east, north );
		naming.busy = true;
		Object.assign( naming, { at: { east, north }, squares: squares.size } );
		try {

			await areas.near( lat, lon, NAMED );
			if ( own !== ours ) return;
			const jobs = [];
			for ( const one of [ own, ...squares.values() ] ) {

				const names = [];
				let since = performance.now();
				for ( const p of one.streets.pieces ) {

					const spot = whereIs( ( p.ax + p.bx ) / 2 + one.dx, ( p.ay + p.by ) / 2 + one.dy ), area = areas.at( spot.lat, spot.lon );
					if ( area && ! named.has( area.label ) ) named.set( area.label, area );
					names.push( area?.label ?? '' );
					if ( performance.now() - since > 3 ) { await breath(); since = performance.now(); if ( own !== ours ) return; }

				}

				jobs.push( () => one.streets.again( names ) );

			}

			for ( const job of jobs ) job();
			own.named = true;
			// (The words on the small map are looked up afresh.)
			placed = 0;

		} catch ( err ) {

			// (No connection: the city's own names do, and it's tried again further on.)
			console.info( 'City Drive: no area names', err?.message ?? err );
			naming.wait = 60;

		} finally { naming.busy = false; }

	}

	function nameThem( dt, here ) {

		clock += dt;
		if ( nameless.length ) {

			const by = new Map();
			nameless = nameless.filter( one => {

				if ( ! areas.knows( one.lat, one.lon ) && clock - one.since < NAMELESS ) return true;
				const area = areas.at( one.lat, one.lon ), list = by.get( area?.id );
				if ( list ) list.pieces.push( one.piece );
				else by.set( area?.id, { area, pieces: [ one.piece ] } );
				return false;

			} );
			for ( const { area, pieces } of by.values() ) boards?.driven.drove( area, pieces );

		}

		// (Flown high up there are no streets to put a name to.)
		if ( naming.busy || ! here || ! own || high() || ( naming.wait -= dt ) > 0 ) return;
		const gone = naming.at ? Math.hypot( here.east - naming.at.east, here.north - naming.at.north ) : Infinity;
		if ( gone < NAMED / 2 && naming.squares === squares.size ) return;
		naming.wait = 4;
		nameRound( here.east, here.north );

	}

	// Where a spot is, as areaNow has it.
	function areaAt( lat, lon ) {

		const area = own.named ? areas.at( lat, lon ) : null;
		if ( area ) return area;
		const name = own.named && of.data.id !== 'vancouver' ? of.spec.name : areasOf( of.data.id, of.spec.name )( lat, lon );
		return { label: name, name, id: null };

	}

	// How much of an area's lit: { share, or null while it isn't known, lit, total (m) }. The whole of it if its
	// streets are read; else what's built of it (all there is to go by with no map).
	function litOf( area ) {

		const read = area.id ? areas.whole( area )?.whole : null;
		if ( read ) return { share: shareOf( read ), lit: read.lit, total: read.total };
		if ( ! area.id ) { const one = own.streets.areas.get( area.label ) ?? own.streets.all; return { share: shareOf( one ), lit: one.lit, total: one.total }; }
		let sum = 0;
		for ( const { streets } of [ own, ...squares.values() ] ) sum += streets.areas.get( area.label )?.lit ?? 0;
		return { share: null, lit: sum, total: 0 };

	}

	const figureOf = ( { share, lit: metres } ) => share === null ? kmText( metres ) : percent( share );

	// Someone else is driving in this browser now; or more was driven, on another device.
	boards?.driven.listen( {
		forget: () => drove.clear(),
		onDriven( found ) {

			for ( const [ block, cells ] of found ) for ( const cell of cells ) { lit.add( { block, cell } ); drove.add( { block, cell } ); }
			for ( const [ block, cells ] of found ) areas.light( [ ...cells ].map( cell => gridOf( { block, cell } ) ) );
			for ( const one of own ? [ own, ...squares.values() ] : [] ) {

				const lighted = one.streets.again();
				if ( ! lighted.length ) continue;
				lit.count( lighted.reduce( ( sum, piece ) => sum + piece.length, 0 ) );
				patch.late ||= 0.4;
				if ( one === own ) paint?.( lighted );
				else one.fresh = true;

			}

			unsaved ||= 3;

		},
	} );

	const last = { east: 0, north: 0, known: false };
	function mark( dt ) {

		const flying = driver.flying || !! driver.aircraft?.on, jumping = ! flying && ! driver.grounded;
		if ( ! driver.active || ! own || ! flying && afloat() ) return void ( last.known = false );
		const { east, north, heading, y } = driver;
		const gone = last.known ? Math.hypot( east - last.east, north - last.north ) : Infinity;
		if ( gone < ( flying ? FLOWN : STEP ) ) return;
		// (A jet goes a long way in one slow frame.)
		const near = gone < JUMP + Math.abs( driver.speed ) * dt * 2;
		// (The way it's going, not the way it's pointing: a drift is still down the street.)
		const steps = near ? Math.ceil( gone / ( flying ? FLOWN : STEP ) ) : 0;
		const way = near ? Math.atan2( east - last.east, north - last.north ) * 180 / Math.PI : heading;
		for ( let k = 1; k <= steps; k ++ ) {

			const e = last.east + ( east - last.east ) * k / steps, n = last.north + ( north - last.north ) * k / steps;
			const here = under( e, n );
			if ( ! here ) continue;
			const before = here === own && ! own.named ? new Map( [ ...own.streets.areas.values() ].map( a => [ a.name, shareOf( a ) ] ) ) : null;
			const floor = flying || jumping ? outskirts()?.heightAt( e, n ) ?? of.heightAt( e, n ) : null;
			const lighted = flying ? here.streets.fly( e - here.dx, n - here.dy, WING, y, floor ) : here.streets.drive( e - here.dx, n - here.dy, way, y, floor );
			if ( lighted.length ) light( here, lighted, before, flying ? 0.4 : 0.12 );

		}

		Object.assign( last, { east, north, known: true } );

	}

	// (`wait`: how soon, in seconds, the road's gold is drawn afresh: from the air there's more, further off.)
	function light( here, lighted, before, wait ) {

		let length = 0;
		for ( const piece of lighted ) length += piece.length;
		lit.count( length );
		unsaved ||= 3;
		fresh += length;
		freshFor = 3;
		patch.late ||= wait;
		if ( here === own ) paint?.( lighted );
		else here.fresh = true;
		for ( const [ name, was ] of before ?? [] ) { const area = own.streets.areas.get( name ); reached( { name }, was, shareOf( area ), area.total ); }
		const wholes = areas.held.map( ( { area, whole: one } ) => [ area, one, shareOf( one ) ] );
		areas.light( lighted.map( gridOf ) );
		for ( const [ area, one, was ] of wholes ) reached( area, was, shareOf( one ), one.total );

	}

	// A quarter, a half, three quarters or all of an area's lit: a word, points, and for all of it the look
	// from above. (A few streets have no quarters worth a word.)
	let finished = null;
	function reached( area, was, now, total ) {

		const done = passed( was, now );
		if ( ! done || total < 2000 ) return;
		hud.flash?.( now >= 1 ? `${ area.name } uncovered!` : `${ area.name } ${ Math.round( done[ 0 ] * 100 ) }% uncovered` );
		driver.payTricks( [ { name: 'Streets uncovered', points: done[ 1 ] } ], { boost: false } );
		if ( now >= 1 && area.id ) finished = { area, wait: 1.6 };

	}

	const save = () => { lit.save(); drove.save(); };
	// (Leaving: what's still waiting for its area's name goes without.)
	const leave = () => { save(); for ( const one of nameless ) one.since = - Infinity; nameThem( 0, null ); boards?.driven.keep(); };
	addEventListener( 'pagehide', leave );
	document.addEventListener( 'visibilitychange', () => { if ( document.hidden ) leave(); } );

	// Lit pieces as lines on a canvas whose corner is at ( x, y ), `scale` px to the metre.
	function lines( g, pieces, x, y, scale ) {

		g.beginPath();
		for ( const p of pieces ) {

			g.moveTo( ( p.ax - x ) * scale, ( p.ay - y ) * scale );
			g.lineTo( ( p.bx - x ) * scale, ( p.by - y ) * scale );

		}

		g.stroke();

	}

	const byWidth = pieces => {

		const widths = new Map();
		for ( const p of pieces ) {

			const w = Math.round( p.width * 2 ) / 2, list = widths.get( w );
			if ( list ) list.push( p );
			else widths.set( w, [ p ] );

		}

		return widths;

	};
	// Each drawn over the last keeping the brighter: where streets meet they join, with no edge between.
	const canvasOf = side => {

		const canvas = document.createElement( 'canvas' );
		canvas.width = canvas.height = side;
		const g = canvas.getContext( '2d' );
		g.lineCap = g.lineJoin = 'round';
		return { canvas, g, clear() { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect( 0, 0, side, side ); g.globalCompositeOperation = 'lighten'; } };

	};
	const textureOf = canvas => Object.assign( new CanvasTexture( canvas ), { flipY: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter } );

	// --- the gold on the road ------------------------------------------------------------------------

	const patch = { side: small ? 512 : 1024, at: null, late: 0, made: null, texture: null };
	const goldSwitch = $( 'gold-streets' );
	// (Off till it's asked for. Its own key: the 3D Earth's switch, `gold-streets`, starts on.)
	let gold = false;
	try { gold = localStorage.getItem( GOLD_KEPT ) === 'on'; } catch { /* private mode */ }
	goldSwitch.checked = gold;
	goldSwitch.addEventListener( 'change', () => {

		gold = goldSwitch.checked;
		try { localStorage.setItem( GOLD_KEPT, gold ? 'on' : 'off' ); } catch { /* private mode */ }

	} );

	function goldRoad( dt, here ) {

		litUniforms.litGlow.value = gold && here && patch.at ? STRENGTH : 0;
		if ( ! gold || ! here || ! own ) return;
		if ( patch.late > 0 ) patch.late -= dt;
		const moved = ! patch.at || Math.hypot( patch.at.east - here.east, patch.at.north - here.north ) > MOVED;
		if ( ! moved && ! ( patch.late < 0 ) ) return;
		patch.late = 0;
		patch.made ??= canvasOf( patch.side );
		patch.texture ??= litUniforms.litMap.value = textureOf( patch.made.canvas );
		if ( moved ) patch.at = { east: Math.round( here.east ), north: Math.round( here.north ) };
		const { g } = patch.made, scale = patch.side / PATCH, x = patch.at.east - PATCH / 2, y = patch.at.north - PATCH / 2;
		patch.made.clear();
		for ( const { streets, dx, dy } of [ own, ...squares.values() ] ) {

			const widths = byWidth( streets.near( patch.at.east - dx, patch.at.north - dy, PATCH * 0.72 ).filter( p => p.on ) );
			for ( const [ width, pieces ] of widths ) for ( let s = RAMP; s >= - RAMP; s -= RAMP / 4 ) {

				const wide = ( width + s * 2 ) * scale;
				if ( wide <= 0.3 ) continue;
				g.lineWidth = wide;
				g.strokeStyle = `rgb(${ Math.round( 255 * ( 0.5 - s / RAMP / 2 ) ) },0,0)`;
				lines( g, pieces, x - dx, y - dy, scale );

			}

		}

		patch.texture.needsUpdate = true;
		litUniforms.litBox.value.set( x, y, 1 / PATCH, 0 );

	}

	// --- the small map and its percent ---------------------------------------------------------------

	let shown = '', placed = 0;
	function percentLine( dt, here ) {

		const on = !! here && !! own && ! map.hidden;
		if ( pill.hidden === on ) { pill.hidden = ! on; placed = 0; }
		if ( ! on ) return;
		// (Under the map, wherever the page has put that: it's somewhere else on every kind of screen.)
		if ( ( placed -= dt ) <= 0 ) {

			placed = 0.5;
			const box = map.getBoundingClientRect();
			pill.style.left = `${ box.left }px`;
			pill.style.width = `${ box.width }px`;
			pill.style.top = `${ box.top }px`;
			const { lat, lon } = whereIs( here.east, here.north );
			const area = areaAt( lat, lon );
			stayed = area.label === areaNow?.label ? stayed + 0.5 : 0;
			areaNow = area;
			if ( area.id && stayed >= STAY ) areas.whole( area, lat, lon, lit );

		}

		if ( ( freshFor -= dt ) <= 0 ) fresh = 0;
		const text = fresh >= 10 ? `+${ fresh < 1000 ? `${ Math.floor( fresh / 10 ) * 10 } m` : kmText( fresh ) }|new road` : `${ figureOf( litOf( areaNow ) ) }|${ areaNow.name }`;
		if ( text === shown ) return;
		shown = text;
		const [ figure, words ] = text.split( '|' );
		pill.querySelector( 'b' ).textContent = figure;
		pill.querySelector( 'span' ).textContent = words;
		pill.classList.toggle( 'fresh', fresh >= 10 );

	}

	// --- the city from above -------------------------------------------------------------------------

	const above = { on: false, area: null, done: false, read: 0, since: 0, yaw: 0, tilt: 34, far: 1500, still: 0, near: 1, from: new Vector3(), look: new Vector3(), ground: 0, east: 0, north: 0 };
	// (A phone's graphics memory holds only what's been seen: not the whole city for one look.)
	const reach = small ? 1900 : 5200;
	const whole = { side: small ? 1536 : 3072, span: small ? 3600 : 6400, of: null, made: null, texture: null, x: 0, y: 0 };
	const tags = view.querySelector( '.tags' );
	let labels = [], pass = null;

	// Red: how much of a spot's uncovered, wide and soft round the streets driven. Green: those
	// streets. Blue: every other street, so what's left to drive is there to see.
	function pictureWhole() {

		whole.made ??= canvasOf( whole.side );
		const { g } = whole.made, scale = whole.side / whole.span;
		whole.x = above.east - whole.span / 2;
		whole.y = above.north - whole.span / 2;
		whole.made.clear();
		for ( const { streets, dx, dy } of [ own, ...squares.values() ] ) {

			const near = streets.near( above.east - dx, above.north - dy, whole.span / 2 ), on = near.filter( p => p.on );
			g.strokeStyle = 'rgb(0,0,255)';
			for ( const [ width, pieces ] of byWidth( near.filter( p => ! p.on && p.width >= 6 ) ) ) { g.lineWidth = Math.max( 1, width * 0.4 * scale ); lines( g, pieces, whole.x - dx, whole.y - dy, scale ); }
			for ( let k = 0; k <= 10; k ++ ) {

				g.strokeStyle = `rgb(${ Math.round( 255 * MathUtils.smoothstep( k + 1, 0, 11 ) ) },0,0)`;
				g.lineWidth = ( 190 - k * 13 ) * scale;
				lines( g, on, whole.x - dx, whole.y - dy, scale );

			}

			for ( const [ width, pieces ] of byWidth( on ) ) for ( const [ wide, bright ] of [ [ 1.5, 90 ], [ 0.95, 255 ] ] ) {

				g.lineWidth = Math.max( 1.5, width * wide * scale );
				g.strokeStyle = `rgb(0,${ bright },0)`;
				lines( g, pieces, whole.x - dx, whole.y - dy, scale );

			}

		}

		whole.texture ??= textureOf( whole.made.canvas );
		whole.texture.needsUpdate = true;

	}

	function makePass() {

		const target = new WebGLRenderTarget( 4, 4, { type: HalfFloatType, samples: small ? 2 : 4, depthTexture: new DepthTexture( 4, 4, UnsignedIntType ) } );
		const uniforms = { picture: { value: target.texture }, depth: { value: target.depthTexture }, lit: { value: null }, box: { value: new Vector4() }, back: { value: new Matrix4() }, exposure: { value: 1 }, dark: { value: 0 }, night: { value: 0 } };
		const material = new ShaderMaterial( {
			uniforms, depthTest: false, depthWrite: false, toneMapped: false,
			vertexShader: 'varying vec2 at;\nvoid main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
			fragmentShader: /* glsl */`
				varying vec2 at;
				uniform sampler2D picture;
				uniform highp sampler2D depth;
				uniform sampler2D lit;
				uniform vec4 box;
				uniform mat4 back;
				uniform float exposure, dark, night;
				${ GRADE }
				void main() {
					float d = texture2D( depth, at ).r;
					vec4 w = back * vec4( vec3( at, d ) * 2.0 - 1.0, 1.0 );
					w /= w.w;
					vec2 p = ( vec2( - w.x, w.z ) - box.xy ) * box.z;
					vec3 mask = texture2D( lit, p ).rgb;
					vec2 rim = min( p, 1.0 - p );
					mask *= smoothstep( 0.0, 0.05, min( rim.x, rim.y ) ) * step( d, 0.99999 );
					vec3 c = texture2D( picture, at ).rgb * exposure;
					// (By night what's uncovered is lit up all the same.)
					vec3 day = cityGrade( c * ( 1.0 + dark * ( 0.42 + 2.2 * night ) ) );
					float grey = dot( day, vec3( 0.2126, 0.7152, 0.0722 ) );
					vec3 unlit = vec3( 0.10, 0.155, 0.27 ) * ( 0.05 + 0.62 * grey ) + vec3( 0.10, 0.17, 0.30 ) * 0.5 * mask.b;
					vec3 warm = day * vec3( 1.06, 1.0, 0.92 );
					vec3 gold = vec3( 1.0, 0.63, 0.13 );
					vec3 shown = mix( unlit, warm, mask.r ) + gold * 0.10 * mask.r;
					shown = mix( shown, gold * ( 0.8 + 0.35 * grey ), 0.88 * mask.g );
					gl_FragColor = vec4( mix( day, shown, dark ), 1.0 );
					#include <colorspace_fragment>
				}`,
		} );
		const quad = new Scene(), eye = new OrthographicCamera();
		const mesh = new Mesh( new PlaneGeometry( 2, 2 ), material );
		mesh.frustumCulled = false;
		quad.add( mesh );
		return { target, uniforms, quad, eye };

	}

	const size = new Vector4();
	function draw( night ) {

		pass ??= makePass();
		const { target, uniforms } = pass, fog = scene.fog, was = { near: fog.near, far: fog.far, tone: renderer.toneMapping };
		renderer.getDrawingBufferSize( size );
		if ( target.width !== size.x || target.height !== size.y ) target.setSize( size.x, size.y );
		fog.near = reach * 0.75;
		fog.far = reach * 1.6;
		renderer.toneMapping = NoToneMapping;
		renderer.setRenderTarget( target );
		renderer.render( scene, camera );
		renderer.setRenderTarget( null );
		Object.assign( fog, { near: was.near, far: was.far } );
		uniforms.lit.value = whole.texture;
		uniforms.box.value.set( whole.x, whole.y, 1 / whole.span, 0 );
		uniforms.back.value.multiplyMatrices( camera.matrixWorld, camera.projectionMatrixInverse );
		uniforms.exposure.value = renderer.toneMappingExposure;
		uniforms.dark.value = MathUtils.smoothstep( above.since, 0.25, 1.6 );
		uniforms.night.value = night;
		renderer.render( pass.quad, pass.eye );
		renderer.toneMapping = was.tone;

	}

	function look( dt ) {

		above.since += dt;
		// Round slowly by itself, until it's turned by hand; and again after a while.
		above.still -= dt;
		if ( above.still <= 0 && ! above.held ) above.yaw += dt * 2.2;
		// (An area's streets just read: its percent's known now.)
		if ( above.read !== areas.held.length ) fill();
		const yaw = above.yaw * Math.PI / 180, tilt = above.tilt * Math.PI / 180;
		// Up and back from the car in a second or two, not all at once.
		const up = MathUtils.smootherstep( above.since, 0, 2.2 );
		const e = above.east - Math.sin( yaw ) * Math.cos( tilt ) * above.far, n = above.north - Math.cos( yaw ) * Math.cos( tilt ) * above.far;
		const target = above.look.set( - above.east, above.ground, above.north );
		camera.position.set( - e, above.ground + Math.sin( tilt ) * above.far, n );
		if ( up < 1 ) camera.position.lerpVectors( above.from, camera.position, up );
		camera.up.set( 0, 1, 0 );
		camera.lookAt( target );
		camera.updateMatrixWorld();
		for ( const label of labels ) {

			at.set( - label.east, label.y, label.north ).project( camera );
			const x = ( at.x + 1 ) / 2 * innerWidth, y = ( 1 - at.y ) / 2 * innerHeight;
			const seen = at.z < 1 && Math.abs( at.x ) < 0.96 && Math.abs( at.y ) < 0.94 && above.since > 1.2 && ! words.some( box => x > box.left - 50 && x < box.right + 50 && y > box.top - 4 && y < box.bottom + 44 );
			if ( label.box.hidden === seen ) label.box.hidden = ! seen;
			if ( seen ) label.box.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px ) translate( -50%, -100% )`;

		}

	}

	// Where the words, the list and the button are, so that no name on the city is drawn under them.
	let words = [];
	const measure = () => { words = [ 'header', '.areas', '.board', '.close' ].map( part => view.querySelector( part ).getBoundingClientRect() ).filter( box => box.width > 0 ); };
	addEventListener( 'resize', () => above.on && measure() );

	const at = new Vector3();
	function fill() {

		// Every area with streets built round here, those with enough of them, and the middle of what's built.
		const found = new Map();
		for ( const { streets, dx, dy } of [ own, ...squares.values() ] ) for ( const p of streets.pieces ) if ( p.area ) {

			let one = found.get( p.area );
			if ( ! one ) found.set( p.area, one = { area: ( own.named && named.get( p.area ) ) || { label: p.area, name: p.area, id: null }, length: 0, east: 0, north: 0, n: 0 } );
			one.length += p.length;
			one.east += p.ax + dx;
			one.north += p.ay + dy;
			one.n ++;

		}

		const list = [ ...found.values() ].filter( one => one.length > 500 ).map( one => ( { ...one, east: one.east / one.n, north: one.north / one.n, mine: one.area.label === areaNow?.label, ...litOf( one.area ) } ) );
		// The words: the area you're in, or with no map, the city's.
		const area = above.area, told = area ? litOf( area ) : { share: shareOf( own.streets.all ), lit: own.streets.all.lit, total: own.streets.all.total };
		view.classList.toggle( 'done', above.done );
		view.querySelector( '.place' ).textContent = above.done ? `${ area.name } finished!` : area?.label ?? of.spec.name;
		view.querySelector( '.share' ).textContent = figureOf( told );
		view.querySelector( '.km' ).textContent = above.done ? `Every street of it: ${ kmText( told.total ) }` : told.share === null ? 'of its streets so far' : `${ kmText( told.lit ) } of ${ kmText( told.total ) } of streets`;
		view.querySelector( '.world' ).textContent = `${ kmText( lit.metres ) } uncovered on Earth so far`;
		// The one you're in first, then the furthest along.
		const best = list.length > 1 ? [ ...list ].sort( ( a, b ) => b.mine - a.mine || ( b.share ?? 0 ) - ( a.share ?? 0 ) || b.lit - a.lit ).slice( 0, 4 ) : [];
		view.querySelector( '.areas' ).replaceChildren( ...best.map( one => {

			const row = document.createElement( 'li' ), bar = document.createElement( 'i' );
			row.append( Object.assign( document.createElement( 'span' ), { textContent: one.area.name } ), Object.assign( document.createElement( 'b' ), { textContent: figureOf( one ) } ), bar );
			bar.style.setProperty( '--share', one.share ?? 0 );
			return row;

		} ) );
		// The list's own streets are read for their percents. (On a phone there's no list, and less memory.)
		if ( ! small ) for ( const { area: one } of best ) if ( one.id && ! areas.whole( one ) ) {

			const p = own.streets.pieces.find( piece => piece.area === one.label );
			if ( ! p ) continue;
			const { lat, lon } = whereIs( ( p.ax + p.bx ) / 2, ( p.ay + p.by ) / 2 );
			areas.whole( one, lat, lon, lit );

		}

		above.read = areas.held.length;
		// Each neighbourhood's percent over the middle of its streets, and where you are.
		labels = list.length > 1 ? list.map( one => {

			const { east, north } = one, box = document.createElement( 'p' );
			box.append( Object.assign( document.createElement( 'span' ), { textContent: one.area.name } ) );
			// (One whose streets aren't read says how far you've driven in it, if you have.)
			if ( one.share !== null || one.lit > 0 ) box.append( Object.assign( document.createElement( 'b' ), { textContent: figureOf( one ) } ) );
			box.classList.toggle( 'some', one.lit > 0 );
			return { box, east, north, y: Math.max( 0, outskirts()?.heightAt( east, north ) ?? of.heightAt( east, north ) ) + 60 };

		} ) : [];
		const you = Object.assign( document.createElement( 'p' ), { className: 'you', textContent: 'You' } );
		labels.push( { box: you, east: above.east, north: above.north, y: above.ground + 12 } );
		for ( const { box } of labels ) box.hidden = true;
		tags.replaceChildren( ...labels.map( label => label.box ) );
		measure();

	}

	// The board of the area looked at: a button that says where you are on it.
	const boardButton = view.querySelector( '.board' );
	function standing() {

		const { area } = above;
		boardButton.hidden = ! area || ! boards?.on;
		if ( boardButton.hidden ) return;
		boardButton.textContent = `Who's driven the most of ${ area.name }`;
		measure();
		boards.standing( area ).then( me => {

			if ( above.area !== area || ! me ) return;
			boardButton.textContent = `You're #${ me.rank } of ${ me.total } in ${ area.name }`;
			measure();

		} );

	}

	boardButton.addEventListener( 'click', () => {

		const { area } = above;
		close();
		boards.open( area );

	} );

	// done: the area just finished, if it's opened for that.
	function open( done = null ) {

		const here = game.here();
		if ( above.on || ! here || ! own ) return;
		save();
		Object.assign( above, { area: done ?? ( areaNow?.id ? areaNow : null ), done: !! done, on: true, since: 0, still: 0, held: false, yaw: here.heading, tilt: 34, far: small ? 1150 : 1500, east: here.east, north: here.north, ground: here.y ?? of.heightAt( here.east, here.north ), near: camera.near } );
		above.from.copy( camera.position );
		game.pause();
		$( 'menu' ).hidden = true;
		document.body.classList.add( 'uncovering' );
		view.hidden = false;
		camera.near = 8;
		camera.updateProjectionMatrix();
		pictureWhole();
		fill();
		standing();
		stats.add( 'city', 'uncover' );

	}

	function close() {

		if ( ! above.on ) return;
		above.on = false;
		view.hidden = true;
		document.body.classList.remove( 'uncovering' );
		camera.near = above.near;
		camera.updateProjectionMatrix();
		// (A phone's graphics memory: the city's own picture is all it holds while driving.)
		if ( small && pass ) { pass.target.dispose(); whole.texture.dispose(); }
		resume();

	}

	pill.addEventListener( 'click', e => { e.currentTarget.blur(); open(); } );
	view.querySelector( '.close' ).addEventListener( 'click', close );
	addEventListener( 'keydown', e => {

		if ( e.repeat || e.metaKey || e.ctrlKey || e.altKey ) return;
		if ( above.on ) {

			if ( ! [ 'KeyU', 'Escape', 'Enter', 'Space' ].includes( e.code ) ) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			close();

		} else if ( e.code === 'KeyU' && ! isTyping( e ) && game.here() && $( 'bigmap' ).hidden && ! document.querySelector( 'dialog[open]' ) ) open();

	}, true );

	// Turned by a drag, nearer and further by the wheel or two fingers.
	const fingers = new Map();
	const zoom = by => { above.far = MathUtils.clamp( above.far * by, NEAREST, small ? 1500 : 3400 ); };
	const apart = () => { const [ a, b ] = [ ...fingers.values() ]; return Math.hypot( a.x - b.x, a.y - b.y ); };
	view.addEventListener( 'pointerdown', e => {

		if ( e.target.closest( 'button' ) ) return;
		view.setPointerCapture( e.pointerId );
		fingers.set( e.pointerId, { x: e.clientX, y: e.clientY } );
		above.held = true;

	} );
	view.addEventListener( 'pointermove', e => {

		const finger = fingers.get( e.pointerId );
		if ( ! finger ) return;
		const was = fingers.size === 2 ? apart() : 0, dx = e.clientX - finger.x, dy = e.clientY - finger.y;
		Object.assign( finger, { x: e.clientX, y: e.clientY } );
		if ( fingers.size === 2 ) return zoom( was / Math.max( 20, apart() ) );
		above.yaw += dx * 0.25;
		above.tilt = MathUtils.clamp( above.tilt + dy * 0.15, 14, 80 );

	} );
	for ( const type of [ 'pointerup', 'pointercancel' ] ) view.addEventListener( type, e => {

		fingers.delete( e.pointerId );
		above.held = fingers.size > 0;
		above.still = 5;

	} );
	view.addEventListener( 'wheel', e => { e.preventDefault(); zoom( Math.exp( MathUtils.clamp( e.deltaY, - 120, 120 ) * 0.0015 ) ); }, { passive: false } );

	return {
		opened, open: () => open(), close, lit,
		get on() { return above.on; },
		// How far the city's drawn while it's looked at from above.
		get range() { return above.on ? reach : 0; },
		get streets() { return own?.streets ?? null; },
		// The area you're in, once the map's name for it is known: { id, name, label, town }.
		get area() { return areaNow?.id ? areaNow : null; },
		areas,
		view: above,
		// The small map's picture of the city, just painted: its lit streets on it, and each new one as
		// it's driven. painter( g, west, north, scale ): the canvas and where in it the city lies.
		onMap( g, west, north, scale ) {

			const put = pieces => {

				g.save();
				g.strokeStyle = GOLD;
				g.lineCap = 'round';
				g.lineWidth = 3;
				g.beginPath();
				for ( const p of pieces ) { g.moveTo( ( p.ax - west ) * scale, ( north - p.ay ) * scale ); g.lineTo( ( p.bx - west ) * scale, ( north - p.by ) * scale ); }
				g.stroke();
				g.restore();

			};
			paint = put;
			if ( own ) put( own.streets.pieces.filter( p => p.on ) );

		},
		// The same for a square past the first: true if there's something new to put on it.
		onSquare( tile, g, side, scale ) {

			const square = squares.get( tile );
			if ( ! square || ( ! square.fresh && square.painted ) ) return;
			square.fresh = false;
			square.painted = true;
			g.strokeStyle = GOLD;
			g.lineCap = 'round';
			g.lineWidth = 3;
			g.beginPath();
			for ( const p of square.streets.pieces ) if ( p.on ) { g.moveTo( ( p.ax + side / 2 ) * scale, ( side / 2 - p.ay ) * scale ); g.lineTo( ( p.bx + side / 2 ) * scale, ( side / 2 - p.by ) * scale ); }
			g.stroke();

		},
		// Every frame, after the driver's moved.
		update( dt ) {

			if ( ! of || of !== city() ) return;
			const out = outskirts(), here = game.here();
			// (A square a frame at most: cutting its streets up takes a moment.)
			const next = out?.ready.find( tile => ! squares.has( tile ) );
			if ( next ) { squares.set( next, make( next.roads, next.dx, next.dy, () => '' ) ); patch.at = null; }
			for ( const tile of squares.keys() ) if ( ! out?.ready.includes( tile ) ) squares.delete( tile );
			nameThem( dt, here );
			mark( dt );
			// The last street of an area's lit: a moment to see it, then all of it from above.
			if ( finished && ( finished.wait -= dt ) <= 0 && here ) { const { area } = finished; finished = null; if ( ! document.querySelector( 'dialog[open]' ) ) open( area ); }
			if ( unsaved > 0 && ( unsaved -= dt ) <= 0 ) { unsaved = 0; save(); }
			goldRoad( dt, here );
			percentLine( dt, here );

		},
		look, draw,
	};

}
