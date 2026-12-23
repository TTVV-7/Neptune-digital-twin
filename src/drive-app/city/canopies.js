import { BoxGeometry, MeshLambertMaterial, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, part } from './rooftops.js';
import { hash } from './shop-fronts.js';

// Canopies over the sidewalk in front of the shops, for the cities whose streets have them
// (street-character.js's `canopies`: a rainy city's, glass on steel arms hung from the wall by rods; some
// plain steel ones with lamps under them). Which walls have one is settled as the shops are set out
// (shops.js: a shop under one has no awning of its own, and its hanging sign is under it); they're drawn
// as many copies of a bay about a metre and a half wide, with the rest of the street's small things.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 200;
// Seen from this far (m).
const TO = TOUCH ? 150 : 330;
// Over the signs (shops.js's board is 3.0 to 3.56 m up): its back edge's height, how far out it reaches (a city's own: street-character.js's `deep`), how much it rises outward.
const HIGH = 3.72, DEEP = 1.9, RISE = 0.11;
const STEELS = [ 0x2a2d30, 0x2a2d30, 0x2a2d30, 0x585e62, 0xc9cccb, 0x7f868a, 0x2d463b, 0x4b2425 ];

/**
 * Which walls have one, marked on their shops (`front.canopy`).
 * @param fronts shops.js's: { f, j (the building and which wall), t0, t1 (m along it), out, right, at, g, room, tall }
 * @param own street-character.js's
 * @returns [ { e, n (its left end at the wall), right, out, long, y, solid, hex, reach (how far out, m) } ]
 */
export function planCanopies( fronts, own ) {

	if ( ! own?.canopies ) return [];
	const walls = new Map(), numbers = new Map(), runs = [];
	for ( const front of fronts ) {

		if ( ! numbers.has( front.f ) ) numbers.set( front.f, numbers.size );
		const key = `${ numbers.get( front.f ) }:${ front.j }`;
		if ( ! walls.has( key ) ) walls.set( key, [] );
		walls.get( key ).push( front );

	}

	for ( const list of walls.values() ) {

		const { f, j } = list[ 0 ], a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
		const [ share, solid ] = own.canopiesAt( a.x, a.y );
		// (The same for the building's every wall, by where it stands: not by its number, which changes.)
		const roll = Math.round( f.p[ 0 ].x * 3 ) * 31 + Math.round( f.p[ 0 ].y * 3 ) * 17;
		if ( f.house || list[ 0 ].tall < 4.6 || hash( roll ) > share ) continue;
		const plain = hash( roll + 1 ) < solid, hex = STEELS[ Math.floor( hash( roll + 2 ) * STEELS.length ) ];
		const long = a.distanceTo( b ), dx = ( b.x - a.x ) / long, dy = ( b.y - a.y ) / long;
		list.sort( ( p, q ) => p.t0 - q.t0 );
		const spans = [];
		for ( const front of list ) {

			const last = spans.at( - 1 );
			// (A step in it every 16 m or so, and where the street's too steep for one.)
			if ( last && front.t0 - last.t1 < 2.6 && front.t1 - last.t0 < 17 && Math.abs( front.g - last.g ) < 0.35 ) {

				last.t1 = front.t1;
				last.g = Math.max( last.g, front.g );
				last.fronts.push( front );

			} else spans.push( { t0: front.t0, t1: front.t1, g: front.g, fronts: [ front ] } );

		}

		for ( const span of spans ) {

			const t0 = Math.max( 0.05, span.t0 - 0.3 ), t1 = Math.min( long - 0.05, span.t1 + 0.3 );
			if ( t1 - t0 < 2.8 ) continue;
			const { right, out } = span.fronts[ 0 ], from = right[ 0 ] * dx + right[ 1 ] * dy > 0 ? t0 : t1;
			for ( const front of span.fronts ) front.canopy = true;
			runs.push( { e: a.x + dx * from, n: a.y + dy * from, right, out, long: t1 - t0, y: span.g + HIGH, solid: plain, hex, reach: own.deep ?? DEEP } );

		}

	}

	return runs;

}

// One bay, 1 m wide (made as wide as it needs), its back at z = 0 on the wall, +z out over the sidewalk.
let kitMade = null;
function kit() {

	if ( kitMade ) return kitMade;
	const W = 0xffffff, rod = z => part( new BoxGeometry( 0.022, Math.hypot( z, 1.05 ), 0.022 ).rotateX( Math.atan2( z, 1.05 ) * - 1 ), W, 0, 0, 0 );
	const arm = x => [
		box( 0.05, 0.15, DEEP, W, x, - 0.13, DEEP / 2 ), box( 0.12, 0.34, 0.03, W, x, - 0.2, 0.015 ),
		rod( 1.35 ).translate( x, 0.55, 0.675 ), box( 0.12, 0.16, 0.03, W, x, 0.98, 0.015 ),
	];
	kitMade = {
		// (An arm at each end: next bay's is the same one again.)
		steel: mergeGeometries( [ ...arm( - 0.5 ), ...arm( 0.5 ), box( 1, 0.13, 0.05, W, 0, - 0.1, DEEP ), box( 1, 0.1, 0.05, W, 0, - 0.1, 0.03 ), box( 1, 0.05, 0.04, W, 0, - 0.03, 0.66 ), box( 1, 0.05, 0.04, W, 0, - 0.03, 1.28 ) ] ),
		glass: new BoxGeometry( 0.985, 0.014, DEEP + 0.06 ).translate( 0, 0.04, DEEP / 2 + 0.04 ),
		solid: mergeGeometries( [ box( 1.002, 0.24, DEEP - 0.1, W, 0, - 0.12, DEEP / 2 - 0.05 ), box( 1.002, 0.3, 0.05, W, 0, - 0.15, DEEP - 0.08 ), box( 0.16, 0.02, 0.16, 0xfff6e0, 0, - 0.135, DEEP * 0.55 ), box( 0.7, 0.012, 1.4, 0xb9bcbc, 0, - 0.128, DEEP / 2 - 0.05 ) ] ),
		rod: mergeGeometries( [ rod( 1.35 ).translate( 0, 0.62, 0.675 ), box( 0.12, 0.16, 0.03, W, 0, 1.05, 0.015 ) ] ),
	};
	return kitMade;

}

let pane = null;
const paneMaterial = () => pane ??= Object.assign( TOUCH ? new MeshLambertMaterial( { color: 0xcfe0d8, transparent: true, opacity: 0.42, depthWrite: false } )
	: new MeshStandardMaterial( { color: 0xb9d3c8, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.36, depthWrite: false } ), { name: 'canopy glass' } );

/**
 * @param runs planCanopies()'s
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @param hangs( e, n ) whether a spot's one a canopy can't be over (a road, another building)
 * @returns how many bays
 */
export function buildCanopies( runs, group, squares, { hangs = () => false } = {} ) {

	if ( ! runs?.length ) return 0;
	const shapes = kit(), painted = paintedMaterial();
	const copies = { steel: new Copies( shapes.steel, painted, CELL ), glass: new Copies( shapes.glass, paneMaterial(), CELL ), solid: new Copies( shapes.solid, painted, CELL ), rod: new Copies( shapes.rod, painted, CELL ) };
	let bays = 0;
	for ( const { e, n, right, out, long, y, solid, hex, reach = DEEP } of runs ) {

		const heading = Math.atan2( out[ 0 ], out[ 1 ] ), count = Math.max( 2, Math.round( long / 1.55 ) ), wide = long / count;
		// (Shorter where the kerb or the next building's close, and none where there's no room.)
		const clear = deep => ! [ 0.05, 0.5, 0.95 ].some( t => hangs( e + right[ 0 ] * long * t + out[ 0 ] * deep, n + right[ 1 ] * long * t + out[ 1 ] * deep ) );
		const deep = ( [ reach, Math.min( reach, DEEP ), DEEP * 0.72 ].find( far => clear( far + 0.25 ) ) ?? 0 ) / DEEP;
		if ( ! deep ) continue;
		for ( let k = 0; k < count; k ++ ) {

			const s = ( k + 0.5 ) * wide, be = e + right[ 0 ] * s, bn = n + right[ 1 ] * s;
			if ( solid ) {

				copies.solid.add( be, y, bn, heading, 0, wide, 1, deep, hex );
				if ( k % 2 === 0 ) copies.rod.add( be, y, bn, heading, 0, 1, 1, deep, hex );

			} else {

				copies.steel.add( be, y, bn, heading, RISE, wide, 1, deep, hex );
				copies.glass.add( be, y, bn, heading, RISE, wide, 1, deep, 0xffffff );

			}

			bays ++;

		}

	}

	for ( const [ name, list ] of Object.entries( copies ) ) if ( list.count ) list.build( group, squares, name === 'steel' || name === 'solid', TO );
	return bays;

}
