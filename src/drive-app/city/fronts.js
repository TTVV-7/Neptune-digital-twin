import { Color } from 'three';
import { PLAIN } from './walls.js';
import { fireEscape } from './ironwork.js';
import { EUROPE, raiseEurope } from './fronts-europe.js';
import { LONDON, raiseLondon } from './fronts-london.js';
import { raiseHaussmann } from './fronts-paris.js';
import { raiseRome, ROME } from './fronts-rome.js';
import { raiseSydney, SYDNEY } from './fronts-sydney.js';
import { NORTH, raiseNorth } from './fronts-north.js';
import { CAPE_TOWN, raiseCapeTown } from './fronts-cape-town.js';
import { raiseTokyo, TOKYO } from './fronts-tokyo.js';
import { raiseMachiya } from './fronts-kyoto.js';
import { MIAMI, raiseMiami } from './fronts-miami.js';
import { INDIA, raiseIndia } from './fronts-india.js';
import { AMERICA, raiseAmerica } from './fronts-america.js';
import { AMERICAS, raiseAmericas } from './fronts-americas.js';
import { ASIA, raiseAsia } from './fronts-asia.js';
import { EAST, raiseEast } from './fronts-east.js';
import { CHICAGO, raiseChicago } from './fronts-chicago.js';
import { ANGELENO, raiseAngeleno } from './fronts-losangeles.js';
import { raiseVegas, VEGAN } from './fronts-vegas.js';

// A street front built out from the wall (regions.js's `fronts`), where a flat picture of one isn't enough
// from the driver's seat: San Francisco's bay windows, the cornice that follows them round, false fronts and gables,
// its garage doors and front steps. place.js says which of a building's walls face a street, with how much room
// before the sidewalk and whether there are shops along it; build.js calls raiseFront() for each of those walls in
// place of drawing it plain. The pictures are make-walls.py's: a house style's `bay` is a bay window opened out flat,
// and `sf_trim` has the friezes, the gable, the shop under the flats and the row of clay tiles.
//
// A front is cut into parts about 3.8 m wide, each with its own ground floor (a garage, a way in, a window, a shop)
// and, over it, either a bay window or a window in the wall.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// A house style's tiles, in walls.js's order.
const GROUND = 0, WINDOW = 1, BLANK = 2, WAY_IN = 3, GARAGE = 4, TOP = 4, BAY_WINDOW = 5;
// sf_trim's.
const FRIEZE = 0, GABLE = 1, SHOP = 2, SHOP_DOOR = 3, TILES = 4;
const WHITE = new Color( '#efede6' ), STEP = new Color( '#a39c92' ), CREAM = new Color( '#e9e1cf' ), PAVED = new Color( '#b1ada3' ), IRON = new Color();
const chance = ( index, k ) => ( ( Math.sin( index * 12.9898 + k * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

// What each kind of house does with its front. bay: how deep, how much of that its slanting sides take (1: 45 degrees, 0.1:
// square); share of fronts with one; `both`: with one over the way in too. frieze: [ foot, head ] in sf_trim's picture.
const KINDS = {
	victorian: { depth: 0.95, slant: 0.85, bays: 0.92, both: 0.12, garage: 0.42, frieze: [ 0.0, 0.5 ], high: 1.15, crown: 0.55, stoop: true, trim: WHITE },
	edwardian: { depth: 0.85, slant: 0.9, bays: 0.95, both: 0.62, garage: 0.6, frieze: [ 0.5, 1 ], high: 0.95, crown: 0.5, stoop: true, trim: WHITE },
	marina: { depth: 0.6, slant: 0.75, bays: 0.72, both: 0.1, garage: 0.97, tiles: 0.6, high: 0.7, crown: 0.16, trim: null },
	sf_flats: { depth: 0.8, slant: 0.85, bays: 0.8, garage: 0.5, frieze: [ 0.5, 1 ], high: 0.85, crown: 0.7, trim: CREAM },
};
export const hasFront = name => name in KINDS || name === 'haussmann' || name === 'machiya' || TOKYO.has( name ) || MIAMI.has( name ) || INDIA.has( name ) || LONDON.has( name ) || AMERICA.has( name ) || SYDNEY.has( name ) || CAPE_TOWN.has( name ) || NORTH.has( name ) || ROME.has( name ) || EUROPE.has( name ) || AMERICAS.has( name ) || ASIA.has( name ) || EAST.has( name ) || CHICAGO.has( name ) || ANGELENO.has( name ) || VEGAN.has( name );

// ctx: { walls, plain, iron (ironwork.js's), kit, name, tint, at (the ground's height), foot, floors, storey, eave, seed, index, roof (a pitched one, or null) }
// a, b: the wall's ends, its outside on the right going from a to b; street: { room (m from the wall to the back of the sidewalk), shop }.
// Returns what's in front of it, for district.js: what it paved ( laid: [ east, north, heading, across, along ] each ) and
// where its hedges go ( [ east, north, foot, heading, thick, tall, length ] ). ( ctx.pots takes its rows of chimney pots: [ east, north, foot, heading, length ]. )
export function raiseFront( ctx, a, b, street ) {

	// (America's own three share styles between them, so they go by whose signs the city wears.)
	if ( ctx.sheet === 'chicago-signs' ) return raiseChicago( ctx, a, b, street );
	if ( ctx.sheet === 'losangeles-signs' ) return raiseAngeleno( ctx, a, b, street );
	if ( ctx.sheet === 'vegas-signs' ) return raiseVegas( ctx, a, b, street );
	if ( ctx.name === 'haussmann' ) return raiseHaussmann( ctx, a, b, street );
	if ( ctx.name === 'machiya' ) return raiseMachiya( ctx, a, b, street );
	if ( TOKYO.has( ctx.name ) ) return raiseTokyo( ctx, a, b, street );
	// (Mumbai has Miami's thirties fronts too, along Marine Drive, without its neon.)
	if ( MIAMI.has( ctx.name ) ) return raiseMiami( ctx.sheet === 'miami-signs' ? ctx : { ...ctx, signs: null }, a, b, street );
	if ( INDIA.has( ctx.name ) ) return raiseIndia( ctx, a, b, street );
	if ( AMERICAS.has( ctx.name ) ) return raiseAmericas( /^(rio|toronto|mexico|buenosaires|saopaulo)-signs$/.test( ctx.sheet ) ? ctx : { ...ctx, signs: null }, a, b, street );
	if ( LONDON.has( ctx.name ) ) return raiseLondon( ctx, a, b, street );
	if ( AMERICA.has( ctx.name ) ) return raiseAmerica( ctx, a, b, street );
	if ( SYDNEY.has( ctx.name ) ) return raiseSydney( ctx, a, b, street );
	if ( CAPE_TOWN.has( ctx.name ) ) return raiseCapeTown( ctx, a, b, street );
	if ( NORTH.has( ctx.name ) ) return raiseNorth( ctx, a, b, street );
	if ( ROME.has( ctx.name ) ) return raiseRome( ctx, a, b, street );
	if ( EUROPE.has( ctx.name ) ) return raiseEurope( ctx, a, b, street );
	if ( ASIA.has( ctx.name ) ) return raiseAsia( ctx, a, b, street );
	if ( EAST.has( ctx.name ) ) return raiseEast( ctx, a, b, street );
	const { walls, plain, iron, kit, name, tint, at, foot, floors, storey, eave, seed, index, roof } = ctx, kind = KINDS[ name ];
	const L = a.distanceTo( b ), ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, nx = uy, ny = - ux;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const own = kit.base( name ), dressing = kit.base( 'sf_trim' );
	const tile = ( n, column, base = own ) => [ base + 256 * Math.max( 1, Math.min( 250, n ) ), seed % 997, column ];
	const trim = kind.trim ?? tint, shade = new Color();
	// (A wall from u0 to u1 that stands `o0` out at one end and `o1` at the other.)
	const face = ( mesh, u0, o0, u1, o1, y0, y1, cells, facade, colour ) => mesh.slab( spot( u0, o0, y0 ), spot( u1, o1, y0 ), spot( u1, o1, y1 ), spot( u0, o0, y1 ), colour, cells, facade );
	const flat = ( u0, o0, u1, o1, y0, y1, colour ) => face( plain, u0, o0, u1, o1, y0, y1, null, PLAIN, colour );
	const box = ( v0, v1, k = 0 ) => [ [ k, v0 ], [ k + 1, v0 ], [ k + 1, v1 ], [ k, v1 ] ];

	const house = name !== 'sf_flats', n = Math.max( 1, Math.round( L / ( L < 9 ? 3.7 : 3.9 ) ) ), W = L / n;
	const flip = seed % 2 === 1, order = k => flip ? n - 1 - k : k;
	const shop = street.shop && storey > 2.4;
	const ground = new Array( n ).fill( GROUND ), bays = new Array( n ).fill( false );
	const has = chance( index, 1 ) < kind.bays && floors > 1 && W > 2.4;
	const door = n === 1 ? 0 : house && n < 4 ? order( n - 1 ) : Math.floor( n / 2 );
	ground[ door ] = WAY_IN;
	if ( ! shop && n > 1 && chance( index, 2 ) < kind.garage ) ground[ order( 0 ) ] = GARAGE;
	else if ( ! shop && n === 1 && name === 'marina' ) ground[ 0 ] = GARAGE;
	if ( n > 5 && kind.garage && ! shop && chance( index, 3 ) < 0.5 ) ground[ order( 1 ) ] = GARAGE;
	const both = chance( index, 4 ) < ( kind.both ?? 0 );
	for ( let k = 0; k < n; k ++ ) bays[ k ] = has && ( n < 3 ? order( k ) === 0 || both && W > 3.2 : house ? k !== door || both : ( k + ( n % 2 ? 0 : flip ? 1 : 0 ) ) % 2 === 0 );
	// Which parts have a fire escape down them: of those with no bay the nearest to the door, and on a long front one more far from it.
	const flush = [ ...bays.keys() ].filter( k => ! bays[ k ] ).sort( ( p, q ) => Math.abs( p - door ) - Math.abs( q - door ) );
	const escapes = floors > 3 && n > 1 && W > 2.6 && ( ! house || chance( index, 7 ) < 0.5 ) ? [ ...new Set( [ flush[ 0 ], ...n > 7 ? [ flush.at( - 1 ) ] : [] ] ) ] : [];
	// (Too little sidewalk to hang over.)
	const out = Math.min( kind.depth, street.room + 1.6 );
	const outline = [ [ 0, 0 ] ];
	// A flight of steps up to the main floor, where there's a front garden to put it in.
	const stoop = kind.stoop && ! shop && ground[ door ] === WAY_IN && street.room > 2.6 && floors > 2 && n > 1 && ! TOUCH;

	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * W, u1 = u0 + W, mid = ( u0 + u1 ) / 2;
		const g0 = at( a.x + ux * u0, a.y + uy * u0 ), g1 = at( a.x + ux * u1, a.y + uy * u1 );
		let g = Math.max( g0, g1, at( a.x + ux * mid, a.y + uy * mid ) ) - 0.06;
		const under = Math.min( floors - 1, Math.max( 0, Math.floor( ( g - foot ) / storey + 0.65 ) ) );
		const first = foot + ( under + 1 ) * storey, left = floors - under;
		g = Math.min( g, first - storey * 0.5 );
		const low = Math.min( g0, g1 ) - 1.5;
		// Its ground floor, and the foundation under that down into the slope.
		const up = stoop && k === door && first - g > 1.2 && first - g < 4.2 && left > 1;
		if ( shop ) face( walls, u0, 0, u1, 0, g, first, box( 0, 1, k ), k === door && n > 2 ? tile( left, WAY_IN ) : tile( left, ( k + seed ) % 2 ? SHOP : SHOP_DOOR, dressing ), tint );
		else if ( ground[ k ] === GARAGE && ! house ) face( walls, u0, 0, u1, 0, g, first, box( 0, 1, k ), tile( left, kit.has( 'edwardian' ) ? GARAGE : GROUND, kit.has( 'edwardian' ) ? kit.base( 'edwardian' ) : own ), tint );
		else face( walls, u0, 0, u1, 0, g, first, box( 0, 1, k ), tile( left, up ? BLANK : ground[ k ] ), tint );
		shade.copy( tint ).lerp( STEP, 0.7 );
		flat( u0, 0, u1, 0, low, g, shade );
		if ( up ) steps( mid, W, first, Math.min( g0, g1 ), street.room, g );

		// Over it: the wall, with a window or a bay in it.
		if ( left < 2 ) continue;
		const bay = bays[ k ] && ! up && eave - first > 2 && out > 0.35;
		const v1 = left - 1;
		if ( bay ) {

			face( walls, u0, 0, u1, 0, first, eave, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left ], [ k, left ] ], tile( left, BLANK ), tint );
			const half = Math.min( W / 2 - 0.12, name === 'marina' ? 1.7 : 1.55 ), s = out * kind.slant, p = [ [ mid - half, 0 ], [ mid - half + s, out ], [ mid + half - s, out ], [ mid + half, 0 ] ], us = [ 0, 0.25, 0.75, 1 ];
			const y0 = first + 0.02;
			for ( let i = 0; i < 3; i ++ ) face( walls, p[ i ][ 0 ], p[ i ][ 1 ], p[ i + 1 ][ 0 ], p[ i + 1 ][ 1 ], y0, eave, [ [ k + us[ i ] + 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, 0 ], [ k + us[ i + 1 ] - 0.001, v1 ], [ k + us[ i ] + 0.001, v1 ] ], tile( v1, BAY_WINDOW ), tint );
			// What carries it: a skirt sloping back to the wall.
			const drop = Math.min( 0.55, ( first - g ) * 0.2 );
			for ( let i = 0; i < 3; i ++ ) {

				const q = p[ i ], r = p[ i + 1 ], inner = u => mid + ( u - mid ) * 0.72;
				plain.slab( spot( inner( q[ 0 ] ), 0.02, y0 - drop ), spot( inner( r[ 0 ] ), 0.02, y0 - drop ), spot( r[ 0 ], r[ 1 ], y0 ), spot( q[ 0 ], q[ 1 ], y0 ), trim );

			}
			outline.push( ...p );

		} else {

			const windows = up ? 1 : 0, column = name === 'sf_flats' ? null : WINDOW;
			if ( windows ) face( walls, u0, 0, u1, 0, first, first + storey, box( 0, 1, k ), tile( left, WAY_IN ), tint );
			const y0 = first + windows * storey, from = 1 + windows;
			if ( column !== null ) { if ( left > from ) face( walls, u0, 0, u1, 0, y0, eave, [ [ k, from ], [ k + 1, from ], [ k + 1, left ], [ k, left ] ], tile( left, column ), tint ); }
			else {

				// (The top floor under the cornice. On a phone a fire escape's in the picture.)
				if ( left > 2 ) face( walls, u0, 0, u1, 0, first, eave - storey, [ [ k, 1 ], [ k + 1, 1 ], [ k + 1, left - 1 ], [ k, left - 1 ] ], tile( left, TOUCH && escapes.includes( k ) ? BLANK : WINDOW ), tint );
				face( walls, u0, 0, u1, 0, eave - storey, eave, box( 0, 1, k ), tile( left, TOP ), tint );

			}
			if ( escapes.includes( k ) && ! TOUCH && ! up && left > 2 ) fireEscape( { iron, spot }, mid - Math.min( 1.4, W / 2 - 0.2 ), mid + Math.min( 1.4, W / 2 - 0.2 ), Array.from( { length: left - 1 }, ( _, i ) => first + 0.12 + i * ( eave - first ) / ( left - 1 ) ), house ? IRON.copy( tint ).multiplyScalar( 0.35 ) : undefined );

		}

	}

	outline.push( [ L, 0 ] );
	if ( ! roof ) edge(); else { if ( roof.gable ) gable(); eaves(); }
	const laid = [], hedges = [];
	if ( street.room > 0.9 && street.room < 14 ) yard();
	return { laid, hedges };

	// The false front over the eave: a frieze and a crown that go round the bays, and a top to look down on.
	function edge() {

		const line = outline.filter( ( q, i ) => ! i || Math.hypot( q[ 0 ] - outline[ i - 1 ][ 0 ], q[ 1 ] - outline[ i - 1 ][ 1 ] ) > 0.02 );
		const y0 = eave - 0.02, tiled = kind.tiles && chance( index, 5 ) < kind.tiles, top = eave + kind.high * ( 0.8 + 0.4 * chance( index, 6 ) );
		const O = grown( line, kind.crown ), F = grown( line, 0.05 );
		let along = 0;
		for ( let i = 0; i + 1 < line.length; i ++ ) {

			const [ p, q ] = [ F[ i ], F[ i + 1 ] ], [ r, s ] = [ O[ i ], O[ i + 1 ] ], l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
			const c0 = along / 3.4, c1 = ( along += l ) / 3.4;
			if ( kind.frieze ) face( walls, ...p, ...q, y0 - 0.12, top, [ [ c0, kind.frieze[ 0 ] + 0.004 ], [ c1, kind.frieze[ 0 ] + 0.004 ], [ c1, kind.frieze[ 1 ] - 0.004 ], [ c0, kind.frieze[ 1 ] - 0.004 ] ], tile( 1, FRIEZE, dressing ), tint );
			else flat( ...p, ...q, y0, top, tint );
			if ( tiled ) {

				// (A skirt of clay tiles along the top of a stucco front.)
				const e = grown( line, 0.55 ), y = top - 0.62;
				walls.slab( spot( ...e[ i ], y ), spot( ...e[ i + 1 ], y ), spot( ...q, top ), spot( ...p, top ), WHITE, [ [ c0, 0.01 ], [ c1, 0.01 ], [ c1, 0.24 ], [ c0, 0.24 ] ], tile( 1, TILES, dressing ) );
				plain.slab( spot( ...p, y - 0.1 ), spot( ...q, y - 0.1 ), spot( ...e[ i + 1 ], y ), spot( ...e[ i ], y ), trim );

			} else {

				const lip = top + ( kind.frieze ? 0.2 : 0.12 );
				if ( ! TOUCH ) plain.slab( spot( ...p, top - 0.12 ), spot( ...q, top - 0.12 ), spot( ...s, top ), spot( ...r, top ), trim );
				flat( ...r, ...s, top, lip, trim );
				plain.slab( spot( ...r, lip ), spot( ...s, lip ), spot( ...line[ i + 1 ], lip + 0.03 ), spot( ...line[ i ], lip + 0.03 ), trim );

			}

		}

		// (Its back, and the thickness of it, seen from the hill behind.)
		const crown = tiled ? top : top + ( kind.frieze ? 0.23 : 0.15 );
		plain.slab( spot( 0, 0.02, crown ), spot( L, 0.02, crown ), spot( L, - 0.3, crown ), spot( 0, - 0.3, crown ), trim );
		plain.slab( spot( L, - 0.3, eave ), spot( 0, - 0.3, eave ), spot( 0, - 0.3, crown ), spot( L, - 0.3, crown ), tint );
		for ( const [ u, from, to ] of [ [ 0, - 0.3, 0.02 ], [ L, 0.02, - 0.3 ] ] ) plain.slab( spot( u, from, eave ), spot( u, to, eave ), spot( u, to, crown ), spot( u, from, crown ), tint );

	}

	// Under a gable: shingles cut like scales, a pair of windows under a sunburst, white boards along the slopes.
	function gable() {

		const { height, over } = roof, half = L / 2, mid = L / 2, rise = u => eave + height * ( 1 - Math.abs( u - mid ) / half ) - 0.12;
		const wide = Math.min( 1.75, half * 0.62 ), at_ = ( u, y ) => spot( u, 0.05 + roof.past, y ), cell = ( u, y ) => [ 0.5 + ( u - mid ) / 3.55, Math.min( 0.995, ( y - eave ) / 3.2 + 0.005 ) ];
		const q = [ [ mid - wide, eave + 0.02 ], [ mid + wide, eave + 0.02 ], [ mid + wide, rise( mid + wide ) ], [ mid, rise( mid ) ], [ mid - wide, rise( mid - wide ) ] ], tile_ = tile( 1, GABLE, dressing );
		for ( let i = 1; i < 4; i ++ ) walls.tri( at_( ...q[ 0 ] ), at_( ...q[ i ] ), at_( ...q[ i + 1 ] ), [ cell( ...q[ 0 ] ), cell( ...q[ i ] ), cell( ...q[ i + 1 ] ) ], tile_, tint );
		// The boards along the slopes, out at the roof's edge.
		const reach = 0.42, e = over + roof.past + 0.03;
		for ( const side of [ - 1, 1 ] ) {

			const foot_ = mid + side * ( half + over ), low = eave - 0.1, peak = eave + height;
			const A = spot( foot_, e, low - 0.18 ), B = spot( mid, e, peak - reach ), C = spot( mid, e, peak + 0.06 ), D = spot( foot_, e, low + 0.1 );
			if ( side < 0 ) plain.slab( A, B, C, D, trim ); else plain.slab( B, A, D, C, trim );

		}

	}

	// Under a sloping roof: a moulding across at the eave, that goes round the bay.
	function eaves() {

		const line = outline, O = grown( line, 0.3 );
		for ( let i = 0; i + 1 < line.length; i ++ ) {

			const [ p, q_ ] = [ line[ i ], line[ i + 1 ] ], [ r, s ] = [ O[ i ], O[ i + 1 ] ];
			if ( Math.hypot( p[ 0 ] - q_[ 0 ], p[ 1 ] - q_[ 1 ] ) < 0.02 ) continue;
			if ( ! TOUCH ) plain.slab( spot( ...p, eave - 0.3 ), spot( ...q_, eave - 0.3 ), spot( ...s, eave - 0.12 ), spot( ...r, eave - 0.12 ), trim );
			flat( ...r, ...s, eave - 0.12, eave + 0.1, trim );
			plain.slab( spot( ...r, eave + 0.1 ), spot( ...s, eave + 0.1 ), spot( ...q_, eave + 0.2 ), spot( ...p, eave + 0.2 ), trim );

		}

	}

	// Between it and the sidewalk: concrete up to the garage and the door, and a low clipped hedge behind a kerb
	// along the rest.
	function yard() {

		const end = street.room + 0.5, parts = Math.max( 1, Math.round( end / 3 ) );
		const high = ( u, o ) => at( a.x + ux * u + nx * o, a.y + uy * u + ny * o );
		const ways = ground.flatMap( ( what, k ) => what === GARAGE || shop || street.room < 1.6 ? [ [ k * W, ( k + 1 ) * W ] ] : k === door ? [ [ ( k + 0.5 ) * W - 0.75, ( k + 0.5 ) * W + 0.75 ] ] : [] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		for ( const [ u0, u1 ] of ways ) {

			for ( let i = 0; i < parts; i ++ ) {

				const o0 = end * i / parts, o1 = end * ( i + 1 ) / parts, y = ( u, o ) => high( u, o ) + 0.07;
				plain.slab( spot( u0, o1, y( u0, o1 ) ), spot( u1, o1, y( u1, o1 ) ), spot( u1, o0, y( u1, o0 ) ), spot( u0, o0, y( u0, o0 ) ), PAVED );

			}
			const u = ( u0 + u1 ) / 2, o = end / 2;
			laid.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, Math.atan2( nx, ny ), u1 - u0, end ] );

		}

		if ( shop || ! house || street.room < 2 || TOUCH || chance( index, 5 ) < 0.35 ) return;
		// (One hedge to each gap between the ways in, as deep as a metre and a bit.)
		const back = street.room - 0.35, deep = Math.min( back, 1 );
		let u0 = 0.15;
		for ( const u1 of [ ...ways.map( way => way[ 0 ] - 0.1 ), L - 0.15 ] ) {

			const next = ways.find( way => way[ 1 ] > u0 && way[ 0 ] >= u1 )?.[ 1 ] ?? L;
			if ( u1 - u0 > 0.7 ) {

				const u = ( u0 + u1 ) / 2, o = back - deep / 2, g = [ high( u0, o ), high( u1, o ) ];
				hedges.push( [ a.x + ux * u + nx * o, a.y + uy * u + ny * o, Math.min( ...g ), Math.atan2( nx, ny ), deep, 0.55 + chance( index, 6 ) * 0.5 + Math.abs( g[ 0 ] - g[ 1 ] ), u1 - u0 ] );

			}
			u0 = next + 0.1;

		}

	}

	// Steps from the sidewalk up to the main floor's door, between two low walls.
	function steps( mid, W, floor, low, room, g ) {

		const rise = floor - low, run = Math.min( room - 0.25, rise * 1.35 ), landing = Math.min( 1, run * 0.25 ), n = Math.max( 4, Math.round( rise / 0.24 ) ), half = Math.min( 0.85, W * 0.3 );
		const go = ( run - landing ) / n;
		for ( let i = 0; i < n; i ++ ) {

			const o1 = run - i * go, o0 = i === n - 1 ? 0 : o1 - go, y1 = low + rise * ( i + 1 ) / n, y0 = low + rise * i / n - ( i ? 0 : 0.4 );
			flat( mid - half, o1, mid + half, o1, y0, y1, shade.copy( STEP ).multiplyScalar( 0.82 ) );
			plain.slab( spot( mid - half, o1, y1 ), spot( mid + half, o1, y1 ), spot( mid + half, o0, y1 ), spot( mid - half, o0, y1 ), STEP );

		}

		const wall = 0.16, high = 0.62;
		for ( const side of [ - 1, 1 ] ) {

			const i0 = mid + side * half, i1 = mid + side * ( half + wall );
			const y = o => low + rise * Math.min( 1, ( run - o ) / ( run - landing ) ) + high;
			for ( const [ from, to ] of [ [ run + 0.1, landing ], [ landing, 0 ] ] ) {

				for ( const u of [ i0, i1 ] ) plain.slab( spot( u, from, low - 0.5 ), spot( u, to, low - 0.5 ), spot( u, to, y( to ) ), spot( u, from, y( from ) ), shade.copy( tint ).lerp( trim, 0.35 ) );
				plain.slab( spot( i0, from, y( from ) ), spot( i1, from, y( from ) ), spot( i1, to, y( to ) ), spot( i0, to, y( to ) ), trim );

			}
			// The post at the foot of it.
			flat( Math.min( i0, i1 ) - 0.06, run + 0.16, Math.max( i0, i1 ) + 0.06, run + 0.16, low - 0.5, low + high + 0.45, trim );
			for ( const u of [ Math.min( i0, i1 ) - 0.06, Math.max( i0, i1 ) + 0.06 ] ) plain.slab( spot( u, run + 0.16, low - 0.5 ), spot( u, run - 0.14, low - 0.5 ), spot( u, run - 0.14, low + high + 0.45 ), spot( u, run + 0.16, low + high + 0.45 ), trim );
			plain.slab( spot( Math.min( i0, i1 ) - 0.06, run + 0.16, low + high + 0.45 ), spot( Math.max( i0, i1 ) + 0.06, run + 0.16, low + high + 0.45 ), spot( Math.max( i0, i1 ) + 0.06, run - 0.14, low + high + 0.45 ), spot( Math.min( i0, i1 ) - 0.06, run - 0.14, low + high + 0.45 ), trim );

		}

	}

}

// A line ( [ along, out ] points ) moved out by `by`, its corners kept sharp and its ends square to the wall.
function grown( line, by ) {

	const out = [], N = line.length;
	for ( let i = 0; i < N; i ++ ) {

		if ( ! i || i === N - 1 ) { out.push( [ line[ i ][ 0 ], line[ i ][ 1 ] + by ] ); continue; }
		const p = line[ i - 1 ], q = line[ i ], r = line[ i + 1 ];
		const l1 = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1, l2 = Math.hypot( r[ 0 ] - q[ 0 ], r[ 1 ] - q[ 1 ] ) || 1;
		const n1 = [ - ( q[ 1 ] - p[ 1 ] ) / l1, ( q[ 0 ] - p[ 0 ] ) / l1 ], n2 = [ - ( r[ 1 ] - q[ 1 ] ) / l2, ( r[ 0 ] - q[ 0 ] ) / l2 ];
		const k = by / Math.max( 0.35, 1 + n1[ 0 ] * n2[ 0 ] + n1[ 1 ] * n2[ 1 ] );
		out.push( [ q[ 0 ] + ( n1[ 0 ] + n2[ 0 ] ) * k, q[ 1 ] + ( n1[ 1 ] + n2[ 1 ] ) * k ] );

	}

	return out;

}
