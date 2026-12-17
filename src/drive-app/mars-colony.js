import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, EdgesGeometry, Group, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three';
import { box, cylinder, strut } from './hardware.js';
import { placeOn } from './world-hardware.js';
import { loadArt, partOf } from './rides/art.js';
import { COLONY, GRID, HQ, ICE, QUARRY, ROCKS, SMASH, cellMiddle, kindOf, levelOf, offsetOf, placeAt } from './colony-rules.js';

// Your Mars colony, drawn (docs/world-drive.md, "Your Mars colony"; colony-rules.js, colony.js): the
// grid on the plain by Jezero, its ice, the lander you came in (the HQ, with its unloading ring) and
// what you've built, each on its own cell; and out on the plain the quarry, its rocks to smash. A
// green beam over the HQ and an orange one over the quarry find them from far off.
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
// The quarry's rocks are built within ROCKS_NEAR m of its middle.
const ROCKS_NEAR = 1400;
// Unloading: in the HQ's ring, slower than SLOW m/s; again once REARM m further off. The button
// shows within OFFER m more.
const SLOW = 14;
const REARM = 20;
const OFFER = 40;
// Smashing: a rock this close (m, past its edge and the car's half-length) along the way the car's
// going within LOOK s.
const CAR_HALF = 2.2;
const LOOK = 0.15;
const GREEN = 0x5dff7a;
const GREEN_CSS = '#5dff7a';
const ORANGE = 0xff8a3d;
const ORANGE_CSS = '#ffa060';
const GRAVITY = 3.71;

// bodyOf( id ): a world's body; colony(): colony.js's colonyNow(); gone( id ): whether a rock's down
// (rockGone); load(): ore on the truck; carObject(): the car's pivot (the ore rides on its roof);
// onSmash( rock ): a rock driven into fast enough: true if it broke onto the truck; onUnload(): in
// the HQ's ring with ore on.
export function createMarsColony( { bodyOf, colony = () => null, gone = () => false, load = () => 0, carObject = () => null, onSmash = () => false, onUnload = () => {}, onRefused = () => {} } ) {

	let world = null;
	const built = new Map();
	const beams = new Map();
	const colliders = new Group();
	colliders.name = 'mars-colony-colliders';
	const chunks = [];
	let grid = null;
	let rocks = null;
	let since = 1;
	let armed = true;
	let offered = null;
	let pile = null;
	let last = null;
	let refusedAt = 0;

	// The colony's own frame (x east, y up, z south, from the ground at its middle), for the overhead
	// view's camera; and the marks it puts on the grid (a cell's square, a building's ghost).
	let anchor = null;
	let mark = null;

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
		const colour = { ok: GREEN, bad: 0xff4d4d, chosen: 0xffffff }[ look ] ?? GREEN;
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

			const makers = { solar: makeSolarArray, drill: makeIceDrill, smelter: makeSmelter, depot: makeDepot, digger: makeDigger, reactor: makeReactor, habitat: makeHabitat, electrolyser: makeOxygenPlant, greenhouse: makeGreenhouse };
			const ghost = ( makers[ kind ] ?? makeDepot )( { art: false } ).model;
			ghost.traverse( child => {

				if ( ! child.material ) return;
				child.material = new MeshBasicMaterial( { color: colour, transparent: true, opacity: 0.35, depthWrite: false } );

			} );
			ghost.position.set( east, groundAt( east, north ), - north );
			ghost.rotation.y = Math.PI;
			model.add( ghost );

		}

		anchor.add( model );
		mark = model;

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
		const here = offsetOf( focus );
		const fromHQ = Math.hypot( here.east, here.north );
		const fromQuarry = Math.hypot( here.east - QUARRY.east, here.north - QUARRY.north );
		const now = colony();
		since += dt;
		const look = since >= 0.5;
		if ( look ) since = 0;

		// The colony: its grid, lander and buildings near the car.
		if ( fromHQ < NEAR ) {

			if ( ! grid ) makeGrid( body );
			if ( look && now ) {

				const parts = partsOf( now );
				for ( const [ key, part ] of parts ) if ( ! built.has( key ) ) build( body, key, part );
				for ( const key of [ ...built.keys() ] ) if ( ! parts.has( key ) ) drop( key );

			}

		} else if ( fromHQ > FAR ) {

			for ( const key of [ ...built.keys() ] ) drop( key );
			dropGrid();

		}

		// Animate what's built, by how well it's powered.
		const share = now ? powerShare( now ) : 1;
		for ( const one of built.values() ) one.animate?.( dt, t, share );
		if ( look && now ) built.get( 'hq' )?.meter?.show( now, share );

		// The beams.
		beamNear( body, 'hq', fromHQ, { east: 0, north: 0 }, `${ levelOf( now ).icon } Your Mars colony`, GREEN, GREEN_CSS, 140 );
		beamNear( body, 'quarry', fromQuarry, QUARRY, '⛏️ Quarry: smash rocks for ore', ORANGE, ORANGE_CSS, QUARRY.radius + 40 );

		// The quarry's rocks.
		if ( fromQuarry < ROCKS_NEAR ) {

			if ( ! rocks ) makeRocks( body );
			if ( look ) keepRocks();
			if ( car ) smashing( here, speed, car );

		} else if ( fromQuarry > ROCKS_NEAR * 1.2 ) dropRocks();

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

		offered = ore && armed ? { id: 'unload', d: fromHQ, near: fromHQ < HQ.reach + OFFER, icon: '🪨', name: 'Unload ore', ore } : null;
		keepPile();

	}

	// What's drawn for the colony: key → { kind, x, y } (the lander and its ring always).
	function partsOf( now ) {

		const parts = new Map( [ [ 'hq', { kind: 'hq', x: HQ.x + HQ.w / 2 - 0.5, y: HQ.y + HQ.h / 2 - 0.5 } ], [ 'zone', { kind: 'zone', x: 0, y: 0 } ] ] );
		for ( const place of now.places ) parts.set( `${ place.k }@${ place.x },${ place.y }`, { kind: place.k, x: place.x, y: place.y } );
		return parts;

	}

	function build( body, key, part ) {

		const makers = { hq: makeLander, solar: makeSolarArray, drill: makeIceDrill, smelter: makeSmelter, depot: makeDepot, digger: makeDigger, reactor: makeReactor, habitat: makeHabitat, electrolyser: makeOxygenPlant, greenhouse: makeGreenhouse };
		if ( part.kind === 'zone' ) {

			const model = makeRing( body, HQ.reach );
			body.group.add( model );
			built.set( key, { model } );
			return;

		}

		const made = ( makers[ part.kind ] ?? makeDepot )();
		const { east, north } = cellMiddle( part.x, part.y );
		const spot = placeAt( east, north );
		// The cell's pad under it, then the building, facing south (toward the drop-in).
		placeOn( body, made.model, spot.lat, spot.lon, 180, - 0.05 );
		body.group.add( made.model );
		if ( made.walls ) {

			placeOn( body, made.walls, spot.lat, spot.lon, 180, - 0.05 );
			colliders.add( made.walls );
			if ( ! colliders.parent ) body.group.add( colliders );

		}

		if ( made.meterAt ) {

			made.meter = makeMeter();
			made.meter.sprite.position.set( 0, made.meterAt, 0 );
			made.model.add( made.meter.sprite );

		}

		built.set( key, made );

	}

	function drop( key ) {

		const one = built.get( key );
		if ( ! one ) return;
		dispose( one.model );
		if ( one.walls ) dispose( one.walls );
		built.delete( key );
		if ( ! colliders.children.length ) colliders.removeFromParent();

	}

	// The grid: faint lines over the plain, the ice cells pale, each draped on the ground.
	function makeGrid( body ) {

		const model = new Group();
		model.name = 'mars-colony-grid';
		const h0 = body.heightAt( COLONY.lat, COLONY.lon ) ?? 0;
		const ground = ( east, north ) => {

			const at = placeAt( east, north );
			return ( body.heightAt( at.lat, at.lon ) ?? h0 ) - h0;

		};

		const half = GRID.size * GRID.cell / 2;
		const points = [];
		for ( let i = 0; i <= GRID.size; i ++ ) {

			const a = - half + i * GRID.cell;
			for ( let s = 0; s < GRID.size * 2; s ++ ) {

				const b0 = - half + s * GRID.cell / 2, b1 = b0 + GRID.cell / 2;
				points.push( a, ground( a, b0 ) + 0.12, - b0, a, ground( a, b1 ) + 0.12, - b1 );
				points.push( b0, ground( b0, a ) + 0.12, - a, b1, ground( b1, a ) + 0.12, - a );

			}

		}

		const lines = new BufferGeometry();
		lines.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
		model.add( new LineSegments( lines, new LineBasicMaterial( { color: 0xfff0dc, transparent: true, opacity: 0.32, depthWrite: false } ) ) );
		const ice = new MeshStandardMaterial( { color: 0xe8f6ff, emissive: 0x3a6a88, emissiveIntensity: 0.25, roughness: 0.4, transparent: true, opacity: 0.85 } );
		for ( const [ x, y ] of ICE ) {

			const { east, north } = cellMiddle( x, y );
			const patch = drape( ( de, dn ) => ground( east + de, north + dn ) + 0.18, GRID.cell - 1.2, 6 );
			patch.material = ice;
			patch.position.set( east, 0, - north );
			model.add( patch );

		}

		placeOn( body, model, COLONY.lat, COLONY.lon, 0, 0 );
		// placeOn turns it by the ground's up; its y is the height over the colony's middle.
		body.group.add( model );
		grid = model;

	}

	function dropGrid() {

		if ( ! grid ) return;
		dispose( grid );
		grid = null;

	}

	// The quarry's rocks: one InstancedMesh, the gone ones scaled to nothing; their colliders boxes.
	function makeRocks( body ) {

		const geometry = new IcosahedronGeometry( 0.5, 1 );
		const p = geometry.attributes.position;
		for ( let i = 0; i < p.count; i ++ ) {

			const v = new Vector3().fromBufferAttribute( p, i );
			const k = 0.82 + 0.36 * Math.abs( Math.sin( v.x * 9.1 + v.y * 4.7 ) * Math.cos( v.z * 7.3 ) );
			p.setXYZ( i, v.x * k, v.y * k * 0.75, v.z * k );

		}

		geometry.computeVertexNormals();
		const material = new MeshStandardMaterial( { color: 0x7a4632, roughness: 0.9, metalness: 0.15, emissive: 0x3a1204, emissiveIntensity: 0.35 } );
		const mesh = new InstancedMesh( geometry, material, ROCKS.length );
		mesh.name = 'mars-colony-rocks';
		const veins = new InstancedMesh( new SphereGeometry( 0.12, 6, 4 ), new MeshBasicMaterial( { color: 0xffb347 } ), ROCKS.length * 3 );
		const group = new Group();
		group.add( mesh, veins );
		const walls = new Group();
		walls.name = 'mars-colony-rock-walls';
		const hidden = new MeshBasicMaterial( { visible: false } );
		const frames = [];
		for ( const rock of ROCKS ) {

			const frame = new Group();
			const spot = placeAt( rock.east, rock.north );
			placeOn( body, frame, spot.lat, spot.lon, rock.yaw, - rock.size * 0.15 );
			frames.push( frame );
			const wall = box( rock.size * 0.85, rock.size * 0.8, rock.size * 0.85, hidden, 0, rock.size * 0.4, 0 );
			placeOn( body, wall, spot.lat, spot.lon, rock.yaw, - rock.size * 0.15 );
			wall.updateMatrix();
			// (A box placed as the frame is, lifted by half its height in the frame's up.)
			wall.translateY( rock.size * 0.4 );
			wall.userData.rock = rock.id;
			walls.add( wall );

		}

		body.group.add( group );
		colliders.add( walls );
		if ( ! colliders.parent ) body.group.add( colliders );
		rocks = { group, mesh, veins, walls, frames, shown: new Map() };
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
			m.multiply( new Matrix4().makeTranslation( 0, 0.35, 0 ) );
			rocks.mesh.setMatrixAt( i, m );
			for ( let k = 0; k < 3; k ++ ) {

				const a = ( i * 3 + k ) * 2.4;
				v.set( Math.cos( a ) * 0.42, 0.3 + 0.12 * k, Math.sin( a ) * 0.42 ).multiplyScalar( rock.size );
				m.compose( v.applyQuaternion( frame.quaternion ).add( frame.position ), q, s.setScalar( up ? rock.size * 0.9 : 0 ) );
				rocks.veins.setMatrixAt( i * 3 + k, m );

			}

			const wall = rocks.walls.children[ i ];
			wall.scale.setScalar( up ? 1 : 0.0001 );
			wall.updateMatrixWorld( true );

		} );

		if ( changed ) {

			rocks.mesh.instanceMatrix.needsUpdate = true;
			rocks.veins.instanceMatrix.needsUpdate = true;
			rocks.mesh.computeBoundingSphere();
			rocks.veins.computeBoundingSphere();

		}

	}

	function dropRocks() {

		if ( ! rocks ) return;
		dispose( rocks.group );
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

			if ( gone( rock.id ) ) continue;
			const re = rock.east - here.east, rn = rock.north - here.north;
			const ahead = re * ue + rn * un;
			const across = Math.abs( re * un - rn * ue );
			const radius = rock.size / 2;
			if ( across > radius + 1.2 || ahead < - radius || ahead - radius - CAR_HALF > Math.abs( speed ) * LOOK + 0.6 ) continue;
			if ( onSmash( rock ) ) burst( rock, ue, un, Math.abs( speed ) );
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
		const stone = new MeshStandardMaterial( { color: 0x7a4632, roughness: 0.9, transparent: true } );
		const glint = new MeshStandardMaterial( { color: 0xffb347, emissive: 0xff7a1a, emissiveIntensity: 0.8, transparent: true } );
		const pieces = [];
		const n = 10 + Math.round( rock.size * 2 );
		for ( let i = 0; i < n; i ++ ) {

			const size = rock.size * ( 0.06 + Math.random() * 0.1 );
			const piece = new Mesh( new IcosahedronGeometry( size, 0 ), i % 4 === 0 ? glint : stone );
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
		for ( let i = 0; i < 7; i ++ ) {

			const one = new Sprite( puff );
			const a = i / 7 * Math.PI * 2;
			one.position.set( Math.cos( a ) * rock.size * 0.4, rock.size * ( 0.3 + 0.1 * ( i % 3 ) ), Math.sin( a ) * rock.size * 0.4 );
			one.scale.setScalar( rock.size * 1.2 );
			one.userData.out = new Vector3( Math.cos( a ), 0.25, Math.sin( a ) );
			dust.add( one );

		}

		model.add( dust );
		body.group.add( model );
		chunks.push( { model, pieces, dust, puff, age: 0, materials: [ stone, glint ] } );

	}

	function moveChunks( dt ) {

		for ( const one of [ ...chunks ] ) {

			one.age += dt;
			for ( const piece of one.pieces ) {

				const v = piece.userData.v;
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
			sign.scale.set( 0.34, 0.085, 1 );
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
		if ( sign ) sign.visible = d > hide;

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
		const car = ore ? carObject() : null;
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
		setWorld,
		update,
		colliders,
		offer: () => world === COLONY.world ? offered : null,
		unloadNow,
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

function dispose( object ) {

	object.removeFromParent();
	object.traverse( child => {

		// (The Blender art's geometry and materials are shared by every copy: left be.)
		if ( child.userData.shared ) return;
		child.geometry?.dispose();
		for ( const material of [ child.material ].flat() ) {

			if ( material?.userData.shared ) continue;
			material?.map?.dispose();
			material?.dispose?.();

		}

	} );

}

// A square of ground `size` m across, `steps` cells a side, its corners at heights( de, dn ).
function drape( heights, size, steps ) {

	const points = [], index = [];
	for ( let i = 0; i <= steps; i ++ ) for ( let j = 0; j <= steps; j ++ ) {

		const de = ( i / steps - 0.5 ) * size, dn = ( j / steps - 0.5 ) * size;
		points.push( de, heights( de, dn ), - dn );

	}

	for ( let i = 0; i < steps; i ++ ) for ( let j = 0; j < steps; j ++ ) {

		const a = i * ( steps + 1 ) + j, b = a + steps + 1;
		index.push( a, a + 1, b, a + 1, b + 1, b );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	return new Mesh( geometry );

}

// The unloading ring round the HQ.
function makeRing( body, reach ) {

	const model = new Group();
	model.name = 'mars-colony-zone';
	placeOn( body, model, COLONY.lat, COLONY.lon, 0, 0 );
	const h0 = body.heightAt( COLONY.lat, COLONY.lon ) ?? 0;
	const band = ( outer, inner ) => {

		const N = 72, points = [], index = [];
		for ( let i = 0; i <= N; i ++ ) {

			const a = i / N * Math.PI * 2;
			for ( const r of [ outer, inner ] ) {

				const east = Math.sin( a ) * r, north = Math.cos( a ) * r;
				const at = placeAt( east, north );
				points.push( east, ( body.heightAt( at.lat, at.lon ) ?? h0 ) - h0 + 0.3, - north );

			}

			if ( i < N ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( points ), 3 ) );
		geometry.setIndex( index );
		return new Mesh( geometry, new MeshBasicMaterial( { color: GREEN, transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide } ) );

	};
	model.add( band( reach, reach - 1.6 ), band( reach - 1.6, reach - 6 ) );
	return model;

}

function makeLabel( text, colour ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 1024;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.font = '900 64px system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = 'rgba( 10, 14, 26, 0.85 )';
	ctx.strokeStyle = colour;
	ctx.lineWidth = 10;
	ctx.beginPath();
	ctx.roundRect( 12, 48, 1000, 160, 40 );
	ctx.fill();
	ctx.stroke();
	ctx.fillStyle = '#fff';
	ctx.fillText( text, 512, 130, 940 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return new Sprite( new SpriteMaterial( { map: texture, depthWrite: false, transparent: true } ) );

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

	return box( size, 0.3, size, new MeshStandardMaterial( { color: 0x6c625a, roughness: 0.95 } ), 0, 0.15, 0 );

}

function wallsOf( w, h, d ) {

	const walls = new Group();
	walls.add( box( w, h, d, hidden(), 0, h / 2, 0 ) );
	return walls;

}

// The HQ: the lander you came down in, on its four legs, with a hab ring and an antenna.
export function makeLander( { art = true } = {} ) {

	const model = new Group();
	model.name = 'mars-colony-hq';
	model.add( box( 26, 0.35, 26, new MeshStandardMaterial( { color: 0x5d544d, roughness: 0.95 } ), 0, 0.17, 0 ) );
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
