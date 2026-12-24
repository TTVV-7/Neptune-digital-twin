import { AdditiveBlending, Box3, CircleGeometry, ConeGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, RingGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { box, cylinder, strut } from './hardware.js';
import { placeOn } from './world-hardware.js';
import { BASE, CRATERS, HOME, MK_OF, baseItem, baseReady, isDrill, levelOf, mkName, mkOf, timeText } from './base-rules.js';
import { distance } from './finds-rules.js';
import { WORLDS } from './worlds.js';
import { hornAudio } from './horns.js';
import { engineSoundOn } from './engine-sound.js';
import { loadArt, partOf } from './rides/art.js';
import { createBaseGround, takeShadow } from './base-ground.js';
import { layoutOf } from './base-layout.js';
import { createBaseLife, glowTexture } from './base-life.js';
import { curtainMaterial, makePlan } from './base-plan.js';

// Your Moon base, drawn (docs/world-drive.md, "Your Moon base"; base-rules.js, base.js): what's
// bought of it stands on the plain round your garage (home-garage.js), and the ice drills out in
// their craters with a green beam and a "Your ice drill" sign over each to find them by (green, so
// they're never taken for a Discovery's gold or cyan beacon, finds.js). Each producer has a meter over
// it (what it's made, and how long till it's full) and a green ring on the ground round where it's
// collected: bright and pulsing once there's something in it, faint while empty. Driving into the
// ring collects it (onReach), and pop() bursts coins out of it that fly into the car, each a tick
// higher than the one before, with a chime at the end:
// a harvest, or a tank of ice, which rides on the car's roof (setCarrying) until it's driven into
// the garage's yard and sold (onReach( 'sell' )).
//
// Like the garage, everyone's base is at the same place and each sees their own. What the car hits:
// the domes' and the harvester's low walls (colliders, which main.js adds to what the Driver
// raycasts, as the garage's walls are); nothing on top of anything is, so it's never the ground.

const RAD = Math.PI / 180;
const _to = new Vector3();
const _up = new Vector3();
const _turn = new Quaternion();
const Y = new Vector3( 0, 1, 0 );
const MOON_RADIUS = WORLDS.moon.radius;
// Built within NEAR m of the car, let go past FAR; a drill's beam is seen from BEAM_NEAR.
const NEAR = 3000;
const FAR = 4000;
const BEAM_NEAR = 9000;
// Reaching a building: within its `reach` m, slower than SLOW m/s, not in the air; again once the
// car has been REARM m further off. (14 until 2026-12-23: it had to be braked for, and a run round
// the base was all stopping and starting; now it's driven straight through.)
const SLOW = 55;
const REARM = 20;
// The Collect button (offer()): shown within a building's reach + OFFER m, and a "ready" hint for
// the nearest ready one within HINT m (Tom, 2026-12-12: "no clear way to collect coins").
const OFFER = 45;
const HINT = 2500;
// Selling ice: within SELL m of the garage's middle (its yard and pad).
const SELL = 26;
// The base's own colour (its rings, beams and signs): a green no Discovery uses.
const GREEN = 0x5dff7a;
const GREEN_CSS = '#5dff7a';
// A collection's coins: they burst out for BURST s, then fly into the car one after another, GAP s
// apart (FLIGHT s each), from the building if it's within FROM m (else from the car itself).
const BURST = 0.25;
const GAP = 0.04;
const FLIGHT = 0.42;
const FROM = 90;
// The ground round the base (base-ground.js) and its lamps, people and plan are there within LOOK_NEAR m of
// the garage. A building bought while you're there comes up out of the ground for RISE s. The beam over the
// garage is for finding it by: gone within BEAM_CLEAR m.
const LOOK_NEAR = 900;
const RISE = 3.4;
const BEAM_CLEAR = 170;
// A drill's sign is hidden within SIGN_NEAR m (its meter says it all there).
const SIGN_NEAR = 70;

// Where each thing stands (m east and north of the garage's middle) and how near counts as reached.
const SPOTS = {
	// All on the flat ground in front of (south of) the garage, either side of where "Go to my garage"
	// drops in (the garage's back is on a crater's rim).
	'base-greenhouse': { east: - 36, north: - 62, reach: 27 },
	'base-helium': { east: 46, north: - 40, reach: 18 },
	'base-solar': { east: 20, north: - 105 },
	'base-drill-near': { crater: 'near', reach: 16 },
	'base-drill-far': { crater: 'far', reach: 16 },
	// The late game: an observatory out east, a gold statue beside the pad, and Shackleton's drill.
	'base-observatory': { east: 90, north: - 70 },
	'base-refinery': { east: 58, north: - 80 },
	'base-statue': { east: - 18, north: - 26 },
	'base-shackleton': { crater: 'pole', reach: 16 },
	// The base grows (since 2026-12-11): the Colony's and the Settlement's builds, further out.
	'base-habitat': { east: - 85, north: - 30, heading: 90 },
	'base-hauler': { east: 75, north: - 12, reach: 16 },
	'base-lander': { east: - 100, north: - 120 },
	'base-mass-driver': { east: 135, north: - 40, heading: 90 },
	// The road: from in front of the garage to the East crater drill.
	'base-road': { east: 20, north: - 30 },
	// City and Spaceport, south of the rest.
	'base-dome-city': { east: - 70, north: - 260 },
	'base-trade-port': { east: 45, north: - 200, heading: 90 },
	'base-launch': { east: 135, north: - 240 },
	// The base's dressing (lamps, flags, searchlights), round the middle of the base.
	'base-dress': { east: 0, north: - 110 },
};
// The road stops this far short of the drill (its ring is there), and is this wide.
const ROAD_SHORT = 30;
const ROAD_WIDE = 7;

const at = ( east, north ) => ( { lat: HOME.lat + north / MOON_RADIUS / RAD, lon: HOME.lon + east / MOON_RADIUS / RAD / Math.cos( HOME.lat * RAD ) } );

export function spotOf( id ) {

	const spot = SPOTS[ id ];
	if ( ! spot ) return null;
	return spot.crater ? { ...CRATERS[ spot.crater ], reach: spot.reach } : { ...at( spot.east, spot.north ), reach: spot.reach, heading: spot.heading };

}

// Whether a place is within `within` m of the road to East crater (main.js keeps boulders off it).
export function nearRoad( lat, lon, within = ROAD_WIDE ) {

	const { east, north } = SPOTS[ 'base-road' ];
	const [ e, n ] = offsetOf( CRATERS.near );
	const [ x, y ] = offsetOf( { lat, lon } );
	const dx = e - east, dy = n - north;
	const length = Math.hypot( dx, dy );
	const along = Math.max( 0, Math.min( length - ROAD_SHORT, ( ( x - east ) * dx + ( y - north ) * dy ) / length ) );
	return Math.hypot( x - ( east + dx / length * along ), y - ( north + dy / length * along ) ) < within;

}

// A place's metres east and north of the garage.
function offsetOf( { lat, lon } ) {

	return [ ( lon - HOME.lon ) * RAD * MOON_RADIUS * Math.cos( HOME.lat * RAD ), ( lat - HOME.lat ) * RAD * MOON_RADIUS ];

}

// bodyOf( id ): a world's body; owned(): the ids bought (coins.js); base(): base.js's baseNow();
// carObject(): the car's pivot (to carry a tank on) or null; car(): { id, model } of the ride driven
// (the gold statue's), or null; onReach( id ): a producer reached, or 'sell' with a tank on the car
// at the garage. coins(): what there is to spend (the plan's sign); sun(): the way to the sun in the
// scene, renderer: the page's, garage(): the garage's model (all for the buildings' shadows); phone:
// smaller pictures and fewer people.
export function createMoonBase( { bodyOf, owned = () => new Set(), base = () => null, carObject = () => null, car: carNow = () => null, onReach = () => {}, coins = () => 0, sun = () => null, renderer = null, garage = () => null, phone = false } ) {

	// The statue's ride: the last one driven here (kept, so it stays put while the car's away).
	let statueOf = null;

	let world = null;
	const built = new Map();
	const beams = new Map();
	const armed = new Map();
	// The pops (pop()): coins and "+N" flying up after a collection.
	const pops = [];
	const colliders = new Group();
	colliders.name = 'moon-base-colliders';
	let since = 1;
	let carrying = [];
	let tank = null;
	// What the Collect button offers now (offer()), and the base's last state from the Worker.
	let offered = null;
	let latest = null;
	// How far (m) the car is from the garage, or null (not driving on the Moon).
	let away = null;
	// How it looks (base-ground.js, base-life.js): laid out again when what's bought, or the garage, changes.
	const ground = createBaseGround( { phone } );
	const heights = new Map();
	const life = createBaseLife( { groundAt, phone } );
	ground.anchor.add( life.group );
	const lifeWalls = new Group();
	lifeWalls.add( life.walls );
	let laid = '';
	// The next building's plan, standing where it'll be (base-plan.js), and whether the car's on it.
	let plan = null;
	let planNear = false;
	// What's coming up out of the ground; and what was there at the first look (that just stands).
	const rising = [];
	let settled = 0;

	function setWorld( id ) {

		if ( id === world ) return;
		for ( const key of [ ...built.keys() ] ) drop( key );
		for ( const key of [ ...beams.keys() ] ) dropBeam( key );
		for ( const one of pops.splice( 0 ) ) dispose( one.model );
		clearLook();
		world = id;
		armed.clear();
		offered = null;

	}

	// Every frame: `car` { lat, lon, above } while driving on the world, else null; speed (m/s).
	function update( dt, car, speed = 0 ) {

		const t = performance.now() / 1000;
		movePops( dt );
		// Not driving (the globe, paused): the beams and their signs go (on the globe they'd be big
		// labels over the map, Tom 2026-12-12; base-pin.js marks the base and drills there instead).
		for ( const model of beams.values() ) model.visible = !! car;
		if ( world !== HOME.world || ! car ) {

			offered = null;
			away = null;
			planNear = false;
			ground.update( { near: false } );
			if ( world !== HOME.world ) settled = 0;
			return;

		}

		const body = bodyOf( world );
		if ( body?.heightAt( HOME.lat, HOME.lon ) == null ) return;
		const has = owned();
		since += dt;
		const look = since >= 0.5;
		if ( look ) since = 0;
		const state = look ? base() : null;
		if ( state ) latest = state;
		const parts = partsOf( has );
		let best = null;
		moveRising( dt, t );
		for ( const [ key, part ] of parts ) {

			const spot = spotOf( part.spot );
			const d = distance( car, spot, MOON_RADIUS );
			if ( d < NEAR && ( ! built.has( key ) || built.get( key ).look !== part.look ) ) {

				build( body, key, part, spot );
				if ( settled > 2 && ! [ 'base-dress', 'base-statue', 'base-road' ].includes( key ) ) rise( key );

			}
			else if ( d > FAR && built.has( key ) ) drop( key );
			if ( isDrill( key ) ) {

				if ( d < BEAM_NEAR && ! beams.has( key ) ) beam( body, key, spot );
				else if ( d > BEAM_NEAR * 1.2 && beams.has( key ) ) dropBeam( key );
				const sign = beams.get( key )?.userData.sign;
				if ( sign ) sign.visible = d > SIGN_NEAR;

			}

			const here = built.get( key );
			if ( state && here?.zone ) {

				const one = state.producers.find( producer => producer.id === key );
				here.zone.userData.ready = !! one && ! one.carrying && one.stock >= 1;
				here.zone.visible = ! one?.carrying;

			}

			if ( here?.zone ) {

				const ready = here.zone.userData.ready;
				const { time, colour, strength } = here.zone.userData.material.uniforms;
				time.value = t;
				colour.value.setHex( ready ? GREEN : 0x9fb4cc );
				strength.value = ready ? 0.85 + 0.25 * Math.sin( t * 3 ) : 0.16;

			}

			here?.animate?.( dt, t );
			if ( here?.spin ) here.spin.rotation[ here.axis ] += dt * 3;
			if ( here?.blink ) here.blink.visible = Math.sin( t * 4 ) > 0;
			if ( here?.mkBlink ) here.mkBlink.visible = Math.sin( t * 3 ) > 0;
			if ( state && here?.meter ) here.meter.show( state.producers.find( one => one.id === key ) );
			// Ready, by the Worker's last word: the nearest one is offered (the Collect button within
			// reach + OFFER m, a hint further off).
			// Not offered (Tom, 2026-12-15: the Collect buttons wouldn't go away): one just collected or
			// refused, till the car's driven off and back (armed, below), so a refusal (offline, busy)
			// doesn't leave its button up.
			const item = spot.reach ? baseItem( key ) : null;
			const one = item?.makes ? latest?.producers.find( producer => producer.id === key ) : null;
			if ( one && ! one.carrying && one.stock >= 1 && armed.get( key ) !== false && d < HINT && ( ! best || d < best.d ) ) {

				const have = Math.floor( one.stock );
				best = { at: spot, id: key, d, near: d < spot.reach + OFFER, icon: item.icon, name: item.name, tanks: isDrill( key ) ? have : 0, coins: isDrill( key ) ? 0 : have };

			}

			// Reached: collected (base.js asks the Worker), once each time near.
			if ( spot.reach && baseItem( key )?.makes ) {

				if ( d > spot.reach + REARM ) armed.set( key, true );
				// (Driven through with nothing ready: nothing said. One kept waiting in is collected once it is.)
				else if ( ( ! one || one.carrying || one.stock >= 1 ) && armed.get( key ) !== false && d < spot.reach && Math.abs( speed ) < SLOW && ( car.above ?? 0 ) < 3 ) {

					armed.set( key, false );
					onReach( key );

				}

			}

		}

		for ( const key of [ ...built.keys() ] ) if ( ! parts.has( key ) ) drop( key );
		settled += dt;
		for ( const key of [ ...beams.keys() ] ) if ( ! parts.has( key ) && key !== 'home' ) dropBeam( key );
		// Over the garage: a green beam and your base's sign (with its level), to find it by from far off.
		const home = distance( car, HOME, MOON_RADIUS );
		const named = `${ levelOf( has ).n }`;
		if ( home < BEAM_NEAR && ( ! beams.has( 'home' ) || beams.get( 'home' ).userData.named !== named ) ) {

			dropBeam( 'home' );
			beam( body, 'home', { ...HOME } );
			beams.get( 'home' ).userData.named = named;

		} else if ( home > BEAM_NEAR * 1.2 ) dropBeam( 'home' );
		const homeSign = beams.get( 'home' )?.userData.sign;
		if ( homeSign ) {

			homeSign.visible = home > BEAM_CLEAR;
			beams.get( 'home' ).userData.light.visible = home > BEAM_CLEAR;

		}
		lookAfter( body, has, home, dt, t, speed );
		if ( look ) planFor( body, has, home, car );
		if ( plan ) {

			// (Once on it, it stays offered a little past its ring: the Moon's a long way to stop on.)
			const d = distance( car, plan.spot, MOON_RADIUS );
			planNear = ( d < plan.reach && Math.abs( speed ) < SLOW || planNear && d < plan.reach + 20 ) && ( car.above ?? 0 ) < 3;
			plan.update( t, d < plan.reach + 4 );

		}
		// A tank on the roof, driven into the garage's yard: sold.
		if ( home > SELL + REARM ) armed.set( 'sell', true );
		else if ( carrying.length && armed.get( 'sell' ) !== false && home < SELL && Math.abs( speed ) < SLOW ) {

			armed.set( 'sell', false );
			onReach( 'sell' );

		}

		// A tank on the car: selling at the garage comes first.
		if ( carrying.length && armed.get( 'sell' ) !== false ) best = { at: HOME, id: 'sell', d: home, near: home < SELL + OFFER, icon: '🧊', name: 'Sell your ice', tanks: carrying.length, coins: 0 };
		// (The way to it, degrees from north, for the chip's arrow.)
		if ( best ) {

			const [ e, n ] = offsetOf( best.at );
			const [ x, y ] = offsetOf( car );
			best.bearing = Math.atan2( e - x, n - y ) / RAD;

		}
		offered = best;
		away = distance( car, HOME, MOON_RADIUS );
		keepTank();

	}

	// The ground's height (m, over the garage's) at a place east and north of it: read every 2 m and
	// kept, and run between those (the people ask for it every frame).
	function groundAt( east, north ) {

		const x = Math.floor( east / 2 ), y = Math.floor( north / 2 );
		const u = east / 2 - x, v = north / 2 - y;
		const read = ( i, j ) => {

			const key = i * 4096 + j;
			if ( ! heights.has( key ) ) {

				const { lat, lon } = at( i * 2, j * 2 );
				const body = bodyOf( HOME.world );
				const h = body?.heightAt( lat, lon );
				if ( h == null ) return 0;
				heights.set( key, h - body.heightAt( HOME.lat, HOME.lon ) );

			}

			return heights.get( key );

		};
		return ( read( x, y ) * ( 1 - u ) + read( x + 1, y ) * u ) * ( 1 - v ) + ( read( x, y + 1 ) * ( 1 - u ) + read( x + 1, y + 1 ) * u ) * v;

	}

	// The ground, lamps and people, by the base: laid out again when it's changed.
	function lookAfter( body, has, home, dt, t, speed ) {

		const near = home < LOOK_NEAR;
		if ( ! near ) {

			ground.update( { near } );
			if ( home > LOOK_NEAR * 1.5 && laid ) clearLook();
			life.group.visible = false;
			return;

		}

		life.group.visible = true;
		const shed = garage();
		const level = levelOf( has ).n;
		const key = `${ level }|${ [ ...has ].filter( id => id.startsWith( 'base-' ) ).sort() }|${ shed?.uuid }`;
		if ( key !== laid ) {

			laid = key;
			placeOn( body, ground.anchor, HOME.lat, HOME.lon, 0, 0 );
			body.group.add( ground.anchor );
			placeOn( body, lifeWalls, HOME.lat, HOME.lon, 0, 0 );
			colliders.add( lifeWalls );
			body.group.add( colliders );
			const layout = layoutOf( has, level, SPOTS );
			ground.draw( layout );
			life.set( layout, () => {

				ground.touch();
				lifeWalls.updateMatrixWorld( true );

			} );
			shaded( shed );

		}

		const way = sun();
		ground.update( { near, sun: way, renderer: rising.length ? null : renderer, casters: () => [ ...[ ...built.values() ].map( one => one.model ), ...life.casters, garage() ].filter( Boolean ) } );
		if ( way ) life.setSun( _to.copy( way ).applyQuaternion( _turn.setFromRotationMatrix( ground.anchor.matrixWorld ).invert() ) );
		const car = carObject();
		life.update( dt, t, car ? ground.anchor.worldToLocal( car.getWorldPosition( _to ) ) : null, speed );

	}

	function clearLook() {

		laid = '';
		life.clear();
		ground.update( { near: false } );
		ground.anchor.removeFromParent();
		lifeWalls.removeFromParent();
		dropPlan();
		for ( const one of rising.splice( 0 ) ) dispose( one.dust );

	}

	// A model's materials given the buildings' shadows, now and once its art is in; the shadows drawn
	// again with it.
	function shaded( model ) {

		if ( ! model ) return;
		const take = () => {

			model.traverse( child => [ child.material ].flat().forEach( material => takeShadow( material ) ) );
			ground.touch();

		};
		take();
		model.userData.ready?.then( take );

	}

	// The next building's plan: the cheapest that's open and stands by itself on the base (an upgrade,
	// or a drill out in its crater, is the shop's and the chip's to say).
	function planFor( body, has, home, car ) {

		const next = home > LOOK_NEAR || ! laid ? null : BASE.filter( item => SPOTS[ item.id ] && ! SPOTS[ item.id ].crater && ! [ 'base-road', 'base-statue' ].includes( item.id ) && ! has.has( item.id ) && baseReady( has, item.id ) ).reduce( ( a, b ) => a && a.price <= b.price ? a : b, null );
		if ( plan && plan.item.id !== next?.id ) dropPlan();
		if ( ! next ) return;
		if ( ! plan ) {

			const spot = spotOf( next.id );
			const { model } = makers( body, 'one', spot )[ next.id ]();
			plan = makePlan( next, model, spot.heading ?? 180 );
			plan.spot = spot;
			placeOn( body, plan.group, spot.lat, spot.lon, 0, 0 );
			body.group.add( plan.group );

		}

		plan.show( Math.floor( coins() ) );

	}

	function dropPlan() {

		plan?.dispose();
		plan = null;
		planNear = false;

	}

	// A building just bought: up out of the ground, dust and sparks round it, a thump as it's home.
	function rise( key ) {

		const { model, meter, zone } = built.get( key );
		const size = new Box3().setFromObject( model ).getSize( new Vector3() );
		const wide = Math.min( 40, Math.hypot( size.x, size.z ) / 2 );
		const tall = Math.min( 60, model.userData.tall ?? size.y );
		const dust = makeDust( wide );
		dust.position.copy( model.position );
		dust.quaternion.copy( model.quaternion );
		model.parent.add( dust );
		_up.copy( Y ).applyQuaternion( model.quaternion );
		rising.push( { key, model, meter, zone, dust, up: _up.clone(), home: model.position.clone(), tall, age: 0 } );
		rumble( RISE );

	}

	function moveRising( dt, t ) {

		for ( const one of [ ...rising ] ) {

			one.age += Math.min( dt, 0.1 );
			const k = Math.min( 1, one.age / RISE );
			const gone = ( 1 - k ) ** 2.2;
			// (A shiver on its way.)
			const shake = k < 1 ? Math.sin( t * 47 ) * 0.03 : 0;
			one.model.position.copy( one.home ).addScaledVector( one.up, - one.tall * gone + shake );
			if ( one.meter ) one.meter.sprite.visible = k >= 1;
			if ( one.zone ) one.zone.visible = k >= 1;
			one.dust.userData.move( one.age, k );
			if ( one.age < RISE + 1.2 && built.get( one.key )?.model === one.model ) continue;
			one.model.position.copy( one.home );
			one.model.updateMatrixWorld( true );
			dispose( one.dust );
			rising.splice( rising.indexOf( one ), 1 );
			ground.touch();
			chime();

		}

	}

	// What's drawn for `has`: key → { spot, look (what it looks like, to rebuild on a change) }.
	function partsOf( has ) {

		const parts = new Map();
		if ( has.has( 'base-greenhouse' ) ) parts.set( 'base-greenhouse', { spot: 'base-greenhouse', look: has.has( 'base-ring' ) ? 'ring' : has.has( 'base-dome' ) ? 'big' : 'small' } );
		if ( has.has( 'base-helium' ) ) parts.set( 'base-helium', { spot: 'base-helium', look: has.has( 'base-helium-2' ) ? 'twin' : 'one' } );
		if ( has.has( 'base-solar' ) ) parts.set( 'base-solar', { spot: 'base-solar', look: has.has( 'base-solar-farm' ) ? 'farm' : 'panels' } );
		for ( const id of [ 'base-drill-near', 'base-drill-far', 'base-shackleton' ] ) if ( has.has( id ) ) parts.set( id, { spot: id, look: has.has( `${ id }-2` ) ? 'big' : id === 'base-shackleton' ? 'pole' : 'one' } );
		// Mk upgrades (base-rules.js's MKS): the same building with more on it (makeMkKit).
		for ( const id of MK_OF ) {

			const part = parts.get( id );
			if ( part ) Object.assign( part, { mk: mkOf( id, has ), look: `${ part.look }|${ mkOf( id, has ) }` } );

		}
		if ( has.has( 'base-observatory' ) ) parts.set( 'base-observatory', { spot: 'base-observatory', look: 'one' } );
		if ( has.has( 'base-refinery' ) ) parts.set( 'base-refinery', { spot: 'base-refinery', look: 'one' } );
		for ( const id of [ 'base-habitat', 'base-hauler', 'base-lander', 'base-mass-driver', 'base-road', 'base-dome-city', 'base-trade-port', 'base-launch' ] ) if ( has.has( id ) ) parts.set( id, { spot: id, look: 'one' } );
		// The base grows with its level: from Colony, lamps round it, then flags, then searchlights.
		const level = levelOf( has ).n;
		if ( level >= 2 ) parts.set( 'base-dress', { spot: 'base-dress', look: level } );
		if ( has.has( 'base-statue' ) ) {

			const ride = carNow();
			if ( ride?.model && ride.id !== statueOf?.id ) statueOf = { id: ride.id, model: ride.model };
			if ( statueOf ) parts.set( 'base-statue', { spot: 'base-statue', look: statueOf.id } );

		}

		return parts;

	}

	function makers( body, whole, spot ) {

		const look = typeof whole === 'string' ? whole.split( '|' )[ 0 ] : whole;
		return {
			'base-greenhouse': () => makeGreenhouse( look !== 'small', look === 'ring' ),
			'base-helium': () => makeHarvester( look === 'twin' ),
			'base-solar': () => makeSolar( whole === 'farm' ),
			'base-observatory': makeObservatory,
			'base-refinery': makeRefinery,
			'base-statue': () => makeStatue( statueOf.model ),
			'base-habitat': makeHabitat,
			'base-hauler': makeHauler,
			'base-lander': makeLanderPad,
			'base-mass-driver': makeMassDriver,
			'base-road': () => makeRoad( body, spot ),
			'base-dome-city': makeDomeCity,
			'base-trade-port': makeTradePort,
			'base-launch': makeLaunchTower,
			'base-dress': () => makeDressing( body, whole ),
		};

	}

	function build( body, key, part, spot ) {

		drop( key );
		const look = typeof part.look === 'string' ? part.look.split( '|' )[ 0 ] : part.look;
		const made = ( makers( body, part.look, spot )[ key ] ?? ( () => makeDrill( look ) ) )();
		const { model, walls } = made;
		if ( part.mk > 1 ) model.add( makeMkKit( model, part.mk, isDrill( key ) ) );
		// (The base's dressing is placed piece by piece, each on the ground under it.)
		if ( ! made.placed ) placeOn( body, model, spot.lat, spot.lon, spot.heading ?? ( key === 'base-road' ? 0 : 180 ), - 0.05 );
		body.group.add( model );
		shaded( model );
		if ( walls ) {

			placeOn( body, walls, spot.lat, spot.lon, spot.heading ?? 180, - 0.05 );
			colliders.add( walls );
			body.group.add( colliders );

		}

		let meter = null;
		if ( made.meterAt ) {

			meter = makeMeter( key, part.mk ?? 1 );
			meter.sprite.position.set( 0, made.meterAt, 0 );
			model.add( meter.sprite );
			meter.show( base()?.producers.find( one => one.id === key ) );

		}

		// The ring round where it's collected.
		let zone = null;
		if ( spot.reach && baseItem( key )?.makes ) {

			zone = makeZone( body, spot, spot.reach );
			body.group.add( zone );

		}

		built.set( key, { model, walls, look: part.look, meter, zone, spin: made.spin, axis: made.axis, blink: made.blink, mkBlink: model.getObjectByName( 'mk-blink' ), animate: made.animate } );

	}

	function beam( body, key, spot ) {

		const model = new Group();
		const light = new Mesh( new CylinderGeometry( 2.6, 1.4, 400, 20, 1, true ), curtainMaterial( GREEN ) );
		light.position.y = 200;
		model.add( light );
		model.userData.light = light;
		// "Your ice drill" over it, the same size on screen however far off.
		const item = baseItem( key );
		const level = levelOf( owned() );
		const sign = makeLabel( key === 'home' ? `${ level.icon } Your Moon base · ${ level.name }` : `${ item.icon } Your ${ key === 'base-shackleton' ? 'Shackleton drill' : 'ice drill' }`, { colour: GREEN_CSS } );
		sign.material.sizeAttenuation = false;
		// Over the crater's rim and any hill between: it's a label.
		sign.material.depthTest = false;
		sign.renderOrder = 10;
		sign.scale.set( 0.34, 0.085, 1 );
		sign.position.y = 45;
		model.add( sign );
		model.userData.sign = sign;
		placeOn( body, model, spot.lat, spot.lon, 0, 0 );
		model.name = `moon-base-beam-${ key }`;
		body.group.add( model );
		beams.set( key, model );

	}

	function dropBeam( key ) {

		const model = beams.get( key );
		if ( ! model ) return;
		dispose( model );
		beams.delete( key );

	}

	function drop( key ) {

		const here = built.get( key );
		if ( ! here ) return;
		dispose( here.model );
		if ( here.walls ) dispose( here.walls );
		if ( here.zone ) dispose( here.zone );
		built.delete( key );
		if ( ! colliders.children.length ) colliders.removeFromParent();

	}

	// A collection, shown: `text` (such as "+12 🪙") rising out of building `id` ('sell': the
	// garage's yard) with a burst of coins, and a chime.
	// With the car there the coins fly into it.
	function pop( id, text, { coins = 12 } = {} ) {

		const body = bodyOf( world );
		const spot = id === 'sell' ? { ...HOME } : spotOf( id );
		const car = carObject();
		if ( world !== HOME.world || ! body || ! spot || ! car || ! coins ) chime();
		if ( world !== HOME.world || ! body || ! spot ) return;
		const model = new Group();
		model.name = 'moon-base-pop';
		// From the building, if it's near; else over the car, where the camera is looking.
		let from = ( built.get( id )?.meter?.sprite.position.y ?? 6 ) + 3;
		placeOn( body, model, spot.lat, spot.lon, 0, 0 );
		body.group.add( model );
		if ( car ) {

			model.updateWorldMatrix( true, false );
			const gap = model.worldToLocal( car.getWorldPosition( new Vector3() ) );
			if ( id === 'sell' || gap.length() > FROM ) {

				model.position.copy( body.group.worldToLocal( car.getWorldPosition( new Vector3() ) ) );
				from = 3.5;

			}

		}
		const words = makeLabel( text, { colour: '#ffd23f', size: 96, plain: true } );
		words.scale.set( 10, 2.5, 1 );
		words.position.y = from;
		// (With the car there, main.js's pop on the screen says it.)
		words.visible = ! car;
		model.add( words );
		const coin = coinTexture();
		const flying = [];
		for ( let n = 0; n < coins; n ++ ) {

			const one = new Sprite( new SpriteMaterial( { map: coin, depthWrite: false, transparent: true } ) );
			one.scale.setScalar( 1.3 );
			// (Low enough to be seen from the car driving up: a big building's meter is over the screen.)
			one.position.set( 0, car ? Math.min( from - 2, 5 ) : from - 2, 0 );
			const a = Math.random() * Math.PI * 2, out = 3 + Math.random() * 6;
			one.userData.v = new Vector3( Math.cos( a ) * out, ( car ? 4 : 8 ) + Math.random() * 6, Math.sin( a ) * out );
			// (When it sets off for the car, and where from.)
			one.userData.go = car ? BURST + n * GAP : Infinity;
			model.add( one );
			flying.push( one );

		}

		pops.push( { model, words, flying, coin, age: 0, from, home: 0, last: car ? BURST + coins * GAP + FLIGHT + 0.2 : 2.4 } );

	}

	function movePops( dt ) {

		const car = pops.length ? carObject() : null;
		for ( const one of [ ...pops ] ) {

			one.age += dt;
			const left = 1 - one.age / one.last;
			one.words.position.y = one.from + one.age * 1.5;
			one.words.material.opacity = Math.min( 1, left * 2.5 );
			let into = null;
			if ( car && one.age > BURST ) {

				one.model.updateWorldMatrix( true, false );
				into = one.model.worldToLocal( car.getWorldPosition( _to ) );
				into.y += 1;

			}
			for ( const coin of one.flying ) {

				const { v, go } = coin.userData;
				if ( ! coin.visible ) continue;
				if ( ! into || one.age < go ) {

					v.y -= 9 * dt;
					// (Hanging where it is till it's its turn, not down through the ground.)
					if ( go < Infinity && one.age > BURST ) v.multiplyScalar( Math.exp( - dt * 6 ) );
					coin.position.addScaledVector( v, dt );
					if ( go === Infinity ) coin.material.opacity = Math.min( 1, left * 2.5 );
					continue;

				}
				const k = Math.min( 1, ( one.age - go ) / FLIGHT );
				coin.userData.start ??= coin.position.clone();
				coin.position.lerpVectors( coin.userData.start, into, k * k );
				coin.scale.setScalar( 1.3 - 0.8 * k );
				if ( k < 1 ) continue;
				coin.visible = false;
				one.home ++;
				if ( one.home < one.flying.length ) tick( one.home );
				else chime();

			}

			if ( left <= 0 ) {

				// (Slow frames, or the car gone: the chime all the same.)
				if ( one.home && one.home < one.flying.length ) chime();
				dispose( one.model );
				one.coin.dispose();
				pops.splice( pops.indexOf( one ), 1 );

			}

		}

	}

	// The tanks on the car's roof: one for each drill whose tank is being carried.
	// The Collect button's press: what offer() named, collected now (no need to stop in the ring).
	function collectNow() {

		if ( ! offered?.near ) return false;
		armed.set( offered.id, false );
		onReach( offered.id );
		return true;

	}

	function setCarrying( ids ) {

		carrying = ids;
		keepTank();

	}

	function keepTank() {

		const car = world === HOME.world && carrying.length ? carObject() : null;
		if ( tank && ( ! car || tank.parent !== car || tank.userData.n !== carrying.length ) ) {

			dispose( tank );
			tank = null;

		}

		if ( ! car || tank ) return;
		// On the roof: over the top of the car as it is (without the tank).
		const bounds = new Box3().setFromObject( car );
		const top = car.worldToLocal( new Vector3( 0, bounds.max.y, 0 ).add( bounds.getCenter( new Vector3() ).setY( 0 ) ) ).y;
		tank = makeCarTanks( carrying.length );
		tank.userData.n = carrying.length;
		tank.position.set( 0, Math.min( Math.max( top, 0.8 ), 4 ) + 0.05, 0 );
		car.add( tank );

	}

	return {
		setWorld,
		update,
		setCarrying,
		// What's ready to collect nearest the car: { id, d (m), near (the button's), icon, name, coins,
		// tanks }, or null; off the Moon or not driving, null.
		offer: () => world === HOME.world ? offered : null,
		away: () => world === HOME.world ? away : null,
		collectNow,
		pop,
		colliders,
		// The next building's plan: { item, near (the car's on it), can (there's the coins) }, or null.
		// Where to put the car so the plan's building can come up with it in view and not on top of it:
		// a few metres back from its ring, on the side the car's on if that's free. → { de, dn, heading }
		// from the car, or null (no plan, or the car's well clear of it).
		stepBack( car ) {

			if ( ! plan ) return null;
			const [ x, y ] = offsetOf( car ), [ e, n ] = offsetOf( plan.spot );
			if ( Math.hypot( x - e, y - n ) > plan.reach + 5 ) return null;
			const back = plan.reach + 9;
			// (Toward the main path when it's in the middle; then round it, either way in turn.)
			const from = Math.hypot( x - e, y - n ) > 3 ? Math.atan2( x - e, y - n ) : Math.atan2( - e, 12 );
			for ( let i = 0; i < 16; i ++ ) {

				const a = from + ( i % 2 ? 1 : - 1 ) * Math.ceil( i / 2 ) * Math.PI / 8;
				const to = [ e + Math.sin( a ) * back, n + Math.cos( a ) * back ];
				const { lat, lon } = at( ...to );
				if ( onBase( lat, lon, owned(), 6 ) ) continue;
				return { de: to[ 0 ] - x, dn: to[ 1 ] - y, heading: ( a / RAD + 180 + 360 ) % 360 };

			}

			return null;

		},
		plan: () => world === HOME.world && plan && away != null ? { item: plan.item, near: planNear, can: coins() >= plan.item.price } : null,
		// What's built now (the tests).
		get built() {

			return [ ...built.keys() ];

		},
	};

}

function dispose( object ) {

	object.removeFromParent();
	object.traverse( child => {

		// The statue's geometry is the car's own (shared), so it's left alone.
		if ( child.userData.shared ) return;
		child.geometry?.dispose();
		if ( child.material?.map ) child.material.map.dispose();

	} );

}

// The ring round where a producer is collected, `reach` m out: a low curtain of light standing on the
// ground, and its glow on the ground inside it, each point on the ground under it (the craters' floors
// aren't flat). userData.material: its look (update sets its colour and strength).
function makeZone( body, spot, reach ) {

	const model = new Group();
	model.name = 'moon-base-zone';
	placeOn( body, model, spot.lat, spot.lon, 0, 0 );
	const h0 = body.heightAt( spot.lat, spot.lon ) ?? 0;
	const material = curtainMaterial( GREEN );
	// (From [ radius, height ] to [ radius, height ].)
	const band = ( from, to ) => {

		const N = 96, points = [], uv = [], index = [];
		for ( let i = 0; i <= N; i ++ ) {

			const a = i / N * Math.PI * 2;
			[ from, to ].forEach( ( [ r, up ], k ) => {

				const east = Math.sin( a ) * r, north = Math.cos( a ) * r;
				const lat = spot.lat + north / MOON_RADIUS / RAD, lon = spot.lon + east / MOON_RADIUS / RAD / Math.cos( spot.lat * RAD );
				points.push( east, ( body.heightAt( lat, lon ) ?? h0 ) - h0 + up, - north );
				uv.push( i / N, k );

			} );
			if ( i < N ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		geometry.setIndex( index );
		const mesh = new Mesh( geometry, material );
		mesh.renderOrder = 2;
		return mesh;

	};
	model.add( band( [ reach, 0.1 ], [ reach, 2.4 ] ), band( [ reach, 0.12 ], [ reach - 7, 0.12 ] ) );
	model.userData.ready = false;
	model.userData.material = material;
	return model;

}

// The dust and sparks round a building coming up, `wide` m from its middle to its edge.
// userData.move( age, k ): where they are (k: how far up it is, 0..1).
function makeDust( wide ) {

	const model = new Group();
	model.name = 'moon-base-dust';
	const N = 70;
	const cloud = ( count, size, colour, opacity, blending ) => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( count * 3 ), 3 ) );
		const points = new Points( geometry, new PointsMaterial( { map: glowTexture(), color: colour, size, transparent: true, opacity, depthWrite: false, ...blending && { blending } } ) );
		points.frustumCulled = false;
		points.userData.noShadow = true;
		model.add( points );
		return points;

	};
	const dust = cloud( N, 9, 0x9a948a, 0.5 );
	const sparks = cloud( N, 0.9, 0xffc46a, 1, AdditiveBlending );
	const seeds = Array.from( { length: N }, () => [ Math.random(), Math.random(), Math.random() ] );
	model.userData.move = ( age, k ) => {

		const at = dust.geometry.attributes.position, hot = sparks.geometry.attributes.position;
		seeds.forEach( ( [ a, b, c ], i ) => {

			// (No air: the dust goes out in low arcs and drops, it doesn't billow.)
			const s = ( age * 0.55 + b ) % 1;
			const r = wide * ( 0.85 + 0.2 * c ) + s * ( 3 + 7 * c );
			at.setXYZ( i, Math.cos( a * 6.283 ) * r, ( 1.2 + 2.4 * c ) * 4 * s * ( 1 - s ), Math.sin( a * 6.283 ) * r );
			const f = ( age * 0.8 + c ) % 1;
			const q = wide * ( 0.5 + 0.5 * b ) + f * 5 * b;
			hot.setXYZ( i, Math.cos( c * 40 ) * q, 0.4 + ( 3 + 5 * a ) * 4 * f * ( 1 - f ), Math.sin( c * 40 ) * q );

		} );
		at.needsUpdate = hot.needsUpdate = true;
		const left = k < 1 ? 1 : Math.max( 0, 1 - ( age - RISE ) / 1.2 );
		dust.material.opacity = 0.45 * left;
		sparks.material.opacity = k < 1 ? 1 : 0;

	};
	return model;

}

// A sprite of `text`: on a dark rounded card edged in `colour`, or `plain` (just the words, outlined).
function makeLabel( text, { colour = '#fff', size = 64, plain = false } = {} ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 1024;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.font = `900 ${ size }px system-ui, sans-serif`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	if ( ! plain ) {

		ctx.fillStyle = 'rgba( 10, 14, 26, 0.85 )';
		ctx.strokeStyle = colour;
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.roundRect( 12, 48, 1000, 160, 40 );
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = '#fff';
		ctx.fillText( text, 512, 130, 940 );

	} else {

		ctx.lineWidth = 14;
		ctx.strokeStyle = 'rgba( 30, 18, 0, 0.9 )';
		ctx.strokeText( text, 512, 130, 980 );
		ctx.fillStyle = colour;
		ctx.fillText( text, 512, 130, 980 );

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return new Sprite( new SpriteMaterial( { map: texture, depthWrite: false, transparent: true } ) );

}

// A gold coin (for the pops).
function coinTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#ffd23f';
	ctx.strokeStyle = '#b07a00';
	ctx.lineWidth = 6;
	ctx.beginPath();
	ctx.arc( 32, 32, 26, 0, Math.PI * 2 );
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#fff3b0';
	ctx.beginPath();
	ctx.arc( 25, 24, 7, 0, Math.PI * 2 );
	ctx.fill();
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// One coin into the car: a short bright tick, each a step up a scale from the one before.
const STEPS = [ 0, 2, 4, 7, 9 ];
let ticked = 0;
function tick( n ) {

	if ( ! engineSoundOn() ) return;
	const audio = hornAudio();
	if ( ! audio ) return;
	if ( audio.state === 'suspended' ) audio.resume();
	// (Several in one slow frame: one tick.)
	if ( audio.currentTime - ticked < 0.03 && audio.currentTime >= ticked ) return;
	ticked = audio.currentTime;
	const osc = audio.createOscillator(), gain = audio.createGain();
	osc.type = 'triangle';
	osc.frequency.value = 660 * 2 ** ( ( STEPS[ n % 5 ] + 12 * Math.min( 2, Math.floor( n / 5 ) ) ) / 12 );
	gain.gain.setValueAtTime( 0.11, ticked );
	gain.gain.exponentialRampToValueAtTime( 0.001, ticked + 0.12 );
	osc.connect( gain ).connect( audio.destination );
	osc.start( ticked );
	osc.stop( ticked + 0.13 );

}

// A building coming up: a low rumble for `last` s.
function rumble( last ) {

	if ( ! engineSoundOn() ) return;
	const audio = hornAudio();
	if ( ! audio ) return;
	if ( audio.state === 'suspended' ) audio.resume();
	const start = audio.currentTime + 0.01;
	const osc = audio.createOscillator(), shake = audio.createOscillator(), deep = audio.createGain(), gain = audio.createGain();
	osc.type = 'sawtooth';
	osc.frequency.setValueAtTime( 38, start );
	osc.frequency.linearRampToValueAtTime( 62, start + last );
	shake.frequency.value = 11;
	deep.gain.value = 7;
	shake.connect( deep ).connect( osc.frequency );
	const soft = audio.createBiquadFilter();
	soft.type = 'lowpass';
	soft.frequency.value = 170;
	gain.gain.setValueAtTime( 0, start );
	gain.gain.linearRampToValueAtTime( 0.22, start + 0.4 );
	gain.gain.setValueAtTime( 0.22, start + last - 0.3 );
	gain.gain.exponentialRampToValueAtTime( 0.001, start + last );
	osc.connect( soft ).connect( gain ).connect( audio.destination );
	for ( const one of [ osc, shake ] ) {

		one.start( start );
		one.stop( start + last );

	}

}

// A bright two-note chime (sound on: the engine sound's switch, the pause menu's).
function chime() {

	if ( ! engineSoundOn() ) return;
	const audio = hornAudio();
	if ( ! audio ) return;
	if ( audio.state === 'suspended' ) audio.resume();
	const at = audio.currentTime + 0.01;
	for ( const [ n, f ] of [ [ 0, 988 ], [ 1, 1319 ], [ 2, 1976 ] ] ) {

		const osc = audio.createOscillator(), gain = audio.createGain();
		osc.type = 'triangle';
		osc.frequency.value = f;
		const start = at + n * 0.09;
		gain.gain.setValueAtTime( 0, start );
		gain.gain.linearRampToValueAtTime( 0.18, start + 0.01 );
		gain.gain.exponentialRampToValueAtTime( 0.001, start + 0.5 );
		osc.connect( gain ).connect( audio.destination );
		osc.start( start );
		osc.stop( start + 0.55 );

	}

}

const metal = () => new MeshStandardMaterial( { color: 0xb9bec6, roughness: 0.45, metalness: 0.6 } );
const dark = () => new MeshStandardMaterial( { color: 0x30343c, roughness: 0.6, metalness: 0.3 } );
const glass = () => new MeshStandardMaterial( { color: 0xc8ecff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false } );

// The Blender art (scripts/blender/moon-base.py, packed to drive/public/rides/base-<id>.glb): once
// it's loaded, what the code drew is taken out of the model and the art's `body` nodes put in its
// place; each of `swaps`, a group the game moves ([ group, node ]: the harvester's scoop, a solar
// stand, the rocket), is emptied and gets its node. What lights up or blinks on a timer (`keep`: the
// lamps, the mass driver's coils, the rocket's flame), the meter, and a building inside this one (the
// Farm ring's domes, the Twin harvester's second machine: dressed by their own call) stay the code's.
// Nothing about where the car is stopped changes (the walls are their own group). Without the file
// (offline, a test page) the code's drawing stays, so a building is never missing.
function dress( model, id, { body = [], swaps = [], keep = [] } ) {

	const kept = new Set( keep );
	const swapped = new Set( swaps.map( ( [ group ] ) => group ) );
	const clear = group => {

		for ( const child of [ ...group.children ] ) {

			if ( kept.has( child ) || swapped.has( child ) || child.isSprite || child.name.startsWith( 'moon-base-' ) ) continue;
			if ( child.isMesh ) {

				child.removeFromParent();
				child.geometry.dispose();

			} else if ( child.children.length ) {

				clear( child );
				if ( ! child.children.length ) child.removeFromParent();

			}

		}

	};
	const put = ( group, art, name ) => {

		const part = partOf( art, name );
		if ( ! part ) return;
		part.traverse( child => {

			// (Its geometry is the art's, shared by every copy: dispose() leaves it.)
			child.userData.shared = true;
			child.castShadow = false;
			if ( child.material?.name?.startsWith( 'pane' ) ) likeGlass( child.material );

		} );
		group.add( part );

	};
	model.userData.ready = loadArt( `base-${ id }` ).then( art => {

		if ( ! art ) return;
		for ( const [ group, name ] of swaps ) {

			clear( group );
			put( group, art, name );

		}

		if ( body.length ) clear( model );
		for ( const name of body ) put( model, art, name );

	} );

}

// Glass that shows as glass: clear seen straight through, bright with the sky at a glance along it, and
// a little of the grow lights' pink in it.
function likeGlass( material ) {

	if ( material.userData.glass ) return;
	material.userData.glass = true;
	material.depthWrite = false;
	material.onBeforeCompile = shader => {

		shader.fragmentShader = shader.fragmentShader.replace( '#include <opaque_fragment>', `
			float glance = pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 2.2 );
			outgoingLight = outgoingLight * 0.5 + mix( vec3( 0.55, 0.16, 0.42 ), vec3( 0.55, 0.75, 1.0 ), glance ) * 0.7;
			diffuseColor.a = mix( 0.07, 0.6, glance );
			#include <opaque_fragment>
		` );

	};
	material.customProgramCacheKey = () => 'baseglass';
	material.needsUpdate = true;

}

// A ring of low walls (invisible) round a round thing of radius r, for the car to hit.
function ringWalls( r, h, sides = 10 ) {

	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	const w = 2 * r * Math.tan( Math.PI / sides ) + 0.2;
	for ( let i = 0; i < sides; i ++ ) {

		const a = ( i + 0.5 ) / sides * Math.PI * 2;
		const wall = box( w, h, 0.4, hidden, Math.cos( a ) * r, h / 2, Math.sin( a ) * r );
		wall.rotation.y = Math.PI / 2 - a;
		walls.add( wall );

	}

	return walls;

}

// The greenhouse: a glass dome over rows of potatoes (and, big, three algae tanks beside it).
// ring: the Farm ring's two more domes, joined by tunnels (to the south and south-east).
export function makeGreenhouse( big = false, farm = false ) {

	const r = big ? 11 : 7;
	const model = new Group();
	model.name = 'moon-base-greenhouse';
	const frame = metal();
	model.add( cylinder( r + 0.3, r + 0.5, 0.8, dark(), 40 ).translateY( 0.4 ) );
	const dome = new Mesh( new SphereGeometry( r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2 ), glass() );
	dome.position.y = 0.8;
	model.add( dome );
	// The dome's ribs.
	for ( let i = 0; i < 8; i ++ ) {

		const rib = new Mesh( new TorusGeometry( r, 0.08, 6, 40, Math.PI ), frame );
		rib.position.y = 0.8;
		rib.rotation.y = i / 8 * Math.PI;
		model.add( rib );

	}

	const ring = new Mesh( new TorusGeometry( r * 0.7, 0.07, 6, 40 ), frame );
	ring.rotation.x = Math.PI / 2;
	ring.position.y = 0.8 + r * 0.71;
	model.add( ring );
	// Soil and rows of green.
	const soil = new MeshStandardMaterial( { color: 0x5a3d26, roughness: 1 } );
	const leaf = new MeshStandardMaterial( { color: 0x3fae4a, roughness: 0.8 } );
	const leafLight = new MeshStandardMaterial( { color: 0x7fd65a, roughness: 0.8 } );
	const rows = big ? 7 : 5;
	for ( let row = 0; row < rows; row ++ ) {

		const z = ( row - ( rows - 1 ) / 2 ) * 2;
		const half = Math.sqrt( Math.max( 0, ( r - 1.2 ) ** 2 - z * z ) );
		if ( half < 1 ) continue;
		model.add( box( half * 2, 0.35, 1.1, soil, 0, 0.95, z ) );
		for ( let x = - half + 0.6; x <= half - 0.6; x += 0.9 ) {

			const plant = new Mesh( new SphereGeometry( 0.38, 8, 6 ), ( Math.round( x * 3 ) + row ) % 2 ? leaf : leafLight );
			plant.position.set( x, 1.35, z );
			plant.scale.y = 0.75;
			model.add( plant );

		}

	}

	// Grow lights under the top, and the airlock out the front.
	const lamp = new MeshBasicMaterial( { color: 0xffb3f0 } );
	model.add( box( r * 0.9, 0.1, 0.3, lamp, 0, r * 0.65, 0 ) );
	model.add( box( 0.3, 0.1, r * 0.9, lamp, 0, r * 0.65, 0 ) );
	const lock = new Mesh( new CylinderGeometry( 1.5, 1.5, 3.4, 20, 1, false, 0, Math.PI ), metal() );
	lock.rotation.z = Math.PI / 2;
	lock.rotation.y = Math.PI / 2;
	lock.position.set( 0, 0.8, - r - 1.2 );
	model.add( lock );
	model.add( box( 2.2, 2.2, 0.15, dark(), 0, 1.4, - r - 2.9 ) );
	if ( big ) {

		const algae = new MeshStandardMaterial( { color: 0x2fd27a, emissive: 0x0f6a35, roughness: 0.2, transparent: true, opacity: 0.85 } );
		for ( let i = 0; i < 3; i ++ ) {

			const x = r + 3.5;
			const z = ( i - 1 ) * 3.4;
			const tube = cylinder( 1.2, 1.2, 5, algae, 20 );
			tube.position.set( x, 2.9, z );
			model.add( tube );
			model.add( cylinder( 1.35, 1.35, 0.4, frame, 20 ).translateX( x ).translateY( 0.2 ).translateZ( z ) );
			model.add( cylinder( 1.35, 1.35, 0.3, frame, 20 ).translateX( x ).translateY( 5.5 ).translateZ( z ) );

		}

	}

	const walls = ringWalls( r, 1.6 );
	if ( farm ) for ( const [ x, z ] of [ [ - 8, - 19 ], [ 10, - 20 ] ] ) {

		const more = makeGreenhouse( false );
		more.model.position.set( x, 0, z );
		more.walls.position.set( x, 0, z );
		model.add( more.model );
		walls.add( more.walls );
		const tunnel = strut( [ x * 0.45, 1.4, z * 0.45 ], [ x * 0.7, 1.4, z * 0.7 ], 1.2, frame );
		model.add( tunnel );

	}

	dress( model, 'greenhouse', { body: [ big ? 'greenhouse_big' : 'greenhouse_small', ...farm ? [ 'greenhouse_tunnels' ] : [] ] } );
	return { model, walls, meterAt: 0.8 + r + 2.5 };

}

// The helium-3 harvester: a tracked digger with a scoop, a hopper and a glowing tank.
// twin: the Twin harvester, a second machine beside the first.
export function makeHarvester( twin = false ) {

	const model = new Group();
	model.name = 'moon-base-helium';
	const body = new MeshStandardMaterial( { color: 0xe6e8ec, roughness: 0.5, metalness: 0.3 } );
	const orange = new MeshStandardMaterial( { color: 0xf07a1a, roughness: 0.55, metalness: 0.2 } );
	const tread = dark();
	model.add( box( 2, 2, 12, tread, - 4, 1, 0 ) );
	model.add( box( 2, 2, 12, tread, 4, 1, 0 ) );
	model.add( box( 7.6, 3, 10, body, 0, 3.5, 0 ) );
	model.add( box( 7.8, 0.5, 10.2, orange, 0, 5.2, 0 ) );
	// The scoop wheel at the front, turning.
	const spin = new Group();
	spin.position.set( 0, 2.6, - 7.4 );
	const wheel = new Mesh( new TorusGeometry( 2.2, 0.35, 8, 24 ), orange );
	wheel.rotation.y = Math.PI / 2;
	spin.add( wheel );
	for ( let i = 0; i < 8; i ++ ) {

		const bucket = box( 6, 0.6, 0.9, metal(), 0, Math.sin( i / 8 * Math.PI * 2 ) * 2.2, Math.cos( i / 8 * Math.PI * 2 ) * 2.2 );
		spin.add( bucket );

	}

	model.add( spin );
	model.add( strut( [ - 3, 4, - 4 ], [ - 3, 2.6, - 7.4 ], 0.25, orange ) );
	model.add( strut( [ 3, 4, - 4 ], [ 3, 2.6, - 7.4 ], 0.25, orange ) );
	// The tank of helium-3, glowing, and its pipes.
	const tank = cylinder( 2, 2, 6, new MeshStandardMaterial( { color: 0x6fe7ff, emissive: 0x1aa8d6, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.4 } ), 24 );
	tank.position.set( 0, 8.4, 2 );
	model.add( tank );
	for ( const y of [ 5.8, 11.2 ] ) model.add( cylinder( 2.15, 2.15, 0.35, metal(), 24 ).translateY( y ).translateZ( 2 ) );
	const glow = new Mesh( new TorusGeometry( 2.3, 0.12, 6, 32 ), new MeshBasicMaterial( { color: 0x9ff3ff } ) );
	glow.rotation.x = Math.PI / 2;
	glow.position.set( 0, 8.4, 2 );
	model.add( glow );
	model.add( strut( [ 2, 6, 4.5 ], [ 3.4, 11, 4.5 ], 0.2, metal() ) );
	const lamp = new Mesh( new SphereGeometry( 0.35, 10, 8 ), new MeshBasicMaterial( { color: 0xff3a3a } ) );
	lamp.position.set( 3.4, 11.4, 4.5 );
	model.add( lamp );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 10, 3, 12, hidden, 0, 1.5, 0 ) );
	if ( twin ) {

		const other = makeHarvester();
		other.model.position.set( - 15, 0, 3 );
		other.walls.position.set( - 15, 0, 3 );
		model.add( other.model );
		walls.add( other.walls );

	}

	dress( model, 'helium', { body: [ 'harvester' ], swaps: [ [ spin, 'harvester_scoop' ] ], keep: [ lamp ] } );
	return { model, walls, meterAt: 14, spin, axis: 'x', blink: lamp };

}

// Solar panels: two rows of four; the farm, six rows of eight.
export function makeSolar( farm = false ) {

	const model = new Group();
	model.name = 'moon-base-solar';
	const cell = new MeshStandardMaterial( { color: 0x1b2f6e, roughness: 0.25, metalness: 0.7, emissive: 0x050a1c } );
	const frame = metal();
	const rows = farm ? 6 : 2;
	const per = farm ? 8 : 4;
	const stands = [];
	for ( let row = 0; row < rows; row ++ ) for ( let i = 0; i < per; i ++ ) {

		const x = ( i - ( per - 1 ) / 2 ) * 4.4;
		const z = ( row - ( rows - 1 ) / 2 ) * 5.5;
		const stand = new Group();
		stand.position.set( x, 0, z );
		const panel = new Group();
		panel.add( box( 4, 0.1, 2.6, cell ) );
		panel.add( box( 4.1, 0.12, 0.08, frame, 0, 0, 1.3 ) );
		panel.add( box( 4.1, 0.12, 0.08, frame, 0, 0, - 1.3 ) );
		panel.position.y = 1.8;
		// Tilted to the low Sun of the Moon's equator, east and west by day: flat-ish, and a little south.
		panel.rotation.x = - 0.35;
		stand.add( panel, cylinder( 0.08, 0.08, 1.8, frame, 6 ).translateY( 0.9 ) );
		model.add( stand );
		stands.push( stand );

	}

	// A battery box and cable to the garage.
	const battery = new Group();
	battery.position.x = - ( per / 2 ) * 4.4 - 2;
	battery.add( box( 2.4, 1.6, 1.6, new MeshStandardMaterial( { color: 0xf2c230, roughness: 0.5 } ), 0, 0.8, 0 ) );
	model.add( battery );
	dress( model, 'solar', { swaps: [ ...stands.map( stand => [ stand, 'solar_stand' ] ), [ battery, 'solar_battery' ] ] } );
	return { model };

}

// An ice drill: an orange derrick over a crater floor, its drill pipe turning, a tank of ice beside
// it and a blinking lamp on top.
// look: 'big' (Big tanks: a second tank), 'pole' (Shackleton's: a long pipe down into the dark
// floor, frost on the tank) or 'one'.
export function makeDrill( look = 'one' ) {

	const model = new Group();
	model.name = 'moon-base-drill';
	const orange = new MeshStandardMaterial( { color: 0xf07a1a, roughness: 0.55, metalness: 0.25 } );
	const frame = metal();
	model.add( box( 8, 0.6, 8, dark(), 0, 0.3, 0 ) );
	const H = 14;
	for ( const [ x, z ] of [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ] ) model.add( strut( [ x, 0.6, z ], [ 0, H, 0 ], 0.22, orange ) );
	for ( const y of [ 4, 8 ] ) {

		const s = 3 * ( 1 - ( y - 0.6 ) / ( H - 0.6 ) );
		for ( const [ a, b ] of [ [ [ - s, s ], [ s, s ] ], [ [ s, s ], [ s, - s ] ], [ [ s, - s ], [ - s, - s ] ], [ [ - s, - s ], [ - s, s ] ] ] ) model.add( strut( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y, b[ 1 ] ], 0.12, orange ) );

	}

	const spin = new Group();
	spin.add( cylinder( 0.25, 0.25, H - 1, frame, 10 ).translateY( ( H - 1 ) / 2 ) );
	spin.add( new Mesh( new CylinderGeometry( 0.7, 0.7, 1.4, 6 ), dark() ).translateY( 2.2 ) );
	model.add( spin );
	model.add( box( 2.2, 1.4, 2.2, orange, 0, H + 0.4, 0 ) );
	const lamp = new Mesh( new SphereGeometry( 0.4, 10, 8 ), new MeshBasicMaterial( { color: 0x6fd8ff } ) );
	lamp.position.y = H + 1.5;
	model.add( lamp );
	// The ice tank, pale blue and frosty, on its cradle.
	const ice = new MeshStandardMaterial( { color: 0xbfeaff, emissive: 0x2a7fa8, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1 } );
	const tank = cylinder( 1.3, 1.3, 4.5, ice, 20 );
	tank.rotation.z = Math.PI / 2;
	tank.position.set( 6.5, 1.9, 0 );
	model.add( tank );
	for ( const x of [ 5, 8 ] ) model.add( box( 0.3, 1.2, 2.6, frame, x, 0.6, 0 ) );
	model.add( strut( [ 1, 1.2, 0 ], [ 4.3, 1.9, 0 ], 0.15, frame ) );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 0.6, 4, 0.6, hidden, - 3, 2, - 3 ), box( 0.6, 4, 0.6, hidden, 3, 2, - 3 ), box( 0.6, 4, 0.6, hidden, 3, 2, 3 ), box( 0.6, 4, 0.6, hidden, - 3, 2, 3 ) );
	if ( look === 'big' ) {

		const second = tank.clone();
		second.position.x = - 6.5;
		model.add( second );
		for ( const x of [ - 5, - 8 ] ) model.add( box( 0.3, 1.2, 2.6, frame, x, 0.6, 0 ) );

	}

	if ( look === 'pole' ) {

		// The pipe down over the rim into the crater's dark floor, and a flag for the expedition.
		model.add( strut( [ 0, 0.6, 3 ], [ 0, - 6, 40 ], 0.35, new MeshStandardMaterial( { color: 0xe8eef4, roughness: 0.4, metalness: 0.5 } ) ) );
		const pole = cylinder( 0.06, 0.06, 7, frame, 8 );
		pole.position.set( - 5, 3.5, - 4 );
		model.add( pole );
		const flag = new Mesh( new PlaneGeometry( 2.6, 1.5 ), new MeshStandardMaterial( { color: 0xffd23f, side: DoubleSide, roughness: 0.8 } ) );
		flag.position.set( - 3.65, 6.2, - 4 );
		model.add( flag );

	}

	dress( model, 'drill', { body: [ 'drill', ...look === 'big' ? [ 'drill_tank2' ] : [], ...look === 'pole' ? [ 'drill_pole' ] : [] ], swaps: [ [ spin, 'drill_pipe' ] ], keep: [ lamp ] } );
	return { model, walls, meterAt: H + 4, spin, axis: 'y', blink: lamp };

}

// The observatory: a round white building with a turning dome, its slit open, and a telescope
// pointed up at the Earth (from the garage, about 24° from straight up, to the west).
export function makeObservatory() {

	const model = new Group();
	model.name = 'moon-base-observatory';
	const white = new MeshStandardMaterial( { color: 0xf2f3f5, roughness: 0.6, metalness: 0.1 } );
	model.add( cylinder( 6, 6.3, 5, white, 36 ).translateY( 2.5 ) );
	model.add( cylinder( 6.4, 6.4, 0.4, dark(), 36 ).translateY( 5.1 ) );
	const dome = new Mesh( new SphereGeometry( 6, 36, 14, 0.35, Math.PI * 2 - 0.7, 0, Math.PI / 2 ), new MeshStandardMaterial( { color: 0xdfe3e8, roughness: 0.35, metalness: 0.6, side: DoubleSide } ) );
	dome.position.y = 5.3;
	// The slit faces west (+x here), where the Earth hangs.
	dome.rotation.y = - Math.PI / 2;
	model.add( dome );
	const scope = new Group();
	scope.position.set( 0, 6.5, 0 );
	scope.rotation.z = 24 * RAD;
	scope.add( cylinder( 0.9, 0.7, 7, dark(), 20 ).translateY( 2.6 ) );
	scope.add( cylinder( 0.95, 0.95, 0.4, new MeshStandardMaterial( { color: 0xffd23f, roughness: 0.4, metalness: 0.7 } ), 20 ).translateY( 6 ) );
	model.add( scope );
	model.add( box( 1.6, 2.4, 0.2, dark(), 0, 1.2, - 6.15 ) );
	dress( model, 'observatory', { body: [ 'observatory' ] } );
	return { model, walls: ringWalls( 6.2, 3, 12 ) };

}

// The ice refinery: a melt tank, two towers (water and rocket fuel) and pipes, steaming lights.
export function makeRefinery() {

	const model = new Group();
	model.name = 'moon-base-refinery';
	const white = new MeshStandardMaterial( { color: 0xe9ebee, roughness: 0.5, metalness: 0.3 } );
	const orange = new MeshStandardMaterial( { color: 0xf07a1a, roughness: 0.55, metalness: 0.25 } );
	model.add( box( 14, 0.5, 10, dark(), 0, 0.25, 0 ) );
	model.add( box( 6, 4, 6, white, - 3, 2.5, 0 ) );
	model.add( box( 6.2, 0.4, 6.2, orange, - 3, 4.7, 0 ) );
	const water = new MeshStandardMaterial( { color: 0x7fd8ff, emissive: 0x1a6a9a, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.3 } );
	const fuel = new MeshStandardMaterial( { color: 0xffb347, emissive: 0x8a4a00, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.3 } );
	for ( const [ x, z, h, m ] of [ [ 3.5, - 2.5, 9, water ], [ 3.5, 2.5, 11, fuel ] ] ) {

		model.add( cylinder( 1.6, 1.6, h, m, 20 ).translateX( x ).translateY( h / 2 + 0.5 ).translateZ( z ) );
		model.add( cylinder( 1.7, 1.7, 0.3, metal(), 20 ).translateX( x ).translateY( h + 0.6 ).translateZ( z ) );
		model.add( strut( [ 0, 3.5, z * 0.4 ], [ x - 1.5, 3.5, z ], 0.25, metal() ) );
		const lamp = new Mesh( new SphereGeometry( 0.3, 8, 6 ), new MeshBasicMaterial( { color: 0xff3a3a } ) );
		lamp.position.set( x, h + 1, z );
		model.add( lamp );

	}

	// The hopper the ice is tipped into.
	model.add( new Mesh( new CylinderGeometry( 2.4, 0.8, 2.5, 4 ), orange ).translateX( - 3 ).translateY( 6.2 ) );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 6, 3, 6, hidden, - 3, 1.5, 0 ) );
	dress( model, 'refinery', { body: [ 'refinery' ] } );
	return { model, walls };

}

// The gold statue: the ride's own model, gold all over, three times its size on a plinth.
export function makeStatue( ride ) {

	const model = new Group();
	model.name = 'moon-base-statue';
	const stone = new MeshStandardMaterial( { color: 0x3a3e46, roughness: 0.7, metalness: 0.2 } );
	model.add( box( 9, 2, 9, stone, 0, 1, 0 ) );
	model.add( box( 9.6, 0.3, 9.6, new MeshStandardMaterial( { color: 0xffc83a, roughness: 0.3, metalness: 0.9 } ), 0, 2.15, 0 ) );
	const gold = new MeshStandardMaterial( { color: 0xffc83a, roughness: 0.22, metalness: 1, emissive: 0x3a2400 } );
	const statue = ride.clone( true );
	statue.position.set( 0, 0, 0 );
	statue.quaternion.identity();
	statue.scale.setScalar( 1 );
	statue.traverse( child => {

		child.userData = { ...child.userData, shared: true };
		if ( child.name === 'moon-base-car-tank' || child.isSprite || child.isLight || child.isPoints ) child.visible = false;
		if ( child.isMesh ) {

			child.material = gold;
			child.castShadow = false;

		}

	} );
	// Stood on the plinth, whatever height its middle is at.
	const bounds = new Box3().setFromObject( statue );
	const holder = new Group();
	holder.add( statue );
	statue.position.y = - bounds.min.y;
	const size = bounds.getSize( new Vector3() );
	holder.scale.setScalar( Math.min( 4, 8 / Math.max( size.x, size.z, 0.1 ) ) );
	holder.position.y = 2.3;
	// Angled to the pad, a three-quarter view.
	holder.rotation.y = 0.6;
	model.add( holder );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 9, 2, 9, hidden, 0, 1, 0 ) );
	return { model, walls };

}

// Tanks of ice for the car's roof (1 or 2), strapped on.
export function makeCarTanks( n ) {

	const group = new Group();
	group.name = 'moon-base-car-tank';
	const ice = new MeshStandardMaterial( { color: 0xbfeaff, emissive: 0x2a7fa8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.1 } );
	const strap = new MeshStandardMaterial( { color: 0xf07a1a, roughness: 0.6 } );
	for ( let i = 0; i < n; i ++ ) {

		const x = ( i - ( n - 1 ) / 2 ) * 0.95;
		const tank = cylinder( 0.42, 0.42, 1.7, ice, 16 );
		tank.rotation.x = Math.PI / 2;
		tank.position.set( x, 0.42, 0 );
		group.add( tank );
		for ( const z of [ - 0.5, 0.5 ] ) group.add( box( 0.9, 0.9, 0.08, strap, x, 0.42, z ) );

	}

	return group;

}

// --- The base grows (since 2026-12-11): the Colony's and the Settlement's builds. ---

const lit = () => new MeshBasicMaterial( { color: 0xffd98a } );
const unlit = () => new MeshBasicMaterial( { color: 0x34404f } );
const white = () => new MeshStandardMaterial( { color: 0xeef0f3, roughness: 0.5, metalness: 0.25 } );
const orangePaint = () => new MeshStandardMaterial( { color: 0xf07a1a, roughness: 0.55, metalness: 0.25 } );
// A steady pattern of lit windows (the same every time it's built).
const litAt = i => ( i * 7 + 3 ) % 10 < 7;

// The habitat block: three living modules stacked on their sides, windows lit, a mast and a dish.
export function makeHabitat() {

	const model = new Group();
	model.name = 'moon-base-habitat';
	const shell = white(), band = orangePaint(), steel = metal(), on = lit(), off = unlit();
	[ [ 4, 26 ], [ 12, 20 ], [ 20, 14 ] ].forEach( ( [ y, long ], n ) => {

		const hab = cylinder( 4, 4, long, shell, 28 );
		hab.rotation.z = Math.PI / 2;
		hab.position.y = y;
		model.add( hab );
		for ( const end of [ - 1, 1 ] ) {

			const ring = cylinder( 4.3, 4.3, 0.6, band, 28 );
			ring.rotation.z = Math.PI / 2;
			ring.position.set( end * ( long / 2 - 0.3 ), y, 0 );
			model.add( ring );

		}

		for ( let i = 0; i < long / 3 - 1; i ++ ) for ( const side of [ - 1, 1 ] ) model.add( box( 1.2, 0.9, 0.2, litAt( i + n * 5 + ( side > 0 ? 2 : 0 ) ) ? on : off, - long / 2 + 2.5 + i * 3, y + 0.6, side * 3.95 ) );

	} );
	for ( const x of [ - 9, 9 ] ) for ( const z of [ - 3, 3 ] ) model.add( strut( [ x, 0, z ], [ x * 0.6, 20, z * 0.5 ], 0.5, steel ) );
	model.add( cylinder( 2.2, 2.2, 24, steel, 12 ).translateX( 15 ).translateY( 12 ) );
	const dish = new Mesh( new SphereGeometry( 4, 20, 8, 0, Math.PI * 2, 0, 0.9 ), new MeshStandardMaterial( { color: 0xf2f3f5, roughness: 0.4, side: DoubleSide } ) );
	dish.position.set( 15, 27, 0 );
	dish.rotation.x = - 0.9;
	model.add( dish );
	const lamp = new Mesh( new SphereGeometry( 0.4, 10, 8 ), new MeshBasicMaterial( { color: 0xff3a3a } ) );
	lamp.position.set( 15, 24.6, 0 );
	model.add( lamp );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 27, 3, 9, hidden, 0, 1.5, 0 ), box( 5, 3, 5, hidden, 15, 1.5, 0 ) );
	dress( model, 'habitat', { body: [ 'habitat' ], keep: [ lamp ] } );
	return { model, walls, blink: lamp };

}

// The robo-hauler: a six-wheeled robot truck with two ice tanks, parked in its lit bay.
export function makeHauler() {

	const model = new Group();
	model.name = 'moon-base-hauler';
	model.add( cylinder( 9, 9.5, 0.4, new MeshStandardMaterial( { color: 0x55595f, roughness: 0.9 } ), 36 ).translateY( 0.2 ) );
	const stripe = new Mesh( new RingGeometry( 7.6, 8.4, 40 ), new MeshBasicMaterial( { color: 0xffd23f } ) );
	stripe.rotation.x = - Math.PI / 2;
	stripe.position.y = 0.45;
	model.add( stripe );
	const truck = new Group();
	const body = new MeshStandardMaterial( { color: 0xe6e8ec, roughness: 0.5, metalness: 0.3 } );
	const tyre = new MeshStandardMaterial( { color: 0x23262c, roughness: 0.9 } );
	truck.add( box( 3.4, 1, 8.4, dark(), 0, 1.4, 0 ) );
	truck.add( box( 3.2, 2, 2.4, body, 0, 2.9, - 3 ) );
	truck.add( box( 3, 0.9, 0.15, new MeshBasicMaterial( { color: 0x9ff3ff } ), 0, 3.2, - 4.23 ) );
	for ( const z of [ - 3, 0, 3 ] ) for ( const x of [ - 1.8, 1.8 ] ) {

		const wheel = cylinder( 0.9, 0.9, 0.7, tyre, 16 );
		wheel.rotation.z = Math.PI / 2;
		wheel.position.set( x, 0.95, z );
		truck.add( wheel );

	}

	const ice = new MeshStandardMaterial( { color: 0xbfeaff, emissive: 0x2a7fa8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.1 } );
	for ( const z of [ 0.3, 2.9 ] ) {

		const tank = cylinder( 1.1, 1.1, 2.6, ice, 18 );
		tank.rotation.z = Math.PI / 2;
		tank.position.set( 0, 3, z );
		truck.add( tank );

	}

	const lamp = new Mesh( new SphereGeometry( 0.3, 10, 8 ), new MeshBasicMaterial( { color: 0xffa21a } ) );
	lamp.position.set( 0, 4.05, - 3 );
	truck.add( lamp );
	model.add( truck );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 3.6, 3, 8.6, hidden, 0, 1.5, 0 ) );
	// Parked, it sways gently on its springs.
	const animate = ( dt, t ) => {

		truck.position.y = Math.sin( t * 1.3 ) * 0.04;

	};
	dress( model, 'hauler', { body: [ 'hauler_bay' ], swaps: [ [ truck, 'hauler_truck' ] ], keep: [ lamp ] } );
	return { model, walls, meterAt: 8, blink: lamp, animate };

}

// The landing pad: a round pad with a gold H and lights round its edge, and a lander parked on it.
export function makeLanderPad() {

	const model = new Group();
	model.name = 'moon-base-lander';
	model.add( cylinder( 20, 21, 0.6, new MeshStandardMaterial( { color: 0x55595f, roughness: 0.9 } ), 48 ).translateY( 0.3 ) );
	const gold = new MeshBasicMaterial( { color: 0xffd23f } );
	const ring = new Mesh( new RingGeometry( 14, 15.5, 48 ), gold );
	ring.rotation.x = - Math.PI / 2;
	ring.position.y = 0.66;
	model.add( ring );
	model.add( box( 2, 0.1, 10, gold, - 3.5, 0.66, 9 ), box( 2, 0.1, 10, gold, 3.5, 0.66, 9 ), box( 5, 0.1, 2, gold, 0, 0.66, 9 ) );
	const lights = [];
	for ( let i = 0; i < 16; i ++ ) {

		const a = i / 16 * Math.PI * 2;
		const light = new Mesh( new SphereGeometry( 0.35, 8, 6 ), new MeshBasicMaterial( { color: i % 2 ? 0x5dff7a : 0xff3a3a } ) );
		light.position.set( Math.cos( a ) * 19.5, 0.9, Math.sin( a ) * 19.5 );
		model.add( light );
		lights.push( light );

	}

	const lander = new Group();
	const foil = new MeshStandardMaterial( { color: 0xd8a838, metalness: 0.9, roughness: 0.3, emissive: 0x2a1800 } );
	const steel = metal();
	lander.add( cylinder( 3.2, 3.2, 3, foil, 8 ).translateY( 4.5 ) );
	lander.add( box( 4.5, 3.5, 4, white(), 0, 7.7, 0 ) );
	lander.add( box( 1.2, 0.8, 0.2, new MeshBasicMaterial( { color: 0x9ff3ff } ), 0, 8.2, 2.05 ) );
	lander.add( new Mesh( new ConeGeometry( 1.4, 2, 14, 1, true ), dark() ).translateY( 2.2 ) );
	for ( let i = 0; i < 4; i ++ ) {

		const a = i / 4 * Math.PI * 2 + Math.PI / 4;
		const foot = [ Math.cos( a ) * 6, 0.9, Math.sin( a ) * 6 ];
		lander.add( strut( [ Math.cos( a ) * 2.6, 4.5, Math.sin( a ) * 2.6 ], foot, 0.2, steel ) );
		lander.add( cylinder( 0.8, 0.8, 0.2, steel, 12 ).translateX( foot[ 0 ] ).translateY( 0.75 ).translateZ( foot[ 2 ] ) );

	}

	lander.position.z = - 5;
	model.add( lander );
	// The edge lights chase round.
	const animate = ( dt, t ) => {

		const at = Math.floor( t * 8 ) % lights.length;
		lights.forEach( ( light, i ) => light.visible = ( i - at + lights.length ) % lights.length > 2 );

	};
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 8, 3, 8, hidden, 0, 1.5, - 5 ) );
	dress( model, 'lander', { body: [ 'lander_pad' ], swaps: [ [ lander, 'lander' ] ], keep: lights } );
	return { model, walls, animate };

}

// The mass driver: a 170 m launch rail rising on pylons, glowing coils along it, and a loader with
// ice canisters at its foot. Every LAUNCH_EVERY s a canister races up the rail and off the Moon.
const LAUNCH_EVERY = 14;
export function makeMassDriver() {

	const model = new Group();
	model.name = 'moon-base-mass-driver';
	const L = 170, rise = 0.24, steel = metal();
	const coil = new MeshBasicMaterial( { color: 0x6fd8ff } );
	const coils = [];
	for ( let i = 0; i <= 17; i ++ ) {

		const z = - i * 10, y = 3 + i * 10 * rise;
		model.add( strut( [ - 3, 0, z ], [ - 1.5, y, z ], 0.5, steel ), strut( [ 3, 0, z ], [ 1.5, y, z ], 0.5, steel ) );
		const ring = new Mesh( new TorusGeometry( 2.6, 0.35, 8, 20 ), i % 2 ? coil : steel );
		ring.position.set( 0, y + 2, z );
		ring.rotation.x = - Math.atan( rise );
		model.add( ring );
		if ( i % 2 ) coils.push( ring );

	}

	model.add( strut( [ 0, 3, 0 ], [ 0, 3 + L * rise, - L ], 0.6, dark() ) );
	model.add( strut( [ - 1.4, 3.6, 0 ], [ - 1.4, 3.6 + L * rise, - L ], 0.25, steel ), strut( [ 1.4, 3.6, 0 ], [ 1.4, 3.6 + L * rise, - L ], 0.25, steel ) );
	model.add( box( 14, 8, 12, white(), 0, 4, 8 ), box( 14.4, 1, 12.4, orangePaint(), 0, 8.4, 8 ) );
	const ice = new MeshStandardMaterial( { color: 0xbfeaff, emissive: 0x2a7fa8, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.1 } );
	for ( let i = 0; i < 4; i ++ ) {

		const can = cylinder( 1, 1, 3, ice, 14 );
		can.rotation.x = Math.PI / 2;
		can.position.set( - 4.5 + i * 3, 1, 17 );
		model.add( can );

	}

	// The canister in flight, and its glow.
	const shot = new Group();
	const can = cylinder( 1, 1, 3, new MeshBasicMaterial( { color: 0xdff6ff } ), 14 );
	can.rotation.x = Math.PI / 2;
	const trail = new Mesh( new ConeGeometry( 1, 24, 10, 1, true ), new MeshBasicMaterial( { color: 0x6fd8ff, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false } ) );
	trail.rotation.x = - Math.PI / 2;
	trail.position.z = 13;
	shot.add( can, trail );
	shot.rotation.x = Math.atan( rise );
	shot.visible = false;
	model.add( shot );
	const animate = ( dt, t ) => {

		// Up the rail in 1.2 s, then on up and away for 4 s more.
		const s = t % LAUNCH_EVERY;
		shot.visible = s < 5.2;
		const along = s < 1.2 ? ( s / 1.2 ) ** 2 * L : L + ( s - 1.2 ) * 300;
		shot.position.set( 0, 5 + along * rise, - along );
		for ( const ring of coils ) ring.material.color.setHex( s < 1.2 ? 0xd8f6ff : 0x6fd8ff );

	};
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 14, 3, 12, hidden, 0, 1.5, 8 ) );
	dress( model, 'mass-driver', { body: [ 'mass_driver' ], keep: [ ...coils, shot ] } );
	return { model, walls, animate };

}

// The road to East crater: a paved strip on the ground from in front of the garage to the drill, with
// lamps along it. Built in the frame of its start (`spot`, heading 0: +x east, -z north), each point
// on the ground under it and the Moon's curve allowed for.
export function makeRoad( body, spot ) {

	const model = new Group();
	model.name = 'moon-base-road';
	const h0 = body.heightAt( spot.lat, spot.lon ) ?? 0;
	const [ e0, n0 ] = offsetOf( spot );
	const [ e1, n1 ] = offsetOf( CRATERS.near );
	const length = Math.hypot( e1 - e0, n1 - n0 ) - ROAD_SHORT;
	const ux = ( e1 - e0 ) / ( length + ROAD_SHORT ), uy = ( n1 - n0 ) / ( length + ROAD_SHORT );
	const ground = ( east, north ) => {

		const lat = spot.lat + north / MOON_RADIUS / RAD, lon = spot.lon + east / MOON_RADIUS / RAD / Math.cos( spot.lat * RAD );
		return ( body.heightAt( lat, lon ) ?? h0 ) - h0 - ( east * east + north * north ) / ( 2 * MOON_RADIUS );

	};
	const points = [], index = [];
	const steps = Math.ceil( length / 6 );
	for ( let i = 0; i <= steps; i ++ ) {

		const along = i / steps * length;
		for ( const side of [ - 1, 1 ] ) {

			const east = ux * along + uy * side * ROAD_WIDE / 2, north = uy * along - ux * side * ROAD_WIDE / 2;
			points.push( east, ground( east, north ) + 0.15, - north );

		}

		if ( i < steps ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	model.add( new Mesh( geometry, new MeshStandardMaterial( { color: 0x4a4d53, roughness: 0.95, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2 } ) ) );
	const pole = metal(), bulb = new MeshBasicMaterial( { color: 0xffe9a8 } );
	for ( let along = 20, n = 0; along < length; along += 60, n ++ ) {

		const side = n % 2 ? 1 : - 1;
		const east = ux * along + uy * side * ( ROAD_WIDE / 2 + 1.2 ), north = uy * along - ux * side * ( ROAD_WIDE / 2 + 1.2 );
		const y = ground( east, north );
		model.add( cylinder( 0.15, 0.2, 6, pole, 6 ).translateX( east ).translateY( y + 3 ).translateZ( - north ) );
		model.add( new Mesh( new SphereGeometry( 0.5, 8, 6 ), bulb ).translateX( east ).translateY( y + 6.2 ).translateZ( - north ) );

	}

	return { model };

}

// --- City and Spaceport (since 2026-12-11), and the base's dressing. ---

// The dome city: a 120 m glass dome on a ring wall, over a park and towers with lit windows, a light
// on a mast at the top. The towers are solid; the glass isn't, so you can drive in under it.
export function makeDomeCity() {

	const model = new Group();
	model.name = 'moon-base-dome-city';
	const R = 60;
	model.add( cylinder( R + 1, R + 2, 2, dark(), 64 ).translateY( 1 ) );
	const park = new Mesh( new CircleGeometry( R * 0.95, 64 ), new MeshStandardMaterial( { color: 0x2f8a3a, roughness: 0.9 } ) );
	park.rotation.x = - Math.PI / 2;
	park.position.y = 0.4;
	model.add( park );
	const dome = new Mesh( new SphereGeometry( R, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2 ), glass() );
	dome.position.y = 2;
	model.add( dome );
	const ribs = new MeshStandardMaterial( { color: 0xdfe3e8, roughness: 0.35, metalness: 0.7 } );
	for ( let i = 0; i < 12; i ++ ) {

		const rib = new Mesh( new TorusGeometry( R, 0.4, 6, 48, Math.PI ), ribs );
		rib.rotation.y = i / 12 * Math.PI;
		rib.position.y = 2;
		model.add( rib );

	}

	const on = lit(), off = unlit();
	const shell = [ new MeshStandardMaterial( { color: 0xeef0f3, roughness: 0.5, emissive: 0x30343a } ), new MeshStandardMaterial( { color: 0xb9c4d4, roughness: 0.4, metalness: 0.4, emissive: 0x262c36 } ) ];
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	// The towers: a fixed layout (the same city every time), tallest in the middle, a ring road clear.
	let seed = 7;
	const next = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let i = 0; i < 26; i ++ ) {

		const a = next() * Math.PI * 2, r = 8 + next() * R * 0.6;
		const h = 8 + next() * Math.min( 38, ( R - r ) * 0.9 ), w = 5 + next() * 4;
		const x = Math.cos( a ) * r, z = Math.sin( a ) * r;
		model.add( box( w, h, w, shell[ i % 3 ? 0 : 1 ], x, 2 + h / 2, z ) );
		const rows = Math.max( 2, Math.round( h / 3 ) );
		for ( let side = 0; side < 4; side ++ ) {

			const face = new Group();
			face.position.set( x, 2 + h / 2, z );
			face.rotation.y = side * Math.PI / 2;
			for ( let row = 0; row < rows; row ++ ) for ( let col = 0; col < 3; col ++ ) face.add( box( w / 3 * 0.55, h / rows * 0.45, 0.2, litAt( i + row * 3 + col + side ) ? on : off, - w / 2 + ( col + 0.5 ) * w / 3, - h / 2 + ( row + 0.5 ) * h / rows, w / 2 + 0.1 ) );
			model.add( face );

		}

		walls.add( box( w, 3, w, hidden, x, 1.5, z ) );

	}

	model.add( cylinder( 1.5, 2.5, 52, white(), 16 ).translateY( 28 ) );
	const crown = new Mesh( new SphereGeometry( 4, 20, 12 ), new MeshBasicMaterial( { color: 0xffe9a8 } ) );
	crown.position.y = 54;
	model.add( crown );
	walls.add( box( 5, 3, 5, hidden, 0, 1.5, 0 ) );
	const animate = ( dt, t ) => {

		crown.scale.setScalar( 1 + Math.sin( t * 1.5 ) * 0.08 );

	};
	dress( model, 'dome-city', { body: [ 'dome_city' ], keep: [ crown ] } );
	return { model, walls, animate };

}

// The trade port: a dock with two gantry cranes over stacks of containers, loading a cargo ship for
// Earth on its pad. The cranes' trolleys run to and fro.
export function makeTradePort() {

	const model = new Group();
	model.name = 'moon-base-trade-port';
	const concrete = new MeshStandardMaterial( { color: 0x6b6f76, roughness: 0.95 } );
	model.add( box( 50, 1, 30, concrete, 0, 0.5, 0 ) );
	const colours = [ 0xd8432e, 0x2e7dd8, 0xf2c230, 0x3fae4a, 0xeef0f3, 0xf07a1a ];
	const paints = colours.map( color => new MeshStandardMaterial( { color, roughness: 0.6, metalness: 0.2 } ) );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	let n = 0;
	for ( const x of [ - 18, - 11, - 4 ] ) for ( const z of [ - 9, - 3, 3, 9 ] ) {

		const high = 1 + ( ( n * 5 ) % 3 );
		for ( let k = 0; k < high; k ++ ) model.add( box( 6, 2.5, 2.4, paints[ ( n + k * 2 ) % paints.length ], x, 2.25 + k * 2.6, z ) );
		n ++;

	}

	walls.add( box( 21, 3, 22, hidden, - 11, 1.5, 0 ) );
	// The cranes.
	const orange = orangePaint(), steel = metal();
	const trolleys = [];
	for ( const z of [ - 12, 12 ] ) {

		for ( const x of [ - 22, 8 ] ) model.add( box( 1.2, 18, 1.2, orange, x, 10, z ) );
		model.add( box( 32, 1.6, 1.6, orange, - 7, 19, z ) );
		const trolley = new Group();
		trolley.add( box( 3, 1.4, 2.4, steel, 0, 0, 0 ), box( 0.15, 8, 0.15, dark(), 0, - 4.6, 0 ), box( 6, 2.4, 2.4, paints[ z > 0 ? 1 : 0 ], 0, - 9.6, 0 ) );
		trolley.position.set( 0, 17.6, z );
		model.add( trolley );
		trolleys.push( trolley );

	}

	// The ship, on its pad at the dock's end.
	const pad = cylinder( 9, 9.5, 0.6, concrete, 32 );
	pad.position.set( 19, 1.3, 0 );
	model.add( pad );
	const ship = new Group();
	ship.add( cylinder( 3.2, 4, 12, white(), 20 ).translateY( 8 ), new Mesh( new ConeGeometry( 3.2, 5, 20 ), white() ).translateY( 16.5 ), box( 2.6, 2.6, 0.3, paints[ 2 ], 0, 9, 3.9 ) );
	for ( let i = 0; i < 3; i ++ ) ship.add( strut( [ Math.cos( i * 2.1 ) * 3.5, 4, Math.sin( i * 2.1 ) * 3.5 ], [ Math.cos( i * 2.1 ) * 6.5, 0, Math.sin( i * 2.1 ) * 6.5 ], 0.3, steel ) );
	ship.position.set( 19, 1.6, 0 );
	model.add( ship );
	walls.add( box( 9, 3, 9, hidden, 19, 1.5, 0 ) );
	const animate = ( dt, t ) => {

		trolleys.forEach( ( trolley, i ) => trolley.position.x = - 7 + Math.sin( t * 0.35 + i * 2 ) * 12 );

	};
	dress( model, 'trade-port', { body: [ 'trade_port' ], swaps: [ [ trolleys[ 0 ], 'trolley_red' ], [ trolleys[ 1 ], 'trolley_blue' ] ] } );
	return { model, walls, animate };

}

// The launch tower and its Moon rocket. Every LAUNCH_CYCLE s it blasts off: engines light, it climbs
// away out of sight, and later comes back down on its flame and lands.
const LAUNCH_CYCLE = 150;
export function makeLaunchTower() {

	const model = new Group();
	model.name = 'moon-base-launch';
	const concrete = new MeshStandardMaterial( { color: 0x55595f, roughness: 0.9 } );
	model.add( box( 40, 3, 40, concrete, 0, 1.5, 0 ), box( 10, 3.2, 30, dark(), 0, 1.6, 10 ) );
	const orange = orangePaint(), steel = metal();
	const H = 80;
	for ( const [ x, z ] of [ [ 10, - 5 ], [ 18, - 5 ], [ 10, 3 ], [ 18, 3 ] ] ) model.add( strut( [ x, 3, z ], [ x, H, z ], 0.5, orange ) );
	for ( let y = 6; y < H; y += 6 ) for ( const [ a, b ] of [ [ [ 10, - 5 ], [ 18, 3 ] ], [ [ 18, - 5 ], [ 10, 3 ] ] ] ) model.add( strut( [ a[ 0 ], y, a[ 1 ] ], [ b[ 0 ], y + 6, b[ 1 ] ], 0.25, orange ) );
	const arms = [ 30, 55, 72 ].map( y => {

		const arm = box( 8, 1, 3, steel, 6, y, - 1 );
		model.add( arm );
		return arm;

	} );
	const lamp = new Mesh( new SphereGeometry( 0.6, 10, 8 ), new MeshBasicMaterial( { color: 0xff3a3a } ) );
	lamp.position.set( 14, H + 1, - 1 );
	model.add( lamp );
	const rocket = new Group();
	const shell = white(), band = dark();
	rocket.add( cylinder( 3.5, 3.5, 58, shell, 24 ).translateY( 29 ), new Mesh( new ConeGeometry( 3.5, 12, 24 ), shell ).translateY( 64 ) );
	for ( const y of [ 12, 38 ] ) rocket.add( cylinder( 3.55, 3.55, 1.2, band, 24 ).translateY( y ) );
	for ( let i = 0; i < 4; i ++ ) {

		const fin = new Group();
		fin.rotation.y = i * Math.PI / 2;
		fin.add( box( 0.4, 8, 5, band, 0, 5, 5 ) );
		rocket.add( fin );

	}

	rocket.add( new Mesh( new ConeGeometry( 2.6, 3, 16, 1, true ), band ).translateY( - 1 ) );
	const flame = new Mesh( new ConeGeometry( 2.4, 22, 16, 1, true ), new MeshBasicMaterial( { color: 0xffb347, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false } ) );
	flame.rotation.x = Math.PI;
	flame.position.y = - 13;
	const glow = new Mesh( new SphereGeometry( 4, 16, 10 ), new MeshBasicMaterial( { color: 0xfff0c0, transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false } ) );
	glow.position.y = - 3;
	rocket.add( flame, glow );
	rocket.position.y = 4;
	model.add( rocket );
	// Smoke on the pad while the engines burn.
	const smoke = new Mesh( new SphereGeometry( 1, 16, 10 ), new MeshStandardMaterial( { color: 0xd8d8d8, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false } ) );
	smoke.position.y = 4;
	model.add( smoke );
	const hidden = new MeshBasicMaterial( { visible: false } );
	const walls = new Group();
	walls.add( box( 40, 3, 40, hidden, 0, 1.5, 0 ) );
	const animate = ( dt, t ) => {

		const s = t % LAUNCH_CYCLE;
		// 0-6 s engines light; 6-36 s it climbs (out of sight); 100-124 s it comes down; then it rests.
		let up = 0, burn = 0;
		if ( s < 6 ) burn = s / 6;
		else if ( s < 36 ) {

			burn = 1;
			up = ( ( s - 6 ) / 30 ) ** 2.2 * 4000;

		} else if ( s < 100 ) up = 4000;
		else if ( s < 124 ) {

			burn = 0.8;
			up = ( 1 - ( s - 100 ) / 24 ) ** 2 * 4000;

		}

		rocket.position.y = 4 + up;
		rocket.visible = up < 3900;
		flame.visible = glow.visible = burn > 0;
		flame.scale.set( 1, 0.6 + burn * 0.6 + Math.sin( t * 40 ) * 0.08, 1 );
		const puff = burn > 0 && up < 200 ? 6 + burn * 14 : 0;
		smoke.visible = puff > 0;
		smoke.scale.set( puff * 1.6, puff * 0.5, puff * 1.6 );
		for ( const arm of arms ) arm.position.x = s < 40 || s > 124 ? 6 : 2;
		lamp.visible = Math.sin( t * 4 ) > 0;

	};
	dress( model, 'launch', { body: [ 'launch_pad' ], swaps: [ [ rocket, 'rocket' ] ], keep: [ ...arms, lamp, smoke, flame, glow ] } );
	return { model, walls, animate };

}

// The base's dressing, which grows with its level (Tom, 2026-12-11: the base gets bigger and cooler):
// from Colony a ring of lamps round the base, from Settlement green flags on it, from City a wider
// ring and searchlights sweeping the sky, at Spaceport gold searchlights too and fireworks. Each piece
// is on the ground under it (placed: true).
export function makeDressing( body, level ) {

	const model = new Group();
	model.name = 'moon-base-dressing';
	const [ cx, cz, r ] = level >= 4 ? [ 20, - 170, 260 ] : [ 0, - 90, 140 ];
	const put = ( piece, east, north, heading = 0 ) => {

		placeOn( body, piece, HOME.lat + north / MOON_RADIUS / RAD, HOME.lon + east / MOON_RADIUS / RAD / Math.cos( HOME.lat * RAD ), heading, - 0.1 );
		model.add( piece );

	};
	const pole = metal(), bulb = new MeshBasicMaterial( { color: 0xffe9a8 } );
	const flagCloth = new MeshStandardMaterial( { color: GREEN, emissive: 0x1a6a2a, side: DoubleSide, roughness: 0.8 } );
	const count = Math.round( Math.PI * 2 * r / 36 );
	for ( let i = 0; i < count; i ++ ) {

		const a = i / count * Math.PI * 2;
		const piece = new Group();
		const flag = level >= 3 && i % 4 === 2;
		piece.add( cylinder( 0.15, 0.22, flag ? 10 : 6, pole, 6 ).translateY( flag ? 5 : 3 ) );
		if ( flag ) piece.add( new Mesh( new PlaneGeometry( 3.2, 1.9 ), flagCloth ).translateX( 1.7 ).translateY( 9 ) );
		else piece.add( new Mesh( new SphereGeometry( 0.55, 8, 6 ), bulb ).translateY( 6.3 ) );
		put( piece, cx + Math.sin( a ) * r, cz + Math.cos( a ) * r, a / RAD );

	}

	const lights = [];
	if ( level >= 4 ) {

		const beams = level >= 5 ? [ 0x9fdcff, 0x9fdcff, 0x9fdcff, 0x9fdcff, 0xffd23f, 0xffd23f ] : [ 0x9fdcff, 0x9fdcff, 0x9fdcff, 0x9fdcff ];
		beams.forEach( ( color, i ) => {

			const a = i / beams.length * Math.PI * 2 + 0.4;
			const piece = new Group();
			piece.add( cylinder( 1.4, 1.8, 2, dark(), 12 ).translateY( 1 ) );
			const swing = new Group();
			swing.position.y = 2;
			const cone = new Mesh( new ConeGeometry( 30, 900, 20, 1, true ), new MeshBasicMaterial( { color, transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, side: DoubleSide } ) );
			cone.position.y = 450;
			cone.rotation.x = Math.PI;
			swing.add( cone );
			piece.add( swing );
			put( piece, cx + Math.sin( a ) * ( r - 20 ), cz + Math.cos( a ) * ( r - 20 ) );
			lights.push( { swing, phase: i * 1.3 } );

		} );

	}

	// Fireworks over the base (Spaceport): a burst every few seconds, somewhere new each time.
	const bursts = [];
	if ( level >= 5 ) for ( let k = 0; k < 2; k ++ ) {

		const burst = new Group();
		const spark = new SphereGeometry( 1.4, 6, 4 );
		const colour = new MeshBasicMaterial( { color: k ? 0xffd23f : GREEN, transparent: true, blending: AdditiveBlending, depthWrite: false } );
		for ( let i = 0; i < 24; i ++ ) {

			const one = new Mesh( spark, colour );
			const a = i / 24 * Math.PI * 2, b = ( i % 6 ) / 6 * Math.PI - Math.PI / 2;
			one.userData.dir = new Vector3( Math.cos( a ) * Math.cos( b ), Math.sin( b ), Math.sin( a ) * Math.cos( b ) );
			burst.add( one );

		}

		const holder = new Group();
		holder.add( burst );
		put( holder, cx, cz );
		bursts.push( { burst, colour, phase: k * 3.5 } );

	}

	const animate = ( dt, t ) => {

		for ( const { swing, phase } of lights ) {

			swing.rotation.z = Math.sin( t * 0.4 + phase ) * 0.45;
			swing.rotation.x = Math.cos( t * 0.3 + phase ) * 0.35;

		}

		for ( const { burst, colour, phase } of bursts ) {

			const s = ( t + phase ) % 7;
			const n = Math.floor( ( t + phase ) / 7 );
			burst.visible = s < 2.2;
			if ( ! burst.visible ) continue;
			burst.position.set( Math.sin( n * 2.4 ) * r * 0.5, 160 + ( n % 3 ) * 40, Math.cos( n * 1.7 ) * r * 0.5 );
			for ( const one of burst.children ) one.position.copy( one.userData.dir ).multiplyScalar( s * 28 );
			colour.opacity = Math.max( 0, 1 - s / 2.2 );

		}

	};
	return { model, animate, placed: true };

}

// Whether a place is under something built on the base (main.js keeps boulders off it): the base's
// middle, and each big build that `has` (a Set of ids) owns.
const FOOTPRINT = { 'base-dome-city': 70, 'base-trade-port': 40, 'base-launch': 35, 'base-habitat': 22, 'base-lander': 24, 'base-hauler': 14 };
export function onBase( lat, lon, has, margin = 0 ) {

	const [ x, y ] = offsetOf( { lat, lon } );
	for ( const [ id, size ] of Object.entries( FOOTPRINT ) ) {

		if ( ! has.has( id ) ) continue;
		const { east, north } = SPOTS[ id ];
		if ( Math.hypot( x - east, y - north ) < size + margin ) return true;

	}

	// The mass driver's rail runs 170 m east of its loader.
	if ( has.has( 'base-mass-driver' ) ) {

		const { east, north } = SPOTS[ 'base-mass-driver' ];
		if ( x > east - 15 - margin && x < east + 180 + margin && Math.abs( y - north ) < 10 + margin ) return true;

	}

	return false;

}

// A Mk upgrade's extras round a building (base-rules.js's MKS; Tom, 2026-12-17): fitted to the
// building's own footprint, each Mk adding to the last, so an upgrade shows from the road.
// Mk II: spare tanks at its side. Mk III: a radio mast with a blinking light. Mk IV: floodlights at
// its corners. Mk V: a gold band round it and a gold star on the mast.
const gold = () => new MeshStandardMaterial( { color: 0xffc83d, roughness: 0.28, metalness: 0.9, emissive: 0x3a2600 } );
export function makeMkKit( model, mk, drill = false ) {

	const kit = new Group();
	kit.name = `mk-${ mk }`;
	const size = new Box3().setFromObject( model );
	const x0 = size.min.x, x1 = size.max.x, z0 = size.min.z, z1 = size.max.z;
	const top = Math.max( 4, size.max.y );
	// Big buildings get big extras: 1x round a 12 m one, up to 2.5x.
	const k = Math.min( 2.5, Math.max( 1, Math.max( x1 - x0, z1 - z0 ) / 12 ) );
	// The side the tanks and mast go on: +x, a few metres out.
	const side = x1 + ( drill ? 2 : 2.5 ) * k;
	const shell = white();
	if ( mk >= 2 ) for ( let i = 0; i < ( mk >= 4 ? 3 : 2 ); i ++ ) {

		const tank = cylinder( 1.1 * k, 1.1 * k, 3.2 * k, shell, 16 );
		tank.position.set( side, 1.6 * k, z0 + ( 2 + i * 2.6 ) * k );
		const cap = new Mesh( new SphereGeometry( 1.1 * k, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2 ), shell );
		cap.position.y = 1.6 * k;
		tank.add( cap );
		const stripe = cylinder( 1.13 * k, 1.13 * k, 0.45 * k, mk >= 5 ? gold() : orangePaint(), 16 );
		stripe.position.y = 0.6 * k;
		tank.add( stripe );
		kit.add( tank );

	}

	if ( mk >= 3 ) {

		const mastH = top + 6;
		const mast = new Group();
		const steel = metal();
		for ( const [ dx, dz ] of [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0, 0.5 ] ] ) mast.add( strut( [ dx * 0.8 * k, 0, dz * 0.8 * k ], [ dx * 0.2, mastH, dz * 0.2 ], 0.09 * k, steel ) );
		const dish = new Mesh( new SphereGeometry( 1.2 * k, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3 ), shell );
		dish.rotation.z = Math.PI / 2.3;
		dish.position.set( 0.3, mastH * 0.7, 0 );
		mast.add( dish );
		const light = new Mesh( new SphereGeometry( 0.35 * k, 10, 8 ), new MeshBasicMaterial( { color: 0xff3b30 } ) );
		light.position.y = mastH + 0.2;
		light.name = 'mk-blink';
		mast.add( light );
		if ( mk >= 5 ) {

			const star = new Mesh( new ConeGeometry( 0.9 * k, 2 * k, 5 ), gold() );
			star.position.y = mastH + 1.4 * k;
			mast.add( star );

		}

		mast.position.set( side, 0, z1 - 1.5 * k );
		kit.add( mast );

	}

	if ( mk >= 4 ) {

		const steel = dark();
		const lamp = lit();
		for ( const [ x, z ] of [ [ x0 - 1.5, z0 - 1.5 ], [ x1 + 1.5, z0 - 1.5 ], [ x0 - 1.5, z1 + 1.5 ], [ x1 + 1.5, z1 + 1.5 ] ] ) {

			const pole = cylinder( 0.12 * k, 0.15 * k, 7 * k, steel, 8 );
			pole.position.set( x, 3.5 * k, z );
			const head = box( 1.4 * k, 0.6 * k, 0.6 * k, lamp, 0, 3.6 * k, 0 );
			pole.add( head );
			kit.add( pole );

		}

	}

	if ( mk >= 5 ) {

		const w = x1 - x0 + 3, d = z1 - z0 + 3, band = gold();
		for ( const [ bw, bd, x, z ] of [ [ w, 0.6, ( x0 + x1 ) / 2, z0 - 1.5 ], [ w, 0.6, ( x0 + x1 ) / 2, z1 + 1.5 ], [ 0.6, d, x0 - 1.5, ( z0 + z1 ) / 2 ], [ 0.6, d, x1 + 1.5, ( z0 + z1 ) / 2 ] ] ) kit.add( box( bw, 0.8, bd, band, x, 0.4, z ) );

	}

	return kit;

}

// A meter over a producer: its icon in a ring that fills as its store does, and under it what's there
// (gold once there's something to collect) or how long till it's full.
function makeMeter( id, mk = 1 ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 384;
	canvas.height = 288;
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthWrite: false, transparent: true } ) );
	sprite.scale.set( 6.4, 4.8, 1 );
	const item = baseItem( id );
	let last = '';
	function show( one ) {

		const drill = isDrill( id );
		const have = one ? Math.floor( one.stock ) : 0;
		const share = one ? Math.min( 1, one.stock / one.hold ) : 0;
		const ready = !! one && ! one.carrying && one.stock >= 1;
		const line = ! one ? '…'
			: one.carrying ? 'On your car: drive it home'
				: ready ? `${ drill ? '🧊' : '🪙' } ${ have }${ share >= 1 ? ' · full' : '' }`
					: `${ timeText( ( drill ? ( 1 - ( one.stock % 1 ) ) : ( 1 - one.stock ) ) / one.rate * 3600000 ) }`;
		const key = `${ line }|${ Math.round( share * 60 ) }|${ ready }`;
		if ( key === last ) return;
		last = key;
		const ctx = canvas.getContext( '2d' );
		ctx.clearRect( 0, 0, 384, 288 );
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.lineCap = 'round';
		const arc = ( width, colour, to = 1 ) => {

			ctx.lineWidth = width;
			ctx.strokeStyle = colour;
			ctx.beginPath();
			ctx.arc( 192, 104, 78, - Math.PI / 2, - Math.PI / 2 + Math.PI * 2 * to );
			ctx.stroke();

		};
		ctx.fillStyle = 'rgba( 8, 16, 30, 0.72 )';
		ctx.beginPath();
		ctx.arc( 192, 104, 78, 0, Math.PI * 2 );
		ctx.fill();
		arc( 16, 'rgba( 255, 255, 255, 0.2 )' );
		if ( share > 0.01 ) arc( 16, ready ? GREEN_CSS : '#ffd23f', share );
		ctx.fillStyle = '#fff';
		ctx.font = '84px system-ui, sans-serif';
		ctx.fillText( item.icon, 192, 110 );
		ctx.font = `800 ${ ready ? 50 : 36 }px system-ui, sans-serif`;
		const wide = Math.min( 372, ctx.measureText( line ).width + 48 );
		ctx.fillStyle = 'rgba( 8, 16, 30, 0.82 )';
		ctx.beginPath();
		ctx.roundRect( 192 - wide / 2, 210, wide, 68, 34 );
		ctx.fill();
		ctx.fillStyle = ready ? '#ffcf3a' : '#d5e2f5';
		ctx.fillText( line, 192, 246, 340 );
		if ( mk > 1 ) {

			ctx.font = '800 28px system-ui, sans-serif';
			ctx.fillStyle = '#ffd23f';
			ctx.fillText( mkName( mk ), 192, 20 );

		}
		texture.needsUpdate = true;

	}

	return { sprite, show };

}
