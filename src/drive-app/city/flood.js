// A made-up flood: the sea (or, inland, the lowest ground's water) raised by a few metres from the Flood chip (or Y),
// running up the real streets by how high they really lie (flood-sim.js). Shallow water slows the car, deep water
// floats it. A window of ground round the ride is flooded, WIDE m of it, moved along as the ride goes.
//
// It's a game's flood, and says so while it's on: not a forecast, and nothing to plan by.
import { BufferAttribute, BufferGeometry, DataTexture, FloatType, Group, Mesh, MeshBasicMaterial, NearestFilter, RGBAFormat, Vector3 } from 'three';
import { CELL, CLOCK, STEP, createFloodSim } from './flood-sim.js';
import { floodMaterial } from './water.js';

// How high (m) each press of the chip brings it.
export const LEVELS = [ 0, 1, 3, 6, 10 ];
// How fast the sea comes up and goes down (m a second), and what's left on land soaks away.
const RISE = 0.4, FALL = 0.8, SOAK = 0.12;
// Squares each way: on a computer, on a phone (past where the haze closes on either).
const SIDES = { large: 260, small: 150 };
// How often (s) what's drawn is brought up to date, how far (squares) the ride goes before the window's moved along,
// and the longest (ms a frame) looking for buildings takes.
const EVERY = 0.2, STRAY = 24, LOOKING = 2;
// How deep (m) the water takes hold of the car, starts to lift it, and has it afloat.
export const WADE = 0.12, LIFT = 0.55, FLOAT = 1;

// How high over the ground a car is held by water `depth` m deep: on the ground till it lifts, and on the water by FLOAT.
export function held( depth ) {

	const t = Math.max( 0, Math.min( 1, ( depth - LIFT ) / ( FLOAT - LIFT ) ) );
	return depth * t * t * ( 3 - 2 * t );

}

// What's left of the car's speed after `dt` s of wading (none of it lost once it's afloat).
export const wading = ( depth, dt ) => depth <= WADE || depth >= FLOAT ? 1 : Math.exp( - dt * ( 0.15 + 1.1 * ( depth - WADE ) ) );

const UP = new Vector3( 0, 1, 0 );

/**
 * squares(): the ground there is, [ { ground (place.js's), dx, dy, key } ], and `built( east, north )` whether a spot's
 * in a building. ready( mesh ): its shader made, before it's shown.
 */
export function createFlood( { scene, small = false, squares, built, ready = async () => {} } ) {

	const side = small ? SIDES.small : SIDES.large;
	let sim = null, mesh = null, data = null, picture = null, uniforms = null;
	// The window's south-west corner (squares, from the first ground's own points), and those points' own place (m).
	let c0 = 0, r0 = 0, east0 = 0, north0 = 0;
	let laid = '', toLook = null, clock = 0, since = 0, target = 0, draining = 0, tide = 0, on = false, waiting = false;
	const group = new Group();
	group.name = 'flood';
	scene.add( group );

	function make() {

		sim = createFloodSim( side );
		data = new Float32Array( side * side * 4 );
		picture = new DataTexture( data, side, side, RGBAFormat, FloatType );
		picture.minFilter = picture.magFilter = NearestFilter;
		uniforms = { floodMap: { value: picture }, floodMix: { value: 1 }, floodSide: { value: side } };
		const at = new Float32Array( side * side * 3 ), index = new Uint32Array( ( side - 1 ) ** 2 * 6 );
		for ( let r = 0, k = 0; r < side; r ++ ) for ( let c = 0; c < side; c ++, k += 3 ) { at[ k ] = - ( c + 0.5 ) * CELL; at[ k + 2 ] = ( r + 0.5 ) * CELL; }
		for ( let r = 0, k = 0; r < side - 1; r ++ ) for ( let c = 0; c < side - 1; c ++, k += 6 ) {

			// (x is west here, so round the other way to face up.)
			const a = r * side + c;
			index.set( [ a, a + 1, a + side, a + 1, a + side + 1, a + side ], k );

		}

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( at, 3 ) );
		geometry.setIndex( new BufferAttribute( index, 1 ) );
		mesh = new Mesh( geometry, floodMaterial( uniforms ) );
		mesh.name = 'flood water';
		mesh.frustumCulled = false;
		mesh.visible = false;
		group.add( mesh );

	}

	const place = () => mesh.position.set( - ( east0 + c0 * CELL ), 0, north0 + r0 * CELL );

	// The window round a spot, and the ground in it that's there by now.
	function settle( east, north, fresh = false ) {

		const all = squares();
		if ( ! all.length ) return false;
		if ( fresh ) { const { ground } = all[ 0 ]; east0 = ground.west - STEP; north0 = ground.north - ( ground.rows - 1 ) * STEP - STEP; }
		const c = Math.round( ( east - east0 ) / CELL - side / 2 ), r = Math.round( ( north - north0 ) / CELL - side / 2 );
		let moved = fresh;
		if ( fresh ) { c0 = c; r0 = r; }
		else if ( Math.abs( c - c0 ) > STRAY || Math.abs( r - r0 ) > STRAY ) {

			sim.shift( c - c0, r - r0 );
			c0 = c; r0 = r;
			moved = true;

		}

		const now = all.map( s => s.key ).join();
		if ( ! moved && now === laid ) return true;
		laid = now;
		for ( const { ground, dx = 0, dy = 0 } of all ) {

			if ( ground.spacing !== STEP ) continue;
			const sea = ground.kinds_names.indexOf( 'sea' );
			sim.lay( { heights: ground.heights, columns: ground.columns, rows: ground.rows, isSea: i => ground.kinds[ i ] === sea }, Math.round( ( ground.west + dx - east0 ) / STEP ) - c0 * 2, Math.round( ( ground.north + dy - north0 ) / STEP ) - r0 * 2 );

		}

		sim.settle();
		// (The buildings looked for from the ride outwards.)
		const near = ( north - north0 ) / CELL - r0;
		toLook = Array.from( { length: side }, ( _, i ) => i ).sort( ( a, b ) => Math.abs( b - near ) - Math.abs( a - near ) );
		place();
		if ( moved ) draw( true );
		return true;

	}

	// What's drawn: the water's height as it was and as it is, the ground's, and how fast it runs.
	function draw( jump = false ) {

		for ( let i = 0, k = 0; k < data.length; i ++, k += 4 ) {

			const y = sim.known[ i ] ? sim.surface( i ) : - 60;
			// (Coming up from under the ground, or going back there, it's not seen doing it.)
			data[ k ] = jump || Math.abs( data[ k + 1 ] - y ) > 1.5 ? y : data[ k + 1 ];
			data[ k + 1 ] = y;
			data[ k + 2 ] = sim.known[ i ] ? sim.sea[ i ] && ! sim.inland ? - 8 : sim.ground[ i ] : - 8;
			data[ k + 3 ] = sim.speed( i );

		}

		picture.needsUpdate = true;
		since = 0;
		uniforms.floodMix.value = jump ? 1 : 0;

	}

	// The water's height at a spot between the squares' middles, or null where it's dry (or not known).
	function surfaceAt( east, north ) {

		if ( ! on || ! sim ) return null;
		const x = ( east - east0 ) / CELL - c0 - 0.5, y = ( north - north0 ) / CELL - r0 - 0.5, c = Math.floor( x ), r = Math.floor( y );
		if ( c < 0 || r < 0 || c >= side - 1 || r >= side - 1 ) return null;
		let sum = 0, all = 0;
		for ( const [ i, w ] of [ [ r * side + c, ( 1 - x + c ) * ( 1 - y + r ) ], [ r * side + c + 1, ( x - c ) * ( 1 - y + r ) ], [ ( r + 1 ) * side + c, ( 1 - x + c ) * ( y - r ) ], [ ( r + 1 ) * side + c + 1, ( x - c ) * ( y - r ) ] ] ) if ( sim.depth[ i ] > 0.03 ) { sum += ( sim.ground[ i ] + sim.depth[ i ] ) * w; all += w; }
		return all > 0.2 ? sum / all : null;

	}

	// What holds the car up in deep water: only for rays straight down, as if it lay there.
	let groundAt = () => null;
	const floor = new Mesh( new BufferGeometry(), new MeshBasicMaterial() );
	floor.name = 'flood';
	floor.raycast = ( raycaster, hits ) => {

		const { origin, direction } = raycaster.ray;
		if ( direction.y > - 0.99 ) return;
		const top = surfaceAt( - origin.x, origin.z );
		if ( top === null ) return;
		const ground = groundAt( - origin.x, origin.z );
		if ( ground === null ) return;
		// (Under a street already, in a tunnel: it stays dry down there.)
		const up = held( top - ground );
		if ( up < 0.02 || origin.y < ground - 0.5 ) return;
		// (Come up faster than the car has, over where it's looked for from: it's lifted that far, and again next time.)
		const y = Math.min( ground + up, origin.y - raycaster.near - 0.01 ), distance = origin.y - y;
		if ( distance > raycaster.far ) return;
		hits.push( { distance, point: new Vector3( origin.x, y, origin.z ), object: floor, face: { a: 0, b: 1, c: 2, normal: UP.clone(), materialIndex: 0 }, faceIndex: 0 } );

	};

	return {
		group,
		// To be driven on, with the city's own.
		floor,
		get sim() { return sim; },
		get on() { return on; },
		// How high it's been asked to come, and how high it is by now (m over the usual).
		get target() { return target; },
		get level() { return on ? sim.level : 0; },
		get inland() { return !! sim?.inland; },
		get rising() { return on && Math.abs( sim.level - target ) > 0.02; },
		// How high the open water lies (m) with the tide, for the boats on it.
		get sea() { return on && ! sim.inland ? Math.max( tide, sim.level ) : tide; },
		surfaceAt,
		// How deep the water is over the ground at a spot (0: dry).
		depthAt( east, north ) {

			const top = surfaceAt( east, north ), ground = top === null ? null : groundAt( east, north );
			return ground === null ? 0 : Math.max( 0, top - ground );

		},
		raise( to ) { target = Math.max( 0, Math.min( 12, + to || 0 ) ); },
		// The next height (or off): the chip.
		next() { target = LEVELS[ ( LEVELS.findIndex( l => l >= target ) + 1 ) % LEVELS.length ]; return target; },
		// All of it gone at once: another city.
		reset() { on = false; target = 0; laid = ''; if ( mesh ) mesh.visible = false; },
		// Each frame. east, north: the ride (or whoever's walking); `heightAt( east, north )`: the ground.
		update( dt, { east, north, heightAt, tide: now = 0, hidden = false } ) {

			tide = now;
			groundAt = heightAt;
			if ( ! on ) {

				if ( ! target || waiting ) return;
				if ( ! sim ) {

					// (The first time: its shader's made before it's seen.)
					make();
					waiting = true;
					Promise.resolve( ready( mesh ) ).catch( () => {} ).then( () => { waiting = false; } );
					return;

				}

				sim.level = Math.max( 0, tide );
				sim.depth.fill( 0 );
				sim.lie.fill( NaN );
				if ( ! settle( east, north, true ) ) return;
				on = true;

			}

			settle( east, north );
			for ( const until = performance.now() + LOOKING; toLook?.length && performance.now() < until; ) sim.look( toLook.pop(), ( c, r ) => built( east0 + ( c0 + c ) * CELL, north0 + ( r0 + r ) * CELL ) );
			const goal = Math.max( target, target ? 0 : Math.max( 0, tide ) );
			sim.level += Math.max( - FALL * dt, Math.min( RISE * dt, goal - sim.level ) );
			clock = Math.min( clock + dt * CLOCK, 6 );
			// (One step a frame: it's never the frame's longest part, and what's owed is made up in the next.)
			const long = Math.min( sim.longest(), 1.5 );
			if ( clock >= long ) { sim.step( long ); clock -= long; }
			// (The faster the longer it's been draining: the last of a deep bowl doesn't take minutes.)
			draining = target ? 0 : draining + dt;
			if ( ! target ) sim.soak( SOAK * ( 1 + draining / 4 ) * dt );
			since += dt;
			if ( since >= EVERY ) draw();
			else uniforms.floodMix.value = since / EVERY;
			mesh.visible = ! hidden;
			// Gone, but for what the tide wets by itself: back to the sea's own water.
			if ( ! target && sim.level <= Math.max( 0, tide ) + 0.02 && sim.deepest < 0.25 ) { on = false; mesh.visible = false; }

		},
		// On at once, `seconds` of the sea's own time in (pictures and tests).
		skip( seconds ) { if ( ! on ) return; sim.level = target; for ( let t = 0; t < seconds; ) { const long = Math.min( sim.longest(), 1.5 ); sim.step( long ); t += long; } draw( true ); },
	};

}
