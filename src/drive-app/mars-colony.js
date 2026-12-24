import { LatheGeometry, Vector2, AdditiveBlending, Box3, BoxGeometry, Color, Sphere, BufferAttribute, BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, EdgesGeometry, Group, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cylinder, strut } from './hardware.js';
import { placeOn } from './world-hardware.js';
import { hornAudio } from './horns.js';
import { engineSoundOn } from './engine-sound.js';
import { loadArt, partOf } from './rides/art.js';
import { takeShadow } from './base-ground.js';
import { createBaseLife } from './base-life.js';
import { colonyGroundUniforms, colonyLayout, createColonyGround } from './colony-ground.js';
import { PAD, baked, chisel, clearOf, createCargoShip, createDust, createShades, padSpot, propsFor, scatterStones, setSun } from './colony-life.js';
import { ORE_TRUCK, bedsOf, timesOf, rockOf, visitorCount, martianNeed, ZONES, BIOMES, COLONY, GRID, HQ, QUARRY, ROCKS, SMASH, cellMiddle, kindOf, levelOf, offsetOf, placeAt, rangeOf, terraStage, DEPOSITS, LIGHT, BEACON_LIGHT, SCOUT_RANGE, litAt, goalKinds, foundDeposit, depositMiddle, DISTRICTS, PLOTS, districtOf, shownPlots, plotAt, storeOf, capOf, reached, farOpen, farShown, planned, eventAt, EXPLORE_RANGE, EVENT_RANGE, SUPPLY_RANGE } from './colony-rules.js';

// A local ride only. The packed truck faces +X, the driver faces -Z.
export const COLONY_TRUCK = {
	...ORE_TRUCK, topSpeed: 108,
	// (The chase camera half as far back again: the truck small in its base, not filling the screen.)
	pull: 1.5,
	item: { id: ORE_TRUCK.id, drive: { topSpeed: 108, accel: 7, brake: 13, reverse: 24 } },
	async build() {

		const art = await loadArt( ORE_TRUCK.id );
		if ( ! art ) throw new Error( 'Hauler unavailable' );
		const truck = art.clone();
		truck.rotation.y = Math.PI / 2;
		const length = new Box3().setFromObject( truck ).getSize( new Vector3() ).z;
		truck.scale.setScalar( 4.6 / length );
		truck.getObjectByName( 'ore' ).name = 'hauler-load';
		const model = new Group();
		model.add( truck );
		return model;

	},
};

// Your Mars colony, drawn (docs/world-drive.md, "Your Mars colony"; colony-rules.js, colony.js): the
// grid on the plain by Jezero, its ice, the lander you came in (the HQ, with its unloading ring) and
// what you've built, each on its own cell; and out on the plain the quarry, its rocks to smash. A
// green beam marks HQ and an orange ground ring marks the quarry.
//
// Smashing: a rock driven into at SMASH m/s or more breaks (onSmash says if it goes on the truck: a
// full truck, and it holds) into chunks that tumble in Mars's gravity; slower, it's solid (each has
// an invisible box the car hits, in `colliders`, as the Moon base's walls are). The ore rides on the
// car's roof (setLoad) till it's driven into the HQ's ring (onUnload).
//
// Like the Moon base, everyone's colony is at the same place and each sees their own.

// Built within NEAR m of the car, let go past FAR; the beams seen from BEAM_NEAR.
const NEAR = 2500;
const FAR = 3200;
const BEAM_NEAR = 8000;
// Build all ore within ROCKS_NEAR m of HQ.
const ROCKS_NEAR = 2700;
// Unloading: in the HQ's ring, slower than SLOW m/s (driven through, not stopped in: 14 until
// 2026-12-23); again once REARM m further off. The button
// shows within OFFER m more.
const SLOW = 55;
const REARM = 20;
const OFFER = 40;
// Smashing: a rock this close (m, past its edge and the car's half-length) along the way the car's
// going within LOOK s.
const CAR_HALF = 2.3;
const LOOK = 0.15;
const GREEN = 0x5dff7a;
const GREEN_CSS = '#5dff7a';
const ORANGE = 0xff8a3d;
const GRAVITY = 3.71;

// bodyOf( id ): a world's body; colony(): colony.js's colonyNow(); gone( id ): whether a rock's down
// (rockGone); load(): ore on the truck; carObject(): the car's pivot (the ore rides on its roof);
// onSmash( rock ): a rock driven into fast enough: true if it broke onto the truck; onUnload(): in
// the HQ's ring with ore on; terra(): the terraforming meter for all of Mars (colony.js's terraNow),
// which turns Mars's sky (body.terraform) and, far along, thaws pools and greens the plain by the
// colony. sun(): the way to Mars's sun in the scene; renderer: the page's; phone: smaller pictures.
export function createMarsColony( { bodyOf, colony = () => null, gone = () => false, load = () => 0, carObject = () => null, onDiscover = () => {}, onScout = () => {}, onLoad = () => {}, onSupply = () => {}, onExplore = () => {}, onEvent = () => {}, clock = () => Date.now(), onSmash = () => false, onUnload = () => {}, onRefused = () => {}, terra = () => 0, sun = () => null, renderer = null, phone = false } ) {

	let world = null;
	const built = new Map();
	const beams = new Map();
	const colliders = new Group();
	colliders.name = 'mars-colony-colliders';
	const chunks = [];
	let grid = null, traffic = null;
	let gridZones, zoneLayer;
	let gridKey = '';
	let linesOn = false;
	let gridStage = 0;
	let skyK = 0;
	let rocks = null;
	let since = 1;
	let armed = true;
	let offered = null;
	let pile = null, lastPivot = null, bed = null;
	let last = null;
	let refusedAt = 0;
	// Rocks smashed one after another, and when the last one was (performance.now()).
	let chain = 0;
	let smashedAt = - Infinity;
	// Whether the truck has building materials on (put on at the lander, for the sites: colony-rules.js).
	let materials = false;

	// The colony's own frame (x east, y up, z south, from the ground at its middle), for the overhead
	// view's camera; and the marks it puts on the grid (a cell's square, a building's ghost).
	let anchor = null;
	let mark = null;
	// The materials given the colony's shadows (shaded).
	const mine = new Map();
	// The ground's pictures and the shadows on it (colony-ground.js), and the lamps and crates that stand
	// about (the Moon base's: base-life.js). `drawn`: what they were last drawn for.
	const floor = createColonyGround( { phone } );
	const life = createBaseLife( { groundAt, phone, shaded } );
	let drawn = '';
	// The dust, the stones on the plain and the cargo ship (colony-life.js); `settled`: the colony's
	// buildings have all been stood up once, so one that comes after is new.
	const dust = createDust( typeof document === 'undefined' ? null : puffTexture(), phone ? 36 : 64 );
	const ship = createCargoShip( { shaded, dust, onStill: () => floor.touch() } );
	let filled = null;
	let stones = null;
	const stoneMaterial = shaded( new MeshStandardMaterial( { vertexColors: true, roughness: 0.96 } ) );
	stoneMaterial.userData.shared = true;
	let settled = false;
	const rising = [];
	// While the overhead view's open, how far off it is (m); null while driving.
	let overhead = null;
	const _way = new Vector3(), _turned = new Quaternion();

	function makeAnchor( body ) {

		anchor = new Group();
		anchor.name = 'mars-colony-anchor';
		placeOn( body, anchor, COLONY.lat, COLONY.lon, 0, 0 );
		body.group.add( anchor );

	}

	// The ground's height (m) at ( east, north ) over the colony's middle.
	function groundAt( east, north ) {

		const body = bodyOf( world );
		const h0 = body?.heightAt( COLONY.lat, COLONY.lon );
		if ( h0 == null ) return 0;
		const at = placeAt( east, north );
		return ( body.heightAt( at.lat, at.lon ) ?? h0 ) - h0;

	}

	// The overhead view's mark on cell { x, y } (null: none): 'ok' green, 'bad' red, 'chosen' white; with
	// `kind`, that building's ghost standing on it.
	function markCell( cell, look = 'ok', kind = null ) {

		const key = cell ? `${ cell.x },${ cell.y },${ look },${ kind ?? '' }` : '';
		if ( mark?.userData.key === key ) return;
		if ( mark ) dispose( mark );
		mark = null;
		if ( ! cell || ! anchor ) return;
		const colour = ZONES[ look ]?.color ?? { ok: GREEN, warn: 0xffb740, bad: 0xff4d4d, chosen: 0xffffff }[ look ] ?? GREEN;
		const { east, north } = cellMiddle( cell.x, cell.y );
		const model = new Group();
		model.userData.key = key;
		const square = drape( ( de, dn ) => groundAt( east + de, north + dn ) + 0.2, GRID.cell - 0.8, 4 );
		square.material = new MeshBasicMaterial( { color: colour, transparent: true, opacity: look === 'chosen' ? 0.18 : 0.32, depthWrite: false } );
		square.position.set( east, 0, - north );
		model.add( square );
		const edge = new LineSegments( new EdgesGeometry( new PlaneGeometry( GRID.cell - 0.8, GRID.cell - 0.8 ) ), new LineBasicMaterial( { color: colour, transparent: true, opacity: 0.9, depthWrite: false } ) );
		edge.rotation.x = - Math.PI / 2;
		edge.position.set( east, groundAt( east, north ) + 0.35, - north );
		model.add( edge );
		if ( kind ) {

			const makers = { exchange: makeLab, glassworks: makeSmelter, workshop: makeDepot, pilot: makeMethanePlant, plastics: makeOxygenPlant, fab: makeLab, solar: makeSolarArray, drill: makeIceDrill, smelter: makeSmelter, depot: makeDepot, digger: makeDigger, reactor: makeReactor, habitat: makeHabitat, electrolyser: makeOxygenPlant, greenhouse: makeGreenhouse };
			const ghost = ( makers[ kind ] ?? makeDepot )( { art: false } ).model;
			ghost.traverse( child => {

				if ( ! child.material ) return;
				child.material = new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.55, depthWrite: false } );

			} );
			ghost.position.set( east, groundAt( east, north ), - north );
			ghost.rotation.y = Math.PI;
			model.add( ghost );
			// A big arrow over the spot, bobbing (Tom: "not very easy to tell ... where it's going to go").
			const pin = new Mesh( new ConeGeometry( 2.4, 5, 4 ), new MeshBasicMaterial( { color: colour, depthTest: false, transparent: true, opacity: 0.95 } ) );
			pin.rotation.x = Math.PI;
			pin.renderOrder = 12;
			pin.position.set( east, groundAt( east, north ) + 17, - north );
			pin.userData.base = pin.position.y;
			model.add( pin );
			model.userData.pin = pin;

		}

		anchor.add( model );
		mark = model;

	}

	// A material that takes the colony's shadows: its own of an art's (the Moon base may have the first).
	function shaded( material ) {

		if ( ! material?.isMeshStandardMaterial ) return material;
		if ( [ ...mine.values() ].includes( material ) ) return material;
		if ( ! mine.has( material ) ) {

			const own = material.clone();
			own.userData = {};
			takeShadow( own, colonyGroundUniforms );
			mine.set( material, own );

		}

		return mine.get( material );

	}

	// A building's materials given the shadows, now and once its art is in; the shadows drawn again.
	function shade( model ) {

		const take = () => {

			model.traverse( child => {

				if ( ! child.isMesh || ! child.material?.isMeshStandardMaterial || child.userData.lit ) return;
				child.userData.lit = true;
				// (Art's materials are shared: a copy. One of the building's own is changed as it is.)
				if ( child.userData.shared ) child.material = shaded( child.material );
				else takeShadow( child.material, colonyGroundUniforms );

			} );
			floor.touch();

		};
		take();
		model.userData.ready?.then( take );

	}

	// The ground by the colony: its pictures drawn again when it's changed, its shadows when the sun has.
	function lookAfter( body, now, dt, t, near ) {

		life.group.visible = near;
		if ( ! near || ! now || ! traffic ) return floor.update( { near: false } );
		const found = DEPOSITS.filter( one => foundDeposit( now, one ) );
		const key = `${ traffic.layout }|${ found.map( one => one.id ) }`;
		if ( key !== drawn ) {

			drawn = key;
			placeOn( body, floor.anchor, COLONY.lat, COLONY.lon, 0, 0 );
			body.group.add( floor.anchor );
			floor.anchor.add( life.group );
			const places = now.places.map( one => ( { k: one.k, x: one.x, y: one.y, ...placeOf( { kind: one.k, x: one.x, y: one.y } ) } ) );
			const pad = padSpot( places, traffic.roads );
			const layout = colonyLayout( places, traffic.roads, pad && { ...pad, r: PAD } );
			const cells = res => found.filter( one => one.res === res ).flatMap( one => one.cells );
			floor.draw( { ...layout, ice: cells( 'ice' ), ore: cells( 'ore' ) } );
			const ways = [ ...traffic.roads, ...layout.lane ? [ layout.lane ] : [] ];
			life.set( { props: propsFor( places, clearOf( places, ways ), pad ), lamps: layout.lamps, walks: [], carts: [] }, floor.touch );
			if ( stones ) dispose( stones );
			const clear = clearOf( places, ways );
			stones = scatterStones( stoneMaterial, ( e, n, gap ) => clear( e, n, gap ) && ! ( pad && Math.hypot( e - pad.east, n - pad.north ) < PAD + 6 ), groundAt, phone );
			floor.anchor.add( stones, dust.group );
			if ( pad ) {

				ship.model.position.set( pad.east, groundAt( pad.east, pad.north ), - pad.north );
				floor.anchor.add( ship.model );

			} else ship.model.removeFromParent();

		}

		const way = sun();
		floor.update( { near, sun: way, renderer: rising.length ? null : renderer, casters: () => [ ...[ ...built.entries() ].filter( ( [ key ] ) => key !== 'zone' ).map( ( [ , one ] ) => one.model ), ...life.casters, stones, ...ship.model.parent && ship.still ? [ ship.model ] : [] ].filter( Boolean ) } );
		if ( way ) setSun( _way.copy( way ).applyQuaternion( floor.anchor.getWorldQuaternion( _turned ).invert() ) );
		life.update( dt, t, null, 0 );
		dust.update( dt );
		// (Earth's orders go up on the ship.)
		if ( filled !== null && ( now.orders ?? 0 ) > filled ) ship.call();
		filled = now.orders ?? 0;
		if ( ship.model.parent ) ship.update( dt, near );
		rise( dt );

	}

	// The people and the rovers in their proper models, once those are in.
	let models = null;
	async function dressTraffic( which ) {

		models ??= Promise.all( [ loadArt( 'base-life' ), loadArt( 'base-props' ) ] ).then( ( [ people, props ] ) => {

			if ( ! people || ! props ) return null;
			const arm = baked( people, 'astro_arm' ), body = baked( people, 'astro_body' );
			const arms = [ - 1, 1 ].map( side => arm.clone().rotateZ( side * - 0.16 ).translate( side * 0.34, 1.44, 0 ) );
			return { walker: mergeGeometries( [ body, ...arms ] ), leg: baked( people, 'astro_leg' ), rover: baked( props, 'rover', { scale: 0.85 } ) };

		} );
		const all = await models;
		if ( ! all ) return void ( models = null );
		if ( which.group.parent ) which.dressUp( all );

	}

	// A building just put up: it springs up out of a ring of dust, with a thump.
	function rise( dt ) {

		for ( const one of [ ...rising ] ) {

			one.age += dt;
			const k = Math.min( 1, one.age / 0.7 );
			// (Over its height a little, and back.)
			const high = k < 1 ? 1 + 2.2 * ( k - 1 ) ** 3 + 1.2 * ( k - 1 ) ** 2 : 1;
			one.model.scale.set( 0.75 + 0.25 * Math.min( 1, k * 2 ), Math.max( 0.02, high ), 0.75 + 0.25 * Math.min( 1, k * 2 ) );
			if ( k < 1 ) continue;
			rising.splice( rising.indexOf( one ), 1 );
			floor.touch();

		}

	}

	function setWorld( id ) {

		if ( id === world ) return;
		clear();
		world = id;

	}

	function clear() {

		for ( const key of [ ...built.keys() ] ) drop( key );
		for ( const key of [ ...beams.keys() ] ) dropBeam( key );
		dropGrid();
		dropRocks();
		life.clear();
		if ( stones ) dispose( stones );
		stones = null;
		settled = false;
		filled = null;
		rising.length = 0;
		floor.update( { near: false } );
		floor.anchor.removeFromParent();
		drawn = '';
		if ( mark ) dispose( mark );
		mark = null;
		if ( anchor ) anchor.removeFromParent();
		anchor = null;
		for ( const one of chunks.splice( 0 ) ) dispose( one.model );
		offered = null;
		last = null;

	}

	// Every frame: `car` { lat, lon, above } while driving on the world, else null; speed (m/s). `view`
	// { lat, lon }: the overhead view's middle (colony-view.js), with no car: built round it, but nothing
	// smashed or unloaded.
	function update( dt, car, speed = 0, view = null ) {

		const t = performance.now() / 1000;
		moveChunks( dt );
		if ( mark?.userData.pin ) mark.userData.pin.position.y = mark.userData.pin.userData.base + Math.sin( t * 4 ) * 1.5;
		for ( const model of beams.values() ) model.visible = !! car;
		const focus = car ?? view;
		if ( world !== COLONY.world || ! focus ) {

			offered = null;
			last = null;
			keepPile();
			return;

		}

		const body = bodyOf( world );
		if ( body?.heightAt( COLONY.lat, COLONY.lon ) == null ) return;
		if ( ! anchor ) makeAnchor( body );
		const stage = terraStage( terra() );
		const k = terraSky( stage.total );
		if ( Math.abs( k - skyK ) > 1e-3 ) {

			skyK = k;
			body.terraform?.( k );

		}

		const here = offsetOf( focus );
		const fromHQ = Math.hypot( here.east, here.north );
		const now = colony();
		since += dt;
		const look = since >= 0.5;
		if ( look ) since = 0;
		if ( look && car && now && ( car.above ?? 0 ) < 5 ) {

			for ( const site of BIOMES ) {

				if ( ! now.found?.includes( site.id ) && Math.hypot( here.east - site.east, here.north - site.north ) <= 160 ) onDiscover( site );

			}
			// A deposit out in the dark, driven out to.
			for ( const one of DEPOSITS ) {

				if ( foundDeposit( now, one ) ) continue;
				const at = depositMiddle( one );
				if ( Math.hypot( here.east - at.east, here.north - at.north ) <= SCOUT_RANGE ) onScout( one );

			}
			// A far place's flag, driven out to.
			for ( const one of farOpen( now ) ) {

				const at = cellMiddle( one.x, one.y );
				if ( Math.hypot( here.east - at.east, here.north - at.north ) <= EXPLORE_RANGE ) onExplore( one );

			}
			// Building sites: materials go on at the lander, and off at each site.
			if ( now.sites?.length ) {

				if ( ! materials && fromHQ < HQ.reach + 4 ) {

					materials = true;
					onLoad( now.sites.length );

				}
				if ( materials ) for ( const site of now.sites ) {

					const at = cellMiddle( site.x, site.y );
					if ( Math.hypot( here.east - at.east, here.north - at.north ) <= SUPPLY_RANGE ) onSupply( site );

				}

			} else materials = false;
			// What's happened out on the plain.
			const event = eventAt( now, clock() );
			if ( event && Math.hypot( here.east - event.east, here.north - event.north ) <= EVENT_RANGE ) onEvent( event );

		}

		// The colony: its grid, lander and buildings near the car.
		if ( fromHQ < NEAR ) {

			if ( grid && ( ( now && groundKey( now ) !== gridKey ) || stage.n !== gridStage ) ) dropGrid();
			if ( ! grid ) makeGrid( body, now, stage.n );
			// (The zones are from before the plan: a planned colony shows none.)
			const zones = now && planned( now ) ? null : now?.zones;
			if ( gridZones !== zones ) drawZones( zones );
			if ( look && now ) {

				const parts = partsOf( now );
				const layout = Array.from( parts.keys() ).join( '|' ) + now.techs?.includes( 'stacked' ) + now.places.map( p => p.mk ?? 1 ).join( ',' );
				if ( traffic?.layout !== layout ) {

					if ( traffic ) dispose( traffic.group );
					traffic = makeTraffic( now, groundAt );
					traffic.layout = layout;
					grid.add( traffic.group );
					dressTraffic( traffic );

				}
				for ( const [ key, part ] of parts ) if ( ! built.has( key ) ) build( body, key, part );
				for ( const key of [ ...built.keys() ] ) if ( ! parts.has( key ) ) drop( key );
				settled = true;
				stockPiles( now );

			}

			if ( traffic && now ) {

				traffic.group.visible = fromHQ < 350;
				if ( traffic.group.visible ) traffic.update( dt, now );

			}

		} else if ( fromHQ > FAR ) {

			for ( const key of [ ...built.keys() ] ) drop( key );
			settled = false;
			dropGrid();

		}

		overhead = car ? null : view?.aim ?? 150;
		signs( here );
		lookAfter( body, now, dt, t, fromHQ < 1600 );

		// Animate what's built, by how well it's powered.
		const share = now ? powerShare( now ) : 1;
		for ( const one of built.values() ) one.animate?.( dt, t, share );
		const meter = built.get( 'hq' )?.meter;
		// (The overhead view has its own bar of the stores.)
		if ( meter ) meter.sprite.visible = overhead === null;
		if ( look && now ) meter?.show( now, share );

		// The beams.
		beamNear( body, 'hq', fromHQ, { east: 0, north: 0 }, `${ levelOf( now ).icon } Your Mars colony`, GREEN, GREEN_CSS, 140 );

		// Where the driving jobs are: a far place to find, a site wanting materials, an event.
		const jobs = new Map();
		if ( now && car ) {

			for ( const one of farShown( now ) ) jobs.set( 'job-far-' + one.id, { ...cellMiddle( one.x, one.y ), text: `🚩 ${ one.name }`, colour: 0xc58bff, css: '#d9b3ff' } );
			for ( const site of now.sites ?? [] ) jobs.set( `job-site-${ site.x },${ site.y }`, { ...cellMiddle( site.x, site.y ), text: materials ? `🚧 Deliver: ${ kindOf( site.k ).name }` : `🚧 ${ kindOf( site.k ).name } site`, colour: 0xffb740, css: '#ffcf80', loaded: materials } );
			const event = eventAt( now, clock() );
			if ( event ) jobs.set( 'job-event-' + event.id, { east: event.east, north: event.north, text: `${ event.icon } ${ event.name }`, colour: 0x6fe0ff, css: '#a8ecff', event } );

		}
		for ( const key of [ ...beams.keys() ] ) if ( key.startsWith( 'job-' ) && ( ! jobs.has( key ) || beams.get( key ).userData.loaded !== ( jobs.get( key ).loaded ?? false ) ) ) dropBeam( key );
		for ( const [ key, job ] of jobs ) {

			beamNear( body, key, Math.hypot( here.east - job.east, here.north - job.north ), job, job.text, job.colour, job.css, 25 );
			const beam = beams.get( key );
			if ( ! beam ) continue;
			beam.userData.loaded = job.loaded ?? false;
			if ( job.event && ! beam.userData.prop ) {

				beam.userData.prop = makeEventProp( job.event.k );
				beam.add( beam.userData.prop );

			}

		}

		// Ore rocks.
		if ( fromHQ < ROCKS_NEAR ) {

			if ( ! rocks ) makeRocks( body );
			if ( look ) keepRocks();
			if ( now ) for ( const site of BIOMES ) {

				const pit = now.digs?.[ site.id ];
				if ( ! pit ) continue;
				const id = 'dig-' + site.id;
				const flag = rocks.group.getObjectByName( id );
				if ( ! flag.userData.rig ) {

					flag.userData.rig = makePit();
					flag.add( flag.userData.rig );

				}
				if ( car && ( car.above ?? 0 ) < 5 && pit.stock + 1e-8 >= site.amount && Math.hypot( here.east - site.east, here.north - site.north ) < 11 && ! gone( id ) ) onSmash( rockOf( id ) );

			}
			if ( car ) smashing( here, speed, car );

		} else if ( fromHQ > ROCKS_NEAR * 1.2 ) dropRocks();

		// Unloading: into the HQ's ring with ore on.
		const ore = load();
		if ( ! car ) {

			offered = null;
			keepPile();
			return;

		}

		if ( fromHQ > HQ.reach + REARM ) armed = true;
		else if ( ore && armed && fromHQ < HQ.reach && Math.abs( speed ) < SLOW && ( car.above ?? 0 ) < 3 ) {

			armed = false;
			onUnload();

		}

		const zone = built.get( 'zone' );
		if ( zone ) {

			const ready = ore > 0;
			const pulse = ready ? 0.5 + 0.5 * Math.sin( t * 5 ) : 0;
			const [ edge, fill ] = zone.model.children;
			edge.material.color.setHex( ready ? GREEN : 0xd8c0a8 );
			edge.material.opacity = ready ? 0.65 + 0.35 * pulse : 0.3;
			fill.material.color.setHex( ready ? GREEN : 0xd8c0a8 );
			fill.material.opacity = ready ? 0.12 + 0.14 * pulse : 0.05;

		}

		offered = ore && armed ? { id: 'unload', d: fromHQ, near: fromHQ < HQ.reach + OFFER, icon: '🪨', name: 'Unload cargo', ore } : null;
		keepPile();

	}

	// What's drawn for the colony: key → { kind, x, y } (the lander and its ring always).
	function partsOf( now ) {

		const parts = new Map( [ [ 'hq', { kind: 'hq', x: HQ.x + HQ.w / 2 - 0.5, y: HQ.y + HQ.h / 2 - 0.5 } ], [ 'zone', { kind: 'zone', x: 0, y: 0 } ] ] );
		for ( const place of now.places ) parts.set( `${ place.k }@${ place.x },${ place.y }`, { kind: place.k, x: place.x, y: place.y } );
		for ( const site of now.sites ?? [] ) parts.set( `site@${ site.x },${ site.y }`, { kind: 'site', x: site.x, y: site.y } );
		return parts;

	}

	function build( body, key, part ) {

		const makers = { site: makeSite, exchange: makeLab, pilot: makeMethanePlant, hq: makeLander, solar: makeSolarArray, drill: makeIceDrill, smelter: makeSmelter, depot: makeDepot, digger: makeDigger, reactor: makeReactor, habitat: makeHabitat, electrolyser: makeOxygenPlant, greenhouse: makeGreenhouse, lab: makeLab, silo: makeSilo, methane: makeMethanePlant, hauler: makeHauler, spaceport: makeSpaceport, terraformer: makeTerraformer };
		if ( part.kind === 'zone' ) {

			const model = makeRing( body, HQ.reach );
			body.group.add( model );
			built.set( key, { model } );
			return;

		}

		const made = ( makers[ part.kind ] ?? makeStore( part.kind ) ?? makeDepot )();
		// Off the cell's middle and turned a little, each its own way (the same every time), so the
		// base looks laid out by hand, not on a grid.
		const { east, north, yaw } = part.kind === 'hq' ? { ...cellMiddle( part.x, part.y ), yaw: 180 } : placeOf( part );
		const spot = placeAt( east, north );
		// The building, facing south (toward the drop-in), more or less.
		placeOn( body, made.model, spot.lat, spot.lon, yaw, - 0.05 );
		body.group.add( made.model );
		if ( made.walls ) {

			placeOn( body, made.walls, spot.lat, spot.lon, yaw, - 0.05 );
			colliders.add( made.walls );
			if ( ! colliders.parent ) body.group.add( colliders );

		}

		if ( made.meterAt ) {

			made.meter = makeMeter();
			made.meter.sprite.position.set( 0, made.meterAt, 0 );
			made.model.add( made.meter.sprite );

		}

		// What it makes, stacked beside it (Tom, 2026-12-19: "there needs to be resources you're
		// making"): the fuller that store, the higher the stack (stockPiles).
		const makes = Object.keys( kindOf( part.kind )?.makes ?? {} ).find( res => PILES[ res ] );
		if ( makes ) {

			made.pile = makePile( makes );
			made.pile.userData.res = makes;
			made.pile.position.set( 5.4, 0.3, 4.6 );
			made.model.add( made.pile );

		}
		shade( made.model );
		built.set( key, made );
		if ( settled && part.kind !== 'site' ) {

			rising.push( { model: made.model, age: 0 } );
			made.model.scale.set( 0.75, 0.02, 0.75 );
			dust.ring( east, groundAt( east, north ), - north, { n: 16, size: 5, speed: 6, from: 5, life: 2.4, strong: 0.6 } );
			crunch( 34, 4 );

		}

	}

	// Each stack shows as many of its six pieces as its store is full (one, as soon as there's any).
	function stockPiles( now ) {

		const store = storeOf( now );
		for ( const one of built.values() ) {

			if ( ! one.pile ) continue;
			const res = one.pile.userData.res;
			const have = now.stock[ res ] ?? 0;
			const n = have < 1 ? 0 : Math.max( 1, Math.min( 6, Math.ceil( 6 * have / capOf( store, res ) ) ) );
			one.pile.children.forEach( ( piece, i ) => piece.visible = i < n );

		}

	}

	function drop( key ) {

		const one = built.get( key );
		if ( ! one ) return;
		dispose( one.model );
		if ( one.walls ) dispose( one.walls );
		built.delete( key );
		if ( ! colliders.children.length ) colliders.removeFromParent();

	}

	// What the ground's drawing depends on: the light (beacons, land) and the deposits found.
	function groundKey( now ) {

		return [ now?.land ?? 0, now ? levelOf( now ).n : 0, now?.friendship >= 30, ( now?.techs ?? [] ).length, ( now?.goals ?? [] ).length, ...( now?.places ?? [] ).map( place => `${ place.x },${ place.y }` ), '|', ...( now?.sites ?? [] ).map( site => `${ site.x },${ site.y }` ), '|', ...now?.explored ?? [], '|', ...DEPOSITS.filter( one => foundDeposit( now, one ) ).map( one => one.id ) ].join( ' ' );

	}

	// The ground (the redesign, 2026-12-19: no tiles): a soft line where the light ends, the deposits
	// found (pale ice, rusty ore veins, organic patches), a ? over each one still out in the dark,
	// and cell lines over the lit ground only while placing (showLines).
	function makeGrid( body, now, stage ) {

		const model = new Group();
		model.name = 'mars-colony-grid';
		const h0 = body.heightAt( COLONY.lat, COLONY.lon ) ?? 0;
		const ground = ( east, north ) => {

			const at = placeAt( east, north );
			return ( body.heightAt( at.lat, at.lon ) ?? h0 ) - h0;

		};

		const half = rangeOf().size * GRID.cell / 2;
		const colony = now ?? { places: [], land: 0 };
		const sign = ( object, kind, at = null ) => {

			Object.assign( object.userData, { sign: kind, at, size: object.scale.clone() } );
			return object;

		};
		model.add( sign( lightEdge( colony, ground ), 'over' ) );
		const lines = cellLines( colony, ground );
		lines.name = 'lines';
		lines.visible = linesOn;
		model.add( lines );
		for ( const one of DEPOSITS ) {

			if ( foundDeposit( colony, one ) ) continue;
			const at = depositMiddle( one );
			const mark = makeLabel( '?', one.res === 'ice' ? '#9fd8ff' : '#ff9d5c', 256 );
			mark.scale.set( 5, 5, 1 );
			mark.position.set( at.east, ground( at.east, at.north ) + 6, - at.north );
			mark.name = 'scout-' + one.id;
			const pole = box( 0.25, 5, 0.25, new MeshBasicMaterial( { color: 0xd8c0a8 } ), at.east, ground( at.east, at.north ) + 2.5, - at.north );
			model.add( sign( mark, 'scout', at ), sign( pole, 'scout', at ) );

		}

		// The plan (2026-12-19): the lie of the land at each named place that's come into the light
		// (a crater's rim, a ridge), its name over it, and a ring with its building's sign on each
		// plot that's open to build.
		const open = shownPlots( colony );
		const seen = DISTRICTS.filter( one => reached( colony, one ) && PLOTS.some( plot => plot.d === one.id && litAt( colony, plot.x, plot.y ) ) );
		// A flag on each far place there is to go and find.
		for ( const one of farShown( colony ) ) {

			const at = cellMiddle( one.x, one.y );
			const flag = makeFlag();
			flag.position.set( at.east, ground( at.east, at.north ), - at.north );
			flag.name = 'far-' + one.id;
			const name = makeLabel( `🚩 ${ one.name }`, '#d9b3ff' );
			name.scale.multiplyScalar( 4.5 );
			name.position.set( at.east, ground( at.east, at.north ) + 13, - at.north );
			model.add( flag, sign( name, 'over' ) );

		}
		for ( const one of seen ) {

			if ( one.id === 'flat' ) continue;
			const at = cellMiddle( one.x, one.y );
			const name = makeLabel( `${ one.icon } ${ one.name }`, '#ffd9a8', 1024, false );
			name.scale.multiplyScalar( 4.5 );
			name.position.set( at.east, ground( at.east, at.north ) + 12, - at.north );
			name.name = 'district-' + one.id;
			model.add( sign( name, 'over' ) );

		}
		// (What the goal asks for stands out; the rest wait, faint.)
		const wanted = goalKinds( colony );
		const first = open.filter( plot => wanted.includes( plot.k ) ), rest = open.filter( plot => ! wanted.includes( plot.k ) );
		if ( first.length ) model.add( plotRings( first, ground, 0x8dffb0, 0.95 ) );
		if ( rest.length ) model.add( sign( plotRings( rest, ground, 0xfff2c4, first.length ? 0.4 : 0.7 ), 'over' ) );
		for ( const plot of open ) {

			const at = cellMiddle( plot.x, plot.y );
			const wants = wanted.includes( plot.k );
			const icon = makeLabel( kindOf( plot.k ).icon, wants ? '#8dffb0' : '#fff2c4', 256 );
			icon.scale.setScalar( wants ? 5.4 : 4 );
			icon.position.set( at.east, ground( at.east, at.north ) + ( wants ? 4.6 : 3 ), - at.north );
			icon.name = 'plot-' + plot.id;
			model.add( sign( icon, wants ? 'goal' : 'plot' ) );

		}

		// Terraformed far enough: meltwater pools round the grid (Thaw), and lichen (Green Mars).
		if ( stage >= 4 ) {

			const pool = new MeshStandardMaterial( { color: 0x3f7fb8, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.85 } );
			const moss = new MeshStandardMaterial( { color: 0x5f8a3a, roughness: 1 } );
			let h = 0x9e3779b9;
			for ( let i = 0; i < ( stage >= 5 ? 26 : 9 ); i ++ ) {

				h = Math.imul( h ^ ( h >>> 15 ), 0x2c1b3c6d ) >>> 0;
				const a = h / 0x100000000 * Math.PI * 2;
				h = Math.imul( h ^ ( h >>> 13 ), 0x297a2d39 ) >>> 0;
				const r = half + 25 + h / 0x100000000 * 160;
				const east = Math.cos( a ) * r, north = Math.sin( a ) * r;
				const green = stage >= 5 && i % 3 !== 0;
				const patch = drape( ( de, dn ) => ground( east + de, north + dn ) + ( green ? 0.1 : 0.15 ), ( green ? 22 : 14 ) + ( i % 4 ) * 4, 8, true );
				patch.material = green ? moss : pool;
				patch.position.set( east, 0, - north );
				model.add( patch );

			}

		}

		placeOn( body, model, COLONY.lat, COLONY.lon, 0, 0 );
		// placeOn turns it by the ground's up; its y is the height over the colony's middle.
		body.group.add( model );
		grid = model;
		gridKey = groundKey( now );
		gridStage = stage;

	}

	// Which signs there are to read (Tom, 2026-12-19: too much on the screen). Driving: only where to
	// build what the goal asks for, and a "?" that's near. From overhead: the places' names, and every
	// plot's sign once you're close in, or placing.
	function signs( here ) {

		if ( ! grid ) return;
		const near = overhead !== null && ( overhead < 125 || linesOn );
		for ( const child of grid.children ) {

			const { sign, at } = child.userData;
			if ( ! sign ) continue;
			if ( sign === 'over' ) child.visible = overhead !== null;
			else if ( sign === 'plot' ) child.visible = near;
			else if ( sign === 'scout' ) child.visible = overhead !== null || Math.hypot( at.east - here.east, at.north - here.north ) < 170;
			// (About as big on the screen from any height.)
			if ( child.isSprite && overhead !== null ) child.scale.copy( child.userData.size ).multiplyScalar( Math.min( 1.7, Math.max( 0.55, overhead / 130 ) ) );
			else if ( child.isSprite ) child.scale.copy( child.userData.size );

		}

	}

	// Batch the terrain patches by colour. Repainting leaves the roads and walkers intact.
	function drawZones( zones ) {

		if ( zoneLayer ) dispose( zoneLayer );
		gridZones = zones;
		zoneLayer = makeZoneLayer( zones, groundAt );
		grid.add( zoneLayer );

	}

	function dropGrid() {

		if ( ! grid ) return;
		traffic = null;
		dispose( grid );
		gridZones = zoneLayer = null;
		grid = null;

	}

	// Ore rocks: one InstancedMesh, the gone ones scaled to nothing; their colliders boxes.
	function makeRocks( body ) {

		const mesh = new InstancedMesh( chisel( { ore: true, detail: phone ? 1 : 2 } ), new MeshStandardMaterial( { vertexColors: true, roughness: 0.92 } ), ROCKS.length );
		mesh.name = 'mars-colony-rocks';
		// The ore: gold crystals standing out of it.
		const veins = new InstancedMesh( new IcosahedronGeometry( 0.13, 0 ).scale( 0.75, 1.5, 0.75 ), new MeshStandardMaterial( { color: 0xffb347, emissive: 0xff7a14, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.4, flatShading: true } ), ROCKS.length * 3 );
		const shades = createShades( ROCKS.length );
		const group = new Group();
		group.add( mesh, veins );
		anchor.add( shades.mesh );
		const walls = new Group();
		walls.name = 'mars-colony-rock-walls';
		const hidden = new MeshBasicMaterial( { visible: false } );
		const frames = [];
		for ( const rock of ROCKS ) {

			const frame = new Group();
			const spot = placeAt( rock.east, rock.north );
			placeOn( body, frame, spot.lat, spot.lon, rock.yaw, - rock.size * 0.04 );
			frames.push( frame );
			const wall = box( rock.size * 0.85, rock.size * 0.8, rock.size * 0.85, hidden, 0, rock.size * 0.4, 0 );
			placeOn( body, wall, spot.lat, spot.lon, rock.yaw, - rock.size * 0.04 );
			wall.updateMatrix();
			// (A box placed as the frame is, lifted by half its height in the frame's up.)
			wall.translateY( rock.size * 0.4 );
			wall.userData.rock = rock.id;
			walls.add( wall );

		}

		body.group.add( group );
		colliders.add( walls );
		if ( ! colliders.parent ) body.group.add( colliders );
		rocks = { group, mesh, veins, shades, walls, frames, shown: new Map(), models: new Map() };
		for ( const site of BIOMES ) {

			const flag = new Group();
			flag.name = 'dig-' + site.id;
			flag.add( box( 0.1, 3, 0.1, new MeshStandardMaterial( { color: 0x30333a } ), 0, 1.5, 0 ),
				box( 1.4, 0.75, 0.08, new MeshBasicMaterial( { color: 0xffce54 } ), 0.7, 2.6, 0 ) );
			const spot = placeAt( site.east, site.north );
			placeOn( body, flag, spot.lat, spot.lon, 0, 0 );
			group.add( flag );
			loadArt( 'colony-rock-' + site.id ).then( art => {

				if ( ! art || rocks?.group !== group ) return;
				const parts = [];
				const count = ROCKS.filter( rock => rock.biome === site.id ).length;
				art.updateMatrixWorld();
				art.traverse( node => {

					if ( ! node.isMesh ) return;
					// Keep meshopt's scale and offset out of the quantized vertex buffer.
					const part = new InstancedMesh( node.geometry.clone(), node.material, count );
					part.userData.local = node.matrixWorld.clone();
					parts.push( part );

				} );
				if ( ! parts.length ) return;
				group.add( ...parts );
				rocks.models.set( site.id, parts );
				keepRocks( true );

			} );

		}
		keepRocks( true );

	}

	function keepRocks( force = false ) {

		if ( ! rocks ) return;
		const m = new Matrix4(), s = new Vector3(), q = new Quaternion(), v = new Vector3();
		let changed = false;
		ROCKS.forEach( ( rock, i ) => {

			const up = ! gone( rock.id );
			if ( ! force && rocks.shown.get( rock.id ) === up ) return;
			rocks.shown.set( rock.id, up );
			changed = true;
			const frame = rocks.frames[ i ];
			frame.updateMatrix();
			s.setScalar( up ? rock.size : 0 );
			m.compose( frame.position, frame.quaternion, s );
			const parts = rocks.models.get( rock.biome );
			if ( parts ) {

				for ( const part of parts ) part.setMatrixAt( rock.index, m.clone().multiply( part.userData.local ) );
				s.setScalar( 0 );
				m.compose( frame.position, frame.quaternion, s );

			}
			if ( up ) {

				const { east, north } = rock, y = groundAt( east, north );
				rocks.shades.put( i, east, y, - north, rock.size * 0.95, rock.size * 1.02, [ groundAt( east + 1, north ) - y, groundAt( east, north + 1 ) - y ] );

			} else rocks.shades.hide( i );
			// (Each its own shape: longer, or lower.)
			m.multiply( new Matrix4().makeTranslation( 0, 0.33, 0 ) ).scale( v.set( 0.9 + 0.3 * ( i * 0.618 % 1 ), 0.85 + 0.25 * ( i * 0.382 % 1 ), 1.1 - 0.2 * ( i * 0.618 % 1 ) ) );
			rocks.mesh.setMatrixAt( i, m );
			for ( let k = 0; k < 3; k ++ ) {

				const a = ( i * 3 + k ) * 2.4;
				v.set( Math.cos( a ) * 0.36, 0.42 + 0.12 * k, Math.sin( a ) * 0.36 ).multiplyScalar( rock.size );
				// (Leaning out of it.)
				q.setFromAxisAngle( new Vector3( Math.sin( a ), 0, - Math.cos( a ) ), - 0.7 ).premultiply( frame.quaternion );
				m.compose( v.applyQuaternion( frame.quaternion ).add( frame.position ), q, s.setScalar( up && ! parts ? rock.size * 0.9 : 0 ) );
				rocks.veins.setMatrixAt( i * 3 + k, m );

			}

			const wall = rocks.walls.children[ i ];
			wall.scale.setScalar( up ? 1 : 0.0001 );
			wall.updateMatrixWorld( true );

		} );

		if ( changed ) {

			for ( const parts of rocks.models.values() ) for ( const part of parts ) {

				part.instanceMatrix.needsUpdate = true;
				part.computeBoundingSphere();

			}
			rocks.mesh.instanceMatrix.needsUpdate = true;
			rocks.veins.instanceMatrix.needsUpdate = true;
			rocks.shades.mesh.instanceMatrix.needsUpdate = true;
			rocks.mesh.computeBoundingSphere();
			rocks.veins.computeBoundingSphere();

		}

	}

	function dropRocks() {

		if ( ! rocks ) return;
		dispose( rocks.group );
		dispose( rocks.shades.mesh );
		dispose( rocks.walls );
		rocks = null;
		if ( ! colliders.children.length ) colliders.removeFromParent();

	}

	// The car going at a rock fast enough: smashed. Its way is from its last place to this one.
	function smashing( here, speed, car ) {

		const was = last;
		last = { ...here };
		if ( ! was || ! rocks || Math.abs( speed ) < SMASH || ( car.above ?? 0 ) > 4 ) return;
		const de = here.east - was.east, dn = here.north - was.north;
		const moved = Math.hypot( de, dn );
		if ( moved < 1e-3 ) return;
		const ue = de / moved, un = dn / moved;
		for ( const rock of ROCKS ) {

			const re = rock.east - here.east, rn = rock.north - here.north;
			const ahead = re * ue + rn * un;
			const across = Math.abs( re * un - rn * ue );
			const radius = rock.size / 2;
			if ( across > radius + 1.7 || ahead < - radius || ahead - radius - CAR_HALF > Math.abs( speed ) * LOOK + 0.6 ) continue;
			if ( gone( rock.id ) ) continue;
			if ( onSmash( rock ) ) {

				// (One after another without a stop: each a note up.)
				chain = performance.now() - smashedAt < 5000 ? chain + 1 : 0;
				smashedAt = performance.now();
				burst( rock, ue, un, Math.abs( speed ) );
				crunch( Math.abs( speed ), chain );

			}
			else if ( performance.now() - refusedAt > 4000 ) {

				refusedAt = performance.now();
				onRefused( rock );

			}

			keepRocks();
			return;

		}

	}

	// A rock broken: a dozen chunks thrown on the way the car was going, tumbling down, fading.
	function burst( rock, ue, un, speed ) {

		const body = bodyOf( world );
		if ( ! body ) return;
		const model = new Group();
		model.name = 'mars-colony-chunks';
		const spot = placeAt( rock.east, rock.north );
		placeOn( body, model, spot.lat, spot.lon, 0, 0 );
		const stone = new MeshStandardMaterial( { vertexColors: true, roughness: 0.92, transparent: true } );
		const glint = new MeshStandardMaterial( { color: 0xffb347, emissive: 0xff7a1a, emissiveIntensity: 0.8, transparent: true, flatShading: true } );
		chip ??= chisel( { seed: 3, detail: 1, cuts: 8, ore: true } );
		const pieces = [];
		const n = 14 + Math.round( rock.size * 3 );
		for ( let i = 0; i < n; i ++ ) {

			const size = rock.size * ( 0.06 + Math.random() * 0.1 );
			const ore = i % 3 === 0;
			const piece = new Mesh( ore ? new IcosahedronGeometry( size * 0.8, 0 ) : chip, ore ? glint : stone );
			if ( ! ore ) {

				// (One shape for all of them, so it's kept.)
				piece.userData.shared = true;
				piece.scale.set( size * 2.1, size * ( 1 + Math.random() ), size * 1.6 );

			}
			piece.userData.ore = ore;
			piece.position.set( ( Math.random() - 0.5 ) * rock.size * 0.6, rock.size * 0.4, ( Math.random() - 0.5 ) * rock.size * 0.6 );
			const push = speed * ( 0.2 + Math.random() * 0.3 );
			const a = Math.random() * Math.PI * 2, out = 1.5 + Math.random() * 4;
			piece.userData.v = new Vector3( ue * push + Math.cos( a ) * out, 1.5 + Math.random() * 4.5, - ( un * push + Math.sin( a ) * out ) );
			piece.userData.spin = new Vector3( Math.random() * 8, Math.random() * 8, Math.random() * 8 );
			model.add( piece );
			pieces.push( piece );

		}

		// A puff of dust: soft round sprites, spreading and thinning.
		const dust = new Group();
		const puff = new SpriteMaterial( { map: puffTexture(), color: 0xd39a6a, transparent: true, opacity: 0.55, depthWrite: false } );
		for ( let i = 0; i < 11; i ++ ) {

			const one = new Sprite( puff );
			const a = i / 11 * Math.PI * 2;
			one.position.set( Math.cos( a ) * rock.size * 0.4, rock.size * ( 0.3 + 0.1 * ( i % 3 ) ), Math.sin( a ) * rock.size * 0.4 );
			one.scale.setScalar( rock.size * ( 0.9 + 0.7 * ( i * 0.618 % 1 ) ) );
			// (Carried on a little the way the car was going.)
			one.userData.out = new Vector3( Math.cos( a ) + ue * 0.8, 0.3 + 0.5 * ( i * 0.382 % 1 ), Math.sin( a ) - un * 0.8 );
			dust.add( one );

		}

		model.add( dust );
		body.group.add( model );
		chunks.push( { model, pieces, dust, puff, age: 0, materials: [ stone, glint ] } );

	}

	function moveChunks( dt ) {

		for ( const one of [ ...chunks ] ) {

			one.age += dt;
			const home = one.age > 0.55 ? carObject() : null;
			for ( const piece of one.pieces ) {

				const v = piece.userData.v;
				// The ore flies to the car that broke it out, once it's been seen to scatter.
				if ( piece.userData.ore && home && piece.visible ) {

					one.model.worldToLocal( home.getWorldPosition( _home ) );
					_home.y += 1.2;
					const k = 1 - Math.exp( - dt * ( 3 + ( one.age - 0.55 ) * 16 ) );
					piece.position.lerp( _home, k );
					piece.rotation.x += dt * 12;
					if ( piece.position.distanceTo( _home ) < 1.1 || one.age > 2 ) piece.visible = false;
					continue;

				}
				if ( piece.position.y > 0.1 || v.y > 0 ) {

					v.y -= GRAVITY * dt;
					piece.position.addScaledVector( v, dt );
					piece.rotation.x += piece.userData.spin.x * dt;
					piece.rotation.y += piece.userData.spin.y * dt;
					if ( piece.position.y < 0.1 ) {

						// A bounce, losing most of it; then it lies there.
						piece.position.y = 0.1;
						v.set( v.x * 0.4, Math.abs( v.y ) * 0.3, v.z * 0.4 );
						if ( v.y < 0.6 ) v.set( 0, 0, 0 );
						piece.userData.spin.multiplyScalar( 0.4 );

					}

				}

			}

			for ( const sprite of one.dust.children ) {

				sprite.position.addScaledVector( sprite.userData.out, dt * 2.5 / ( 1 + one.age ) );
				sprite.scale.multiplyScalar( 1 + dt * 0.6 );

			}

			one.puff.opacity = Math.max( 0, 0.55 * ( 1 - one.age / 2.5 ) );
			const fade = Math.min( 1, Math.max( 0, ( 6 - one.age ) / 2 ) );
			for ( const material of one.materials ) material.opacity = fade;
			if ( one.age > 6 ) {

				dispose( one.model );
				chunks.splice( chunks.indexOf( one ), 1 );

			}

		}

	}

	function beamNear( body, key, d, at, text, colour, css, hide ) {

		if ( d < BEAM_NEAR && ! beams.has( key ) ) {

			const model = new Group();
			const light = new Mesh( new CylinderGeometry( 2.5, 2.5, 400, 12, 1, true ), new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false, side: DoubleSide } ) );
			light.position.y = 200;
			model.add( light );
			const sign = makeLabel( text, css );
			sign.material.sizeAttenuation = false;
			sign.material.depthTest = false;
			sign.renderOrder = 10;
			sign.scale.multiplyScalar( 0.05 );
			sign.position.y = 50;
			model.add( sign );
			model.userData.sign = sign;
			const spot = placeAt( at.east, at.north );
			placeOn( body, model, spot.lat, spot.lon, 0, 0 );
			model.name = `mars-colony-beam-${ key }`;
			body.group.add( model );
			beams.set( key, model );

		} else if ( d > BEAM_NEAR * 1.2 && beams.has( key ) ) dropBeam( key );
		const sign = beams.get( key )?.userData.sign;
		// (A beam's for finding the place: up close it fades away.)
		const light = beams.get( key )?.children[ 0 ];
		if ( light ) light.material.opacity = 0.3 * Math.min( 1, Math.max( 0, ( d - Math.max( 12, hide * 0.4 ) ) / 90 ) );
		if ( sign ) {

			sign.visible = d > hide;
			sign.position.y = hide < 0 ? 6 : 50;

		}

	}

	function dropBeam( key ) {

		const model = beams.get( key );
		if ( ! model ) return;
		dispose( model );
		beams.delete( key );

	}

	// The ore on the car's roof: a heap as big as the load.
	function keepPile() {

		const ore = world === COLONY.world ? load() : 0;
		const pivot = world === COLONY.world ? carObject() : null;
		if ( pivot !== lastPivot ) {

			lastPivot = pivot;
			bed = pivot?.getObjectByName( 'hauler-load' );

		}
		if ( bed ) bed.visible = ore > 0;
		const car = ore && ! bed ? pivot : null;
		const size = Math.ceil( ore / 15 );
		if ( pile && ( ! car || pile.parent !== car || pile.userData.size !== size ) ) {

			dispose( pile );
			pile = null;

		}

		if ( ! car || pile ) return;
		// On the car's roof, as the Moon base's ice tanks ride, at the world's size whatever the car's
		// own scale.
		car.updateWorldMatrix( true, true );
		const bounds = new Box3().setFromObject( car );
		const middle = bounds.getCenter( new Vector3() );
		const back = car.worldToLocal( middle.clone() );
		const topAt = car.worldToLocal( new Vector3( middle.x, bounds.max.y, middle.z ) );
		const scale = car.getWorldScale( new Vector3() ).x || 1;
		pile = makeOrePile( size );
		pile.userData.size = size;
		pile.scale.setScalar( 1 / scale );
		pile.position.set( back.x, topAt.y + 0.05 / scale, back.z );
		car.add( pile );

	}

	// The Unload button's press.
	function unloadNow() {

		if ( ! offered?.near ) return false;
		armed = false;
		onUnload();
		return true;

	}

	return {
		visitors: () => traffic?.group.visible ? traffic.visitors : [],
		setWorld,
		update,
		colliders,
		offer: () => world === COLONY.world ? offered : null,
		unloadNow,
		// How many in a row a rock smashed now makes (1: the first).
		nextChain: () => performance.now() - smashedAt < 5000 ? chain + 2 : 1,
		// Whether building materials are on the truck (for the sites).
		carrying: () => materials,
		// Rebuilt now (a build or take-down shown at once, not at the next look).
		refresh: () => {

			since = 1;

		},
		// A rock's state changed (unloaded, or grown back).
		rocksChanged: () => keepRocks(),
		// For the overhead view (colony-view.js).
		anchor: () => world === COLONY.world ? anchor : null,
		groundAt,
		markCell,
		// Cell lines over the lit ground, while placing.
		showLines: on => {

			linesOn = on;
			const lines = grid?.getObjectByName( 'lines' );
			if ( lines ) lines.visible = on;

		},
		// (For tests.)
		ship,
		get built() {

			return [ ...built.keys() ];

		},
	};

}

function powerShare( colony ) {

	let made = HQ.power, used = 0;
	for ( const place of colony.places ) {

		const kind = kindOf( place.k );
		if ( kind?.power ) made += kind.power;
		if ( kind?.use ) used += kind.use;

	}

	return used ? Math.min( 1, made / used ) : 1;

}

// Grid coordinates here use local +Z south. Each edge is paved once, widest route first.
function makePit() {

	const pit = new Group();
	const profile = [ [ 0, 0.12 ], [ 3, 0.12 ], [ 3.2, 0.7 ], [ 4.5, 0.7 ], [ 4.7, 1.3 ], [ 6, 1.3 ], [ 6.2, 1.9 ], [ 7, 1.9 ], [ 9, - 0.4 ] ];
	const soil = new MeshStandardMaterial( { color: 0x994a30, flatShading: true, side: DoubleSide } );
	pit.add( new Mesh( new LatheGeometry( profile.map( ( [ r, y ] ) => new Vector2( r, y ) ), 14 ), soil ) );
	const heap = new Mesh( new CylinderGeometry( 0.6, 3, 3.8, 7 ), soil );
	heap.position.set( - 7, 1.7, 2 );
	const paint = new MeshStandardMaterial( { color: 0xffa329 } );
	const iron = new MeshStandardMaterial( { color: 0x343440 } );
	pit.add( heap, box( 3, 1, 2, iron, 4, 1, 0 ), box( 4, 0.5, 1, paint, 3, 6, 0 ),
		box( 0.4, 6, 0.4, iron, 1.4, 3, 0 ), box( 1, 2, 1, paint, 1.4, 4, 0 ) );
	for ( const z of [ - 0.5, 0.5 ] ) pit.add( box( 0.4, 5, 0.4, paint, 4, 3.6, z ) );
	return pit;

}

export function makeTraffic( colony, ground, load = loadArt ) {

	const group = new Group();
	const vertices = [], colours = [];
	const cell = GRID.cell;
	const point = ( x, z ) => new Vector3( x, ground( x, - z ) + 0.24, z );

	// The tracks (the redesign: no grid): a worn track from the lander to each spot, bending gently
	// one way or the other, with points a cell apart along it for whoever walks or drives it.
	function track( x, z, bend = 0.12 ) {

		const length = Math.hypot( x, z );
		if ( length < 1 ) return [ point( 0, 0 ) ];
		const n = Math.max( 2, Math.round( length / cell ) );
		const side = ( ( Math.round( x * 7 + z * 13 ) % 2 ) ? 1 : - 1 ) * bend * length;
		const path = [];
		for ( let k = 0; k <= n; k ++ ) {

			const t = k / n, off = Math.sin( Math.PI * t ) * side;
			path.push( point( x * t - z / length * off, z * t + x / length * off ) );

		}
		return path;

	}
	// One continuous ribbon per track, so there are no gaps where the segments meet: a dark verge
	// with the worn road on it.
	function ribbon( path, width, lift, colour ) {

		const sides = path.map( ( a, k ) => {

			const b = path[ Math.min( k + 1, path.length - 1 ) ], c = path[ Math.max( k - 1, 0 ) ];
			const along = b.clone().sub( c ).setY( 0 ).normalize();
			return new Vector3( - along.z * width, 0, along.x * width );

		} );
		for ( let k = 0; k + 1 < path.length; k ++ ) {

			const a = path[ k ], b = path[ k + 1 ];
			const left = a.clone().add( sides[ k ] ), right = b.clone().add( sides[ k + 1 ] );
			const near = a.clone().sub( sides[ k ] ), far = b.clone().sub( sides[ k + 1 ] );
			for ( const v of [ left, right, near, near, right, far ] ) {

				vertices.push( v.x, v.y + lift, v.z );
				colours.push( colour.r, colour.g, colour.b );

			}

		}

	}
	// (The roads are in the ground itself: colony-ground.js paints them.)
	const roadsOut = [];
	const pave = ( path, wide ) => roadsOut.push( { points: path.map( p => [ p.x, - p.z ] ), wide } );

	// The roads (Tom, 2026-12-19: "the way the roads are laid out seems okay, but also very weak"):
	// a wide trunk from the lander out to each named place that's been built on, and a lane from its
	// end to each building there. (Round the lander, a lane each.)
	const limit = rangeOf( colony ).size / 2;
	const highway = track( limit * cell, - limit * cell * QUARRY.north / QUARRY.east, 0.05 );
	// (Tom, later that day: "the way the roads are laid out doesn't make any sense". Not a lane from
	// the lander to every door: streets. Each building joins the nearest one already on a road, along
	// its south front, so rows of buildings share a street and the streets branch like a town's.)
	const doors = colony.places.map( p => {

		const end = cellMiddle( p.x, p.y );
		return { x: end.east, z: - end.north + cell * 0.5 };

	} );
	const paths = new Array( doors.length ), parent = new Array( doors.length ).fill( - 1 ), flow = new Array( doors.length ).fill( 1 );
	const joined = [];
	const span = ( a, b ) => {

		const n = Math.max( 1, Math.round( Math.hypot( b.x - a.x, b.z - a.z ) / cell ) );
		return Array.from( { length: n }, ( _, k ) => point( a.x + ( b.x - a.x ) * ( k + 1 ) / n, a.z + ( b.z - a.z ) * ( k + 1 ) / n ) );

	};
	for ( let left = doors.length; left > 0; left -- ) {

		let best = - 1, from = - 1, least = Infinity;
		doors.forEach( ( door, i ) => {

			if ( paths[ i ] ) return;
			const home = Math.hypot( door.x, door.z );
			if ( home < least ) [ best, from, least ] = [ i, - 1, home ];
			for ( const k of joined ) {

				// (Only by way of a building nearer home, so the streets don't wander.)
				const d = Math.hypot( door.x - doors[ k ].x, door.z - doors[ k ].z ) * 1.15;
				if ( d < least && Math.hypot( doors[ k ].x, doors[ k ].z ) < home + cell ) [ best, from, least ] = [ i, k, d ];

			}

		} );
		parent[ best ] = from;
		paths[ best ] = from < 0 ? track( doors[ best ].x, doors[ best ].z, 0.06 ) : paths[ from ].concat( span( doors[ from ], doors[ best ] ) );
		joined.push( best );

	}
	for ( const i of [ ...joined ].reverse() ) if ( parent[ i ] >= 0 ) flow[ parent[ i ] ] += flow[ i ];
	// Join home and workplace paths at their last shared junction.
	const homes = [], jobs = [];
	colony.places.forEach( ( p, i ) => {

		const kind = kindOf( p.k );
		for ( let j = 0; j < bedsOf( colony, p ); j ++ ) homes.push( paths[ i ] );
		for ( let j = 0; j < ( kind.crew ?? 0 ) * timesOf( p ); j ++ ) jobs.push( paths[ i ] );

	} );
	const commutes = jobs.slice( 0, Math.min( 30, homes.length ) ).map( ( job, i ) => {

		const home = homes[ i ];
		let fork = 1;
		while ( fork < Math.min( home.length, job.length ) && home[ fork ].equals( job[ fork ] ) ) fork ++;
		return home.slice( fork - 1 ).reverse().concat( job.slice( fork ) );

	} );
	pave( highway, true );
	// (Each building's own stretch, the wider the more buildings it leads on to; lanes first, so the
	// streets lie over their ends.)
	const own = i => parent[ i ] < 0 ? paths[ i ] : paths[ i ].slice( paths[ parent[ i ] ].length - 1 );
	for ( const wide of [ false, true ] ) doors.forEach( ( _, i ) => {

		if ( ( flow[ i ] >= 3 ) === wide ) pave( own( i ), wide );

	} );
	// The rail lines: from each station straight to the lander, two bright rails on a dark bed.
	const BED = new Color( 0x2a2522 ), RAIL = new Color( 0xb9bec6 );
	for ( const p of colony.places ) {

		if ( p.k !== 'rail' ) continue;
		const end = cellMiddle( p.x, p.y );
		const line = track( end.east, - end.north, 0.03 );
		ribbon( line, 1.5, 0.1, BED );
		ribbon( line, 1.05, 0.13, RAIL );
		ribbon( line, 0.8, 0.15, BED );

	}
	// (Something of it's always drawn, if out of sight: that's how it knows it's on the screen.)
	if ( ! vertices.length ) {

		vertices.push( 0, - 1, 0, 0, - 1, 0, 0, - 1, 0 );
		colours.push( 0, 0, 0, 0, 0, 0, 0, 0, 0 );

	}
	const paving = new BufferGeometry();
	paving.setAttribute( 'position', new BufferAttribute( new Float32Array( vertices ), 3 ) );
	paving.setAttribute( 'color', new BufferAttribute( new Float32Array( colours ), 3 ) );
	const roads = new Mesh( paving, new MeshBasicMaterial( { vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 1, polygonOffsetUnits: - 1 } ) );
	paving.boundingSphere = new Sphere( new Vector3(), limit * cell * 1.3 );
	group.add( roads );

	// Merge coloured parts once per model. All walkers share a second batch for swinging legs.
	function batch( count, parts ) {

		const pieces = parts.map( ( [ tint, x, y, z, w, h, d ] ) => {

			const piece = new BoxGeometry( w, h, d ).translate( x, y, z );
			const colors = new Float32Array( piece.attributes.position.count * 3 );
			const color = new Color( tint );
			for ( let i = 0; i < colors.length; i += 3 ) color.toArray( colors, i );
			return piece.setAttribute( 'color', new BufferAttribute( colors, 3 ) );

		} );
		const mesh = new InstancedMesh( mergeGeometries( pieces ), new MeshStandardMaterial( { vertexColors: true } ), count );
		mesh.boundingSphere = new Sphere( new Vector3(), limit * cell * 1.6 );
		group.add( mesh );
		return mesh;

	}

	const suit = 0xfff5db, glass = 0x14364a, orange = 0xff8426;
	const people = batch( 30, [
		[ suit, 0, 1, 0, 0.65, 0.8, 0.48 ], [ orange, 0, 1.1, - 0.3, 0.48, 0.6, 0.3 ],
		[ suit, 0, 1.65, 0, 0.64, 0.57, 0.6 ], [ glass, 0, 1.65, 0.3, 0.56, 0.33, 0.1 ],
		... [ - 0.41, 0.41 ].map( x => [ suit, x, 1.06, 0, 0.18, 0.6, 0.23 ] ),
	] );
	const legs = batch( 60, [ [ suit, 0, - 0.3, 0, 0.22, 0.6, 0.27 ], [ glass, 0, - 0.6, 0.04, 0.24, 0.16, 0.35 ] ] );
	const cars = batch( 6, [
		[ orange, 0, 0.6, 0, 1.3, 0.56, 2.5 ], [ glass, 0, 1, 0.44, 1.2, 0.54, 1.16 ],
		[ suit, 0, 1.32, 0.44, 1.3, 0.12, 1.2 ],
		... [ - 0.7, 0.7 ].flatMap( x => [ - 0.8, 0.8 ].map( z => [ 0x242322, x, 0.34, z, 0.36, 0.68, 0.68 ] ) ),
	// (A little smaller than your hauler: Tom, 2026-12-19, "how big my car is compared to the other
	// ones doesn't make any sense".)
	].map( ( [ tint, ...size ] ) => [ tint, ...size.map( n => n * 1.6 ) ] ) );
	// The same drawn finer, once it's loaded (createMarsColony): walkers and legs from base-life.glb,
	// the rover from base-props.glb; and their shadows.
	let hip = 0.68, shades = null;
	function dressUp( { walker, leg, rover } ) {

		for ( const [ mesh, geometry ] of [ [ people, walker ], [ legs, leg ], [ cars, rover ] ] ) {

			if ( ! geometry ) continue;
			mesh.geometry.dispose();
			mesh.geometry = geometry.clone();

		}
		if ( leg ) hip = 0.92;
		shades = createShades( 36 );
		group.add( shades.mesh );

	}
	const pose = new Matrix4(), limb = new Matrix4(), swing = new Matrix4(), pos = new Vector3();
	let time = 0, seen = true;
	roads.onBeforeRender = () => seen = true;
	const visitors = [], batches = [];
	const SILTBELL_SIZE = new Vector3( 2.2, 2.2, 2.2 );
	let loading = false, count = 0, lastCheck = - 1;

	function loadVisitors() {

		loading = true;
		load( 'colony-martian' ).then( art => {

			if ( ! art || ! group.parent ) return;
			art.updateMatrixWorld();
			for ( const part of art.children ) part.traverse( piece => {

				if ( ! piece.isMesh ) return;
				const mesh = new InstancedMesh( piece.geometry.clone(), piece.material, 8 );
				mesh.count = 0;
				mesh.frustumCulled = false;
				group.add( mesh );
				const local = part.matrixWorld.clone().invert().multiply( piece.matrixWorld );
				batches.push( { mesh, local, part } );

			} );

		} );

	}

	function walkVisitors( dt, now ) {

		if ( time - lastCheck >= 0.5 ) {

			count = visitorCount( now );
			lastCheck = time;

		}
		if ( count && ! loading ) loadVisitors();
		if ( ! batches.length ) return;
		if ( visitors.length > count ) visitors.length = count;
		for ( let i = 0; i < count; i ++ ) {

			const need = martianNeed( now, i, now.at, count );
			if ( ! visitors[ i ] || ( need && visitors[ i ].likes !== need.likes && visitors[ i ].distance <= highway.length - 1 ) ) {

				const favourite = colony.places.findIndex( p => p.k === need?.likes );
				const path = paths[ favourite ] ?? paths[ i % paths.length ];
				const approach = highway.slice().reverse();
				// Enter from the plain, then shuttle between HQ and a favourite building.
				const route = path ? approach.concat( path.slice( 1 ) ) : approach;
				const distance = i === 0 ? 0 : approach.length - 2 - ( i - 1 ) * 0.84;
				visitors[ i ] = { route, likes: need?.likes, position: new Vector3(), distance: visitors[ i ]?.distance ?? Math.max( 0, distance ), direction: 1, wait: 0 };

			}
			const v = visitors[ i ];
			v.need = need;
			const end = v.route.length - 1.15 - i * 0.08;
			const start = paths.length ? highway.length - 1 : 0;
			v.wait -= dt;
			if ( v.wait <= 0 ) {

				v.distance += v.direction * dt * 2.3 / cell;
				if ( v.distance >= end ) {

					v.distance = end;
					v.direction = - 1;
					v.wait = 7 + i % 5;

				} else if ( v.direction < 0 && v.distance <= start ) {

					v.distance = start;
					v.direction = 1;

				}

			}
			const step = Math.floor( v.distance );
			const a = v.route[ step ], b = v.route[ step + 1 ];
			v.position.lerpVectors( a, b, v.distance - step );
			pose.makeRotationY( Math.atan2( b.x - a.x, b.z - a.z ) + ( v.direction < 0 ? Math.PI : 0 ) ).setPosition( v.position );
			pose.scale( SILTBELL_SIZE ); // Big enough to see from the overhead view next to buildings.
			pose.multiply( swing.makeTranslation( - 0.55, 0, 0 ) );
			v.position.setFromMatrixPosition( pose );
			for ( const { mesh, part, local } of batches ) {

				limb.copy( part.matrix );
				if ( part.name.startsWith( 'leg_' ) && v.wait <= 0 ) limb.multiply( swing.makeRotationX( 0.55 * Math.sin( time * 10 + i + Number( part.name.at( - 1 ) ) * 2.094 ) ) );
				if ( part.name === 'head' || part.name === 'glow' ) limb.elements[ 13 ] += 0.045 * Math.sin( time * 6 + i );
				mesh.setMatrixAt( i, limb.multiply( local ).premultiply( pose ) );

			}

		}
		for ( const { mesh } of batches ) {

			mesh.count = count;
			mesh.instanceMatrix.needsUpdate = true;

		}

	}


	function move( mesh, index, path, speed, offset ) {

		const length = path.length - 1;
		const phase = ( time * speed / cell + offset * 2 * length ) % ( 2 * length );
		const direction = phase < length ? 1 : - 1;
		const distance = direction > 0 ? phase : 2 * length - phase;
		const step = Math.min( length - 1, Math.floor( distance ) );
		const a = path[ step ], b = path[ step + 1 ];
		pos.lerpVectors( a, b, distance - step );
		const angle = Math.atan2( ( b.x - a.x ) * direction, ( b.z - a.z ) * direction );
		pose.makeRotationY( angle ).setPosition( pos );
		if ( mesh === cars ) pose.multiply( limb.makeTranslation( 1.5, 0, 0 ) );
		else {

			const stride = Math.sin( time * 8 + index );
			pose.elements[ 13 ] += 0.07 * stride * stride;
			for ( let k = 0; k < 2; k ++ ) {

				const sign = k * 2 - 1;
				limb.makeTranslation( sign * 0.17, hip, 0 ).multiply( swing.makeRotationX( stride * sign * 0.5 ) );
				legs.setMatrixAt( 2 * index + k, limb.premultiply( pose ) );

			}

		}
		mesh.setMatrixAt( index, pose );
		const { 12: x, 13: y, 14: z } = pose.elements;
		if ( mesh === cars ) shades?.put( 30 + index, x, y - 0.2, z, 1.5, 2.1 );
		else shades?.put( index, x, y - 0.24, z, 1.9, 0.62 );

	}

	function update( dt, now ) {

		if ( ! seen ) return;
		seen = false;
		time += dt;
		walkVisitors( dt, now );
		people.count = 0;
		const workers = Math.min( commutes.length, Math.floor( now.people ?? 0 ) );
		for ( let i = 0; i < workers; i ++ ) {

			const path = commutes[ Math.floor( i * commutes.length / workers ) ];
			const clock = ( now.at / 1000 + 240 - i * 1.7 ) % 240;
			const progress = clock % 120 / Math.min( 68, ( path.length - 1 ) * cell / 1.65 );
			if ( progress < 1 ) move( people, people.count ++, path, 0, ( progress + Math.floor( clock / 120 ) ) / 2 );

		}
		legs.count = people.count * 2;
		cars.count = Math.min( 6, Math.floor( paths.length / 3 ) );
		for ( let i = 0; i < cars.count; i ++ ) move( cars, i, highway, 6, ( i + 0.25 ) / cars.count );
		if ( shades ) {

			for ( let i = people.count; i < 30; i ++ ) shades.hide( i );
			for ( let i = cars.count; i < 6; i ++ ) shades.hide( 30 + i );
			shades.mesh.instanceMatrix.needsUpdate = true;

		}
		for ( const mesh of [ people, legs, cars ] ) if ( mesh.count ) mesh.instanceMatrix.needsUpdate = true;

	}

	return { group, update, visitors, roads: roadsOut, dressUp };

}

function dispose( object ) {

	object.removeFromParent();
	object.traverse( child => {

		// (The Blender art's geometry and materials are shared by every copy: left be.)
		if ( child.userData.shared ) return;
		if ( child.isInstancedMesh ) child.dispose();
		child.geometry?.dispose();
		for ( const material of [ child.material ].flat() ) {

			if ( material?.userData.shared ) continue;
			material?.map?.dispose();
			material?.dispose?.();

		}

	} );

}

export function makeZoneLayer( zones, groundAt ) {

	const zoneLayer = new Group();
	const patches = {};
	for ( const [ key, zone ] of Object.entries( zones ?? {} ) ) {

		const [ x, y ] = key.split( ',' ).map( Number );
		const { east, north } = cellMiddle( x, y );
		const patch = drape( ( de, dn ) => groundAt( east + de, north + dn ) + 0.19, GRID.cell - 0.8, 4 );
		( patches[ zone ] ??= [] ).push( patch.geometry.translate( east, 0, - north ) );

	}
	for ( const [ zone, parts ] of Object.entries( patches ) ) {

		const material = new MeshBasicMaterial( { color: ZONES[ zone ].color, transparent: true, opacity: 0.4, depthWrite: false } );
		const mesh = new Mesh( mergeGeometries( parts ), material );
		mesh.renderOrder = 1;
		zoneLayer.add( mesh );

	}

	return zoneLayer;

}

// Where building `part` ({ kind, x, y }) stands: its cell's middle give or take 2 m, turned up to 25°
// off facing south, the same every time.
export function placeOf( part ) {

	let h = Math.imul( part.x * 73856093 ^ part.y * 19349663, 0x9e3779b1 ) >>> 0;
	const next = () => ( h = Math.imul( h ^ ( h >>> 15 ), 0x2c1b3c6d ) >>> 0 ) / 0x100000000;
	const { east, north } = cellMiddle( part.x, part.y );
	// (Ice drills and diggers stay on their deposit's cell.)
	const loose = [ 'drill', 'digger' ].includes( part.kind ) ? 0.6 : 2;
	return { east: east + ( next() - 0.5 ) * 2 * loose, north: north + ( next() - 0.5 ) * 2 * loose, yaw: 180 + ( next() - 0.5 ) * 50 };

}

// A rock breaking: a thump, a crackle of stone, and a bright note, higher the more rocks have been
// smashed one after another (`chain`). Quiet with the engine sound off.
let gravel = null;
// A chip of a smashed rock (one shape for all), and where the car is, for the ore.
let chip = null;
const _home = new Vector3();
function crunch( speed, chain ) {

	if ( ! engineSoundOn() ) return;
	const audio = hornAudio();
	if ( ! audio ) return;
	if ( audio.state === 'suspended' ) audio.resume();
	const at = audio.currentTime;
	const power = Math.min( 1, speed / 45 );
	const ring = ( type, from, to, loud, long ) => {

		const osc = audio.createOscillator(), gain = audio.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime( from, at );
		osc.frequency.exponentialRampToValueAtTime( to, at + long );
		gain.gain.setValueAtTime( loud, at );
		gain.gain.exponentialRampToValueAtTime( 0.001, at + long );
		osc.connect( gain ).connect( audio.destination );
		osc.start( at );
		osc.stop( at + long );

	};
	ring( 'sine', 150, 42, 0.25 + 0.25 * power, 0.28 );
	const note = 523 * 2 ** ( [ 0, 2, 4, 7, 9, 12, 14, 16 ][ Math.min( 7, chain ) ] / 12 );
	ring( 'triangle', note, note, 0.12, 0.3 );
	if ( gravel?.sampleRate !== audio.sampleRate ) {

		gravel = audio.createBuffer( 1, Math.round( audio.sampleRate * 0.4 ), audio.sampleRate );
		const data = gravel.getChannelData( 0 );
		// (Grains, thinning out: stones falling, not a hiss.)
		for ( let i = 0; i < data.length; i ++ ) data[ i ] = Math.random() < 0.25 * ( 1 - i / data.length ) ? Math.random() * 2 - 1 : ( data[ i - 1 ] ?? 0 ) * 0.6;

	}
	const source = audio.createBufferSource(), gain = audio.createGain(), low = audio.createBiquadFilter();
	source.buffer = gravel;
	low.type = 'lowpass';
	low.frequency.value = 1800 + power * 1800;
	gain.gain.setValueAtTime( 0.2 + 0.25 * power, at );
	gain.gain.exponentialRampToValueAtTime( 0.001, at + 0.4 );
	source.connect( low ).connect( gain ).connect( audio.destination );
	source.start( at );

}

// Four corners on the ground round each plot open to build.
function plotRings( plots, ground, colour = 0xfff2c4, opacity = 0.75 ) {

	const R = 5.7, L = 2.2, W = 0.4;
	const vertices = [];
	for ( const plot of plots ) {

		const at = cellMiddle( plot.x, plot.y );
		const flat = ( e0, n0, e1, n1 ) => {

			for ( const [ e, n ] of [ [ e0, n0 ], [ e1, n0 ], [ e0, n1 ], [ e0, n1 ], [ e1, n0 ], [ e1, n1 ] ] ) vertices.push( at.east + e, ground( at.east + e, at.north + n ) + 0.3, - at.north - n );

		};
		for ( const e of [ - 1, 1 ] ) for ( const n of [ - 1, 1 ] ) {

			flat( e * R, n * R, e * ( R - L ), n * ( R - W ) );
			flat( e * R, n * ( R - W ), e * ( R - W ), n * ( R - L ) );

		}

	}
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( vertices ), 3 ) );
	const mesh = new Mesh( geometry, new MeshBasicMaterial( { color: colour, transparent: true, opacity, depthWrite: false, side: DoubleSide } ) );
	mesh.name = 'plots';
	mesh.renderOrder = 1;
	return mesh;

}

// The edge of the light (round the lander and each beacon, and any land bought before the redesign):
// a thin dotted line on the ground, only where no other light covers it.
function lightEdge( colony, ground ) {

	const middle = ( x, y ) => cellMiddle( x, y );
	const lander = middle( HQ.x + HQ.w / 2 - 0.5, HQ.y + HQ.h / 2 - 0.5 );
	const lights = [ { ...lander, r: ( LIGHT + 0.3 ) * GRID.cell } ];
	for ( const place of colony.places ) if ( kindOf( place.k )?.light ) lights.push( { ...middle( place.x, place.y ), r: ( BEACON_LIGHT + 0.3 ) * GRID.cell } );
	const lit = ( east, north ) => {

		const { x, y } = { x: Math.floor( east / GRID.cell + GRID.size / 2 ), y: Math.floor( north / GRID.cell + GRID.size / 2 ) };
		return lights.some( one => Math.hypot( east - one.east, north - one.north ) < one.r - 0.5 ) || ( ( colony.land ?? 0 ) > 0 && litAt( { land: colony.land, places: [] }, x, y ) );

	};
	const vertices = [];
	for ( const one of lights ) {

		const n = Math.ceil( one.r * Math.PI * 2 / 3 );
		for ( let i = 0; i < n; i += 2 ) {

			const a0 = i / n * Math.PI * 2, a1 = ( i + 1.2 ) / n * Math.PI * 2;
			const p0 = { east: one.east + Math.sin( a0 ) * one.r, north: one.north + Math.cos( a0 ) * one.r };
			const p1 = { east: one.east + Math.sin( a1 ) * one.r, north: one.north + Math.cos( a1 ) * one.r };
			if ( lit( p0.east, p0.north ) || lit( p1.east, p1.north ) ) continue;
			const quad = [ [ p0, - 0.35 ], [ p1, - 0.35 ], [ p0, 0.35 ], [ p0, 0.35 ], [ p1, - 0.35 ], [ p1, 0.35 ] ];
			for ( const [ p, d ] of quad ) {

				const k = ( Math.hypot( p.east - one.east, p.north - one.north ) + d ) / one.r;
				const east = one.east + ( p.east - one.east ) * k, north = one.north + ( p.north - one.north ) * k;
				vertices.push( east, ground( east, north ) + 0.3, - north );

			}

		}

	}
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( vertices ), 3 ) );
	const mesh = new Mesh( geometry, new MeshBasicMaterial( { color: 0xfff2c4, transparent: true, opacity: 0.45, depthWrite: false, side: DoubleSide } ) );
	mesh.name = 'light-edge';
	mesh.renderOrder = 1;
	return mesh;

}

// Faint lines round each lit cell (shown while placing).
function cellLines( colony, ground ) {

	const { lo, hi } = rangeOf();
	const points = [];
	const seg = ( e0, n0, e1, n1 ) => points.push( e0, ground( e0, n0 ) + 0.15, - n0, e1, ground( e1, n1 ) + 0.15, - n1 );
	for ( let x = lo; x <= hi; x ++ ) for ( let y = lo; y <= hi; y ++ ) {

		if ( ! litAt( colony, x, y ) ) continue;
		const { east, north } = cellMiddle( x, y );
		const h = GRID.cell / 2;
		seg( east - h, north - h, east + h, north - h );
		seg( east - h, north - h, east - h, north + h );
		if ( ! litAt( colony, x + 1, y ) ) seg( east + h, north - h, east + h, north + h );
		if ( ! litAt( colony, x, y + 1 ) ) seg( east - h, north + h, east + h, north + h );

	}
	const lines = new BufferGeometry();
	lines.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
	return new LineSegments( lines, new LineBasicMaterial( { color: 0xfff0dc, transparent: true, opacity: 0.28, depthWrite: false } ) );

}

// A square of ground `size` m across, `steps` cells a side, its corners at heights( de, dn ); with
// `round`, squeezed to a disc.
function drape( heights, size, steps, round = false ) {

	const points = [], index = [];
	for ( let i = 0; i <= steps; i ++ ) for ( let j = 0; j <= steps; j ++ ) {

		const u = i / steps * 2 - 1, v = j / steps * 2 - 1;
		const de = ( round ? u * Math.sqrt( 1 - v * v / 2 ) : u ) * size / 2, dn = ( round ? v * Math.sqrt( 1 - u * u / 2 ) : v ) * size / 2;
		points.push( de, heights( de, dn ), - dn );

	}

	for ( let i = 0; i < steps; i ++ ) for ( let j = 0; j < steps; j ++ ) {

		const a = i * ( steps + 1 ) + j, b = a + steps + 1;
		// East (+X) crossed with north (-Z) faces up (+Y).
		index.push( a, b, a + 1, a + 1, b, b + 1 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	return new Mesh( geometry );

}

// The unloading ring round the HQ.
function makeRing( body, reach, centre = { east: 0, north: 0 }, colour = GREEN ) {

	const model = new Group();
	model.name = 'mars-colony-zone';
	const spot = placeAt( centre.east, centre.north );
	placeOn( body, model, spot.lat, spot.lon, 0, 0 );
	const h0 = body.heightAt( spot.lat, spot.lon ) ?? 0;
	const band = ( outer, inner ) => {

		const N = 72, points = [], index = [];
		for ( let i = 0; i <= N; i ++ ) {

			const a = i / N * Math.PI * 2;
			for ( const r of [ outer, inner ] ) {

				const east = Math.sin( a ) * r, north = Math.cos( a ) * r;
				const at = placeAt( centre.east + east, centre.north + north );
				points.push( east, ( body.heightAt( at.lat, at.lon ) ?? h0 ) - h0 + 0.3, - north );

			}

			if ( i < N ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
		geometry.setIndex( index );
		return new Mesh( geometry, new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide } ) );

	};
	model.add( band( reach, reach - 1.6 ), band( reach - 1.6, reach - 6 ) );
	return model;

}

// A sign to read, 1 m tall and as wide as its words ( wide 256: a round one with an icon ). box: on a
// dark plate, or else just the words with a soft shadow round them.
function makeLabel( text, colour, wide = 1024, box = true ) {

	const round = wide < 512;
	const canvas = document.createElement( 'canvas' );
	const ctx = canvas.getContext( '2d' );
	const font = round ? '900 140px system-ui, sans-serif' : '800 64px system-ui, sans-serif';
	ctx.font = font;
	const long = round ? 0 : Math.min( wide - 100, ctx.measureText( text ).width );
	canvas.width = round ? wide : Math.ceil( long + 100 );
	canvas.height = round ? 256 : 140;
	const middle = canvas.width / 2, half = canvas.height / 2;
	ctx.font = font;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	if ( box ) {

		ctx.fillStyle = 'rgba( 38, 22, 16, 0.8 )';
		ctx.strokeStyle = colour;
		ctx.lineWidth = round ? 9 : 5;
		ctx.beginPath();
		if ( round ) ctx.arc( middle, half, 112, 0, Math.PI * 2 );
		else ctx.roundRect( 8, 12, canvas.width - 16, canvas.height - 24, 54 );
		ctx.fill();
		ctx.stroke();

	} else {

		ctx.shadowColor = 'rgba( 30, 12, 4, 0.95 )';
		ctx.shadowBlur = 16;

	}
	ctx.fillStyle = round ? colour : '#fff';
	// (Twice: a stronger shadow.)
	for ( let i = 0; i < ( box ? 1 : 3 ); i ++ ) ctx.fillText( text, middle, half + ( round ? 8 : 3 ), long || undefined );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthWrite: false, transparent: true } ) );
	sprite.scale.set( round ? 1 : canvas.width / canvas.height, 1, 1 );
	return sprite;

}

// The HQ's meter: the stores and the power.
function makeMeter() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 640;
	canvas.height = 170;
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthWrite: false, transparent: true } ) );
	sprite.scale.set( 22, 5.8, 1 );
	let last = '';
	function show( colony, share ) {

		const f = n => Math.floor( n );
		const { steel, ore, water, oxygen = 0, food = 0 } = colony.stock;
		const line = `🔩 ${ f( steel ) }   🪨 ${ f( ore ) }   💧 ${ f( water ) }${ oxygen >= 1 || food >= 1 ? `   🫧 ${ f( oxygen ) }   🥬 ${ f( food ) }` : '' }`;
		const power = share >= 1 ? '⚡ Power OK' : `⚡ Low power: everything at ${ Math.round( share * 100 ) }%`;
		const key = `${ line }|${ power }`;
		if ( key === last ) return;
		last = key;
		const ctx = canvas.getContext( '2d' );
		ctx.clearRect( 0, 0, 640, 170 );
		ctx.fillStyle = 'rgba( 10, 14, 26, 0.82 )';
		ctx.beginPath();
		ctx.roundRect( 6, 6, 628, 158, 26 );
		ctx.fill();
		ctx.strokeStyle = GREEN_CSS;
		ctx.lineWidth = 4;
		ctx.stroke();
		ctx.textBaseline = 'middle';
		ctx.fillStyle = '#fff';
		ctx.font = '800 44px system-ui, sans-serif';
		ctx.fillText( line, 28, 58, 584 );
		ctx.fillStyle = share >= 1 ? '#9dffb4' : '#ffb35c';
		ctx.font = '700 32px system-ui, sans-serif';
		ctx.fillText( power, 28, 122, 584 );
		texture.needsUpdate = true;

	}

	return { sprite, show };

}

// --- The buildings: each about a cell (14 m) across, its own pad under it, facing -z. ---

const rust = () => new MeshStandardMaterial( { color: 0x8a5a3c, roughness: 0.95 } );
const white = () => new MeshStandardMaterial( { color: 0xeceae6, roughness: 0.5, metalness: 0.3 } );
const metal = () => new MeshStandardMaterial( { color: 0xa9aeb6, roughness: 0.45, metalness: 0.65 } );
const dark = () => new MeshStandardMaterial( { color: 0x2d3038, roughness: 0.6, metalness: 0.35 } );
const orange = () => new MeshStandardMaterial( { color: 0xe8741e, roughness: 0.55, metalness: 0.25 } );
const hidden = () => new MeshBasicMaterial( { visible: false } );

function pad( size = 12.4 ) {

	// Round, so the base reads as packed ground rather than tiles.
	const ground = new Mesh( new CylinderGeometry( size * 0.5, size * 0.56, 0.3, 11 ), new MeshStandardMaterial( { color: 0x6c625a, roughness: 0.95 } ) );
	ground.position.y = 0.15;
	return ground;

}

function wallsOf( w, h, d ) {

	const walls = new Group();
	// (Narrower than the building looks, so the truck slips past a corner and doesn't bounce off it.)
	walls.add( box( w * 0.72, h, d * 0.72, hidden(), 0, h / 2, 0 ) );
	return walls;

}

// The HQ: the lander you came down in, on its four legs, with a hab ring and an antenna.
export function makeLander( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-hq';
	const apron = new Mesh( new CylinderGeometry( 14, 15, 0.35, 14 ), new MeshStandardMaterial( { color: 0x5d544d, roughness: 0.95 } ) );
	apron.position.y = 0.17;
	model.add( apron );
	const shell = white();
	const gold = new MeshStandardMaterial( { color: 0xd8a640, roughness: 0.35, metalness: 0.85 } );
	const body = cylinder( 5.5, 6.5, 5, shell, 8 );
	body.position.y = 5.5;
	model.add( body );
	const top = cylinder( 3, 5.5, 2.5, shell, 8 );
	top.position.y = 9.25;
	model.add( top );
	model.add( cylinder( 6.6, 6.6, 0.6, gold, 8 ).translateY( 3.2 ) );
	for ( let i = 0; i < 4; i ++ ) {

		const a = ( i + 0.5 ) * Math.PI / 2;
		model.add( strut( [ Math.cos( a ) * 5, 4, Math.sin( a ) * 5 ], [ Math.cos( a ) * 9, 0.3, Math.sin( a ) * 9 ], 0.3, metal() ) );
		model.add( cylinder( 1, 1.2, 0.3, metal(), 12 ).translateX( Math.cos( a ) * 9 ).translateZ( Math.sin( a ) * 9 ).translateY( 0.4 ) );

	}

	// Windows round the hab, lit.
	const lit = new MeshBasicMaterial( { color: 0xffd98a } );
	for ( let i = 0; i < 8; i ++ ) {

		const a = i / 8 * Math.PI * 2;
		const window = box( 1.4, 0.7, 0.1, lit, Math.cos( a ) * 6.05, 6.2, Math.sin( a ) * 6.05 );
		window.rotation.y = Math.PI / 2 - a;
		model.add( window );

	}

	// The ramp down, to the south (the unloading side), and the antenna.
	const ramp = box( 3, 0.2, 7, metal(), 0, 1.6, - 8.5 );
	ramp.rotation.x = - 0.38;
	model.add( ramp );
	model.add( strut( [ 0, 10.5, 0 ], [ 0, 15, 0 ], 0.12, metal() ) );
	const dishArm = new Group();
	dishArm.position.set( 0, 15, 0 );
	const dish = new Mesh( new SphereGeometry( 1.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3 ), white() );
	dish.rotation.x = Math.PI * 0.75;
	dishArm.add( dish );
	model.add( dishArm );
	const lamp = new Mesh( new SphereGeometry( 0.35, 10, 8 ), new MeshBasicMaterial( { color: GREEN } ) );
	lamp.position.set( 0, 15.6, 0 );
	model.add( lamp );
	let t0 = 0;
	const animate = ( dt, t ) => {

		t0 = t;
		dishArm.rotation.y = Math.sin( t * 0.3 ) * 0.6;
		lamp.visible = Math.sin( t0 * 3 ) > 0;

	};
	if ( art ) dress( model, 'hq', { body: [ 'hq_body', 'hq_pod' ], swaps: [ [ dishArm, 'hq_dish' ] ], keep: [ lamp ] } );
	return { model, walls: wallsOf( 13, 11, 13 ), meterAt: 20, animate };

}

// A solar array: two rows of tilted panels on posts, turning with the sun (slowly) and dim in a storm.
export function makeSolarArray( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-solar';
	model.add( pad() );
	const panel = new MeshStandardMaterial( { color: 0x1d3a78, roughness: 0.25, metalness: 0.6, emissive: 0x0a1a3a, emissiveIntensity: 0.4 } );
	const frame = metal();
	const turns = [];
	for ( const z of [ - 3, 3 ] ) {

		const row = new Group();
		row.position.set( 0, 2.2, z );
		row.add( box( 11, 0.15, 4.2, panel ) );
		row.add( box( 11.2, 0.08, 0.2, frame, 0, 0.08, 2.1 ), box( 11.2, 0.08, 0.2, frame, 0, 0.08, - 2.1 ) );
		row.rotation.x = - 0.45;
		model.add( row );
		turns.push( row );
		for ( const x of [ - 4, 0, 4 ] ) model.add( strut( [ x, 0.3, z ], [ x, 2.1, z ], 0.12, frame ) );

	}

	const animate = ( dt, t ) => {

		for ( const row of turns ) row.rotation.x = - 0.45 + Math.sin( t * 0.05 ) * 0.1;

	};
	if ( art ) dress( model, 'solar', { body: [ 'solar_base' ], swaps: turns.map( row => [ row, 'solar_row' ] ) } );
	return { model, walls: wallsOf( 11, 2.6, 10 ), animate };

}

// An ice drill: a derrick over a frosty bore, a white tank of water beside it, the bit turning.
export function makeIceDrill( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-drill';
	model.add( pad() );
	const frost = new Mesh( new CylinderGeometry( 3, 3, 0.1, 24 ), new MeshStandardMaterial( { color: 0xeaf6ff, emissive: 0x6fa8c8, emissiveIntensity: 0.3, roughness: 0.3 } ) );
	frost.position.set( - 2, 0.36, 0 );
	model.add( frost );
	const steel = orange();
	const legs = [ [ - 4.5, - 2.5 ], [ 0.5, - 2.5 ], [ - 4.5, 2.5 ], [ 0.5, 2.5 ] ];
	for ( const [ x, z ] of legs ) model.add( strut( [ x, 0.3, z ], [ - 2, 10, 0 ], 0.18, steel ) );
	const head = box( 1.6, 1.2, 1.6, dark(), - 2, 9.6, 0 );
	model.add( head );
	const bit = new Group();
	bit.position.set( - 2, 0.3, 0 );
	bit.add( cylinder( 0.25, 0.25, 9, metal(), 10 ).translateY( 4.5 ) );
	for ( let i = 0; i < 3; i ++ ) bit.add( box( 1.6, 0.15, 0.3, metal(), 0, 1.5 + i * 2.5, 0 ).rotateY( i ) );
	model.add( bit );
	const tank = cylinder( 2, 2, 5, white(), 20 );
	tank.position.set( 4, 2.8, 0 );
	model.add( tank );
	const water = new Mesh( new CylinderGeometry( 2.05, 2.05, 0.4, 20 ), new MeshBasicMaterial( { color: 0x5ec8ff } ) );
	water.position.set( 4, 4.2, 0 );
	model.add( water );
	model.add( strut( [ - 1, 1, 0 ], [ 2.2, 1, 0 ], 0.25, metal() ) );
	const animate = ( dt, t, share ) => {

		bit.rotation.y += dt * 4 * share;

	};
	if ( art ) dress( model, 'drill', { body: [ 'drill_body' ], swaps: [ [ bit, 'drill_bit' ] ] } );
	return { model, walls: wallsOf( 11, 6, 7 ), animate };

}

// A smelter: a furnace hall with a glowing door and a tall stack, smoke rising as it works.
export function makeSmelter( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-smelter';
	model.add( pad() );
	model.add( box( 10, 6, 8, rust(), 0, 3.3, 0.5 ) );
	model.add( box( 10.4, 0.6, 8.4, dark(), 0, 6.6, 0.5 ) );
	const glow = new MeshBasicMaterial( { color: 0xff7a1a } );
	const door = box( 3.2, 3, 0.1, glow, 0, 2, - 3.62 );
	model.add( door );
	const stack = cylinder( 0.9, 1.1, 9, dark(), 14 );
	stack.position.set( 3, 9.5, 2.5 );
	model.add( stack );
	model.add( cylinder( 0.95, 0.95, 0.4, orange(), 14 ).translateX( 3 ).translateY( 12.5 ).translateZ( 2.5 ) );
	// Ore hopper on the side.
	const hopper = cylinder( 2.2, 0.8, 3, metal(), 4 );
	hopper.position.set( - 3.5, 8, - 1 );
	model.add( hopper );
	const puffs = [];
	const smoke = new MeshBasicMaterial( { color: 0x9a8a80, transparent: true, opacity: 0.35, depthWrite: false } );
	for ( let i = 0; i < 4; i ++ ) {

		const puff = new Mesh( new SphereGeometry( 1, 10, 8 ), smoke );
		puff.userData.phase = i / 4;
		model.add( puff );
		puffs.push( puff );

	}

	const animate = ( dt, t, share ) => {

		glow.color.setHSL( 0.07, 1, 0.35 + 0.2 * share * ( 0.8 + 0.2 * Math.sin( t * 9 ) ) );
		for ( const puff of puffs ) {

			const k = ( t * 0.25 + puff.userData.phase ) % 1;
			puff.position.set( 3 + k * 2, 14 + k * 9, 2.5 );
			puff.scale.setScalar( ( 0.8 + k * 2.5 ) * Math.max( 0.05, share ) );

		}

	};
	if ( art ) dress( model, 'smelter', { body: [ 'smelter' ], keep: [ door, ...puffs ] } );
	return { model, walls: wallsOf( 10.4, 7, 8.4 ), animate };

}

// A storage depot: stacked cargo containers.
export function makeDepot( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-depot';
	model.add( pad() );
	const colours = [ 0xd24a2a, 0x2a6fd2, 0xe0b028, 0x3a9a5a, 0xd8d8d8 ];
	let k = 0;
	for ( const [ x, y, z, turn ] of [ [ - 2.8, 0, - 2.6, 0 ], [ 2.8, 0, - 2.6, 0 ], [ - 2.8, 0, 2.6, 0 ], [ 2.8, 0, 2.6, 0 ], [ 0, 1, 0, 1 ] ] ) {

		const container = box( 5.4, 2.6, 2.4, new MeshStandardMaterial( { color: colours[ k ++ % colours.length ], roughness: 0.7, metalness: 0.35 } ), x, 1.6 + y * 2.6, z );
		if ( turn ) container.rotation.y = Math.PI / 2;
		model.add( container );

	}

	if ( art ) dress( model, 'depot', { body: [ 'depot' ] } );
	return { model, walls: wallsOf( 11.4, 5.5, 8 ) };

}

// A regolith digger: a rover with a bucket drum on an arm at each end (as the drum diggers made
// for the Moon and Mars are), turning a little and swinging its arms down to dig and up to dump.
export function makeDigger( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-digger';
	model.add( pad() );
	const rover = new Group();
	rover.position.y = 0.3;
	rover.add( box( 3, 1.1, 4, white(), 0, 1.55, 0 ), box( 3.1, 0.25, 4.1, orange(), 0, 2.2, 0 ) );
	const lying = ( mesh, x, y, z ) => {

		mesh.rotation.z = Math.PI / 2;
		mesh.position.set( x, y, z );
		return mesh;

	};
	for ( const x of [ - 1.95, 1.95 ] ) for ( const z of [ - 1.45, 1.45 ] ) rover.add( lying( cylinder( 0.75, 0.75, 0.6, dark(), 16 ), x, 0.75, z ) );
	const arms = [ - 1, 1 ].map( end => {

		const arm = new Group();
		arm.position.set( 0, 1.6, end * 2.2 );
		if ( end > 0 ) arm.rotation.y = Math.PI;
		const swing = new Group();
		swing.add( box( 2.4, 0.3, 2.4, orange(), 0, - 0.3, - 1.1 ) );
		swing.add( lying( cylinder( 0.75, 0.75, 2, metal(), 16 ), 0, - 0.9, - 2.2 ) );
		arm.add( swing );
		rover.add( arm );
		return swing;

	} );
	model.add( rover );
	// A heap of dug regolith.
	const heap = new Mesh( new SphereGeometry( 2.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2 ), rust() );
	heap.position.set( 3.6, 0.3, 3.6 );
	heap.scale.y = 0.6;
	model.add( heap );
	const animate = ( dt, t, share ) => {

		const k = t * 0.6 * share;
		rover.rotation.y = Math.sin( k * 0.5 ) * 0.35;
		arms[ 0 ].rotation.x = 0.25 + Math.sin( k * 2 ) * 0.3;
		arms[ 1 ].rotation.x = 0.25 + Math.sin( k * 2 + Math.PI ) * 0.3;

	};
	if ( art ) dress( model, 'digger', { body: [ 'digger_base' ], swaps: [ [ rover, 'digger' ], ...arms.map( arm => [ arm, 'digger_arm' ] ) ] } );
	return { model, walls: wallsOf( 7, 4.5, 8 ), animate };

}

// A fission reactor: a squat domed core behind a fence of radiator fins.
export function makeReactor( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-reactor';
	model.add( pad() );
	model.add( cylinder( 3.2, 3.6, 5, white(), 24 ).translateY( 2.8 ) );
	const dome = new Mesh( new SphereGeometry( 3.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2 ), white() );
	dome.position.y = 5.3;
	model.add( dome );
	model.add( cylinder( 3.3, 3.3, 0.5, new MeshStandardMaterial( { color: 0xffd23f, roughness: 0.5 } ), 24 ).translateY( 4 ) );
	const fin = new MeshStandardMaterial( { color: 0x3c4048, roughness: 0.4, metalness: 0.7, side: DoubleSide } );
	for ( let i = 0; i < 6; i ++ ) {

		const a = i / 6 * Math.PI * 2;
		const radiator = box( 0.15, 5, 3.4, fin, Math.cos( a ) * 5.2, 3, Math.sin( a ) * 5.2 );
		radiator.rotation.y = - a;
		model.add( radiator );

	}

	const core = new Mesh( new SphereGeometry( 0.5, 12, 8 ), new MeshBasicMaterial( { color: 0x7affd0 } ) );
	core.position.y = 8.3;
	model.add( core );
	const animate = ( dt, t ) => {

		core.scale.setScalar( 1 + 0.25 * Math.sin( t * 2 ) );

	};
	if ( art ) dress( model, 'reactor', { body: [ 'reactor' ], keep: [ core ] } );
	return { model, walls: wallsOf( 11, 6, 11 ), animate };

}

// The Sketchfab models two of the buildings are made round (About's credits; drive/public/rides/
// CREDITS-colony.md).
export const COLONY_CREDITS = [
	{ name: 'Mars colony lander', changes: 'rescaled, ladder left out, set on a deck made in Blender', credit: { title: 'Habitat Lander Pod', url: 'https://sketchfab.com/3d-models/habitat-lander-pod-9a55af34f7654097bd72f0642d83ccce', author: 'jmleach1987', license: 'CC Attribution', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } },
	{ name: 'Mars colony depot', changes: 'rescaled, simplified, stacked', credit: { title: 'Classic Shipping Container (Free/Gameready)', url: 'https://sketchfab.com/3d-models/classic-shipping-container-freegameready-772f4be391a245f699c54e6cf157c58d', author: 'Sebastian Webster', license: 'CC Attribution', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } },
];

// The colony's buildings as modelled in Blender (scripts/blender/mars-colony.py, colony-<id>.glb;
// two round Sketchfab models), put in place of the code's drawing as the Moon base's are
// (moon-base.js's dress): `body` parts where its fixed meshes were, `swaps` [ group, part ] into the
// groups that move (emptied first, but for groups swapped too), `keep` what glows or blinks on a
// timer. Without the file the code's drawing stays.
function dress( model, id, { body = [], swaps = [], keep = [] } ) {

	const kept = new Set( keep );
	const swapped = new Set( swaps.map( ( [ group ] ) => group ) );
	const clear = group => {

		for ( const child of [ ...group.children ] ) {

			if ( kept.has( child ) || swapped.has( child ) || child.isSprite ) continue;
			if ( child.isMesh ) {

				child.removeFromParent();
				child.geometry.dispose();

			} else if ( child.children.length ) {

				clear( child );
				if ( ! child.children.length ) child.removeFromParent();

			}

		}

	};
	model.userData.ready = loadArt( `colony-${ id }` ).then( art => {

		if ( ! art || ! model.parent ) return;
		const put = ( group, name ) => {

			const part = partOf( art, name );
			if ( ! part ) return;
			part.traverse( child => {

				child.userData.shared = true;

			} );
			group.add( part );

		};
		for ( const [ group, name ] of swaps ) {

			clear( group );
			put( group, name );

		}

		if ( body.length ) clear( model );
		for ( const name of body ) put( model, name );

	} );

}

// A soft round puff (the dust's).
let puffMap = null;
function puffTexture() {

	if ( puffMap ) return puffMap;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	const g = ctx.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	g.addColorStop( 0, 'rgba( 255, 255, 255, 1 )' );
	g.addColorStop( 0.5, 'rgba( 255, 255, 255, 0.5 )' );
	g.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	ctx.fillStyle = g;
	ctx.fillRect( 0, 0, 64, 64 );
	puffMap = new CanvasTexture( canvas );
	return puffMap;

}

// The ore on the car's roof: `size` lumps (1 to 4) in a little heap.
// A habitat (chapter 2): a white dome bedded in regolith berms, ringed with lit windows, its airlock
// tunnel to the south.
export function makeHabitat( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-habitat';
	model.add( pad() );
	const shell = white();
	const dome = new Mesh( new SphereGeometry( 5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2 ), shell );
	dome.position.y = 0.3;
	dome.scale.y = 0.8;
	model.add( dome );
	model.add( cylinder( 5.05, 5.05, 1.2, shell, 28 ).translateY( 0.9 ) );
	// Berms of regolith round its foot.
	const berm = new Mesh( new SphereGeometry( 5.9, 28, 8, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.18 ), new MeshStandardMaterial( { color: 0x9a5c3a, roughness: 1 } ) );
	berm.position.y = - 1.2;
	model.add( berm );
	const lit = new MeshBasicMaterial( { color: 0xffd98a } );
	for ( let i = 0; i < 10; i ++ ) {

		const a = i / 10 * Math.PI * 2;
		const pane = box( 1.1, 0.6, 0.1, lit, Math.cos( a ) * 4.6, 2.5, Math.sin( a ) * 4.6 );
		pane.rotation.y = Math.PI / 2 - a;
		pane.rotation.x = 0.35;
		model.add( pane );

	}

	const tunnel = cylinder( 1.3, 1.3, 3.2, white(), 14 );
	tunnel.rotation.x = Math.PI / 2;
	tunnel.position.set( 0, 1.5, - 5.6 );
	model.add( tunnel );
	model.add( box( 1.6, 2, 0.2, dark(), 0, 1.4, - 7.25 ) );
	model.add( strut( [ 2, 3.8, 1 ], [ 2, 6.4, 1 ], 0.08, metal() ) );
	const beacon = new Mesh( new SphereGeometry( 0.22, 10, 8 ), new MeshBasicMaterial( { color: GREEN } ) );
	beacon.position.set( 2, 6.5, 1 );
	model.add( beacon );
	const animate = ( dt, t ) => {

		beacon.visible = Math.sin( t * 2.2 ) > - 0.2;

	};
	if ( art ) dress( model, 'habitat', { body: [ 'habitat' ], keep: [ beacon ] } );
	return { model, walls: wallsOf( 10, 4.5, 12 ), animate };

}

// An oxygen plant (chapter 2): an electrolysis unit splitting water, two tall oxygen tanks with blue
// bands, pipes between, and a vent puffing.
export function makeOxygenPlant( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-electrolyser';
	model.add( pad() );
	const blue = new MeshStandardMaterial( { color: 0x2f7fd8, roughness: 0.4, metalness: 0.4 } );
	for ( const x of [ - 3.2, 0 ] ) {

		model.add( cylinder( 1.4, 1.4, 6.5, white(), 18 ).translateX( x ).translateY( 3.55 ).translateZ( 2.4 ) );
		model.add( new Mesh( new SphereGeometry( 1.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2 ), white() ).translateX( x ).translateY( 6.8 ).translateZ( 2.4 ) );
		model.add( cylinder( 1.43, 1.43, 0.5, blue, 18 ).translateX( x ).translateY( 5 ).translateZ( 2.4 ) );

	}

	const unit = box( 5.2, 3, 3.6, metal(), 2.4, 1.8, - 2.2 );
	model.add( unit );
	model.add( box( 5.3, 0.3, 3.7, blue, 2.4, 3.4, - 2.2 ) );
	const glow = new MeshBasicMaterial( { color: 0x7fd0ff } );
	for ( const x of [ 0.6, 1.8, 3, 4.2 ] ) model.add( box( 0.7, 0.5, 0.08, glow, x, 2.2, - 4.05 ) );
	for ( const x of [ - 3.2, 0 ] ) model.add( strut( [ x, 1.4, 1.1 ], [ 1.2, 1.4, - 0.4 ], 0.18, metal() ) );
	model.add( strut( [ 4.4, 3.4, - 1 ], [ 4.4, 6.2, - 1 ], 0.3, dark() ) );
	const puff = new Mesh( new SphereGeometry( 0.6, 12, 8 ), new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false } ) );
	puff.position.set( 4.4, 6.6, - 1 );
	model.add( puff );
	const animate = ( dt, t ) => {

		const k = ( t * 0.5 ) % 1;
		puff.position.y = 6.6 + k * 3;
		puff.scale.setScalar( 0.6 + k * 1.6 );
		puff.material.opacity = 0.35 * ( 1 - k );

	};
	if ( art ) dress( model, 'electrolyser', { body: [ 'electrolyser' ], keep: [ puff, ...model.children.filter( child => child.material === glow ) ] } );
	return { model, walls: wallsOf( 11, 7, 10 ), animate };

}

// A greenhouse (chapter 2): two long arched tunnels of glass, green and lit inside, on a pad.
export function makeGreenhouse( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-greenhouse';
	model.add( pad() );
	const glass = new MeshStandardMaterial( { color: 0xcfe8ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.38, side: DoubleSide, depthWrite: false } );
	const leaves = new MeshStandardMaterial( { color: 0x3fae4a, emissive: 0x2a8a30, emissiveIntensity: 0.55, roughness: 0.8 } );
	const lamps = new MeshBasicMaterial( { color: 0xff7ad8 } );
	for ( const x of [ - 3, 3 ] ) {

		const arch = new Mesh( new CylinderGeometry( 2.6, 2.6, 11, 20, 1, true, - Math.PI / 2, Math.PI ), glass );
		arch.rotation.x = Math.PI / 2;
		arch.rotation.z = 0;
		arch.position.set( x, 0.3, 0 );
		model.add( arch );
		for ( const z of [ - 5.5, 5.5 ] ) {

			const end = new Mesh( new CylinderGeometry( 2.6, 2.6, 0.1, 20, 1, false, - Math.PI / 2, Math.PI ), glass );
			end.rotation.x = Math.PI / 2;
			end.position.set( x, 0.3, z );
			model.add( end );

		}

		for ( const dx of [ - 1.2, 0, 1.2 ] ) model.add( box( 0.8, 0.7, 10, leaves, x + dx, 0.7, 0 ) );
		model.add( box( 0.12, 0.08, 10.4, lamps, x, 2.6, 0 ) );
		for ( const z of [ - 4, 0, 4 ] ) model.add( strut( [ x - 2.6, 0.3, z ], [ x + 2.6, 0.3, z ], 0.06, metal() ) );

	}

	if ( art ) dress( model, 'greenhouse', { body: [ 'greenhouse' ], keep: model.children.filter( child => child.material === leaves || child.material === lamps || child.material === glass ) } );
	return { model, walls: wallsOf( 12, 3, 11.5 ) };

}

export function makeOrePile( size ) {

	const model = new Group();
	model.name = 'mars-colony-ore';
	const stone = new MeshStandardMaterial( { color: 0x7a4632, roughness: 0.9 } );
	const glint = new MeshStandardMaterial( { color: 0xffb347, emissive: 0xff7a1a, emissiveIntensity: 0.6 } );
	const n = 3 + size * 3;
	for ( let i = 0; i < n; i ++ ) {

		const a = i * 2.4, r = 0.25 + ( i % 3 ) * 0.22;
		const lump = new Mesh( new IcosahedronGeometry( 0.22 + ( i % 4 ) * 0.04, 0 ), i % 5 === 0 ? glint : stone );
		lump.position.set( Math.cos( a ) * r, 0.18 + Math.floor( i / 6 ) * 0.22, Math.sin( a ) * r * 1.4 );
		lump.rotation.set( i, i * 2, i * 3 );
		model.add( lump );

	}

	return model;

}

// A research lab (chapter 3): a long white block with a glass front, a dish on its roof that turns to
// track the sky, and lit screens inside.
export function makeLab( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-lab';
	model.add( pad() );
	model.add( box( 9, 3.6, 6, white(), 0, 2.1, 0.8 ) );
	model.add( box( 9.1, 0.35, 6.1, orange(), 0, 4.05, 0.8 ) );
	const glass = new MeshBasicMaterial( { color: 0x8fd8ff } );
	model.add( box( 7, 1.6, 0.1, glass, 0, 2.4, - 2.25 ) );
	const dish = new Group();
	dish.position.set( 2.4, 4.3, 1.6 );
	dish.add( strut( [ 0, 0, 0 ], [ 0, 1.6, 0 ], 0.15, metal() ) );
	const bowl = new Mesh( new SphereGeometry( 1.6, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.32 ), new MeshStandardMaterial( { color: 0xf2f2f2, roughness: 0.4, metalness: 0.3, side: DoubleSide } ) );
	bowl.rotation.x = Math.PI * 0.75;
	bowl.position.y = 1.9;
	dish.add( bowl );
	model.add( dish );
	const animate = ( dt, t, share ) => {

		dish.rotation.y = t * 0.25 * share;

	};
	if ( art ) dress( model, 'lab', { body: [ 'lab' ], swaps: [ [ dish, 'lab_dish' ] ], keep: model.children.filter( child => child.material === glass ) } );
	return { model, walls: wallsOf( 9.5, 5, 7 ), animate };

}

// A big silo (chapter 3): three tall tanks banded orange, with a catwalk over them.
export function makeSilo( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-silo';
	model.add( pad() );
	for ( const [ x, z ] of [ [ - 2.8, - 1.6 ], [ 2.8, - 1.6 ], [ 0, 3 ] ] ) {

		model.add( cylinder( 2.3, 2.3, 9, white(), 20 ).translateX( x ).translateY( 4.8 ).translateZ( z ) );
		model.add( new Mesh( new SphereGeometry( 2.3, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2 ), white() ).translateX( x ).translateY( 9.3 ).translateZ( z ) );
		model.add( cylinder( 2.33, 2.33, 0.6, orange(), 20 ).translateX( x ).translateY( 7 ).translateZ( z ) );

	}

	model.add( strut( [ - 2.8, 10.4, - 1.6 ], [ 2.8, 10.4, - 1.6 ], 0.2, metal() ), strut( [ 0, 10.4, - 1.6 ], [ 0, 10.4, 3 ], 0.2, metal() ) );
	if ( art ) dress( model, 'silo', { body: [ 'silo' ] } );
	return { model, walls: wallsOf( 10.5, 10, 10 ) };

}

// A methane plant (chapter 3): a Sabatier reactor (a ribbed column), two round fuel tanks and a flare
// stack with a flame.
export function makeMethanePlant( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-methane';
	model.add( pad() );
	model.add( cylinder( 1.2, 1.2, 6, metal(), 16 ).translateX( - 3 ).translateY( 3.3 ).translateZ( 1.5 ) );
	for ( let i = 0; i < 5; i ++ ) model.add( cylinder( 1.4, 1.4, 0.25, dark(), 16 ).translateX( - 3 ).translateY( 1.2 + i * 1.1 ).translateZ( 1.5 ) );
	for ( const [ x, z ] of [ [ 1.6, - 2 ], [ 1.6, 2.6 ] ] ) {

		model.add( new Mesh( new SphereGeometry( 2.1, 20, 14 ), white() ).translateX( x ).translateY( 3 ).translateZ( z ) );
		for ( const dx of [ - 1.2, 1.2 ] ) model.add( strut( [ x + dx, 0.3, z ], [ x + dx * 0.6, 1.6, z ], 0.12, metal() ) );

	}

	model.add( strut( [ - 3, 4, 1.5 ], [ 1.6, 3, - 2 ], 0.15, metal() ) );
	model.add( strut( [ 4.6, 0.3, - 4.4 ], [ 4.6, 8, - 4.4 ], 0.22, dark() ) );
	const flame = new Mesh( new SphereGeometry( 0.5, 10, 8 ), new MeshBasicMaterial( { color: 0x6fb6ff, transparent: true, opacity: 0.85, depthWrite: false } ) );
	flame.position.set( 4.6, 8.4, - 4.4 );
	model.add( flame );
	const animate = ( dt, t, share ) => {

		flame.visible = share > 0.05;
		flame.scale.set( 1, 1.4 + Math.sin( t * 11 ) * 0.35, 1 );

	};
	if ( art ) dress( model, 'methane', { body: [ 'methane' ], keep: [ flame ] } );
	return { model, walls: wallsOf( 11, 6, 10 ), animate };

}

// An auto-hauler (chapter 3): a robot dump truck parked on its charging pad, rocking as it loads,
// with an amber light turning on its cab.
export function makeHauler( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-hauler';
	model.add( pad() );
	const truck = new Group();
	truck.position.y = 0.3;
	truck.add( box( 3, 1, 7, dark(), 0, 1.4, 0 ) );
	truck.add( box( 2.8, 1.6, 1.8, white(), 0, 2.6, - 2.4 ) );
	const bed = box( 3.2, 1.4, 4.4, orange(), 0, 2.6, 1.1 );
	truck.add( bed );
	for ( const x of [ - 1.7, 1.7 ] ) for ( const z of [ - 2.4, 0.4, 2.6 ] ) {

		const wheel = cylinder( 0.75, 0.75, 0.6, dark(), 14 );
		wheel.rotation.z = Math.PI / 2;
		wheel.position.set( x, 0.75, z );
		truck.add( wheel );

	}

	const lamp = new Mesh( new SphereGeometry( 0.25, 10, 8 ), new MeshBasicMaterial( { color: 0xffb02a } ) );
	lamp.position.set( 0, 3.6, - 2.4 );
	truck.add( lamp );
	model.add( truck );
	const animate = ( dt, t, share ) => {

		truck.position.z = Math.sin( t * 0.4 * share ) * 1.5;
		lamp.visible = Math.sin( t * 6 ) > 0;

	};
	if ( art ) dress( model, 'hauler', { body: [ 'hauler_pad' ], swaps: [ [ truck, 'hauler' ] ], keep: [ lamp ] } );
	return { model, walls: wallsOf( 4, 4, 9 ), animate };

}

// The spaceport (chapter 5): a launch pad with its tower and a rocket on it, that lifts off now and
// then and comes back down (a launch to Earth).
export function makeSpaceport( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-spaceport';
	model.add( pad() );
	model.add( cylinder( 5.4, 5.6, 0.8, new MeshStandardMaterial( { color: 0x5a5e66, roughness: 0.8 } ), 28 ).translateY( 0.6 ) );
	model.add( box( 1.4, 20, 1.4, orange(), 4.4, 10.8, 0 ) );
	for ( let y = 3; y < 20; y += 4 ) model.add( strut( [ 4.4, y, 0 ], [ 1.2, y, 0 ], 0.12, metal() ) );
	const rocket = new Group();
	rocket.position.y = 1;
	rocket.add( cylinder( 1.2, 1.2, 12, white(), 20 ).translateY( 6 ) );
	rocket.add( new Mesh( new CylinderGeometry( 0.05, 1.2, 3.4, 20 ), white() ).translateY( 13.7 ) );
	rocket.add( cylinder( 1.22, 1.22, 0.8, orange(), 20 ).translateY( 9.5 ) );
	for ( let i = 0; i < 4; i ++ ) {

		const a = i / 4 * Math.PI * 2;
		const fin = box( 0.12, 2.4, 1.6, dark(), Math.cos( a ) * 1.4, 1.4, Math.sin( a ) * 1.4 );
		fin.rotation.y = - a;
		rocket.add( fin );

	}

	const flame = new Mesh( new CylinderGeometry( 0.9, 0.1, 5, 12 ), new MeshBasicMaterial( { color: 0xffb347, transparent: true, opacity: 0.85, depthWrite: false } ) );
	flame.position.y = - 2.4;
	flame.visible = false;
	rocket.add( flame );
	model.add( rocket );
	// A launch every LAUNCH s: up for 12 s, gone, then back down for 10.
	const LAUNCH = 90;
	const animate = ( dt, t ) => {

		const k = t % LAUNCH;
		if ( k < 12 ) {

			rocket.position.y = 1 + 0.9 * k * k;
			flame.visible = true;

		} else if ( k < 70 ) {

			rocket.visible = false;
			flame.visible = false;

		} else if ( k < 80 ) {

			rocket.visible = true;
			const left = 80 - k;
			rocket.position.y = 1 + 1.4 * left * left;
			flame.visible = true;

		} else {

			rocket.visible = true;
			rocket.position.y = 1;
			flame.visible = false;

		}

		flame.scale.y = 1 + Math.sin( t * 20 ) * 0.15;

	};
	if ( art ) dress( model, 'spaceport', { body: [ 'spaceport' ], swaps: [ [ rocket, 'rocket' ] ], keep: [ flame ] } );
	return { model, walls: wallsOf( 11, 2, 11 ), animate };

}

// A terraformer (chapter 5): a tall factory stack venting greenhouse gas, a plume rising off it.
export function makeTerraformer( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-terraformer';
	model.add( pad() );
	model.add( box( 8, 4, 7, metal(), 0, 2.3, 1 ) );
	model.add( cylinder( 1.6, 2.2, 16, white(), 20 ).translateX( - 2 ).translateY( 8 ).translateZ( - 2 ) );
	model.add( cylinder( 1.65, 1.65, 0.8, new MeshStandardMaterial( { color: 0x3fae4a, roughness: 0.5 } ), 20 ).translateX( - 2 ).translateY( 13 ).translateZ( - 2 ) );
	const puffs = [];
	const map = puffTexture();
	for ( let i = 0; i < 6; i ++ ) {

		const puff = new Sprite( new SpriteMaterial( { map, color: 0xd8e8f0, transparent: true, opacity: 0.5, depthWrite: false } ) );
		model.add( puff );
		puffs.push( puff );

	}

	const animate = ( dt, t, share ) => {

		puffs.forEach( ( puff, i ) => {

			const k = ( t * 0.12 + i / puffs.length ) % 1;
			puff.visible = share > 0.05;
			puff.position.set( - 2 + k * 4, 16.5 + k * 18, - 2 + k * 2 );
			puff.scale.setScalar( 3 + k * 10 );
			puff.material.opacity = 0.5 * ( 1 - k );

		} );

	};
	if ( art ) dress( model, 'terraformer', { body: [ 'terraformer' ] } );
	return { model, walls: wallsOf( 9, 6, 9 ), animate };

}

// How far terraforming has turned Mars's sky (body.terraform's k, 0 to 1) at meter `total`: pink by the
// Pink sky stage, blue by Blue noon.
export function terraSky( total ) {

	const stages = [ [ 0, 0 ], [ 20000, 0.08 ], [ 100000, 1 / 3 ], [ 400000, 1 ] ];
	for ( let i = 1; i < stages.length; i ++ ) {

		const [ a, ka ] = stages[ i - 1 ], [ b, kb ] = stages[ i ];
		if ( total < b ) return ka + ( kb - ka ) * Math.max( 0, total - a ) / ( b - a );

	}

	return 1;

}

// The stores and the beacon (the redesign), modelled in Sculta (scripts/sculta/colony-<id>.sculta,
// rides/colony-<id>.glb): a maker for kind `id`, or null for the code's own drawing.
const STORE_ART = [ 'beacon', 'tank', 'yard', 'rack', 'gastank', 'pantry', 'warehouse', 'glassworks', 'workshop', 'plastics', 'fab', 'monument', 'rail', 'dome' ];
// A building site: scaffolding round a slab, a stack of materials, and striped barriers.
export function makeSite() {

	const model = new Group();
	model.name = 'mars-colony-site';
	model.add( pad() );
	const pole = new MeshStandardMaterial( { color: 0xf2b632, roughness: 0.6, metalness: 0.4 } );
	const dark = new MeshStandardMaterial( { color: 0x3a3632, roughness: 0.9 } );
	const slab = box( 8, 0.4, 8, new MeshStandardMaterial( { color: 0x8d8a86, roughness: 0.95 } ), 0, 0.45, 0 );
	model.add( slab );
	for ( const [ x, z ] of [ [ - 4, - 4 ], [ 4, - 4 ], [ - 4, 4 ], [ 4, 4 ] ] ) model.add( box( 0.3, 7, 0.3, pole, x, 3.7, z ) );
	for ( const y of [ 3.2, 7 ] ) for ( const [ x, z, w, d ] of [ [ 0, - 4, 8.3, 0.25 ], [ 0, 4, 8.3, 0.25 ], [ - 4, 0, 0.25, 8.3 ], [ 4, 0, 0.25, 8.3 ] ] ) model.add( box( w, 0.25, d, pole, x, y, z ) );
	// (A half-built wall inside, and what's waiting to go up.)
	model.add( box( 6, 2.6, 0.5, new MeshStandardMaterial( { color: 0xc9c4bc, roughness: 0.8 } ), 0, 1.9, - 2.4 ) );
	model.add( box( 0.5, 1.6, 4, new MeshStandardMaterial( { color: 0xc9c4bc, roughness: 0.8 } ), - 2.75, 1.4, - 0.3 ) );
	for ( let i = 0; i < 3; i ++ ) model.add( box( 2.4, 0.5, 1.2, new MeshStandardMaterial( { color: 0xa9aeb6, roughness: 0.4, metalness: 0.8 } ), 1.6, 0.9 + i * 0.52, 1.8 ) );
	for ( const x of [ - 3, 0, 3 ] ) {

		model.add( box( 2.2, 0.35, 0.2, pole, x, 1.1, 5.6 ), box( 0.9, 0.36, 0.22, dark, x, 1.1, 5.6 ) );
		for ( const dx of [ - 0.9, 0.9 ] ) model.add( box( 0.15, 1.1, 0.15, dark, x + dx, 0.55, 5.6 ) );

	}
	const sign = makeLabel( '🚧', '#ffcf80', 256 );
	sign.scale.set( 5, 5, 1 );
	sign.position.set( 0, 10, 0 );
	model.add( sign );
	return { model, walls: wallsOf( 9, 4, 9 ) };

}
// A far place's flag: a tall pole with a pennant.
function makeFlag() {

	const model = new Group();
	model.add( box( 0.3, 10, 0.3, new MeshStandardMaterial( { color: 0xe8e2da, roughness: 0.5, metalness: 0.5 } ), 0, 5, 0 ) );
	const cloth = new Mesh( new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, 10, 0, 0, 7.4, 0, 4.2, 8.7, 0 ] ), 3 ) ), new MeshBasicMaterial( { color: 0xb46bff, side: DoubleSide } ) );
	model.add( cloth );
	model.add( box( 1.6, 0.4, 1.6, new MeshStandardMaterial( { color: 0x5a5048, roughness: 0.9 } ), 0, 0.2, 0 ) );
	return model;

}
// What's lying out on the plain at an event: a supply pod under its parachute, a meteor in its
// crater, a rover stuck in the sand, or a pile of blown sand to clear.
function makeEventProp( k ) {

	const model = new Group();
	const metal = new MeshStandardMaterial( { color: 0xd9dde2, roughness: 0.45, metalness: 0.6 } );
	if ( k === 'pod' ) {

		const pod = new Mesh( new CylinderGeometry( 1.2, 1.7, 2.4, 10 ), metal );
		pod.position.y = 1.2;
		const band = new Mesh( new CylinderGeometry( 1.5, 1.56, 0.5, 10 ), new MeshStandardMaterial( { color: 0xe8741e, roughness: 0.6 } ) );
		band.position.y = 1.3;
		const chute = new Mesh( new SphereGeometry( 3.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2 ), new MeshStandardMaterial( { color: 0xf4f0e8, roughness: 0.9, side: DoubleSide } ) );
		chute.scale.y = 0.35;
		chute.position.set( 4.5, 0.1, 2 );
		chute.rotation.z = 0.25;
		model.add( pod, band, chute );

	} else if ( k === 'meteor' ) {

		const rim = new Mesh( new TorusGeometry( 5, 1.1, 6, 18 ), new MeshStandardMaterial( { color: 0x6a4030, roughness: 1, flatShading: true } ) );
		rim.rotation.x = Math.PI / 2;
		rim.scale.z = 0.5;
		const rock = new Mesh( new IcosahedronGeometry( 1.7, 0 ), new MeshStandardMaterial( { color: 0x2a2420, roughness: 0.8, flatShading: true, emissive: 0xff5a1e, emissiveIntensity: 0.55 } ) );
		rock.position.y = 0.7;
		model.add( rim, rock );

	} else if ( k === 'rover' ) {

		const body = box( 3.2, 1.1, 2, metal, 0, 1.3, 0 );
		body.rotation.z = 0.16;
		const mast = box( 0.2, 1.8, 0.2, metal, 0.9, 2.6, 0 );
		const lamp = new Mesh( new SphereGeometry( 0.3, 8, 6 ), new MeshBasicMaterial( { color: 0xff4d4d } ) );
		lamp.position.set( 0.9, 3.6, 0 );
		model.add( body, mast, lamp );
		const tyre = new MeshStandardMaterial( { color: 0x2a2a2a, roughness: 0.95 } );
		for ( const [ x, z ] of [ [ - 1.2, - 1.2 ], [ 1.2, - 1.2 ], [ - 1.2, 1.2 ], [ 1.2, 1.2 ] ] ) {

			const wheel = new Mesh( new CylinderGeometry( 0.7, 0.7, 0.5, 10 ), tyre );
			wheel.rotation.x = Math.PI / 2;
			wheel.position.set( x, x < 0 ? 0.35 : 0.6, z );
			model.add( wheel );

		}

	} else {

		for ( const [ x, z, r ] of [ [ 5.5, 5, 2 ], [ 7.5, 4, 1.4 ], [ 6, 7, 1.2 ] ] ) {

			const drift = new Mesh( new SphereGeometry( r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2 ), new MeshStandardMaterial( { color: 0xc98a5a, roughness: 1 } ) );
			drift.scale.y = 0.45;
			drift.position.set( x, 0, z );
			model.add( drift );

		}

	}
	return model;

}
// What a building's made, for the stack beside it: [ shape, colour, glow ].
const PILES = {
	water: [ 'drum', 0x3a8fe0 ], fuel: [ 'drum', 0xe8741e ], oxygen: [ 'drum', 0xdfeaf2 ],
	ore: [ 'rock', 0x8a4526 ], metals: [ 'rock', 0xa05cf0, 0x40107a ],
	steel: [ 'bar', 0xa9aeb6 ], parts: [ 'bar', 0x566070 ], glass: [ 'pane', 0x7fe3f5, 0x0e4a58 ],
	food: [ 'crate', 0x5c9a45 ], plastics: [ 'crate', 0xf05a9a ], electronics: [ 'crate', 0x2fbf73, 0x0a5a30 ],
};
function makePile( res ) {

	const [ shape, colour, glow ] = PILES[ res ];
	const material = new MeshStandardMaterial( { color: colour, roughness: shape === 'bar' ? 0.35 : 0.7, metalness: shape === 'bar' ? 0.8 : 0.15, flatShading: shape === 'rock', ...glow ? { emissive: glow, emissiveIntensity: 0.8 } : {} } );
	const geometry = {
		drum: () => new CylinderGeometry( 0.55, 0.55, 1.2, 12 ),
		rock: () => new IcosahedronGeometry( 0.75, 0 ),
		bar: () => new BoxGeometry( 2.2, 0.45, 0.7 ),
		pane: () => new BoxGeometry( 1.8, 1.3, 0.12 ),
		crate: () => new BoxGeometry( 1.1, 1, 1.1 ),
	}[ shape ]();
	const high = shape === 'drum' ? 1.2 : shape === 'bar' ? 0.45 : shape === 'pane' ? 0 : shape === 'rock' ? 0.9 : 1;
	const wide = shape === 'bar' ? 0.8 : shape === 'pane' ? 0.3 : 1.25;
	const pile = new Group();
	pile.name = 'pile-' + res;
	// Three along the ground, two on them, one on top (panes lean in a row instead).
	const spots = shape === 'pane' ? [ 0, 1, 2, 3, 4, 5 ].map( i => [ 0, 0.65, ( i - 2.5 ) * wide ] ) : [ [ 0, 0, - wide ], [ 0, 0, 0 ], [ 0, 0, wide ], [ 0, high, - wide / 2 ], [ 0, high, wide / 2 ], [ 0, high * 2, 0 ] ].map( ( [ x, y, z ] ) => [ x, y + ( shape === 'pane' ? 0 : high / 2 ), z ] );
	for ( const [ x, y, z ] of spots ) {

		const piece = new Mesh( geometry, material );
		piece.position.set( x, y, z );
		if ( shape === 'pane' ) piece.rotation.x = 0.2;
		if ( shape === 'rock' ) piece.rotation.set( x + z, y * 2, z );
		piece.visible = false;
		pile.add( piece );

	}
	return pile;

}

function makeStore( id ) {

	if ( ! STORE_ART.includes( id ) ) return null;
	return () => {

		const model = new Group();
		model.name = 'colony-' + id;
		loadArt( 'colony-' + id ).then( art => {

			if ( ! art ) {

				model.add( makeDepot().model );
				return;

			}
			art.traverse( node => {

				if ( node.isMesh ) node.userData.shared = true;

			} );
			const copy = art.clone();
			// (Modelled about 9 m across; the older buildings fill their 12 m pads.)
			if ( id !== 'beacon' ) copy.scale.setScalar( id === 'dome' ? 1.5 : 1.3 );
			model.add( copy );

		} );
		const walls = id === 'beacon' ? null : wallsOf( 10, 5, 10 );
		return { model, walls };

	};

}
