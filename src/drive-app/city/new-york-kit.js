import { Making } from './new-york-paint.js';

// New York's street things, made here in code: sidewalk sheds, subway entrances, traffic lights on
// their long arms, kiosks, newsstands, bus shelters, food carts, and all that's put out at a kerb.
// (The squares made out of street have their own chairs, tables and tubs: plazas.js.)
// Each stands on y = 0 with its middle over the origin, facing +z (the road, as they're placed:
// new-york-kerb.js), and is painted with new-york-paint.js. Some have a plainer one for far off.

const STEEL = 0x9aa0a3, PALE = 0xc3c8ca, DARK = 0x24272a, BLACK = 0x131516, GREEN = 0x2b5340, HUNTER = 0x2f5e49, WOOD = 0x94836a, RUBBER = 0x17181a, WARM = 0xfff0cf, YELLOW = 0xe8a712;

// The shed's own sizes: a bay along the wall, how far out each sort reaches, and how high.
export const BAY = 2.44, DEPTHS = [ 1.9, 2.7, 3.7, 5 ], DECK = 2.75, PARAPET = 1.12, CORNER = 3.4;

const made = fn => { const m = new Making(); fn( m ); return m; };

/* Sidewalk sheds. A bay runs along x from -BAY / 2 to BAY / 2, its wall side at z = 0 and its kerb side at
   z = deep; the legs go on below the ground (it's lower by the wall than by the kerb). */

function leg( m, x, z, hex = STEEL ) {

	m.pipe( [ x, - 0.45, z ], [ x, DECK - 0.2, z ], 0.045, hex, 5 );
	m.box( x, 0.03, z, 0.3, 0.06, 0.24, WOOD );
	m.pipe( [ x, 0.06, z ], [ x, 0.3, z ], 0.062, DARK, 4 );

}

// The parapet's boards along x at z, seen from both sides, with its rail and its foot.
const boards = ( m, x0, x1, z, out = 1 ) => {

	const y0 = DECK + 0.06, y1 = y0 + PARAPET, back = z - 0.05 * out;
	m.quad( ...( out > 0 ? [ [ x0, y0, z ], [ x1, y0, z ], [ x1, y1, z ], [ x0, y1, z ] ] : [ [ x1, y0, z ], [ x0, y0, z ], [ x0, y1, z ], [ x1, y1, z ] ] ), HUNTER, 'ply' );
	m.quad( ...( out > 0 ? [ [ x1, y0, back ], [ x0, y0, back ], [ x0, y1, back ], [ x1, y1, back ] ] : [ [ x0, y0, back ], [ x1, y0, back ], [ x1, y1, back ], [ x0, y1, back ] ] ), WOOD );
	m.quad( [ x0, y1, Math.max( z, back ) ], [ x1, y1, Math.max( z, back ) ], [ x1, y1, Math.min( z, back ) ], [ x0, y1, Math.min( z, back ) ], WOOD );

};

function shedBay( deep, { braced = false, lit = true, far = false } ) {

	return made( m => {

		const a = - BAY / 2, b = BAY / 2, front = deep - 0.06;
		if ( far ) {

			m.quad( [ a, DECK - 0.2, front ], [ b, DECK - 0.2, front ], [ b, DECK + 0.06 + PARAPET, front ], [ a, DECK + 0.06 + PARAPET, front ], HUNTER, 'ply' );
			m.quad( [ a, DECK - 0.1, 0 ], [ b, DECK - 0.1, 0 ], [ b, DECK - 0.1, front ], [ a, DECK - 0.1, front ], 0x8c8578, 'under' );
			m.quad( [ a, DECK, front ], [ b, DECK, front ], [ b, DECK, 0 ], [ a, DECK, 0 ], 0x8f8574 );
			for ( const z of [ 0.2, front - 0.1 ] ) m.pipe( [ a, - 0.4, z ], [ a, DECK - 0.1, z ], 0.05, STEEL, 3 );
			if ( braced ) m.pipe( [ a, 0.3, front - 0.1 ], [ b, DECK - 0.3, front - 0.1 ], 0.03, STEEL, 3 );
			if ( lit ) m.lit( 1, () => m.box( 0, DECK - 0.24, deep * 0.45, 1.1, 0.06, 0.1, WARM, 'yzZ' ) );
			return;

		}

		for ( const z of [ 0.18, front - 0.12 ] ) {

			leg( m, a, z );
			// The ledger along the top, and the rail at the wall side (none at the kerb's: you walk through).
			m.pipe( [ a, DECK - 0.32, z ], [ b, DECK - 0.32, z ], 0.035, STEEL, 4 );
			if ( braced ) {

				m.pipe( [ a, 0.35, z ], [ b, DECK - 0.45, z ], 0.024, STEEL, 4 );
				m.pipe( [ b, 0.35, z + 0.05 ], [ a, DECK - 0.45, z + 0.05 ], 0.024, STEEL, 4 );

			}

		}

		m.pipe( [ a, 1.05, 0.18 ], [ b, 1.05, 0.18 ], 0.026, STEEL, 4 );
		// Beams across from the wall to the kerb, sticking out a little, and the boards on them.
		for ( const x of [ a, a + BAY / 3, b - BAY / 3 ] ) m.box( x, DECK - 0.17, deep / 2 + 0.02, 0.07, 0.17, deep + 0.18, x === a ? STEEL : 0x7f8487, 'xXyZ' );
		m.pipe( [ a, 1.7, front - 0.12 ], [ a, DECK - 0.3, front - 0.62 ], 0.022, STEEL, 3 );
		m.box( 0, DECK - 0.04, deep / 2, BAY, 0.09, deep, 0x9d9484, 'yYZz', { y: 'under' } );
		boards( m, a, b, front );
		m.box( 0, DECK + 0.02, front + 0.02, BAY, 0.1, 0.05, 0x264a3a, 'yYZ' );
		if ( lit ) {

			m.box( 0, DECK - 0.3, deep * 0.45, 1.24, 0.05, 0.16, PALE, 'xXYzZ' );
			m.lit( 1, () => m.box( 0, DECK - 0.35, deep * 0.45, 1.16, 0.06, 0.1, WARM, 'xXyzZ' ) );

		}

	} );

}

// What closes a run off at an end: legs, a cross-brace, and boards across (its outside facing +x, or -x: `s`).
function shedEnd( deep, far = false, s = 1 ) {

	return made( m => {

		const front = deep - 0.06, y0 = DECK + 0.06, y1 = y0 + PARAPET, [ a, b ] = s > 0 ? [ front, 0 ] : [ 0, front ], i = - 0.05 * s;
		m.quad( [ 0, y0, a ], [ 0, y0, b ], [ 0, y1, b ], [ 0, y1, a ], HUNTER, 'ply' );
		if ( far ) return;
		for ( const z of [ 0.18, front - 0.12 ] ) leg( m, 0, z );
		m.box( 0, DECK - 0.17, deep / 2 + 0.02, 0.07, 0.17, deep + 0.18, STEEL, 'xXyZ' );
		m.quad( [ i, y0, b ], [ i, y0, a ], [ i, y1, a ], [ i, y1, b ], WOOD );
		m.quad( [ Math.min( i, 0 ), y1, front ], [ Math.max( i, 0 ), y1, front ], [ Math.max( i, 0 ), y1, 0 ], [ Math.min( i, 0 ), y1, 0 ], WOOD );
		m.pipe( [ 0, DECK - 0.35, 0.2 ], [ 0, 2.05, front - 0.15 ], 0.022, STEEL, 3 );

	} );

}

// Round a building's corner, the wall's corner at the origin and the two streets at +x and +z: the
// kerb's rounded there, so its own corner's cut off. CORNER each way (stretched to fit).
function shedCorner( far = false ) {

	return made( m => {

		const s = CORNER, cut = 2.15, y0 = DECK + 0.06, y1 = y0 + PARAPET, f = s - 0.06;
		const outline = [ [ 0, f ], [ s - cut, f ], [ f, s - cut ], [ f, 0 ] ];
		for ( let i = 0; i < 3; i ++ ) {

			const [ x0, z0 ] = outline[ i ], [ x1, z1 ] = outline[ i + 1 ], mid = i === 1;
			m.quad( [ x0, y0 - ( far ? 0.25 : 0 ), z0 ], [ x1, y0 - ( far ? 0.25 : 0 ), z1 ], [ x1, y1, z1 ], [ x0, y1, z0 ], HUNTER, 'ply' );
			if ( far ) continue;
			const k = 0.05 / Math.hypot( x1 - x0, z1 - z0 ), dx = - ( z0 - z1 ) * k, dz = - ( x1 - x0 ) * k;
			m.quad( [ x1 + dx, y0, z1 + dz ], [ x0 + dx, y0, z0 + dz ], [ x0 + dx, y1, z0 + dz ], [ x1 + dx, y1, z1 + dz ], WOOD );
			m.quad( [ x0, y1, z0 ], [ x1, y1, z1 ], [ x1 + dx, y1, z1 + dz ], [ x0 + dx, y1, z0 + dz ], WOOD );
			if ( mid ) m.pipe( [ x0, DECK - 0.15, z0 ], [ x1, DECK - 0.15, z1 ], 0.07, 0x264a3a, 4 );

		}

		// The deck, as a fan about the wall's corner: boards on top, and below.
		for ( let i = 0; i < 3; i ++ ) {

			const [ x0, z0 ] = outline[ i ], [ x1, z1 ] = outline[ i + 1 ];
			m.quad( [ 0, DECK - 0.09, 0 ], [ 0, DECK - 0.09, 0 ], [ x1, DECK - 0.09, z1 ], [ x0, DECK - 0.09, z0 ], 0x7d776c );
			m.quad( [ x0, DECK, z0 ], [ x1, DECK, z1 ], [ 0, DECK, 0 ], [ 0, DECK, 0 ], 0x9d9484 );

		}

		const legs = [ [ s - cut, f - 0.12 ], [ f - 0.12, s - cut ], ...far ? [] : [ [ 0.18, 0.18 ] ] ];
		for ( const [ x, z ] of legs ) far ? m.pipe( [ x, - 0.4, z ], [ x, DECK - 0.1, z ], 0.05, STEEL, 3 ) : leg( m, x, z );
		if ( far ) return;
		for ( const [ p, q ] of [ [ [ 0, f - 0.12 ], legs[ 0 ] ], [ legs[ 0 ], legs[ 1 ] ], [ legs[ 1 ], [ f - 0.12, 0 ] ] ] ) m.pipe( [ p[ 0 ], DECK - 0.32, p[ 1 ] ], [ q[ 0 ], DECK - 0.32, q[ 1 ] ], 0.035, STEEL, 4 );
		m.lit( 1, () => m.box( 1.3, DECK - 0.33, 1.3, 1, 0.06, 0.1, WARM, 'xXyzZ' ) );

	} );

}

/* Subway entrances: the way down's a hole drawn on the sidewalk (WELL: new-york-kerb.js), its near end at
   z = 0 where you step in, and its length along +x... the railings go round the other three sides. */

export const WELL = { long: 4.9, wide: 1.7 };

// A run of railing from [ x, z ] to [ x, z ]: posts, rails and bars.
function railing( m, a, b, hex, { every = 0.16, tall = 1.08, far = false } = {} ) {

	const dx = b[ 0 ] - a[ 0 ], dz = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dz ), ux = dx / long, uz = dz / long;
	const on = ( t, y ) => [ a[ 0 ] + ux * t, y, a[ 1 ] + uz * t ];
	m.pipe( on( 0, tall ), on( long, tall ), 0.035, hex, far ? 3 : 4 );
	m.pipe( on( 0, 0.34 ), on( long, 0.34 ), 0.022, hex, 3 );
	const posts = Math.max( 1, Math.round( long / 1.25 ) );
	if ( ! far ) for ( let i = 0; i <= posts; i ++ ) { const p = i / posts * long; m.pipe( on( p, 0.1 ), on( p, tall + 0.09 ), 0.042, hex, 4 ); }
	const bars = Math.round( long / ( far ? 0.34 : every ) ), half = far ? 0.022 : 0.012;
	for ( let i = 1; i < bars; i ++ ) {

		const p = i / bars * long;
		m.quad( on( p - half, 0.34 ), on( p + half, 0.34 ), on( p + half, tall ), on( p - half, tall ), hex );

	}

}

function globeLamp( m, x, z, { far = false, tall = 2.75 } = {} ) {

	m.turned( x, z, far ? [ [ 0, 0.09 ], [ tall, 0.045 ] ] : [ [ 0, 0.15 ], [ 0.28, 0.13 ], [ 0.34, 0.08 ], [ 1.1, 0.07 ], [ 1.16, 0.09 ], [ 1.22, 0.06 ], [ tall - 0.12, 0.05 ], [ tall, 0.11 ] ], GREEN, far ? 4 : 8, { cap: false } );
	// (The globes: green above, milk white below.)
	m.lit( 0.75, () => m.lump( [ x, tall + 0.2, z ], [ 0.21, 0.21, 0.21 ], y => y > 0.02 ? 0x1fa35c : 0xf6f7ee, { sides: far ? 6 : 10, rows: far ? 4 : 6 } ) );

}

// The old sort: green iron, two globes. (The names on it are placed with it, a shape for each station.)
function subwayIron( far = false ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, x0 = - long / 2, x1 = long / 2 + 0.14;
		// A stone kerb, and the iron on it.
		m.box( 0, 0.07, z, long + 0.44, 0.16, 0.24, 0xa3a19b, 'xXYzZ' );
		m.box( 0, 0.07, - z, long + 0.44, 0.16, 0.24, 0xa3a19b, 'xXYzZ' );
		m.box( x1, 0.07, 0, 0.24, 0.16, wide + 0.04, 0xa3a19b, 'xXY' );
		railing( m, [ x0, z ], [ x1, z ], GREEN, { far } );
		railing( m, [ x0, - z ], [ x1, - z ], GREEN, { far } );
		railing( m, [ x1, - z ], [ x1, z ], GREEN, { far } );
		globeLamp( m, x0, z, { far } );
		globeLamp( m, x0, - z, { far } );

	} );

}

// The newer: grey steel, a plain post with a lit block on it.
function subwaySteel( far = false ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, x0 = - long / 2, x1 = long / 2 + 0.14, GREY = 0x6e7579;
		for ( const side of [ z, - z ] ) {

			m.box( 0, 0.24, side, long + 0.4, 0.5, 0.2, 0x9b9d9b, 'xXYzZ' );
			m.pipe( [ x0, 1.05, side ], [ x1, 1.05, side ], 0.035, PALE, far ? 3 : 5 );
			m.pipe( [ x0, 0.78, side ], [ x1, 0.78, side ], 0.02, PALE, 3 );
			if ( ! far ) for ( let i = 0; i <= 4; i ++ ) m.pipe( [ x0 + ( x1 - x0 ) * i / 4, 0.45, side ], [ x0 + ( x1 - x0 ) * i / 4, 1.05, side ], 0.03, PALE, 4 );

		}

		m.box( x1, 0.24, 0, 0.2, 0.5, wide + 0.1, 0x9b9d9b, 'xXY' );
		m.pipe( [ x1, 1.05, - z ], [ x1, 1.05, z ], 0.035, PALE, 4 );
		m.pipe( [ x0, 0, z ], [ x0, 3, z ], 0.06, GREY, 6 );
		m.lit( 0.8, () => { m.box( x0, 3.12, z, 0.34, 0.26, 0.34, 0x1fa35c, 'xXzZ' ); m.box( x0, 2.9, z, 0.34, 0.18, 0.34, 0xf6f7ee, 'xXyzZ' ); } );
		m.box( x0, 3.27, z, 0.4, 0.05, 0.4, GREY );

	} );

}

/** A station's name on its railings: black boards with a white line over the words, along both sides and across the far end. */
export function stationSign( name, { steel = false } = {} ) {

	return made( m => {

		const { long, wide } = WELL, z = wide / 2 + 0.14, tall = 0.36, most = long - 0.5;
		const words = name.replace( / - /g, '-' ).slice( 0, 34 );
		const board = ( at, right, room, both ) => {

			const free = new Making().words( words, [ 0, 0, 0 ], [ 1, 0, 0 ], tall, 0 ), squeeze = Math.min( 1, Math.max( 0.55, ( room - 0.1 ) / free ) );
			const across = m.words( words, at, right, tall, BLACK, { squeeze, both } );
			for ( const s of [ 1, - 1 ] ) {

				const n = [ - right[ 2 ] * s * both, right[ 0 ] * s * both ], r = right.map( v => v * s ), y = at[ 1 ] + tall / 2, p = ( t, h ) => [ at[ 0 ] + n[ 0 ] + r[ 0 ] * t, y + h, at[ 2 ] + n[ 1 ] + r[ 2 ] * t ];
				m.quad( p( - across / 2, 0 ), p( across / 2, 0 ), p( across / 2, 0.035 ), p( - across / 2, 0.035 ), 0xf2f2ee );
				m.quad( p( - across / 2, 0.035 ), p( across / 2, 0.035 ), p( across / 2, 0.07 ), p( - across / 2, 0.07 ), BLACK );

			}

		};

		const y = steel ? 0.92 : 0.86;
		board( [ 0.2, y, z ], [ 1, 0, 0 ], most, 0.065 );
		board( [ 0.2, y, - z ], [ 1, 0, 0 ], most, 0.065 );
		board( [ long / 2 + 0.14, y, 0 ], [ 0, 0, - 1 ], wide - 0.1, 0.065 );

	} );

}

/* The lights: an eight-sided grey pole, an arm that goes up and out over the road (+x here, as props.js's
   own signal has it: its lights' places are signals.js's), a wire holding it, yellow heads. The heads
   face -z, the traffic that stops for them. */

const HEADS = [ 4.1, 7 ], ARM = 6.55;
/** Where its lamps are, for signals.js: m along the arm, and how far in front. */
export const SIGNAL = { heads: HEADS, front: - 0.175 };

function head( m, x, y, far = false ) {

	const w = 0.36, tall = 1.08, d = 0.26;
	m.box( x, y, - 0.02, w, tall, d, YELLOW, far ? 'xXzZ' : 'xXyYzZ' );
	for ( const [ i, hex ] of [ 0x4a0f0a, 0x4a3006, 0x07381c ].entries() ) {

		const at = y + 0.34 - i * 0.34;
		// (The lens, dark till signals.js lights it, under its visor.)
		if ( far ) { m.quad( [ x + 0.11, at - 0.11, - 0.152 ], [ x - 0.11, at - 0.11, - 0.152 ], [ x - 0.11, at + 0.11, - 0.152 ], [ x + 0.11, at + 0.11, - 0.152 ], hex ); continue; }
		const ring = k => [ x - Math.sin( k ) * 0.135, at + Math.cos( k ) * 0.135 ];
		for ( let j = 0; j < 8; j ++ ) {

			const [ a, b ] = [ ring( j / 8 * 6.2832 ), ring( ( j + 1 ) / 8 * 6.2832 ) ];
			m.quad( [ x, at, - 0.155 ], [ x, at, - 0.155 ], [ a[ 0 ], a[ 1 ], - 0.155 ], [ b[ 0 ], b[ 1 ], - 0.155 ], hex );
			if ( j < 3 || j > 4 ) m.quad( [ b[ 0 ], b[ 1 ], - 0.15 ], [ a[ 0 ], a[ 1 ], - 0.15 ], [ a[ 0 ], a[ 1 ], - 0.33 ], [ b[ 0 ], b[ 1 ], - 0.33 ], j % 2 ? 0xd79600 : YELLOW );

		}

	}

}

function signal( far = false ) {

	return made( m => {

		const POLE = 0x8f979b, y = 5.31, up = x => ARM - 0.95 * ( 1 - Math.min( 1, x / 3.2 ) ) ** 2;
		m.turned( 0, 0, far ? [ [ - 0.3, 0.13 ], [ 7.6, 0.07 ] ] : [ [ - 0.3, 0.25 ], [ 0.42, 0.24 ], [ 0.62, 0.14 ], [ 4, 0.12 ], [ 7.6, 0.08 ], [ 7.68, 0.03 ] ], POLE, far ? 4 : 8, { flat: true } );
		// The arm, bending up from the pole, and the wire from the pole's top to its end.
		const steps = far ? [ 0, 3.2, 7.3 ] : [ 0, 0.8, 1.7, 3.2, 5.2, 7.3 ];
		for ( let i = 0; i + 1 < steps.length; i ++ ) m.pipe( [ steps[ i ], up( steps[ i ] ), 0 ], [ steps[ i + 1 ], up( steps[ i + 1 ] ), 0 ], 0.075 - i * 0.006, POLE, far ? 3 : 6, 0.069 - i * 0.006 );
		m.pipe( [ 0.05, 7.5, 0 ], [ 6.6, ARM + 0.06, 0 ], 0.016, 0x5b6265, 3 );
		if ( ! far ) { m.pipe( [ 0.05, 7.15, 0 ], [ 3.4, ARM + 0.05, 0 ], 0.013, 0x5b6265, 3 ); m.turned( 0, 0, [ [ 5.5, 0.14 ], [ 5.75, 0.14 ] ], 0x7b8387, 8, { cap: false } ); }
		for ( const x of HEADS ) {

			m.pipe( [ x, y + 0.5, - 0.02 ], [ x, ARM, - 0.02 ], 0.03, 0x5b6265, far ? 3 : 4 );
			head( m, x, y, far );

		}

		// On the pole: a head for the traffic from the side, the crossing's box and its button.
		if ( ! far ) {

			const side = made( k => head( k, 0, 0 ) );
			m.place( side, 0.02, 4.1, 0.34, Math.PI / 2, 0.92 );
			m.pipe( [ 0, 4.45, 0 ], [ 0, 4.45, 0.34 ], 0.025, 0x5b6265, 4 );
			m.box( 0.02, 1.15, - 0.17, 0.12, 0.2, 0.08, YELLOW );
			m.box( 0, 1.75, 0.2, 0.34, 0.5, 0.2, 0x7b8387 );

		}

		m.box( 0, 2.75, - 0.28, 0.48, 0.46, 0.22, YELLOW, 'xXyYzZ' );
		m.quad( [ 0.2, 2.56, - 0.392 ], [ - 0.2, 2.56, - 0.392 ], [ - 0.2, 2.94, - 0.392 ], [ 0.2, 2.94, - 0.392 ], 0x070707 );

	} );

}

/** A street's name on a corner's own post (no lights there): along x, its middle over the post. */
export const blade = name => made( m => { const across = m.words( name, [ 0, 0, 0 ], [ 1, 0, 0 ], 0.27, 0x0b5c3d, { wide: 0.8, both: 0.022 } ); m.box( 0, 0.14, 0, across, 0.014, 0.05, PALE, 'Yz' ); } );
const post = () => made( m => { m.pipe( [ 0, - 0.3, 0 ], [ 0, 3.3, 0 ], 0.035, 0x8f979b, 6 ); m.turned( 0, 0, [ [ - 0.05, 0.07 ], [ 0.05, 0.07 ], [ 0.08, 0.04 ] ], 0x6d7478, 6 ); } );

// The crossing's lit man, or hand: laid over the box on a signal's pole.
const crossing = name => made( m => m.lit( 1, () => m.quad( [ 0.19, 2.57, - 0.4 ], [ - 0.19, 2.57, - 0.4 ], [ - 0.19, 2.93, - 0.4 ], [ 0.19, 2.93, - 0.4 ], 0xffffff, name ) ) );

/* Kiosks, stands and shelters. */

// A tall slab at the kerb, its two lit faces up and down the street.
const kiosk = ( one, two ) => made( m => {

	m.box( 0, 0.05, 0, 0.42, 0.14, 0.98, 0x5c6164 );
	m.box( 0, 0.62, 0, 0.27, 1.05, 0.86, 0x9aa1a5 );
	for ( let i = 0; i < 6; i ++ ) for ( const s of [ 1, - 1 ] ) m.box( s * 0.137, 0.24 + i * 0.15, 0, 0.012, 0.03, 0.8, 0x6f767a, 'xXY' );
	m.box( 0, 2.04, 0, 0.3, 1.82, 0.9, 0x15181b );
	m.box( 0, 2.97, 0, 0.31, 0.05, 0.91, 0xb9bfc2 );
	for ( const z of [ - 0.462, 0.462 ] ) m.box( 0, 1.5, z, 0.2, 2.8, 0.03, 0xb4babd, 'xXzZ' );
	m.lit( 1, () => {

		m.quad( [ 0.153, 1.24, 0.38 ], [ 0.153, 1.24, - 0.38 ], [ 0.153, 2.78, - 0.38 ], [ 0.153, 2.78, 0.38 ], 0xffffff, one );
		m.quad( [ - 0.153, 1.24, - 0.38 ], [ - 0.153, 1.24, 0.38 ], [ - 0.153, 2.78, 0.38 ], [ - 0.153, 2.78, - 0.38 ], 0xffffff, two );
		// The little screen and its red button, on the edge by the sidewalk.
		m.quad( [ 0.09, 1.02, - 0.482 ], [ - 0.09, 1.02, - 0.482 ], [ - 0.09, 1.32, - 0.482 ], [ 0.09, 1.32, - 0.482 ], 0x3d9bd6 );
		m.quad( [ 0.03, 0.92, - 0.482 ], [ - 0.03, 0.92, - 0.482 ], [ - 0.03, 0.98, - 0.482 ], [ 0.03, 0.98, - 0.482 ], 0xe0301e );

	} );

} );

// A newsstand: steel and glass, open towards the sidewalk (-z, its back to the road), with a lit poster on the kerb's side.
const newsstand = poster => made( m => {

	const w = 3.6, d = 1.7, h = 2.55;
	m.box( 0, 0.06, 0, w, 0.16, d, 0x4d5255 );
	// The back and the ends: the poster's side, glass above, steel below.
	m.box( 0, 1.3, d / 2 - 0.05, w, 2.4, 0.08, 0x2c3033, 'zZ' );
	m.lit( 0.9, () => { m.quad( [ - 1.62, 0.5, d / 2 + 0.01 ], [ - 0.42, 0.5, d / 2 + 0.01 ], [ - 0.42, 2.3, d / 2 + 0.01 ], [ - 1.62, 2.3, d / 2 + 0.01 ], 0xffffff, poster ); m.quad( [ 0.42, 0.5, d / 2 + 0.01 ], [ 1.62, 0.5, d / 2 + 0.01 ], [ 1.62, 2.3, d / 2 + 0.01 ], [ 0.42, 2.3, d / 2 + 0.01 ], 0xffffff, 'poster1' ); } );
	for ( const x of [ - w / 2, - 0.36, 0.36, w / 2 ] ) m.box( x, 1.3, d / 2 + 0.02, 0.07, 2.4, 0.07, PALE, 'xXZ' );
	for ( const s of [ 1, - 1 ] ) {

		m.quad( [ s * w / 2, 0.14, s * d / 2 ], [ s * w / 2, 0.14, - s * d / 2 ], [ s * w / 2, 0.8, - s * d / 2 ], [ s * w / 2, 0.8, s * d / 2 ], 0x8b9296 );
		m.quad( [ s * w / 2, 0.8, s * d / 2 ], [ s * w / 2, 0.8, - s * d / 2 ], [ s * w / 2, 2.4, - s * d / 2 ], [ s * w / 2, 2.4, s * d / 2 ], 0xd8dcde, 'magazines' );
		m.box( s * w / 2, 1.3, - d / 2, 0.08, 2.5, 0.08, PALE, 'xXzZ' );

	}

	// The front: a counter with magazines below, packets and a dark hatch above.
	m.quad( [ w / 2, 0.14, - d / 2 ], [ - w / 2, 0.14, - d / 2 ], [ - w / 2, 1.0, - d / 2 ], [ w / 2, 1.0, - d / 2 ], 0xffffff, 'magazines' );
	m.box( 0, 1.03, - d / 2 - 0.12, w, 0.06, 0.34, PALE );
	m.quad( [ w / 2, 1.06, - d / 2 + 0.5 ], [ - w / 2, 1.06, - d / 2 + 0.5 ], [ - w / 2, 2.4, - d / 2 + 0.5 ], [ w / 2, 2.4, - d / 2 + 0.5 ], 0xe9e4da, 'snacks' );
	m.lit( 0.55, () => m.quad( [ 1.55, 1.95, - d / 2 + 0.03 ], [ - 1.55, 1.95, - d / 2 + 0.03 ], [ - 1.55, 2.4, - d / 2 + 0.03 ], [ 1.55, 2.4, - d / 2 + 0.03 ], 0xffffff, 'snacks' ) );
	// The roof, out over the counter, with a lit band round it.
	m.box( 0, h + 0.05, - 0.28, w + 0.24, 0.1, d + 0.9, 0x6d7478, 'xXyYzZ' );
	m.box( 0, h - 0.07, - 0.28, w + 0.2, 0.16, d + 0.86, PALE, 'xXzZ' );
	m.words( 'NEWS', [ - 1, h - 0.07, - d / 2 - 0.72 ], [ - 1, 0, 0 ], 0.2, 0x1f3d6b );
	m.words( 'CANDY  SODA', [ 0.7, h - 0.07, - d / 2 - 0.72 ], [ - 1, 0, 0 ], 0.2, 0x1f3d6b );

} );

// A bus shelter: its back to the sidewalk's walls (-z), open to the road, a lit poster box at one end.
const shelter = ( poster, far = false ) => made( m => {

	const w = 4.3, d = 1.45, h = 2.55, GREY = 0x596064;
	for ( const x of [ - w / 2, - w / 6, w / 6, w / 2 ] ) m.box( x, h / 2, - d / 2, 0.07, h + 0.4, 0.07, GREY, 'xXzZ' );
	m.box( w / 2 - 0.08, h / 2, d / 2 - 0.1, 0.07, h + 0.4, 0.07, GREY, 'xXzZ' );
	for ( const y of [ 0.24, 2.25 ] ) m.box( 0, y, - d / 2, w, 0.06, 0.04, GREY, 'yYzZ' );
	// The glass: just its lines and its sheen (nothing here's seen through).
	if ( ! far ) for ( const y of [ 1.2, 1.28 ] ) m.box( 0, y, - d / 2, w, 0.02, 0.012, 0xdfe9ec, 'zZ' );
	m.box( 0, h + 0.07, 0.02, w + 0.24, 0.09, d + 0.34, 0xa9bcc0, 'xXyYzZ' );
	m.box( 0, h - 0.03, d / 2 + 0.16, w + 0.26, 0.2, 0.05, GREY, 'xXyYzZ' );
	m.words( 'BUS', [ - 1.5, h - 0.03, d / 2 + 0.19 ], [ 1, 0, 0 ], 0.18, 0x1f4f9a );
	if ( ! far ) for ( let i = - 2; i <= 2; i ++ ) m.box( i * 0.8, h, 0, 0.05, 0.08, d + 0.2, GREY, 'xXy' );
	// The poster box, across the end the bus comes from.
	m.box( - w / 2 + 0.02, 1.3, 0.02, 0.2, 2.3, 1.32, 0x33383b, 'xXyYzZ' );
	m.lit( 1, () => {

		m.quad( [ - w / 2 + 0.125, 0.42, 0.6 ], [ - w / 2 + 0.125, 0.42, - 0.56 ], [ - w / 2 + 0.125, 2.3, - 0.56 ], [ - w / 2 + 0.125, 2.3, 0.6 ], 0xffffff, poster );
		m.quad( [ - w / 2 - 0.085, 0.42, - 0.56 ], [ - w / 2 - 0.085, 0.42, 0.6 ], [ - w / 2 - 0.085, 2.3, 0.6 ], [ - w / 2 - 0.085, 2.3, - 0.56 ], 0xffffff, poster );
		m.box( 0.2, h - 0.02, - 0.1, 2.2, 0.04, 0.08, 0xfff6de, 'yzZ' );

	} );
	m.box( 0.35, 0.47, - d / 2 + 0.3, 2.3, 0.06, 0.4, 0x7d6a50 );
	for ( const x of [ - 0.7, 0.35, 1.4 ] ) m.box( x, 0.2, - d / 2 + 0.3, 0.06, 0.5, 0.3, GREY, 'xXzZ' );

} );

/* Food carts, with their umbrellas. */

function umbrella( m, x, y, z, r, one, two, { sides = 8, drop = 0.42, far = false } = {} ) {

	const rim = i => [ x + Math.sin( i / sides * 6.2832 ) * r, y - drop, z + Math.cos( i / sides * 6.2832 ) * r ];
	for ( let i = 0; i < sides; i ++ ) {

		const [ a, b ] = [ rim( i ), rim( i + 1 ) ], hex = i % 2 ? one : two;
		m.quad( a, b, [ x, y, z ], [ x, y, z ], hex );
		if ( ! far ) m.quad( [ a[ 0 ], a[ 1 ] - 0.13, a[ 2 ] ], [ b[ 0 ], b[ 1 ] - 0.13, b[ 2 ] ], b, a, hex );

	}

	m.pipe( [ x, 0.9, z ], [ x, y + 0.08, z ], 0.02, PALE, 4 );

}

const wheel = ( m, x, z, r, thick = 0.09 ) => {

	for ( const s of [ 1, - 1 ] ) for ( let i = 0; i < 8; i ++ ) {

		const at = k => [ x + Math.sin( k / 8 * 6.2832 ) * r * s, r + Math.cos( k / 8 * 6.2832 ) * r, z + s * thick / 2 ];
		m.quad( [ x, r, z + s * thick / 2 ], [ x, r, z + s * thick / 2 ], at( i + 1 ), at( i ), RUBBER );

	}

	for ( let i = 0; i < 8; i ++ ) { const at = ( k, s ) => [ x + Math.sin( k / 8 * 6.2832 ) * r, r + Math.cos( k / 8 * 6.2832 ) * r, z + s * thick / 2 ]; m.quad( at( i, 1 ), at( i + 1, 1 ), at( i + 1, - 1 ), at( i, - 1 ), RUBBER ); }

};

const hotdogs = ( one, two, words, second ) => made( m => {

	// The steel box on its two wheels, its lids and its shelf.
	m.box( 0, 0.72, 0, 1.75, 0.72, 0.82, PALE );
	m.box( 0, 1.1, 0, 1.82, 0.05, 0.9, 0xdfe3e5 );
	for ( const [ x, w ] of [ [ - 0.55, 0.5 ], [ 0.02, 0.5 ], [ 0.58, 0.46 ] ] ) m.box( x, 1.17, 0, w, 0.09, 0.62, 0xb7bdc0 );
	m.box( 0, 0.9, - 0.52, 1.7, 0.03, 0.24, 0xdfe3e5 );
	for ( const x of [ - 0.72, 0.72 ] ) for ( const z of [ 0.4, - 0.4 ] ) wheel( m, x * 0.85, z, 0.24 );
	m.pipe( [ 0.87, 0.55, 0 ], [ 1.35, 0.4, 0 ], 0.03, DARK, 4 );
	// Words along both sides, and pictures of what there is.
	for ( const s of [ 1, - 1 ] ) {

		m.words( words, [ 0, 0.94, s * 0.418 ], [ s, 0, 0 ], 0.22, one, { wide: 1.74, ink: one === YELLOW ? 0.6 : 1 } );
		m.quad( [ - 0.84 * s, 0.4, s * 0.418 ], [ 0.84 * s, 0.4, s * 0.418 ], [ 0.84 * s, 0.82, s * 0.418 ], [ - 0.84 * s, 0.82, s * 0.418 ], 0xffffff, 'food' );

	}

	m.words( second, [ 0, 1.62, 0.3 ], [ 1, 0, 0 ], 0.24, two, { wide: 1.3, both: 0.012, ink: two === YELLOW ? 0.6 : 1 } );
	for ( const x of [ - 0.55, 0.55 ] ) m.pipe( [ x, 1.1, 0.3 ], [ x, 1.52, 0.3 ], 0.015, PALE, 3 );
	// Bottles and buns.
	for ( const [ x, hex ] of [ [ - 0.35, 0xd6301f ], [ - 0.24, 0xf2c500 ], [ 0.3, 0xd6301f ] ] ) m.turned( x, - 0.36, [ [ 1.1, 0.035 ], [ 1.28, 0.03 ], [ 1.33, 0.01 ] ], hex, 5 );
	m.lump( [ 0.62, 1.27, - 0.1 ], [ 0.2, 0.08, 0.14 ], 0xc88a45, { sides: 6, rows: 3 } );
	umbrella( m, 0.1, 2.75, 0, 1.25, one, two );
	// The cooler at its side, and a bag of cans.
	m.box( - 1.25, 0.22, 0.05, 0.6, 0.4, 0.4, 0xc7402f ); m.box( - 1.25, 0.44, 0.05, 0.62, 0.07, 0.42, 0xf0f0ec );

} );

const halal = () => made( m => {

	// A bigger one you stand inside: a steel box, a long hatch to the sidewalk (-z), lit pictures over it.
	const w = 3, d = 1.55, h = 2.3;
	m.box( 0, 0.75, 0, w, 0.9, d, PALE );
	for ( const s of [ 1, - 1 ] ) m.box( s * w / 2, 1.6, 0, 0.05, 0.85, d, 0xc9ced0, 'xXzZ' );
	m.box( 0, h - 0.12, 0, w + 0.06, 0.24, d + 0.06, 0xa5383a );
	m.box( 0, h + 0.03, 0, w + 0.1, 0.06, d + 0.1, 0xd9dddf );
	m.box( 0, h + 0.14, 0.2, 0.7, 0.2, 0.5, 0x9aa1a5 );
	m.box( 0, 1.6, d / 2 - 0.02, w, 0.85, 0.05, 0xc9ced0, 'zZ' );
	m.words( 'HALAL', [ 0, h - 0.12, d / 2 + 0.035 ], [ 1, 0, 0 ], 0.24, 0xa5383a, { wide: 2.6 } );
	m.words( 'HALAL FOOD', [ 0, h - 0.12, - d / 2 - 0.035 ], [ - 1, 0, 0 ], 0.24, 0xa5383a, { wide: 2.6 } );
	for ( const s of [ 1, - 1 ] ) m.words( 'HALAL', [ s * ( w / 2 + 0.035 ), h - 0.12, 0 ], [ 0, 0, - s ], 0.24, 0xa5383a, { wide: 1.4 } );
	// The road's side and the ends: words and pictures.
	m.words( 'CHICKEN & RICE', [ 0, 1.72, d / 2 + 0.012 ], [ 1, 0, 0 ], 0.3, YELLOW, { wide: 2.8, ink: 0.6 } );
	m.quad( [ - 1.4, 0.85, d / 2 + 0.012 ], [ 1.4, 0.85, d / 2 + 0.012 ], [ 1.4, 1.5, d / 2 + 0.012 ], [ - 1.4, 1.5, d / 2 + 0.012 ], 0xffffff, 'food' );
	for ( const s of [ 1, - 1 ] ) m.quad( [ s * ( w / 2 + 0.03 ), 1.2, s * 0.7 ], [ s * ( w / 2 + 0.03 ), 1.2, - s * 0.7 ], [ s * ( w / 2 + 0.03 ), 1.75, - s * 0.7 ], [ s * ( w / 2 + 0.03 ), 1.75, s * 0.7 ], 0xffffff, 'food' );
	// Inside, warm and lit; the counter, and the lit pictures over it.
	m.lit( 0.35, () => m.quad( [ w / 2, 1.2, d / 2 - 0.2 ], [ - w / 2, 1.2, d / 2 - 0.2 ], [ - w / 2, 2.1, d / 2 - 0.2 ], [ w / 2, 2.1, d / 2 - 0.2 ], 0xb9b3a4 ) );
	m.box( 0.75, 1.62, d / 2 - 0.35, 0.9, 0.5, 0.2, 0x4a4e50, 'xXyYz' );
	m.lump( [ - 0.45, 1.3, - 0.05 ], [ 0.25, 0.36, 0.15 ], 0xe4e2da, { sides: 7, rows: 4 } );
	m.lump( [ - 0.45, 1.75, - 0.07 ], [ 0.1, 0.13, 0.11 ], 0x8c5f42, { sides: 7, rows: 4 } );
	m.lump( [ - 0.45, 1.84, - 0.06 ], [ 0.115, 0.07, 0.13 ], 0x23272b, { sides: 7, rows: 3 } );
	m.box( 0, 1.22, - d / 2 - 0.1, w, 0.05, 0.36, 0xdfe3e5 );
	m.lit( 0.9, () => m.quad( [ 1.4, 1.78, - d / 2 - 0.02 ], [ - 1.4, 1.78, - d / 2 - 0.02 ], [ - 1.4, 2.06, - d / 2 - 0.02 ], [ 1.4, 2.06, - d / 2 - 0.02 ], 0xffffff, 'food' ) );
	m.quad( [ 1.45, 0.4, - d / 2 - 0.012 ], [ - 1.45, 0.4, - d / 2 - 0.012 ], [ - 1.45, 1.1, - d / 2 - 0.012 ], [ 1.45, 1.1, - d / 2 - 0.012 ], 0xffffff, 'food' );
	for ( const [ x, hex ] of [ [ 0.9, 0xf4f1e8 ], [ 1.02, 0xd6301f ], [ 1.14, 0xf4f1e8 ] ] ) m.turned( x, - d / 2 - 0.14, [ [ 1.24, 0.04 ], [ 1.44, 0.035 ], [ 1.5, 0.012 ] ], hex, 5 );
	for ( const x of [ - 0.95, 0.95 ] ) for ( const z of [ d / 2, - d / 2 ] ) wheel( m, x, z * 0.98, 0.3 );
	umbrella( m, - 0.75, 3.0, - 1.0, 1.15, 0xb23a35, YELLOW );
	umbrella( m, 1.15, 3.05, - 0.9, 1.1, 0xb23a35, YELLOW );
	m.turned( - 1.75, 0.3, [ [ 0, 0.16 ], [ 1.1, 0.16 ], [ 1.2, 0.08 ], [ 1.25, 0.03 ] ], 0xe8e8e4, 7 );

} );

/* What's put out at the kerb. */

// The city's litter basket: green wire, wider at the top, a black bag in it.
const basket = far => made( m => {

	const n = far ? 8 : 20, h = 0.92, hex = 0x2f6b45, r = y => 0.24 + y / h * 0.09;
	for ( let i = 0; i < n; i ++ ) {

		const k = i / n * 6.2832, w = ( far ? 0.3 : 0.085 ), at = ( y, s ) => [ Math.sin( k + s * w / 2 ) * r( y ), y, Math.cos( k + s * w / 2 ) * r( y ) ];
		m.quad( at( 0.05, - 1 ), at( 0.05, 1 ), at( h, 1 ), at( h, - 1 ), hex );

	}

	m.turned( 0, 0, [ [ 0.02, 0.25 ], [ 0.1, 0.255 ] ], hex, 10, { cap: false } );
	if ( ! far ) for ( const y of [ 0.34, 0.62 ] ) m.turned( 0, 0, [ [ y, r( y ) + 0.006 ], [ y + 0.035, r( y ) + 0.009 ] ], hex, 10, { cap: false } );
	m.turned( 0, 0, [ [ h - 0.03, 0.33 ], [ h + 0.03, 0.345 ], [ h + 0.035, 0.31 ], [ h - 0.1, 0.27 ], [ h - 0.12, 0.02 ] ], [ hex, hex, 0x1a1b1d, 0x1a1b1d ], 10 );
	m.turned( 0, 0, [ [ 0.1, 0.22 ], [ h - 0.12, 0.28 ] ], 0x1a1b1d, 8, { cap: false } );
	if ( ! far ) { m.lump( [ 0.08, h - 0.05, 0.03 ], [ 0.12, 0.08, 0.1 ], 0xe9e6dd, { sides: 5, rows: 3 } ); m.turned( - 0.1, - 0.07, [ [ h - 0.14, 0.035 ], [ h + 0.06, 0.045 ] ], 0xf1efe9, 6 ); }

} );

// Bags put out for the truck: black ones, see-through ones for the bottles, boxes tied up flat.
const BLACKS = ( y, [ , up ] ) => up > 0.55 ? 0x3b3f45 : up > 0.1 ? 0x1d1f22 : 0x0d0e10, CLEARS = ( y, [ , up ] ) => up > 0.5 ? 0xdfe7ea : up > - 0.1 ? 0xa9b8bf : 0x7d8b93, BLUES = ( y, [ , up ] ) => up > 0.5 ? 0x9cc0dd : 0x5f8fb8;
function bag( m, x, z, r, shade, seed, y = 0, detail = true ) {

	const tall = r * 0.86;
	m.lump( [ x, y + tall * 0.82, z ], [ r, tall, r * 0.94 ], shade, { sides: detail ? 7 : 5, rows: detail ? 5 : 3, rough: 0.28, seed } );
	if ( detail ) m.turned( x + r * 0.12, z, [ [ y + tall * 1.72, r * 0.2 ], [ y + tall * 1.88, r * 0.09 ], [ y + tall * 2.12, r * 0.24 ] ], shade( 1, [ 0, 0.6, 0 ] ), 5, { cap: false } );

}

const pile = ( seed, bags, extra = null, far = false ) => made( m => {

	bags.forEach( ( [ x, z, r, shade, y = 0 ], i ) => bag( m, x, z, r, shade, seed * 31 + i, y, ! far ) );
	if ( extra && ! far ) extra( m );

} );

const cardboard = ( m, x, z, turn ) => m.place( made( k => { for ( let i = 0; i < 4; i ++ ) k.box( 0, 0.36 - i * 0.02, i * 0.07, 0.95 - i * 0.07, 0.72 - i * 0.05, 0.055, i % 2 ? 0xc0ab8c : 0xd0bd9f, 'xXYzZ', { Z: 'card', z: 'card' } ); } ), x, 0, z, turn );
const PILES = {
	bagsA: far => pile( 1, [ [ - 0.85, 0, 0.42, BLACKS ], [ - 0.1, 0.1, 0.46, BLACKS ], [ 0.7, - 0.05, 0.4, BLACKS ], [ 0.3, 0.02, 0.36, BLACKS, 0.5 ], [ - 0.5, - 0.05, 0.36, BLACKS, 0.48 ] ], m => cardboard( m, 1.35, 0.05, 0.25 ), far ),
	bagsB: far => pile( 2, [ [ - 0.6, 0.05, 0.4, CLEARS ], [ 0.15, 0, 0.44, CLEARS ], [ 0.85, 0.08, 0.38, BLUES ], [ - 1.25, - 0.02, 0.38, BLACKS ] ], m => cardboard( m, 0.2, - 0.42, 0.1 ), far ),
	bagsC: far => pile( 3, [ [ - 1.7, 0, 0.42, BLACKS ], [ - 1, 0.12, 0.45, BLACKS ], [ - 0.2, - 0.02, 0.43, BLACKS ], [ 0.55, 0.1, 0.46, BLACKS ], [ 1.35, 0, 0.42, CLEARS ], [ - 1.35, 0.02, 0.38, BLACKS, 0.52 ], [ - 0.55, 0, 0.38, BLACKS, 0.5 ], [ 0.2, 0.04, 0.38, BLACKS, 0.52 ], [ 0.95, 0.05, 0.36, CLEARS, 0.5 ] ], m => cardboard( m, 2.05, 0, - 0.2 ), far ),
};

const ring = ( m, x, y, z, r, thick, hex, sides, axis = 'x' ) => {

	const at = i => { const k = i / sides * 6.2832; return axis === 'x' ? [ x, y + Math.cos( k ) * r, z + Math.sin( k ) * r ] : [ x + Math.sin( k ) * r, y + Math.cos( k ) * r, z ]; };
	for ( let i = 0; i < sides; i ++ ) m.pipe( at( i ), at( i + 1 ), thick, hex, 3 );

};

// The city's round rack (across the sidewalk's edge), and one with somebody's bike locked to it.
const hoop = m => {

	ring( m, 0, 0.47, 0, 0.42, 0.034, 0x63696c, 12, 'z' );
	m.pipe( [ - 0.42, 0.47, 0 ], [ 0.42, 0.47, 0 ], 0.03, 0x63696c, 4 );
	m.box( 0, 0.03, 0, 0.34, 0.06, 0.14, 0x63696c );

};

export const bike = ( m, z, hex, lean = 0 ) => {

	const tyre = 0x1b1c1e, p = ( x, y ) => [ x, y, z + y * lean ];
	for ( const x of [ - 0.52, 0.52 ] ) {

		ring( m, x, 0.34, z + 0.34 * lean, 0.33, 0.02, tyre, 12, 'z' );
		m.pipe( p( x, 0.02 ), p( x, 0.66 ), 0.005, 0x9a9fa2, 3 ); m.pipe( p( x - 0.32, 0.34 ), p( x + 0.32, 0.34 ), 0.005, 0x9a9fa2, 3 );

	}

	for ( const [ a, b ] of [ [ [ - 0.52, 0.34 ], [ - 0.06, 0.3 ] ], [ [ - 0.06, 0.3 ], [ - 0.16, 0.82 ] ], [ [ - 0.52, 0.34 ], [ - 0.14, 0.72 ] ], [ [ - 0.14, 0.76 ], [ 0.4, 0.8 ] ], [ [ - 0.06, 0.3 ], [ 0.4, 0.7 ] ], [ [ 0.52, 0.34 ], [ 0.38, 0.92 ] ] ] ) m.pipe( p( ...a ), p( ...b ), 0.017, hex, 4 );
	m.box( - 0.17, 0.87, z + 0.87 * lean, 0.26, 0.05, 0.12, tyre );
	m.pipe( [ 0.38, 0.95, z - 0.24 + lean ], [ 0.38, 0.95, z + 0.24 + lean ], 0.016, tyre, 3 );

};

// Papers' boxes in a row, each its own colour.
const newsBox = ( m, x, hex, tall = 1.08 ) => {

	m.box( x, tall / 2 + 0.1, 0, 0.44, tall - 0.28, 0.42, hex, 'xXzZ' );
	m.box( x, 0.06, 0, 0.34, 0.14, 0.34, DARK, 'xXzZ' );
	m.box( x, 0.15, 0, 0.46, 0.06, 0.44, DARK, 'xXYzZ' );
	// Its hood slopes down to both sides of the sidewalk, with the coin box standing on it.
	const top = tall + 0.06, eave = tall - 0.05, W = 0.235, D = 0.235;
	for ( const s of [ 1, - 1 ] ) {

		m.quad( [ x - W * s, eave, D * s ], [ x + W * s, eave, D * s ], [ x + W * s, top, 0.09 * s ], [ x - W * s, top, 0.09 * s ], hex );
		m.quad( [ x - W * s, eave - 0.05, D * s ], [ x + W * s, eave - 0.05, D * s ], [ x + W * s, eave, D * s ], [ x - W * s, eave, D * s ], hex );
		m.quad( [ x + W * s, eave - 0.05, D * s ], [ x + W * s, eave - 0.05, - D * s ], [ x + W * s, top, - 0.09 * s ], [ x + W * s, top, 0.09 * s ], hex );
		// The paper's name along its side: a pale band and a dark one.
		m.quad( [ x + 0.222 * s, tall * 0.56, 0.17 * s ], [ x + 0.222 * s, tall * 0.56, - 0.17 * s ], [ x + 0.222 * s, tall * 0.84, - 0.17 * s ], [ x + 0.222 * s, tall * 0.84, 0.17 * s ], 0xe9e6dc );
		m.quad( [ x + 0.223 * s, tall * 0.68, 0.14 * s ], [ x + 0.223 * s, tall * 0.68, - 0.14 * s ], [ x + 0.223 * s, tall * 0.78, - 0.14 * s ], [ x + 0.223 * s, tall * 0.78, 0.14 * s ], DARK );

	}

	m.quad( [ x - W, top, 0.09 ], [ x + W, top, 0.09 ], [ x + W, top, - 0.09 ], [ x - W, top, - 0.09 ], hex );
	m.box( x + 0.1, top + 0.06, 0, 0.13, 0.12, 0.15, 0x7d8488, 'xXYzZ' );
	for ( const s of [ 1, - 1 ] ) {

		m.quad( [ x - 0.17 * s, tall * 0.55, s * 0.214 ], [ x + 0.17 * s, tall * 0.55, s * 0.214 ], [ x + 0.17 * s, tall * 0.93, s * 0.214 ], [ x - 0.17 * s, tall * 0.93, s * 0.214 ], 0xe6e6e0, 'paper' );
		m.box( x, tall * 0.5, s * 0.22, 0.2, 0.03, 0.03, PALE, 'xXyYzZ' );

	}

};

const mailbox = () => made( m => {

	// Blue, its top round, on four feet.
	const hex = 0x2f5487, w = 0.56, d = 0.52;
	for ( const x of [ - 0.22, 0.22 ] ) for ( const z of [ - 0.2, 0.2 ] ) m.box( x, 0.08, z, 0.06, 0.18, 0.06, hex, 'xXzZ' );
	m.box( 0, 0.6, 0, w, 0.88, d, hex, 'xXyzZ' );
	const arc = i => { const k = i / 6 * Math.PI; return [ - Math.cos( k ) * d / 2, 1.04 + Math.sin( k ) * 0.24 ]; };
	for ( let i = 0; i < 6; i ++ ) {

		const [ z0, y0 ] = arc( i ), [ z1, y1 ] = arc( i + 1 ), n = k => [ 0, Math.sin( k / 6 * Math.PI ), - Math.cos( k / 6 * Math.PI ) ];
		m.quad( [ w / 2, y0, z0 ], [ - w / 2, y0, z0 ], [ - w / 2, y1, z1 ], [ w / 2, y1, z1 ], hex, null, [ n( i ), n( i ), n( i + 1 ), n( i + 1 ) ] );
		for ( const s of [ 1, - 1 ] ) m.quad( ...( s > 0 ? [ [ w / 2, 1.04, 0 ], [ w / 2, 1.04, 0 ], [ w / 2, y0, z0 ], [ w / 2, y1, z1 ] ] : [ [ - w / 2, 1.04, 0 ], [ - w / 2, 1.04, 0 ], [ - w / 2, y1, z1 ], [ - w / 2, y0, z0 ] ] ), hex );

	}

	m.box( 0, 1.12, 0.245, 0.42, 0.14, 0.05, 0x26466f, 'xXyYZ' );
	m.words( 'MAIL', [ 0, 0.82, d / 2 + 0.006 ], [ 1, 0, 0 ], 0.17, hex );
	m.box( 0, 0.7, 0, w + 0.012, 0.035, d + 0.012, 0xe8ebf0, 'xXzZ' );

} );

const muni = () => made( m => {

	m.box( 0, 0.06, 0, 0.36, 0.14, 0.3, 0x3a4247 );
	m.box( 0, 0.8, 0, 0.3, 1.4, 0.25, 0x44535f );
	m.box( 0, 1.52, 0.02, 0.36, 0.1, 0.32, 0x2f3940 );
	m.quad( [ - 0.16, 1.6, 0.14 ], [ 0.16, 1.6, 0.14 ], [ 0.16, 1.75, - 0.12 ], [ - 0.16, 1.75, - 0.12 ], 0x16243f );
	m.pipe( [ 0, 1.55, 0 ], [ 0, 1.7, 0 ], 0.03, 0x3a4247, 4 );
	// (Its face is to the sidewalk.)
	m.lit( 0.4, () => m.quad( [ 0.1, 1.18, - 0.13 ], [ - 0.1, 1.18, - 0.13 ], [ - 0.1, 1.34, - 0.13 ], [ 0.1, 1.34, - 0.13 ], 0x9fc7a5 ) );
	for ( const s of [ 1, - 1 ] ) m.words( 'PARK', [ 0, 1.0, s * 0.131 ], [ s, 0, 0 ], 0.13, 0x1d6b3f, { wide: 0.28, squeeze: 0.7 } );

} );

const bollard = () => made( m => m.turned( 0, 0, [ [ - 0.2, 0.1 ], [ 0.86, 0.1 ], [ 0.96, 0.075 ], [ 1.0, 0.03 ] ], [ 0x23282b, 0x23282b, 0x23282b ], 8 ).turned( 0, 0, [ [ 0.7, 0.104 ], [ 0.78, 0.104 ] ], 0xb9bfc2, 8, { cap: false } ) );

const cone = ( m, x, z ) => { m.box( x, 0.03, z, 0.38, 0.06, 0.38, 0x20211f ); m.turned( x, z, [ [ 0.05, 0.15 ], [ 0.3, 0.1 ], [ 0.44, 0.07 ], [ 0.7, 0.025 ] ], [ 0xe06a2b, 0xf3f1ea, 0xe06a2b ], 8 ); };
// The steam pipes' orange and white chimney over a hole in the road, its cones round it.
const chimney = far => made( m => {

	const bands = [ [ 0, 0.36 ], [ 0.45, 0.33 ], [ 0.9, 0.31 ], [ 1.35, 0.3 ], [ 1.8, 0.3 ], [ 2.25, 0.3 ], [ 2.7, 0.3 ], [ 3.1, 0.3 ], [ 3.1, 0.25 ], [ 2.8, 0.24 ] ];
	m.turned( 0, 0, bands, [ 0xe06a2b, 0xf5f2ea, 0xe06a2b, 0xf5f2ea, 0xe06a2b, 0xf5f2ea, 0xe06a2b, 0xe06a2b, 0x1a1a1a ], far ? 7 : 14 );
	if ( far ) return;
	m.box( 0, 0.05, 0, 1.05, 0.1, 1.05, 0x3b3d3e );
	for ( const [ x, z ] of [ [ - 0.95, - 0.7 ], [ 0.95, - 0.75 ], [ - 0.9, 0.8 ], [ 0.95, 0.75 ] ] ) cone( m, x, z );

} );

// The city's hydrant: black, silver on top, a thick neck each side.
const hydrant = () => made( m => {

	const body = 0x2a2c2e, top = 0xb9bdbd;
	m.turned( 0, 0, [ [ - 0.1, 0.19 ], [ 0.07, 0.19 ], [ 0.09, 0.125 ], [ 0.52, 0.125 ], [ 0.54, 0.165 ], [ 0.6, 0.165 ], [ 0.64, 0.15 ], [ 0.74, 0.1 ], [ 0.8, 0.035 ], [ 0.86, 0.035 ] ], [ body, body, body, body, top, top, top, top, top ], 10 );
	m.pipe( [ 0, 0.42, 0 ], [ 0, 0.42, 0.24 ], 0.085, top, 8, 0.08 );
	m.pipe( [ 0, 0.42, 0.24 ], [ 0, 0.42, 0.245 ], 0.08, top, 8, 0.01 );
	for ( const s of [ 1, - 1 ] ) { m.pipe( [ 0, 0.42, 0 ], [ s * 0.2, 0.42, 0 ], 0.06, top, 7 ); m.pipe( [ s * 0.2, 0.42, 0 ], [ s * 0.205, 0.42, 0 ], 0.06, top, 7, 0.01 ); }

} );

// The city's steel bench: three seats and their arms.
const bench = () => made( m => {

	const hex = 0x9fa6a9;
	m.box( 0, 0.46, 0.02, 2.05, 0.04, 0.46, hex, 'xXyYzZ', { Y: 'mesh' } );
	m.quad( [ - 1.02, 0.5, - 0.22 ], [ 1.02, 0.5, - 0.22 ], [ 1.02, 0.86, - 0.34 ], [ - 1.02, 0.86, - 0.34 ], 0xd0d6d8, 'mesh' );
	for ( const x of [ - 1.0, - 0.34, 0.34, 1.0 ] ) m.box( x, 0.6, 0.02, 0.035, 0.24, 0.42, 0x7d8487, 'xXYzZ' );
	for ( const x of [ - 0.8, 0.8 ] ) m.box( x, 0.2, 0, 0.09, 0.5, 0.36, 0x6d7478, 'xXzZ' );

} );

/** Every shape's maker, by name: a Making of it, near and (`…-far`) plainer. */
export const KIT = {
	mailbox, muni, bollard, hydrant, post, halal, citybench: bench,
	walk: () => crossing( 'walk' ), hand: () => crossing( 'hand' ),
	kiosk0: () => kiosk( 'poster0', 'poster3' ), kiosk1: () => kiosk( 'poster2', 'poster6' ), kiosk2: () => kiosk( 'poster4', 'poster7' ), kiosk3: () => kiosk( 'poster5', 'poster1' ),
	stand0: () => newsstand( 'poster7' ), stand1: () => newsstand( 'poster3' ),
	hotdogs: () => hotdogs( 0x35598f, YELLOW, 'HOT DOGS', 'PRETZELS' ), sausages: () => hotdogs( 0xb23a35, YELLOW, 'HOT DOGS', 'COLD DRINKS' ),
	rack: () => made( hoop ), rackbike: () => made( m => { hoop( m ); bike( m, 0.1, 0x2f6fb0, - 0.06 ); } ), rackbikes: () => made( m => { hoop( m ); bike( m, 0.11, 0x1d1e20, - 0.06 ); bike( m, - 0.12, 0xb5382a, 0.06 ); } ),
	papers: () => made( m => { newsBox( m, - 0.74, 0xb04038 ); newsBox( m, - 0.25, 0xd3d0c8, 1.02 ); newsBox( m, 0.25, 0x37618f ); newsBox( m, 0.74, 0xd9ab35, 1.04 ); } ),
	papers2: () => made( m => { newsBox( m, - 0.25, 0x3f7a56 ); newsBox( m, 0.25, 0xc56f38, 1.02 ); } ),
};
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
DEPTHS.forEach( ( deep, i ) => {

	both( `shed${ i }`, far => shedBay( deep, { far } ) );
	both( `shed${ i }x`, far => shedBay( deep, { far, braced: true, lit: false } ) );
	both( `shedend${ i }`, far => shedEnd( deep, far, 1 ) );
	both( `shedend${ i }m`, far => shedEnd( deep, far, - 1 ) );

} );
for ( const [ name, make ] of Object.entries( { basket, shedcorner: shedCorner, iron: subwayIron, steel: subwaySteel, signal, chimney, ...PILES } ) ) both( name, make );
[ 'poster2', 'poster5', 'poster0' ].forEach( ( poster, i ) => both( `stop${ i }`, far => shelter( poster, far ) ) );

// A shape the other way round: its left its right.
function mirrored( shape ) {

	const other = shape.clone(), { position, normal } = other.attributes;
	for ( const { array, itemSize } of [ position, normal ] ) for ( let i = 0; i < array.length; i += itemSize ) array[ i ] *= - 1;
	// (Each triangle's corners in the other order too, so that its front stays its front.)
	for ( const { array, itemSize } of Object.values( other.attributes ) ) for ( let i = 0; i < array.length; i += itemSize * 3 ) for ( let k = 0; k < itemSize; k ++ ) [ array[ i + itemSize + k ], array[ i + itemSize * 2 + k ] ] = [ array[ i + itemSize * 2 + k ], array[ i + itemSize + k ] ];
	return other;

}

const shapes = new Map();
/** Those with words on them, by the first part of their name: another city's kit adds its own (paris-kit.js). */
export const WORDED = { station: ( steel, name ) => stationSign( name, { steel: steel === '1' } ), blade };
/** One of them as a geometry (made as it's first asked for, and kept): a kit's name, or one with words on it: 'blade:7 Av'. */
export function shapeOf( name ) {

	const right = { signalleft: 'signal', feuleft: 'feu', shingoleft: 'shingo' }[ name ];
	if ( right && ! shapes.has( name ) ) shapes.set( name, mirrored( shapeOf( right ) ) );
	if ( ! shapes.has( name ) ) { const [ sort, ...words ] = name.split( ':' ); shapes.set( name, ( WORDED[ sort ] && words.length ? WORDED[ sort ]( ...words ) : KIT[ name ]() ).done() ); }
	return shapes.get( name );

}
