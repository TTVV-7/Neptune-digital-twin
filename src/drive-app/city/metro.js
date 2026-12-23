import { Color, Euler, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { railcars } from './railcars.js';

// The subway's trains, in the tunnels tunnels.js built: one or more on every track that has a
// station or is long enough, stopping at each platform, windows and headlamps lit. Drawn only while
// somebody's down there, or by a mouth they come out of. One that finds your ride on its track keeps
// out of its way, backing off before it or hurrying on ahead of it: a tunnel has no room to pass.

const REACH = 420;
const TOP = 0.14;	// the rails' tops over the track's floor
const FAST = 17, BRAKE = 1.1, PICK = 1, WAIT = 9;	// m/s, m/s², and s at a platform
const SPACING = 1300;
const CLEAR = 17;	// m it keeps from your ride
const FORM = [ [ 'trainend', false ], [ 'trainmiddle', false ], [ 'trainend', true ] ];
const LIVERIES = [ 0x1b62a8, 0xe4e8ea, 0x1b62a8, 0x2a8a6a ];

/**
 * The tracks end to end, where they meet: each { points: [ [ east, north, height ] ], along, long, stops: [ m ] }.
 * @param under the city's: { tracks, halls }
 */
export function metroLines( under ) {

	const parts = ( under?.tracks ?? [] ).map( ( [ line, y ] ) => y.map( ( h, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10, h / 10 ] ) ), left = new Set( parts.keys() ), lines = [];
	const meets = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 1 && Math.abs( a[ 2 ] - b[ 2 ] ) < 1;
	const way = ( a, b ) => { const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l ]; };
	const straight = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] > 0.8;
	while ( left.size ) {

		// (The longest first, and on from both its ends.)
		let id = - 1;
		for ( const i of left ) if ( id < 0 || parts[ i ].length > parts[ id ].length ) id = i;
		left.delete( id );
		let points = parts[ id ].slice();
		for ( let more = true; more; ) {

			more = false;
			for ( const i of left ) {

				const p = parts[ i ], end = points[ points.length - 1 ], on = way( points[ points.length - 2 ], end ), from = way( points[ 0 ], points[ 1 ] );
				if ( meets( end, p[ 0 ] ) && straight( on, way( p[ 0 ], p[ 1 ] ) ) ) points = [ ...points, ...p.slice( 1 ) ];
				else if ( meets( points[ 0 ], p[ p.length - 1 ] ) && straight( way( p[ p.length - 2 ], p[ p.length - 1 ] ), from ) ) points = [ ...p.slice( 0, - 1 ), ...points ];
				else continue;
				left.delete( i );
				more = true;
				break;

			}

		}

		const along = [ 0 ];
		for ( let i = 1; i < points.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( points[ i ][ 0 ] - points[ i - 1 ][ 0 ], points[ i ][ 1 ] - points[ i - 1 ][ 1 ] ) );
		const long = along[ along.length - 1 ], stops = [];
		for ( const { line, y } of under.halls ?? [] ) {

			const k = Math.floor( y.length / 2 ), x = line[ k * 2 ] / 10, n = line[ k * 2 + 1 ] / 10;
			let best = 12, d = null;
			points.forEach( ( p, i ) => { const off = Math.hypot( p[ 0 ] - x, p[ 1 ] - n ); if ( off < best && Math.abs( p[ 2 ] - y[ k ] / 10 ) < 2.5 ) { best = off; d = along[ i ]; } } );
			if ( d !== null ) stops.push( d );

		}

		if ( long > 220 || stops.length && long > 120 ) lines.push( { points, along, long, stops: stops.sort( ( a, b ) => a - b ).filter( ( d, i ) => ! i || d - stops[ i - 1 ] > 40 ) } );

	}

	return lines;

}

// Where d m along a line is, into `out`.
function place( { points, along }, d, out ) {

	let lo = 0, hi = along.length - 2;
	while ( lo < hi ) { const mid = lo + hi + 1 >> 1; if ( along[ mid ] <= d ) lo = mid; else hi = mid - 1; }
	const a = points[ lo ], b = points[ lo + 1 ], t = Math.max( 0, Math.min( 1, ( d - along[ lo ] ) / ( along[ lo + 1 ] - along[ lo ] || 1 ) ) );
	out.e = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t; out.n = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t; out.h = a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t;
	return out;

}

// The trains' own part, without anything drawn (and so tested in node).
export function runMetro( lines, lengths ) {

	const whole = lengths.reduce( ( s, l ) => s + l + 0.6, - 0.6 );
	const trains = lines.flatMap( ( line, id ) => Array.from( { length: Math.max( 1, Math.round( line.long / SPACING ) ) }, ( _, k, count = Math.max( 1, Math.round( line.long / SPACING ) ) ) => ( { line, id, front: ( line.long + whole ) * ( ( k + 0.35 + id * 0.31 % 0.5 ) / count % 1 ), speed: FAST * 0.6, wait: 0, done: - 1 } ) ) );
	return {
		trains, whole,
		// ( car: { east, north, y } of the player's ride, or null )
		update( dt, car ) {

			for ( const train of trains ) {

				const { line } = train;
				// The next place it has to stand at: a platform, or short of somebody on its track.
				let gap = Infinity, platform = - 1, flee = 0;
				line.stops.forEach( ( d, i ) => { const to = Math.min( line.long, d + whole / 2 ) - train.front; if ( i !== train.done && to > - 1.5 && to < gap ) { gap = to; platform = i; } } );
				if ( car ) {

					let best = 3, at = null;
					line.points.forEach( ( p, i ) => {

						if ( ! i || Math.abs( p[ 2 ] - car.y ) > 3 ) return;
						const a = line.points[ i - 1 ], ex = p[ 0 ] - a[ 0 ], ey = p[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( car.east - a[ 0 ] ) * ex + ( car.north - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ), off = Math.hypot( a[ 0 ] + ex * t - car.east, a[ 1 ] + ey * t - car.north );
						if ( off < best ) { best = off; at = line.along[ i - 1 ] + Math.sqrt( ex * ex + ey * ey ) * t; }

					} );
					if ( at !== null && at > train.front - 1 ) {

						// (Its lamps in your face, no nearer than leaves the camera behind you some room.)
						if ( at - CLEAR - train.front < gap ) { gap = at - CLEAR - train.front; platform = - 1; }
						if ( gap < 0 ) flee = Math.max( - 32, gap * 1.6 - 1 );

					} else if ( at !== null ) {

						// (Behind it, or under it where two tracks come together.)
						const behind = Math.max( 0, train.front - whole - at );
						if ( behind < 40 ) flee = Math.max( FAST * 0.6, Math.abs( car.speed ?? 0 ) + ( 40 - behind ) * 0.4 );

					}

				}

				for ( const other of trains ) if ( other !== train && other.line === line && other.front > train.front && other.front - whole - 25 - train.front < gap ) { gap = other.front - whole - 25 - train.front; platform = - 1; }
				train.flees = !! flee;
				if ( flee ) {

					train.wait = 0;
					train.speed += Math.max( - 30 * dt, Math.min( 30 * dt, flee - train.speed ) );
					train.front = Math.max( - 1, train.front + train.speed * dt );
					if ( train.front - whole > line.long ) { train.front = 0; train.done = - 1; }
					continue;

				}

				if ( train.speed < 0 ) train.speed = 0;
				if ( train.wait > 0 ) { train.wait -= dt; train.speed = 0; continue; }
				if ( platform >= 0 && gap < 0.6 ) { train.wait = WAIT; train.done = platform; train.speed = 0; continue; }
				const most = Math.min( FAST, gap < 200 ? Math.sqrt( 2 * BRAKE * Math.max( 0, gap ) ) + ( gap > 0.6 ? 0.3 : 0 ) : FAST );
				train.speed = train.speed < most ? Math.min( most, train.speed + PICK * dt ) : Math.max( most, train.speed - BRAKE * 2.5 * dt );
				train.front += train.speed * dt;
				if ( train.front - whole > line.long ) { train.front = 0; train.done = - 1; train.speed = FAST * 0.6; }

			}

		},
	};

}

/**
 * @param under the city's record of what's under it, or null
 * @param liveries, form the trains' colours and cars; lit how strongly their windows shine; name their meshes'
 *   (the trains up on the elevated lines are these too: elevated.js)
 */
export function buildMetro( under, { liveries = LIVERIES, form = FORM, lit = 1, name: called = 'tunnel-train' } = {} ) {

	const lines = metroLines( under );
	if ( ! lines.length ) return null;
	const kinds = railcars(), group = new Group(), cars = form.map( ( [ name, turned ] ) => ( { name, turned, length: kinds[ name ].length } ) );
	group.name = 'metro';
	const run = runMetro( lines, cars.map( c => c.length ) );
	// (Its windows are lit from inside, and its lamps: known by their own colours.)
	const material = new MeshLambertMaterial( { vertexColors: true } );
	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nvarying vec3 vLit;' ).replace( '#include <color_vertex>', /* glsl */`#include <color_vertex>
			vec3 own = color.rgb;
			vColor.rgb = own;
			#ifdef USE_INSTANCING_COLOR
				vColor.rgb = mix( own, instanceColor.rgb, step( 0.97, min( own.r, min( own.g, own.b ) ) ) );
			#endif
			float pane = 1.0 - step( 0.0025, distance( own, vec3( 0.01176, 0.01569, 0.02353 ) ) ), lamp = step( 0.97, own.r ) * ( 1.0 - step( 0.1, abs( own.b - 0.7 ) ) );
			vLit = vec3( 0.86, 0.82, 0.68 ) * pane * ${ lit.toFixed( 2 ) } + vec3( 3.0, 2.8, 2.3 ) * lamp;` );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nvarying vec3 vLit;' ).replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vLit;' );

	};

	// (Told apart from the others' by how lit it is: the same function made it.)
	material.customProgramCacheKey = () => `metro-${ lit }`;
	const meshes = {};
	for ( const { name } of cars ) if ( ! meshes[ name ] ) {

		const mesh = meshes[ name ] = new InstancedMesh( kinds[ name ].geometry, material, run.trains.length * cars.filter( c => c.name === name ).length );
		mesh.setColorAt( 0, new Color() );
		mesh.name = called;
		mesh.raycast = () => {};
		mesh.frustumCulled = false;
		mesh.count = 0;
		group.add( mesh );

	}

	const a = {}, b = {}, q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), m = new Matrix4(), euler = new Euler( 0, 0, 0, 'YXZ' ), colour = new Color();
	const state = { near: 0 };
	return {
		group, lines, run, state,
		// ( below: is somebody under the ground or by a mouth; ride: the player's Driver, or null )
		update( camera, dt, { below = false, ride = null } = {} ) {

			group.visible = below;
			let near = 0;
			if ( below ) {

				run.update( Math.min( dt, 0.1 ), ride );
				const east = - camera.x, north = camera.z;
				for ( const name in meshes ) meshes[ name ].count = 0;
				for ( const train of run.trains ) {

					let at = train.front;
					for ( const { name, turned, length } of cars ) {

						const front = at - length * 0.18, back = at - length * 0.82;
						at -= length + 0.6;
						if ( front > train.line.long || back < 0 ) continue;
						place( train.line, front, a );
						place( train.line, back, b );
						const e = ( a.e + b.e ) / 2, n = ( a.n + b.n ) / 2, h = ( a.h + b.h ) / 2 + TOP, far = Math.hypot( e - east, n - north );
						if ( far > REACH ) continue;
						if ( Math.abs( h - camera.y ) < 9 ) near = Math.max( near, ( 1 - far / 120 ) * ( 0.25 + 0.75 * train.speed / FAST ) );
						const heading = Math.atan2( a.e - b.e, a.n - b.n ), pitch = Math.atan2( a.h - b.h, length * 0.64 ), mesh = meshes[ name ], i = mesh.count ++;
						q.setFromEuler( euler.set( turned ? pitch : - pitch, - heading + ( turned ? Math.PI : 0 ), 0 ) );
						mesh.setMatrixAt( i, m.compose( v.set( - e, h, n ), q, one ) );
						mesh.setColorAt( i, colour.setHex( liveries[ train.id % liveries.length ] ) );
						if ( ride && ! train.flees && Math.abs( ride.y - h ) < 3 ) bump( ride, e, n, heading, length, train.speed );

					}

				}

				for ( const name in meshes ) if ( meshes[ name ].count ) meshes[ name ].instanceMatrix.needsUpdate = meshes[ name ].instanceColor.needsUpdate = true;

			}

			state.near = near;

		},
	};

	// Your ride against one: put back out of it, the shorter way, most of its speed gone.
	function bump( ride, e, n, heading, length, speed ) {

		const de = ride.east - e, dn = ride.north - n, ue = Math.sin( heading ), un = Math.cos( heading ), ahead = de * ue + dn * un, across = de * un - dn * ue;
		const turn = ride.heading * Math.PI / 180, square = Math.abs( Math.sin( turn ) * ue + Math.cos( turn ) * un );
		const half = 1.43 + ( ride.width || 1.9 ) / 2 * square + ( ride.length || 4.4 ) / 2 * ( 1 - square ), long = length / 2 + ( ride.length || 4.4 ) / 2 * square + ( ride.width || 1.9 ) / 2 * ( 1 - square );
		if ( Math.abs( ahead ) > long || Math.abs( across ) > half ) return;
		const end = long - Math.abs( ahead ), side = half - Math.abs( across );
		if ( end < side + 1 ) { const s = Math.sign( ahead ) || 1; ride.east += ue * s * ( end + 0.05 ); ride.north += un * s * ( end + 0.05 ); ride.speed = s > 0 ? Math.max( - 3, Math.min( 3, ride.speed * - 0.2 ) ) + ( Math.cos( turn - heading ) * speed ) * 0.6 : ride.speed * - 0.2; }
		else { const s = across < 0 ? - 1 : 1; ride.east += un * s * ( side + 0.05 ); ride.north -= ue * s * ( side + 0.05 ); ride.speed *= 0.97; }	// (a scrape along it)

	}

}
