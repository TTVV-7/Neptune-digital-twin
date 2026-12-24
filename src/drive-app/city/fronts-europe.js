import { Color } from 'three';
import { chance, frontTools, SMALL_THINGS } from './front-tools.js';
import { balcony, BARS, RAIL, strip } from './ironwork.js';
import { PLAIN } from './walls.js';

// Street fronts for the rest of Europe's old cities, built out from the wall as fronts-rome.js does Rome's:
//   wien      the plastered apartment houses of Vienna, Berlin, Prague, Budapest and Munich: white window heads and ledges, a bay (an Erker)
//             standing out over the street now and then, a deep cornice;
//   eixample  Barcelona's, Madrid's and Valencia's: an iron balcony at every tall door, glazed galleries, a balustrade along the roof;
//   gracht    Amsterdam's canal houses, and their like from Bruges to Copenhagen: a door up a flight of steps, and a gable of its own on
//             each, stepped, necked, bell-shaped or straight, with the hoist's beam sticking out of it;
//   fachwerk  Alsace's, Franconia's and York's half-timbered houses: each floor standing out a little past the one under it, geraniums at
//             the windows;
//   lauben    Bern's sandstone houses, that stand over the sidewalk on round arches, their piers leaning out at the foot, under very wide eaves;
//   portici   Bologna's, on columns, in red and ochre plaster;
//   gallarija Valletta's, of honey limestone, with closed balconies of painted wood standing out over the street on stone brackets.
// The pictures are make-walls.py's styles of the same names; shops are roma_trim's (stone frames) and ldn_trim's (painted wood).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// A style's tiles, in walls.js's order.
const GROUND = 0, UPPER = 1, UPPER2 = 2, WAY_IN = 3, TOP = 4, NOBLE = 5;
const STUCK = new Color( '#efe9da' ), CARVED = new Color( '#ddd2bc' ), LIJST = new Color( '#ece8dc' ), SANDSTONE = new Color( '#d6c9ae' ), BLUESTONE = new Color( '#83888a' );
const IRON = new Color( '#17191b' ), GREEN = new Color( '#22352c' ), LEAD = new Color( '#6f7a7c' ), OAK = new Color( '#4a3a2e' ), SOFFIT = new Color( '#cfcbbd' ), RED = new Color( '#c8242b' ), CROSS = new Color( '#f4f1ea' ), LEAVES = new Color( '#4d6a35' ), LID = new Color( '#857d6d' ), BLOOM = [ '#b8323a', '#c94a5a', '#d8606a', '#a92e4a' ].map( c => new Color( c ) ), COPPER = new Color( '#7fa593' ), FLAT = [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ] ];

// part: metres of front to one picture. head, sill: how high they are in a storey, column by column, as fronts-rome.js has them.
const KINDS = {
	wien: { part: 4.7, head: { [ NOBLE ]: 0.763, [ UPPER ]: 0.832 }, sill: { [ NOBLE ]: 0.131, [ UPPER ]: 0.156, [ UPPER2 ]: 0.156 } },
	eixample: { part: 4.9 },
	gracht: { part: 1.85 },
	fachwerk: { part: 3.4 },
	// (half, spring, rise: the arch in the ground floor's picture, as shares of a bay's width and of a storey: make-walls.py's arcade_tile.)
	lauben: { part: 4, half: 1.36 / 3.6, spring: 1.5 / 3.2, rise: 1.1 / 3.2 },
	portici: { part: 3.9, half: 1.44 / 3.6, spring: 1.86 / 3.2, rise: 0.98 / 3.2, columns: true },
	// (box: where the closed balcony is in the upper floors' picture, along and up.)
	gallarija: { part: 4.3, box: [ 0.85 / 3.6, 2.75 / 3.6, 0.4 / 3.2, 2.54 / 3.2 ] },
};
export const EUROPE = new Set( Object.keys( KINDS ) );
// The windows across a tile, as shares of its width.
const WINDOWS = { wien: [ [ 0.139, 0.361 ], [ 0.639, 0.861 ] ], eixample: [ [ 0.144, 0.356 ], [ 0.644, 0.856 ] ] };

// ctx and street: fronts.js's raiseFront.
export function raiseEurope( ctx, a, b, street ) {

	const { walls, plain, iron, kit, name, tint, storey, eave, seed, index, roof } = ctx, kind = KINDS[ name ];
	const tools = frontTools( ctx, a, b, street ), { L, spot, high, tile, face, cells, block, joined, grow, room, shops, stand } = tools, shade = new Color();
	if ( name === 'gracht' ) return canalHouse();
	if ( name === 'fachwerk' ) return timbered();
	if ( kind.spring ) return arcaded();
	if ( kind.box ) return boxed();
	const stone = new Color().copy( name === 'wien' ? STUCK : CARVED ).lerp( tint, name === 'wien' ? 0.12 : 0.3 );
	const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, tight = W < 3.1, flip = seed % 2 === 1;
	const door = n === 1 ? - 1 : Math.min( n - 1, Math.floor( n * ( 0.3 + 0.4 * chance( index, 1 ) ) ) );
	const some = shops ? 1 : name === 'eixample' ? 0.75 : chance( index, 5 ) < 0.4 ? 0.4 : 0;
	// A bay standing out over the street, over the door or a part from either end: from the first floor up to the last but one.
	const bay = bayAt(), deep = Math.min( name === 'wien' ? 0.85 : 0.95, room + 1.2 );
	const steps = [], balconies = [], near = ! TOUCH && Math.hypot( a.x, a.y ) < SMALL_THINGS;
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, { g, first, left } = stand( u0, u1 ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
		steps.push( { g, first, left } );
		if ( tight ) {

			const half = W > 1.5 ? cells( k, 0, 1, 0, 0.5 ) : cells( k, 0, 1, 0, 0.06 );
			face( u0, 0, u1, 0, g, first, half, tile( left, name === 'eixample' ? UPPER : GROUND ) );
			for ( let w = 1; w < left; w ++ ) face( u0, 0, u1, 0, up( w ), up( w + 1 ), half, tile( left - w + 1, w === left - 1 && left > 2 ? TOP : UPPER ) );
			continue;

		}
		const wide = 1 + seed % 2, one = Math.floor( ( k + seed ) / wide ), whose = seed + one * 131, roll = chance( index + one, 6 );
		const what = k === door ? tile( left, WAY_IN ) : name === 'eixample' ? tile( left, GROUND, undefined, whose )
			: chance( index + one, 7 ) < some && kit.has( 'roma_trim' ) ? tile( left, roll < 0.72 ? 0 : 1, kit.base( 'roma_trim' ), whose ) : tile( left, GROUND );
		face( u0, 0, u1, 0, g, first, cells( k ), what );
		for ( let w = 1; w < left; w ++ ) {

			const top = w === left - 1 && left > 2, column = top ? TOP : w === 1 && left > 3 ? NOBLE : name === 'wien' ? w < 3 ? UPPER : UPPER2 : ( w + seed ) % 2 ? UPPER : UPPER2;
			const y0 = up( w ), y1 = up( w + 1 ), wears = tile( left - w + 1, column ), box = flip ? cells( k, 0, 1, 1, 0 ) : cells( k );
			if ( k === bay && ! top && deep > 0.4 ) { oriel( k, w, y0, y1, wears, box, left ); continue; }
			face( u0, 0, u1, 0, y0, y1, box, wears );
			if ( TOUCH || w > 5 ) continue;
			if ( name === 'wien' ) { if ( near && w < 4 ) windows( k, w, column, y0, y1 - y0 ); } else if ( near || w < 3 ) balconies.push( [ k, w, y0, top ] );

		}

	}

	if ( ! tight || L > 2 ) dress();
	return { laid: [], hedges: [] };

	function bayAt() {

		if ( n < 3 || tight || roof?.gable || ctx.floors < 4 || chance( index, 11 ) > ( name === 'wien' ? 0.34 : 0.4 ) ) return - 1;
		return name === 'eixample' ? Math.floor( n / 2 ) : chance( index, 12 ) < 0.5 ? door : chance( index, 13 ) < 0.5 ? 1 : n - 2;

	}

	// One floor of the bay: its front with the wall's own picture on it, its two cheeks; a skirt under the lowest and a lid on the highest.
	function oriel( k, w, y0, y1, wears, box, left ) {

		const u0 = ( k + 0.08 ) * W, u1 = ( k + 0.92 ) * W, gallery = name === 'eixample';
		// (The strips of wall left either side of it.)
		face( k * W, 0, u0, 0, y0, y1, cells( k, 0, 1, 0, 0.08 ), wears );
		face( u1, 0, ( k + 1 ) * W, 0, y0, y1, cells( k, 0, 1, 0.92, 1 ), wears );
		if ( gallery ) glazed( u0, u1, y0, y1 );
		else {

			face( u0, deep, u1, deep, y0, y1, box.map( ( [ u, v ] ) => [ k + 0.03 + ( u - k ) * 0.94, v ] ), wears );
			for ( const [ u, o0, o1, s ] of [ [ u0, 0, deep, 0.4 ], [ u1, deep, 0, 0.42 ] ] ) face( u, o0, u, o1, y0, y1, cells( k, 0, 1, s, s + 0.18 ), wears );

		}
		if ( w === 1 ) {

			const drop = 0.75, i0 = u0 + 0.35, i1 = u1 - 0.35;
			plain.slab( spot( i0, 0.02, y0 - drop ), spot( i1, 0.02, y0 - drop ), spot( u1, deep, y0 ), spot( u0, deep, y0 ), stone );
			plain.tri( spot( u0, 0.02, y0 ), spot( i0, 0.02, y0 - drop ), spot( u0, deep, y0 ), FLAT, PLAIN, stone );
			plain.tri( spot( i1, 0.02, y0 - drop ), spot( u1, 0.02, y0 ), spot( u1, deep, y0 ), FLAT, PLAIN, stone );

		}
		block( u0 - 0.06, u1 + 0.06, 0, deep + 0.08, y0 - 0.08, y0 + 0.1, stone, 'flrtu' );
		if ( w !== left - 2 ) return;
		// Its lid: a balcony for the floor over it, or a little roof of copper.
		block( u0 - 0.1, u1 + 0.1, 0, deep + 0.12, y1 - 0.1, y1 + 0.1, stone, 'flrtu' );
		if ( ! TOUCH && ( gallery || chance( index, 14 ) < 0.6 ) ) {

			const o = deep + 0.02;
			strip( iron, spot( u0, o, y1 + 0.1 ), spot( u1, o, y1 + 0.1 ), 0.95, u1 - u0, RAIL, IRON );
			for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y1 + 0.1 ), spot( u, o, y1 + 0.1 ), 0.95, o, RAIL, IRON );

		} else {

			const y = y1 + 0.1, t = y + 1.05, m0 = u0 + 0.9, m1 = u1 - 0.9;
			plain.slab( spot( u0 - 0.06, deep + 0.08, y ), spot( u1 + 0.06, deep + 0.08, y ), spot( m1, 0.02, t ), spot( m0, 0.02, t ), COPPER );
			plain.tri( spot( u0 - 0.06, 0, y ), spot( u0 - 0.06, deep + 0.08, y ), spot( m0, 0.02, t ), FLAT, PLAIN, COPPER );
			plain.tri( spot( u1 + 0.06, deep + 0.08, y ), spot( u1 + 0.06, 0, y ), spot( m1, 0.02, t ), FLAT, PLAIN, COPPER );

		}

	}

	// A tribuna: a gallery all of small panes in white wood, on a carved ledge.
	function glazed( u0, u1, y0, y1 ) {

		const sill = y0 + 0.75, head = y1 - 0.42, glass = tile( 3, GROUND ), pane = ( s, t ) => [ [ s, 0.2 ], [ t, 0.2 ], [ t, 0.62 ], [ s, 0.62 ] ];
		for ( const [ a0, o0, a1, o1 ] of [ [ u0, deep, u1, deep ], [ u0, 0, u0, deep ], [ u1, deep, u1, 0 ] ] ) {

			face( a0, o0, a1, o1, sill, head, pane( 0.58, 0.9 ), glass, LIJST );
			for ( const [ p, q ] of [ [ y0, sill ], [ head, y1 ] ] ) plain.slab( spot( a0, o0, p ), spot( a1, o1, p ), spot( a1, o1, q ), spot( a0, o0, q ), stone );

		}
		const bars = Math.max( 3, Math.round( ( u1 - u0 ) / 0.75 ) );
		for ( let i = 0; i <= bars; i ++ ) { const u = u0 + ( u1 - u0 ) * i / bars; block( u - 0.045, u + 0.045, deep, deep + 0.05, sill, head, LIJST, TOUCH ? 'f' : 'flr' ); }
		block( u0, u1, deep, deep + 0.05, sill + ( head - sill ) * 0.7, sill + ( head - sill ) * 0.7 + 0.08, LIJST, 'ftu' );
		block( u0 - 0.03, u1 + 0.03, 0, deep + 0.1, sill - 0.1, sill, stone, 'flrtu' );

	}

	// What stands out round one floor's two windows (wien): a head with a gable or a flat ledge, a sill, a balcony here and there.
	function windows( k, w, column, y, tall ) {

		const at = f => ( k + ( flip ? 1 - f : f ) ) * W;
		WINDOWS.wien.forEach( ( [ from, to ], i ) => {

			const [ p, q ] = [ at( from ), at( to ) ], l = Math.min( p, q ), r = Math.max( p, q ), head = kind.head[ column ], sill = kind.sill[ column ], roll = index * 7 + k * 31 + w * 5 + i;
			if ( head ) {

				const y0 = y + tall * head;
				block( l - 0.22, r + 0.22, 0, 0.3, y0, y0 + 0.11, stone, w === 1 ? 'flru' : 'fu' );
				if ( column === NOBLE && ! i ) {

					const m = ( l + r ) / 2, t = y0 + 0.5;
					plain.tri( spot( l - 0.2, 0.24, y0 + 0.11 ), spot( r + 0.2, 0.24, y0 + 0.11 ), spot( m, 0.24, t - 0.08 ), FLAT, PLAIN, stone );
					plain.slab( spot( l - 0.24, 0.3, y0 + 0.11 ), spot( m, 0.3, t ), spot( m, 0, t + 0.02 ), spot( l - 0.24, 0, y0 + 0.13 ), stone );
					plain.slab( spot( m, 0.3, t ), spot( r + 0.24, 0.3, y0 + 0.11 ), spot( r + 0.24, 0, y0 + 0.13 ), spot( m, 0, t + 0.02 ), stone );

				}

			}
			if ( sill && w < 3 ) block( l - 0.18, r + 0.18, 0, 0.18, y + tall * sill - 0.1, y + tall * sill, stone, w === 1 ? 'flru' : 'fu' );
			void roll;

		} );
		if ( ( w === 1 || w === 2 ) && k !== bay && n > 2 && ( k === door || chance( index * 3 + k, 15 ) < 0.12 ) && chance( index, 16 ) < 0.6 ) balcony( { iron, plain, spot }, ( k + 0.06 ) * W, ( k + 0.94 ) * W, y + 0.06, { out: Math.min( 0.95, room + 1.3 ), high: 1, thick: 0.18, stone, colour: IRON, band: chance( index, 17 ) < 0.6 ? RAIL : BARS } );

	}

	// What runs along the whole front.
	function dress() {

		for ( let k = 0, from = 0; k < n; k ++ ) if ( steps[ k + 1 ]?.first !== steps[ k ].first ) { if ( steps[ k ].left > 1 ) band( steps[ k ].first - 0.24, 0.24, 0.24, from * W, ( k + 1 ) * W ); from = k + 1; }
		if ( ! TOUCH && ! tight ) for ( const [ k, w, y, top ] of balconies ) rails( k, w, y, top );
		const left = Math.max( ...steps.map( s => s.left ) );
		if ( left < 3 || roof?.gable || ! tight && L < 1.5 ) return;
		// The cornice, over its picture's brackets; under a tiled roof it's what the roof sits on. Or the ledge under Barcelona's balustrade.
		if ( name === 'wien' ) { band( eave - storey * 0.145, storey * 0.05, 0.42, 0, L ); band( eave - storey * 0.095, storey * 0.095 + 0.04, 0.62, 0, L ); }
		else band( eave - storey * 0.27, storey * 0.06, 0.4, 0, L );

	}

	function band( y, tall, out, s, t ) {

		const e0 = s > 0 ? 0 : grow( 0, out ), e1 = t < L - 0.01 ? 0 : grow( 1, out );
		plain.slab( spot( s, 0.01, y - 0.1 ), spot( t, 0.01, y - 0.1 ), spot( t + e1, out, y ), spot( s - e0, out, y ), stone );
		plain.slab( spot( s - e0, out, y ), spot( t + e1, out, y ), spot( t + e1, out, y + tall ), spot( s - e0, out, y + tall ), stone );
		plain.slab( spot( s - e0, out, y + tall ), spot( t + e1, out, y + tall ), spot( t, 0, y + tall + 0.03 ), spot( s, 0, y + tall + 0.03 ), stone );
		if ( ! TOUCH ) for ( const [ end, u ] of [ [ 0, s ], [ 1, t ] ] ) if ( ! joined[ end ] && ( end ? t > L - 0.01 : s <= 0 ) ) block( u, u, 0, out, y, y + tall, stone, end ? 'r' : 'l' );

	}

	// Barcelona's balconies: one right across a part on the first floor, a small one to each door on the floors over it.
	function rails( k, w, y, top ) {

		const stretch = w === 1 ? [ [ ( k + 0.05 ) * W, ( k + 0.95 ) * W, 0.85 ] ] : WINDOWS.eixample.map( ( [ p, q ] ) => [ ( k + p - 0.05 ) * W, ( k + q + 0.05 ) * W, top ? 0.36 : 0.58 ] );
		for ( const [ l, r, far ] of stretch ) {

			const out = Math.min( far, room + 1.3 ), thick = 0.13, o = out - 0.04;
			block( l, r, 0, out, y - thick + 0.03, y + 0.03, stone, w < 3 ? 'flru' : 'fu' );
			strip( iron, spot( l + 0.03, o, y + 0.03 ), spot( r - 0.03, o, y + 0.03 ), 1, Math.max( 1, Math.round( ( r - l ) / 0.5 ) ) * 0.5, seed % 3 ? BARS : RAIL, IRON );
			for ( const u of [ l + 0.03, r - 0.03 ] ) strip( iron, spot( u, 0, y + 0.03 ), spot( u, o, y + 0.03 ), 1, 0.5, seed % 3 ? BARS : RAIL, IRON );

		}

	}

	// One canal house, two or three windows wide (or a warehouse, or a pair of them behind one front).
	function canalHouse() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, { g, first, left } = stand( 0, L ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
		const side = seed % 2 ? 0 : n - 1, door = n > 4 ? n >> 1 : side, trim = kit.has( 'ldn_trim' ) ? kit.base( 'ldn_trim' ) : null;
		const gabled = roof?.gable && L < 9.5, old = chance( index, 1 ) < 0.62, half = i => ( i + seed ) % 2 ? [ 0.5, 1 ] : [ 0, 0.5 ];
		const raised = ! shops && room > 1.7 && n > 1 && first - g > 2.2, shop = shops && trim !== null && L > 3;
		if ( shop ) {

			const m = Math.max( 1, Math.round( L / 4.6 ) );
			for ( let i = 0; i < m; i ++ ) face( L * i / m, 0, L * ( i + 1 ) / m, 0, g, first, cells( i ), tile( left, chance( index + i, 4 ) < 0.6 ? 0 : 2, trim, seed + i * 131 ) );
			block( 0.03, L - 0.03, 0, 0.16, first - 0.16, first, LIJST, 'flrtu' );

		} else for ( let i = 0; i < n; i ++ ) face( i * W, 0, ( i + 1 ) * W, 0, g, first, i === door ? cells( i, 0, 1, 0, 0.5 ) : cells( i, 0, 1, 0.5, 1 ), tile( left, raised ? GROUND : WAY_IN ) );
		for ( let w = 1; w < left; w ++ ) {

			const top = w === left - 1 && left > 2 && ! gabled;
			for ( let i = 0; i < n; i ++ ) face( i * W, 0, ( i + 1 ) * W, 0, up( w ), up( w + 1 ), cells( i, 0, 1, ...half( i ) ), tile( left - w + 1, top ? TOP : old ? UPPER : UPPER2 ) );

		}
		if ( ! TOUCH ) {

			// (Its window sills, as far as they're seen from the street; a drainpipe at the seam.)
			for ( let w = 1; w < Math.min( left, 4 ); w ++ ) if ( w < left - 1 || gabled ) block( 0.12 * W, L - 0.12 * W, 0, 0.07, up( w ) + storey * 0.1, up( w ) + storey * 0.128, BLUESTONE, 'ftu' );
			block( L - 0.12, L - 0.02, 0, 0.1, g + 0.2, eave - 0.3, LEAD, 'fl' );
			if ( raised ) stoop( door * W, W, g + ( first - g ) * 0.244 );

		}
		if ( gabled ) gable();
		else if ( left > 2 ) {

			// The straight white cornice, in the middle of it the hoist's beam.
			const out = 0.5, y0 = eave - storey * 0.15;
			block( 0, L, 0, out, y0, eave + 0.06, LIJST, 'flrtu' );
			if ( ! TOUCH && L < 12 ) hoist( L / 2, eave + 0.02 );
			if ( ! roof && L < 9.5 && chance( index, 6 ) < 0.45 ) {

				// (A raised piece over the middle of it, with a round window.)
				const m = L / 2, h = 1.5, wide = Math.min( 1.1, L * 0.24 );
				face( m - wide, 0.05, m + wide, 0.05, eave, eave + h, [ [ 0.5 - wide / 3.6, 0.72 ], [ 0.5 + wide / 3.6, 0.72 ], [ 0.5 + wide / 3.6, 0.98 ], [ 0.5 - wide / 3.6, 0.98 ] ], tile( 1, NOBLE ) );
				pediment( m, wide + 0.12, eave + h, 0.55, 0 );
				plain.slab( spot( m + wide, - 0.2, eave ), spot( m - wide, - 0.2, eave ), spot( m - wide, - 0.2, eave + h ), spot( m + wide, - 0.2, eave + h ), tint );
				for ( const u of [ m - wide, m + wide ] ) block( u, u, - 0.2, 0.05, eave, eave + h, tint, u < m ? 'l' : 'r' );

			}

		}
		return { laid: [], hedges: [] };

	}

	// A half-timbered house: plaster or shops at the foot, then floors each a hand's breadth further out over the street, on the ends of their beams.
	function timbered() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, { g, first, left } = stand( 0, L ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
		const door = n === 1 ? - 1 : chance( index, 1 ) < 0.5 ? 0 : n - 1, half = W < 2.5 ? [ 0, 0.5 ] : [ 0, 1 ], near = ! TOUCH && Math.hypot( a.x, a.y ) < SMALL_THINGS;
		const trim = shops ? [ 'ldn_trim', 'roma_trim' ].find( t => kit.has( t ) ) : null, wood = shade.copy( tint ).lerp( OAK, 0.55 ).clone();
		for ( let k = 0; k < n; k ++ ) {

			const wears = k === door || ( n === 1 && ! trim ) ? tile( left, WAY_IN ) : trim ? tile( left, chance( index + k, 6 ) < 0.6 ? 0 : 2, kit.base( trim ), seed + k * 131 ) : tile( left, GROUND );
			face( k * W, 0, ( k + 1 ) * W, 0, g, first, cells( k ), wears );

		}
		const blooms = chance( index, 7 ) < 0.45 ? BLOOM[ seed % BLOOM.length ] : null, most = room > 1.4 ? chance( index, 8 ) < 0.75 ? 0.3 : 0.12 : 0.04;
		for ( let w = 1, out = 0; w < left; w ++ ) {

			// (The first floor stands out the most, those over it half as much again.)
			const was = out, y0 = up( w ), y1 = up( w + 1 ), wears = tile( left - w + 1, w === left - 1 && left > 2 ? TOP : ( w + seed ) % 2 ? UPPER : UPPER2 );
			if ( w < 4 ) out += w === 1 ? most : most * 0.4;
			const e0 = grow( 0, out ), e1 = grow( 1, out );
			for ( let k = 0; k < n; k ++ ) face( k * W - ( k ? 0 : e0 ), out, ( k + 1 ) * W + ( k < n - 1 ? 0 : e1 ), out, y0, y1, cells( k, 0, 1, ...half ), wears );
			if ( out - was > 0.02 ) plain.slab( spot( - grow( 0, was ), was, y0 ), spot( L + grow( 1, was ), was, y0 ), spot( L + e1, out, y0 ), spot( - e0, out, y0 ), OAK );
			for ( const [ end, u ] of [ [ 0, 0 ], [ 1, L ] ] ) if ( ! joined[ end ] && out > 0.03 ) block( u, u, 0, out, y0, y1, wood, end ? 'r' : 'l' );
			if ( ! blooms || ! near || w > 3 || half[ 1 ] < 1 ) continue;
			for ( let k = 0; k < n; k ++ ) if ( chance( index + k * 7 + w, 9 ) < 0.8 ) {

				const u0 = ( k + 0.215 ) * W, u1 = ( k + 0.785 ) * W, y = y0 + ( y1 - y0 ) * 0.285;
				block( u0, u1, out, out + 0.2, y - 0.02, y + 0.1, LEAVES, 'flru' );
				block( u0 - 0.03, u1 + 0.03, out + 0.02, out + 0.26, y + 0.1, y + 0.24, blooms, 'flrtu' );

			}

		}
		return { laid: [], hedges: [] };

	}

	// A house over the sidewalk: near where a drive starts its arches are open, with a walk behind them, shops along it in the shade; further off they're the picture's.
	function arcaded() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, { g, first, left, low } = stand( 0, L ), up = w => w === left ? eave : first + ( w - 1 ) * storey, tall = first - g;
		const near = ! TOUCH && Math.hypot( a.x, a.y ) < SMALL_THINGS, open = near && W > 2.6 && tall > 2.3 && ( ctx.deep ?? 9 ) > 6.5, bern = name === 'lauben';
		if ( open ) walk();
		else for ( let k = 0; k < n; k ++ ) face( k * W, 0, ( k + 1 ) * W, 0, g, first, cells( k ), tile( left, GROUND ) );
		for ( let w = 1; w < left; w ++ ) for ( let k = 0; k < n; k ++ ) face( k * W, 0, ( k + 1 ) * W, 0, up( w ), up( w + 1 ), flip_( w ) ? cells( k, 0, 1, 1, 0 ) : cells( k ), tile( left - w + 1, w === left - 1 && left > 2 ? TOP : ( w + seed ) % 2 ? UPPER : UPPER2 ) );
		if ( near && left > 1 ) {

			// (The ledge over the arches, a drainpipe at the seam, window sills with their flowers on the first floors.)
			ridge( first - 0.1, 0.2, 0.14 );
			block( L - 0.14, L - 0.04, 0, 0.1, first + 0.1, eave - 0.4, bern ? LEAD : OAK, 'fl' );
			if ( bern ) for ( let w = 1; w < Math.min( left, 3 ); w ++ ) for ( let k = 0; k < n; k ++ ) for ( const [ p, q ] of [ [ 0.144, 0.361 ], [ 0.639, 0.856 ] ] ) {

				const y = up( w ) + ( up( w + 1 ) - up( w ) ) * 0.156, u0 = ( k + p - 0.03 ) * W, u1 = ( k + q + 0.03 ) * W;
				strip( iron, spot( u0, 0.2, y ), spot( u1, 0.2, y ), 0.4, Math.max( 1, Math.round( ( u1 - u0 ) / 0.5 ) ) * 0.5, BARS, IRON );
				if ( chance( index + k * 5 + w * 3 + p, 9 ) < 0.45 ) { block( u0 + 0.05, u1 - 0.05, 0.03, 0.18, y + 0.02, y + 0.26, LEAVES, 'ft' ); block( u0 + 0.03, u1 - 0.03, 0.02, 0.25, y + 0.26, y + 0.4, BLOOM[ ( seed + w ) % BLOOM.length ], 'flrt' ); }

			}
			if ( bern && room > 1.5 && left > 2 && L > 5 && ( street.shop || street.busy ) && chance( index, 20 ) < 0.42 ) flag( L * ( 0.35 + 0.3 * chance( index, 21 ) ), up( 1 ) + storey * 0.62 );

		}
		if ( left > 1 && roof && ! roof.gable && roof.over > 0.4 ) eaves( roof.over + 0.02 );
		return { laid: [], hedges: [] };

		// (Every other house's windows the other way round.)
		function flip_( w ) { return ! bern && ( seed + w ) % 3 === 0; }

		function ridge( y, high_, out ) {

			const e0 = grow( 0, out ), e1 = grow( 1, out ), colour = shade.copy( bern ? tint : CARVED ).lerp( STUCK, 0.35 ).clone();
			plain.slab( spot( - e0, out, y ), spot( L + e1, out, y ), spot( L + e1, out, y + high_ ), spot( - e0, out, y + high_ ), colour );
			plain.slab( spot( - e0, out, y + high_ ), spot( L + e1, out, y + high_ ), spot( L, 0, y + high_ + 0.05 ), spot( 0, 0, y + high_ + 0.05 ), colour );
			plain.slab( spot( 0, 0, y ), spot( L, 0, y ), spot( L + e1, out, y ), spot( - e0, out, y ), colour );
			for ( const [ end, u ] of [ [ 0, 0 ], [ 1, L ] ] ) if ( ! joined[ end ] ) block( u, u, 0, out, y, y + high_, colour, end ? 'r' : 'l' );

		}

		function walk() {

			const mid = 0.5, hf = kind.half, thick = kind.columns ? 0.5 : 0.62, D = Math.min( 2.9, ( ctx.deep ?? 9 ) * 0.4 ), wears = tile( left, GROUND ), N = 10;
			const stone = shade.copy( tint ).lerp( bern ? SANDSTONE : CARVED, 0.25 ).clone(), dim = stone.clone().multiplyScalar( 0.72 ), pale = new Color( bern ? '#bdb7a6' : '#d9c7a2' ), paving = new Color( bern ? '#8f8c84' : '#a08a72' );
			const Y = v => g + v * tall, curve = i => { const c = Math.PI * ( 1 - i / N ); return [ mid + hf * Math.cos( c ), kind.spring + kind.rise * Math.sin( c ) ]; };
			const trims = shops || street.busy || bern ? [ 'roma_trim', 'ldn_trim' ].filter( t => kit.has( t ) ) : [];
			for ( let k = 0; k < n; k ++ ) {

				const at = s => ( k + s ) * W, from = kind.columns ? kind.spring : 0;
				// The wall between the arches (over the columns only its springing up), then from the arch's curve to the floor over it.
				for ( const [ s0, s1 ] of [ [ 0, mid - hf ], [ mid + hf, 1 ] ] ) face( at( s0 ), 0, at( s1 ), 0, Y( from ), first, cells( k, from, 1, s0, s1 ), wears );
				for ( let i = 0; i < N; i ++ ) {

					const [ s0, v0 ] = curve( i ), [ s1, v1 ] = curve( i + 1 );
					walls.slab( spot( at( s0 ), 0, Y( v0 ) ), spot( at( s1 ), 0, Y( v1 ) ), spot( at( s1 ), 0, first ), spot( at( s0 ), 0, first ), tint, [ [ k + s0, v0 ], [ k + s1, v1 ], [ k + s1, 1 ], [ k + s0, 1 ] ], wears );
					plain.slab( spot( at( s0 ), - thick, Y( v0 ) ), spot( at( s1 ), - thick, Y( v1 ) ), spot( at( s1 ), 0, Y( v1 ) ), spot( at( s0 ), 0, Y( v0 ) ), dim );

				}
				if ( ! kind.columns ) {

					plain.slab( spot( at( mid - hf ), 0, g ), spot( at( mid - hf ), - thick, g ), spot( at( mid - hf ), - thick, Y( kind.spring ) ), spot( at( mid - hf ), 0, Y( kind.spring ) ), dim );
					plain.slab( spot( at( mid + hf ), - thick, g ), spot( at( mid + hf ), 0, g ), spot( at( mid + hf ), 0, Y( kind.spring ) ), spot( at( mid + hf ), - thick, Y( kind.spring ) ), dim );

				}
				// What's behind: a shop, a house door.
				const trim = trims.length ? trims[ ( seed + k ) % trims.length ] : null, shop = trim && ( street.shop || chance( index + k, 6 ) < 0.6 );
				face( k * W, - D, ( k + 1 ) * W, - D, g, first, cells( k ), shop ? tile( left, chance( index + k, 7 ) < 0.6 ? 0 : 2, kit.base( trim ), seed + k * 131 ) : tile( left, WAY_IN ), shop ? undefined : pale );

			}
			plain.slab( spot( 0, - D, first - 0.06 ), spot( L, - D, first - 0.06 ), spot( L, - thick, first - 0.06 ), spot( 0, - thick, first - 0.06 ), pale );
			plain.slab( spot( 0, 0, g + 0.02 ), spot( L, 0, g + 0.02 ), spot( L, - D, g + 0.02 ), spot( 0, - D, g + 0.02 ), paving );
			block( 0, 0, - D, 0, g, first, dim, 'r' ), block( L, L, - D, 0, g, first, dim, 'l' );
			if ( g - low > 0.12 ) block( 0, L, 0, 0.3, low - 0.4, ( g + low ) / 2, BLUESTONE, 'flrt' );
			for ( let k = 0; k <= n; k ++ ) {

				const u = k * W, wide = ( mid - hf ) * W;
				if ( kind.columns ) {

					const r = 0.23, x = Math.min( L - r - 0.03, Math.max( r + 0.03, u ) ), o = - thick / 2, top = Y( kind.spring );
					tools.column( x, o, r, g + 0.22, top - 0.3, SANDSTONE );
					block( x - r - 0.09, x + r + 0.09, o - r - 0.09, o + r + 0.09, g, g + 0.22, SANDSTONE, 'fblrt' );
					block( x - r - 0.02, x + r + 0.02, o - r - 0.02, o + r + 0.02, top - 0.34, top - 0.16, SANDSTONE, 'fblru' );
					block( Math.max( 0, u - wide ), Math.min( L, u + wide ), - thick, 0.05, top - 0.16, top + 0.02, SANDSTONE, 'fblru' );
					plain.slab( spot( Math.max( 0, u - wide ), - thick, top ), spot( Math.min( L, u + wide ), - thick, top ), spot( Math.min( L, u + wide ), 0, top ), spot( Math.max( 0, u - wide ), 0, top ), dim );

				} else if ( chance( index, 22 ) < 0.7 && room > 0.8 ) {

					// A pier leaning out into the street at its foot.
					const h = Math.min( 0.36, wide * 0.8 ), u0 = Math.max( 0, u - h ), u1 = Math.min( L, u + h ), foot_ = 0.5, y0 = high( Math.min( L - 0.1, Math.max( 0.1, u ) ), foot_ ) - 0.15, y1 = Y( 0.8 );
					walls.slab( spot( u0, foot_, y0 ), spot( u1, foot_, y0 ), spot( u1, 0.03, y1 ), spot( u0, 0.03, y1 ), tint, [ [ 0.02, 0 ], [ 0.02 + ( u1 - u0 ) / W * 0.6, 0 ], [ 0.02 + ( u1 - u0 ) / W * 0.6, 0.8 ], [ 0.02, 0.8 ] ], wears );
					plain.tri( spot( u0, 0, y0 ), spot( u0, foot_, y0 ), spot( u0, 0.03, y1 ), FLAT, PLAIN, stone );
					plain.tri( spot( u1, foot_, y0 ), spot( u1, 0, y0 ), spot( u1, 0.03, y1 ), FLAT, PLAIN, stone );

				}

			}

		}

		// Under the tiles' overhang (build.js draws that): Bern's boards, curved out from the wall and painted pale, or Bologna's rafters; a gutter along the edge.
		function eaves( out ) {

			const e0 = grow( 0, out ), e1 = grow( 1, out ), y1 = eave - 0.1, y0 = y1 - ( bern ? 0.75 : 0.3 ), colour = bern ? SOFFIT : OAK, m = bern ? 0.42 : 0.5, ym = bern ? y1 - 0.2 : ( y0 + y1 ) / 2;
			plain.slab( spot( 0, 0.01, y0 ), spot( L, 0.01, y0 ), spot( L + e1 * m, out * m, ym ), spot( - e0 * m, out * m, ym ), colour );
			plain.slab( spot( - e0 * m, out * m, ym ), spot( L + e1 * m, out * m, ym ), spot( L + e1, out, y1 ), spot( - e0, out, y1 ), colour );
			plain.slab( spot( - e0, out, y1 ), spot( L + e1, out, y1 ), spot( L + e1, out + 0.05, y1 + 0.17 ), spot( - e0, out + 0.05, y1 + 0.17 ), LEAD );
			if ( ! bern && near ) for ( let u = 0.3; u < L - 0.1; u += 0.65 ) block( u - 0.05, u + 0.05, 0, out - 0.04, y1 - 0.12, y1 - 0.02, OAK, 'flru' );

		}

		// A flag hung out over the street on its pole: red, a white cross on it.
		function flag( u, y ) {

			const far = 2.3, rise = 1.15, size = 1.35, o0 = far - size * 0.98, at = o => y + rise * o / far;
			for ( const s of [ - 1, 1 ] ) {

				const quad = ( p, q, v0, v1, colour, off ) => {

					// (`p`, `q` along the pole from its tip end, `v` down from it: it hangs a little inward.)
					const A = ( o, v ) => spot( u + s * off + Math.sin( o * 3 + v ) * 0.05, o0 + o * size * 0.95, at( o0 + o * size * 0.95 ) - v * size );
					plain.slab( ...( s > 0 ? [ A( q, v1 ), A( p, v1 ), A( p, v0 ), A( q, v0 ) ] : [ A( p, v1 ), A( q, v1 ), A( q, v0 ), A( p, v0 ) ] ), colour );

				};
				quad( 0, 0.5, 0.03, 1, RED, 0.005 ), quad( 0.5, 1, 0.03, 1, RED, 0.005 );
				quad( 0.41, 0.59, 0.2, 0.83, CROSS, 0.02 ), quad( 0.19, 0.81, 0.42, 0.6, CROSS, 0.025 );

			}
			for ( const s of [ - 0.02, 0.02 ] ) { const q = [ spot( u + s, 0, y - 0.02 ), spot( u + s, far, y + rise - 0.02 ), spot( u + s, far, y + rise + 0.03 ), spot( u + s, 0, y + 0.03 ) ]; plain.slab( ...( s < 0 ? q : [ q[ 1 ], q[ 0 ], q[ 3 ], q[ 2 ] ] ), OAK ); }

		}

	}

	// A house of Valletta's: a closed balcony at some of its windows, mostly one over the other up the front, the wall's own picture of one on its front and cheeks.
	function boxed() {

		const n = Math.max( 1, Math.round( L / kind.part ) ), W = L / n, tight = W < 2.9, { g, first, left } = stand( 0, L ), up = w => w === left ? eave : first + ( w - 1 ) * storey;
		const stone = new Color().copy( CARVED ).lerp( tint, 0.55 ), near = Math.hypot( a.x, a.y ) < ( TOUCH ? SMALL_THINGS / 2 : SMALL_THINGS ), deep = Math.min( 0.85, room + 2.6 );	// (A storey up, so they may hang over a narrow sidewalk.)
		const door = n > 1 ? Math.min( n - 1, Math.floor( n * ( 0.3 + 0.4 * chance( index, 1 ) ) ) ) : - 1, some = shops ? 1 : chance( index, 5 ) < 0.3 ? 0.35 : 0;
		const wearing = Array.from( { length: n }, ( _, k ) => ! tight && chance( index * 3 + k, 6 ) < 0.6 ), half = tight ? [ 0, 0.5 ] : [ 0, 1 ];
		if ( ! tight && ! wearing.some( Boolean ) ) wearing[ seed % n ] = true;
		for ( let k = 0; k < n; k ++ ) {

			const shop = chance( index + k, 7 ) < some && kit.has( 'roma_trim' ) && k !== door && ! tight;
			face( k * W, 0, ( k + 1 ) * W, 0, g, first, shop || ! tight ? cells( k ) : cells( k, 0, 1, 0.5, 1 ), k === door && ! tight ? tile( left, WAY_IN ) : shop ? tile( left, chance( index + k, 8 ) < 0.7 ? 0 : 1, kit.base( 'roma_trim' ), seed + k * 131 ) : tile( left, GROUND ) );
			for ( let w = 1; w < left; w ++ ) {

				const top = w === left - 1 && left > 3, box = wearing[ k ] && ! top && ( w === 1 || chance( index + k * 3 + w, 9 ) < 0.72 ), y0 = up( w ), y1 = up( w + 1 ), wears = tile( left - w + 1, top ? TOP : box ? UPPER : UPPER2 );
				face( k * W, 0, ( k + 1 ) * W, 0, y0, y1, cells( k, 0, 1, ...half ), wears );
				if ( box && near && deep > 0.4 && w < 5 ) closed( k, y0, y1, wears );
				else if ( ! box && w === 1 && ! top && near && ! TOUCH && ! tight && chance( index + k, 10 ) < 0.4 ) balcony( { iron, plain, spot }, ( k + 0.1 ) * W, ( k + 0.4 ) * W, y0 + storey * 0.17, { out: Math.min( 0.6, deep ), high: 1, thick: 0.16, stone, colour: IRON, band: chance( index, 17 ) < 0.6 ? RAIL : BARS } );

			}

		}

		// The ledge along the top.
		if ( left > 3 && near ) {

			const y = eave - storey * 0.169, out = 0.34, e0 = grow( 0, out ), e1 = grow( 1, out ), t = y + storey * 0.062;
			plain.slab( spot( 0, 0.01, y - 0.12 ), spot( L, 0.01, y - 0.12 ), spot( L + e1, out, y ), spot( - e0, out, y ), stone );
			plain.slab( spot( - e0, out, y ), spot( L + e1, out, y ), spot( L + e1, out, t ), spot( - e0, out, t ), stone );
			plain.slab( spot( - e0, out, t ), spot( L + e1, out, t ), spot( L, 0, t + 0.05 ), spot( 0, 0, t + 0.05 ), stone );
			for ( const [ end, u ] of [ [ 0, 0 ], [ 1, L ] ] ) if ( ! joined[ end ] ) block( u, u, 0, out, y, t, stone, end ? 'r' : 'l' );

		}

		return { laid: [], hedges: [] };

		function closed( k, y0, y1, wears ) {

			const [ s0, s1, v0, v1 ] = kind.box, u0 = ( k + s0 ) * W, u1 = ( k + s1 ) * W, tall = y1 - y0, b0 = y0 + tall * v0, b1 = y0 + tall * v1, light = ( s1 - s0 ) / 4;
			face( u0, deep, u1, deep, b0, b1, cells( k, v0, v1, s0, s1 ), wears );
			face( u0, 0, u0, deep, b0, b1, cells( k, v0, v1, s0, s0 + light * 2 ), wears );
			face( u1, deep, u1, 0, b0, b1, cells( k, v0, v1, s1 - light * 2, s1 ), wears );
			// Its floor of stone on brackets, its little roof running down to the street.
			block( u0 - 0.08, u1 + 0.08, 0, deep + 0.08, b0 - 0.15, b0, stone, 'flrtu' );
			const o = deep + 0.16, l = u0 - 0.13, r = u1 + 0.13, y = b1 - 0.02, t = b1 + 0.3;
			block( l, r, 0, o, y - 0.07, y, LID, 'flru' );
			plain.slab( spot( l, o, y ), spot( r, o, y ), spot( r - 0.04, 0, t ), spot( l + 0.04, 0, t ), LID );
			plain.tri( spot( l, 0, y ), spot( l, o, y ), spot( l + 0.04, 0, t ), FLAT, PLAIN, LID );
			plain.tri( spot( r, o, y ), spot( r, 0, y ), spot( r - 0.04, 0, t ), FLAT, PLAIN, LID );
			if ( TOUCH ) return;
			for ( const u of [ u0 + 0.22, ( u0 + u1 ) / 2, u1 - 0.22 ] ) {

				const e = b0 - 0.15, d0 = deep * 0.92, d1 = deep * 0.45, p = u - 0.11, q = u + 0.11;
				plain.slab( spot( p, 0, e - 0.62 ), spot( q, 0, e - 0.62 ), spot( q, d1, e - 0.3 ), spot( p, d1, e - 0.3 ), stone );
				plain.slab( spot( p, d1, e - 0.3 ), spot( q, d1, e - 0.3 ), spot( q, d0, e - 0.17 ), spot( p, d0, e - 0.17 ), stone );
				plain.slab( spot( p, d0, e - 0.17 ), spot( q, d0, e - 0.17 ), spot( q, d0, e ), spot( p, d0, e ), stone );
				for ( const [ x, side ] of [ [ p, 0 ], [ q, 1 ] ] ) {

					const A = spot( x, 0, e - 0.62 ), B = spot( x, d1, e - 0.3 ), D = spot( x, d0, e - 0.17 ), E = spot( x, d0, e ), F = spot( x, 0, e );
					for ( const [ i, j, m ] of [ [ A, B, F ], [ B, D, F ], [ D, E, F ] ] ) plain.tri( ...( side ? [ j, i, m ] : [ i, j, m ] ), FLAT, PLAIN, stone );

				}

			}

		}

	}

	// Steps up to the door, side on or straight out, with an iron rail either side.
	function stoop( u0, W, y ) {

		const from = high( u0 + W / 2, 1 ), rise = y - from, l = u0 + W * 0.12, r = u0 + W * 0.88;
		if ( rise < 0.35 || rise > 1.6 ) return;
		const n = Math.max( 2, Math.round( rise / 0.2 ) ), run = 0.27, landing = Math.min( 0.55, room - n * run ), end = landing + ( n - 1 ) * run;
		if ( landing < 0.1 ) return;
		for ( let i = 0; i < n; i ++ ) {

			const o1 = end - i * run, o0 = i === n - 1 ? 0 : o1 - run, y1 = from + rise * ( i + 1 ) / n;
			block( l, r, o0, o1, y1 - rise / n - ( i ? 0 : 0.3 ), y1, BLUESTONE, 'ft' );
			for ( const [ u, s ] of [ [ l, 'l' ], [ r, 'r' ] ] ) block( u, u, 0, o1, y1 - rise / n - ( i ? 0 : 0.3 ), y1, BLUESTONE, s );

		}
		for ( const u of [ l + 0.05, r - 0.05 ] ) {

			strip( iron, spot( u, 0, y ), spot( u, landing, y ), 0.95, 0.5, BARS, GREEN );
			strip( iron, spot( u, landing, y ), spot( u, end, from + rise / n ), 0.95, 1, BARS, GREEN );

		}

	}

	function hoist( u, y ) {

		block( u - 0.07, u + 0.07, 0, 0.95, y - 0.18, y, LIJST, 'flrtu' );
		block( u - 0.03, u + 0.03, 0.78, 0.84, y - 0.34, y - 0.18, IRON, 'flr' );

	}

	// A white top: a flat triangle (0), a round one (1).
	function pediment( m, half, y, tall, round ) {

		const at = k => round ? [ m - half * Math.cos( k / 6 * Math.PI ), y + 0.1 + tall * Math.sin( k / 6 * Math.PI ) ] : [ m + half * ( k / 3 - 1 ), y + 0.1 + tall * ( 1 - Math.abs( k / 3 - 1 ) ) ];
		block( m - half, m + half, - 0.2, 0.2, y - 0.08, y + 0.1, LIJST, 'fblrtu' );
		for ( let k = 0; k < 6; k += round ? 1 : 3 ) {

			const p = at( k ), q = at( k + ( round ? 1 : 3 ) ), c = [ m, y + 0.1 ];
			plain.tri( spot( ...order( p, 0.12 ) ), spot( ...order( c, 0.12 ) ), spot( ...order( q, 0.12 ) ), FLAT, PLAIN, LIJST );
			plain.tri( spot( ...order( c, - 0.2 ) ), spot( ...order( p, - 0.2 ) ), spot( ...order( q, - 0.2 ) ), FLAT, PLAIN, LIJST );
			plain.slab( spot( ...order( p, 0.2 ) ), spot( ...order( q, 0.2 ) ), spot( ...order( q, - 0.2 ) ), spot( ...order( p, - 0.2 ) ), LIJST );

		}

	}

	// The gable over the eaves, tall enough to hide the roof behind it: a step, neck, bell or straight one.
	function gable() {

		const past = 0.04 + roof.past, mid = L / 2, full = L / 2, H = roof.height + 0.55, back = past - 0.32, roll = chance( index, 2 );
		const shape = L < 4 ? roll < 0.5 ? 'bell' : 'spout' : roll < 0.26 ? 'step' : roll < 0.56 ? 'neck' : roll < 0.82 ? 'bell' : 'spout';
		const wears = tile( 1, NOBLE ), cell = ( u, y ) => [ 0.5 + ( u - mid ) / 3.6, Math.min( 1.4, ( y - eave ) / 3.4 ) ];
		// A piece of its brick between two heights, as wide as `w0` each way at its foot and `w1` at its head; its back; what lies along its edges.
		const piece = ( w0, w1, y0, y1, edge = 0 ) => {

			const q = [ [ mid - w0, y0 ], [ mid + w0, y0 ], [ mid + w1, y1 ], [ mid - w1, y1 ] ];
			walls.slab( ...q.map( p => spot( p[ 0 ], past, p[ 1 ] ) ), tint, q.map( p => cell( ...p ) ), wears );
			plain.slab( spot( q[ 1 ][ 0 ], back, y0 ), spot( q[ 0 ][ 0 ], back, y0 ), spot( q[ 3 ][ 0 ], back, y1 ), spot( q[ 2 ][ 0 ], back, y1 ), shade.copy( tint ).multiplyScalar( 0.8 ) );
			for ( const s of [ - 1, 1 ] ) {

				const A = [ mid + s * w0, y0 ], B = [ mid + s * w1, y1 ], colour = edge ? LIJST : tint, o = past + ( edge ? 0.06 : 0 );
				if ( s < 0 ) plain.slab( spot( A[ 0 ], back, A[ 1 ] ), spot( A[ 0 ], o, A[ 1 ] ), spot( B[ 0 ], o, B[ 1 ] ), spot( B[ 0 ], back, B[ 1 ] ), colour );
				else plain.slab( spot( A[ 0 ], o, A[ 1 ] ), spot( A[ 0 ], back, A[ 1 ] ), spot( B[ 0 ], back, B[ 1 ] ), spot( B[ 0 ], o, B[ 1 ] ), colour );
				// (The white strip along the edge, on the face of it.)
				if ( edge ) { const a_ = [ A[ 0 ] - s * edge, A[ 1 ] ], b_ = [ B[ 0 ] - s * edge, B[ 1 ] ]; plain.slab( ...( s < 0 ? [ A, a_, b_, B ] : [ a_, A, B, b_ ] ).map( p => spot( p[ 0 ], o, p[ 1 ] ) ), LIJST ); }

			}

		};
		if ( shape === 'step' ) {

			const n = Math.max( 3, Math.min( 6, Math.round( H / 0.72 ) ) ), top = Math.min( 0.62, full * 0.3 );
			for ( let i = 0; i < n; i ++ ) {

				const w = full - ( full - top ) * i / ( n - 1 ), y0 = eave + H * i / n, y1 = eave + H * ( i + 1 ) / n;
				piece( w, w, y0, y1 );
				const next = i === n - 1 ? 0 : full - ( full - top ) * ( i + 1 ) / ( n - 1 );
				if ( next ) for ( const s of [ - 1, 1 ] ) { const p = mid + s * ( w + 0.05 ), q = mid + s * ( next - 0.02 ); block( Math.min( p, q ), Math.max( p, q ), back - 0.04, past + 0.06, y1 - 0.02, y1 + 0.13, SANDSTONE, 'fblrtu' ); }
				else block( mid - w - 0.05, mid + w + 0.05, back - 0.04, past + 0.06, y1, y1 + 0.14, SANDSTONE, 'fblrt' );

			}

		} else if ( shape === 'neck' ) {

			const neck = Math.max( 0.85, full * 0.46 ), T = H + 0.25;
			// (White scrolls of stone either side, from the wall's corners in to the neck.)
			const curve = [ [ full - 0.02, 0 ], [ full - 0.02, 0.24 ], [ neck + ( full - neck ) * 0.62, 0.42 ], [ neck + ( full - neck ) * 0.28, H * 0.42 ], [ neck + ( full - neck ) * 0.14, H * 0.74 ], [ neck, H * 0.9 ] ];
			piece( neck, neck, eave, eave + T );
			for ( const s of [ - 1, 1 ] ) for ( let i = 0; i + 1 < curve.length; i ++ ) {

				const [ w0, h0 ] = curve[ i ], [ w1, h1 ] = curve[ i + 1 ], A = [ mid + s * neck, eave + h0 ], B = [ mid + s * w0, eave + h0 ], D = [ mid + s * w1, eave + h1 ], E = [ mid + s * neck, eave + h1 ];
				if ( h1 > h0 ) plain.slab( ...( s > 0 ? [ A, B, D, E ] : [ B, A, E, D ] ).map( p => spot( p[ 0 ], past + 0.05, p[ 1 ] ) ), SANDSTONE );
				plain.slab( ...( s > 0 ? [ [ B, 0 ], [ B, 1 ], [ D, 1 ], [ D, 0 ] ] : [ [ B, 1 ], [ B, 0 ], [ D, 0 ], [ D, 1 ] ] ).map( ( [ p, b_ ] ) => spot( p[ 0 ], b_ ? back : past + 0.05, p[ 1 ] ) ), SANDSTONE );

			}
			pediment( mid, neck + 0.14, eave + T, 0.5, chance( index, 3 ) < 0.5 ? 1 : 0 );

		} else if ( shape === 'bell' ) {

			const head = Math.max( 0.7, full * 0.36 ), profile = [ [ 1, 0 ], [ 0.95, 0.12 ], [ 0.7, 0.26 ], [ 0.36, 0.44 ], [ 0.12, 0.66 ], [ 0, 0.86 ], [ 0.03, 1 ] ];
			for ( let i = 0; i + 1 < profile.length; i ++ ) piece( head + ( full - head ) * profile[ i ][ 0 ], head + ( full - head ) * profile[ i + 1 ][ 0 ], eave + H * profile[ i ][ 1 ], eave + H * profile[ i + 1 ][ 1 ], 0.17 );
			pediment( mid, head + 0.14, eave + H, 0.42, 1 );

		} else {

			const top = Math.min( 0.55, full * 0.24 );
			piece( full, full, eave, eave + 0.2, 0.14 );
			piece( full, top, eave + 0.2, eave + H * 0.96, 0.14 );
			piece( top, top, eave + H * 0.96, eave + H + 0.3, 0.12 );
			block( mid - top - 0.08, mid + top + 0.08, back - 0.04, past + 0.08, eave + H + 0.3, eave + H + 0.42, LIJST, 'fblrt' );

		}
		if ( ! TOUCH ) { const o = Math.min( H - 0.4, 2.62 ); block( mid - 0.07, mid + 0.07, past, past + 0.95, eave + o - 0.18, eave + o, LIJST, 'flrtu' ); block( mid - 0.03, mid + 0.03, past + 0.78, past + 0.84, eave + o - 0.34, eave + o - 0.18, IRON, 'flr' ); }

	}

}
// ( A point [ along, up ] and how far out, in spot()'s order. )
const order = ( [ u, y ], out ) => [ u, out, y ];
