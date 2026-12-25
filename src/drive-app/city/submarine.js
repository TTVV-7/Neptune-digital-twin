import { Color, Euler, Group, Mesh, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { loadArt } from '../rides/art.js';
import { loadPlaneArt, planeArt } from '../plane-art.js';
import { loadShipArt, shipArt } from '../ship-art.js';
import { createSeabed } from './seabed.js';
import { ALL_POINTS, CHEST_POINTS, createSub, DIVE_DEPTH, DIVES, FOUND_POINTS, moveSub, sonar, TOP, upon } from './sub-rules.js';
import { createUnderwater, soak, wet } from './underwater.js';

// City Drive's boat goes under: P (or the Dive button, or the gamepad's D-pad) turns it into a little submarine, on any
// water deep enough for it, and coming up to the surface turns it back into the boat. In the cities whose harbours have
// been made ready (sub-rules.js's DIVES) there are things to find down there.
// Under way it's a machine of the Driver's (driver.machine, as an excavator is): the same keys and buttons, with Space to rise
// and Shift or B to go down. sub-rules.js moves it, underwater.js draws what's round it, and this puts them together:
// the sub's own model, its lamps, bubbles and camera, the wrecks and what else there is to find, the sonar that says
// where the next one is, and what's been found.
//
// Heights under way are measured from the water's own surface, which for a lake or a pond up in the hills is `level` (m)
// above the sea: what's drawn in sea.water.group goes up with it, and the camera and the Driver have it added.
//
// Nothing's fetched till the ride's a boat. Paused under water, it's under water still.

const RAD = Math.PI / 180;
const SINK = 1.1;
// Deep enough to dive (m) in a lake or a pond: less than at sea, or few of them would be.
const POND_DIVE = 5;
const kept = id => `city-dive-${ id }`;
const MUD = 0.35;
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const ease = ( rate, dt ) => 1 - Math.exp( - rate * dt );

const STYLE = `
#dive { position: fixed; z-index: 6; right: 256px; bottom: calc( 40px + env( safe-area-inset-bottom ) ); display: flex; align-items: center; gap: 9px; padding: 10px 18px 10px 14px; border: 1.5px solid rgba( 160, 240, 235, 0.6 ); border-radius: 999px; background: rgba( 6, 62, 78, 0.82 ); color: #e9fffd; font: 700 16px/1 system-ui, sans-serif; letter-spacing: 0.02em; cursor: pointer; box-shadow: 0 6px 22px rgba( 0, 20, 30, 0.35 ); }
#dive[hidden] { display: none; }
#dive:hover { background: rgba( 9, 88, 108, 0.92 ); }
#dive svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
#dive kbd { padding: 3px 7px; border-radius: 6px; background: rgba( 255, 255, 255, 0.18 ); font: inherit; font-size: 12px; }
body.touch #dive kbd { display: none; }
body.touch #dive { right: calc( 12px + env( safe-area-inset-right ) ); bottom: calc( 204px + env( safe-area-inset-bottom ) ); }
@media ( orientation: portrait ) {
	body.touch #dive { right: auto; left: calc( 20px + env( safe-area-inset-left ) ); bottom: calc( 170px + env( safe-area-inset-bottom ) ); }
	/* (Up over down.) */
	body.touch.diving #hud .dhud-touch .drift { translate: 0 -68px; }
	body.touch.diving #hud .dhud-touch .booster { translate: 0 88px; }
}
body.diving #dive svg { transform: scaleY( -1 ); }
body.diving #hud .dhud-touch .plane { display: none; }
.dive-panel { display: grid; grid-template-columns: auto auto; column-gap: 18px; row-gap: 5px; align-items: center; color: #e9fffd; font: 600 13px/1.1 system-ui, sans-serif; }
.dive-panel b { font-size: 34px; font-weight: 800; font-variant-numeric: tabular-nums; }
.dive-panel small { opacity: 0.75; font-size: 12px; font-weight: 600; }
.dive-panel .ping { white-space: nowrap; display: flex; align-items: center; gap: 8px; min-width: 92px; font-variant-numeric: tabular-nums; }
.dive-panel .ping i { flex: none; width: 34px; height: 34px; border-radius: 50%; border: 1.5px solid rgba( 126, 240, 224, 0.7 ); background: radial-gradient( circle, rgba( 60, 220, 200, 0.35 ), rgba( 0, 50, 60, 0.5 ) ); position: relative; }
.dive-panel .ping i::after { content: ''; position: absolute; left: 50%; top: 50%; width: 0; height: 0; margin: -13px 0 0 -6px; border: 6px solid transparent; border-top: 0; border-bottom: 15px solid #7ef0e0; transform: rotate( var( --turn, 0deg ) ); transform-origin: 50% 13px; }
.dive-panel .got { grid-column: 1 / -1; }
.dive-panel [hidden] { display: none; }
body.touch .dive-panel { column-gap: 10px; row-gap: 3px; font-size: 12px; }
body.touch .dive-panel b { font-size: 26px; }
body.touch .dive-panel .ping { min-width: 0; gap: 6px; }
body.touch .dive-panel .ping i { width: 28px; height: 28px; }
body.touch .dive-panel .ping i::after { margin-top: -11px; border-bottom-width: 13px; transform-origin: 50% 11px; }
`;

// A model's own materials as they are under water: one for each look, shared by all that have it.
function drowned( root, options, made = new Map() ) {

	root.traverse( o => {

		if ( ! o.isMesh ) return;
		const was = o.material;
		const look = [ was.color.getHex(), was.map?.uuid, !! o.geometry.attributes.color, was.emissive?.getHex(), was.opacity, was.side, options?.grown, options?.sway ].join();
		if ( ! made.has( look ) ) made.set( look, soak( new MeshLambertMaterial( { color: was.color, map: was.map ?? null, vertexColors: !! o.geometry.attributes.color, emissive: was.emissive ?? 0, emissiveIntensity: was.emissiveIntensity ?? 1, transparent: was.transparent && was.opacity < 1, opacity: was.opacity, depthWrite: was.opacity >= 1, side: was.side } ), options ) );
		o.material = made.get( look );
		o.castShadow = o.receiveShadow = false;

	} );
	return root;

}

/**
 * @param scene, camera, driver, hud, sky, float (main.js's, afloat.js's rule with the boat): the city's
 * @param city() the open city; here() the water the ride's over (main.js's waterAt); loader: the cars' models'; ready( object ) => a promise: its shaders are made
 * @param small: a phone
 */
export function createSubmarine( { scene, camera, driver, hud, sky, float, city, here, loader, ready = async () => {}, small = false, onDive = () => {} } ) {

	document.head.append( Object.assign( document.createElement( 'style' ), { textContent: STYLE } ) );
	const button = Object.assign( document.createElement( 'button' ), { type: 'button', id: 'dive', hidden: true, title: 'Dive: the boat becomes a submarine (P)' } );
	button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5c2 0 2 1.6 4.5 1.6S10 5 12 5s2 1.6 4.5 1.6S19 5 21 5"/><path d="M12 10v9M8 15.4l4 4 4-4"/></svg><span></span><kbd>P</kbd>';
	document.body.append( button );
	const panel = Object.assign( document.createElement( 'div' ), { className: 'dive-panel' } );
	panel.innerHTML = '<div><b></b> <small>m deep</small></div><div class="ping" title="Sonar: the way to the next thing to find"><i></i><span></span></div><div class="got"></div>';
	const [ deepText, pingArrow, pingText, gotText ] = [ 'b', '.ping i', '.ping span', '.got' ].map( each => panel.querySelector( each ) );
	const shown = new Map(), say = ( element, text ) => { if ( shown.get( element ) !== text ) { shown.set( element, text ); element.textContent = text; } };

	// The waters the ride's on: { of (the city), ground, kind, level, id, bed, water, finds, solid, found }, made once it's afloat there.
	let sea = null, making = null, failed = null, wanted = false;
	let sub = null, body = null, prop = null, sinking = 0, under = false, tide = 0, level = 0, spin = 0, puff = 0, rested = 0, clock = 0;
	const seat = new Vector3(), lampAt = new Vector3(), beam = new Vector3(), eye = new Vector3(), look = new Vector3(), way = new Vector3(), turned = new Euler( 0, 0, 0, 'YXZ' ), q = new Quaternion();

	const plan = () => { const now = city(); return now?.data?.ground?.kinds ? now : null; };

	// --- the wrecks and the rest ---

	async function furnish( { bed, finds, solid, water } ) {

		const art = await loadArt( 'submarine' );
		if ( ! art ) throw new Error( 'no submarine' );
		const looks = new Map(), part = name => art.getObjectByName( name ).clone();
		body = new Group();
		body.name = 'submarine';
		prop = drowned( part( 'sub-prop' ), {}, looks );
		const glass = drowned( part( 'sub-glass' ), {}, looks );
		body.add( drowned( part( 'sub' ), {}, looks ), prop, glass );
		glass.traverse( o => { o.renderOrder = 3; } );
		body.visible = false;
		await Promise.all( [ loadShipArt( 'boats' ), loadShipArt( 'ships' ), loadPlaneArt() ].map( each => Promise.resolve( each ).catch( () => false ) ) );
		const hulk = ( kind, length, beamWide, paint ) => {

			const made = shipArt( { kind, length, beam: beamWide }, paint );
			return made && new Mesh( made.geometry, soak( new MeshLambertMaterial( { vertexColors: true } ), { grown: 0.85 } ) );

		};
		const RUST = { hull: 0x6b3a26, band: 0x4a2a20, top: 0x8d8a78 };
		// ball( along, up, r, across ): a round of it the sub can't go through, in its own frame.
		const make = {
			beaver: () => ( { mesh: drowned( part( 'beaver' ), { grown: 0.45 } ), up: 0, balls: [ - 13, - 9, - 5, 5, 9, 13 ].map( z => [ z, 0.4, 2.3 ] ).concat( [ [ 1.2, 1.5, 2.2, 4 ] ] ) } ),
			chest: () => ( { mesh: drowned( part( 'chest' ) ), up: - 0.1, tilt: 0.1, scale: 1.5, balls: [] } ),
			octopus: () => ( { mesh: drowned( part( 'octopus' ), { sway: 'octopus' } ), up: 0.1, scale: 1.25, balls: [ [ 0, 1.8, 1.6 ] ] } ),
			tug: () => ( { mesh: hulk( 'tug', 24, 9, RUST ), up: 1.5, tilt: 0.2, lean: 0.07, balls: [ - 9, - 3, 3, 8 ].map( z => [ z, 1.5, 4 ] ) } ),
			freighter: () => ( { mesh: hulk( 'cargo', 118, 19, RUST ), up: 2.4, tilt: - 0.24, lean: 0.03, balls: Array.from( { length: 11 }, ( _, i ) => [ - 50 + i * 10, 0, 8.5 ] ) } ),
			plane: () => { const made = planeArt( { kind: 'light', length: 10, span: 14 }, { body: 0xd8cf9a, tail: 0x9c4a2f, stripe: 0x9c4a2f } ); return { mesh: made && new Mesh( made.geometry, soak( new MeshLambertMaterial( { vertexColors: true } ), { grown: 0.6 } ) ), up: 0.7, tilt: 0.34, lean: - 0.16, balls: [ [ 0, 0.8, 1.7 ], [ - 3, 0.6, 1.2 ] ] }; },
			car: async () => { const { scene: made } = await loader.loadAsync( '/cars/muscle-car.glb' ); return { mesh: drowned( made, { grown: 0.55 } ), up: - 0.25, tilt: 0.12, lean: 0.14, balls: [ [ 0, 0.7, 1.6 ] ] }; },
		};
		for ( const find of finds ) {

			const y = bed.floor( ...find.at );
			let it = null;
			try { it = await make[ find.what ]?.(); } catch ( err ) { console.warn( 'City Drive: nothing at the', find.name, err?.message ?? err ); }
			if ( ! it?.mesh ) continue;
			const holder = new Group(), scale = it.scale ?? 1;
			it.mesh.scale?.multiplyScalar( scale );
			it.mesh.position.y += it.up - MUD;
			holder.add( it.mesh );
			// (Its bow is along +z, as the harbour's boats' are: scene x is minus east.)
			holder.position.set( - find.at[ 0 ], y, find.at[ 1 ] );
			holder.rotation.set( - ( it.lean ?? 0 ), - find.heading * RAD, it.tilt ?? 0, 'YXZ' );
			holder.updateMatrixWorld( true );
			water.group.add( holder );
			for ( const [ along, up, r, across = 0 ] of it.balls ) { eye.set( across, up + it.up, along ).applyMatrix4( holder.matrixWorld ); solid.push( { e: - eye.x, n: eye.z, y: eye.y, r } ); }

		}

		water.group.add( body );

	}

	async function prepare( now, { ground, kind } ) {

		// (The things to find are in the sea of the city's first square.)
		const id = now.data.id ?? now.spec?.id, spec = kind === 'sea' ? DIVES[ id ] : null, main = ground === now.data.ground;
		const bed = createSeabed( ground, main && kind === 'sea' ? now.data.depths ?? null : null, { kind } ), finds = main ? spec?.finds ?? [] : [];
		const around = { beaver: 13, tug: 11, freighter: 0, plane: 7, car: 5, octopus: 6, chest: 5 };
		const places = finds.map( ( { what, at: [ e, n ] } ) => what === 'kelp' ? { what, e, n, r: 46 } : what === 'garden' ? { what, e, n, r: 24 } : { what: 'clear', e, n, r: around[ what ] } );
		for ( const { what, at: [ e, n ] } of finds ) if ( what !== 'octopus' ) places.push( { what: 'school', e, n, r: 0, fish: { freighter: 13, tug: 8, kelp: 7 }[ what ] ?? 4.5 } );
		const freighter = finds.find( f => f.what === 'freighter' );
		if ( freighter ) for ( let d = - 55; d <= 55; d += 11 ) places.push( { what: 'clear', e: freighter.at[ 0 ] + Math.sin( freighter.heading * RAD ) * d, n: freighter.at[ 1 ] + Math.cos( freighter.heading * RAD ) * d, r: 12 } );
		const water = createUnderwater( { bed, places, scene, camera, sky, small, fresh: kind === 'lake' } ), solid = [];
		let found = [];
		try { found = JSON.parse( localStorage.getItem( kept( id ) ) ) ?? []; } catch { /* none kept */ }
		if ( ! Array.isArray( found ) ) found = [];
		const made = { of: now, ground, kind, id, bed, water, finds, solid, found };
		await furnish( made );
		if ( city() !== now ) { water.dispose(); return null; }
		water.floorRound( driver.east, driver.north, true );
		panel.querySelector( '.ping' ).hidden = panel.querySelector( '.got' ).hidden = ! finds.length;
		body.visible = true;
		water.group.visible = true;
		// (Not in the picture while its shaders are made; then it's only ever shown whole.)
		await ready( water.group )?.catch?.( () => {} );
		water.group.visible = false;
		if ( city() !== now ) { water.dispose(); return null; }
		scene.add( water.group );
		return made;

	}

	// --- down and up ---

	const deepHere = () => sea ? sea.bed.floor( driver.east, driver.north ) < - ( sea.kind === 'lake' ? POND_DIVE : DIVE_DEPTH ) && sea.bed.holds( driver.east, driver.north, 45 ) : false;
	const canDive = () => ! sub && driver.active && float.on && driver.grounded && ! driver.aircraft?.on && ! driver.air;

	function dive() {

		if ( ! canDive() || ! plan() ) return false;
		if ( ! sea ) { wanted = true; hud.flash?.( 'Getting the submarine ready…' ); return true; }
		wanted = false;
		const spot = here();
		if ( spot.ground !== sea.ground || spot.kind !== sea.kind ) { wanted = true; hud.flash?.( 'Getting the submarine ready…' ); return true; }
		if ( ! deepHere() ) { hud.flash?.( 'Too shallow to dive here: head for deeper water' ); return true; }
		sub = createSub( { east: driver.east, north: driver.north, heading: driver.heading, speed: clamp( driver.speed, 0, 12 ), y: 0 } );
		sinking = SINK;
		level = spot.level;
		sea.water.group.position.y = level;
		seat.copy( camera.position ).y -= level;
		for ( let i = 0; i < 40; i ++ ) bubbleBy( ( Math.random() - 0.5 ) * 3, - 1.5 - Math.random() * 3, ( Math.random() - 0.5 ) * 6 );
		board();
		onDive();
		hud.flash?.( document.body.classList.contains( 'touch' ) ? 'Submarine! UP and DOWN on the right, GAS to go' : document.body.dataset.input === 'pad' ? 'Submarine! A to rise, B to go down' : 'Submarine! Space to rise · Shift to go down' );
		return true;

	}

	// The Driver's hands on it: at the start of a dive, and again after a pause.
	function board() {

		if ( driver.firing ) driver.cutBooster?.();
		driver.machine = machine;
		driver.hud.show( 'Submarine', panel );
		document.body.classList.add( 'diving' );
		const root = document.getElementById( 'hud' );
		const word = ( which, text ) => { const b = root.querySelector( `.dhud-touch .${ which }` ); if ( b ) { b.firstChild.textContent = text; b.hidden = false; } };
		word( 'drift', 'UP' );
		word( 'booster', 'DOWN' );
		root.querySelector( '.dhud-drift-hold' ).hidden = true;
		driver.entry.pivot.visible = false;
		tell();

	}

	function surface() {

		if ( ! sub ) return;
		const { east, north, heading, speed } = sub;
		sub = null;
		release();
		Object.assign( driver, { machine: null, east, north, heading, course: heading, view: heading, y: level + 0.05, vy: 0, air: null, speed: Math.max( 0, speed ), grounded: true, pitch: 0, roll: 0, lastBase: null, cameraCut: true } );
		driver.keys.clear();
		driver.hud.show( driver.entry.state.name );
		driver.hud.attach?.( driver, true );
		driver.hud.setBoost?.( driver.booster ? driver.gauge : null );
		hud.flash?.( 'Back on the surface' );

	}

	// Out of the water's picture, whatever comes next.
	function release() {

		sea?.water.show( false );
		under = false;
		wet.uwLit.value = 0;
		document.body.classList.remove( 'diving' );
		if ( driver.entry ) driver.entry.pivot.visible = true;
		const drift = document.querySelector( '#hud .dhud-touch .drift' ), booster = document.querySelector( '#hud .dhud-touch .booster' );
		if ( drift ) drift.firstChild.textContent = driver.handbrake ? 'HANDBRAKE' : driver.drift ? 'DRIFT' : 'HOP';
		if ( booster ) booster.firstChild.textContent = 'BOOST';

	}

	function tell() {

		if ( ! sea ) return;
		say( gotText, sea.found.length >= sea.finds.length ? 'You found everything down here!' : `Found ${ sea.found.length } of ${ sea.finds.length }` );

	}

	function find( it ) {

		sea.found.push( it.id );
		try { localStorage.setItem( kept( sea.id ), JSON.stringify( sea.found ) ); } catch { /* private mode */ }
		const lines = [ { name: `Found: ${ it.name }`, points: it.what === 'chest' ? CHEST_POINTS : FOUND_POINTS } ];
		if ( sea.found.length >= sea.finds.length ) lines.push( { name: 'Everything under the harbour', points: ALL_POINTS } );
		// (Each for what it's worth: a chain of tricks only runs out on the road, and would grow all the way round.)
		driver.mult = 1;
		driver.payTricks?.( lines, { boost: false } );
		driver.mult = 1;
		hud.flash?.( `${ it.name }: ${ it.about.charAt( 0 ).toLowerCase() }${ it.about.slice( 1 ) }` );
		tell();

	}

	function bubbleBy( x, y, z, push = 0 ) {

		if ( ! sea || ! sub ) return;
		way.set( x, y, z ).applyQuaternion( q );
		look.set( 0, 0, push ).applyQuaternion( q );
		sea.water.bubble( - sub.east + way.x, sub.y + way.y, sub.north + way.z, look.x, look.y, look.z );

	}

	// --- under way ---

	const machine = {
		panel,
		keys: [ 'KeyB', 'KeyX' ],
		press( code ) {

			if ( code === 'KeyR' ) surface();
			else if ( code === 'KeyT' || code === 'KeyF' ) hud.flash?.( 'Come up to the surface first' );

		},
		// (Paused, or another ride picked: update() boards it again if the dive's still on.)
		stop() { document.body.classList.remove( 'diving' ); },
		update( dt ) {

			if ( ! sub ) return;
			driver.clock += dt;
			clock += dt;
			const { keys } = driver, held = ( ...codes ) => codes.some( code => keys.has( code ) ) ? 1 : 0;
			const input = {
				gas: Math.max( held( 'KeyW', 'ArrowUp' ), driver.gasShare || 0 ), brake: Math.max( held( 'KeyS', 'ArrowDown' ), driver.brakeShare || 0 ),
				steer: driver.steerInput(), lift: held( 'Space' ) - held( 'ShiftLeft', 'ShiftRight', 'KeyB' ),
			};
			const top = tide - TOP;
			// The first moment takes it down by itself.
			if ( sinking > 0 ) { sinking -= dt; input.lift = - 1; }
			const out = moveSub( sub, input, { floor: sea.bed.floor, holds: sea.bed.holds, solid: sea.solid, top: sinking > 0 ? 0 : Math.max( top, Math.min( 0, sub.y - ( sub.y > top ? dt * 3 : 0 ) ) ) }, dt );
			if ( sub.bumped > 5 && clock > rested ) { rested = clock + 0.8; driver.shake = Math.min( 0.3, sub.bumped * 0.02 ); for ( let i = 0; i < 12; i ++ ) bubbleBy( ( Math.random() - 0.5 ) * 2, 0, - 2 ); }
			if ( out ) return surface();
			Object.assign( driver, { east: sub.east, north: sub.north, y: level + sub.y, heading: sub.heading, course: sub.heading, speed: sub.speed, vy: sub.vy, steer: input.steer, pedal: input.gas ? 1 : input.brake ? - 1 : 0, grounded: false, airTime: 0, air: null } );
			driver.topSpeed = Math.max( driver.topSpeed ?? 0, Math.abs( sub.speed ) );
			driver.entry.pivot.position.set( - sub.east, level + sub.y, sub.north );
			pose( dt, input );
			follow( dt );
			const it = upon( sea.finds, sea.found, sub, sea.bed.floor );
			if ( it && sinking <= 0 ) find( it );
			say( deepText, String( Math.max( 0, Math.round( tide - sub.y ) ) ) );
			const next = sonar( sea.finds, sea.found, sub );
			say( pingText, next ? next.far < 1000 ? `${ Math.round( next.far / 5 ) * 5 } m` : `${ ( next.far / 1000 ).toFixed( 1 ) } km` : 'All found' );
			if ( next ) pingArrow.style.setProperty( '--turn', `${ Math.round( next.turn ) }deg` );

		},
	};

	function pose( dt, input ) {

		// (The model faces -z, and east is -x.)
		q.setFromEuler( turned.set( sub.pitch, Math.PI - sub.heading * RAD, sub.roll ) );
		body.position.set( - sub.east, sub.y + 0.06 * Math.sin( clock * 0.9 ), sub.north );
		body.quaternion.copy( q );
		spin += dt * ( 2 + Math.abs( sub.speed ) * 1.6 + 6 * input.gas ) * ( sub.speed < - 0.5 ? - 1 : 1 );
		prop.rotation.z = spin;
		lampAt.set( 0, 0.6, - 1.7 ).applyQuaternion( q ).add( body.position ).y += level;
		beam.set( 0, - 0.16, - 1 ).normalize().applyQuaternion( q );
		wet.uwLamp.value.copy( lampAt );
		wet.uwBeam.value.copy( beam );
		// (The harder it pushes, the more of them.)
		puff += dt * ( 1.5 + 16 * input.gas * Math.min( 1, Math.abs( sub.speed ) / 6 + 0.3 ) + ( input.lift > 0 ? 9 : 0 ) );
		while ( puff > 1 ) { puff --; if ( input.lift > 0 && Math.random() < 0.5 ) bubbleBy( Math.random() < 0.5 ? - 1.2 : 1.2, - 0.9, Math.random() * 2 - 1 ); else bubbleBy( ( Math.random() - 0.5 ) * 0.9, ( Math.random() - 0.5 ) * 0.9, 3.2, 3 + Math.random() * 2 ); }

	}

	// The camera: behind it and a little over, or out through its glass nose. Never out of the water, nor in the floor.
	function follow( dt ) {

		driver.easeLook( dt );
		const back = driver.keys.has( 'KeyX' ), free = back ? { yaw: 180, pitch: 0 } : driver.look, inside = driver.cameraMode === 'hood';
		driver.view += ( ( sub.heading - driver.view ) % 360 + 540 ) % 360 - 180 > 0 ? Math.min( 140 * dt, ( ( ( sub.heading - driver.view ) % 360 + 540 ) % 360 - 180 ) * ease( 3.2, dt ) ) : Math.max( - 140 * dt, ( ( ( sub.heading - driver.view ) % 360 + 540 ) % 360 - 180 ) * ease( 3.2, dt ) );
		const turn = ( ( inside ? sub.heading : driver.view ) + free.yaw ) * RAD, ahead = way.set( - Math.sin( turn ), 0, Math.cos( turn ) ), nod = free.pitch * RAD;
		body.visible = ! inside;
		if ( inside ) {

			eye.set( 0, 0.12, - 2.7 ).applyQuaternion( q ).add( body.position );
			seat.copy( eye );
			look.copy( eye ).addScaledVector( ahead, 10 );
			look.y += 10 * ( Math.tan( nod ) + Math.sin( sub.pitch ) );

		} else {

			const far = ( camera.aspect < 0.8 ? 17 : 11 ) * ( driver.chaseZoom ?? 1 ) * ( driver.lens ?? 1 ), swing = 0.36 - nod - sub.pitch * 0.45;
			eye.copy( body.position ).addScaledVector( ahead, - far * Math.cos( swing ) );
			eye.y += 0.8 + far * Math.sin( swing );
			const floor = sea.bed.floor( - eye.x, eye.z ) + 0.7;
			if ( eye.y < floor ) eye.y = floor;
			seat.lerp( eye, driver.cameraCut ? 1 : ease( 7, dt ) );
			seat.y = Math.max( seat.y, sea.bed.floor( - seat.x, seat.z ) + 0.6 );
			look.copy( body.position ).addScaledVector( ahead, 9 );
			look.y += 1.3 + ( free.pitch > 0 ? 7 * Math.tan( nod ) : 0 ) + sub.pitch * 3;

		}

		driver.cameraCut = false;
		// (Going down, the view follows it through the surface in one go.)
		const wasUnder = under;
		under = sub.y < tide - 1.5;
		const position = seat;
		if ( under ) position.y = Math.min( position.y, tide - 0.45 );
		else position.y = Math.max( position.y, tide + 0.7 );
		if ( under && ! wasUnder ) for ( let i = 0; i < 30; i ++ ) sea.water.bubble( position.x + ( Math.random() - 0.5 ) * 5 + ahead.x * 4, position.y - Math.random() * 2, position.z + ( Math.random() - 0.5 ) * 5 + ahead.z * 4, 0, - 1.5, 0 );
		if ( driver.shake > 0.01 ) { look.x += Math.sin( clock * 47 ) * driver.shake; look.y += Math.sin( clock * 61 ) * driver.shake; driver.shake *= Math.exp( - 5 * dt ); }
		camera.position.copy( seat ).y += level;
		look.y += level;
		camera.lookAt( look );

	}

	button.addEventListener( 'click', () => { if ( sub ) surface(); else dive(); button.blur(); } );
	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyP' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || ! driver.active || /^(input|textarea|select)$/i.test( e.target?.tagName ?? '' ) || e.target?.isContentEditable ) return;
		if ( sub ) surface(); else dive();

	} );

	return {
		dive, surface,
		// D-pad and the like: whichever it isn't.
		toggle() { if ( sub ) surface(); else return dive(); return true; },
		get on() { return !! sub; },
		// The camera's in the water.
		get under() { return !! sub && under; },
		get sub() { return sub; },
		get sea() { return sea; },
		// For wildlife.js: how deep the animals may go, round here.
		get waters() { return sub && under && sea.kind === 'sea' ? { y: sub.y, floor: sea.bed.floor } : null; },
		// Before the Driver's frame. now: { tide }.
		before( now ) {

			const open = plan(), spot = open && ! sub && float.on && driver.active ? here() : null;
			// (The tide is the sea's alone.)
			tide = sea?.kind === 'lake' ? 0 : now.tide;
			// (Made again for another water: from the sea to a pond, or into the next square.)
			if ( sea && ( sea.of !== open || spot && ( spot.ground !== sea.ground || spot.kind !== sea.kind ) ) ) { const old = sea, asked = wanted; this.reset(); wanted = asked && old.of === open; sea = null; old.water.dispose(); }
			if ( spot && ! sea && ! making && failed !== open ) making = prepare( open, spot ).then( made => { sea = made; making = null; if ( wanted && canDive() ) dive(); }, err => { console.warn( 'City Drive: no submarine', err?.message ?? err ); making = null; failed = open; } );
			if ( sub && driver.active && driver.machine !== machine ) board();
			const offer = !! sub && driver.active || canDive() && !! open && failed !== open && ( ! sea || deepHere() );
			if ( button.hidden === offer ) button.hidden = ! offer;
			if ( offer ) say( button.querySelector( 'span' ), sub ? 'Surface' : 'Dive' );

		},
		// Once everything's been moved and lit, before the picture: day 0 to 1, toSun, tall (px).
		after( dt, { day, toSun, tall, busy = false } ) {

			if ( ! sea ) return;
			const paused = sub && ! driver.active;
			// (Parking the boat for the pause shows it again, afloat overhead: models.js park.)
			if ( paused && driver.entry ) driver.entry.pivot.visible = false;
			sea.water.show( !! sub && under && ! busy );
			// (The sub's still to be seen as it goes down from above.)
			if ( sub && ! under && ! busy ) { sea.water.group.visible = true; sea.water.above(); wet.uwTop.value = level + tide; }
			else if ( ! sub ) sea.water.group.visible = false;
			if ( ! sub || ! under || busy ) return;
			wet.uwLit.value = 0.35 + 0.65 * Math.max( 1 - day, clamp( - sub.y / 30, 0, 1 ) );
			sea.water.update( paused ? 0 : dt, { deep: level + tide - camera.position.y, day, toSun, tide, tall, level } );

		},
		// A new ride's been put down somewhere, or another city opened.
		reset() {

			wanted = false;
			if ( ! sub ) return;
			sub = null;
			if ( driver.machine === machine ) driver.machine = null;
			release();

		},
	};

}
