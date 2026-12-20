import Pbf from 'pbf';
import { VectorTile } from '@mapbox/vector-tile';

// The rules for the made-up traffic on the Earth (traffic.js, docs/world-drive.md "Made-up traffic"),
// kept apart from three so node's tests can take them: the roads round the car, read from
// OpenStreetMap's road lines as OpenFreeMap serves them (OpenMapTiles vector tiles, its
// "transportation" layer: © OpenMapTiles, © OpenStreetMap contributors, ODbL), joined into a network
// where they meet, and cars driving it: along their side of the road (the left in the countries that
// drive on the left), at about the speed the road's class is driven at, slowing behind the car ahead
// and for the player's car in their way, turning at junctions (mostly carrying on, never the wrong
// way up a one-way street) and turning round at a dead end. Google's tiles don't say where a road is,
// so this is where they come from; the lines are OpenStreetMap's, not Google's picture, and can be a
// few metres off the road in it.

export const TILE_ZOOM = 14;
const M_PER_DEG = 111320;
const DEG = Math.PI / 180;
// The roads cars drive on, by OpenMapTiles' class: how fast (m/s), how far from the line's middle
// each side's lane is (m), and how likely a car is to start on one (and to turn into one).
export const ROADS = {
	motorway: { speed: 26, side: 5.5, weight: 3 },
	trunk: { speed: 20, side: 4.5, weight: 3 },
	primary: { speed: 14, side: 3.5, weight: 3 },
	secondary: { speed: 13, side: 3, weight: 2.5 },
	tertiary: { speed: 11, side: 2.6, weight: 2 },
	minor: { speed: 8.5, side: 1.9, weight: 1 },
};
// Road ends this close (m) are one junction (where a road's cut at a tile's edge, its two halves'
// ends aren't always the same point).
const JOIN = 3;
// A car keeps this far (m) behind the one ahead, and stops this far short of the player's car.
const GAP = 9;
const PLAYER_GAP = 7;
// How far ahead (m) a car looks for one to slow for.
const LOOK = 45;
// How fast a car speeds up and slows down (m/s²).
const SPEED_UP = 2.5;
const SLOW_DOWN = 6;

// The tile ( x, y ) at `zoom` that ( lat, lon ) in degrees is in, and where in it (0 to 1 across, down).
export function tileOf( lat, lon, zoom = TILE_ZOOM ) {

	const n = 2 ** zoom;
	const fx = ( lon + 180 ) / 360 * n;
	const r = lat * DEG;
	const fy = ( 1 - Math.log( Math.tan( r ) + 1 / Math.cos( r ) ) / Math.PI ) / 2 * n;
	return { x: Math.floor( fx ), y: Math.floor( fy ), z: zoom, u: fx - Math.floor( fx ), v: fy - Math.floor( fy ) };

}

// The tiles within `reach` m of ( lat, lon ): the one it's in and those whose edge is that close.
export function tilesNear( lat, lon, reach, zoom = TILE_ZOOM ) {

	const { x, y, u, v } = tileOf( lat, lon, zoom );
	const across = 40075016 * Math.cos( lat * DEG ) / 2 ** zoom;
	const near = reach / across;
	const xs = [ x, ...( u < near ? [ x - 1 ] : [] ), ...( u > 1 - near ? [ x + 1 ] : [] ) ];
	const ys = [ y, ...( v < near ? [ y - 1 ] : [] ), ...( v > 1 - near ? [ y + 1 ] : [] ) ];
	const n = 2 ** zoom;
	return xs.flatMap( tx => ys.map( ty => ( { x: ( tx % n + n ) % n, y: ty, z: zoom } ) ) );

}

// The roads cars drive on in a vector tile's bytes (OpenMapTiles' schema): [ { kind (ROADS' key),
// oneway (1: along its points, -1: against them, 0: both ways), points: [ [ lat, lon ] ] } ]. Not
// tunnels (under the ground Google draws) nor ramps' loops' service roads, paths, tracks or rail.
export function roadsOf( bytes, { x, y, z } ) {

	const tile = new VectorTile( new Pbf( bytes ) );
	const layer = tile.layers.transportation;
	if ( ! layer ) return [];
	const n = 2 ** z;
	const roads = [];
	for ( let i = 0; i < layer.length; i ++ ) {

		const feature = layer.feature( i );
		const { class: kind, brunnel, oneway } = feature.properties;
		if ( feature.type !== 2 || ! ROADS[ kind ] || brunnel === 'tunnel' ) continue;
		const extent = feature.extent;
		for ( const line of feature.loadGeometry() ) {

			if ( line.length < 2 ) continue;
			const points = line.map( p => {

				const lon = ( x + p.x / extent ) / n * 360 - 180;
				const lat = Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + p.y / extent ) / n ) ) ) / DEG;
				return [ lat, lon ];

			} );
			roads.push( { kind, oneway: oneway === 1 || oneway === - 1 ? oneway : 0, points } );

		}

	}

	return roads;

}

// Whether cars keep left at ( lat, lon ): the countries that drive on the left, roughly by their
// boxes (the UK and Ireland, Japan, Australia and New Zealand, the Indian subcontinent, southern
// Africa's, Indonesia, Malaysia, Singapore, Thailand, Hong Kong; a few neighbours' edges go with them).
const LEFT = [
	[ 49.8, - 10.8, 61, 2 ], [ 24, 122.9, 46, 146 ], [ - 44, 112, - 10, 154 ], [ - 47.5, 166, - 34, 179 ],
	[ 5.9, 68, 35.5, 92.5 ], [ - 35, 11, - 8, 41 ], [ - 11, 95, 7.5, 141 ], [ 0.8, 99.5, 7.5, 119.5 ],
	[ 5.5, 97.3, 20.5, 105.6 ], [ 22.1, 113.8, 22.6, 114.5 ],
];
export const drivesLeft = ( lat, lon ) => LEFT.some( ( [ s, w, n, e ] ) => lat >= s && lat <= n && lon >= w && lon <= e );

// The road network from roads (roadsOf's), in metres east and north of `origin` ({ lat, lon }):
// { nodes: [ { lat, lon, e, n, out: [ edge ] } ], edges: [ { from, to, kind, length, way (°, from
// north), next: [ edge ] } ] }: an edge each way along each stretch between two points of a road,
// but only along a one-way road's way.
export function roadNetwork( roads, origin ) {

	const cos = Math.cos( origin.lat * DEG );
	const nodes = [];
	const grid = new Map();
	const cell = ( e, n ) => `${ Math.floor( e / JOIN ) },${ Math.floor( n / JOIN ) }`;
	const nodeAt = ( lat, lon ) => {

		const e = ( lon - origin.lon ) * M_PER_DEG * cos;
		const n = ( lat - origin.lat ) * M_PER_DEG;
		const ce = Math.floor( e / JOIN ), cn = Math.floor( n / JOIN );
		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) {

			for ( const id of grid.get( `${ ce + a },${ cn + b }` ) ?? [] ) if ( Math.hypot( nodes[ id ].e - e, nodes[ id ].n - n ) < JOIN ) return id;

		}

		const id = nodes.length;
		nodes.push( { lat, lon, e, n, out: [] } );
		const key = cell( e, n );
		if ( ! grid.has( key ) ) grid.set( key, [] );
		grid.get( key ).push( id );
		return id;

	};
	const edges = [];
	const seen = new Set();
	const add = ( from, to, kind ) => {

		const key = `${ from }>${ to }`;
		if ( from === to || seen.has( key ) ) return;
		seen.add( key );
		const a = nodes[ from ], b = nodes[ to ];
		const length = Math.hypot( b.e - a.e, b.n - a.n );
		const edge = { id: edges.length, from, to, kind, length, way: ( Math.atan2( b.e - a.e, b.n - a.n ) / DEG + 360 ) % 360 };
		edges.push( edge );
		a.out.push( edge );

	};
	for ( const road of roads ) {

		const ids = road.points.map( ( [ lat, lon ] ) => nodeAt( lat, lon ) );
		for ( let i = 1; i < ids.length; i ++ ) {

			if ( road.oneway >= 0 ) add( ids[ i - 1 ], ids[ i ], road.kind );
			if ( road.oneway <= 0 ) add( ids[ i ], ids[ i - 1 ], road.kind );

		}

	}

	return { nodes, edges, origin };

}

// Where a car on `edge` `s` m along it is: { lat, lon, heading } on its side of the road.
export function placeOn( network, edge, s, left = false ) {

	const a = network.nodes[ edge.from ], b = network.nodes[ edge.to ];
	const t = edge.length > 0 ? Math.min( 1, Math.max( 0, s / edge.length ) ) : 0;
	const way = edge.way * DEG;
	// (Two-way roads: its side's lane; a one-way road's cars keep to the middle.)
	const twoWay = network.nodes[ edge.to ].out.some( e => e.to === edge.from );
	const side = twoWay ? ROADS[ edge.kind ].side * ( left ? - 1 : 1 ) : 0;
	const e = a.e + ( b.e - a.e ) * t + Math.cos( way ) * side;
	const n = a.n + ( b.n - a.n ) * t - Math.sin( way ) * side;
	const { origin } = network;
	return { lat: origin.lat + n / M_PER_DEG, lon: origin.lon + e / ( M_PER_DEG * Math.cos( origin.lat * DEG ) ), heading: edge.way, e, n };

}

// The edge a car on `edge` goes on to at its end: mostly the one going on straightest, on a road as
// big, never back the way it came unless the road ends there (a dead end, or the tiles' edge).
export function nextEdge( network, edge, random = Math.random ) {

	const choices = network.nodes[ edge.to ].out.filter( e => e.to !== edge.from );
	if ( ! choices.length ) return network.nodes[ edge.to ].out[ 0 ] ?? null;
	const weights = choices.map( e => {

		let turn = Math.abs( e.way - edge.way ) % 360;
		if ( turn > 180 ) turn = 360 - turn;
		return ( turn < 30 ? 6 : turn < 120 ? 1.5 : 0.3 ) * ROADS[ e.kind ].weight;

	} );
	let pick = random() * weights.reduce( ( a, b ) => a + b, 0 );
	for ( let i = 0; i < choices.length; i ++ ) {

		pick -= weights[ i ];
		if ( pick <= 0 ) return choices[ i ];

	}

	return choices[ choices.length - 1 ];

}

// A spot to start a car on: { edge, s } (s: metres along the edge), between `near` and `far` m from
// ( e, n ) (metres east and north of the network's origin), the bigger roads likelier; or null if
// there's none. (Looked for every STEP m along each road, as one long road can pass right by.)
const STEP = 15;
export function startEdge( network, e, n, near, far, random = Math.random ) {

	const choices = [];
	let total = 0;
	for ( const edge of network.edges ) {

		if ( edge.length < 8 ) continue;
		const a = network.nodes[ edge.from ], b = network.nodes[ edge.to ];
		const steps = Math.max( 1, Math.round( edge.length / STEP ) );
		for ( let k = 0; k < steps; k ++ ) {

			const t = ( k + 0.5 ) / steps;
			const d = Math.hypot( a.e + ( b.e - a.e ) * t - e, a.n + ( b.n - a.n ) * t - n );
			if ( d < near || d > far ) continue;
			total += ROADS[ edge.kind ].weight * edge.length / steps;
			choices.push( [ edge, t * edge.length, total ] );

		}

	}

	if ( ! choices.length ) return null;
	const pick = random() * total;
	const [ edge, s ] = choices.find( ( [ , , upTo ] ) => upTo >= pick );
	return { edge, s };

}

// The cars, `dt` s on: each { edge, s, speed, length }, along its edge and on to the next; slowing
// for the car ahead on its edge (or just past its end) and for the player's car (`player`: { e, n },
// or null) a few metres ahead on its way. The cars are changed in place.
export function driveOn( network, cars, dt, player = null, random = Math.random ) {

	for ( const car of cars ) {

		if ( ! car.edge ) continue;
		let want = ROADS[ car.edge.kind ].speed * ( car.pace ?? 1 );
		// The car ahead: on its edge further on, or on the edge it'll most likely go on to.
		for ( const other of cars ) {

			if ( other === car || ! other.edge ) continue;
			let ahead = null;
			if ( other.edge === car.edge && other.s > car.s ) ahead = other.s - car.s;
			else if ( other.edge.from === car.edge.to && other.edge.to !== car.edge.from ) ahead = car.edge.length - car.s + other.s;
			if ( ahead === null || ahead > LOOK ) continue;
			// (No faster than it can stop from in the room it has, braking gently.)
			const room = ahead - ( car.length + other.length ) / 2 - GAP;
			want = Math.min( want, room <= 0 ? 0 : other.speed + Math.sqrt( SLOW_DOWN * room ) );

		}

		// The player's car, in its way (on its side of the road, within a few metres of its line).
		if ( player ) {

			const here = placeOn( network, car.edge, car.s );
			const way = car.edge.way * DEG;
			const de = player.e - here.e, dn = player.n - here.n;
			const along = de * Math.sin( way ) + dn * Math.cos( way );
			const across = de * Math.cos( way ) - dn * Math.sin( way );
			const room = along - PLAYER_GAP - car.length / 2;
			if ( along > 0 && along < LOOK && Math.abs( across ) < 2.5 ) want = Math.min( want, room <= 0 ? 0 : Math.sqrt( SLOW_DOWN * room ) );

		}

		car.speed = want > car.speed ? Math.min( want, car.speed + SPEED_UP * dt ) : Math.max( want, car.speed - SLOW_DOWN * dt );
		car.s += car.speed * dt;
		while ( car.edge && car.s > car.edge.length ) {

			car.s -= car.edge.length;
			car.edge = nextEdge( network, car.edge, random );

		}

	}

	return cars;

}

// Which way a car the player's car runs into is knocked (scene x, z: a unit vector): the way the
// player's car is going. `heading` (° clockwise from north) is the way its nose points; `motion`
// ({ x, z }, scene) how it moved last frame. Backing into a car knocks it backwards (away from the
// player), not forwards through the player's car to land in front of it.
export function knockAlong( heading, motion = null ) {

	const RAD = Math.PI / 180;
	const x = - Math.sin( heading * RAD ), z = Math.cos( heading * RAD );
	const backing = !! motion && motion.x * x + motion.z * z < 0;
	return backing ? { x: - x, z: - z } : { x, z };

}
