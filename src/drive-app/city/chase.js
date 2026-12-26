import { BufferAttribute, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, Euler } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createCrashFx } from '../crash-fx.js';
import { hornAudio, hornsOn } from '../horns.js';

// City Drive's police: knock enough over in a short while and they come after you. No mission, no
// menu: what you smash (scoreHit in main.js) builds up heat, which cools while you behave, and at
// each step of STARS one more car joins in. They follow the very way you drove, point by point, so
// they keep to the streets and never come through a building, and once they're near they draw up on
// either side and shove (a third hangs back): never sat right behind, where they'd fill the view.
// - Leave them behind (GONE m, for a few seconds) and it's a bonus, by how wanted you were.
// - Ram one hard and it's wrecked (and you're wanted a little more).
// - Stand still beside one and you're busted: the multiplier's gone, and it starts over.
// Off with the menu's switch (kept in this browser). Nothing's loaded until the first chase is near.

export const STARS = [ 500, 1500, 3000 ]; // points of damage
const COOL = 14; // points of heat lost a second, out of a chase
const CRUMB = 3; // m between the points of the way driven
const TRAIL = 320; // points kept
const GONE = 150, GONE_FOR = 6; // m and seconds to be away from them all
const LOST = 330; // m: one this far behind has given up
const BUST = 2.6; // s standing beside one
const WRECK = 13; // m/s you run into one at to wreck it
const PAY = { wreck: 300, escape: 500 };
const MODEL = '/cars/police-cruiser.glb';
const KEY = 'city-police';
const SIREN = [ [ 0.1, 0.2, 1 ], [ 1, 0.06, 0.04 ] ];

const turnTo = ( from, to, most ) => {

	const d = Math.atan2( Math.sin( to - from ), Math.cos( to - from ) );
	return from + Math.max( - most, Math.min( most, d ) );

};

// The cruiser as a few meshes instead of twenty: its plain-coloured parts in one, coloured by the
// point; its blue and red lamps; and one wheel's worth for each wheel. Its front faces -z.
async function loadCruiser() {

	const { scene } = await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( MODEL );
	scene.updateMatrixWorld( true );
	const paint = new Color(), DARK = new Color( 0x0c0d0f );
	const geometryOf = ( mesh, matrix, coloured ) => {

		const from = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
		const made = from.clone();
		for ( const name of Object.keys( made.attributes ) ) if ( name !== 'position' && name !== 'normal' ) made.deleteAttribute( name );
		// (Packed as small whole numbers in the file: plain floats, so they can be moved and joined.)
		for ( const name of [ 'position', 'normal' ] ) {

			const a = from.attributes[ name ], plain = new Float32Array( a.count * 3 );
			for ( let i = 0; i < a.count; i ++ ) plain.set( [ a.getX( i ), a.getY( i ), a.getZ( i ) ], i * 3 );
			made.setAttribute( name, new BufferAttribute( plain, 3 ) );

		}

		made.applyMatrix4( matrix );
		if ( coloured ) {

			paint.copy( mesh.material.map ? DARK : mesh.material.color );
			const colours = new Float32Array( made.attributes.position.count * 3 );
			for ( let i = 0; i < colours.length; i += 3 ) paint.toArray( colours, i );
			made.setAttribute( 'color', new BufferAttribute( colours, 3 ) );

		}

		return made;

	};

	const body = [], lamps = [ [], [] ], wheels = [];
	scene.traverse( o => {

		if ( ! o.isMesh ) return;
		let wheel = null;
		for ( let p = o; p; p = p.parent ) if ( /^wheel/.test( p.name ) ) wheel = p;
		if ( wheel ) {

			let kept = wheels.find( w => w.name === wheel.name );
			if ( ! kept ) wheels.push( kept = { name: wheel.name, at: wheel.getWorldPosition( new Vector3() ), parts: [] } );
			kept.parts.push( geometryOf( o, new Matrix4().makeTranslation( - kept.at.x, - kept.at.y, - kept.at.z ).multiply( o.matrixWorld ), true ) );

		} else if ( /Siren/.test( o.material.name ) ) lamps[ o.material.name.endsWith( '2' ) ? 0 : 1 ].push( geometryOf( o, o.matrixWorld, false ) );
		else body.push( geometryOf( o, o.matrixWorld, true ) );

	} );
	const shell = new MeshStandardMaterial( { vertexColors: true, roughness: 0.42, metalness: 0.15, side: 2 } );
	return {
		body: mergeGeometries( body ), shell, ghost: new MeshStandardMaterial( { vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false } ),
		lamps: lamps.map( ( parts, i ) => ( { geometry: mergeGeometries( parts ), material: new MeshStandardMaterial( { color: new Color( ...SIREN[ i ] ).multiplyScalar( 0.5 ), emissive: new Color( ...SIREN[ i ] ), roughness: 0.4 } ) } ) ),
		wheels: wheels.map( w => ( { at: w.at, front: /front/.test( w.name ), geometry: mergeGeometries( w.parts ) } ) ),
	};

}

/**
 * @param parent the scene
 * @param camera the view, kept clear of them
 * @param driver the ride (../../drive.js)
 * @param hud its flash( text, kind ) for the big words
 * @param stars an element for the stars and what's going on
 * @param ground ( east, north, from ) => height of what's driven on, looked for down from `from`, or null
 * @param traffic () => the other cars on the streets, to steer round
 * @param afloat () => whether the ride's a boat just now (they can't follow)
 * @param hurt ( share ) => void, damage to the ride
 */
export function startChase( { parent, camera, driver, hud, stars, ground, traffic = () => [], afloat = () => false, hurt = () => {}, small = false, shadows = false } ) {

	const most = small ? 2 : 3;
	const group = new Group();
	group.name = 'police';
	parent.add( group );
	const crash = createCrashFx( { parent: group, detail: () => small ? 0.5 : 1 } );
	let model = null, loading = null;
	const trail = []; // [ east, north, y ], the way driven, oldest first
	let first = 0; // the number of the oldest point since the start
	const cars = [];
	const state = { heat: 0, level: 0, on: false, away: 0, held: 0, quiet: 0, wrecks: 0, escapes: 0, busts: 0, next: 0 };
	let clock = 0, shown = '';
	let enabled = false; // until a player switches them on (the menu's #police)
	try { enabled = localStorage.getItem( KEY ) === 'on'; } catch { /* private mode */ }

	const v = new Vector3(), q = new Quaternion(), euler = new Euler();

	function load() {

		loading ??= loadCruiser().then( made => { model = made; } ).catch( err => {

			// (No cars, no chase: the city goes on without.)
			console.warn( 'City Drive: no police', err?.message ?? err );
			enabled = false;
			end();

		} );

	}

	function build() {

		const root = new Group(), tilt = new Group();
		root.add( tilt );
		const add = ( geometry, material, at ) => {

			const mesh = new Mesh( geometry, material );
			if ( at ) mesh.position.copy( at );
			mesh.castShadow = shadows;
			mesh.receiveShadow = shadows;
			tilt.add( mesh );
			return mesh;

		};

		const shell = add( model.body, model.shell );
		const lamps = model.lamps.map( lamp => add( lamp.geometry, lamp.material ) );
		const wheels = model.wheels.map( w => Object.assign( add( w.geometry, model.shell, w.at ), { front: w.front } ) );
		for ( const wheel of wheels ) wheel.rotation.order = 'YXZ';
		group.add( root );
		return { root, tilt, wheels, shell, lamps };

	}

	// One more on your tail: on the way you came, out of sight.
	function join( facing ) {

		if ( ! model || trail.length < 12 ) return false;
		let best = - 1;
		for ( let i = trail.length - 1; i >= 0; i -- ) {

			const e = trail[ i ][ 0 ] - driver.east, n = trail[ i ][ 1 ] - driver.north, d = Math.hypot( e, n );
			if ( d > 170 ) break;
			if ( d < 55 ) continue;
			// (In front of the camera only if it's a good way off.)
			if ( e * facing.e + n * facing.n > 0 && d < 130 ) continue;
			if ( cars.some( c => Math.hypot( c.e - trail[ i ][ 0 ], c.n - trail[ i ][ 1 ] ) < 9 ) ) continue;
			best = i;
			if ( d > 95 ) break;

		}

		if ( best < 0 || best >= trail.length - 2 ) return false;
		const at = trail[ best ], to = trail[ best + 1 ];
		const car = { ...build(), e: at[ 0 ], n: at[ 1 ], y: at[ 2 ], vy: 0, pitch: 0, heading: Math.atan2( to[ 0 ] - at[ 0 ], to[ 1 ] - at[ 1 ] ), speed: Math.max( 12, Math.abs( driver.speed ) * 0.8 ), mark: first + best + 1, rammed: 0, dodge: 0, roll: 0, steer: 0, side: [ 0, 1.5, - 1.5 ][ cars.length % 3 ], wreck: null, done: 0 };
		cars.push( car );
		return true;

	}

	function drop( car ) {

		group.remove( car.root );
		cars.splice( cars.indexOf( car ), 1 );

	}

	function end() {

		state.on = false;
		state.level = state.heat = state.away = state.held = 0;
		for ( const car of cars ) car.done = Math.max( car.done, 0.01 );

	}

	function reset() {

		end();
		for ( const car of [ ...cars ] ) drop( car );
		crash.clear();
		first += trail.length;
		trail.length = 0;
		state.quiet = 0;
		show();
		wail( 0 );

	}

	// What's shown at the top while they're after you: how wanted, and what to do about it.
	function show() {

		const text = state.on ? `${ '★'.repeat( state.level ) }${ '☆'.repeat( STARS.length - state.level ) }|${ state.held > 0.4 ? 'Keep moving!' : state.away > 0 ? `Losing them… ${ Math.max( 1, Math.ceil( GONE_FOR - state.away ) ) }` : 'Lose the police' }` : '';
		if ( text === shown ) return;
		shown = text;
		stars.hidden = ! text;
		if ( ! text ) return;
		const [ lit, say ] = text.split( '|' );
		stars.querySelector( 'b' ).textContent = lit;
		stars.querySelector( 'span' ).textContent = say;

	}

	// The siren: one wail for them all, by how near the nearest is.
	let siren = null;
	function wail( loud ) {

		if ( loud > 0 && ! siren ) {

			const context = hornsOn() ? hornAudio() : null;
			if ( ! context ) return;
			if ( context.state === 'suspended' ) context.resume();
			const osc = context.createOscillator(), sweep = context.createOscillator(), depth = context.createGain(), soft = context.createBiquadFilter(), gain = context.createGain();
			osc.type = 'sawtooth';
			osc.frequency.value = 940;
			sweep.type = 'triangle';
			sweep.frequency.value = 0.32;
			depth.gain.value = 340;
			soft.type = 'lowpass';
			soft.frequency.value = 1700;
			gain.gain.value = 0;
			sweep.connect( depth ).connect( osc.frequency );
			osc.connect( soft ).connect( gain ).connect( context.destination );
			osc.start();
			sweep.start();
			siren = { context, gain, stop() { osc.stop(); sweep.stop(); gain.disconnect(); } };

		}

		if ( ! siren ) return;
		if ( ! hornsOn() ) loud = 0;
		siren.gain.gain.setTargetAtTime( loud * 0.045, siren.context.currentTime, 0.12 );
		if ( loud > 0 ) siren.silent = 0;
		else if ( ( siren.silent = ( siren.silent ?? 0 ) + 1 ) > 60 ) siren.stop(), siren = null;

	}

	// One between the camera and the ride is seen through, so it's never what fills the picture.
	function clear( car, camera ) {

		const ce = - camera.position.x - car.e, cn = camera.position.z - car.n, de = driver.east - car.e, dn = driver.north - car.n;
		const le = de - ce, ln = dn - cn, l2 = le * le + ln * ln || 1;
		const t = Math.max( 0, Math.min( 1, - ( ce * le + cn * ln ) / l2 ) );
		const blocks = Math.hypot( ce, cn ) < 3.2 || t < 0.8 && Math.hypot( ce + le * t, cn + ln * t ) < 1.9;
		if ( blocks === car.blocks ) return;
		car.blocks = blocks;
		car.shell.material = blocks ? model.ghost : model.shell;
		for ( const part of [ ...car.lamps, ...car.wheels ] ) part.visible = ! blocks;

	}

	// The police in the way of a hit: flung, smoking, and out of it.
	function wreck( car, fast ) {

		const h = driver.heading * Math.PI / 180, sign = Math.sign( driver.speed ) || 1;
		const push = new Vector3( - Math.sin( h ) * sign, 0, Math.cos( h ) * sign ).multiplyScalar( fast * 0.6 + 2 );
		car.wreck = { velocity: push.clone().setY( 1 + Math.max( 0, fast - 20 ) * 0.12 ), spin: ( Math.random() < 0.5 ? - 1 : 1 ) * ( 1.2 + Math.random() * 1.8 ), roll: ( Math.random() - 0.5 ) * Math.max( 0, fast - 22 ) * 0.2, lying: 0 };
		crash.burst( { at: new Vector3( - car.e, car.y + 0.9, car.n ), push, paint: new Color( 0xe8e8e8 ), floor: car.y, hard: fast > 38 } );
		if ( fast > 38 ) crash.ignite( car.root.position, 8 );
		driver.speed *= 1 - 0.4 * ( driver.power?.loss ?? 1 );
		state.wrecks ++;
		state.heat = Math.min( state.heat + 350, STARS[ 2 ] * 1.2 );
		state.next = clock + 5;
		hurt( 0.05 );
		driver.payTricks( [ { name: 'Police car wrecked', points: PAY.wreck } ], { boost: false } );

	}

	function driveWreck( car, dt ) {

		const w = car.wreck;
		w.lying += dt;
		w.velocity.y -= 9.81 * dt;
		car.e -= w.velocity.x * dt;
		car.n += w.velocity.z * dt;
		car.y += w.velocity.y * dt;
		const floor = ground( car.e, car.n, car.y + 2.5 ) ?? w.floor ?? car.y;
		w.floor = floor;
		if ( car.y <= floor ) {

			car.y = floor;
			w.velocity.y = w.velocity.y < - 3 ? - w.velocity.y * 0.25 : 0;
			const drag = Math.exp( - 2.2 * dt );
			w.velocity.x *= drag; w.velocity.z *= drag; w.spin *= drag; w.roll *= drag;

		}

		car.heading += w.spin * dt;
		car.tilt.rotation.z += w.roll * dt;

	}

	function drive( car, dt, facing ) {

		const lag = first + trail.length - car.mark;
		const de = driver.east - car.e, dn = driver.north - car.n, away = Math.hypot( de, dn ), level = Math.abs( driver.y - car.y ) < 4;
		const mine = Math.abs( driver.speed );
		// Where to: straight at you once near and on the way you've just driven, else the way you drove.
		let to = null;
		const near = lag <= 12 && away < 36 && level;
		let gap = 0; // m it has to make up, once near
		if ( near ) {

			// (Its place on the way you drove, kept up with, for when you pull away again.)
			car.mark = Math.max( car.mark, first + trail.length - 1 - Math.floor( away / CRUMB ) );
			const way = ( driver.course ?? driver.heading ) * Math.PI / 180, fe = Math.sin( way ), fn = Math.cos( way );
			// Its side of you: the one it's on already, unless another has that; the third stays behind.
			const beside = cars.filter( c => c !== car && ! c.wreck && ! c.done && c.flank );
			if ( ! car.flank && beside.length < 2 ) car.flank = beside.length ? - beside[ 0 ].flank : - de * fn + dn * fe > 0 ? 1 : - 1;
			const forward = de * fe + dn * fn; // you, ahead of it
			// (Room there? Not where a wall's top or a drop is beside you.)
			if ( ( car.looked = ( car.looked ?? 0 ) - dt ) < 0 ) {

				car.looked = 0.25;
				const y = car.flank ? ground( driver.east + fn * car.flank * 3.4, driver.north - fe * car.flank * 3.4, driver.y + 3 ) : null;
				car.room = y !== null && Math.abs( y - driver.y ) < 1.3;

			}

			if ( car.flank && car.room ) {

				// Alongside, it comes in at you for a moment every couple of seconds.
				if ( Math.abs( forward ) < 3 ) car.beside = ( car.beside ?? 0 ) + dt; else car.beside = 0;
				const out = mine > 4 && car.beside > 0.9 && car.beside % 2.4 > 1.5 ? 0.2 : 3.4 + Math.min( 1, away * 0.03 );
				gap = forward + 0.8;
				const on = Math.max( 4, 5 + mine * 0.35 ) + Math.max( 0, - forward );
				to = [ driver.east + fn * car.flank * out + fe * on, driver.north - fe * car.flank * out + fn * on ];

			} else {

				gap = forward - 14;
				to = [ driver.east, driver.north ];

			}

		}
		else {

			const look = 2 + Math.round( car.speed * 0.12 );
			while ( car.mark < first + trail.length - 1 ) {

				// (Passed: near enough, or beside or behind it after steering round something.)
				const p = trail[ car.mark - first ];
				if ( p ) {

					const e = p[ 0 ] - car.e, n = p[ 1 ] - car.n, d = Math.hypot( e, n );
					if ( d > 5 + car.speed * 0.12 && ! ( d < 16 && e * Math.sin( car.heading ) + n * Math.cos( car.heading ) < 0 ) ) break;

				}

				car.mark ++;

			}

			if ( car.mark < first ) return false;
			const i = Math.min( trail.length - 1, car.mark - first + look - 1 );
			to = trail[ i ] ? [ trail[ i ][ 0 ], trail[ i ][ 1 ] ] : null;

		}

		if ( ! to ) return false;
		// Round what's in front: over to one side by a car's width, and back. (By how far over it is, not
		// by turning away for as long as something's there, which took it off the street.)
		const sn = Math.sin( car.heading ), cs = Math.cos( car.heading );
		let dodge = near ? 0 : car.side;
		for ( const other of traffic() ) {

			if ( ! other.on ) continue;
			const oe = other.e - car.e, on = other.n - car.n, forward = oe * sn + on * cs, across = oe * cs - on * sn;
			if ( forward > 0 && forward < 6 + car.speed * 0.6 && Math.abs( across ) < 2.4 ) { dodge = ( car.dodge || ( across > 0 ? - 1 : 1 ) ) > 0 ? 3 : - 3; break; }

		}

		car.dodge = car.dodge + Math.max( - 5 * dt, Math.min( 5 * dt, dodge - car.dodge ) );
		let slow = Infinity;
		for ( const other of cars ) if ( other !== car && ! other.wreck ) {

			const oe = other.e - car.e, on = other.n - car.n, d = Math.hypot( oe, on );
			if ( d < 4.6 && d > 0.01 ) { car.e -= oe / d * ( 4.6 - d ) * 0.5 * Math.min( 1, dt * 8 ); car.n -= on / d * ( 4.6 - d ) * 0.5 * Math.min( 1, dt * 8 ); }
			if ( ! near && oe * sn + on * cs > 0 && d < 8 ) slow = Math.min( slow, other.speed + ( d - 5 ) * 2 );

		}

		const we = to[ 0 ] - car.e, wn = to[ 1 ] - car.n, far = Math.hypot( we, wn ) || 1;
		const bend = Math.abs( Math.atan2( Math.sin( Math.atan2( we, wn ) - car.heading ), Math.cos( Math.atan2( we, wn ) - car.heading ) ) );
		const want = Math.atan2( we + wn / far * car.dodge, wn - we / far * car.dodge );
		const off = Math.atan2( Math.sin( want - car.heading ), Math.cos( want - car.heading ) );
		// How fast: a bit faster than you, up to what they've got (more, the more you're wanted), less
		// once they've fallen behind; and no faster round a bend than the bend allows.
		const top = ( 27 + state.level * 4 ) * ( away > 100 ? 0.9 : 1 );
		let go = Math.min( top, near ? Math.max( 0, mine + Math.max( - 9, Math.min( 9, gap * 1.1 ) ) ) : mine + 12 );
		go = Math.min( go, slow, top / ( 1 + Math.max( 0, bend - 0.12 ) * 2.2 ) );
		car.speed += Math.max( - 13 * dt, Math.min( ( 8 + state.level ) * dt, go - car.speed ) );
		car.speed = Math.max( 0, car.speed );
		const turned = car.heading;
		car.heading = turnTo( car.heading, want, dt * Math.min( 3, 0.6 + car.speed * 0.22 ) );
		car.steer += ( Math.max( - 0.5, Math.min( 0.5, off * 1.4 ) ) - car.steer ) * Math.min( 1, dt * 8 );
		car.e += Math.sin( car.heading ) * car.speed * dt;
		car.n += Math.cos( car.heading ) * car.speed * dt;
		// On the ground under it, falling to it where the way drops off.
		const floor = ground( car.e, car.n, car.y + 2 ) ?? ( trail[ Math.max( 0, Math.min( trail.length - 1, car.mark - first ) ) ]?.[ 2 ] ?? car.y );
		const was = car.y;
		if ( car.y > floor + 0.35 ) { car.vy -= 9.81 * dt; car.y = Math.max( floor, car.y + car.vy * dt ); }
		else { car.vy = 0; car.y += ( floor - car.y ) * Math.min( 1, dt * 14 ); }
		const steep = car.speed > 1 ? Math.atan2( car.y - was, car.speed * dt || 1 ) : 0;
		car.pitch += ( Math.max( - 0.5, Math.min( 0.5, steep ) ) - car.pitch ) * Math.min( 1, dt * 5 );
		car.tilt.rotation.z = Math.max( - 0.07, Math.min( 0.07, ( car.heading - turned ) / Math.max( dt, 0.001 ) * car.speed * 0.0022 ) );
		meet( car, dt );
		return true;

	}

	// The two touching: you wreck it if it's you who ran into it, hard; else it shoves you.
	function meet( car ) {

		const de = driver.east - car.e, dn = driver.north - car.n, d = Math.hypot( de, dn );
		const reach = 2 + Math.min( 3, ( driver.length || 3 ) * 0.42 );
		if ( d > reach || Math.abs( driver.y - car.y ) > 2 || d < 0.01 ) return;
		const way = ( driver.course ?? driver.heading ) * Math.PI / 180, ve = Math.sin( way ) * driver.speed, vn = Math.cos( way ) * driver.speed;
		const pe = Math.sin( car.heading ) * car.speed, pn = Math.cos( car.heading ) * car.speed;
		const nx = de / d, ny = dn / d; // from it to you
		const yours = - ( ve * nx + vn * ny ), its = pe * nx + pn * ny, closing = yours + its;
		if ( yours > WRECK * 0.6 && closing > WRECK && yours > its ) return wreck( car, closing );
		// Kept apart: it's the one that gives way.
		car.e = driver.east - nx * reach;
		car.n = driver.north - ny * reach;
		if ( closing < 2.5 || clock < car.rammed ) { car.speed = Math.min( car.speed, Math.max( 0, Math.abs( driver.speed ) ) ); return; }
		car.rammed = clock + 1.1;
		const by = Math.min( 7, closing * 0.55 );
		driver.setVelocity( ve + nx * by, vn + ny * by );
		car.speed *= 0.6;
		hurt( Math.min( 0.09, 0.02 + closing * 0.005 ) );
		crash.burst( { at: v.set( - ( car.e + de * 0.5 ), car.y + 0.7, car.n + dn * 0.5 ).clone(), push: new Vector3( - nx, 0, ny ).multiplyScalar( by ), paint: new Color( 0xdedede ), floor: car.y } );

	}

	return {
		state, cars, trail, reset,
		// The siren let die down, each frame the drive's paused with them still after you.
		hush: () => wail( 0 ),
		get ready() { return !! model; },
		get on() { return enabled; },
		set on( yes ) {

			enabled = yes;
			try { localStorage.setItem( KEY, yes ? 'on' : 'off' ); } catch { /* private mode */ }
			if ( ! yes ) reset();

		},
		// Something smashed, worth `points`.
		heat( points ) {

			if ( ! enabled || ! driver.active || state.quiet > 0 ) return;
			state.heat = Math.min( state.heat + points, STARS[ 2 ] * 1.2 );
			if ( state.heat > STARS[ 0 ] * 0.4 ) load();

		},
		// Each frame while driving or not; `facing`: the way the camera looks, { e, n }.
		update( dt, facing ) {

			crash.update( dt );
			if ( ! driver.active ) { wail( 0 ); if ( ! stars.hidden ) { stars.hidden = true; shown = ''; } return; }
			clock += dt;
			state.quiet = Math.max( 0, state.quiet - dt );
			const flying = !! driver.aircraft?.on || afloat();
			// The way driven, a point every few metres; gone somewhere else at once (the map, R), it starts over.
			const last = trail[ trail.length - 1 ], gap = last ? Math.hypot( driver.east - last[ 0 ], driver.north - last[ 1 ] ) : Infinity;
			if ( last && gap > 90 ) { if ( flying ) first += trail.length, trail.length = 0; else reset(); }
			if ( gap > CRUMB && driver.grounded && ! flying ) {

				trail.push( [ driver.east, driver.north, driver.y ] );
				if ( trail.length > TRAIL ) trail.shift(), first ++;

			}

			if ( ! state.on ) state.heat = Math.max( 0, state.heat - COOL * dt );
			const wanted = STARS.filter( at => state.heat >= at ).length;
			if ( enabled && wanted > state.level && model && ! flying && trail.length > 20 ) {

				if ( ! state.on ) hud.flash?.( 'Police!', 'crash' );
				state.on = true;
				state.level = wanted;
				state.next = Math.min( state.next, clock );

			}

			const after = cars.filter( c => ! c.wreck && ! c.done );
			if ( state.on && after.length < Math.min( most, state.level ) && clock >= state.next && state.away <= 0 ) state.next = clock + ( join( facing ) ? 1.6 : 0.5 );
			let nearest = Infinity;
			for ( const car of [ ...cars ] ) {

				const d = Math.hypot( driver.east - car.e, driver.north - car.n );
				if ( car.wreck ) {

					driveWreck( car, dt );
					if ( car.wreck.lying > 9 || d > 250 ) { drop( car ); continue; }

				} else if ( car.done ) {

					// Called off: rolls to a stop, and goes once nobody's looking.
					car.done += dt;
					car.speed = Math.max( 0, car.speed - 7 * dt );
					car.e += Math.sin( car.heading ) * car.speed * dt;
					car.n += Math.cos( car.heading ) * car.speed * dt;
					const behind = ( car.e - driver.east ) * facing.e + ( car.n - driver.north ) * facing.n < - 12;
					if ( d > 120 || car.done > 5 && behind || car.done > 25 ) { drop( car ); continue; }

				} else {

					if ( d > LOST || ( ! flying && ! drive( car, dt, facing ) ) ) { drop( car ); continue; }
					if ( flying ) car.speed = Math.max( 0, car.speed - 6 * dt );
					nearest = Math.min( nearest, d );

				}

				car.root.position.set( - car.e, car.y, car.n );
				// (Its front is -z, and x is west: turned round by its heading.)
				q.setFromEuler( euler.set( 0, Math.PI - car.heading, 0 ) );
				car.root.quaternion.copy( q );
				if ( ! car.wreck ) car.tilt.rotation.x = car.pitch;
				clear( car, camera );
				car.roll -= car.speed * dt / 0.4;
				for ( const wheel of car.wheels ) wheel.rotation.set( car.roll, wheel.front ? - car.steer : 0, 0 );

			}

			if ( state.on ) {

				// Away from them all for long enough (or up in the air, or out at sea): lost them.
				const clear = nearest > GONE && ( flying || cars.length > 0 && nearest < Infinity || clock > state.next + 3 );
				state.away = clear || flying ? state.away + dt : 0;
				// Standing still beside one: busted.
				const caught = nearest < 9 && Math.abs( driver.speed ) < 2.5 && driver.grounded;
				state.held = caught ? state.held + dt : Math.max( 0, state.held - dt * 2 );
				if ( state.away > GONE_FOR ) {

					const level = state.level;
					end();
					state.quiet = 6;
					state.escapes ++;
					hud.flash?.( 'You lost them!' );
					driver.payTricks( [ { name: `Lost the police ${ '★'.repeat( level ) }`, points: PAY.escape * level } ], { boost: false } );

				} else if ( state.held > BUST ) {

					end();
					state.quiet = 10;
					state.busts ++;
					driver.speed = 0;
					driver.boost = null;
					driver.mult = 1;
					driver.showScore();
					hud.flash?.( 'Busted!', 'crash' );

				}

			}

			show();
			wail( state.on && nearest < 400 ? Math.max( 0.12, 1 - nearest / 130 ) : 0 );
			// The lamps on the roof: blue, then red, twice a second.
			if ( model ) {

				const beat = clock * 2.2 % 1;
				model.lamps[ 0 ].material.emissiveIntensity = beat < 0.5 && beat * 8 % 1 < 0.6 ? 5 : 0.15;
				model.lamps[ 1 ].material.emissiveIntensity = beat >= 0.5 && beat * 8 % 1 < 0.6 ? 5 : 0.15;

			}

		},
		// After dark (or in the day, `night` 0): their lamps' glow, and what the nearest one's flash lights up.
		light( moving, night ) {

			let best = null, least = 90;
			const beat = clock * 2.2 % 1, blue = beat < 0.5, lit = beat * 8 % 1 < 0.6;
			for ( const car of cars ) {

				if ( car.wreck || car.done > 4 ) continue;
				if ( night > 0.01 ) moving.car( car.e, car.n, car.y, car.heading, 1.9, 1.9, 1.9, false, 1 );
				if ( night > 0.01 && lit ) moving.add( - car.e, car.y + 2.2, car.n, blue ? [ 0.15, 0.3, 1 ] : [ 1, 0.08, 0.05 ], 2 );
				const d = Math.hypot( car.e - driver.east, car.n - driver.north );
				if ( d < least ) least = d, best = car;

			}

			if ( best ) moving.flash( - best.e, best.y + 2.4, best.n, blue ? [ 0.12, 0.25, 1 ] : [ 1, 0.07, 0.04 ], lit ? 0.12 + 1.1 * night : 0 );
			else moving.flash( 0, 0, 0, [ 0, 0, 0 ], 0 );

		},
	};

}
