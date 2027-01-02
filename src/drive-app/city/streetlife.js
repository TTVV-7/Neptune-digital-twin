import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, MeshLambertMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { buildCanopies } from './canopies.js';
import { Copies } from './district.js';
import { BLUE, GREEN, buildCornerNames } from './corner-names.js';
import { crossingOf, nameWriter, namesOf } from './corner-rules.js';
import { CABINETS, NAME_SIGNS, bladesFit, kerbKit, nameSpot } from './kerb-kit.js';
import { perchOf } from './new-york-kerb.js';
import { hasKerb, hasThings, streetNames } from './new-york-plan.js';
import { paint } from './models.js';
import { planPlazas, plazaKit } from './plazas.js';
import { asian, eastern, indian } from './regions.js';
import { box, bush, drum, part, soft } from './rooftops.js';
import { characterOf } from './street-character.js';
import { regionOf } from './shop-fronts.js';
import { smashing } from './smash.js';
import { furnish, streetKit } from './street-things.js';
import { buildStairs } from './stairs.js';
import { buildStrung } from './strung.js';
import { buildHungSigns } from './hung-signs.js';
import { buildPaintedWalls } from './painted-walls.js';
import { buildTrolleyWires } from './trolley-wires.js';
import { buildYuletide } from './yuletide.js';
import { goodsKit } from './york-goods.js';

// The small things of the sidewalks and parks:
// - stop signs where a lesser street meets a bigger one (not where there are traffic lights);
// - litter bins and newspaper boxes by the bus stops and lamps, the odd red mailbox, parked bikes,
//   pay stations, maps and power cabinets, and a name sign at each corner (kerb-kit.js);
// - outside the shops: sandwich boards, and tables and chairs outside the cafés and restaurants;
// - buskers: a player with an open case and an amp, and a few people stopped to listen;
// - in the parks: picnic tables, flower beds, benches and bins, shrubs, people, and playgrounds
//   (swings, a slide, a sandbox);
// - in the cities with streets of their own kind (street-character.js): the canopies over the shops
//   (canopies.js) and the trolleybus wires (trolley-wires.js).
// All small models made here (the people and picnic tables are the street models), instanced a
// square at a time and drawn only near. Where each goes is worked out from the city itself.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const LIFE_TO = TOUCH ? 110 : 210;
const CELL = 100;
const WALK_TOP = 0.36;
const TINTS = [ 0x2b5675, 0x93382f, 0xb08838, 0x335a46, 0xcfccc0, 0x7a4a9a ];
const COATS = [ 0xffffff, 0xd8d0c0, 0x9fb0c8, 0xc9a9a0, 0xb8c8a8 ];

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

const toNearest = ( list = [], e, n ) => { let best = Infinity; for ( let i = 0; i + 1 < list.length; i += 2 ) best = Math.min( best, Math.hypot( list[ i ] / 10 - e, list[ i + 1 ] / 10 - n ) ); return best; };
/** Whether the map has a give-way sign ( `yields`, [ e, n, ... ] dm ) within `by` m of where a way in ends, and no stop sign ( `halts` ) nearer. */
export const yieldsAt = ( { yields, halts }, e, n, by ) => { const d = toNearest( yields, e, n ); return d < by && d < toNearest( halts, e, n ); };

/** The sign where a lesser street meets a bigger one: the Americas and southern Africa stop, Japan with a red triangle; the rest give way, but where the map has a stop ( `halts`, [ e, n, ... ] dm ) near. */
export function signOf( [ lat, lon ] = [ 49, - 123 ], halts = [], e = 0, n = 0 ) {

	if ( lon < - 30 && lat < 72 || lat < - 15 && lon > 10 && lon < 41 ) return 'stopsign';
	if ( lat > 30 && lat < 46 && lon > 129.5 && lon < 146 ) return 'tomare';
	for ( let i = 0; i + 1 < halts.length; i += 2 ) if ( Math.hypot( halts[ i ] / 10 - e, halts[ i + 1 ] / 10 - n ) < 25 ) return 'stopsign';
	return 'giveway';

}

// (Made once: the squares past a built place's first, dress.js, use the same shapes.)
let kitMade = null;
const kit = () => kitMade ??= makeKit();
function makeKit() {

	const DARK = 0x2b2e31, WOOD = 0x8a6a45, POST = 0x8d9296;
	const octagon = ( r, t, hex, z ) => part( new CylinderGeometry( r, r, t, 8 ).rotateY( Math.PI / 8 ).rotateX( Math.PI / 2 ), hex, 0, 2.2, z );
	const triangle = ( r, t, hex, z ) => part( new CylinderGeometry( r, r, t, 3 ).rotateX( Math.PI / 2 ), hex, 0, 2.24, z );
	const leaning = ( sign ) => part( new BoxGeometry( 0.6, 0.95, 0.04 ).translate( 0, 0.475, 0 ).rotateX( sign * 0.3 ), 0xffffff, 0, 0, - sign * 0.15 );
	const leg = ( x, z, tiltX, tiltZ ) => part( new BoxGeometry( 0.07, 2.4, 0.07 ).translate( 0, 1.2, 0 ).rotateX( tiltX ).rotateZ( tiltZ ), 0x3d6fb0, x, 0, z );
	return {
		stopsign: mergeGeometries( [ drum( 0.035, 2.5, POST, 0, 0, 0, 6 ), octagon( 0.4, 0.02, 0xf4f4f0, 0.04 ), octagon( 0.35, 0.03, 0xc0252b, 0.05 ), box( 0.42, 0.1, 0.012, 0xf4f4f0, 0, 2.15, 0.07 ) ] ),
		// (Give way, as most of the world has it: a red-edged white triangle, point down. Japan's stop sign is a red one.)
		giveway: mergeGeometries( [ drum( 0.035, 2.5, POST, 0, 0, 0, 6 ), triangle( 0.46, 0.02, 0x9a9fa3, 0.036 ), triangle( 0.46, 0.012, 0xc0252b, 0.052 ), triangle( 0.27, 0.012, 0xf4f4f0, 0.064 ) ] ),
		tomare: mergeGeometries( [ drum( 0.035, 2.5, POST, 0, 0, 0, 6 ), triangle( 0.47, 0.02, 0xf4f4f0, 0.036 ), triangle( 0.43, 0.012, 0xc0252b, 0.052 ), box( 0.36, 0.09, 0.012, 0xf4f4f0, 0, 2.22, 0.058 ) ] ),
		bin: mergeGeometries( [ drum( 0.3, 0.9, 0x2f4f3a, 0, 0, 0, 10 ), drum( 0.33, 0.1, 0x1f2a24, 0, 0.9, 0, 10 ), box( 0.3, 0.14, 0.02, 0x0e0f10, 0, 0.66, 0.3 ) ] ),
		newsbox: mergeGeometries( [ box( 0.36, 0.04, 0.32, DARK, 0, 0, 0 ), box( 0.12, 0.4, 0.12, DARK, 0, 0, 0 ), soft( 0.48, 0.8, 0.42, 0xffffff, 0, 0.36, 0, 0.05 ), box( 0.38, 0.4, 0.02, 0x20262c, 0, 0.68, 0.205 ), box( 0.32, 0.34, 0.012, 0xd9d6cc, 0, 0.7, 0.212 ), box( 0.28, 0.06, 0.01, 0x2b2e31, 0, 0.95, 0.217 ), box( 0.22, 0.03, 0.04, 0x9aa0a3, 0, 0.6, 0.215 ), soft( 0.16, 0.13, 0.2, 0x6f7578, 0.12, 1.14, 0, 0.03 ) ] ),
		mailbox: mergeGeometries( [
			...[ [ - 0.22, - 0.18 ], [ 0.22, - 0.18 ], [ 0.22, 0.18 ], [ - 0.22, 0.18 ] ].map( ( [ x, z ] ) => box( 0.06, 0.3, 0.06, DARK, x, 0, z ) ),
			box( 0.6, 0.8, 0.5, 0xc2252c, 0, 0.3, 0 ), part( new CylinderGeometry( 0.25, 0.25, 0.6, 10, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ), 0xc2252c, 0, 1.1, 0 ),
			box( 0.4, 0.05, 0.02, 0x1a1a1a, 0, 0.95, 0.255 ),
		] ),
		board: mergeGeometries( [ leaning( 1 ), leaning( - 1 ), box( 0.5, 0.55, 0.01, 0x24282c, 0, 0.25, 0.16, - 0.3 ) ] ),
		cafe: mergeGeometries( [
			drum( 0.38, 0.04, 0xd8d4c8, 0, 0.72, 0, 10 ), drum( 0.04, 0.72, DARK, 0, 0, 0, 6 ), drum( 0.2, 0.03, DARK, 0, 0, 0, 8 ),
			...[ - 1, 1 ].flatMap( s => [ box( 0.4, 0.04, 0.4, 0x6a4a32, 0, 0.44, s * 0.72 ), box( 0.4, 0.42, 0.04, 0x6a4a32, 0, 0.48, s * 0.92 ),
				box( 0.04, 0.44, 0.04, DARK, - 0.17, 0, s * 0.56 ), box( 0.04, 0.44, 0.04, DARK, 0.17, 0, s * 0.56 ), box( 0.04, 0.44, 0.04, DARK, - 0.17, 0, s * 0.9 ), box( 0.04, 0.44, 0.04, DARK, 0.17, 0, s * 0.9 ) ] ),
		] ),
		// A café's patio: an umbrella over a table (its cloth the copy's colour), a length of rail
		// with a planter box hung on it, a box of flowers on the ground, someone sitting.
		umbrella: mergeGeometries( [ drum( 0.025, 2.3, 0xd8d8d4, 0, 0, 0, 6 ), drum( 0.22, 0.06, DARK, 0, 0, 0, 8 ), part( new ConeGeometry( 1.25, 0.42, 8, 1, true ), 0xffffff, 0, 2.28, 0 ), part( new ConeGeometry( 1.25, 0.06, 8 ), 0xdcdcdc, 0, 2.06, 0 ) ] ),
		patiorail: mergeGeometries( [
			box( 0.05, 0.95, 0.05, DARK, - 1.1, 0, 0 ), box( 0.05, 0.95, 0.05, DARK, 1.1, 0, 0 ), box( 2.25, 0.05, 0.05, DARK, 0, 0.9, 0 ), box( 2.2, 0.03, 0.03, DARK, 0, 0.45, 0 ),
			box( 1.9, 0.22, 0.24, 0x6a4a32, 0, 0.6, 0.16 ), ...[ - 0.7, - 0.25, 0.2, 0.65 ].map( ( x, i ) => bush( 0.2, [ 0xd9486a, 0x4f8f3f, 0xf0d040, 0x3f7a35 ][ i ], x, 0.9, 0.16 ) ),
		] ),
		planterbox: mergeGeometries( [ box( 1.3, 0.55, 0.5, 0x4a4d50, 0, 0, 0 ), bush( 0.36, 0x3f7a35, - 0.3, 0.72, 0 ), bush( 0.3, 0x55913f, 0.32, 0.68, 0.04 ), bush( 0.16, 0xe06a9a, 0.05, 0.66, 0.16 ) ] ),
		// (Seated on a chair 0.46 m high, facing +z; its coat the copy's colour.)
		sitter: mergeGeometries( [
			box( 0.36, 0.5, 0.22, 0xffffff, 0, 0.5, - 0.04 ), part( new IcosahedronGeometry( 0.115, 1 ), 0xd9a98a, 0, 1.14, 0 ), part( new IcosahedronGeometry( 0.118, 0 ).scale( 1, 0.6, 1 ), 0x3a2c22, 0, 1.2, - 0.02 ),
			box( 0.13, 0.12, 0.42, 0x30343c, - 0.1, 0.46, 0.2 ), box( 0.13, 0.12, 0.42, 0x30343c, 0.1, 0.46, 0.2 ), box( 0.11, 0.46, 0.11, 0x30343c, - 0.1, 0, 0.38 ), box( 0.11, 0.46, 0.11, 0x30343c, 0.1, 0, 0.38 ),
			box( 0.09, 0.09, 0.34, 0xffffff, - 0.22, 0.74, 0.14 ), box( 0.09, 0.09, 0.34, 0xffffff, 0.22, 0.74, 0.14 ),
		] ),
		busk: mergeGeometries( [
			box( 0.38, 0.1, 1.05, 0x1c1c1e, 0, 0, 0 ), box( 0.3, 0.02, 0.95, 0x8a1f2a, 0, 0.1, 0 ), drum( 0.04, 0.012, 0xd8c060, 0.05, 0.12, 0.2, 6 ), drum( 0.04, 0.012, 0xc8c8c8, - 0.06, 0.12, - 0.1, 6 ),
			box( 0.42, 0.45, 0.28, 0x18181a, 0.9, 0, 0.3 ), box( 0.34, 0.3, 0.02, 0x6d6f72, 0.9, 0.1, 0.45 ),
		] ),
		flowerbed: mergeGeometries( [
			drum( 1.7, 0.2, 0x8f8b84, 0, 0, 0, 14 ), drum( 1.55, 0.04, 0x3a2c1e, 0, 0.19, 0, 14 ),
			...Array.from( { length: 14 }, ( _, i ) => {

				const a = i * 2.4, r = 0.25 + ( i % 5 ) * 0.27;
				return bush( 0.2 + ( i % 3 ) * 0.05, [ 0xd9486a, 0xf0d040, 0x8a5fc0, 0xf4f0ea, 0xe8742c, 0x4f8f3f, 0x3f7a35 ][ i % 7 ], Math.cos( a ) * r, 0.36, Math.sin( a ) * r );

			} ),
		] ),
		bench: mergeGeometries( [
			box( 0.45, 0.06, 1.6, WOOD, 0, 0.42, 0 ), box( 0.06, 0.42, 1.6, WOOD, - 0.22, 0.5, 0 ),
			box( 0.4, 0.42, 0.06, DARK, 0, 0, - 0.7 ), box( 0.4, 0.42, 0.06, DARK, 0, 0, 0.7 ),
		] ),
		shrubs: mergeGeometries( [ bush( 0.7, 0x3f7a35, 0, 0.5, 0 ), bush( 0.55, 0x55913f, 0.8, 0.4, 0.3 ), bush( 0.5, 0x2f6a3a, - 0.5, 0.36, 0.7 ), bush( 0.42, 0x6ba14e, 0.2, 0.3, - 0.8 ) ] ),
		swing: mergeGeometries( [
			leg( - 1.5, 0, 0.28, 0 ), leg( - 1.5, 0, - 0.28, 0 ), leg( 1.5, 0, 0.28, 0 ), leg( 1.5, 0, - 0.28, 0 ),
			box( 3.2, 0.08, 0.08, 0x3d6fb0, 0, 2.28, 0 ),
			...[ - 0.7, 0.7 ].flatMap( x => [ box( 0.45, 0.04, 0.18, 0x1c1c1e, x, 0.5, 0 ), box( 0.015, 1.78, 0.015, POST, x - 0.2, 0.52, 0 ), box( 0.015, 1.78, 0.015, POST, x + 0.2, 0.52, 0 ) ] ),
		] ),
		slide: mergeGeometries( [
			box( 1, 0.08, 1, 0xe0a030, 0, 1.5, - 1.3 ), ...[ [ - 0.45, - 1.75 ], [ 0.45, - 1.75 ], [ - 0.45, - 0.85 ], [ 0.45, - 0.85 ] ].map( ( [ x, z ] ) => box( 0.07, 1.5, 0.07, 0xd9483b, x, 0, z ) ),
			part( new BoxGeometry( 0.6, 0.05, 2.9 ).rotateX( 0.56 ), 0xf0c020, 0, 0.78, 0.4 ),
			part( new BoxGeometry( 0.04, 0.2, 2.9 ).rotateX( 0.56 ), 0xd9483b, - 0.3, 0.86, 0.4 ), part( new BoxGeometry( 0.04, 0.2, 2.9 ).rotateX( 0.56 ), 0xd9483b, 0.3, 0.86, 0.4 ),
			...[ 0.3, 0.6, 0.9, 1.2 ].map( y => box( 0.5, 0.04, 0.04, POST, 0, y, - 1.85 ) ),
			box( 0.9, 0.7, 0.04, 0x3d6fb0, 0, 1.58, - 1.78 ),
		] ),
		// A climbing tower: two decks on posts under little roofs, a bridge between, a slide down one side, a ladder and a net up the others.
		playtower: mergeGeometries( [
			...[ - 1.7, 1.7 ].flatMap( ( z, i ) => [
				...[ [ - 0.7, - 0.7 ], [ 0.7, - 0.7 ], [ - 0.7, 0.7 ], [ 0.7, 0.7 ] ].map( ( [ x, dz ] ) => box( 0.1, 2.75, 0.1, 0x2f6f8f, x, 0, z + dz ) ),
				box( 1.5, 0.1, 1.5, 0x9a7a52, 0, 1.3, z ),
				part( new ConeGeometry( 1.28, 0.95, 4 ).rotateY( Math.PI / 4 ), i ? 0xd9483b : 0xf0b428, 0, 3.2, z ),
				box( 0.05, 0.7, 1.3, i ? 0xf0b428 : 0x4f9a5a, i ? 0.7 : - 0.7, 1.4, z ),
			] ),
			box( 0.9, 0.08, 2, 0x9a7a52, 0, 1.3, 0 ), box( 0.05, 0.06, 2, 0xd9483b, - 0.45, 1.95, 0 ), box( 0.05, 0.06, 2, 0xd9483b, 0.45, 1.95, 0 ),
			...[ - 0.6, - 0.2, 0.2, 0.6 ].flatMap( z => [ box( 0.03, 0.6, 0.03, POST, - 0.45, 1.36, z ), box( 0.03, 0.6, 0.03, POST, 0.45, 1.36, z ) ] ),
			// (The slide, out to one side with its lip near the ground.)
			part( new BoxGeometry( 2.7, 0.05, 0.6 ).rotateZ( - 0.5 ), 0xf0c020, 1.9, 0.78, - 1.7 ),
			part( new BoxGeometry( 2.7, 0.24, 0.05 ).rotateZ( - 0.5 ), 0xd9483b, 1.9, 0.88, - 2 ), part( new BoxGeometry( 2.7, 0.24, 0.05 ).rotateZ( - 0.5 ), 0xd9483b, 1.9, 0.88, - 1.4 ),
			box( 0.5, 0.05, 0.6, 0xf0c020, 3.3, 0.12, - 1.7 ),
			...[ 0.3, 0.6, 0.9, 1.2 ].map( y => box( 0.5, 0.045, 0.045, POST, 0, y, - 2.5 ) ), box( 0.045, 1.9, 0.045, POST, - 0.26, 0, - 2.5 ), box( 0.045, 1.9, 0.045, POST, 0.26, 0, - 2.5 ),
			// (The net, leaning up to the other deck.)
			...[ - 0.55, - 0.18, 0.18, 0.55 ].map( x => part( new BoxGeometry( 0.035, 1.75, 0.035 ).rotateX( - 0.7 ), 0xd8d2c0, x, 0.67, 2.98 ) ),
			...[ 0.25, 0.6, 0.95 ].map( y => box( 1.2, 0.035, 0.035, 0xd8d2c0, 0, y, 3.5 - y * 0.84 ) ),
		] ),
		softground: drum( 6.4, 0.05, 0xffffff, 0, 0, 0, 20 ),
		roundabout: mergeGeometries( [ drum( 1.05, 0.12, 0xd9483b, 0, 0.16, 0, 14 ), drum( 0.08, 0.9, POST, 0, 0, 0, 8 ), ...[ 0, 1, 2, 3 ].flatMap( k => { const c = Math.cos( k * Math.PI / 2 ), s = Math.sin( k * Math.PI / 2 ); return [ box( 0.04, 0.72, 0.04, 0xf0c020, c * 0.9, 0.28, s * 0.9 ), box( Math.abs( c ) * 0.86 + 0.04, 0.04, Math.abs( s ) * 0.86 + 0.04, 0xf0c020, c * 0.45, 0.98, s * 0.45 ) ]; } ) ] ),
		seesaw: mergeGeometries( [ part( new BoxGeometry( 0.2, 0.06, 3.2 ).rotateX( 0.2 ), 0x3d6fb0, 0, 0.62, 0 ), box( 0.24, 0.6, 0.24, DARK, 0, 0, 0 ), box( 0.4, 0.03, 0.03, POST, 0, 0.62, 1.25 ), box( 0.4, 0.03, 0.03, POST, 0, 1.1, - 1.25 ), box( 0.03, 0.4, 0.03, POST, 0, 0.7, - 1.25 ), box( 0.03, 0.2, 0.03, POST, 0, 0.42, 1.25 ) ] ),
		sandbox: mergeGeometries( [ box( 3.2, 0.25, 3.2, WOOD, 0, 0, 0 ), box( 2.95, 0.03, 2.95, 0xd9c79a, 0, 0.23, 0 ), part( new ConeGeometry( 0.35, 0.3, 8 ), 0xcdb98a, 0.5, 0.4, - 0.4 ) ] ),
	};

}

// How far round some of its things what comes after keeps off (m); 0.6 round the rest.
const ROOMY = { toiletbox: 2, bottlebank: 1.1, dumpster: 1.1, parcels: 1.3, scooter: 0.7, steelpost: 0.25, ironpost: 0.25, ironpostwhite: 0.25, stonepost: 0.3, foldpost: 0.25, roadblock: 0.8, boulder: 0.8, lookrail: 2.2, trough: 1.1, spyglass: 0.4, viewboard: 0.7, infohut: 1.1, guidepost: 0.35, fingerpost: 0.35, playtower: 4, swing: 2, roundabout: 1.5, seesaw: 1.8, bikehoops: 1.2, newsstand: 1.6, adcolumn: 1, phonebox: 0.9, recycle: 1.2, cabinet: 0.9, planterbox: 0.9, bench: 1.1, bikes: 1.2, terrace: 0.9, trattoria: 0.9, bistro: 0.9, cafe: 1.1, stall: 1.1 };

/**
 * @param city the city's file (its roads, its props' bus stops, lamps and signals, its ground)
 * @param models loadModels()'s (the people, the picnic table), or null
 * @param at the ground's height at (east, north)
 * @param nearestStreet, nearestRoad build.js's roadIndex()s; roadsNear its roadGrid()
 * @param onWalk whether a spot's on a raised sidewalk; built whether it's in a building; stranded whether it's on asphalt, that of a strip between streets too (pavement.js's laidTest)
 * @param shops make-shops.py's list
 * @param fronts the shopfronts (shops.js) of a built place, or of a city whose shopping streets are filled: what stands before them and along the kerb is
 *   street-things.js's, in place of the patios and boards here
 * @param canopies buildShops()'s: where they are
 * @param net roadnet.js's streets (their stop signs)
 * @param signals props.js's, for the crossing street's name on their arms
 */
export function buildStreetLife( city, models, at, { nearestStreet, nearestRoad, roadsNear = () => false, onWalk = null, built = () => false, shops = [], skip = null, net = null, fronts = null, canopies = null, signals = [], stranded = () => false } = {} ) {

	const group = new Group();
	group.name = 'streetlife';
	const material = paintedMaterial();
	// (New York's shops have goods of their own to set out.)
	const parts = fronts?.count || city.finds ? { ...kit(), ...kerbKit(), ...streetKit(), ...( fronts?.fronts[ 0 ]?.type ? goodsKit() : null ) } : { ...kit(), ...kerbKit() };
	if ( city.street?.plazas?.length ) Object.assign( parts, plazaKit() );
	const copies = Object.fromEntries( Object.keys( parts ).map( name => [ name, new Copies( parts[ name ], material, fronts ? CELL * 2 : CELL ) ] ) );
	const kinds = models?.kinds ?? {};
	const folk = kinds.walker1 ? paint( { value: new Vector3( 0, 0, 0 ) } ).material : null;
	for ( const name of [ 'walker1', 'walker2', 'walker3', 'walker4', 'walker5', 'walker6', 'picnic' ] ) if ( kinds[ name ] ) copies[ name ] = new Copies( kinds[ name ].geometry, folk, CELL );
	// (What's hit and knocked over: smash.js.)
	for ( const name in copies ) copies[ name ].smash = name;
	const count = {}, spots = [], stood = [], smash = smashing();
	// The corners' signs and the names on them (corner-names.js). A corner of streets with no names has none.
	const named = !! city.names?.streets?.length, written = nameWriter( city ), corners = [];
	let foot = 0;
	const sign = ( kind, { at: [ e, n, heading ], approach }, stand ) => {

		const own = written( approach.edge.road ), cross = crossingOf( approach, written );
		if ( named && ! own && ! cross || ! stand() ) return;
		corners.push( { e, n, y: foot, heading, own, cross, hex: kind === NAME_SIGNS.us ? GREEN : BLUE } );

	};

	// (`paved`: a square made out of street, whose things do stand on asphalt.)
	const put = ( name, e, n, heading = 0, hex = 0xffffff, size = 1, paved = false ) => {

		if ( ! copies[ name ] || skip?.( e, n ) || roadsNear( e, n, 0.25 ) || ! paved && stranded( e, n ) ) return false;
		copies[ name ].add( e, foot = at( e, n ) + ( onWalk?.( e, n ) ? WALK_TOP : 0 ), n, heading, 0, size, size, size, hex );
		count[ name ] = ( count[ name ] ?? 0 ) + 1;
		// (What's put down after it keeps off it: new-york-kerb.js.)
		if ( ! /^walker|^picnic/.test( name ) ) stood.push( [ e, n, ROOMY[ name ] ?? 0.6 ] );
		return true;

	};

	const person = ( e, n, heading, seed ) => put( `walker${ 1 + Math.floor( hash( seed, 3 ) * 6 ) }`, e, n, heading, COATS[ Math.floor( hash( seed, 4 ) * COATS.length ) ], 0.94 + hash( seed, 5 ) * 0.12 );

	// A spot's place on its street's sidewalk, `out` m in from the kerb, `along` m along the street:
	// [ east, north, the heading along the street, the heading to the street ].
	const kerbside = ( east, north, out, along = 0, reach = 26 ) => {

		const road = nearestStreet( east, north, reach );
		if ( ! road ) return null;
		const [ rx, ry, width, ux, uy ] = road;
		let side = ( east - rx ) * uy - ( north - ry ) * ux;
		side = side >= 0 ? 1 : - 1;
		const e = rx + uy * side * ( width / 2 + out ) + ux * along, n = ry - ux * side * ( width / 2 + out ) + uy * along;
		if ( built( e, n ) || roadsNear( e, n ) ) return null;
		return [ e, n, Math.atan2( ux, uy ), Math.atan2( - uy * side, ux * side ) ];

	};

	// --- what the map has at the kerb: kerb-finds-plan.js ----------------------------------------
	for ( const [ name, list ] of Object.entries( city.finds?.put ?? {} ) ) for ( let i = 0; i + 3 < list.length; i += 4 ) put( name, list[ i ] / 10, list[ i + 1 ] / 10, list[ i + 2 ] / 100, list[ i + 3 ] );
	// --- down the sides of the ski runs: pistes-plan.js ------------------------------------------
	// (A pole with an orange top, and every fifth a sign of how hard it is: a green circle, a blue square or black diamonds in North America, and a disc of its colour anywhere else.)
	const marks = city.runMarks ?? [], ours = ( city.origin?.[ 1 ] ?? 0 ) < - 30;
	for ( let i = 0; i + 3 < marks.length; i += 4 ) {

		const level = marks[ i + 3 ], [ name, hex ] = i / 4 % 5 ? [ 'runpole', 0xffffff ] : ours ? [ [ 'runcircle', 'runcircle', 'runsquare', 'rundiamond', 'rundiamonds' ][ level ], 0xffffff ] : [ 'rundisc', [ 0x2f8f4a, 0x1f62b0, 0xc8202c, 0x17181a, 0x17181a ][ level ] ];
		put( name, marks[ i ] / 10, marks[ i + 1 ] / 10, marks[ i + 2 ] / 100, hex );

	}
	const binned = ( city.finds?.kinds.bin ?? 0 ) > 3, posted = ( city.finds?.kinds.post ?? 0 ) > 3;

	// --- stop signs --------------------------------------------------------------------------
	// At every way into a junction that has to stop (roadnet.js's), so they're where the traffic does. Where the map has a give-way sign there
	// ( `yields`, [ e, n, ... ] dm ), it's that; and at a slip road's end or a roundabout's way in, where nobody has to stop.
	for ( const junction of net?.junctions ?? [] ) for ( const { edge, node, way, heading, rule } of junction.approaches ) {

		const ux = Math.sin( heading ), uy = Math.cos( heading ), back = edge.trim[ way ? 0 : 1 ] + 0.4;
		const yielding = ( rule !== 'signal' || edge.oneway ) && yieldsAt( city, node.e - ux * back, node.n - uy * back, rule === 'stop' ? 12 : 8 );
		if ( ! yielding && ( rule !== 'stop' || edge.width < 6 ) ) continue;
		// (On the side they drive on, short of the junction, facing it. Beside the road, never on it: further back
		// and out where the corner's another street's.)
		let spot = null;
		for ( let t = 0; t < 5 && ! spot; t ++ ) {

			const far = back + t * 1.5, out = ( edge.width / 2 + 0.7 + t * 0.4 ) * ( net.hand ?? 1 );
			const e = node.e - ux * far + uy * out, n = node.n - uy * far - ux * out;
			if ( far < edge.length + 4 && ! built( e, n ) && ! roadsNear( e, n, 0.3 ) ) spot = [ e, n ];

		}

		if ( spot ) put( yielding ? 'giveway' : signOf( city.origin, city.halts, node.e, node.n ), spot[ 0 ], spot[ 1 ], heading + Math.PI );

	}

	// --- by the bus stops and lamps ----------------------------------------------------------
	const each = ( list, fn ) => {

		for ( let i = 0; list && i + 1 < list.length; i += 2 ) fn( list[ i ] / 10, list[ i + 1 ] / 10, i );

	};

	// (A city with things of its own at the kerb has its own bins and boxes too: new-york-kerb.js.)
	const things = hasThings( city );
	if ( ! things ) each( city.props?.stop, ( e, n, i ) => {

		const bin = kerbside( e, n, 0.8, 3.2, 16 );
		if ( bin && ! binned ) put( 'bin', bin[ 0 ], bin[ 1 ], bin[ 3 ] + Math.PI );
		if ( hash( i, 1 ) < 0.4 ) for ( let b = 0, boxes = 1 + Math.floor( hash( i, 2 ) * 3 ); b < boxes; b ++ ) {

			const spot = kerbside( e, n, 0.75, - 3 - b * 0.6, 16 );
			if ( spot ) put( 'newsbox', spot[ 0 ], spot[ 1 ], spot[ 3 ] + Math.PI, TINTS[ Math.floor( hash( i, 6 + b ) * TINTS.length ) ] );

		}

	} );
	if ( ! things ) each( city.props?.lamp, ( e, n, i ) => {

		const roll = hash( i, 11 );
		const spot = roll < 0.5 ? kerbside( e, n, 0.8, 1.4, 14 ) : null;
		if ( spot && ! ( roll < 0.07 ? posted : binned ) ) put( roll < 0.07 ? 'mailbox' : 'bin', spot[ 0 ], spot[ 1 ], spot[ 3 ] + Math.PI );
		// (On the lamp's other side. A built place's own are street-things.js's.)
		if ( fronts || roll < 0.4 ) return;
		const other = kerbside( e, n, 1.05, - 3, 14 );
		if ( ! other || ! onWalk?.( other[ 0 ], other[ 1 ] ) || built( other[ 0 ] - Math.sin( other[ 3 ] ) * 1.4, other[ 1 ] - Math.cos( other[ 3 ] ) * 1.4 ) ) return;
		const pick = ( hash( i, 12 ) * 100 ) | 0, away = other[ 3 ] + Math.PI;
		if ( pick < 34 ) for ( const k of [ - 0.5, 0.5 ] ) put( hash( i, 13 + k ) < 0.5 ? 'bikehoops' : 'bikehoops2', other[ 0 ] + Math.sin( other[ 2 ] ) * k, other[ 1 ] + Math.cos( other[ 2 ] ) * k, away );
		else if ( pick < 54 ) put( 'recycle', other[ 0 ], other[ 1 ], away );
		else if ( pick < 74 ) put( 'paypost', other[ 0 ], other[ 1 ], away );
		else if ( pick < 86 ) put( 'mapboard', other[ 0 ], other[ 1 ], other[ 2 ] + Math.PI / 2 );
		else put( 'cabinet', other[ 0 ], other[ 1 ], away, CABINETS[ i % CABINETS.length ] );

	} );
	if ( ! fronts && ! things ) for ( const junction of net?.junctions ?? [] ) {

		const spot = nameSpot( junction, ( e, n ) => bladesFit( built, e, n ) && ! roadsNear( e, n, 0.3 ), net.hand );
		if ( spot ) sign( NAME_SIGNS.us, spot, () => put( NAME_SIGNS.us, ...spot.at ) );

	}


	if ( fronts?.count ) furnish( { city, fronts, net, built, coats: COATS, sign, put: ( name, e, n, heading, hex, size, lift ) => {

		if ( skip?.( e, n ) || stranded( e, n ) ) return false;
		copies[ name ].add( e, foot = at( e, n ) + ( onWalk?.( e, n ) ? WALK_TOP : lift ), n, heading, 0, size, size, size, hex );
		return true;

	} } );

	// --- the squares made out of street ------------------------------------------------------
	for ( const [ i, [ name, e, n, heading, hex, size ] ] of planPlazas( city, { built, roadsNear } ).things.entries() ) put( name, e, n, heading, name === 'sitter' ? COATS[ i % COATS.length ] : hex, size, true );

	// --- outside the shops; buskers ----------------------------------------------------------
	for ( const [ i, shop ] of ( fronts ? [] : shops ).entries() ) {

		const e0 = shop[ 0 ] / 10, n0 = shop[ 1 ] / 10, kind = shop[ 3 ], roll = hash( i, 21 );
		if ( ( kind === 'cafe' || kind === 'food' || kind === 'bar' ) && roll < 0.6 ) {

			// Its patio: a row of tables along the kerb, under umbrellas at some (one colour a café),
			// people at some of the chairs, a rail with planters to the street at others, a box of
			// flowers at each end.
			const tables = 2 + Math.floor( hash( i, 22 ) * 3 ), shade = hash( i, 26 ) < 0.6, railed = hash( i, 27 ) < 0.45;
			const cloth = [ 0xc0392b, 0x2f6f9f, 0xf0ead8, 0x2f6a3a, 0xe0a030, 0x30343c ][ Math.floor( hash( i, 28 ) * 6 ) ];
			let any = null;
			for ( let t = 0; t < tables; t ++ ) {

				const spot = kerbside( e0, n0, 1.5, ( t - ( tables - 1 ) / 2 ) * 2.6 );
				if ( ! spot || ! onWalk?.( spot[ 0 ], spot[ 1 ] ) || ! put( 'cafe', spot[ 0 ], spot[ 1 ], spot[ 2 ] ) ) continue;
				any = spot;
				const ux = Math.sin( spot[ 2 ] ), uy = Math.cos( spot[ 2 ] );
				if ( shade ) put( 'umbrella', spot[ 0 ], spot[ 1 ], hash( i, 30 + t ) * 6.28, cloth );
				for ( const side of [ - 1, 1 ] ) if ( hash( i * 7 + t, 31 + side ) < 0.55 ) put( 'sitter', spot[ 0 ] + ux * side * 0.8, spot[ 1 ] + uy * side * 0.8, spot[ 2 ] + ( side > 0 ? Math.PI : 0 ), COATS[ Math.floor( hash( i * 7 + t, 33 + side ) * COATS.length ) ], 0.95 + hash( i + t, 34 ) * 0.1 );
				if ( railed ) {

					const rail = kerbside( e0, n0, 0.55, ( t - ( tables - 1 ) / 2 ) * 2.6 );
					if ( rail && onWalk?.( rail[ 0 ], rail[ 1 ] ) ) put( 'patiorail', rail[ 0 ], rail[ 1 ], rail[ 2 ] + Math.PI / 2 );

				}

			}

			if ( any && shade && railed && spots.length < 12 ) spots.push( [ Math.round( any[ 0 ] + Math.sin( any[ 3 ] ) * 7 ), Math.round( any[ 1 ] + Math.cos( any[ 3 ] ) * 7 ), Math.round( ( any[ 3 ] + Math.PI ) * 100 ) / 100 ] );
			if ( any ) for ( const end of [ - 1, 1 ] ) {

				const spot = kerbside( e0, n0, 1.5, end * ( tables / 2 * 2.6 + 0.5 ) );
				if ( spot && onWalk?.( spot[ 0 ], spot[ 1 ] ) ) put( 'planterbox', spot[ 0 ], spot[ 1 ], spot[ 2 ] + Math.PI / 2 );

			}

		} else if ( roll > 0.72 ) {

			const spot = kerbside( e0, n0, 1.0, ( hash( i, 23 ) - 0.5 ) * 3 );
			if ( spot && onWalk?.( spot[ 0 ], spot[ 1 ] ) ) put( 'board', spot[ 0 ], spot[ 1 ], spot[ 2 ], [ 0xf4f0e6, 0x2c3238, 0xe8d8a8, 0x9fc0a8 ][ Math.floor( hash( i, 24 ) * 4 ) ] );

		}

		if ( hash( i, 25 ) < 0.07 && folk ) {

			// A busker at the kerb, playing to the sidewalk: the case open in front, people stopped.
			const spot = kerbside( e0, n0, 0.9, 6 );
			if ( ! spot || ! onWalk?.( spot[ 0 ], spot[ 1 ] ) ) continue;
			const [ e, n, alongWay, toStreet ] = spot, away = toStreet + Math.PI;
			const ax = Math.sin( away ), ay = Math.cos( away ), sx = Math.sin( alongWay ), sy = Math.cos( alongWay );
			person( e, n, away, i * 7 + 1 );
			put( 'busk', e + ax * 0.9, n + ay * 0.9, alongWay );
			count.buskers = ( count.buskers ?? 0 ) + 1;
			for ( let p = 0, crowd = 3 + Math.floor( hash( i, 26 ) * 4 ); p < crowd; p ++ ) {

				const angle = ( p / ( crowd - 1 ) - 0.5 ) * 2.3, far = 2.3 + hash( i, 30 + p ) * 0.9;
				const pe = e + ( ax * Math.cos( angle ) + sx * Math.sin( angle ) ) * far, pn = n + ( ay * Math.cos( angle ) + sy * Math.sin( angle ) ) * far;
				if ( built( pe, pn ) || roadsNear( pe, pn ) ) continue;
				person( pe, pn, Math.atan2( e - pe, n - pn ), i * 7 + 2 + p );

			}

		}

	}

	// --- the playgrounds ---------------------------------------------------------------------
	// (Where the map has them, on their soft ground: a climbing tower, and round it as much as there's room for.)
	for ( const [ p, [ x10, y10, size ] ] of ( city.playgrounds ?? [] ).entries() ) {

		const e = x10 / 10, n = y10 / 10, turn = hash( p, 61 ) * Math.PI * 2, sx = Math.sin( turn ), sy = Math.cos( turn );
		if ( built( e, n ) || roadsNear( e, n, 1 ) ) continue;
		const by = ( u, v ) => [ e + sx * u + sy * v, n + sy * u - sx * v ];
		const pad = Math.min( 1.5, Math.max( 0.55, size / 16 ) );
		put( 'softground', e, n, turn, [ 0xb5653f, 0x4f7f8f, 0x9a8a5c, 0x6f8f52 ][ Math.floor( hash( p, 62 ) * 4 ) ], pad );
		if ( ! put( 'playtower', e, n, turn, 0xffffff, pad < 0.8 ? 0.8 : 1 ) ) continue;
		count.playgrounds = ( count.playgrounds ?? 0 ) + 1;
		if ( size > 11 ) put( 'swing', ...by( - 0.5, 5.4 * pad ), turn + Math.PI / 2 );
		if ( size > 15 ) put( 'roundabout', ...by( - 4.6 * pad, - 3.8 * pad ), turn );
		if ( size > 15 ) put( 'seesaw', ...by( 4.4 * pad, - 4.2 * pad ), turn + 0.5 );
		if ( size > 20 ) put( 'sandbox', ...by( 5 * pad, 4.4 * pad ), turn );
		for ( const v of [ - 7.4, 7.4 ] ) put( 'bench', ...by( 0, v * pad ), turn + ( v < 0 ? Math.PI / 2 : - Math.PI / 2 ) );

	}

	// --- the parks ---------------------------------------------------------------------------
	const ground = city.ground;
	if ( ground?.kinds ) {

		const { columns, rows, spacing, west, north, kinds: cells } = ground;
		const green = ( ground.kinds_names ?? [ 'land', 'sea', 'green' ] ).indexOf( 'green' );
		const isGreen = ( c, r ) => c >= 0 && r >= 0 && c < columns && r < rows && cells[ r * columns + c ] === green;
		const every = Math.max( 1, Math.round( 26 / spacing ) );
		for ( let r = every; r < rows - every; r += every ) for ( let c = every; c < columns - every; c += every ) {

			if ( ! isGreen( c, r ) || ! isGreen( c + 1, r ) || ! isGreen( c - 1, r ) || ! isGreen( c, r + 1 ) || ! isGreen( c, r - 1 ) ) continue;
			const id = r * columns + c;
			const e = west + ( c + hash( id, 1 ) - 0.5 ) * spacing, n = north - ( r + hash( id, 2 ) - 0.5 ) * spacing;
			if ( roadsNear( e, n, 3 ) || built( e, n ) ) continue;
			// (Things gather by the park's edges and paths: more within reach of a street.)
			const edge = nearestRoad( e, n, 60 ) ? 1 : 0.35;
			const roll = hash( id, 3 ) / edge, turn = hash( id, 4 ) * Math.PI * 2;
			if ( roll < 0.1 ) put( indian( city.region ) || asian( city.region ) || eastern( city.region ) ? 'bench' : 'picnic', e, n, turn );
			else if ( roll < 0.2 && ! indian( city.region ) && city.region !== 'cairo' ) put( 'flowerbed', e, n, turn );
			else if ( roll < 0.32 ) {

				put( 'bench', e, n, turn );
				if ( hash( id, 5 ) < 0.6 ) put( 'bin', e + Math.cos( turn ) * 1.4, n - Math.sin( turn ) * 1.4, turn );
				if ( hash( id, 6 ) < 0.35 && folk ) person( e + Math.sin( turn + 1.57 ) * 1.2, n + Math.cos( turn + 1.57 ) * 1.2, turn - 1.57, id );

			} else if ( roll < 0.42 ) put( 'shrubs', e, n, turn, 0xffffff, 0.8 + hash( id, 7 ) * 0.6 );
			else if ( roll < 0.47 && folk ) {

				person( e, n, turn, id );
				person( e + Math.sin( turn ) * 1.1, n + Math.cos( turn ) * 1.1, turn + Math.PI, id + 1 );

			} else if ( roll < 0.5 && ! city.playgrounds && isGreen( c + every, r ) && isGreen( c - every, r ) && isGreen( c, r + every ) && isGreen( c, r - every ) ) {

				const fx = Math.sin( turn ), fy = Math.cos( turn );
				put( 'swing', e, n, turn );
				put( 'slide', e + fy * 5, n - fx * 5, turn + 0.6 );
				put( 'sandbox', e - fy * 5, n + fx * 5, turn );
				put( 'bench', e + fx * 6, n + fy * 6, turn + Math.PI / 2 );
				count.playgrounds = ( count.playgrounds ?? 0 ) + 1;

			}

		}

	}

	const squares = [];
	for ( const list of Object.values( copies ) ) list.build( group, squares, false, LIFE_TO );
	// (New York's are written its own way: 'W 46 St'. Green in North America, blue everywhere else.)
	const names = namesOf( city ) ? buildCornerNames( city, { posts: named ? corners : [], signals, perch: perchOf( city ), hex: [ 'us', 'qc' ].includes( regionOf( city.origin ) ) ? GREEN : BLUE, ...hasKerb( city ) && { written: streetNames( city ) }, isDown: ( e, n ) => !! smash?.isDown( e, n ) } ) : null;
	if ( names ) group.add( names.mesh ), count.names = names.count;
	Object.assign( count, buildStrung( city, at, group, squares, built ), buildYuletide( city, at, group, squares ), buildHungSigns( city, at, group, squares, { built } ), buildPaintedWalls( city, at, group, squares ) );
	const stairs = buildStairs( city, at, group, squares, { material, built } );
	Object.assign( count, stairs.count );
	const own = characterOf( city );
	if ( own ) {

		count.canopies = buildCanopies( canopies, group, squares, { hangs: ( e, n ) => roadsNear( e, n, 0 ) || built( e, n ) || !! skip?.( e, n ) } );
		Object.assign( count, buildTrolleyWires( own.trolley, city.roads, at, group, squares, { clear: ( e, n ) => ! built( e, n ) && ! skip?.( e, n ) && ! roadsNear( e, n, 0.2 ) } ) );

	}

	return {
		// (corners: the name signs and what's on them, for looking at.)
		group, count, spots, stood, corners,
		solid: stairs.solid ?? null,
		update( camera ) {

			for ( const cell of squares ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < ( cell.range ?? LIFE_TO ) + cell.half;
			names?.update( camera );

		},
	};

}
