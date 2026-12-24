import { BufferGeometry, CircleGeometry, DataTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, MeshBasicMaterial, Quaternion, Sphere, Vector3 } from 'three';
import { FRAMES, crowdPaint, loadCrowd } from './walkers.js';
import { hallRide } from './halls.js';
import { runs } from './turning.js';

// The people in a great hall (halls.js): in from the street and across to a train, off a train and out, some stood under the
// board or at the desk in the middle, all of them getting out of a car's way. The street's own walkers' shapes and clothes.
// Each hall says where they come from and go to, in its own axes (m: x along its heading, z to its right).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const KINDS = TOUCH ? 5 : 9, FAR = TOUCH ? 110 : 170, STRIDE = 1.45, CLOSE = 0.62;

const span = ( a, b, t ) => a + ( b - a ) * t;
const GRAND_CENTRAL = {
	count: 150,
	// Off the desk in the middle.
	round: [ 13.5, 0, 4.4 ],
	// How high the floor is over its own level, there: out on Vanderbilt Avenue it climbs.
	rise: ( x, z ) => z < - 60.2 ? Math.min( 0.4, ( - 60.2 - z ) * 0.033 ) : 0,
	// Each: how many use it, and the way from it into the middle of the hall, for a number 0 to 1 of their own.
	ends: [
		// 42nd Street, either way along it.
		{ share: 3, way: q => [ [ - 57.4, q < 0.5 ? - 21 : 21 ], [ - 56.2, span( - 3.6, 3.6, q ) ], [ - 31, span( - 3.4, 3.4, q ) ], [ - 14, span( - 3, 3, q ) ], [ - 3.4, span( - 3.6, 3.6, q ) ] ] },
		// Vanderbilt Avenue, between the stairs and under the balcony.
		{ share: 2.2, way: q => [ [ span( 4, 12, q ), - 77 ], [ span( 10.2, 16.8, q ), - 64 ], [ span( 10.2, 16.8, q ), - 44 ], [ span( 10, 17, q ), - 22.5 ] ] },
		// The gates to the trains, all along the north side.
		...[ - 2, - 1, 0, 1, 2 ].flatMap( bay => [ - 2.6, 2.6 ].map( off => ( { share: 0.75, way: q => { const z = bay * 14.4 + off; return [ [ 34.1, z + span( - 0.8, 0.8, q ) ], [ 31, z + span( - 1, 1, q ) ], ...Math.abs( z ) > 23 ? [ [ 28.2, Math.sign( z ) * 21.8 ] ] : [] ]; } } ) ) ),
		// The ways on under the balconies' ends.
		...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].map( s => ( { share: 0.35, way: q => [ [ 13.5 + s * span( 13.4, 15.8, q ), e * 40.6 ], [ 13.5 + s * span( 13.4, 15.6, q ), e * 22.6 ] ] } ) ) ),
	],
	// Where some stop on their way ( x, z, how far about it, which way they look: x, z ), and for how long at most.
	stops: [
		...[ - 28.8, - 14.4, 14.4, 28.8 ].map( z => ( { at: [ - 3.6, z ], about: [ 0.5, 4 ], look: [ - 1, 0 ], long: 45 } ) ),
		{ ring: 4.7, long: 40 }, { ring: 5.1, long: 40 },
		{ at: [ 8, - 6 ], about: [ 6, 7 ], look: [ - 1, 0.1 ], long: 60 }, { at: [ 20, 9 ], about: [ 5, 6 ], look: [ - 1, - 0.4 ], long: 60 },
	],
};
// The World Trade Center's white hall: in off the street at each end and down a ramp, 8 m, to the floor; off to the trains under the
// balconies the ramps leave from, and in and out of the shops down both sides. Its outline is new_york_sites.py's (oc_foot).
const STREET = 8, RAMP = [ 15, 40 ], rim = x => 1.35 + 15.6 * Math.max( 0, 1 - x * x / 3080 ) ** 0.45;
const ramp = x => { const t = Math.max( 0, Math.min( 1, ( Math.abs( x ) - RAMP[ 0 ] ) / ( RAMP[ 1 ] - RAMP[ 0 ] ) ) ), e = 0.12; return STREET * ( t < e ? t * t / ( 2 * e ) : t > 1 - e ? 1 - e - ( 1 - t ) ** 2 / ( 2 * e ) : t - e / 2 ) / ( 1 - e ); };
const lip = z => 36 - 1.6 * ( 1 - Math.min( 1, ( Math.abs( z ) - 4.3 ) / ( rim( 36 ) - 5.5 ) ) ** 2 );
const OCULUS = {
	count: 170,
	round: [ 0, 0, 0 ],
	rise: ( x, z ) => Math.abs( x ) > 49 ? STREET - 0.05 : Math.abs( z ) < 4.6 ? ramp( x ) : 0,
	// Kept on a ramp or off it, out from under it, and behind the balconies' rails.
	hold: who => {

		const far = Math.abs( who.x ), off = Math.abs( who.z ), side = who.z < 0 ? - 1 : 1, end = who.x < 0 ? - 1 : 1;
		if ( who.fixed ) { who.z = side * Math.max( 4.9, Math.min( rim( far ) - 1.6, off ) ); who.x = end * Math.max( lip( who.z ) + 0.55, Math.min( 46, far ) ); }
		else if ( far > 48.9 ) { if ( far < 53 ) who.z = side * Math.min( 3.3, off ); }
		else if ( far > RAMP[ 0 ] - 0.8 ) who.z = side * ( off < 4.6 ? Math.min( 3.9, off ) : Math.max( 5.1, off ) );

	},
	// (How far to a side of the hall's middle there's room to step, there.)
	wide: ( x, z ) => Math.abs( x ) > RAMP[ 0 ] - 0.8 && Math.abs( z ) < 4.6 ? 3.9 : 99,
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 3, way: q => [ [ e * 60, ( q < 0.5 ? - 1 : 1 ) * ( 9 + 14 * q ) ], [ e * 55, span( - 2.8, 2.8, q ) ], [ e * 40, span( - 3.3, 3.3, q ) ], [ e * 14, span( - 3.3, 3.3, q ) ], [ e * 9, span( - 4.5, 4.5, q ) ] ] } ) ),
		...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].map( s => ( { share: 1.5, way: q => [ [ e * 43.6, s * span( 8, 11.2, q ) ], [ e * 36, s * span( 6.6, 9, q ) ], [ e * 12.5, s * span( 6, 9.5, q ) ] ] } ) ) ),
		// (Between two of the leaning posts, which are 2.59 m apart.)
		...[ - 12, - 8, - 3, 2, 7, 11 ].flatMap( post => [ - 1, 1 ].map( s => ( { share: 0.4, way: q => { const x = 2.59 * ( post + 0.5 ) - 50.5 + 2.59 * 19, in_ = rim( x ); return [ [ x + span( - 0.4, 0.4, q ), s * ( in_ + 2.3 ) ], [ x, s * ( in_ - 0.6 ) ], [ x, s * ( in_ - 4.4 ) ], [ Math.sign( x ) * Math.min( 12, Math.abs( x ) ), s * span( 6, 9.4, q ) ] ]; } } ) ) ),
	],
	stops: [
		{ at: [ 0, 5 ], about: [ 10, 4 ], look: [ 1, 0.1 ], long: 60 }, { at: [ 0, - 5 ], about: [ 10, 4 ], look: [ - 1, 0.15 ], long: 60 }, { at: [ 0, 0 ], about: [ 6, 6 ], look: [ - 1, 0 ], long: 45 },
		{ at: [ 6, 9 ], about: [ 5, 2.5 ], look: [ 0.4, 1 ], long: 40 }, { at: [ - 7, - 9 ], about: [ 5, 2.5 ], look: [ - 0.3, - 1 ], long: 40 },
	],
	// Some who only stand and look, along the balconies' rails.
	watch: { share: 0.13, up: STREET, at: q => { const e = q < 0.5 ? - 1 : 1, r = q * 2 % 1, z = ( r < 0.5 ? - 1 : 1 ) * span( 5.2, rim( 36 ) - 1.9, r * 2 % 1 ); return { x: e * ( lip( z ) + 0.6 ), z, look: [ - e, - z * 0.03 ] }; } },
};
// The train hall in the old post office: in from 33rd and 31st Streets, down the moving stairs to the trains, in and out of the shops.
const WAY = 6.2, WELLS = [ - 25.4, - 8.1, 9.1, 26.4 ].flatMap( x => [ - 6.6, 19.2 ].map( z => ( { x, z, way: x < 0.5 ? 1 : - 1 } ) ) );
const wellAt = ( x, z, spare = 0 ) => WELLS.find( w => Math.abs( x - w.x ) < 4.8 + spare && Math.abs( z - w.z ) < 1.35 + spare );
const TRAINS = {
	count: 170,
	round: [ 0, WAY, 0 ],
	rise: ( x, z ) => { const w = wellAt( x, z ); return w ? - Math.max( 0, ( x - w.x ) * w.way + 3.7 ) * 0.58 : 0; },
	// Down the stairs between their rails, and round those, not over them.
	hold: who => { const w = wellAt( who.x, who.z, 0.4 ); if ( w ) { const off = who.z - w.z, side = off < 0 ? - 1 : 1; who.z = w.z + side * ( Math.abs( off ) < 1.25 ? Math.min( 1.05, Math.abs( off ) ) : 1.75 ); } },
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 3, way: q => [ [ e * 65, WAY + ( q < 0.5 ? - 1 : 1 ) * ( 9 + 14 * q ) ], [ e * 60, WAY + span( - 3.4, 3.4, q ) ], [ e * 37, WAY + span( - 3.4, 3.4, q ) ], [ e * 28, WAY + span( - 5, 5, q ) ] ] } ) ),
		...WELLS.map( w => ( { share: 0.8, way: q => { const o = q < 0.5 ? - 0.66 : 0.66; return [ [ w.x + w.way * 2.4, w.z + o ], [ w.x - w.way * 4.4, w.z + o ], [ w.x - w.way * 6.1, w.z + span( - 0.7, 0.7, q ) ], [ w.x - w.way * span( 5.8, 7.4, q ), w.z < WAY ? - 2.6 : 15 ] ]; } } ) ),
		// (The shops, by the gaps between the stairs.)
		...[ - 12.44, 4.8, 22 ].flatMap( ( x, i ) => [ - 1, 1 ].map( s => ( { share: 0.45, way: q => { const wall = s < 0 ? - 17.5 : 30, gap = [ - 16.75, 0.5, 17.75 ][ i ] + span( - 1.4, 1.4, q ); return [ [ x, wall + s * 2.4 ], [ x + span( - 1.6, 1.6, q ), wall - s * 2.6 ], [ gap, wall - s * span( 2.6, 5, q ) ], [ gap, WAY + s * 8 ] ]; } } ) ) ),
	],
	stops: [
		{ at: [ 0, WAY ], about: [ 24, 5 ], look: [ 0.2, - 1 ], long: 70 }, { at: [ - 16.75, 0 ], about: [ 1.6, 5 ], look: [ 1, 0 ], long: 60 }, { at: [ 17.75, 12 ], about: [ 1.6, 5 ], look: [ - 1, 0.1 ], long: 60 }, { at: [ 0.5, WAY ], about: [ 5, 5 ], look: [ - 0.4, 1 ], long: 50 },
	],
};
const CROWDS = { 'grand-central-hall': GRAND_CENTRAL, 'oculus-hall': OCULUS, 'moynihan-hall': TRAINS };

/** The people of a hall. step( dt, car ) moves them on; car: { x, z, dx, dz (the way it points), long, wide (half its size), speed } or null. For the tests too: no drawing. */
export function commuters( id, count, dice = Math.random ) {

	const { ends, stops, round: [ cx, cz, clear ], rise, hold, wide, watch } = CROWDS[ id ], all = ends.reduce( ( sum, end ) => sum + end.share, 0 );
	const pick = not => { for ( ;; ) { let q = dice() * all; const i = ends.findIndex( end => ( q -= end.share ) < 0 ); if ( i >= 0 && i !== not ) return i; } };
	const trip = ( who, first = false ) => {

		// (One who only stands there goes back to the same spot.)
		if ( who.fixed ) { const spot = { ...who.fixed, stay: 1e9 }; who.way = [ spot ]; return first ? Object.assign( who, { x: spot.x, z: spot.z, next: 0, stay: 0, pace: 1.2, speed: 0, turn: Math.atan2( spot.look[ 1 ], spot.look[ 0 ] ) } ) : Object.assign( who, { next: 0 } ); }
		const from = pick(), to = pick( from ), out = ends[ from ].way( dice() ), back = ends[ to ].way( dice() ).reverse(), way = out.map( ( [ x, z ] ) => ( { x, z } ) );
		// Three in ten stop somewhere on the way.
		if ( dice() < 0.3 ) {

			const stop = stops[ Math.floor( dice() * stops.length ) ], a = dice() * Math.PI * 2, stay = 6 + dice() * stop.long;
			// (A board behind the stairs: round them, there and back.)
			const round = stop.at && Math.abs( stop.at[ 1 ] ) > 23 ? { x: stop.at[ 0 ], z: Math.sign( stop.at[ 1 ] ) * 21.8 } : null;
			if ( round ) way.push( round );
			way.push( stop.ring ? { x: cx + Math.cos( a ) * stop.ring, z: cz + Math.sin( a ) * stop.ring, stay, look: [ - Math.cos( a ), - Math.sin( a ) ] }
				: { x: stop.at[ 0 ] + ( dice() * 2 - 1 ) * stop.about[ 0 ], z: stop.at[ 1 ] + ( dice() * 2 - 1 ) * stop.about[ 1 ], stay, look: stop.look } );
			if ( round ) way.push( { ...round } );

		}

		way.push( ...back.map( ( [ x, z ] ) => ( { x, z } ) ) );
		// (Round the desk, not over it: whichever side's the shorter.)
		for ( let i = 0; i + 1 < way.length; i ++ ) {

			const a = way[ i ], b = way[ i + 1 ], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = ( ( cx - a.x ) * dx + ( cz - a.z ) * dz ) / l2;
			if ( t <= 0.02 || t >= 0.98 ) continue;
			const px = a.x + dx * t - cx, pz = a.z + dz * t - cz, off = Math.hypot( px, pz );
			if ( off >= clear ) continue;
			const long = Math.sqrt( l2 ), side = px * dz - pz * dx >= 0 ? 1 : - 1, wide = clear + 0.7 + dice() * 1.6;
			way.splice( i + 1, 0, { x: cx + dz / long * side * wide, z: cz - dx / long * side * wide } );
			i ++;

		}

		who.way = way;
		// (At the start they're everywhere along their ways, not all at the doors.)
		const at = first ? Math.floor( dice() * ( way.length - 1 ) ) : 0, t = first ? dice() : 0, a = way[ at ], b = way[ at + 1 ];
		Object.assign( who, { x: a.x + ( b.x - a.x ) * t, z: a.z + ( b.z - a.z ) * t, next: at + 1, stay: 0, pace: 1.05 + dice() * 0.75, speed: 0, turn: Math.atan2( b.z - a.z, b.x - a.x ) } );
		who.up = rise( who.x, who.z );
		return who;

	};
	const folk = Array.from( { length: count }, ( _, id ) => trip( { id, phase: dice(), stir: 1, up: 0, ...watch && dice() < watch.share && { fixed: watch.at( dice() ), up: watch.up } }, true ) );

	return {
		folk,
		step( dt, car = null ) {

			for ( const who of folk ) {

				const goal = who.way[ who.next ];
				let vx = 0, vz = 0;
				if ( who.stay > 0 ) who.stay -= dt;
				else {

					const dx = goal.x - who.x, dz = goal.z - who.z, d = Math.hypot( dx, dz );
					if ( d < ( goal.stay ? 0.3 : 0.7 ) ) {

						who.stay = goal.stay ?? 0;
						who.look = goal.look;
						if ( ++ who.next >= who.way.length ) { trip( who ); continue; }

					} else { vx = dx / d * who.pace; vz = dz / d * who.pace; }

				}

				// Not through each other.
				for ( const other of folk ) {

					const x = who.x - other.x, z = who.z - other.z;
					if ( x > CLOSE || x < - CLOSE || z > CLOSE || z < - CLOSE || other === who ) continue;
					const d = Math.hypot( x, z );
					if ( d > CLOSE || d < 1e-3 ) continue;
					vx += x / d * ( CLOSE - d ) * 3;
					vz += z / d * ( CLOSE - d ) * 3;

				}

				// Out of the car's way: aside, and quick about it the faster it comes.
				if ( car && Math.abs( who.up - ( car.up ?? 0 ) ) < 2.4 ) {

					const x = who.x - car.x, z = who.z - car.z, u = x * car.dx + z * car.dz, w = z * car.dx - x * car.dz;
					let side = w >= 0 ? 1 : - 1;
					// (To its other side, where there's no room on this one.)
					if ( wide ) { const room = wide( who.x, who.z ), at = s => Math.abs( car.z + car.dx * s * ( car.wide + 0.45 ) ); if ( at( side ) > room && at( - side ) <= room ) side = - side; }
					const ahead = Math.max( 0, car.speed ) * 1.3, behind = Math.max( 0, - car.speed ) * 1.3;
					const room = car.wide + 1.1 - w * side;
					if ( u > - car.long - 0.9 - behind && u < car.long + 1.1 + ahead && room > 0 ) {

						const fast = Math.min( 6.5, 2 + Math.abs( car.speed ) * 0.35 );
						vx = - car.dz * side * fast;
						vz = car.dx * side * fast;
						who.stay = Math.min( who.stay, 0 );
						// (Never through it.)
						if ( Math.abs( u ) < car.long + 0.3 ) { const in_ = car.wide + 0.35 - w * side; if ( in_ > 0 ) { who.x += - car.dz * side * in_; who.z += car.dx * side * in_; } }

					}

				}

				who.x += vx * dt;
				who.z += vz * dt;
				// (Along the desk, not over it.)
				const ox = who.x - cx, oz = who.z - cz, off = Math.hypot( ox, oz );
				if ( off < clear - 0.5 && off > 0.01 ) { who.x = cx + ox / off * ( clear - 0.5 ); who.z = cz + oz / off * ( clear - 0.5 ); }
				hold?.( who );
				if ( ! who.fixed ) who.up = rise( who.x, who.z );
				who.speed = Math.hypot( vx, vz );
				const to = who.speed > 0.35 ? Math.atan2( vz, vx ) : who.stay > 0 && who.look ? Math.atan2( who.look[ 1 ], who.look[ 0 ] ) : who.turn;
				who.turn += Math.atan2( Math.sin( to - who.turn ), Math.cos( to - who.turn ) ) * Math.min( 1, dt * 6 );
				who.phase = ( who.phase + who.speed * dt / ( who.speed > 2.5 ? STRIDE * 1.5 : STRIDE ) ) % 1;
				who.stir += ( ( who.speed > 0.35 ? 1 : 0 ) - who.stir ) * Math.min( 1, dt * 7 );

			}

		},
	};

}

export const hasCommuters = id => id in CROWDS;

/**
 * A hall's people, drawn.
 * @param landmark { east, north, heading (radians), floor (its floor's height, m) }
 */
export function commutersOn( id, { east, north, heading, floor } ) {

	const group = new Group(), { count } = CROWDS[ id ];
	group.name = 'commuters';
	const crowded = commuters( id, TOUCH ? Math.round( count / 3 ) : count ), { folk } = crowded, sin = Math.sin( heading ), cos = Math.cos( heading );
	const middle = new Vector3( - east, floor, north ), meshes = [], m = new Matrix4(), q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), up = new Vector3( 0, 1, 0 );
	let under = null, last = null;

	const make = crowd => {

		// (Lit by the hall's own lamps, day and night.)
		const { material } = paint ??= crowdPaint( crowd, { value: 0.8 } );
		for ( let kind = 0; kind < Math.min( KINDS, crowd.kinds.length ); kind ++ ) {

			const total = folk.filter( who => who.id % KINDS === kind ).length, from = crowd.kinds[ kind ], geometry = new BufferGeometry();
			for ( const [ name, attribute ] of Object.entries( from.attributes ) ) geometry.setAttribute( name, attribute );
			geometry.setIndex( from.index );
			geometry.setAttribute( 'walk', new InstancedBufferAttribute( new Float32Array( total * 4 ), 4 ).setUsage( DynamicDrawUsage ) );
			geometry.boundingSphere = new Sphere( new Vector3(), 2 );
			// (The walkers' own points, shared: let go of before these are thrown away.)
			geometry.dispose = function () {

				for ( const name of Object.keys( this.attributes ) ) if ( name !== 'walk' ) this.deleteAttribute( name );
				this.setIndex( null );
				BufferGeometry.prototype.dispose.call( this );

			};
			const mesh = new InstancedMesh( geometry, material, total );
			mesh.boundingSphere = new Sphere( middle.clone(), 90 );
			mesh.receiveShadow = true;
			mesh.userData = { kind, clear: true };
			meshes.push( mesh );
			group.add( mesh );

		}

		// (No sun in here to give them one: a soft dark spot where each stands.)
		const side = 32, data = new Uint8Array( side * side * 4 );
		for ( let i = 0; i < side * side; i ++ ) { const d = Math.hypot( i % side - 15.5, Math.floor( i / side ) - 15.5 ) / 15.5; data[ i * 4 + 3 ] = 255 * Math.max( 0, 1 - d ) ** 1.6; }
		const spot = new DataTexture( data, side, side );
		spot.magFilter = spot.minFilter = LinearFilter;
		spot.needsUpdate = true;
		under = new InstancedMesh( new CircleGeometry( 0.62, 12 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { map: spot, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, fog: false } ), folk.length );
		under.boundingSphere = new Sphere( middle.clone(), 90 );
		under.renderOrder = 1;
		under.userData.clear = true;
		group.add( under );

	};

	let asked = false;
	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( middle ) < FAR;
		group.visible = near;
		if ( ! near ) { last = null; return; }
		if ( ! asked ) { asked = true; loadCrowd().then( make, () => {} ); }
		if ( ! meshes.length ) return;
		// The ride, in the hall's own axes.
		const { at: { value: at }, way: { value: way } } = hallRide, e = - at.x - east, n = at.z - north, dn = way.y, de = - way.x;
		let car = null;
		if ( at.y > floor - 2 && at.y < floor + 12 && Math.hypot( e, n ) < 110 ) {

			car = { x: e * sin + n * cos, z: e * cos - n * sin, dx: de * sin + dn * cos, dz: de * cos - dn * sin, long: way.z, wide: way.w, up: at.y - floor, speed: 0 };
			if ( last && dt > 1e-4 ) car.speed = Math.max( - 60, Math.min( 60, ( ( car.x - last.x ) * car.dx + ( car.z - last.z ) * car.dz ) / dt ) );

		}

		last = car;
		crowded.step( Math.min( dt, 0.1 ), car );
		for ( const mesh of meshes ) mesh.count = 0;
		for ( const who of folk ) {

			const mesh = meshes[ who.id % KINDS ], i = mesh.count ++, y = floor + who.up;
			v.set( - ( east + who.x * sin + who.z * cos ), y, north + who.x * cos - who.z * sin );
			const c = Math.cos( who.turn ), s = Math.sin( who.turn );
			mesh.setMatrixAt( i, m.compose( v, q.setFromAxisAngle( up, - Math.atan2( c * sin + s * cos, c * cos - s * sin ) ), one ) );
			mesh.geometry.attributes.walk.setXYZW( i, mesh.userData.kind * FRAMES, who.phase, who.stir, who.id * 0.618 % 1 );
			v.y += 0.02;
			under.setMatrixAt( who.id, m.makeTranslation( v ) );

		}

		under.instanceMatrix.needsUpdate = true;
		for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.walk.needsUpdate = true;

	} );
	return group;

}

let paint = null;
