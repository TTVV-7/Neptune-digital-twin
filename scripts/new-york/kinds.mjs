// What a New York building most likely looks like from what the city's records say of it: when it was built, what
// kind of building it is, how many floors, whether it stands in a row, and, in the landmark districts, what its front
// is made of. For the million no photo here shows close enough. records.mjs asks for each.
//
// The tall ones' shares are how often the photos' 822 buildings that are in the records too came out that way
// (looks/seen.json), and their colours are those buildings' own. The low ones' are the city's own words where it has
// them: a B1 is a two-family house of brick, a B2 one of wood.
import { REGIONS } from '../../src/drive-app/city/regions.js';

// Wall colours.
export const P = {
	red: [ '#a4573f', '#96503c', '#8a4a3a', '#a35f4a', '#7c4335', '#9c5b49', '#8f5546' ], brown: [ '#8b6552', '#7a5a4a', '#9a7560', '#6e5145', '#85685a', '#8a7063' ],
	tan: [ '#c9ab84', '#b99a74', '#d3bc98', '#bfa58a', '#b08e74' ], yellow: [ '#c9a877', '#bf9f72', '#d0b486', '#b89668', '#c4a27c' ], buff: [ '#c4b08c', '#b8a27e', '#cbbb9c', '#b8a988', '#c2b19c' ],
	lime: [ '#ddd2bd', '#d3c7b0', '#e4dbc9', '#cbbfa9', '#d9cdb9' ], white: [ '#efeee9', '#e3dfd5', '#ebe9e3', '#dedacd' ], grey: [ '#a7a49c', '#8f8d88', '#b5b1a8', '#9b9a96' ], pink: [ '#b98f7f', '#a8938a', '#c2a795', '#a98c82' ],
	stoop: [ '#6b4636', '#7a5140', '#5f4034', '#735040', '#7d5a48', '#664839' ], painted: [ '#e2ddd0', '#d9d3c3', '#c9c4b8', '#e9e4d6', '#b9b8ae', '#c9bda2' ],
	siding: [ '#e6e3da', '#d8d6cc', '#c9cfd0', '#b8c2c4', '#e3dac2', '#cfc3a4', '#a9b4ae', '#9aa7b0', '#dcd2c0', '#b7a98e', '#8f9a98', '#d9d2bd', '#eeece4' ], stucco: [ '#e6ddcb', '#d9ccb4', '#efe9dc', '#cfc0a6', '#e2d6c4' ],
	block: [ '#b9b6ae', '#a8a59d', '#c6c2b8', '#98958e', '#a08c7c', '#8f5f4c' ], iron: [ '#e9e4d6', '#d9d3c3', '#cfd0c8', '#f0ede4', '#b9b8ae', '#c9bda2' ],
};
// The city's own words for a front (its landmark districts' records) and what they are here.
const SAID = [
	[ /cast.?iron/i, 'cast_iron', P.iron ], [ /brownstone/i, 'brownstone', P.stoop ], [ /wood|clapboard|vinyl|aluminum|shingle/i, 'wood', P.siding ], [ /limestone|marble/i, null, P.lime ], [ /white brick/i, null, P.white ], [ /yellow|roman|blonde/i, null, P.yellow ],
	[ /buff|tan|beige|light|iron-?spot/i, null, P.buff ], [ /gr[ae]y/i, null, P.grey ], [ /brown|dark/i, null, P.brown ], [ /stucco|cement/i, null, P.stucco ], [ /terra.?cotta/i, null, P.lime ], [ /sandstone/i, null, [ '#a4775c', '#8f6a54', '#b58d70' ] ],
	[ /granite|fieldstone/i, null, P.grey ], [ /stone/i, null, P.lime ], [ /brick/i, null, P.red ], [ /concrete/i, null, P.block ],
];

export const ERAS = [ 1901, 1916, 1931, 1946, 1958, 1971, 1983, 1998, 9999 ];
const era = year => ERAS.findIndex( e => year < e );
// The tall: [ style, share ] by era, the same as ERAS.
const HOMES = [
	[ [ 'prewar', 4 ], [ 'tenement', 3 ], [ 'loft', 2 ] ], [ [ 'prewar', 6 ], [ 'tenement', 3 ], [ 'loft', 2 ] ], [ [ 'prewar', 16 ], [ 'deco', 1 ], [ 'loft', 1 ] ], [ [ 'prewar', 12 ], [ 'deco', 3 ], [ 'white_brick', 3 ] ],
	[ [ 'white_brick', 9 ], [ 'prewar', 3 ] ], [ [ 'white_brick', 26 ], [ 'eggcrate', 4 ], [ 'ribbon', 2 ] ], [ [ 'white_brick', 16 ], [ 'ribbon', 5 ], [ 'eggcrate', 2 ] ], [ [ 'white_brick', 17 ], [ 'ribbon', 3 ], [ 'granite', 2 ], [ 'eggcrate', 1 ], [ 'glass_blue', 1 ] ],
	[ [ 'white_brick', 33 ], [ 'glass_fins', 28 ], [ 'eggcrate', 16 ], [ 'loft', 9 ], [ 'ribbon', 8 ], [ 'glass_blue', 4 ], [ 'piers_glass', 3 ] ],
];
const WORK = [
	[ [ 'loft', 8 ], [ 'gothic', 1 ] ], [ [ 'loft', 37 ], [ 'deco', 5 ], [ 'gothic', 2 ] ], [ [ 'loft', 83 ], [ 'deco', 44 ], [ 'gothic', 3 ] ], [ [ 'deco', 6 ], [ 'rockefeller', 5 ], [ 'loft', 3 ] ],
	[ [ 'ribbon', 7 ], [ 'rockefeller', 2 ], [ 'glass_dark', 1 ] ], [ [ 'piers_glass', 9 ], [ 'mies', 8 ], [ 'ribbon', 7 ], [ 'eggcrate', 2 ] ], [ [ 'ribbon', 6 ], [ 'glass_dark', 3 ], [ 'mies', 3 ], [ 'granite', 2 ], [ 'piers_glass', 1 ] ],
	[ [ 'granite', 6 ], [ 'glass_dark', 2 ], [ 'ribbon', 3 ], [ 'piers_glass', 2 ], [ 'glass_fins', 2 ] ], [ [ 'glass_fins', 12 ], [ 'mies', 2 ], [ 'glass_blue', 2 ], [ 'granite', 1 ], [ 'piers_glass', 1 ], [ 'ribbon', 2 ] ],
];
const HOTELS = [ HOMES[ 0 ], [ [ 'prewar', 3 ], [ 'loft', 1 ] ], [ [ 'prewar', 10 ], [ 'deco', 3 ], [ 'loft', 3 ] ], [ [ 'prewar', 3 ], [ 'deco', 2 ] ], [ [ 'white_brick', 1 ] ], [ [ 'white_brick', 2 ], [ 'ribbon', 2 ] ], [ [ 'ribbon', 2 ], [ 'piers_glass', 1 ] ],
	[ [ 'glass_dark', 2 ], [ 'loft', 1 ], [ 'eggcrate', 1 ], [ 'granite', 2 ] ], [ [ 'granite', 6 ], [ 'glass_fins', 4 ], [ 'ribbon', 3 ], [ 'eggcrate', 4 ], [ 'white_brick', 3 ], [ 'glass_blue', 1 ] ] ];
// A tall block of flats' brick, by its time.
const OLD = [ P.red, P.tan, P.brown ], BRICKS = [ OLD, OLD, OLD, OLD, [ P.red, P.red, P.red, P.tan, P.white ], [ P.white, P.white, P.red, P.tan, P.brown ], [ P.brown, P.brown, P.red, P.tan ], [ P.red, P.pink, P.tan, P.brown ], [ P.buff, P.grey, P.red, P.pink, P.brown, P.white ] ];

// A steady number for a word (FNV-1a, as place.js's).
export function hash( text ) {

	let h = 2166136261;
	for ( let i = 0; i < text.length; i ++ ) h = Math.imul( h ^ text.charCodeAt( i ), 16777619 );
	h ^= h >>> 13; h = Math.imul( h, 1540483477 ); h ^= h >>> 15;
	return h >>> 0;

}

const pick = ( list, h ) => list[ h % list.length ];
function weighed( list, h ) {

	let at = h % 1000 / 1000 * list.reduce( ( s, [ , w ] ) => s + w, 0 );
	for ( const [ name, w ] of list ) if ( ( at -= w ) < 0 ) return name;
	return list[ 0 ][ 0 ];

}

// b: { bin, lot (what it stands on), run (what it was built with: its neighbours of the same year and kind), borough ('MN', 'BX', 'BK', 'QN', 'SI'),
//   cls (its class: A1, D4), year, floors, height (m), alone (1 stands alone, 2 joined on one side, 3 on both), many (how many buildings its lot has),
//   homes (how many its lot has), wood (what share of the two-family houses near it are of wood), said (its front, in the city's words), type (so is what it was built as) }
// photos: wall colours by style, read from photos; local: its neighbourhood's own by style (hoods.mjs), or null
// Answers { style, colour, roof (0 as the region has it, 1 flat, 2 gabled, 3 hipped), floor (its floors' height, m, or 0) }, or null where the records don't tell.
export function kindOf( b, { photos = {}, local = null } = {} ) {

	const { cls, year, height, borough } = b, letter = cls[ 0 ] ?? '', e = era( year ), town = borough === 'MN';
	if ( ! year || ! letter || /[QTUVZ]/.test( letter ) ) return null;
	const whole = hash( `${ b.lot }:${ b.many > 2 ? '' : b.bin }` ), own = hash( `b${ b.bin }` ), row = hash( `r${ b.run }` ), chance = ( h, share ) => h % 997 / 997 < share;
	const floors = b.floors || Math.max( 1, Math.round( height / 3.2 ) ), storey = b.floors >= 1 && height > 2 ? height / b.floors : 0;
	const said = b.said && ! /not determined|^0$/i.test( b.said ) ? SAID.find( ( [ test ] ) => test.test( b.said ) ) ?? null : null;
	const out = ( style, colours, { h = own, roof = 0 } = {} ) => {

		const from = said?.[ 2 ] ?? colours ?? local?.[ style ] ?? photos[ style ] ?? REGIONS.nyc.paint[ style ] ?? P.red;
		return { style, colour: pick( from, h >>> 7 ), roof, floor: storey > 2.5 && storey < 6 ? storey : 0 };

	};
	// (A row's houses are one builder's: alike, but for the odd one painted since.)
	const rows = chance( own, 0.16 ) ? own : row;
	const wooden = said ? said[ 1 ] === 'wood' : cls === 'B2' || cls !== 'B1' && ! town && year < 1998 && chance( row, b.wood );
	if ( said?.[ 1 ] === 'cast_iron' ) return out( 'cast_iron' );
	if ( said?.[ 1 ] === 'brownstone' && floors < 8 ) return out( 'brownstone', null, { h: rows, roof: 1 } );

	// Houses: one, two and three families, and the same with a shop.
	const small = /^(A|B|C0|S[0-2])/.test( cls ) || ( /^(C[2-5]|S[3-5]|R[36])/.test( cls ) && floors <= 3 && height < 12.5 );
	if ( small && floors <= 5 && height < 19 ) {

		const shop = letter === 'S', pitched = b.alone === 1 ? ( e >= 5 && letter !== 'A' ? ( chance( row, 0.45 ) ? 3 : 1 ) : chance( own, 0.3 ) ? 3 : 2 ) : b.alone === 2 && ( wooden || year > 1935 ) ? ( chance( row, 0.7 ) ? 2 : 1 ) : 1;
		if ( wooden ) return shop ? out( 'tenement', P.siding, { h: own, roof: 1 } ) : out( 'house_siding', P.siding, { h: own, roof: pitched } );
		if ( shop ) return out( 'tenement', pick( [ P.red, P.red, P.brown, P.tan ], row ), { h: rows, roof: 1 } );
		if ( cls === 'A7' ) return out( town ? 'rockefeller' : 'house_brick', P.lime, { roof: town ? 1 : pitched } );
		if ( b.alone === 1 && ( year > 1901 || letter === 'A' ) && ! town ) {

			// (Tudors of brick and render between the wars; brick below and siding above after.)
			const stucco = e <= 3 && chance( row >>> 5, 0.25 );
			return stucco ? out( 'house_stucco', P.stucco, { h: own, roof: pitched } ) : out( 'house_brick', pick( e <= 3 ? [ P.red, P.red, P.brown, P.tan ] : e <= 5 ? [ P.red, P.red, P.tan, P.brown ] : [ P.red, P.tan, P.pink, P.brown, P.buff ], row ), { h: rows, roof: pitched } );

		}
		if ( year < 1902 || town && year < 1935 ) return out( 'brownstone', local?.brownstone && town ? null : pick( [ P.stoop, P.stoop, P.stoop, P.red, P.lime, P.painted ], row ), { h: rows, roof: 1 } );
		if ( year < 1936 ) return out( 'terrace', pick( { BK: [ P.lime, P.yellow, P.red, P.buff, P.red ], QN: [ P.yellow, P.red, P.yellow, P.tan, P.red ], BX: [ P.red, P.yellow, P.tan, P.lime, P.red ] }[ borough ] ?? [ P.red, P.brown, P.tan ], row ), { h: rows, roof: 1 } );
		return out( 'house_brick', pick( e <= 5 ? [ P.red, P.red, P.red, P.tan, P.brown ] : [ P.red, P.tan, P.pink, P.brown, P.buff ], row ), { h: rows, roof: pitched } );

	}

	const lofty = storey >= 3.75 && year < 1946 && floors >= 3;
	const flats = /[CDSR]/.test( letter ), tall = floors >= 8 || height >= 26;
	if ( flats && ! tall ) {

		// Walk-ups: tenements with their fire escapes, then plainer brick blocks.
		if ( lofty && /[RD]/.test( letter ) && town ) return out( 'loft', null, { roof: 1 } );
		if ( year < 1902 ) return out( 'tenement', local?.tenement ? null : pick( [ P.red, P.red, P.brown, P.tan, P.painted ], row ), { h: rows, roof: 1 } );
		if ( year < 1936 ) {

			const big = b.homes > 20 || floors >= 6;
			return out( chance( whole, big ? 0.65 : 0.2 ) ? 'prewar' : 'tenement', pick( [ P.tan, P.red, P.buff, P.red, P.brown, P.yellow ], row ), { h: rows, roof: 1 } );

		}
		if ( year < 1958 ) return out( 'prewar', pick( [ P.red, P.red, P.red, P.brown, P.tan ], whole ), { h: whole, roof: 1 } );
		if ( year < 1998 ) return out( 'white_brick', pick( e === 5 ? [ P.red, P.red, P.tan, P.white ] : [ P.brown, P.red, P.tan, P.pink ], whole ), { h: whole, roof: 1 } );
		return out( weighed( [ [ 'white_brick', 9 ], [ 'ribbon', 4 ], [ 'glass_fins', 3 ], [ 'eggcrate', 3 ], [ 'loft', 2 ] ], whole ), pick( [ P.grey, P.buff, P.red, P.brown, P.white, P.pink ], whole >>> 4 ), { h: whole, roof: 1 } );

	}

	if ( flats || letter === 'N' ) {

		if ( lofty && storey >= 3.9 ) return out( 'loft' );
		// (The city's own estates and the big co-ops: red and brown brick, all alike.)
		if ( b.many >= 4 && year > 1935 && year < 1975 ) return out( 'white_brick', pick( [ P.red, P.red, P.brown, P.red ], whole ), { h: whole } );
		const style = weighed( HOMES[ e ], whole );
		// (The Grand Concourse's own years: brick with corner windows and bands of colour.)
		if ( borough === 'BX' && year > 1928 && year < 1946 && chance( whole, 0.35 ) ) return out( 'deco', [ ...P.buff, ...P.tan ], { h: whole } );
		return out( style, style === 'white_brick' ? pick( BRICKS[ e ], whole >>> 4 ) : /prewar|tenement/.test( style ) && ! town ? pick( [ P.red, P.tan, P.brown, P.buff ], whole >>> 4 ) : null, { h: whole } );

	}

	const early = year < 1946;
	switch ( letter ) {

		case 'H': return tall ? out( weighed( HOTELS[ e ], whole ), null, { h: whole } ) : out( early ? 'prewar' : pick( [ 'ribbon', 'eggcrate', 'white_brick' ], whole ), early ? null : pick( [ P.buff, P.grey, P.tan ], whole >>> 4 ) );
		case 'O': case 'L':
			if ( tall ) return out( weighed( WORK[ e ], whole ), null, { h: whole } );
			if ( early ) return out( floors <= 2 ? 'tenement' : lofty || town ? 'loft' : 'tenement', town ? null : pick( [ P.red, P.tan, P.lime, P.brown ], own ), { roof: 1 } );
			return out( weighed( [ [ 'ribbon', 6 ], [ 'mies', 1 ], [ 'granite', e > 6 ? 3 : 0 ], [ 'glass_fins', e > 7 ? 4 : 0 ] ], whole ), chance( whole, 0.5 ) ? pick( [ P.red, P.tan, P.grey ], own ) : null );
		case 'K':
			if ( tall ) return out( weighed( WORK[ e ], whole ), null, { h: whole } );
			if ( early || floors <= 2 && year < 1983 ) return out( floors >= 3 && ( lofty || town ) ? 'loft' : 'tenement', pick( [ P.tan, P.red, P.buff, P.painted, P.brown, P.lime ], row ), { h: rows, roof: 1 } );
			return out( weighed( [ [ 'ribbon', 6 ], [ 'granite', 2 ], [ 'glass_fins', e > 7 ? 4 : 0 ] ], whole ), pick( [ P.grey, P.buff, P.red, P.white ], whole >>> 4 ) );
		case 'E': case 'F':
			return early && floors >= 3 ? out( 'loft', pick( [ P.red, P.red, P.brown, P.block, P.buff ], own ), { roof: 1 } ) : floors >= 4 ? out( 'ribbon', P.block ) : out( 'industrial', P.block, { roof: 1 } );
		case 'G': return floors >= 3 ? out( early ? 'loft' : 'eggcrate', early ? P.red : P.block ) : out( 'industrial', P.block, { roof: 1 } );
		case 'I':
			return early ? out( floors >= 6 ? 'prewar' : 'civic', pick( [ P.red, P.tan, P.lime ], own ) ) : out( weighed( [ [ 'ribbon', 6 ], [ 'white_brick', e < 7 ? 3 : 0 ], [ 'granite', e > 6 ? 3 : 0 ], [ 'glass_fins', e > 7 ? 4 : 0 ] ], whole ), chance( whole, 0.6 ) ? pick( [ P.red, P.tan, P.white ], own ) : null );
		case 'W':
			return early ? out( 'civic', pick( [ P.red, P.red, P.tan, P.buff, P.lime ], own ) ) : out( weighed( [ [ 'ribbon', 7 ], [ 'white_brick', e < 7 ? 3 : 1 ], [ 'granite', e > 6 ? 2 : 0 ], [ 'glass_fins', e > 7 ? 2 : 0 ] ], own ), pick( [ P.red, P.red, P.tan, P.brown, P.buff ], own >>> 4 ) );
		case 'M': return out( early || floors > 3 ? 'civic' : 'ribbon', pick( [ P.red, P.lime, P.brown, P.grey, P.tan ], own ) );
		case 'J': return out( 'theatre' );
		case 'P': case 'Y': return early ? out( 'civic', pick( [ P.lime, P.red, P.buff ], own ) ) : out( pick( [ 'ribbon', 'ribbon', 'granite' ], own ), pick( [ P.red, P.grey, P.tan ], own >>> 4 ) );
		default: return null;

	}

}
