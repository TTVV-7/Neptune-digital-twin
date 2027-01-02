// The ferries drawn (ferries.js says which, and when they're where): each a mesh of painted shapes with its wake behind it, up and
// down with the tide. Not solid.
import { BufferGeometry, Group, Mesh, PlaneGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Parts, steelPaint } from './bridge-parts.js';
import { BOATS, sailing } from './ferries.js';
import { wakeMaterial } from './water.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const MOST = TOUCH ? 5 : 12;
const GLASS = 0x1e2930, WHITE = 0xf1f1ec, GREY = 0xb9bfc2, DARK = 0x23282e, ORANGE = 0xf58424, NAVY = 0x1d2a3d;

export function buildFerries( routes ) {

	const group = new Group(), boats = [];
	group.name = 'ferries';
	const foam = wakeMaterial(), square = new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ).translate( 0, 0, - 0.5 );
	// (One on each route, then a second on the known ones and the long ones.)
	const list = [ ...routes.map( route => [ route, 0 ] ), ...routes.filter( r => r.boat === 'hopper' ).flatMap( route => ( sailing( route ).round > 1500 ? [ 0.5, 0.25, 0.75 ] : [ 0.5 ] ).map( later => [ route, later ] ) ), ...routes.filter( r => BOATS[ r.boat ].both || r.boat !== 'hopper' && r.line.length > 120 ).map( route => [ route, 0.5 ] ) ].slice( 0, MOST ), times = new Map();
	for ( const [ i, [ route, later ] ] of list.entries() ) {

		const mesh = new Mesh( shape( route.boat, route.boat === 'hopper' ? i % 2 : 0 ), steelPaint() ), wake = new Mesh( square, foam ), { long, beam } = BOATS[ route.boat ];
		if ( ! times.has( route ) ) {

			// (One that takes cars is in at its ramp to begin with: it's far the most of the time.)
			const table = sailing( route ), start = route.boat === 'car' && route.landings?.length && table.docked != null ? table.docked / table.round : 0.17 + times.size * 0.29;
			times.set( route, { table, start } );

		}

		const { table, start } = times.get( route );
		mesh.name = `ferry-${ route.boat }`;
		mesh.castShadow = ! TOUCH;
		mesh.receiveShadow = true;
		wake.position.set( 0, 0.07, - long * 0.3 );
		wake.renderOrder = 2;
		mesh.add( wake );
		group.add( mesh );
		boats.push( { mesh, wake, long, beam, table, clock: table.round * ( start + later ), phase: i * 1.7 } );

	}

	let clock = 0;
	const update = ( dt = 0, tide = 0 ) => {

		clock += dt;
		for ( const b of boats ) {

			b.clock = ( b.clock + dt ) % b.table.round;
			const { x, y, heading, speed, share } = b.table.at( b.clock ), { mesh, wake } = b, big = 12 / ( 12 + b.long );
			mesh.visible = share > 0.02;
			if ( ! mesh.visible ) continue;
			mesh.position.set( - x, tide + Math.sin( clock * 0.9 + b.phase ) * 0.05 * big, y );
			mesh.rotation.set( Math.sin( clock * 0.7 + b.phase ) * 0.012 * big, - heading, Math.sin( clock * 0.8 + b.phase * 2 ) * 0.03 * big, 'YXZ' );
			mesh.scale.setScalar( share );
			b.speed = speed;
			wake.visible = speed > 1.6;
			wake.scale.set( b.beam * ( 1.5 + speed * 0.16 ), 1, b.long * 0.6 + speed * 7 );
			mesh.updateMatrixWorld( true );

		}

	};

	update();
	return { group, update, boats, count: boats.length };

}

const kept = {};

// A kind of boat, its bow at +z, the water at 0.
export function shape( kind, paint = 0 ) {

	return kept[ kind + paint ] ??= ( () => {

		const p = new Parts( ( [ x, y, z ] ) => new Vector3( z, y, x ) );
		DRAW[ kind ]( p, paint );
		const made = p.meshes( null, '' ).map( mesh => mesh.geometry );
		return made.length > 1 ? mergeGeometries( made ) : made[ 0 ] ?? new BufferGeometry();

	} )();

}

// How wide a deck is along it: full amidships, drawn in to `tip` of that at an end from `from` of the way out.
const plan = ( half, wide, from, tip, bow = 1, stern = 1 ) => x => { const t = Math.max( 0, ( Math.abs( x ) / half - from ) / ( 1 - from ) ); return wide * ( 1 - ( 1 - tip ) * t * t * ( x > 0 ? bow : stern ) ); };

// A storey: its sides from y0 to y1 between two plans, its ends and its roof. windows: { y0, y1, every, wide } dark panes along it.
function storey( p, x0, x1, y0, y1, low, high, hex, { windows = null, roof = GREY, steps = 18, ends = true } = {} ) {

	const at = i => x0 + ( x1 - x0 ) * i / steps;
	for ( let i = 0; i < steps; i ++ ) for ( const s of [ - 1, 1 ] ) {

		const a = at( i ), b = at( i + 1 );
		p.quad( [ a, y0, s * low( a ) ], [ b, y0, s * low( b ) ], [ b, y1, s * high( b ) ], [ a, y1, s * high( a ) ], [ 0, 0, s ], hex );

	}

	for ( let i = 0; i < steps; i ++ ) p.quad( [ at( i ), y1, - high( at( i ) ) ], [ at( i + 1 ), y1, - high( at( i + 1 ) ) ], [ at( i + 1 ), y1, high( at( i + 1 ) ) ], [ at( i ), y1, high( at( i ) ) ], [ 0, 1, 0 ], roof );
	if ( ends ) for ( const [ x, s ] of [ [ x0, - 1 ], [ x1, 1 ] ] ) p.quad( [ x, y0, - low( x ) ], [ x, y0, low( x ) ], [ x, y1, high( x ) ], [ x, y1, - high( x ) ], [ s, 0, 0 ], hex );
	if ( ! windows ) return;
	const { every, wide } = windows, n = Math.floor( ( x1 - x0 - 1.5 ) / every ), from = ( x0 + x1 ) / 2 - n * every / 2, mid = ( x, y ) => low( x ) + ( high( x ) - low( x ) ) * ( y - y0 ) / ( y1 - y0 ) + 0.09;
	for ( let i = 0; i < n; i ++ ) for ( const s of [ - 1, 1 ] ) {

		const a = from + i * every + ( every - wide ) / 2, b = a + wide;
		p.quad( [ a, windows.y0, s * mid( a, windows.y0 ) ], [ b, windows.y0, s * mid( b, windows.y0 ) ], [ b, windows.y1, s * mid( b, windows.y1 ) ], [ a, windows.y1, s * mid( a, windows.y1 ) ], [ 0, 0, s ], GLASS );

	}

	for ( const [ x, s ] of ends ? [ [ x0 - 0.04, - 1 ], [ x1 + 0.04, 1 ] ] : [] ) { const w = mid( x, windows.y0 ) - 0.5; for ( let k = 0; k < 4; k ++ ) { const z = - w + k * w / 2; p.quad( [ x, windows.y0, z + 0.2 ], [ x, windows.y0, z + w / 2 - 0.2 ], [ x, windows.y1, z + w / 2 - 0.2 ], [ x, windows.y1, z + 0.2 ], [ s, 0, 0 ], GLASS ); } }

}

// A hull, from under the water up to a deck.
const hull = ( p, half, deck, wide, hex, band, from = 0.55, tip = 0.3, top = GREY ) => {

	storey( p, - half, half, - 1.2, deck - 0.5, plan( half, wide * 0.9, from, tip * 0.8 ), plan( half, wide, from, tip ), hex, { roof: top, steps: 24 } );
	storey( p, - half, half, deck - 0.5, deck, plan( half, wide + 0.12, from, tip ), plan( half, wide + 0.12, from, tip ), band, { roof: top, steps: 24 } );

};

const rail = ( p, x0, x1, y, wide, hex = WHITE, n = 14 ) => { for ( let i = 0; i < n; i ++ ) for ( const s of [ - 1, 1 ] ) { const a = x0 + ( x1 - x0 ) * i / n, b = x0 + ( x1 - x0 ) * ( i + 1 ) / n; p.beam( [ a, y + 1, s * wide( a ) ], [ b, y + 1, s * wide( b ) ], 0.09, 0.09, hex ); p.beam( [ a, y, s * wide( a ) ], [ a, y + 1, s * wide( a ) ], 0.09, 0.09, hex ); } };

const DRAW = {

	// The big orange ones of New York harbour: three decks of windows, a wheelhouse at each end, funnels amidships.
	orange( p ) {

		const w = 10.5;
		hull( p, 47, 3.4, w, NAVY, ORANGE, 0.62, 0.42 );
		const d1 = plan( 45, w - 0.1, 0.66, 0.5 ), d2 = plan( 42, w - 0.2, 0.72, 0.62 ), d3 = plan( 37, w - 0.4, 0.8, 0.8 );
		storey( p, - 40.5, 40.5, 3.4, 7, d1, d1, ORANGE, { windows: { y0: 4.6, y1: 6, every: 3, wide: 1.9 }, steps: 24 } );
		storey( p, - 43, 43, 7, 7.35, plan( 45, w, 0.66, 0.5 ), plan( 45, w, 0.66, 0.5 ), WHITE, { steps: 24 } );
		storey( p, - 38, 38, 7.35, 10.7, d2, d2, ORANGE, { windows: { y0: 8.3, y1: 9.8, every: 2.4, wide: 1.7 }, steps: 24 } );
		storey( p, - 41, 41, 10.7, 11, plan( 42, w, 0.7, 0.6 ), plan( 42, w, 0.7, 0.6 ), WHITE, { steps: 24 } );
		storey( p, - 24, 24, 11, 14, d3, d3, ORANGE, { windows: { y0: 12, y1: 13.2, every: 2.4, wide: 1.7 }, steps: 12 } );
		storey( p, - 25, 25, 14, 14.25, d3, d3, WHITE, { steps: 12 } );
		for ( const s of [ - 1, 1 ] ) {

			// (The open end of the main deck, on posts; the wheelhouse over it; its mast.)
			for ( const z of [ - 5.4, - 2.7, 2.7, 5.4 ] ) p.box( s * 43 - 0.18, s * 43 + 0.18, 3.4, 7, z - 0.18, z + 0.18, ORANGE );
			p.box( s * 32.5 - 3, s * 32.5 + 3, 11, 12, - 4.4, 4.4, ORANGE );
			p.box( s * 32.5 - 2.6, s * 32.5 + 2.6, 12, 14.6, - 3.6, 3.6, WHITE );
			p.box( s * 32.5 - 2.66, s * 32.5 + 2.66, 12.9, 14, - 3.66, 3.66, GLASS );
			p.box( s * 32.5 - 3.1, s * 32.5 + 3.1, 14.6, 14.85, - 4.1, 4.1, ORANGE );
			p.beam( [ s * 30.6, 14.8, 0 ], [ s * 30.6, 20.5, 0 ], 0.24, 0.24, WHITE );
			p.beam( [ s * 30.6, 18.4, - 1.6 ], [ s * 30.6, 18.4, 1.6 ], 0.14, 0.14, WHITE );
			// (Lifeboats, two a side.)
			for ( const z of [ - 1, 1 ] ) for ( const x of [ 12, 19 ] ) p.box( s * x - 2.4, s * x + 2.4, 14.7, 15.9, z * 8.2 - 0.9, z * 8.2 + 0.9, WHITE );
			p.box( s * 5 - 2.4, s * 5 + 2.4, 14.25, 18.6, - 2, 2, NAVY );
			p.box( s * 5 - 2.45, s * 5 + 2.45, 16.4, 17.5, - 2.05, 2.05, ORANGE );

		}

		rail( p, - 40, 40, 11, plan( 42, w - 0.2, 0.7, 0.6 ), WHITE, 18 );

	},

	// Vancouver's: two hulls, one long low cabin, a wheelhouse in the middle of its roof.
	seabus( p ) {

		for ( const s of [ - 1, 1 ] ) storey( p, - 17, 17, - 1, 1.6, x => 0, x => 0, NAVY, { steps: 2, ends: false } ), p.box( - 16, 16, - 1, 1.3, s * 4.4 - 1.5, s * 4.4 + 1.5, NAVY );
		const d = plan( 17, 6.3, 0.72, 0.62 );
		storey( p, - 17, 17, 1.2, 2.2, d, d, 0x1f5fa8, { steps: 20 } );
		storey( p, - 16, 16, 2.2, 5, d, plan( 16.5, 5.9, 0.7, 0.6 ), WHITE, { windows: { y0: 3, y1: 4.3, every: 2, wide: 1.7 }, steps: 20, roof: 0xdfe3e4 } );
		p.box( - 3, 3, 5, 5.7, - 2.4, 2.4, WHITE );
		p.box( - 2.6, 2.6, 5.7, 7.6, - 2.1, 2.1, WHITE );
		p.box( - 2.66, 2.66, 6.2, 7.2, - 2.16, 2.16, GLASS );
		p.box( - 3, 3, 7.6, 7.8, - 2.5, 2.5, 0x1f5fa8 );
		p.beam( [ 0, 7.8, 0 ], [ 0, 11, 0 ], 0.16, 0.16, WHITE );

	},

	// Hong Kong's: green below, white above, open along the upper deck.
	star( p ) {

		hull( p, 17, 1.9, 4.4, 0x1f5a41, 0x2a7452, 0.5, 0.25 );
		const d = plan( 16, 4.2, 0.6, 0.45 );
		storey( p, - 14, 14, 1.9, 4.1, d, d, 0x2a7452, { windows: { y0: 2.7, y1: 3.6, every: 1.7, wide: 1.2 } } );
		storey( p, - 15, 15, 4.1, 5, plan( 16, 4.4, 0.6, 0.45 ), plan( 16, 4.4, 0.6, 0.45 ), WHITE );
		for ( let x = - 13.5; x <= 13.5; x += 1.8 ) for ( const s of [ - 1, 1 ] ) p.box( x - 0.08, x + 0.08, 5, 6.7, s * d( x ) - 0.08, s * d( x ) + 0.08, WHITE );
		storey( p, - 15, 15, 6.7, 6.95, plan( 16, 4.5, 0.6, 0.45 ), plan( 16, 4.5, 0.6, 0.45 ), WHITE, { roof: 0xe6e7e2 } );
		for ( const s of [ - 1, 1 ] ) { p.box( s * 10 - 1.5, s * 10 + 1.5, 6.95, 9, - 1.5, 1.5, WHITE ); p.box( s * 10 - 1.55, s * 10 + 1.55, 7.7, 8.6, - 1.55, 1.55, GLASS ); }
		p.box( - 1.2, 1.2, 6.95, 9.8, - 0.8, 0.8, DARK );
		p.beam( [ 0, 9.8, 0 ], [ 0, 12.4, 0 ], 0.12, 0.12, WHITE );

	},

	// Any other: a quick one with two hulls, its cabin raked at the bow, a top deck with rails aft.
	cat( p ) {

		for ( const s of [ - 1, 1 ] ) {

			p.box( - 13, 9, - 1, 1.5, s * 2.9 - 1.2, s * 2.9 + 1.2, NAVY );
			for ( const [ out, z ] of [ [ s, s * 4.1 ], [ - s, s * 1.7 ] ] ) p.quad( [ 9, - 1, z ], [ 12.6, - 1, s * 2.9 ], [ 13.5, 1.5, s * 2.9 ], [ 9, 1.5, z ], [ 0.3, 0, out ], NAVY );

		}

		const d = plan( 13.5, 4.2, 0.55, 0.5, 1, 0 );
		storey( p, - 13.2, 12, 1.5, 2.3, d, d, WHITE, { steps: 14 } );
		storey( p, - 10, 9.5, 2.3, 4.7, plan( 13.5, 3.9, 0.5, 0.45, 1, 0 ), plan( 12.4, 3.7, 0.45, 0.3, 1, 0 ), WHITE, { windows: { y0: 3, y1: 4.1, every: 2.1, wide: 1.8 }, steps: 14 } );
		p.quad( [ 9.5, 2.9, - 2.7 ], [ 9.5, 2.9, 2.7 ], [ 9.52, 4.3, 2.4 ], [ 9.52, 4.3, - 2.4 ], [ 1, 0, 0 ], GLASS );
		p.box( - 9, 5.8, 4.7, 4.95, - 3.9, 3.9, 0x2a78b8 );
		p.box( 1.6, 5.2, 4.95, 7, - 2, 2, WHITE );
		p.box( 1.54, 5.27, 5.7, 6.6, - 2.06, 2.06, GLASS );
		p.box( 1.2, 5.6, 7, 7.2, - 2.3, 2.3, 0x2a78b8 );
		p.beam( [ 2, 7.2, 0 ], [ 1.4, 10, 0 ], 0.14, 0.14, WHITE );
		rail( p, - 9, 1.4, 4.95, () => 3.7, GREY, 7 );
		for ( let x = - 8; x < 0.5; x += 1.6 ) for ( const s of [ - 1, 1 ] ) p.box( x - 0.3, x + 0.3, 4.95, 5.7, s * 1.9 - 1, s * 1.9 + 1, 0x2a78b8 );

	},

	// One that takes cars: the same at both ends, its long car deck open there, a cabin the length of it above, a bridge at each end.
	car( p ) {

		const w = 8.3, d = plan( 39, w, 0.7, 0.62 ), c = plan( 39, w - 0.5, 0.75, 0.8 );
		hull( p, 39, 2.4, w, 0x1f3f63, WHITE, 0.7, 0.6, 0x5d6468 );
		// The car deck's sides, with openings along them; its ends open.
		for ( const s of [ - 1, 1 ] ) for ( let x = - 31; x < 30.9; x += 6.2 ) { const e = x + 6.2; p.quad( [ x, 2.4, s * d( x ) ], [ e, 2.4, s * d( e ) ], [ e, 3.9, s * d( e ) ], [ x, 3.9, s * d( x ) ], [ 0, 0, s ], WHITE ); p.quad( [ x, 3.9, s * d( x ) ], [ x + 1.1, 3.9, s * d( x + 1.1 ) ], [ x + 1.1, 5.9, s * d( x + 1.1 ) ], [ x, 5.9, s * d( x ) ], [ 0, 0, s ], WHITE ); p.quad( [ x, 5.9, s * d( x ) ], [ e, 5.9, s * d( e ) ], [ e, 7.2, s * d( e ) ], [ x, 7.2, s * d( x ) ], [ 0, 0, s ], WHITE ); p.quad( [ x, 2.4, s * ( d( x ) - 1.4 ) ], [ e, 2.4, s * ( d( e ) - 1.4 ) ], [ e, 7, s * ( d( e ) - 1.4 ) ], [ x, 7, s * ( d( x ) - 1.4 ) ], [ 0, 0, s ], DARK ); }
		storey( p, - 33, 33, 7.2, 7.5, d, d, 0x1f3f63, { steps: 14, roof: 0x7f8a86 } );
		// (Cars on it, seen from its ends.)
		for ( const s of [ - 1, 1 ] ) for ( const [ k, z ] of [ - 4, 0, 4 ].entries() ) { const hex = [ 0xa03028, 0xdadcdd, 0x35506e, 0x3a3d40, 0xb8bcbe, 0x6d7a55 ][ ( k + ( s > 0 ? 3 : 0 ) ) % 6 ]; p.box( s * 29 - 2.2, s * 29 + 2.2, 2.7, 3.5, z - 0.9, z + 0.9, hex ); p.box( s * 29 - 1.2, s * 29 + 1.2, 3.5, 4.1, z - 0.75, z + 0.75, GLASS ); }
		storey( p, - 25, 25, 7.5, 10.4, c, c, WHITE, { windows: { y0: 8.4, y1: 9.6, every: 2.7, wide: 2.1 }, steps: 14 } );
		storey( p, - 27, 27, 10.4, 10.65, c, c, WHITE, { steps: 14 } );
		for ( const s of [ - 1, 1 ] ) {

			p.box( s * 20 - 3, s * 20 + 3, 10.65, 11.6, - 5, 5, WHITE );
			p.box( s * 20 - 2.6, s * 20 + 2.6, 11.6, 14, - 4.6, 4.6, WHITE );
			p.box( s * 20 - 2.66, s * 20 + 2.66, 12.3, 13.5, - 4.66, 4.66, GLASS );
			p.box( s * 20 - 3.1, s * 20 + 3.1, 14, 14.25, - 5.6, 5.6, 0x1f3f63 );
			p.beam( [ s * 18.5, 14.2, 0 ], [ s * 18.5, 19.5, 0 ], 0.22, 0.22, WHITE );
			p.box( s * 9 - 2, s * 9 + 2, 10.65, 11.8, s * 5.9 - 0.8, s * 5.9 + 0.8, ORANGE );
			// (Its ramp, up.)
			p.box( s * 38.4 - 0.2, s * 38.4 + 0.2, 2.5, 4.4, - 3.4, 3.4, GREY );

		}

		p.box( - 2.6, 2.6, 10.65, 16.4, - 1.6, 1.6, 0x1f3f63 );
		p.box( - 2.65, 2.65, 14.2, 15.4, - 1.65, 1.65, WHITE );
		rail( p, - 26, 26, 10.65, c, WHITE, 14 );

	},

	// Round a harbour from dock to dock, as False Creek's are: round at both ends, a low cabin fore and aft that's all window,
	// the skipper standing between them with their head in a wheelhouse of their own. Half of them have a band of coloured
	// blocks round the cabin, half are blue and white.
	hopper( p, paint = 0 ) {

		// (How wide it is along itself: full amidships, round at the ends.)
		const round = ( half, wide, n = 3 ) => x => wide * Math.max( 0, 1 - Math.min( 1, Math.abs( x ) / half ) ** n ) ** ( 1 / n );
		const HULL = paint ? 0x24508c : 0x1d1f22, KEEL = paint ? 0x1b3c69 : 0xb3282b, RIM = paint ? 0x2a5f9e : 0xc22f34, white = 0xf6f5f1;
		const BLOCKS = paint ? [ 0x2a5f9e, 0xf6f5f1 ] : [ 0xe2517c, 0xd8352c, 0xef7f28, 0xf5b92a, 0x1f9a5c, 0x3aa0e0, 0x5a3f9c ];
		// The hull: its bottom, its dark side, two rubbing strakes, and the white deck round the cabin.
		const wide = round( 3.6, 1.35, 2.6 );
		storey( p, - 3.45, 3.45, - 0.5, 0.12, round( 3.45, 0.95, 2.6 ), round( 3.45, 1.18, 2.6 ), KEEL, { roof: KEEL, steps: 16, ends: false } );
		storey( p, - 3.6, 3.6, 0.12, 0.56, round( 3.6, 1.2, 2.6 ), wide, HULL, { roof: white, steps: 18, ends: false } );
		for ( const y of [ 0.28, 0.46 ] ) storey( p, - 3.62, 3.62, y, y + 0.05, round( 3.62, 1.3, 2.6 ), round( 3.62, 1.36, 2.6 ), DARK, { roof: DARK, steps: 16, ends: false } );
		storey( p, - 3.63, 3.63, 0.56, 0.68, round( 3.63, 1.38, 2.6 ), round( 3.63, 1.36, 2.6 ), white, { roof: 0xe4e3dd, steps: 18, ends: false } );
		// Round the cabin: points evenly along it, from the stern to the bow down one side ( z over 0 ), with how far along each is.
		const H = 3.12, W = 1.14, cabin = round( H, W, 3 ), rim = [], DOOR = [ - 0.42, 0.48 ];
		for ( let k = 0; k <= 180; k ++ ) { const x = - H * Math.cos( Math.PI * k / 180 ), z = cabin( x ), last = rim.at( - 1 ); rim.push( { x, z, s: last ? last.s + Math.hypot( x - last.x, z - last.z ) : 0 } ); }
		const total = rim.at( - 1 ).s, at = s => { const i = Math.max( 1, rim.findIndex( q => q.s >= s - 1e-9 ) ), a = rim[ i - 1 ], b = rim[ i ], t = ( s - a.s ) / ( b.s - a.s || 1 ); return [ a.x + ( b.x - a.x ) * t, a.z + ( b.z - a.z ) * t ]; };
		const n = 28, open = x => x > DOOR[ 0 ] && x < DOOR[ 1 ];
		for ( let k = 0; k < n; k ++ ) {

			const [ ax, az ] = at( total * k / n ), [ bx, bz ] = at( total * ( k + 1 ) / n ), long = Math.hypot( bx - ax, bz - az ), out = [ - ( bz - az ) / long, 0, ( bx - ax ) / long ];
			if ( open( ( ax + bx ) / 2 ) ) continue;
			for ( const s of [ - 1, 1 ] ) {

				const face = ( y0, y1, hex, d ) => p.quad( [ ax + out[ 0 ] * d, y0, s * ( az + out[ 2 ] * d ) ], [ bx + out[ 0 ] * d, y0, s * ( bz + out[ 2 ] * d ) ], [ bx + out[ 0 ] * d, y1, s * ( bz + out[ 2 ] * d ) ], [ ax + out[ 0 ] * d, y1, s * ( az + out[ 2 ] * d ) ], ( d < 0 ? [ - out[ 0 ], 0, - s * out[ 2 ] ] : [ out[ 0 ], 0, s * out[ 2 ] ] ), hex );
				face( 0.68, 1.3, paint ? BLOCKS[ 1 ] : BLOCKS[ k % 7 ], 0 );
				if ( paint ) face( 0.86, 1.08, BLOCKS[ 0 ], 0.008 );
				face( 0.68, 1.3, 0xcfd2d2, - 0.04 );
				face( 1.3, 1.37, white, 0.01 );
				face( 2.02, 2.12, white, 0 );
				// (A post at every third block, the window's corner.)
				if ( k % 3 === 0 && ( k > 0 || s > 0 ) ) p.box( ax - 0.035, ax + 0.035, 1.3, 2.1, s * az - 0.035, s * az + 0.035, white );

			}

		}

		for ( const x of DOOR ) for ( const s of [ - 1, 1 ] ) p.box( x - 0.04, x + 0.04, 0.68, 2.1, s * cabin( x ) - 0.04, s * cabin( x ) + 0.04, white );
		p.box( H - 0.05, H + 0.03, 1.3, 2.1, - 0.05, 0.05, white );
		// The low roof, its edge in colour, and a life ring lying on it.
		storey( p, - H - 0.16, H + 0.16, 2.1, 2.17, round( H + 0.16, W + 0.16 ), round( H + 0.17, W + 0.17 ), RIM, { roof: white, steps: 18, ends: false } );
		p.quad( [ - H, 2.095, - W * 0.8 ], [ H, 2.095, - W * 0.8 ], [ H, 2.095, W * 0.8 ], [ - H, 2.095, W * 0.8 ], [ 0, - 1, 0 ], 0xd9d8d2 );
		for ( let k = 0; k < 8; k ++ ) { const a = k * Math.PI / 4, b = a + Math.PI / 4; p.beam( [ - 1.85 + 0.33 * Math.cos( a ), 2.23, 0.33 * Math.sin( a ) ], [ - 1.85 + 0.33 * Math.cos( b ), 2.23, 0.33 * Math.sin( b ) ], 0.11, 0.11, k % 2 ? ORANGE : 0xee7a2e ); }
		// The wheelhouse: posts, glass left out, and an oval roof that reaches well past them.
		const mid = 0.1, A = 1.05, B = 0.92, house = round( A, B, 3 );
		for ( const x of [ - 0.98, - 0.5, 0.5, 0.98 ] ) for ( const s of [ - 1, 1 ] ) p.box( mid + x - 0.04, mid + x + 0.04, 2.15, 2.98, s * house( x ) - 0.04, s * house( x ) + 0.04, white );
		for ( const s of [ - 1, 1 ] ) p.box( mid + s * A - 0.03, mid + s * A + 0.03, 2.15, 2.98, - 0.03, 0.03, white );
		for ( const [ y, h ] of [ [ 2.17, 0.1 ], [ 2.88, 0.1 ] ] ) storey( { quad: ( a, b, c, d, ...rest ) => p.quad( ...[ a, b, c, d ].map( v => [ v[ 0 ] + mid, v[ 1 ], v[ 2 ] ] ), ...rest ) }, - A - 0.02, A + 0.02, y, y + h, round( A + 0.02, B + 0.02 ), round( A + 0.02, B + 0.02 ), white, { roof: white, steps: 12, ends: false } );
		const lid = { quad: ( a, b, c, d, ...rest ) => p.quad( ...[ a, b, c, d ].map( v => [ v[ 0 ] + mid, v[ 1 ], v[ 2 ] ] ), ...rest ) };
		storey( lid, - 1.62, 1.62, 2.97, 3.05, round( 1.62, 1.22, 2.4 ), round( 1.64, 1.24, 2.4 ), RIM, { roof: white, steps: 16, ends: false } );
		storey( lid, - 1.2, 1.2, 3.05, 3.11, round( 1.2, 0.86, 2.4 ), round( 0.95, 0.62, 2.4 ), white, { roof: white, steps: 12, ends: false } );
		// Who's aboard: on the benches fore and aft, and the skipper at the wheel, standing on a box.
		const SKIN = [ 0xe2b48f, 0x8a5a3c, 0xc98f6a ];
		for ( const [ k, x ] of [ - 2.35, - 1.75, - 1.1, 1.05, 1.7, 2.3 ].entries() ) { const z = ( k % 2 ? 1 : - 1 ) * 0.62; p.box( x - 0.17, x + 0.17, 0.95, 1.52, z - 0.14, z + 0.14, [ 0x6fbf8b, 0x3d5a80, 0xd9c27a, 0xb5483a, 0x4f7d5a, 0xd06a9a ][ k ] ); p.box( x - 0.1, x + 0.1, 1.55, 1.79, z - 0.09, z + 0.09, SKIN[ k % 3 ] ); p.box( x - 0.11, x + 0.09, 1.72, 1.83, z - 0.1, z + 0.1, [ 0x3a2a20, 0x1c1a19, 0x7a5a38 ][ k % 3 ] ); }
		p.box( - 0.25, 0.3, 0.6, 0.95, - 0.4, 0.4, 0x5b6066 );
		p.box( - 0.13, 0.13, 0.95, 1.75, - 0.17, 0.17, 0x23262b );
		p.box( - 0.15, 0.15, 1.75, 2.32, - 0.21, 0.21, 0x2b5fc0 );
		p.box( - 0.1, 0.1, 2.36, 2.6, - 0.09, 0.09, SKIN[ 0 ] );
		p.box( - 0.13, 0.08, 2.53, 2.65, - 0.11, 0.11, 0x3a2a20 );
		p.box( 0.5, 0.68, 0.7, 2.25, - 0.2, 0.2, 0xaab0b4 );
		p.beam( [ 0.42, 2.05, - 0.2 ], [ 0.42, 2.05, 0.2 ], 0.05, 0.3, DARK );
		// (A light and an aerial on top, and a flag at the stern.)
		p.beam( [ 0.75, 3.05, 0 ], [ 0.75, 3.36, 0 ], 0.05, 0.05, GREY );
		p.box( 0.69, 0.81, 3.36, 3.5, - 0.06, 0.06, 0xf6f3d0 );
		p.beam( [ 1.0, 3.05, 0.25 ], [ 1.0, 4.5, 0.25 ], 0.02, 0.02, GREY );
		p.beam( [ - 3.25, 0.68, 0 ], [ - 3.5, 2.75, 0 ], 0.035, 0.035, 0xb8895a );
		for ( const s of [ - 1, 1 ] ) p.quad( [ - 3.46, 2.35, 0.01 * s ], [ - 3.98, 2.42, 0.01 * s ], [ - 4, 2.64, 0.01 * s ], [ - 3.5, 2.7, 0.01 * s ], [ 0, 0, s ], RIM );

	},

	// On a canal or a narrow river: long and low, its roof on posts.
	small( p ) {

		hull( p, 9, 1.1, 2.3, 0x2b3138, WHITE, 0.4, 0.2, 0x8a7a62 );
		const d = plan( 9, 2, 0.4, 0.4 );
		storey( p, - 6.2, 4.4, 1.1, 2, d, d, WHITE );
		for ( let x = - 6; x <= 4.4; x += 1.5 ) for ( const s of [ - 1, 1 ] ) p.box( x - 0.06, x + 0.06, 2, 3, s * d( x ) - 0.06, s * d( x ) + 0.06, WHITE );
		p.box( - 6, 4.2, 2.05, 2.95, - 1.55, 1.55, GLASS );
		storey( p, - 6.8, 5, 3, 3.18, plan( 9, 2.2, 0.4, 0.4 ), plan( 9, 2.2, 0.4, 0.4 ), WHITE, { roof: 0xe4e6e4 } );
		p.box( 4.5, 6, 1.1, 3.1, - 0.9, 0.9, WHITE );
		p.box( 4.44, 6.05, 2.1, 2.8, - 0.95, 0.95, GLASS );

	},

};
