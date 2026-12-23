import { FrontCopies, knockable, Shape } from './front-kit.js';
import { chance, WALK_UP } from './front-walls.js';

// The front steps of old row houses: a flight of stone up to a door a floor above the street, between
// low walls with iron handrails on them, the little door to the garden floor under its landing, and in front of the
// house a paved yard behind an iron fence, with bins or something green in it.
//
// Two parts. The first knows nothing of New York: Steps takes a door (where it is, how high over the sidewalk,
// how wide, which way it faces) and a kind of steps, and builds them; any city can use it. The second,
// stoopParts(), goes along the fronts front-walls.js has laid out (its FRONTS says which parts of the world have
// any, and how many) and gives each house its own.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How far off they're drawn (m), and how near the full shape is.
const STEPS_TO = TOUCH ? 85 : 170, STEPS_NEAR = TOUCH ? 16 : 50, FEW_TO = TOUCH ? 55 : 110, YARDS_TO = TOUCH ? 45 : 95, THINGS_TO = TOUCH ? 32 : 55;

// --- the shapes ----------------------------------------------------------------------------------
// Each as built for one size, and stretched a little to fit its door: { rise, out (from the wall), half (its half width), clear (half the way up) }.
const IRON = 0x1b1c1e, STONE = 0xe9e4dc, SOFT = 0xcfc8be, EDGE = 0xffffff, SHADE = 0xa39c92, DIRT = 0x8b847b;

// steps: how many; landing: how deep the top one is; cheek: how thick the walls either side are, and `up` how far over the steps.
// Two sorts in one: 0 has a stout post at the foot of each wall and a rail on cast ones; 1 slim iron, a bar to every step.
// plain: as it's drawn far off.
function flight( { steps, tread = 0.28, riser = 0.165, landing = 1.05, half = 0.93, cheek = 0.24, up = 0.12, under = true, sorts = [ 0, 1 ], plain = false } ) {

	const s = new Shape(), rise = steps * riser, out = landing + ( steps - 1 ) * tread, w = half - cheek, stone = 1, simple = plain || TOUCH;
	const slope = ( rise - riser ) / ( out - landing ), foot = - 0.5;
	// The steps, each with a pale worn edge; the landing.
	s.face( [ [ - w, rise, landing ], [ w, rise, landing ], [ w, rise, 0 ], [ - w, rise, 0 ] ], STONE, stone );
	for ( let i = 0; i < steps; i ++ ) {

		const y = rise - ( i + 1 ) * riser, z = landing + i * tread;
		s.face( [ [ - w, i === steps - 1 ? y - 0.3 : y, z ], [ w, i === steps - 1 ? y - 0.3 : y, z ], [ w, y + riser, z ], [ - w, y + riser, z ] ], [ SHADE, SOFT ], stone );
		if ( i < steps - 1 ) s.face( [ [ - w, y, z + tread ], [ w, y, z + tread ], [ w, y, z ], [ - w, y, z ] ], [ EDGE, SHADE ], stone );

	}

	for ( const k of [ - 1, 1 ] ) {

		// The wall up its side: level by the landing, then down with the steps.
		const x = k * half, i = k * w, m = ( x + i ) / 2, end = out + 0.02, high = rise + up, low = high - slope * ( end - landing ), t = 0.075;
		s.only().own = false;
		s.face( [ [ x, foot, 0 ], [ x, foot, landing ], [ x, high, landing ], [ x, high, 0 ] ], [ DIRT, STONE ], stone );
		s.face( [ [ x, foot, landing ], [ x, foot, end ], [ x, low, end ], [ x, high, landing ] ], [ DIRT, STONE ], stone );
		s.face( [ [ i, foot, end ], [ x, foot, end ], [ x, low, end ], [ i, low, end ] ], [ DIRT, STONE ], stone );
		// Its coping, a little wider than the wall.
		const a = Math.min( x, i ) - 0.035, b = Math.max( x, i ) + 0.035;
		s.face( [ [ a, high + t, landing ], [ b, high + t, landing ], [ b, high + t, 0 ], [ a, high + t, 0 ] ], EDGE, stone );
		s.face( [ [ a, low + t, end ], [ b, low + t, end ], [ b, high + t, landing ], [ a, high + t, landing ] ], EDGE, stone );
		if ( ! plain ) {

			s.face( [ [ i, rise - 0.02, 0 ], [ i, rise - 0.02, landing ], [ i, high, landing ], [ i, high, 0 ] ], SHADE, stone );
			s.face( [ [ i, high - riser - up - 0.05, landing ], [ i, low - riser - up - 0.05, end ], [ i, low, end ], [ i, high, landing ] ], SHADE, stone );
			for ( const e of [ a, b ] ) {

				s.face( [ [ e, high - 0.01, 0 ], [ e, high - 0.01, landing ], [ e, high + t, landing ], [ e, high + t, 0 ] ], SOFT, stone );
				s.face( [ [ e, high - 0.01, landing ], [ e, low - 0.01, end ], [ e, low + t, end ], [ e, high + t, landing ] ], SOFT, stone );

			}

		}
		const top = z => ( z <= landing ? high : high - slope * ( z - landing ) ) + t, r = 0.8;
		// (Iron's its own colour, whatever the stone's.)
		const rail = ( last, y, size ) => { s.own = true; s.angle( [ m, top( 0 ) + r, 0.03 ], [ m, top( 0 ) + r, landing + 0.05 ], size, size, IRON ); s.angle( [ m, top( 0 ) + r, landing + 0.05 ], [ m, y, last ], size, size, IRON ); };
		if ( sorts.includes( 0 ) ) {

			// The post at its foot, capped; an iron rail coming down onto it, on cast posts.
			s.only( ...sorts.length > 1 ? [ 0 ] : [] );
			s.own = false;
			const n = cheek / 2 + 0.03, z0 = end - 0.06, z1 = z0 + n * 2, post = low + 0.38, zm = ( z0 + z1 ) / 2, q = post + 0.075;
			s.block( m - n, m + n, foot, post, z0, z1, STONE, { sides: 'lrfn', stone, foot: DIRT } );
			s.block( m - n - 0.04, m + n + 0.04, post, q, z0 - 0.04, z1 + 0.04, EDGE, { sides: plain ? 'ft' : 'lrfnt', stone } );
			if ( ! simple ) for ( const [ p, g ] of [ [ [ m - n, z1 ], [ m + n, z1 ] ], [ [ m + n, z1 ], [ m + n, z0 ] ], [ [ m + n, z0 ], [ m - n, z0 ] ], [ [ m - n, z0 ], [ m - n, z1 ] ] ] ) s.face( [ [ p[ 0 ], q, p[ 1 ] ], [ g[ 0 ], q, g[ 1 ] ], [ m, q + 0.09, zm ] ], EDGE, stone );
			const last = z0 - 0.02, y1 = q + 0.3;
			rail( last, y1, 0.065 );
			s.angle( [ m, q, zm ], [ m, y1 + 0.02, zm ], 0.045, 0.045, IRON );
			s.angle( [ m, y1, last ], [ m, y1, zm + 0.02 ], 0.065, 0.065, IRON );
			const over = z => z <= landing ? top( 0 ) + r : top( 0 ) + r + ( y1 - top( 0 ) - r ) * ( z - landing - 0.05 ) / ( last - landing - 0.05 );
			// (Two flat castings crossed, waisted: a turned one would be thirty triangles more.)
			const count = plain ? 0 : simple ? 2 : 4;
			for ( let j = 0; j < count; j ++ ) {

				const z = 0.12 + ( last - 0.5 ) * j / ( count - 1 ), y = top( z ), h = over( z ) - y;
				const line = simple ? [ [ 0.022, 0 ], [ 0.022, 1 ] ] : [ [ 0.05, 0 ], [ 0.016, 0.22 ], [ 0.055, 0.5 ], [ 0.016, 0.78 ], [ 0.05, 1 ] ];
				for ( let l = 0; l + 1 < line.length; l ++ ) {

					const [ w0, v0 ] = line[ l ], [ w1, v1 ] = line[ l + 1 ];
					s.face( [ [ m, y + h * v0, z + w0 ], [ m, y + h * v0, z - w0 ], [ m, y + h * v1, z - w1 ], [ m, y + h * v1, z + w1 ] ], IRON );
					if ( ! simple ) s.face( [ [ m - w0, y + h * v0, z ], [ m + w0, y + h * v0, z ], [ m + w1, y + h * v1, z ], [ m - w1, y + h * v1, z ] ], IRON );

				}

			}

		}
		if ( sorts.includes( 1 ) ) {

			s.only( ...sorts.length > 1 ? [ 1 ] : [] );
			const last = end - 0.05, y1 = top( last ) + r;
			rail( last, y1, 0.05 );
			s.angle( [ m, foot + 0.5, last ], [ m, y1 + 0.08, last ], 0.075, 0.075, IRON );
			if ( ! plain ) {

				s.turned( m, last, [ [ 0.001, y1 + 0.04 ], [ 0.07, y1 + 0.12 ], [ 0.001, y1 + 0.21 ] ], IRON, { sides: 4 } );
				if ( ! simple ) { s.angle( [ m, top( 0 ) + 0.1, 0.03 ], [ m, top( 0 ) + 0.1, landing ], 0.03, 0.03, IRON ); s.angle( [ m, top( 0 ) + 0.1, landing ], [ m, top( last ) + 0.1, last ], 0.03, 0.03, IRON ); }
				const count = simple ? 5 : Math.max( 5, Math.round( last / 0.2 ) );
				for ( let j = 0; j < count; j ++ ) { const z = 0.05 + ( last - 0.05 ) * j / count, y = top( z ); s.face( [ [ m, y, z + 0.013 ], [ m, y, z - 0.013 ], [ m, y + r, z - 0.013 ], [ m, y + r, z + 0.013 ] ], IRON ); }

			}

		}

	}

	s.only().own = true;
	if ( under ) {

		// The way in to the garden floor, under the landing: an arch in its left side with an iron gate.
		const x = - half - 0.012, z0 = 0.14, z1 = landing - 0.08, top = rise - 0.3, m = ( z0 + z1 ) / 2, h = ( z1 - z0 ) / 2, arch = [], bends = plain ? 2 : 5;
		for ( let j = 0; j <= bends; j ++ ) arch.push( [ x, top + Math.sin( j / bends * Math.PI ) * 0.2, m - Math.cos( j / bends * Math.PI ) * h ] );
		s.face( [ [ x, foot, z0 ], [ x, foot, z1 ], ...arch.reverse() ], 0x141210 );
		if ( ! simple ) for ( let j = 0; j < 5; j ++ ) { const z = z0 + ( z1 - z0 ) * ( j + 0.5 ) / 5; s.face( [ [ x - 0.02, foot, z - 0.012 ], [ x - 0.02, foot, z + 0.012 ], [ x - 0.02, top + 0.12, z + 0.012 ], [ x - 0.02, top + 0.12, z - 0.012 ] ], 0x3a3c40 ); }

	}
	return { shape: s.geometry(), rise, out, half, clear: w };

}

// Both ways of drawing one.
const both = given => ( { ...flight( given ), plain: flight( { ...given, plain: true } ).shape } );

// The kinds of steps there are, for whoever asks for them by name: [ which shape, which sort of it ].
export const KINDS = { brownstone: [ 'high', 0 ], ironwork: [ 'high', 1 ], few: [ 'few', 0 ] };
let shapes = null;
export const stepShapes = () => shapes ??= {
	// Eight steps or so, up to a parlour floor; and three or four, for a door hardly off the street.
	high: both( { steps: 8 } ),
	few: both( { steps: 3, landing: 0.95, cheek: 0.15, up: 0.05, under: false, half: 0.85, sorts: [ 1 ] } ),
};

/** Steps up to doors, anywhere: add() each, then building() them all (slices.js), and showCells() what it adds to `cells` as the view moves. */
export class Steps {

	/** @param range how far off they're drawn (m); near how near in full */
	constructor( { range = STEPS_TO, near = STEPS_NEAR } = {} ) {

		this.range = range;
		// (Two or three steps are little enough to have one shape for near and far, and be gone sooner.)
		this.copies = Object.fromEntries( Object.entries( stepShapes() ).map( ( [ name, { shape, plain } ] ) => [ name, new FrontCopies( shape, { plain: name === 'few' ? null : plain, near } ) ] ) );
		// What a car runs into: [ east, north, heading, half its width, how far out, its foot, its top ].
		this.solid = [];

	}

	/**
	 * @param door { e, n (the middle of its sill, on the wall), y (how high the sidewalk is at the steps' foot), heading (which way it faces: from north,
	 *   clockwise), rise (the sill over the sidewalk, m), wide (the way up, m), out (how far the steps come, m), kind (KINDS'), hex (the stone's
	 *   colour), left: whether the garden door under them is on the left as you look at the house }
	 */
	add( { e, n, y, heading, rise, wide = 1.36, out = null, kind = 'brownstone', hex = 0xb0a99e, left = true } ) {

		const [ name, sort ] = KINDS[ kind ], made = stepShapes()[ name ], far = out ?? made.out, across = wide / 2 / made.clear;
		this.copies[ name ].add( e, y, n, heading, 0, left ? across : - across, rise / made.rise, far / made.out, hex, sort );
		this.solid.push( [ e, n, heading, made.half * across, far, y, y + rise ] );

	}

	* building( group, cells ) { for ( const [ name, copies ] of Object.entries( this.copies ) ) yield* copies.building( group, cells, TOUCH ? false : 'near', name === 'few' ? Math.min( FEW_TO, this.range ) : this.range ); }

}

// --- in front of a house -------------------------------------------------------------------------------
const PANEL = 1.1;
let yardKit = null;
function yardShapes() {

	if ( yardKit ) return yardKit;
	const h = PANEL / 2, WHITE = 0xffffff;
	// A length of iron fence on a low stone curb.
	const fenceOf = ( bars, plain ) => {

		const s = new Shape();
		s.own = true;
		s.block( - h, h, - 0.3, 0.13, - 0.08, 0.08, 0x9b968d, { sides: plain ? 'ft' : 'nft', stone: 1 } );
		s.own = false;
		for ( const y of plain ? [ 0.92 ] : [ 0.26, 0.92 ] ) s.angle( [ - h, y, 0 ], [ h, y, 0 ], 0.035, 0.035, WHITE );
		for ( let i = 0; i < bars; i ++ ) {

			const tall = i % 4 === 1, x = - h + PANEL * ( i + 0.5 ) / bars, top = tall ? 1.12 : 1.04, w = plain ? 0.018 : tall ? 0.02 : 0.013;
			s.face( [ [ x - w, 0.13, 0 ], [ x + w, 0.13, 0 ], [ x + w, top - 0.07, 0 ], [ x, top, 0 ], [ x - w, top - 0.07, 0 ] ], WHITE );
			if ( tall && ! plain ) s.face( [ [ x, 0.13, - w ], [ x, 0.13, w ], [ x, top, w ], [ x, top, - w ] ], WHITE );

		}
		return s;

	};
	// What stands in the yard, a shape each: three trash cans, lids on; a big pot of hostas; a stone box with a bush and flowers in it.
	const things = [
		s => { for ( const [ x, z, r, tall, hex ] of [ [ - 0.62, 0, 0.27, 0.72, 0x4a4e51 ], [ 0, 0.05, 0.27, 0.74, 0x35567a ], [ 0.6, - 0.03, 0.26, 0.68, 0x2c2e30 ] ] ) s.turned( x, z, [ [ r * 0.82, 0 ], [ r, tall ], [ r * 1.1, tall + 0.02 ], [ r * 1.04, tall + 0.09 ], [ 0, tall + 0.15 ] ], hex, { sides: TOUCH ? 5 : 8 } ); },
		s => { s.turned( 0, 0, [ [ 0.2, 0 ], [ 0.3, 0.36 ], [ 0.34, 0.38 ], [ 0.34, 0.46 ], [ 0.02, 0.44 ] ], 0x9a5f43, { sides: TOUCH ? 6 : 9, stone: 0.6 } ).leaves( 0, 0.42, 0, 0.3, 0.34, 0.26, TOUCH ? 10 : 26, [ 0x4f7d3a, 0x5d8a45, 0x3f6a34, 0x7a9a4e ], 3 ); },
		s => { s.block( - 0.8, 0.8, 0, 0.34, - 0.34, 0.34, 0xa39b8f, { sides: 'lrnf', stone: 1, foot: DIRT } ).face( [ [ - 0.8, 0.3, 0.34 ], [ 0.8, 0.3, 0.34 ], [ 0.8, 0.3, - 0.34 ], [ - 0.8, 0.3, - 0.34 ] ], 0x3a2f27 );
			s.leaves( - 0.36, 0.34, 0, 0.36, 0.62, 0.2, TOUCH ? 12 : 34, [ 0x3f6a34, 0x355c2d, 0x4b7a3b ], 5 ).leaves( 0.4, 0.3, 0.04, 0.32, 0.26, 0.17, TOUCH ? 8 : 22, [ 0x5d8a45, 0xd98aa0, 0xe9e0ea, 0x6d9a4a, 0xc9627e ], 8 ); },
	];
	const all = new Shape();
	things.forEach( ( make, i ) => make( all.only( i ) ) );
	return yardKit = { fence: fenceOf( TOUCH ? 4 : 8, false ).geometry(), far: fenceOf( 4, true ).geometry(), things: all.geometry(), each: things.map( make => { const s = new Shape(); make( s ); return s.geometry(); } ) };

}
const CANS = 0, POT = 1, BOX = 2, KNOCKED = [ 'cans', 'tub', 'planterbox' ];

const FENCES = [ 0x17181a, 0x17181a, 0x1d211e, 0x202326, 0x24201d ];

/**
 * The steps and front yards of a square's houses, a part at a time (slices.js).
 * @param footprints build.js's, each with its `front` (front-walls.js)
 * @param at( e, n ) the ground's height
 * @param opts road( e, n, margin ) whether a street's there; built( e, n, but, margin ) another building; taken( e, n, margin ) a shop
 */
export function* stoopParts( footprints, at, { road = () => false, built = () => false, taken = () => false, group, cells } ) {

	const steps = new Steps(), kit = yardShapes(), count = { stoops: 0, few: 0, yards: 0 };
	const fence = new FrontCopies( kit.fence, { plain: kit.far, near: TOUCH ? 14 : 28, smash: 'areafence' } ), things = new FrontCopies( kit.things );
	// Where each yard is: [ east, north, heading, across, out ] from the middle of its wall.
	const yards = [];
	let k = 0;
	for ( const f of footprints ) {

		const door = f.front?.door;
		if ( ! door ) continue;
		if ( ++ k % 30 === 0 ) yield;
		const { e, n, heading } = door, ox = Math.sin( heading ), oy = Math.cos( heading ), rx = - oy, ry = ox;
		if ( taken( e, n, door.wide / 2 + 0.3 ) ) continue;
		// (Another building right before it: a wing the map has in front of the house, or one drawn twice.)
		if ( built( e + ox * 1.2, n + oy * 1.2, f, 0 ) || built( e + ox * ( door.out + 0.8 ), n + oy * ( door.out + 0.8 ), f, 0 ) ) continue;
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
		const put = ( sort, x, z, size ) => { if ( ! free( x, z ) ) return; const [ a, b ] = spot( x, z ); things.add( a, at( a, b ) + WALK_UP - 0.02, b, heading, 0, size, size, size, 0xffffff, sort ); };
		if ( room > 2.1 && deep > 1.3 ) {

			if ( luck( 7 ) < 0.42 ) put( CANS, - wide - room * ( 0.35 + 0.3 * luck( 8 ) ), 0.45, 1 );
			if ( luck( 9 ) < 0.5 ) put( BOX, - wide - room * 0.55, deep - 0.55, 0.8 + 0.25 * luck( 10 ) );
			else if ( luck( 9 ) < 0.75 ) put( POT, - wide - 0.5, deep - 0.5, 0.8 + 0.4 * luck( 10 ) );

		}
		yards.push( [ e, n, heading, door.left, door.right, deep ] );

	}

	yield* steps.building( group, cells );
	yield* fence.building( group, cells, false, YARDS_TO );
	yield* things.building( group, cells, false, THINGS_TO );
	// (Each can be knocked over by itself.)
	for ( let i = 0; i < things.count; i ++ ) { const sort = things.list[ i * 10 + 9 ]; knockable( { cell: things.cell, i, name: KNOCKED[ sort ], geometry: kit.each[ sort ] } ); }
	return { solid: steps.solid, yards, count };

}

// The stone's colour: the house's own where that's brown stone; brick has steps of brownstone or grey.
function stoneOf( f, luck ) {

	const { style, hue } = f.front, r = hue >> 16, g = hue >> 8 & 255, b = hue & 255;
	if ( style === 'brownstone' ) return hue;
	return luck < 0.5 ? 0x7d5a49 : luck < 0.8 ? 0x9a948a : ( r * 0.8 << 16 ) | ( g * 0.8 << 8 ) | b * 0.8;

}

