import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// The flags on their poles along First Avenue, before the United Nations (season-plan.js says where: a line of them from 42nd Street to
// 48th), made here in code and painted with new-york-paint.js's one material, so that they go in the same one draw as the rest of the
// street's things (new-york-kerb.js). Real countries' flags, those that are bands, crosses and discs, by the alphabet from 48th
// Street down, as they stand there, and over again. Each stands on y = 0; the flag flies to +x.

const RED = 0xc8202f, WHITE = 0xf2f1ec, BLUE = 0x1f4a9c, NAVY = 0x1c2c5e, GREEN = 0x0f7a45, YELLOW = 0xf4c52c, BLACK = 0x1c1b1b, ORANGE = 0xe8772a, SKY = 0x5aa7d8, WINE = 0x86222e;
const LONG = 1.95, HIGH = 1.3, TALL = 9.4;

// How a flag's drawn: | upright bands from the pole out, = level bands from the top down (each a colour, or [ colour, how wide ]); + a cross ( ground, cross, and
// its inner cross ), o a disc on what's under it, > a wedge at the pole.
export const FLAGS = [
	[ 'Armenia', '=', [ RED, BLUE, ORANGE ] ], [ 'Austria', '=', [ RED, WHITE, RED ] ], [ 'Bahamas', '=', [ SKY, YELLOW, SKY ], '>', BLACK ], [ 'Bangladesh', '=', [ GREEN ], 'o', RED ],
	[ 'Belgium', '|', [ BLACK, YELLOW, RED ] ], [ 'Benin', '=', [ YELLOW, RED ], '|', GREEN ], [ 'Botswana', '=', [ [ SKY, 9 ], [ WHITE, 1 ], [ BLACK, 4 ], [ WHITE, 1 ], [ SKY, 9 ] ] ], [ 'Bulgaria', '=', [ WHITE, GREEN, RED ] ],
	[ 'Chad', '|', [ NAVY, YELLOW, RED ] ], [ 'Colombia', '=', [ [ YELLOW, 2 ], BLUE, RED ] ], [ 'Costa Rica', '=', [ BLUE, WHITE, [ RED, 2 ], WHITE, BLUE ] ], [ 'Côte d’Ivoire', '|', [ ORANGE, WHITE, GREEN ] ],
	[ 'Czechia', '=', [ WHITE, RED ], '>', BLUE ], [ 'Denmark', '+', [ RED, WHITE ] ], [ 'Estonia', '=', [ BLUE, BLACK, WHITE ] ], [ 'Finland', '+', [ WHITE, BLUE ] ],
	[ 'France', '|', [ NAVY, WHITE, RED ] ], [ 'Gabon', '=', [ GREEN, YELLOW, BLUE ] ], [ 'Gambia', '=', [ [ RED, 6 ], WHITE, [ BLUE, 4 ], WHITE, [ GREEN, 6 ] ] ], [ 'Germany', '=', [ BLACK, RED, YELLOW ] ],
	[ 'Guinea', '|', [ RED, YELLOW, GREEN ] ], [ 'Hungary', '=', [ RED, WHITE, GREEN ] ], [ 'Iceland', '+', [ BLUE, WHITE, RED ] ], [ 'Indonesia', '=', [ RED, WHITE ] ],
	[ 'Ireland', '|', [ GREEN, WHITE, ORANGE ] ], [ 'Italy', '|', [ GREEN, WHITE, RED ] ], [ 'Jamaica', '=', [ GREEN, [ YELLOW, 0.5 ], GREEN ], '>', BLACK ], [ 'Japan', '=', [ WHITE ], 'o', RED ],
	[ 'Kuwait', '=', [ GREEN, WHITE, RED ], '>', BLACK ], [ 'Latvia', '=', [ [ WINE, 2 ], WHITE, [ WINE, 2 ] ] ], [ 'Lithuania', '=', [ YELLOW, GREEN, RED ] ], [ 'Luxembourg', '=', [ RED, WHITE, SKY ] ],
	[ 'Madagascar', '=', [ RED, GREEN ], '|', WHITE ], [ 'Mali', '|', [ GREEN, YELLOW, RED ] ], [ 'Mauritius', '=', [ RED, BLUE, YELLOW, GREEN ] ], [ 'Monaco', '=', [ RED, WHITE ] ],
	[ 'Netherlands', '=', [ RED, WHITE, BLUE ] ], [ 'Nigeria', '|', [ GREEN, WHITE, GREEN ] ], [ 'Norway', '+', [ RED, WHITE, NAVY ] ], [ 'Palau', '=', [ SKY ], 'o', YELLOW ],
	[ 'Peru', '|', [ RED, WHITE, RED ] ], [ 'Poland', '=', [ WHITE, RED ] ], [ 'Romania', '|', [ BLUE, YELLOW, RED ] ], [ 'Sierra Leone', '=', [ GREEN, WHITE, SKY ] ],
	[ 'Sudan', '=', [ RED, WHITE, BLACK ], '>', GREEN ], [ 'Sweden', '+', [ BLUE, YELLOW ] ], [ 'Thailand', '=', [ RED, WHITE, [ NAVY, 2 ], WHITE, RED ] ], [ 'Ukraine', '=', [ BLUE, YELLOW ] ],
	[ 'United Arab Emirates', '=', [ GREEN, WHITE, BLACK ], '|', RED ], [ 'Yemen', '=', [ RED, WHITE, BLACK ] ],
];

const flag = ( [ , kind, colours, over, tint ], turn, far ) => {

	const m = new Making(), top = TALL - 0.12, steps = far ? 2 : 6;
	m.pipe( [ 0, 0, 0 ], [ 0, TALL, 0 ], far ? 0.07 : 0.075, 0xe4e6e6, far ? 3 : 6, 0.045 );
	if ( far ) m.box( 0, TALL + 0.05, 0, 0.16, 0.16, 0.16, 0xc9a24a ); else { m.lump( [ 0, TALL + 0.08, 0 ], [ 0.11, 0.11, 0.11 ], 0xc9a24a, { sides: 6, rows: 4 } ); m.box( 0, 0.12, 0, 0.3, 0.24, 0.3, 0xb9bbb8 ); }
	// (A place on the cloth, u out from the pole, v down: it ripples, more the further out, and hangs a little.)
	const at = ( u, v, lift = 0 ) => { const s = u * LONG; return [ 0.06 + s * ( 0.985 - 0.02 * u ), top - v * HIGH - 0.16 * u * u - 0.03 * Math.sin( u * 6 + turn ), Math.sin( u * 7.4 + v * 0.7 + turn ) * 0.13 * Math.min( 1, u * 2.4 ) + lift ]; };
	const both = ( a, b, c, d, hex ) => { m.quad( a, b, c, d, hex ); m.quad( b, a, d, c, hex ); };
	// (Part of it, in so many pieces along as follow its folds.)
	const patch = ( u0, u1, v0, v1, hex, lift = 0 ) => {

		const n = Math.max( 1, Math.round( ( u1 - u0 ) * steps ) );
		for ( let i = 0; i < n; i ++ ) {

			const a = u0 + ( u1 - u0 ) * i / n, b = u0 + ( u1 - u0 ) * ( i + 1 ) / n;
			if ( ! lift ) both( at( a, v1 ), at( b, v1 ), at( b, v0 ), at( a, v0 ), hex );
			else { m.quad( at( a, v1, lift ), at( b, v1, lift ), at( b, v0, lift ), at( a, v0, lift ), hex ); m.quad( at( b, v1, - lift ), at( a, v1, - lift ), at( a, v0, - lift ), at( b, v0, - lift ), hex ); }

		}

	};

	if ( kind === '+' ) {

		const [ ground, cross, inner ] = colours;
		patch( 0, 1, 0, 1, ground );
		for ( const [ hex, half, lift ] of [ [ cross, inner ? 0.125 : 0.09, 0.012 ], ...( inner ? [ [ inner, 0.062, 0.024 ] ] : [] ) ] ) { patch( 0, 1, 0.5 - half, 0.5 + half, hex, lift ); patch( 0.36 - half * HIGH / LONG, 0.36 + half * HIGH / LONG, 0, 1, hex, lift ); }

	} else {

		const bands = colours.map( band => Array.isArray( band ) ? band : [ band, 1 ] ), all = bands.reduce( ( sum, [ , w ] ) => sum + w, 0 );
		let from = 0;
		for ( const [ hex, w ] of bands ) { const to = from + w / all; if ( kind === '|' ) patch( from, to, 0, 1, hex ); else patch( 0, 1, from, to, hex ); from = to; }

	}

	if ( over === '|' ) patch( 0, 0.3, 0, 1, tint, 0.012 );
	if ( over === '>' ) for ( const z of [ 0.012, - 0.012 ] ) { const a = at( 0, 0, z ), b = at( 0, 1, z ), c = at( 0.36, 0.5, z ); if ( z > 0 ) m.quad( b, c, c, a, tint ); else m.quad( c, b, a, c, tint ); }
	if ( over === 'o' ) for ( const z of [ 0.012, - 0.012 ] ) for ( let i = 0, n = far ? 3 : 6; i < n; i ++ ) {

		// (The disc in strips from left to right.)
		const x = k => - Math.cos( k / n * Math.PI ) * 0.3, h = k => Math.sin( k / n * Math.PI ) * 0.3, u = k => 0.48 + x( k ) * HIGH / LONG;
		const [ a, b, c, d ] = [ at( u( i ), 0.5 + h( i ), z ), at( u( i + 1 ), 0.5 + h( i + 1 ), z ), at( u( i + 1 ), 0.5 - h( i + 1 ), z ), at( u( i ), 0.5 - h( i ), z ) ];
		if ( z > 0 ) m.quad( a, b, c, d, tint ); else m.quad( b, a, d, c, tint );

	}

	return m;

};

for ( const [ i, spec ] of FLAGS.entries() ) { KIT[ `nationflag${ i }` ] = () => flag( spec, i * 1.7, false ); KIT[ `nationflag${ i }-far` ] = () => flag( spec, i * 1.7, true ); }
