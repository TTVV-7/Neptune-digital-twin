import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector2 } from 'three';
import { Copies, frame } from './district.js';
import { loadPlaneArt, planeArt } from '../plane-art.js';
import { loadShipArt, shipArt, shipMaterial } from '../ship-art.js';
import { loadArt } from '../rides/art.js';
import { sit } from '../rides/figure.js';
import { createMoorings } from './moorings.js';
import { createMooringLines } from './mooring-lines.js';
import { buildDocks } from './docks.js';
import { wakeMaterial as foamWake } from './water.js';
import { buildMoored, buildTow, towAt } from './tows.js';
import { planBooms } from './booms-plan.js';

// The harbour's own things, made up from what OpenStreetMap says of it (scripts/make-extras.py):
// - boats in the marinas: a sailing boat, a cruiser, a speedboat, an inflatable or a fishing boat moored bow-out at most of the
//   berths along each float (a narrow pier), where there's water for one;
// - a container ship alongside each quay that has ship-to-shore cranes, and freighters at anchor
//   out in the open water (all of them the world's ships' own models, ship-art.js's);
// - helicopters on the helipads and float planes moored off a seaplane base's gates (the world's
//   planes' own models, plane-art.js's);
// - handrails round the wharves and piers, on the sides over the water;
// - chain-link fences round the port's terminals and yards.
// - boats under way: a few cruisers, yachts, speedboats, sailing boats, tugs and fishing boats going to and fro between
//   stretches of open water, each with a wake;
// - the ropes, fenders, power leads, gangways and anchor chains of those that lie still (mooring-lines.js);
// None of it is solid. The moored boats are instanced, the nearest drawn whole and the rest light (moorings.js).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const BOATS_TO = TOUCH ? 350 : 700;
const SHIPS_TO = TOUCH ? 1500 : 4000;
const RAILS_TO = TOUCH ? 120 : 220;
const PAINTS = {
	sailing: [ { hull: 0xf4f4f2, band: 0x274b7a, top: 0xf4f4f2 }, { hull: 0x1f3a5c, band: 0xf4f4f2, top: 0xeeeeea }, { hull: 0xf0ede4, band: 0x8a2f2a, top: 0xf4f4f2 } ],
	pleasure: [ { hull: 0xf4f4f2, band: 0x274b7a, top: 0xdedfe2 }, { hull: 0xf2f2ee, band: 0x2f6b4f, top: 0xe6e6e2 }, { hull: 0x23272c, band: 0xf2f2ee, top: 0xe8e8e4 } ],
	runabout: [ { hull: 0xf4f4f2, band: 0xb3261e, top: 0xe8e8e4 }, { hull: 0xf4f4f2, band: 0x274b7a, top: 0xe8e8e4 }, { hull: 0x23272c, band: 0xf0b429, top: 0xe8e8e4 }, { hull: 0xf2f2ee, band: 0x2f8f5b, top: 0xe6e6e2 } ],
	fishing: [ { hull: 0x2b5c8a, band: 0xf0f0ec, top: 0xf0f0ec }, { hull: 0x7b1e1e, band: 0xf0f0ec, top: 0xe8e6de } ],
	rib: [ { hull: 0xf4f4f2, band: 0xe8641c, top: 0xf4f4f2 }, { hull: 0x3a4148, band: 0xf4f4f2, top: 0xf4f4f2 } ],
	yacht: [ { hull: 0x1d2f4a, band: 0xf4f4f2, top: 0xf6f6f3 }, { hull: 0xf4f4f2, band: 0xf4f4f2, top: 0xf6f6f3 } ],
	tug: [ { hull: 0x1b1b1b, band: 0xd23a22, top: 0xf0f0ec }, { hull: 0x1f3a5c, band: 0xe0a92a, top: 0xf0f0ec } ],
	cargo: [ { hull: 0x283a57, band: 0x7a2a22, top: 0xeeeeea }, { hull: 0x1d1d1d, band: 0x7a2a22, top: 0xeeeeea }, { hull: 0x2d5a3d, band: 0x7a2a22, top: 0xeeeeea } ],
	tanker: [ { hull: 0x7b1e1e, band: 0x1d1d1d, top: 0xeeeeea }, { hull: 0x1d1d1d, band: 0x7b1e1e, top: 0xeeeeea } ],
};
const LIVERIES = [ { body: 0xf4f4f2, tail: 0x1f4e8c, stripe: 0x1f4e8c }, { body: 0xf2c230, tail: 0x23272c, stripe: 0x23272c }, { body: 0xf4f4f2, tail: 0xb3261e, stripe: 0xb3261e }, { body: 0x2a6f8f, tail: 0xf4f4f2, stripe: 0xf4f4f2 } ];
const UNDER_WAY = TOUCH ? 8 : 20;
// (m/s)
const KNOTS = { pleasure: 9, sailing: 3.4, fishing: 5.5, runabout: 14, rib: 15, yacht: 7, tug: 5 };
const SIZES = { sailing: [ [ 9, 3 ], [ 12, 3.7 ] ], pleasure: [ [ 8.4, 3 ], [ 11, 3.7 ] ], runabout: [ [ 5.6, 2.2 ], [ 6.6, 2.4 ] ], fishing: [ [ 13, 4.3 ] ], rib: [ [ 6.6, 2.5 ] ], yacht: [ [ 26, 6.4 ] ], tug: [ [ 28, 10.4 ] ] };
// How close (m) a boat is drawn whole, for its length, and the most of them; and one under way.
const WHOLE = TOUCH ? { near: long => 30 + long * 1.2, most: 10 } : { near: long => 75 + long * 2.5, most: 60 };
// Whoever's at the wheel of an open boat: the hips, the hands and the feet of the figure (rides/figure.js),
// in the boat's frame but facing the bow along -z, as the rides are.
const HELM = {
	runabout: { at: [ 0.55, 0.74, 0.28 ], hands: [ 0.7, 0.99, - 0.17 ], feet: - 0.32, feetY: 0.34 },
	rib: { at: [ 0, 1.13, 0.55 ], hands: [ 0.15, 1.3, - 0.02 ], feet: 0.02, feetY: 0.55 },
};
const JACKETS = [ 0xd8412f, 0x2363a8, 0xf0a020, 0x2b3a4a ];

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const points = ring => {

	const p = [];
	for ( let i = 0; i < ring.length; i += 2 ) p.push( new Vector2( ring[ i ] / 10, ring[ i + 1 ] / 10 ) );
	return p;

};

const inside = ( p, x, y ) => {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

		if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;

	}

	return hit;

};

// A chain-link panel, 3 m of it: the wire's diamonds, a rail along the top and a post.
function linkTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.strokeStyle = '#aeb3b6';
	ctx.lineWidth = 2.2;
	for ( let k = - 16; k < 32; k ++ ) {

		ctx.beginPath(); ctx.moveTo( k * 16, 0 ); ctx.lineTo( k * 16 + 256, 256 ); ctx.stroke();
		ctx.beginPath(); ctx.moveTo( k * 16, 256 ); ctx.lineTo( k * 16 + 256, 0 ); ctx.stroke();

	}

	ctx.fillStyle = '#8d9396';
	ctx.fillRect( 0, 0, 256, 9 );
	ctx.fillRect( 0, 247, 256, 9 );
	ctx.fillRect( 0, 0, 9, 256 );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;

}

/**
 * @param extras make-extras.py's file
 * @param at the ground's height at (east, north): the shore's, 0.8, over the sea
 * @param footprints build.js's
 * @param size the city's [ width, height ] (m)
 * @param docks the ships that lie at docks (place.js): { at, heading, size: [ across, along ] }, for the others to keep clear of
 */
export function buildHarbour( extras, at, footprints, { skip = null, nearestRoad = () => null, built = () => false, size = [ 8000, 8000 ], modelled = false, origin = [ 49, - 123 ], docks: lying = [] } = {} ) {

	const group = new Group();
	group.name = 'harbour';
	const wet = ( e, n ) => at( e, n ) < 1;
	const cells = [];
	// (A berth here and there, for a look at the marinas.)
	const berths = [];
	const count = { boats: 0, ships: 0, aircraft: 0, rails: 0, fences: 0, moving: 0 };
	const movers = [];
	let craft = () => null, clock = 0;

	// Where the piers are, in 30 m squares: their rings, and their lines' pieces with their widths.
	const rings = ( extras?.piers ?? [] ).map( points ).filter( p => p.length >= 3 );
	const floats = ( extras?.pier_lines ?? [] ).map( ( [ line, width, fishing ] ) => ( { p: points( line ), width, fishing } ) );
	const grid = new Map();
	const mark = ( x, y, item ) => {

		const key = `${ Math.floor( x / 30 ) },${ Math.floor( y / 30 ) }`;
		let list = grid.get( key );
		if ( ! list ) grid.set( key, list = new Set() );
		list.add( item );

	};

	for ( const p of rings ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		const item = { ring: p };
		for ( let x = x0; x <= x1 + 30; x += 30 ) for ( let y = y0; y <= y1 + 30; y += 30 ) mark( x, y, item );

	}

	for ( const float of floats ) for ( let i = 0; i < float.p.length - 1; i ++ ) {

		const a = float.p[ i ], b = float.p[ i + 1 ], item = { a, b, width: float.width, float };
		const steps = Math.max( 1, Math.ceil( a.distanceTo( b ) / 15 ) );
		for ( let k = 0; k <= steps; k ++ ) mark( a.x + ( b.x - a.x ) * k / steps, a.y + ( b.y - a.y ) * k / steps, item );

	}

	// Whether a spot is on (or within `margin` of) a pier other than `but`.
	const onPier = ( x, y, margin, but = null ) => {

		const cx = Math.floor( x / 30 ), cy = Math.floor( y / 30 );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const item of grid.get( `${ cx + dx },${ cy + dy }` ) ?? [] ) {

			if ( item.ring ) {

				if ( item.ring !== but && inside( item.ring, x, y ) ) return true;
				continue;

			}

			if ( item.float === but ) continue;
			const dxs = item.b.x - item.a.x, dys = item.b.y - item.a.y, l2 = dxs * dxs + dys * dys;
			const t = l2 ? Math.max( 0, Math.min( 1, ( ( x - item.a.x ) * dxs + ( y - item.a.y ) * dys ) / l2 ) ) : 0;
			if ( Math.hypot( x - item.a.x - dxs * t, y - item.a.y - dys * t ) < item.width / 2 + margin ) return true;

		}

		return false;

	};

	// Whether a ship that's a dock's own lies there, or close.
	const berthed = ( x, y ) => lying.some( ( { at: [ e, n ], heading, size: [ across, along ] } ) => { const h = heading * Math.PI / 180, dx = x - e, dy = y - n; return Math.abs( dx * Math.sin( h ) + dy * Math.cos( h ) ) < along / 2 + 15 && Math.abs( dx * Math.cos( h ) - dy * Math.sin( h ) ) < across / 2 + 20; } );
	// (Rafts of logs and barges tied up along the works: those under way keep clear of them too.)
	const booms = planBooms( extras?.banks ?? ( extras?.industrial ?? [] ).map( ( [ ring ] ) => ring ), { wet, logs: towAt( ...origin ) !== 'gravel', half: Math.min( ...size ) / 2, clear: ( e, n, margin ) => ! onPier( e, n, margin ) && ! berthed( e, n ) && ! skip?.( e, n ) } );
	if ( booms.length ) { group.add( buildMoored( booms ) ); lying = [ ...lying, ...booms ]; count.booms = booms.length; }

	// --- fences and handrails (made now; the boats when their models have loaded) --------------
	const box = new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 );
	const rails = new Copies( box, new MeshLambertMaterial( { vertexColors: false, color: 0xffffff } ), 150 );
	const RAIL = 0x5b6166;
	// (The piers' sides over the water, for docks.js.)
	const edges = [];
	for ( const [ pier, p ] of rings.entries() ) {

		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 1.5 ) continue;
			const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
			// (The side away from the pier's own deck.)
			let nx = - uy, ny = ux;
			const mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
			if ( inside( p, mx + nx * 0.6, my + ny * 0.6 ) ) {

				nx = - nx; ny = - ny;

			}

			const pieces = Math.max( 1, Math.round( length / 2.4 ) ), heading = Math.atan2( ux, uy );
			for ( let k = 0; k < pieces; k ++ ) {

				const t0 = k / pieces, t1 = ( k + 1 ) / pieces, tm = ( t0 + t1 ) / 2;
				const x = a.x + ( b.x - a.x ) * tm - nx * 0.12, y = a.y + ( b.y - a.y ) * tm - ny * 0.12;
				// Only over the water: not where the pier meets the land or another pier.
				const ox = x + nx * 1.6, oy = y + ny * 1.6;
				if ( ! wet( ox, oy ) || onPier( ox, oy, 0.2, p ) || built( x, y, null, 0.3 ) || skip?.( x, y ) ) continue;
				const piece = length / pieces;
				rails.add( x, 0.78 + 1.0, y, heading, 0, 0.06, 0.06, piece, RAIL );
				rails.add( x, 0.78 + 0.52, y, heading, 0, 0.04, 0.04, piece, RAIL );
				rails.add( a.x + ( b.x - a.x ) * t0 - nx * 0.12, 0.78, a.y + ( b.y - a.y ) * t0 - ny * 0.12, heading, 0, 0.08, 1.04, 0.08, RAIL );
				count.rails ++;
				edges.push( { pier, x, y, nx, ny, heading, deep: inside( p, x - nx * 3.5, y - ny * 3.5 ) } );

			}

		}

	}

	rails.build( group, cells, false, RAILS_TO );
	// The pilings, bollards, tyres, ladders, lamps, crab pots and so on along them.
	const docks = buildDocks( group, cells, {
		floats, edges,
		clear: ( x, y, float ) => wet( x, y ) && ! onPier( x, y, 0.15, float ) && ! built( x, y, null, 0.3 ),
		open: ( x, y ) => {

			if ( skip?.( x, y ) || built( x, y, null, 0.6 ) ) return false;
			const road = nearestRoad( x, y, 25 );
			return ! road || Math.hypot( x - road[ 0 ], y - road[ 1 ] ) > road[ 2 ] / 2 + 0.6;

		},
	} );

	// Chain link round the terminals and yards: a strip of panels along each one's edge, not across
	// a street, through a building or out over the water.
	const position = [], uv = [], normal = [];
	for ( const [ ring, kind ] of extras?.industrial ?? [] ) {

		if ( kind !== 'containers' && kind !== 'port' ) continue;
		const p = points( ring );
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 2 ) continue;
			const pieces = Math.max( 1, Math.round( length / 3 ) );
			const nx = ( b.y - a.y ) / length, nz = ( b.x - a.x ) / length;
			for ( let k = 0; k < pieces; k ++ ) {

				const q0 = a.clone().lerp( b, k / pieces ), q1 = a.clone().lerp( b, ( k + 1 ) / pieces );
				const mx = ( q0.x + q1.x ) / 2, my = ( q0.y + q1.y ) / 2, road = nearestRoad( mx, my, 25 );
				if ( skip?.( mx, my ) || wet( mx, my ) || onPier( mx, my, 0.5 ) || built( mx, my, null, 0.4 ) || road && Math.hypot( mx - road[ 0 ], my - road[ 1 ] ) < road[ 2 ] / 2 + 1.5 ) continue;
				const g0 = at( q0.x, q0.y ), g1 = at( q1.x, q1.y );
				position.push( - q0.x, g0, q0.y, - q1.x, g1, q1.y, - q1.x, g1 + 2.4, q1.y, - q0.x, g0, q0.y, - q1.x, g1 + 2.4, q1.y, - q0.x, g0 + 2.4, q0.y );
				uv.push( 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1 );
				for ( let n = 0; n < 6; n ++ ) normal.push( nx, 0.5, nz );
				count.fences ++;

			}

		}

	}

	if ( position.length && typeof document !== 'undefined' ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		const fence = new Mesh( geometry, new MeshLambertMaterial( { map: linkTexture(), alphaTest: 0.35, side: DoubleSide } ) );
		fence.name = 'fences';
		group.add( fence );

	}

	// --- boats and ships -----------------------------------------------------------------
	const quays = ( modelled ? [] : extras?.cranes ?? [] ).map( ring => frame( points( ring ) ) ).filter( c => c && c.v1 - c.v0 < 42 && c.u1 - c.u0 > 60 );
	let fleet = null, lines = null;
	const afloat = big => {

		const material = shipMaterial();
		fleet = createMoorings( group, cells, material, WHOLE );
		lines = createMooringLines( group, cells );
		// (The power post by a berth, of docks.js's.)
		const posts = new Map( docks.posts.map( post => [ `${ Math.round( post[ 0 ] ) },${ Math.round( post[ 1 ] ) }`, post ] ) );
		const postBy = ( x, y ) => { for ( const dx of [ 0, - 1, 1 ] ) for ( const dy of [ 0, - 1, 1 ] ) { const post = posts.get( `${ Math.round( x ) + dx },${ Math.round( y ) + dy }` ); if ( post ) return post; } return null; };

		// (Three rounds down a boat's length: enough to tell whether two of them touch.)
		const moored = [], hull = ( x, y, heading, long, beam ) => [ - 0.34, 0, 0.34 ].map( t => [ x + Math.sin( heading ) * long * t, y + Math.cos( heading ) * long * t, beam * 0.58 ] );
		// The marinas: along each float, a berth every 4.6 m on both sides.
		for ( const [ index, float ] of floats.entries() ) {

			if ( float.width > 4.5 ) continue;
			let run = 0;
			for ( let i = 0; i < float.p.length - 1; i ++ ) {

				const a = float.p[ i ], b = float.p[ i + 1 ];
				const length = a.distanceTo( b );
				if ( length < 5 ) continue;
				const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
				for ( let d = 3; d < length - 2; d += 4.6, run ++ ) for ( const side of [ - 1, 1 ] ) {

					const n = index * 311 + run * 7 + side;
					if ( hash( n, 1 ) > 0.62 ) continue;
					const roll = hash( n, 2 );
					const kind = float.fishing && roll > 0.12 ? 'fishing' : roll < 0.45 ? 'sailing' : roll < 0.7 ? 'pleasure' : roll < 0.86 ? 'runabout' : roll < 0.92 ? 'rib' : 'fishing';
					const sizes = SIZES[ kind ], [ long, beam ] = sizes[ Math.floor( hash( n, 3 ) * sizes.length ) ];
					const nx = uy * side, ny = - ux * side;
					const out = float.width / 2 + 0.5 + long / 2;
					const x = a.x + ux * d + nx * out, y = a.y + uy * d + ny * out;
					const far = [ x + nx * ( long / 2 + 1 ), y + ny * ( long / 2 + 1 ) ];
					if ( skip?.( x, y ) || ! wet( x, y ) || ! wet( ...far ) || onPier( x, y, beam / 2, float ) || onPier( ...far, beam / 2, float ) || onPier( x - nx * long * 0.3, y - ny * long * 0.3, beam / 2, float ) ) continue;
					// (Bow out from the float, or stern out.)
					const paint = PAINTS[ kind ][ Math.floor( hash( n, 4 ) * PAINTS[ kind ].length ) ];
					const boat = fleet.add( { kind, length: long, beam }, paint, x, y, Math.atan2( nx, ny ) + ( hash( n, 5 ) < 0.7 ? 0 : Math.PI ), { range: BOATS_TO } );
					if ( ! boat ) continue;
					moored.push( hull( x, y, Math.atan2( nx, ny ), long, beam ) );
					// (docks.js's cleats and posts are half way between the berths.)
					const by = ( along, off ) => { const t = Math.min( length - 0.3, Math.max( 0.3, d + along ) ); return [ a.x + ux * t + nx * off, a.y + uy * t + ny * off ]; };
					const inner = float.width / 2 - 0.32;
					lines.berth( boat, [ - 2.3, 2.3 ].map( along => by( along, float.width / 2 - 0.14 ) ), postBy( ...by( 2.3, inner ) ) ?? postBy( ...by( - 2.3, inner ) ), n, kind !== 'sailing' && kind !== 'rib' );
					count.boats ++;
					if ( count.boats % 60 === 1 ) berths.push( [ Math.round( x ), Math.round( y ), + Math.atan2( nx, ny ).toFixed( 2 ) ] );

				}

			}

		}

		// And between two fingers too near each other for a boat to lie across: along the finger, one a side.
		for ( const [ index, float ] of floats.entries() ) for ( let i = 0; i < float.p.length - 1 && float.width <= 4.5; i ++ ) {

			const a = float.p[ i ], b = float.p[ i + 1 ], length = a.distanceTo( b );
			if ( length < 7 || length > 26 ) continue;
			const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
			for ( const side of [ - 1, 1 ] ) {

				const n = index * 977 + i * 13 + side;
				if ( hash( n, 6 ) > 0.72 ) continue;
				const roll = hash( n, 7 ), kind = float.fishing && length > 14 ? 'fishing' : length < 10 ? 'runabout' : roll < 0.6 ? 'sailing' : 'pleasure';
				const [ long, beam ] = SIZES[ kind ].filter( ( [ l ] ) => l < length + 0.5 ).pop() ?? SIZES.runabout[ 0 ];
				const nx = uy * side, ny = - ux * side, out = float.width / 2 + 0.4 + beam / 2;
				// (Against the end that's out in the water: the other has the walk it comes off.)
				const seaward = onPier( a.x, a.y, 0.6, float ) ? 1 : - 1, d = length / 2 + seaward * Math.max( 0, ( length - long ) / 2 - 0.4 );
				const x = a.x + ux * d + nx * out, y = a.y + uy * d + ny * out, heading = Math.atan2( ux, uy ) + ( hash( n, 8 ) < 0.5 ? 0 : Math.PI );
				const own = hull( x, y, heading, long, beam );
				if ( skip?.( x, y ) || ! own.every( ( [ e, m, r ] ) => wet( e, m ) && wet( e + nx * r, m + ny * r ) && ! onPier( e, m, r, float ) ) ) continue;
				if ( moored.some( boat => boat.some( ( [ e, m, r ] ) => own.some( q => Math.hypot( q[ 0 ] - e, q[ 1 ] - m ) < q[ 2 ] + r ) ) ) ) continue;
				if ( ! fleet.add( { kind, length: long, beam }, PAINTS[ kind ][ Math.floor( hash( n, 4 ) * PAINTS[ kind ].length ) ], x, y, heading, { range: BOATS_TO } ) ) continue;
				moored.push( own );
				count.boats ++;

			}

		}

		// A container ship alongside each quay with ship-to-shore cranes: out from the rails to the
		// first of the water, then half its beam more.
		for ( const [ index, c ] of big ? quays.entries() : [] ) {

			const mid = ( c.v0 + c.v1 ) / 2, um = ( c.u0 + c.u1 ) / 2;
			const spot = ( u, v ) => [ c.dir.x * u + c.across.x * v, c.dir.y * u + c.across.y * v ];
			// (A dock with models of its own, icon-places.js's `works`, has its ship too.)
			if ( skip?.( ...spot( um, mid ) ) ) continue;
			for ( const side of [ 1, - 1 ] ) {

				let edge = null;
				for ( let v = ( c.v1 - c.v0 ) / 2; v < 70; v += 2 ) if ( wet( ...spot( um, mid + side * v ) ) ) {

					edge = v;
					break;

				}

				if ( edge === null ) continue;
				const beam = 32, long = Math.min( 250, Math.max( 120, ( c.u1 - c.u0 ) * 0.75 ) );
				const v = mid + side * ( edge + beam / 2 + 3 );
				const clear = [ - 0.5, - 0.25, 0, 0.25, 0.5 ].every( t => wet( ...spot( um + long * t, v ) ) && wet( ...spot( um + long * t, v + side * beam / 2 ) ) );
				if ( ! clear ) break;
				const [ x, y ] = spot( um, v );
				const heading = Math.atan2( c.dir.x, c.dir.y ) + ( index % 2 ? Math.PI : 0 );
				const ship = fleet.add( { kind: 'cargo', length: long, beam }, PAINTS.cargo[ index % PAINTS.cargo.length ], x, y, heading, { size: 4000, range: SHIPS_TO } );
				if ( ship ) lines.alongside( ship, ( along, inland ) => {

					// (In from the first of the water a little further, where the edge isn't straight.)
					for ( let more = 0; more < 9; more += 2 ) {

						const [ e, n ] = spot( um + along * ( index % 2 ? - 1 : 1 ), mid + side * ( edge - inland - more ) );
						if ( ! wet( e, n ) && ! built( e, n, null, 0.5 ) ) return [ e, at( e, n ), n ];

					}

					return null;

				} );
				count.ships ++;
				break;

			}

		}

		// Freighters at anchor in the open water, all lying to the same wind.
		const [ width, height ] = size;
		let anchored = 0;
		for ( let gx = - width / 2 + 400; big && gx < width / 2 - 300 && anchored < 9; gx += 650 ) for ( let gy = - height / 2 + 400; gy < height / 2 - 300 && anchored < 9; gy += 650 ) {

			const x = gx + ( hash( gx, gy ) - 0.5 ) * 300, y = gy + ( hash( gy, gx ) - 0.5 ) * 300;
			if ( hash( gx + 1, gy ) > 0.6 || skip?.( x, y ) ) continue;
			let open = true;
			for ( let k = 0; k < 16 && open; k ++ ) {

				const r = k < 8 ? 300 : 150, angle = k * Math.PI / 4;
				open = wet( x + Math.cos( angle ) * r, y + Math.sin( angle ) * r ) && ! nearestRoad( x + Math.cos( angle ) * r, y + Math.sin( angle ) * r, 60 );
				// (And no pier or ship at a dock where she'd swing.)
				for ( const d of k < 8 ? [ 0, 60, 120, 180, 240 ] : [] ) { const u = x + Math.cos( angle ) * d, v = y + Math.sin( angle ) * d; open &&= ! onPier( u, v, 0 ) && ! skip?.( u, v ) && ! berthed( u, v ); }

			}

			if ( ! open || ! wet( x, y ) ) continue;
			const tanker = hash( gx, gy + 2 ) < 0.3, kind = tanker ? 'tanker' : 'cargo';
			const ship = fleet.add( { kind, length: tanker ? 180 : 220, beam: tanker ? 30 : 32 }, PAINTS[ kind ][ Math.floor( hash( gx, gy + 3 ) * PAINTS[ kind ].length ) ], x, y, 1.9 + ( hash( gx, gy + 4 ) - 0.5 ) * 0.3, { size: 4000, range: SHIPS_TO } );
			if ( ship ) lines.anchored( ship );
			count.ships ++;
			anchored ++;

		}

		// Boats under way. Places with open water all round, a square of the city each; a boat goes
		// from one to the next where the straight line between them is water all the way, and back.
		const open = ( x, y, r ) => {

			if ( ! wet( x, y ) || skip?.( x, y ) || onPier( x, y, 0 ) || berthed( x, y ) ) return false;
			for ( let k = 0; k < 8; k ++ ) { const u = x + Math.cos( k * Math.PI / 4 ) * r, v = y + Math.sin( k * Math.PI / 4 ) * r; if ( ! wet( u, v ) || onPier( u, v, 0 ) ) return false; }
			return true;

		};
		const through = ( a, b ) => {

			const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			for ( let d = 20; d < length; d += 20 ) if ( ! open( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * d / length, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * d / length, 16 ) ) return false;
			return true;

		};
		const waters = [];
		for ( let gx = - width / 2 + 150; gx < width / 2 - 150; gx += 220 ) for ( let gy = - height / 2 + 150; gy < height / 2 - 150; gy += 220 ) {

			const x = gx + ( hash( gx, gy + 9 ) - 0.5 ) * 120, y = gy + ( hash( gy, gx + 9 ) - 0.5 ) * 120;
			if ( open( x, y, 45 ) ) waters.push( [ x, y ] );

		}

		const wakeMaterial = foamWake();
		const wakeGeometry = new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ).translate( 0, 0, - 0.5 );
		// (Someone at its wheel, once the figure's art is in.)
		const crew = ( mesh, how, suit ) => loadArt( 'figure' ).then( figure => {

			if ( ! figure ) return;
			const turned = new Group(), body = new Group();
			turned.rotation.y = Math.PI;
			body.position.fromArray( how.at );
			turned.add( body );
			sit( body, figure, { ...how, suit, cap: true, lean: 0.1 } );
			mesh.add( turned );

		} ).catch( err => console.warn( 'City Drive: nobody at the helm', err ) );
		// (A boat's mesh with its wake behind it: the wake a square from the stern back, to be scaled.)
		craft = ( kind, long, beam, paint ) => {

			const spec = { kind: kind === 'sailing' ? 'sailing-up' : kind, length: long, beam }, coat = PAINTS[ kind ][ paint % PAINTS[ kind ].length ];
			const art = shipArt( spec, coat );
			if ( ! art ) return null;
			const mesh = new Mesh( art.geometry, material );
			mesh.castShadow = true;
			const wake = new Mesh( wakeGeometry, wakeMaterial );
			wake.position.set( 0, 0.07, - long * 0.3 );
			wake.renderOrder = 2;
			mesh.add( wake );
			if ( HELM[ kind ] ) crew( mesh, HELM[ kind ], JACKETS[ paint % JACKETS.length ] );
			return { mesh, wake, long, beam, full: art.geometry, light: shipArt( spec, coat, true ).geometry };

		};

		const taken = new Set();
		let towed = 0;
		for ( let i = 0; i < waters.length * 3 && movers.length < UNDER_WAY && waters.length > 4; i ++ ) {

			const first = Math.floor( hash( i, 71 ) * waters.length );
			if ( taken.has( first ) ) continue;
			const route = [ waters[ first ] ], used = [ first ];
			for ( let leg = 0; leg < 5; leg ++ ) {

				const from = route[ route.length - 1 ];
				let best = - 1, most = 0;
				for ( const [ j, to ] of waters.entries() ) {

					if ( taken.has( j ) || used.includes( j ) ) continue;
					const far = Math.hypot( to[ 0 ] - from[ 0 ], to[ 1 ] - from[ 1 ] );
					if ( far < 180 || far > 900 ) continue;
					const liked = hash( j + i * 13, leg + 5 );
					if ( liked > most && through( from, to ) ) most = liked, best = j;

				}

				if ( best < 0 ) break;
				route.push( waters[ best ] );
				used.push( best );

			}

			if ( route.length < 2 ) continue;
			const roll = hash( i, 72 );
			// (In a harbour with ships, the first out is a tug with something on its line: slow going.)
			const tows = big && ( ! towed || roll >= 0.84 && roll < 0.9 && towed < 3 ), kind = tows ? 'tug' : roll < 0.22 ? 'pleasure' : roll < 0.44 ? 'runabout' : roll < 0.5 ? 'rib' : roll < 0.58 ? 'yacht' : roll < 0.84 ? 'sailing' : roll < 0.9 && big ? 'tug' : 'fishing';
			const sizes = SIZES[ kind ], [ long, beam ] = sizes[ Math.floor( hash( i, 73 ) * sizes.length ) ];
			const boat = craft( kind, long, beam, Math.floor( hash( i, 74 ) * 5 ) );
			if ( ! boat ) break;
			for ( const j of used ) taken.add( j );
			// (There and back: the route, then its own points again the other way.)
			const loop = through( route[ route.length - 1 ], route[ 0 ] ) && route.length > 2 ? route : [ ...route, ...route.slice( 1, - 1 ).reverse() ];
			const lengths = loop.map( ( p, k ) => Math.hypot( loop[ ( k + 1 ) % loop.length ][ 0 ] - p[ 0 ], loop[ ( k + 1 ) % loop.length ][ 1 ] - p[ 1 ] ) );
			const speed = ( tows ? 2.6 : KNOTS[ kind ] ) * ( 0.8 + hash( i, 75 ) * 0.4 ), tow = tows ? buildTow( towAt( ...origin, towed ++ ), long ) : null;
			if ( tow ) group.add( tow.group );
			boat.wake.scale.set( beam * ( 1.6 + speed * 0.22 ), 1, long * 0.6 + speed * 5 );
			boat.mesh.visible = false;
			group.add( boat.mesh );
			movers.push( { ...boat, loop, lengths, leg: 0, along: hash( i, 76 ) * lengths[ 0 ], speed, heading: null, phase: hash( i, 77 ) * 6.28, heel: kind === 'sailing' ? 0.16 : 0, tow } );
			count.moving ++;

		}

		fleet.build();
		lines.build();

	};

	// Helicopters on the pads (not a roof's: those would stand in the building), and float planes on
	// the water off each gate of a seaplane base.
	const aloft = () => {

		const material = new MeshLambertMaterial( { vertexColors: true } );
		const made = LIVERIES.map( livery => ( {
			heli: planeArt( { kind: 'heli', length: 13, span: 11 }, livery ),
			light: planeArt( { kind: 'light', length: 10, span: 14 }, livery ),
		} ) );
		const copies = new Map();
		const park = ( kind, n, x, y, height, heading ) => {

			const which = Math.floor( hash( n, 7 ) * made.length ), art = made[ which ][ kind ];
			if ( ! art ) return;
			const key = `${ kind },${ which }`;
			if ( ! copies.has( key ) ) copies.set( key, new Copies( art.geometry, material, 400 ) );
			copies.get( key ).add( x, height, y, heading, 0, 1, 1, 1, 0xffffff );
			count.aircraft ++;

		};

		for ( const [ index, [ x10, y10 ] ] of ( extras?.helipads ?? [] ).entries() ) {

			const x = x10 / 10, y = y10 / 10;
			if ( skip?.( x, y ) || built( x, y, null, 1 ) || hash( index, 8 ) < 0.25 ) continue;
			park( 'heli', index, x, y, Math.max( at( x, y ), onPier( x, y, 0 ) ? 0.78 : 0 ), hash( index, 9 ) * 6.283 );

		}

		for ( const [ index, [ x10, y10 ] ] of ( extras?.airgates ?? [] ).entries() ) {

			const x = x10 / 10, y = y10 / 10, moored = [];
			for ( let r = 22; r <= 70 && moored.length < 3; r += 16 ) for ( let k = 0; k < 12 && moored.length < 3; k ++ ) {

				const angle = k * Math.PI / 6 + index, px = x + Math.cos( angle ) * r, py = y + Math.sin( angle ) * r;
				if ( ! wet( px, py ) || onPier( px, py, 8 ) || ! [ 0, 1.6, 3.1, 4.7 ].every( a => wet( px + Math.cos( a ) * 9, py + Math.sin( a ) * 9 ) ) || moored.some( ( [ mx, my ] ) => Math.hypot( mx - px, my - py ) < 20 ) ) continue;
				moored.push( [ px, py ] );
				park( 'light', index * 13 + moored.length, px, py, 0.35, hash( index, moored.length ) * 6.283 );

			}

		}

		for ( const list of copies.values() ) list.build( group, cells, true, BOATS_TO );

	};

	loadPlaneArt().then( ok => ok && aloft() ).catch( err => console.warn( 'City Drive: no aircraft', err ) );
	// (The big ships' art, the larger file, only where there's sea enough for a pier or a quay.)
	const port = quays.length > 0 || floats.length + rings.length > 0;
	Promise.all( [ loadShipArt( 'boats' ), port && loadShipArt( 'ships' ) ] ).then( ( [ boats, ships ] ) => boats && afloat( ships ) ).catch( err => console.warn( 'City Drive: no boats', err ) );
	group.updateMatrixWorld = () => {};
	group.isStill = true;

	return {
		group, count, docks,
		get moorings() {

			return fleet;

		},
		get lines() {

			return lines;

		},
		// A boat for the ride to turn into on the water: { mesh, wake, long, beam } (bow along +z), or
		// null until the boats' art has loaded.
		boat: () => craft( 'runabout', 6.2, 2.4, 0 ),
		berths,
		movers,
		update( camera, dt = 0, tide = 0 ) {

			for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;
			fleet?.update( camera, tide );
			lines?.update( tide );
			clock += dt;
			for ( const m of movers ) {

				m.along += m.speed * dt;
				while ( m.along > m.lengths[ m.leg ] ) m.along -= m.lengths[ m.leg ], m.leg = ( m.leg + 1 ) % m.loop.length;
				const a = m.loop[ m.leg ], b = m.loop[ ( m.leg + 1 ) % m.loop.length ], t = m.along / m.lengths[ m.leg ];
				const e = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, n = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t;
				// (Its bow comes round to the new leg over a few seconds.)
				const want = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
				if ( m.heading === null ) m.heading = want;
				let turn = want - m.heading;
				turn -= Math.round( turn / ( Math.PI * 2 ) ) * Math.PI * 2;
				const by = Math.sign( turn ) * Math.min( Math.abs( turn ), dt * 0.7 );
				m.heading += by;
				const far = Math.hypot( - e - camera.x, n - camera.z ), near = far < BOATS_TO * 1.6;
				m.mesh.visible = near;
				m.mesh.geometry = far < WHOLE.near( m.long ) * 1.5 ? m.full : m.light;
				// (Whoever's aboard isn't seen from further off.)
				for ( const child of m.mesh.children ) if ( child !== m.wake ) child.visible = m.mesh.geometry === m.full;
				m.mesh.position.set( - e, tide + Math.sin( clock * 1.3 + m.phase ) * 0.05, n );
				m.mesh.rotation.set( Math.sin( clock * 0.9 + m.phase ) * 0.02, - m.heading, Math.sin( clock * 1.1 + m.phase * 2 ) * 0.03 - ( dt > 0 ? by / dt * 0.12 : 0 ) - m.heel, 'YXZ' );
				if ( near ) m.mesh.updateMatrixWorld( true );
				m.tow?.update( { e, n, heading: m.heading, tide, clock: clock + m.phase, near } );

			}

		},
	};

}
