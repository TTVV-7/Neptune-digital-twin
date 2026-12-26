import { Color, CylinderGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, FrontSide } from 'three';
import { useFastRaycast } from '../raycast.js';
import { HEIGHT, LENGTH, rampShape, watchJumps, WIDTH } from './city/stunts.js';
import { findSpots, fits, fitsAt, LOOKS } from './earth-stunt-rules.js';

// Stunt ramps on the real 3D Earth (docs/world-drive.md, "Stunt ramps and police on the 3D Earth"), as
// City Drive's (city/stunts.js: the same ramp, the same yellow beam, green once jumped). Where one could
// stand comes from the open map (earth-stunt-rules.js); then, once it's near, Google's ground there is
// looked at, a few looks a frame, and the ramp's only put up where the run in is true and nothing's in
// the way beyond. Part of earth-tour.js's chunk.

const KEY = 'world-drive.earth-stunts', KEPT = 600;
// How near (m) a neighbourhood's looked at, and how far off its ramp's taken down again.
const NEAR = 650, FAR = 1100;
// Never put up this close to the ride (m). From AGAIN in, looked at again every LOOK s: Google's ground is
// coarse from afar (a tree in it all but flat), and the finer rules some out. Not taken down nearer than LAST.
const CLEAR = 50, AGAIN = 160, LAST = 25, LOOK = 2;
const LOOKS_A_FRAME = 8;
// The ground's not in yet there: asked for again after this long (s). Not fit from afar: again, nearer.
const WAIT = 4;
const SKY = 4000, DEPTH = 9000;
const YELLOW = 0xffd60a, GREEN = 0x35d07f;

// What's driven on and hit, apart from what's drawn: solid from outside only. On slow frames a fast car's
// front goes over the lip between one step and the next, and it sinks into the wedge a moment on its back
// wheels: with a back wall felt from inside too, it stopped dead there.
export function rampSolid( steps = 7 ) {

	const w = WIDTH / 2, low = - 0.6, position = [], rise = t => HEIGHT * t * t;
	const quad = ( a, b, c, d ) => { for ( const v of [ a, b, c, a, c, d ] ) position.push( ...v ); };
	for ( let i = 0; i < steps; i ++ ) {

		const y0 = rise( i / steps ), y1 = rise( ( i + 1 ) / steps ), z0 = i / steps * LENGTH, z1 = ( i + 1 ) / steps * LENGTH;
		quad( [ - w, y0, z0 ], [ - w, y1, z1 ], [ w, y1, z1 ], [ w, y0, z0 ] );
		quad( [ w, low, z0 ], [ w, y0, z0 ], [ w, y1, z1 ], [ w, low, z1 ] );
		quad( [ - w, low, z1 ], [ - w, y1, z1 ], [ - w, y0, z0 ], [ - w, low, z0 ] );

	}

	quad( [ - w, low, LENGTH ], [ w, low, LENGTH ], [ w, HEIGHT, LENGTH ], [ - w, HEIGHT, LENGTH ] );
	return position;

}

/**
 * @param scene, driver, ground (spawn.js's Ground), roads (earth-roads.js's): the page's
 * @param spotOf ( lat, lon ) => [ east, north ] in the scene
 * @returns colliders: the ramps, to be driven on; update( dt, place ): each frame, `place` the scene's
 * middle (another object each time it's moved), false when there are to be none just now, null off the Earth; gives a jump done as
 * { first, seconds, found }, else null
 */
export function createEarthStunts( { scene, driver, ground, roads, spotOf } ) {

	const colliders = new Group(), beams = new Group();
	colliders.name = 'earth-stunts';
	beams.name = 'earth-stunt-beams';
	let shapes = null, reading = null, of = null, clock = 0, asked = 0, looking = null;
	// Each neighbourhood's spots to try, by key: { key, tries, state: 'new', 'shut' or 'up', from (how far
	// off it was when it was looked at), again (when to), spot }.
	const cells = new Map(), spots = [], jumped = watchJumps( spots );
	let found;
	try { found = new Set( JSON.parse( localStorage.getItem( KEY ) ) ?? [] ); } catch { found = new Set(); }

	function make() {

		const { position, color } = rampShape(), geometry = new BufferGeometry();
		// (x the other way about: the scene's x is west.)
		for ( let i = 0; i < position.length; i += 3 ) position[ i ] *= - 1;
		geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( color, 3 ) );
		geometry.computeVertexNormals();
		// (Drawn from outside only: the camera goes through it after a jump, and would be all yellow a moment.)
		const beam = hex => new MeshBasicMaterial( { color: new Color( hex ), transparent: true, opacity: 0.5, depthWrite: false, side: FrontSide, fog: false } );
		const solid = new BufferGeometry();
		solid.setAttribute( 'position', new Float32BufferAttribute( rampSolid(), 3 ) );
		return { ramp: geometry, solid, felt: new MeshBasicMaterial( { side: FrontSide } ), paint: new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } ), beam: new CylinderGeometry( 0.7, 0.7, 60, 10, 1, true ).translate( 0, 30, 0 ), yellow: beam( YELLOW ), green: beam( GREEN ) };

	}

	// Set on the ground: its foot at `low`, its far end at `high`, tilted with it.
	function seat( spot, { low, high } ) {

		Object.assign( spot, { low, high } );
		spot.ramp.position.set( - spot.e, low, spot.n );
		spot.ramp.rotation.set( - Math.atan2( high - low, LENGTH ), - spot.heading, 0, 'YXZ' );
		spot.ramp.updateMatrixWorld( true );
		spot.beam.position.set( - ( spot.e + Math.sin( spot.heading ) * LENGTH ), high + HEIGHT, spot.n + Math.cos( spot.heading ) * LENGTH );

	}

	function putUp( cell, spot, fit ) {

		shapes ??= make();
		spot.ramp = new Mesh( shapes.ramp, shapes.paint );
		spot.ramp.name = 'earth-stunt-ramp';
		spot.ramp.castShadow = spot.ramp.receiveShadow = true;
		// (Drawn, and not felt; felt, and not drawn.)
		spot.ramp.userData.unfelt = true;
		const solid = new Mesh( shapes.solid, shapes.felt );
		solid.visible = false;
		spot.ramp.add( solid );
		useFastRaycast( spot.ramp );
		spot.beam = new Mesh( shapes.beam, found.has( cell.key ) ? shapes.green : shapes.yellow );
		spot.key = cell.key;
		seat( spot, fit );
		colliders.add( spot.ramp );
		beams.add( spot.beam );
		spots.push( spot );
		Object.assign( cell, { state: 'up', spot, again: clock + WAIT } );

	}

	function takeDown( cell ) {

		cell.spot.ramp.removeFromParent();
		cell.spot.beam.removeFromParent();
		spots.splice( spots.indexOf( cell.spot ), 1 );
		Object.assign( cell, { state: 'new', spot: null, again: clock + LOOK } );

	}

	function clear() {

		looking = null;
		for ( const cell of cells.values() ) if ( cell.spot ) takeDown( cell );
		for ( const cell of cells.values() ) Object.assign( cell, { state: 'new', again: 0, at: null } );

	}

	const awayFrom = ( e, n ) => Math.hypot( e - driver.east, n - driver.north );
	const middle = cell => cell.at ??= spotOf( cell.tries[ 0 ].lat, cell.tries[ 0 ].lon );

	// Looks at the ground for one spot, a step a look: { low, high }, null (not fit), or undefined (not
	// all in yet). From the sky, so a tree or a wire over it counts as in the way. (A ramp already there
	// isn't what's looked at.)
	function* survey( spot ) {

		const sin = Math.sin( spot.heading ), cos = Math.cos( spot.heading ), heights = [];
		for ( const { along, across } of LOOKS ) {

			const holding = spot.ramp?.parent;
			spot.ramp?.removeFromParent();
			const y = ground.heightAt( - ( spot.e + sin * along + cos * across ), spot.n + cos * along - sin * across, SKY, DEPTH );
			if ( holding ) holding.add( spot.ramp );
			if ( y === null ) return undefined;
			heights.push( y );
			// (Ruled out as soon as it can be: the foot and the lip's heights come first.)
			const lip = LOOKS.findIndex( look => look.along === LENGTH && look.across === 0 );
			if ( heights.length > lip && ! fitsAt( LOOKS[ heights.length - 1 ], y, heights[ 0 ], heights[ lip ] ) ) return null;
			yield;

		}

		return fits( heights );

	}

	// A neighbourhood's ramp found, or the one it has looked at again.
	function* settle( cell ) {

		if ( cell.spot ) {

			const fit = yield* survey( cell.spot );
			cell.again = clock + LOOK;
			// (Never from under the ride.)
			if ( fit === undefined || ! cell.spot || awayFrom( cell.spot.e, cell.spot.n ) < LAST ) return;
			// (Its neighbourhood's other spots are tried then, on the finer ground.)
			if ( ! fit ) takeDown( cell );
			else if ( Math.abs( fit.low - cell.spot.low ) + Math.abs( fit.high - cell.spot.high ) > 0.1 ) seat( cell.spot, fit );
			return;

		}

		let waiting = false;
		for ( const spot of cell.tries ) {

			const [ e, n ] = spotOf( spot.lat, spot.lon );
			if ( awayFrom( e, n ) < CLEAR ) { waiting = true; continue; }
			const fit = yield* survey( { e, n, heading: spot.heading } );
			if ( fit === undefined ) waiting = true;
			if ( ! fit ) continue;
			if ( awayFrom( e, n ) < CLEAR ) { waiting = true; continue; }
			putUp( cell, { e, n, heading: spot.heading, where: spot.where }, fit );
			return;

		}

		cell.from = awayFrom( ...middle( cell ) );
		cell.again = clock + ( waiting ? WAIT : WAIT * 5 );
		cell.state = waiting ? 'new' : 'shut';

	}

	// The next to look at: the nearest that wants it.
	function next() {

		let best = null, least = NEAR;
		for ( const cell of cells.values() ) {

			const away = awayFrom( ...cell.spot ? [ cell.spot.e, cell.spot.n ] : middle( cell ) );
			if ( cell.spot && away > FAR ) { takeDown( cell ); continue; }
			if ( away > least || clock < cell.again ) continue;
			if ( cell.state === 'up' ? away > AGAIN : cell.state === 'shut' && ! ( away < cell.from * 0.5 ) ) continue;
			least = away;
			best = cell;

		}

		return best;

	}

	return {
		colliders, spots, cells,
		get found() { return found.size; },
		update( dt, place ) {

			clock += dt;
			if ( ! place ) {

				// (A challenge's run, or off the Earth: none, to see or to hit.)
				if ( beams.parent ) beams.removeFromParent(), colliders.removeFromParent();
				if ( of && place === null ) clear(), of = null;
				return null;

			}

			if ( of !== place ) {

				clear();
				of = place;

			}

			if ( ! beams.parent ) scene.add( colliders, beams );
			// The tiles that have come, read a step a frame.
			if ( reading ) {

				const step = reading.steps.next();
				if ( step.done ) {

					for ( const [ key, tries ] of step.value ) if ( ! cells.has( key ) ) cells.set( key, { key, tries, state: 'new', again: 0, at: null, spot: null } );
					reading = null;

				}

			} else {

				const tile = roads.take();
				if ( tile ) {

					const [ z, x, y ] = tile.key.split( '/' ).map( Number );
					reading = { steps: findSpots( tile.bytes, { x, y, z } ) };

				}

			}

			if ( driver.active ) {

				if ( ! looking && ( asked -= dt ) <= 0 ) {

					asked = 0.25;
					const cell = next();
					if ( cell ) looking = settle( cell );

				}

				for ( let i = 0; looking && i < LOOKS_A_FRAME; i ++ ) if ( looking.next().done ) looking = null;

			}

			const jump = jumped( driver );
			if ( ! jump || driver.aircraft?.on || driver.flying ) return null;
			const { spot, seconds } = jump, first = ! found.has( spot.key );
			if ( first ) {

				found.add( spot.key );
				spot.beam.material = shapes.green;
				try { localStorage.setItem( KEY, JSON.stringify( [ ...found ].slice( - KEPT ) ) ); } catch { /* private mode */ }

			}

			return { first, seconds, found: found.size };

		},
	};

}
