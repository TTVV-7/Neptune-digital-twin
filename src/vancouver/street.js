// What stands in a tile's streets (lamps, signals, hydrants, bus stops, benches, power poles and
// pylons), its power lines, and its bridges: each deck at the height the lidar has it, on piers.

import { ROADS, groundOf } from './tile-data.js';
import { MeshBuilder, rgb, shade } from './mesh-builder.js';
import { beside, pointsOf } from './paint.js';
import { SURFACE } from './buildings.js';

const STEEL = rgb( 0x8f9698 );
const DARK = rgb( 0x34383a );
const CONCRETE = rgb( 0xb4b1a8 );
const WOOD = rgb( 0x6e5b47 );
const YELLOW = rgb( 0xd8a62a );
const RED = rgb( 0xb23a2e );

// nearest( x, y ): the closest point on the tile's streets, { d, x, y, ux, uy, width } (ux, uy: along it).
function streetFinder( data ) {

	const streets = data.roads.filter( r => ROADS[ r[ 0 ] ] !== 'driveway' && ROADS[ r[ 0 ] ] !== 'aisle' );
	return ( x, y, most = 25 ) => {

		let best = null;
		for ( const road of streets ) {

			const p = pointsOf( road[ 1 ] );
			for ( let k = 0; k + 3 < p.length; k += 2 ) {

				const dx = p[ k + 2 ] - p[ k ], dy = p[ k + 3 ] - p[ k + 1 ], l2 = dx * dx + dy * dy;
				if ( ! l2 ) continue;
				const t = Math.min( 1, Math.max( 0, ( ( x - p[ k ] ) * dx + ( y - p[ k + 1 ] ) * dy ) / l2 ) );
				const px = p[ k ] + dx * t, py = p[ k + 1 ] + dy * t;
				const d = Math.hypot( x - px, y - py );
				if ( d < ( best?.d ?? most ) ) best = { d, x: px, y: py, ux: dx / Math.sqrt( l2 ), uy: dy / Math.sqrt( l2 ), width: road[ 2 ], oneway: road[ 4 ] };

			}

		}

		return best;

	};

}

export function furnitureOf( data ) {

	const out = new MeshBuilder();
	const ground = groundOf( data );
	const nearest = streetFinder( data );
	const { things } = data;
	const each = ( list, fn ) => ( list ?? [] ).forEach( ( [ x, y, ...more ] ) => fn( x / 10, y / 10, ground( x / 10, y / 10 ), ...more ) );

	each( things.lamp, ( x, y, z ) => {

		const road = nearest( x, y );
		const tall = road && road.width > 11 ? 9 : 7.6;
		out.post( x, y, z - 0.2, z + 0.5, 0.17, 0.14, 6, STEEL, false );
		out.post( x, y, z + 0.5, z + tall, 0.095, 0.055, 6, STEEL, false );
		if ( ! road || road.d < 0.3 ) return;
		// Its arm, over the street.
		const c = ( road.x - x ) / road.d, s = ( road.y - y ) / road.d, reach = Math.min( 2.2, road.d );
		out.bar( [ x, y, z + tall - 0.1 ], [ x + c * reach, y + s * reach, z + tall + 0.25 ], 0.07, STEEL );
		out.box( x + c * ( reach + 0.25 ), y + s * ( reach + 0.25 ), z + tall + 0.18, z + tall + 0.32, 0.36, 0.14, c, s, DARK, shade( STEEL, 1.1 ) );

	} );

	each( things.hydrant, ( x, y, z, colour ) => {

		const body = /yellow/i.test( colour ) ? YELLOW : /blue/i.test( colour ) ? rgb( 0x3566a0 ) : RED;
		out.post( x, y, z - 0.1, z + 0.08, 0.17, 0.17, 8, body );
		out.post( x, y, z + 0.08, z + 0.6, 0.11, 0.11, 8, body );
		out.post( x, y, z + 0.6, z + 0.76, 0.14, 0.04, 8, shade( body, 1.15 ) );
		out.box( x, y, z + 0.4, z + 0.52, 0.2, 0.06, 1, 0, shade( body, 0.85 ) );
		out.box( x, y, z + 0.4, z + 0.52, 0.06, 0.18, 1, 0, shade( body, 0.85 ) );

	} );

	// Signals: a post at the kerb on the right, its arm over the lanes.
	each( things.junction, ( x, y, z ) => {

		const road = nearest( x, y, 6 );
		if ( ! road ) return;
		const [ rx, ry ] = [ road.uy, - road.ux ];
		const off = road.width / 2 + 0.9;
		const [ px, py ] = [ road.x + rx * off, road.y + ry * off ];
		const g = ground( px, py );
		out.post( px, py, g - 0.2, g + 6.6, 0.13, 0.1, 6, YELLOW, true );
		const reach = Math.min( road.width * 0.55, 7 );
		const at = d => [ px - rx * d, py - ry * d ];
		out.bar( [ px, py, g + 6 ], [ ...at( reach ), g + 6.25 ], 0.11, YELLOW );
		for ( const d of [ reach - 0.4, reach * 0.45 ] ) {

			const [ hx, hy ] = at( d );
			out.box( hx, hy, g + 5.2, g + 6.35, 0.18, 0.15, rx, ry, YELLOW );
			for ( const [ k, light ] of [ 0xc0392b, 0xa57a1e, 0x2f6b46 ].entries() ) for ( const f of [ - 1, 1 ] ) out.box( hx - road.ux * 0.16 * f, hy - road.uy * 0.16 * f, g + 6.0 - k * 0.36, g + 6.24 - k * 0.36, 0.12, 0.02, rx, ry, rgb( light ) );

		}

		out.box( px - road.ux * 0.2, py - road.uy * 0.2, g + 2.4, g + 3.3, 0.16, 0.13, rx, ry, YELLOW );

	} );

	each( things.bus_stop, ( x, y, z ) => {

		out.post( x, y, z - 0.1, z + 2.9, 0.035, 0.035, 5, STEEL );
		const road = nearest( x, y ) ?? { ux: 1, uy: 0 };
		out.box( x, y, z + 2.25, z + 2.85, 0.23, 0.02, - road.uy, road.ux, rgb( 0x1f4e8c ) );

	} );

	each( things.bench, ( x, y, z, heading ) => {

		const road = heading === null || heading === undefined ? nearest( x, y, 60 ) : null;
		const a = road ? Math.atan2( road.uy, road.ux ) : - ( heading ?? 0 ) * Math.PI / 180;
		const [ c, s ] = [ Math.cos( a ), Math.sin( a ) ];
		out.box( x, y, z + 0.4, z + 0.46, 0.85, 0.22, c, s, WOOD );
		out.box( x - s * 0.22, y + c * 0.22, z + 0.5, z + 0.88, 0.85, 0.025, c, s, WOOD );
		for ( const d of [ - 0.7, 0.7 ] ) out.box( x + c * d, y + s * d, z - 0.05, z + 0.4, 0.04, 0.2, c, s, DARK );

	} );

	each( things.panel, ( x, y, z ) => out.box( x, y, z - 0.05, z + 1.3, 0.35, 0.22, 1, 0, rgb( 0x9aa39c ) ) );
	each( things.pole, ( x, y, z, h ) => {

		const tall = h ? h / 10 : 11;
		const road = nearest( x, y, 40 ) ?? { ux: 1, uy: 0 };
		out.post( x, y, z - 0.5, z + tall, 0.17, 0.12, 7, WOOD );
		out.box( x, y, z + tall - 0.75, z + tall - 0.62, 1.15, 0.055, - road.uy, road.ux, WOOD );

	} );
	each( things.pylon, ( x, y, z, h ) => pylon( out, x, y, z, h ? h / 10 : 32 ) );
	return out.done();

}

function pylon( out, x, y, z, tall ) {

	const foot = tall * 0.11, top = 0.8;
	const c = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
	const wide = t => foot + ( top - foot ) * Math.min( 1, t * 1.25 );
	const levels = [ 0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.9, 1 ];
	const at = ( k, t ) => [ x + c[ k % 4 ][ 0 ] * wide( t ), y + c[ k % 4 ][ 1 ] * wide( t ), z + tall * t ];
	for ( let l = 0; l + 1 < levels.length; l ++ ) for ( let k = 0; k < 4; k ++ ) {

		out.bar( at( k, levels[ l ] ), at( k, levels[ l + 1 ] ), 0.16, STEEL );
		out.bar( at( k, levels[ l ] ), at( k + 1, levels[ l + 1 ] ), 0.09, STEEL );
		out.bar( at( k + 1, levels[ l + 1 ] ), at( k, levels[ l + 1 ] ), 0.09, STEEL );

	}

	for ( const [ t, reach ] of [ [ 0.7, 7 ], [ 0.82, 6 ], [ 0.94, 5 ] ] ) out.box( x, y, z + tall * t - 0.15, z + tall * t + 0.15, reach, 0.3, 1, 0, STEEL );

}

// The power lines, as line segments: three wires a line, sagging between its poles.
export function wiresOf( data ) {

	const ground = groundOf( data );
	const position = [];
	for ( const [ flat, kind ] of data.wires ) {

		if ( kind === 'cable' ) continue;
		const p = pointsOf( flat );
		const high = kind === 'line' ? 24 : 10.2;
		const apart = kind === 'line' ? 5 : 1;
		for ( const [ side, up ] of [ [ - 1, 0 ], [ 0, 0.35 ], [ 1, 0 ] ] ) {

			const w = beside( p, side * apart );
			for ( let k = 0; k + 3 < w.length; k += 2 ) {

				const [ ax, ay, bx, by ] = [ w[ k ], w[ k + 1 ], w[ k + 2 ], w[ k + 3 ] ];
				const l = Math.hypot( bx - ax, by - ay );
				const za = ground( ax, ay ) + high + up, zb = ground( bx, by ) + high + up;
				const sag = Math.min( high * 0.3, l * l * ( kind === 'line' ? 0.00012 : 0.0005 ) );
				const n = 8;
				for ( let t = 0; t < n; t ++ ) for ( const s of [ t / n, ( t + 1 ) / n ] ) position.push( - ( ax + ( bx - ax ) * s ), za + ( zb - za ) * s - sag * 4 * s * ( 1 - s ), ay + ( by - ay ) * s );

			}

		}

	}

	return position.length ? { position: new Float32Array( position ) } : null;

}

// Where the suspension and truss spans are ( x, y, how far each way, m ): Lions Gate, the Ironworkers and
// Burrard (landmarks.js draws what holds them up).
export const SPANS = [ [ - 2812, 6157, 425 ], [ 5364, 3880, 312 ], [ - 2715, 1708, 52 ] ];
const THICK = { road: 1.3, rail: 1.8, path: 0.45 };

// Bridges, elevated tracks and footbridges: the deck, its edges and its piers.
// (The long ones are drawn with the map from afar, landmarks.js: a tile leaves those out.)
// spans: where no pier goes down to the water.
export function decksOf( data, all = false, spans = [] ) {

	const out = new MeshBuilder();
	for ( const [ kind, flat, tops, grounds, width, , lanes, , what, long ] of data.decks ) {

		if ( long && ! all ) continue;
		const p = pointsOf( flat );
		const n = p.length / 2;
		if ( n < 2 ) continue;
		const half = kind === 'rail' ? 2.4 : width / 2 + ( kind === 'road' ? 0.5 : 0.15 );
		const l = beside( p, half ), r = beside( p, - half );
		const z = k => tops[ k ] / 10;
		const thick = THICK[ kind ];
		const track = what === 'subway' || what === 'light_rail';
		const top = kind === 'road' ? rgb( 0x66676a ) : kind === 'rail' && ! track ? rgb( 0x7d756b ) : CONCRETE;
		let along = 0, sincePier = 15;
		for ( let k = 0; k + 1 < n; k ++ ) {

			const run = Math.hypot( p[ k * 2 + 2 ] - p[ k * 2 ], p[ k * 2 + 3 ] - p[ k * 2 + 1 ] );
			const [ L0, L1, R0, R1 ] = [ [ l[ k * 2 ], l[ k * 2 + 1 ] ], [ l[ k * 2 + 2 ], l[ k * 2 + 3 ] ], [ r[ k * 2 ], r[ k * 2 + 1 ] ], [ r[ k * 2 + 2 ], r[ k * 2 + 3 ] ] ];
			const [ z0, z1 ] = [ z( k ), z( k + 1 ) ];
			out.quad( [ ...R0, z0 ], [ ...R1, z1 ], [ ...L1, z1 ], [ ...L0, z0 ], top, [ - half, along, - half, along + run, half, along + run, half, along ], kind === 'road' ? lanes || Math.max( 1, Math.round( width / 3.6 ) ) : 0, SURFACE.deck );
			out.quad( [ ...L0, z0 - thick ], [ ...L1, z1 - thick ], [ ...R1, z1 - thick ], [ ...R0, z0 - thick ], shade( CONCRETE, 0.7 ) );
			// Its edges, up to a parapet (or a track's low wall), inside and out.
			const lip = kind === 'road' ? 0.85 : kind === 'path' ? 1.05 : 0.5;
			for ( const [ A, B, inner ] of [ [ R0, R1, 1 ], [ L1, L0, - 1 ] ] ) {

				const [ za, zb ] = inner > 0 ? [ z0, z1 ] : [ z1, z0 ];
				out.quad( [ ...A, za - thick ], [ ...B, zb - thick ], [ ...B, zb + lip ], [ ...A, za + lip ], CONCRETE );
				out.quad( [ ...B, zb ], [ ...A, za ], [ ...A, za + lip ], [ ...B, zb + lip ], shade( CONCRETE, 0.9 ) );

			}

			if ( kind === 'rail' ) {

				for ( const d of [ - 0.75, 0.75 ] ) {

					const m = ( j, q ) => l[ j * 2 + q ] + ( r[ j * 2 + q ] - l[ j * 2 + q ] ) * ( 0.5 + d / half / 2 );
					out.bar( [ m( k, 0 ), m( k, 1 ), z0 + 0.15 ], [ m( k + 1, 0 ), m( k + 1, 1 ), z1 + 0.15 ], 0.14, rgb( 0x8d8880 ) );

				}

			}

			along += run;
			sincePier += run;
			const clear = z0 - thick - grounds[ k ] / 10;
			const apart = Math.max( 26, Math.min( 60, clear * 1.8 ) );
			// No piers out in the channel under the long spans.
			const spanned = spans.some( ( [ x, y, r ] ) => Math.hypot( p[ k * 2 ] - x, p[ k * 2 + 1 ] - y ) < r );
			if ( k > 0 && sincePier > apart && clear > 3 && ! spanned ) {

				sincePier = 0;
				const dx = p[ k * 2 + 2 ] - p[ k * 2 - 2 ], dy = p[ k * 2 + 3 ] - p[ k * 2 - 1 ], d = Math.hypot( dx, dy ) || 1;
				const foot = grounds[ k ] / 10 - 3, head = z0 - thick;
				out.box( p[ k * 2 ], p[ k * 2 + 1 ], foot, head - 1.1, kind === 'path' ? 0.35 : 0.8, Math.max( 0.35, half * ( kind === 'rail' ? 0.36 : 0.62 ) ), dx / d, dy / d, shade( CONCRETE, 0.95 ) );
				out.box( p[ k * 2 ], p[ k * 2 + 1 ], head - 1.1, head, kind === 'path' ? 0.4 : 1, half * 0.95, dx / d, dy / d, shade( CONCRETE, 0.95 ) );

			}

		}

	}

	return out.done();

}
