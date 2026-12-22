import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bush, paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { frontMaterial, Shape } from './front-kit.js';
import { chance, frontStyles, WALK_UP } from './front-walls.js';
import { box, drum } from './rooftops.js';

// The front steps of old row houses: a flight of stone up to a door a floor above the street, between
// low walls with iron handrails on them, the little door to the garden floor under its landing, and in front of the
// house a paved yard behind an iron fence, with bins or something green in it.
//
// Two parts. The first knows nothing of New York: Steps takes a door (where it is, how high over the sidewalk,
// how wide, which way it faces) and a kind of steps, and builds them; any city can use it. The second,
// stoopParts(), goes along the fronts front-walls.js has laid out (its FRONTS says which parts of the world have
// any, and how many) and gives each house its own.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How near they're drawn (m from the camera to a square's edge), and the squares' side.
const STEPS_TO = TOUCH ? 70 : 170, YARDS_TO = TOUCH ? 45 : 95, CELL = 120;

// --- the shapes ----------------------------------------------------------------------------------
// Each as built for one size, and stretched a little to fit its door: { rise, out (from the wall), half (its half width), clear (half the way up) }.
const IRON = 0x1b1c1e, STONE = 0xe9e4dc, EDGE = 0xffffff, SHADE = 0xa39c92, DIRT = 0x8b847b;

// steps: how many; tread, landing: how deep; cheek: how thick the walls either side are, and `up` how far over the steps.
// rails: 'cast' (a rail on stout cast posts), 'bars' (a post at every step) or null; under: the door beneath.
function flight( { steps, tread = 0.28, riser = 0.165, landing = 1.05, half = 0.93, cheek = 0.25, up = 0.14, rails = 'cast', newel = true, under = true, simple = TOUCH } ) {

	const s = new Shape(), rise = steps * riser, out = landing + ( steps - 1 ) * tread, w = half - cheek, stone = 1;
	const slope = rise - riser > 0 ? ( rise - riser ) / ( out - landing ) : 0, foot = - 0.5;
	// The steps, each with a pale worn edge; the landing.
	s.face( [ [ - w, rise, landing ], [ w, rise, landing ], [ w, rise, 0 ], [ - w, rise, 0 ] ], STONE, stone );
	for ( let i = 0; i < steps; i ++ ) {

		const y = rise - ( i + 1 ) * riser, z = landing + i * tread;
		s.face( [ [ - w, i === steps - 1 ? y - 0.3 : y, z ], [ w, i === steps - 1 ? y - 0.3 : y, z ], [ w, y + riser, z ], [ - w, y + riser, z ] ], [ SHADE, STONE ], stone );
		if ( i < steps - 1 ) s.face( [ [ - w, y, z + tread ], [ w, y, z + tread ], [ w, y, z ], [ - w, y, z ] ], [ EDGE, SHADE ], stone );

	}

	for ( const k of [ - 1, 1 ] ) {

		// The wall up its side: level by the landing, then down with the steps to a post at the foot.
		const x = k * half, i = k * w, end = out + 0.02, high = rise + up, low = high - slope * ( end - landing );
		s.face( [ [ x, foot, 0 ], [ x, foot, landing ], [ x, high, landing ], [ x, high, 0 ] ], [ DIRT, STONE ], stone );
		s.face( [ [ x, foot, landing ], [ x, foot, end ], [ x, low, end ], [ x, high, landing ] ], [ DIRT, STONE ], stone );
		s.face( [ [ i, rise - 0.02, 0 ], [ i, rise - 0.02, landing ], [ i, high, landing ], [ i, high, 0 ] ], SHADE, stone );
		s.face( [ [ i, high - riser - up - 0.05, landing ], [ i, low - riser - up - 0.05, end ], [ i, low, end ], [ i, high, landing ] ], SHADE, stone );
		if ( ! newel ) s.face( [ [ i, foot, end ], [ x, foot, end ], [ x, low, end ], [ i, low, end ] ], [ DIRT, STONE ], stone );
		// Its coping, a little wider than the wall.
		const a = Math.min( x, i ) - 0.035, b = Math.max( x, i ) + 0.035, t = 0.075;
		s.face( [ [ a, high + t, landing ], [ b, high + t, landing ], [ b, high + t, 0 ], [ a, high + t, 0 ] ], EDGE, stone );
		s.face( [ [ a, low + t, end ], [ b, low + t, end ], [ b, high + t, landing ], [ a, high + t, landing ] ], EDGE, stone );
		for ( const e of [ a, b ] ) {

			s.face( [ [ e, high, 0 ], [ e, high, landing ], [ e, high + t, landing ], [ e, high + t, 0 ] ], EDGE, stone );
			s.face( [ [ e, high, landing ], [ e, low, end ], [ e, low + t, end ], [ e, high + t, landing ] ], EDGE, stone );

		}
		const post = low + 0.62;
		if ( newel ) {

			const m = ( x + i ) / 2, n = cheek / 2 + 0.05, z0 = end - 0.06, z1 = z0 + n * 2;
			s.block( m - n, m + n, foot, post, z0, z1, STONE, { sides: 'lrfn', stone, foot: DIRT } );
			s.block( m - n - 0.05, m + n + 0.05, post, post + 0.09, z0 - 0.05, z1 + 0.05, EDGE, { sides: 'lrfntb', stone } );
			if ( ! simple ) { const q = post + 0.09, zm = ( z0 + z1 ) / 2; for ( const [ p, r ] of [ [ [ m - n, z1 ], [ m + n, z1 ] ], [ [ m + n, z1 ], [ m + n, z0 ] ], [ [ m + n, z0 ], [ m - n, z0 ] ], [ [ m - n, z0 ], [ m - n, z1 ] ] ] ) s.face( [ [ p[ 0 ], q, p[ 1 ] ], [ r[ 0 ], q, r[ 1 ] ], [ m, q + 0.13, zm ] ], EDGE, stone ); }

		}
		if ( rails ) {

			// An iron handrail on posts let into the coping, or a bar to a step.
			const m = ( x + i ) / 2, r = 0.82, top = z => ( z <= landing ? high : high - slope * ( z - landing ) ) + t, last = newel ? end - 0.02 : end - 0.05;
			s.bar( [ m, top( 0 ) + r, 0.03 ], [ m, top( 0 ) + r, landing + 0.05 ], 0.06, 0.05, IRON );
			s.bar( [ m, top( 0 ) + r, landing + 0.05 ], [ m, newel ? post + 0.03 : top( last ) + r, last ], 0.06, 0.05, IRON );
			if ( ! newel ) s.turned( m, last, [ [ 0.05, foot ], [ 0.05, top( last ) + r + 0.05 ], [ 0.085, top( last ) + r + 0.12 ], [ 0, top( last ) + r + 0.21 ] ], IRON, { sides: 5 } );
			const span = last - 0.06, count = rails === 'cast' ? ( simple ? 2 : 4 ) : simple ? 4 : Math.max( 4, Math.round( span / 0.17 ) );
			for ( let j = 0; j < count; j ++ ) {

				const z = 0.08 + span * ( j + ( rails === 'cast' ? 0.15 : 0 ) ) / count, y = top( z ), h = z <= landing ? r : newel ? Math.max( 0.1, ( top( landing ) + r + ( post + 0.03 - top( landing ) - r ) * ( z - landing ) / ( last - landing ) ) - y ) : r;
				if ( rails === 'cast' && ! simple ) s.turned( m, z, [ [ 0.05, y ], [ 0.02, y + h * 0.22 ], [ 0.055, y + h * 0.5 ], [ 0.02, y + h * 0.78 ], [ 0.045, y + h ] ], IRON, { sides: 4 } );
				else s.bar( [ m, y, z ], [ m, y + h, z ], 0.03, 0.03, IRON );

			}
			if ( rails === 'bars' && ! simple ) { s.bar( [ m, top( 0 ) + 0.1, 0.03 ], [ m, top( 0 ) + 0.1, landing ], 0.03, 0.03, IRON ); s.bar( [ m, top( 0 ) + 0.1, landing ], [ m, top( last ) + 0.1, last ], 0.03, 0.03, IRON ); }

		}

	}

	if ( under && rise > 1 ) {

		// The way in to the garden floor, under the landing: an arch in its left side with an iron gate.
		const x = - half - 0.012, z0 = 0.14, z1 = landing - 0.08, top = rise - 0.3, m = ( z0 + z1 ) / 2, h = ( z1 - z0 ) / 2, arch = [];
		for ( let j = 0; j <= 5; j ++ ) arch.push( [ x, top + Math.sin( j / 5 * Math.PI ) * 0.2, m - Math.cos( j / 5 * Math.PI ) * h ] );
		s.face( [ [ x, foot, z0 ], [ x, foot, z1 ], ...arch.reverse() ], 0x141210 );
		if ( ! simple ) for ( let j = 0; j < 5; j ++ ) { const z = z0 + ( z1 - z0 ) * ( j + 0.5 ) / 5; s.bar( [ x - 0.02, foot, z ], [ x - 0.02, top + 0.12, z ], 0.02, 0.02, 0x34363a ); }

	}
	return { shape: s.geometry(), rise, out, half, clear: w };

}

// The kinds of steps there are, for whoever asks for them by name.
let kinds = null;
export const stepKinds = () => kinds ??= {
	// Eight steps or so between solid stone walls, a carved post at the foot of each; or with a slim curb and
	// a bar to every step; and three or four, for a door hardly off the street.
	brownstone: flight( { steps: 8 } ),
	ironwork: flight( { steps: 8, cheek: 0.17, up: 0.06, rails: 'bars', newel: false } ),
	few: flight( { steps: 3, landing: 0.95, cheek: 0.15, up: 0.05, rails: 'bars', newel: false, under: false, half: 0.85 } ),
};

/** Steps up to doors, anywhere: add() each, then build() them all. */
export class Steps {

	/** @param cell the side of the squares they're drawn by; range how near (m) */
	constructor( { cell = CELL, range = STEPS_TO } = {} ) {

		this.range = range;
		this.copies = Object.fromEntries( Object.entries( stepKinds() ).map( ( [ name, { shape } ] ) => [ name, new Copies( shape, frontMaterial(), cell ) ] ) );
		// What a car runs into: [ east, north, heading, half its width, how far out, how high, how far the landing goes ].
		this.solid = [];

	}

	/**
	 * @param door { e, n (the middle of its sill, on the wall), y (how high the sidewalk is at the steps' foot), heading (which way it faces: from north,
	 *   clockwise), rise (the sill over the sidewalk, m), wide (the way up, m), out (how far the steps may come), kind (stepKinds()'), hex (the stone's
	 *   colour), left: whether the side you look at is the left one (its garden door's there) }
	 */
	add( { e, n, y, heading, rise, wide = 1.36, out = null, kind = 'brownstone', hex = 0xb0a99e, left = true } ) {

		const made = stepKinds()[ kind ], far = out ?? made.out, across = wide / 2 / made.clear;
		this.copies[ kind ].add( e, y, n, heading, 0, left ? across : - across, rise / made.rise, far / made.out, hex );
		this.solid.push( [ e, n, heading, made.half * across, far, y, y + rise ] );

	}

	* building( group, cells ) { for ( const copies of Object.values( this.copies ) ) yield* copies.building( group, cells, ! TOUCH, this.range ); }

}

// --- in front of a house -------------------------------------------------------------------------------
const PANEL = 1.1;
let yardKit = null;
function yardShapes() {

	if ( yardKit ) return yardKit;
	// A length of iron fence on a low stone curb.
	const fence = new Shape(), h = PANEL / 2;
	fence.block( - h, h, - 0.3, 0.13, - 0.08, 0.08, 0x9b968d, { sides: 'nft', stone: 1 } );
	for ( const y of [ 0.26, 0.92 ] ) fence.bar( [ - h, y, 0 ], [ h, y, 0 ], 0.035, 0.03, 0xffffff );
	const bars = TOUCH ? 4 : 8;
	for ( let i = 0; i < bars; i ++ ) {

		const x = - h + PANEL * ( i + 0.5 ) / bars, top = i % 4 === 1 ? 1.12 : 1.04, w = i % 4 === 1 ? 0.022 : 0.013;
		fence.face( [ [ x - w, 0.13, 0 ], [ x + w, 0.13, 0 ], [ x + w * 0.6, top, 0 ], [ x - w * 0.6, top, 0 ] ], 0xffffff );
		if ( ! TOUCH ) fence.face( [ [ x, 0.13, - w ], [ x, 0.13, w ], [ x, top, w * 0.6 ], [ x, top, - w * 0.6 ] ], 0xe0e0e0 );

	}

	// Three trash cans, lids on.
	const cans = new Shape();
	for ( const [ x, z, r, tall, hex ] of [ [ - 0.62, 0, 0.27, 0.72, 0x3e4245 ], [ 0, 0.05, 0.27, 0.74, 0x2c4a63 ], [ 0.6, - 0.03, 0.26, 0.68, 0x26282a ] ] ) {

		cans.turned( x, z, [ [ r * 0.82, 0 ], [ r, tall ], [ r * 1.1, tall + 0.02 ], [ r * 1.06, tall + 0.08 ], [ 0, tall + 0.14 ] ], hex, { sides: TOUCH ? 6 : 9 } );

	}

	return yardKit = {
		fence: fence.geometry(), cans: cans.geometry(),
		// A tub and a box with something growing in them.
		tub: mergeGeometries( [ drum( 0.27, 0.42, 0x8a5a41, 0, 0, 0, 9 ), drum( 0.3, 0.06, 0x9a6a50, 0, 0.4, 0, 9 ), bush( 0.4, 0x4f7d3a, 0, 0.72, 0 ), bush( 0.12, 0xe07a94, 0.2, 0.9, 0.18 ), bush( 0.1, 0xf2ead8, - 0.2, 0.86, 0.14 ) ] ),
		shrub: mergeGeometries( [ box( 1.7, 0.28, 0.75, 0x6f675d, 0, 0, 0 ), bush( 0.46, 0x3f6a34, - 0.45, 0.56, 0 ), bush( 0.56, 0x4b7a3b, 0.12, 0.66, - 0.03 ), bush( 0.4, 0x5d8a45, 0.6, 0.5, 0.03 ) ] ),
	};

}

const FENCES = [ 0x17181a, 0x17181a, 0x1d211e, 0x202326, 0x24201d ];

/**
 * The steps and front yards of a square's houses, a part at a time (slices.js).
 * @param footprints build.js's, each with its `front` (front-walls.js)
 * @param at( e, n ) the ground's height
 * @param opts clear( e, n, margin ) whether a street's there; built( e, n, but, margin ) another building
 */
export function* stoopParts( footprints, at, { road = () => false, built = () => false, group, cells } ) {

	const steps = new Steps(), kit = yardShapes(), count = { stoops: 0, few: 0, yards: 0 };
	const fence = new Copies( kit.fence, frontMaterial(), CELL ), cans = new Copies( kit.cans, frontMaterial(), CELL ), tub = new Copies( kit.tub, paintedMaterial(), CELL ), shrub = new Copies( kit.shrub, paintedMaterial(), CELL );
	fence.smash = 'railing'; cans.smash = 'bin'; tub.smash = 'tub'; shrub.smash = 'planterbox';
	// Where each yard is: [ east, north, heading, across, out ] from the middle of its wall.
	const yards = [];
	let k = 0;
	for ( const f of footprints ) {

		const door = f.front?.door;
		if ( ! door ) continue;
		if ( ++ k % 60 === 0 ) yield;
		const { e, n, heading } = door, ox = Math.sin( heading ), oy = Math.cos( heading ), rx = - oy, ry = ox;
		const luck = i => chance( e, n, 20 + i ), foot = Math.max( at( e + ox * door.out, n + oy * door.out ), at( e + ox * door.out * 0.5, n + oy * door.out * 0.5 ) ) + WALK_UP;
		const rise = door.sill - foot, left = door.left >= door.right;
		// (Seen from the street, right is + along r.)
		let out = 0;
		if ( rise > 0.24 && ! road( e + ox * ( door.out + 0.4 ), n + oy * ( door.out + 0.4 ), 1 ) ) {

			const high = rise > 0.95;
			const wide = Math.min( 1.55, Math.max( 1.05, door.wide + 0.1 ), Math.max( 0.9, ( door.side - 0.24 ) * 2 ) );
			out = Math.max( 1.1, door.out );
			steps.add( { e, n, y: foot, heading, rise, wide, out, kind: high ? luck( 1 ) < 0.68 ? 'brownstone' : 'ironwork' : 'few', hex: stoneOf( f, luck( 2 ) ), left } );
			count[ high ? 'stoops' : 'few' ] ++;

		} else if ( rise > 0.1 ) steps.add( { e, n, y: foot, heading, rise, wide: door.wide + 0.3, out: 0.5, kind: 'few', hex: stoneOf( f, luck( 2 ) ), left } );
		// The yard: as wide as the house, out to the steps' foot or as far as leaves the sidewalk clear.
		const walk = door.gap - 2.35, deep = Math.min( walk, Math.max( out + 0.1, 1.7 ) );
		if ( deep < 1.1 || out && deep < out * 0.5 || luck( 3 ) > ( out > 2 ? 0.9 : 0.55 ) ) continue;
		count.yards ++;
		const spot = ( x, z ) => [ e + rx * x + ox * z, n + ry * x + oy * z ], free = ( x, z, m = 0.35 ) => { const [ a, b ] = spot( x, z ); return ! road( a, b, 2.2 ) && ! built( a, b, null, 0 ) && ! ( m && built( a, b, f, 0 ) ); };
		const wide = out ? 1.0 * ( steps.solid[ steps.solid.length - 1 ]?.[ 3 ] ?? 0.9 ) : door.wide / 2 + 0.25, iron = FENCES[ Math.floor( luck( 4 ) * FENCES.length ) ];
		// (Along the front in lengths, from the steps to each side of the house.)
		for ( const [ from, to ] of [ [ - door.left + 0.05, - wide - 0.04 ], [ wide + 0.04, door.right - 0.05 ] ] ) {

			// (Its gate, by the steps, stands open or shut.)
			const gate = to < 0 && to - from > 2.4 && luck( 5 ) < 0.6 ? 0.85 : 0, long = to - from - gate;
			if ( long < 0.4 ) continue;
			const lengths = Math.max( 1, Math.round( long / PANEL ) );
			for ( let j = 0; j < lengths; j ++ ) {

				const x = from + long * ( j + 0.5 ) / lengths;
				if ( ! free( x, deep ) ) continue;
				const [ a, b ] = spot( x, deep );
				fence.add( a, at( a, b ) + WALK_UP, b, heading, 0, long / lengths / PANEL, 1, 1, iron );

			}

		}

		// Down the side between it and the next house.
		if ( ! TOUCH && luck( 6 ) < 0.7 ) for ( let j = 0, lengths = Math.round( ( deep - 0.2 ) / PANEL ); j < lengths; j ++ ) {

			const z = 0.15 + ( deep - 0.2 ) * ( j + 0.5 ) / lengths, x = - door.left + 0.03;
			if ( ! free( x, z ) ) continue;
			const [ a, b ] = spot( x, z );
			fence.add( a, at( a, b ) + WALK_UP, b, heading + Math.PI / 2, 0, ( deep - 0.2 ) / lengths / PANEL, 1, 1, iron );

		}

		// Something in it: the cans by the wall, a tub or a bed of green behind the fence.
		const room = door.left - wide;
		const put = ( copies, x, z, size, hex = 0xffffff ) => { if ( ! free( x, z ) ) return; const [ a, b ] = spot( x, z ); copies.add( a, at( a, b ) + WALK_UP, b, heading, 0, size, size, size, hex ); };
		if ( room > 2.1 && deep > 1.3 ) {

			if ( luck( 7 ) < 0.42 ) put( cans, - wide - room * ( 0.35 + 0.3 * luck( 8 ) ), 0.45, 1 );
			if ( luck( 9 ) < 0.5 ) put( shrub, - wide - room * 0.55, deep - 0.55, 0.8 + 0.25 * luck( 10 ) );
			else if ( luck( 9 ) < 0.75 ) put( tub, - wide - 0.5, deep - 0.5, 0.8 + 0.4 * luck( 10 ) );

		}
		yards.push( [ e, n, heading, door.left, door.right, deep ] );

	}

	yield* steps.building( group, cells );
	for ( const [ copies, shadow ] of [ [ fence, false ], [ cans, false ], [ tub, false ], [ shrub, false ] ] ) yield* copies.building( group, cells, shadow, YARDS_TO );
	return { solid: steps.solid, yards, count };

}

// The stone's colour: the house's own where that's brown stone; brick has steps of brownstone or grey.
function stoneOf( f, luck ) {

	const { style, hue } = f.front, r = hue >> 16, g = hue >> 8 & 255, b = hue & 255;
	if ( style === 'brownstone' ) return hue;
	return luck < 0.5 ? 0x7d5a49 : luck < 0.8 ? 0x9a948a : ( r * 0.8 << 16 ) | ( g * 0.8 << 8 ) | b * 0.8;

}

// (Whether a part of the world has any: main.js and dress.js ask through street-fronts.js.)
export const hasStoops = region => frontStyles( region ).size > 0;
