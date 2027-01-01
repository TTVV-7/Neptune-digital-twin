import { BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bush, paintedMaterial } from './bushes.js';
import { footprintBox, insideRing } from './build.js';
import { Copies } from './district.js';
import { european, REGIONS } from './regions.js';
import { Steam, STEAM } from './steam.js';

// What's on the flat roofs, in 3D: air conditioners singly and in rows, big air handlers, vents and
// skylights on most; on some a roof garden (planters, planted beds, a deck with a table and a
// sunshade, now and then a row of beehives), on some rows of solar panels, on a few a wooden water
// tank on its legs. Which, and where, is picked from the building itself, so a roof is the same
// every visit. Each kind is one small model made here, instanced a square at a time and drawn only
// near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const ROOFS_TO = TOUCH ? 150 : 300;
const CELL = 120;
// (Water tanks are a skyline's: seen from further.)
const TANKS_TO = TOUCH ? 250 : 700;
const SHADES = [ 0xd9483b, 0x2f6f9f, 0xe8e4d8, 0xe0a030, 0x3a7a55, 0xf0f0ea ];
const HIVES = [ 0xf4f1e6, 0xf2dc8a, 0xbcd7e8, 0xf4f1e6, 0xcfe3c0, 0xf0c9b0 ];

// How far apart chimney pots stand (m).
const POT = 0.55;

const rand = ( i, k ) => ( Math.sin( i * 12.9898 + k * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// A part: a geometry painted one colour, moved (and turned about x) into place.
export function part( geometry, hex, x, y, z, tilt = 0 ) {

	const g = geometry.index ? geometry.toNonIndexed() : geometry;
	if ( tilt ) g.rotateX( tilt );
	g.translate( x, y, z );
	const c = new Color( hex ), colour = new Uint8Array( g.attributes.position.count * 3 );
	for ( let i = 0; i < colour.length; i += 3 ) {

		colour[ i ] = c.r * 255; colour[ i + 1 ] = c.g * 255; colour[ i + 2 ] = c.b * 255;

	}

	g.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
	g.deleteAttribute( 'uv' );
	// (Not a leaf: bushes.js.)
	g.setAttribute( 'leaf', new BufferAttribute( new Uint8Array( g.attributes.position.count * 4 ), 4, true ) );
	return g;

}

// A thing whose copies each have a colour, on its white parts only: the rest keeps its own paint (bushes.js's material reads it).
export function ownPaint( geometry ) {

	const { color, leaf } = geometry.attributes;
	for ( let i = 0; i < color.count; i ++ ) if ( Math.min( color.array[ i * 3 ], color.array[ i * 3 + 1 ], color.array[ i * 3 + 2 ] ) < 255 ) leaf.array[ i * 4 + 3 ] = 128;
	return geometry;

}

export const box = ( w, h, d, hex, x, y, z, tilt ) => part( new BoxGeometry( w, h, d ), hex, x, y + h / 2, z, tilt );
// The same with its edges rounded off, as moulded plastic and pressed steel are (108 triangles to a box's 12).
export const soft = ( w, h, d, hex, x, y, z, r = 0.04 ) => part( new RoundedBoxGeometry( w, h, d, 1, r ), hex, x, y + h / 2, z );
export const drum = ( r, h, hex, x, y, z, sides = 12 ) => part( new CylinderGeometry( r, r, h, sides ), hex, x, y + h / 2, z );

export { bush };

// The models: each stands on y = 0 with its middle over the origin, its length along z.
// (Made once: the squares past a built place's first, dress.js, use the same shapes.)
let kitMade = null;
const kit = () => kitMade ??= makeKit();
function makeKit() {

	const STEEL = 0xc9ccce, DARK = 0x2b2e31, GRILLE = 0x8d9296, WOOD = 0x8a6a45;
	return {
		ac: mergeGeometries( [
			box( 1, 0.12, 0.12, DARK, 0, 0, - 0.35 ), box( 1, 0.12, 0.12, DARK, 0, 0, 0.35 ),
			box( 1, 0.85, 1, STEEL, 0, 0.12, 0 ),
			drum( 0.38, 0.04, DARK, 0, 0.97, 0, 14 ), drum( 0.1, 0.06, GRILLE, 0, 0.98, 0, 8 ),
			box( 0.8, 0.55, 0.03, GRILLE, 0, 0.26, 0.5 ), box( 0.03, 0.55, 0.8, GRILLE, 0.5, 0.26, 0 ),
		] ),
		acBig: mergeGeometries( [
			box( 1.5, 0.15, 0.15, DARK, 0, 0, - 1 ), box( 1.5, 0.15, 0.15, DARK, 0, 0, 1 ),
			box( 1.5, 1.3, 2.8, 0xb9bdc0, 0, 0.15, 0 ),
			drum( 0.5, 0.05, DARK, 0, 1.45, - 0.7, 14 ), drum( 0.5, 0.05, DARK, 0, 1.45, 0.7, 14 ),
			box( 0.03, 0.8, 2.4, GRILLE, 0.75, 0.4, 0 ), box( 0.03, 0.8, 2.4, GRILLE, - 0.75, 0.4, 0 ),
			box( 0.6, 0.6, 0.9, 0xa9adb0, 0, 0, 1.85 ),
		] ),
		vent: mergeGeometries( [ drum( 0.17, 0.55, 0x9da1a4, 0, 0, 0, 8 ), drum( 0.32, 0.1, 0xaeb2b5, 0, 0.6, 0, 10 ), part( new ConeGeometry( 0.32, 0.16, 10 ), 0xaeb2b5, 0, 0.78, 0 ) ] ),
		skylight: mergeGeometries( [ box( 1.3, 0.3, 1.7, 0xd8d8d4, 0, 0, 0 ), box( 1.14, 0.1, 1.54, 0x7fa7bd, 0, 0.3, 0 ) ] ),
		planter: mergeGeometries( [
			box( 0.9, 0.55, 2.4, WOOD, 0, 0, 0 ), box( 0.78, 0.05, 2.28, 0x3a2c1e, 0, 0.53, 0 ),
			bush( 0.4, 0x3f7a35, 0, 0.82, - 0.75 ), bush( 0.46, 0x55913f, 0.05, 0.86, 0 ), bush( 0.38, 0x2f6a3a, - 0.04, 0.8, 0.78 ),
			bush( 0.13, 0xd96a8a, 0.25, 0.98, 0.3 ), bush( 0.12, 0xf0d060, - 0.22, 0.95, - 0.45 ),
		] ),
		bed: mergeGeometries( [
			box( 2.4, 0.22, 3.4, 0x6d6f72, 0, 0, 0 ), box( 2.2, 0.06, 3.2, 0x5a8f45, 0, 0.2, 0 ),
			bush( 0.34, 0x4c8a3c, - 0.6, 0.38, - 0.9 ), bush( 0.28, 0x6ba14e, 0.5, 0.36, - 0.2 ), bush( 0.36, 0x3f7a35, - 0.3, 0.4, 0.8 ), bush( 0.22, 0x86a84a, 0.7, 0.33, 1.1 ),
		] ),
		hive: mergeGeometries( [
			box( 0.5, 0.22, 0.6, 0x5a4a38, 0, 0, 0 ),
			box( 0.46, 0.25, 0.56, 0xffffff, 0, 0.22, 0 ), box( 0.46, 0.25, 0.56, 0xf4f4f4, 0, 0.48, 0 ), box( 0.46, 0.18, 0.56, 0xffffff, 0, 0.74, 0 ),
			box( 0.54, 0.06, 0.64, 0xb8bcc0, 0, 0.92, 0 ), box( 0.2, 0.03, 0.02, 0x2b2e31, 0, 0.24, 0.285 ),
		] ),
		solar: mergeGeometries( [
			box( 1.75, 0.05, 1.1, 0x1d2f55, 0, 0.42, 0, - 0.38 ), box( 1.65, 0.052, 0.03, 0x9fb0c8, 0, 0.42, 0, - 0.38 ),
			box( 0.06, 0.62, 0.06, 0x8d9296, - 0.7, 0, - 0.38 ), box( 0.06, 0.62, 0.06, 0x8d9296, 0.7, 0, - 0.38 ),
			box( 0.06, 0.2, 0.06, 0x8d9296, - 0.7, 0, 0.42 ), box( 0.06, 0.2, 0.06, 0x8d9296, 0.7, 0, 0.42 ),
		] ),
		tank: mergeGeometries( [
			...[ [ - 0.9, - 0.9 ], [ 0.9, - 0.9 ], [ 0.9, 0.9 ], [ - 0.9, 0.9 ] ].map( ( [ x, z ] ) => box( 0.16, 1.5, 0.16, 0x55585b, x, 0, z ) ),
			box( 2.3, 0.14, 2.3, 0x6a5a48, 0, 1.5, 0 ),
			drum( 1.25, 2.3, 0x7b5a3c, 0, 1.64, 0, 14 ), drum( 1.27, 0.08, 0x3c3e41, 0, 2.2, 0, 14 ), drum( 1.27, 0.08, 0x3c3e41, 0, 3.2, 0, 14 ),
			part( new ConeGeometry( 1.42, 0.75, 14 ), 0x4d4f52, 0, 4.31, 0 ),
		] ),
		deck: mergeGeometries( [
			box( 3.2, 0.12, 4.2, 0x9b7a52, 0, 0, 0 ),
			drum( 0.5, 0.05, 0xd8d4c8, 0, 0.82, 0, 12 ), drum( 0.05, 0.72, 0x3a3d40, 0, 0.12, 0, 6 ),
			...[ [ - 0.85, 0 ], [ 0.85, 0 ], [ 0, - 0.85 ], [ 0, 0.85 ] ].flatMap( ( [ x, z ] ) => [ box( 0.42, 0.42, 0.42, 0x3a3d40, x, 0.12, z ), box( 0.42, 0.4, 0.06, 0x3a3d40, x * 1.2, 0.54, z * 1.2 ) ] ),
			drum( 0.03, 2.2, 0xd0d0d0, 0, 0.12, 0, 6 ),
			box( 0.5, 0.5, 0.5, 0x6d6f72, - 1.2, 0.12, - 1.7 ), bush( 0.36, 0x3f7a35, - 1.2, 0.85, - 1.7 ),
		] ),
		shade: part( new ConeGeometry( 1.45, 0.5, 8 ), 0xffffff, 0, 2.45, 0 ),
		// The top of a chimney stack, by how many pots are along it: its cap, and the pots of clay, no two in a row the same height.
		...Object.fromEntries( [ 2, 3, 4, 5 ].map( n => [ `pots${ n }`, mergeGeometries( [ box( 0.8, 0.16, n * POT + 0.14, 0x8a7a68, 0, 0, 0 ), ...Array.from( { length: n }, ( _, i ) => {

			const z = ( i + 0.5 - n / 2 ) * POT, tall = [ 0.6, 0.44, 0.52, 0.64, 0.46 ][ i ];
			return [ drum( 0.115, tall, 0xb0694a, 0, 0.16, z, 6 ), drum( 0.145, 0.08, 0x9c5a3e, 0, tall + 0.06, z, 6 ) ];

		} ).flat() ] ) ] ) ),
	};

}

/**
 * @param footprints build.js's (each flat-roofed building's `roofY`, and the `units` already on it)
 */
export function buildRooftops( footprints ) {

	const group = new Group();
	group.name = 'rooftops';
	const material = paintedMaterial();
	const models = kit();
	const copies = Object.fromEntries( Object.keys( models ).map( name => [ name, new Copies( models[ name ], material, CELL ) ] ) );
	const steam = new Steam();
	const count = { roofs: 0, gardens: 0, solar: 0, tanks: 0, hives: 0, things: 0 };

	// (How many roofs in this part of the world have a water tank on them.)
	const tanks = REGIONS[ footprints.region ]?.tanks ?? 0;
	for ( const f of footprints ) {

		for ( const [ e, n, y, heading, long ] of f.pots ?? [] ) {

			const many = Math.max( 2, Math.min( 5, Math.round( long / POT ) ) );
			copies[ `pots${ many }` ].add( e, y, n, heading, 0, 1, 1, long / ( many * POT ), 0xffffff );
			// (A fire lit under one stack in six.)
			const lit = rand( e, n );
			if ( lit < 0.17 ) steam.add( e, y + 0.85, n, 0.55, lit * 5.9 );

		}

		// ( Nothing up on a grain elevator, or on another wall with no window in it. )
		if ( f.roofY == null || f.area < 70 || f.p.length < 4 || f.style === 'plain' ) continue;
		const frame = footprintBox( f.p );
		if ( ! frame || frame.halfWidth < 3.2 ) continue;
		const { middle, dir, across, halfLength, halfWidth } = frame;
		const heading = Math.atan2( dir.x, dir.y ), id = f.index, y = f.roofY, tall = f.top - f.foot;
		const taken = f.units.map( u => [ ...u ] );
		// A thing `hl` by `hw` (half along, half across) at (u, v) on the roof's own frame, if it's
		// clear of the parapet and of what's there already.
		const put = ( name, u, v, hl, hw, turn = 0, hex = 0xffffff, size = 1 ) => {

			const e = middle.x + dir.x * u + across.x * v, n = middle.y + dir.y * u + across.y * v;
			const reach = Math.max( hl, hw );
			for ( const [ a, b ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ) {

				if ( ! insideRing( f.p, e + dir.x * a * ( hl + 0.9 ) + across.x * b * ( hw + 0.9 ), n + dir.y * a * ( hl + 0.9 ) + across.y * b * ( hw + 0.9 ) ) ) return false;

			}

			if ( taken.some( t => Math.hypot( t[ 0 ] - e, t[ 1 ] - n ) < t[ 2 ] + reach * 0.85 ) ) return false;
			taken.push( [ e, n, reach * 0.85 ] );
			copies[ name ].add( e, y, n, heading + turn, 0, size, size, size, hex );
			// (Steam off half the big air handlers and one vent in eight.)
			const warm = rand( e, n );
			if ( name === 'acBig' && warm < 0.5 ) steam.add( e, y + 1.5, n, 1, warm * 2 );
			else if ( name === 'vent' && warm < 0.125 ) steam.add( e, y + 0.9, n, 0.7, warm * 8 );
			count.things ++;
			return true;

		};

		let k = 0;
		const roll = () => rand( id, 20 + k ++ );
		const somewhere = ( name, hl, hw, tries = 4, turn = 0, hex, size ) => {

			for ( let t = 0; t < tries; t ++ ) if ( put( name, ( roll() - 0.5 ) * 1.8 * halfLength, ( roll() - 0.5 ) * 1.8 * halfWidth, hl, hw, turn, hex, size ) ) return true;
			return false;

		};

		// A row of air conditioners, side by side.
		const row = () => {

			const u = ( roll() - 0.5 ) * 1.6 * halfLength, v = ( roll() - 0.5 ) * 1.6 * halfWidth, n = 1 + Math.floor( roll() * 3.4 ), turn = roll() < 0.5 ? 0 : Math.PI / 2;
			for ( let i = 0; i < n; i ++ ) if ( ! put( 'ac', turn ? u : u + i * 1.5, turn ? v + i * 1.5 : v, 0.5, 0.5, turn ) ) break;

		};

		count.roofs ++;
		if ( tanks && tall > 14 && tall < 110 && rand( id, 11 ) < tanks && somewhere( 'tank', 1.7, 1.7, 8, rand( id, 12 ) * 3, 0xffffff, 1.25 + 0.4 * rand( id, 13 ) ) ) count.tanks ++;
		const theme = rand( id, 7 );
		const plant = Math.max( 1, Math.min( 10, Math.round( f.area / 85 ) ) );
		if ( theme < 0.16 && tall < 70 && ! f.trade ) {

			// A roof garden.
			count.gardens ++;
			const beds = Math.max( 3, Math.min( 18, Math.round( f.area / 28 ) ) );
			if ( somewhere( 'deck', 2.1, 1.6, 6 ) ) {

				const spot = taken[ taken.length - 1 ];
				copies.shade.add( spot[ 0 ], y, spot[ 1 ], heading, 0, 1, 1, 1, SHADES[ Math.floor( rand( id, 8 ) * SHADES.length ) ] );

			}

			for ( let i = 0; i < beds; i ++ ) roll() < 0.3 ? somewhere( 'bed', 1.7, 1.2, 3 ) : somewhere( 'planter', 1.2, 0.45, 3, roll() < 0.5 ? 0 : Math.PI / 2 );
			if ( rand( id, 9 ) < 0.45 ) {

				const u = ( roll() - 0.5 ) * 1.5 * halfLength, v = ( roll() - 0.5 ) * 1.5 * halfWidth, n = 2 + Math.floor( roll() * 3 );
				for ( let i = 0; i < n; i ++ ) if ( put( 'hive', u + i * 0.95, v, 0.3, 0.25, Math.PI / 2, HIVES[ Math.floor( roll() * HIVES.length ) ] ) ) count.hives ++;

			}

			row();

		} else if ( theme < 0.29 ) {

			// Solar panels in rows across the roof, with a walkway round them.
			count.solar ++;
			let panels = 0;
			const across0 = halfWidth - 1.8, along0 = halfLength * ( 0.5 + rand( id, 10 ) * 0.35 );
			for ( let v = - across0; v <= across0 && panels < 48; v += 2.1 ) for ( let u = - along0; u <= along0 && panels < 48; u += 1.85 ) if ( put( 'solar', u, v, 0.875, 0.55, Math.PI / 2 ) ) panels ++;
			for ( let i = 0; i < 2; i ++ ) row();

		} else {

			if ( theme > 0.95 && ! european( footprints.region ) && tall > 9 && tall < 50 && somewhere( 'tank', 1.3, 1.3, 5 ) ) count.tanks ++;
			for ( let i = 0; i < plant; i ++ ) {

				const pick = roll();
				if ( pick < 0.5 ) row();
				else if ( pick < 0.68 && f.area > 220 ) somewhere( 'acBig', 1.6, 0.8, 3, roll() < 0.5 ? 0 : Math.PI / 2 );
				else if ( pick < 0.86 ) somewhere( 'vent', 0.3, 0.3, 3 );
				else somewhere( 'skylight', 0.85, 0.65, 3, roll() < 0.5 ? 0 : Math.PI / 2 );

			}

			for ( let i = 0; i < plant; i ++ ) somewhere( 'vent', 0.3, 0.3, 2 );
			// (Someone keeps bees up here.)
			if ( theme > 0.29 && theme < 0.33 ) for ( let i = 0, u = ( roll() - 0.5 ) * halfLength, v = ( roll() - 0.5 ) * halfWidth; i < 3; i ++ ) if ( put( 'hive', u + i * 0.95, v, 0.3, 0.25, Math.PI / 2, HIVES[ Math.floor( roll() * HIVES.length ) ] ) ) count.hives ++;

		}

	}

	const cells = [];
	for ( const list of Object.values( copies ) ) list.build( group, cells, false, list === copies.tank ? TANKS_TO : ROOFS_TO );
	steam.build( group, cells );
	count.steam = steam.sources;
	return {
		group, count,
		update( camera ) {

			for ( const cell of cells ) cell.mesh.visible = ( ! cell.steam || STEAM.amount.value > 0 ) && Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;

		},
	};

}
