import { hash } from './shop-fronts.js';
import { NAMES } from './york-fronts.js';
import { DOWN, NUMBERS, PHONES, TRADES, pictureOf } from './york-words.js';

// What New York's shopfronts are made of: for each front, `lookOf` picks what it's like (its sizes, its
// colours, an awning or a lit band or letters on the wall), and `drawFar` and `drawNear` draw it with
// york-shops.js's pens: all of it that tells from down the street, and the small things only seen from
// beside it (lamps on their arms, the shutter's box, a cellar's doors, columns' flutes).
// Lengths are metres: `a` along the front from its left as seen from the street, `o` out from the wall,
// `y` up from the sidewalk.

// What a surface is ( york-shops.js's `solidMaterial` draws each ).
export const FINISH = { matte: 0, satin: 1, chrome: 2, cloth: 3, glow: 4, nightglow: 5, bulbs: 6, tile: 7, slats: 8, stone: 9, flutes: 10, brick: 11, plate: 12 };
// What's behind the glass, or in front of it ( `glassMaterial` ).
export const GLASS = { shop: 0, shut: 1, papered: 2, bank: 3, hall: 4 };
export const ROOMS = [ 'cafe', 'food', 'bar', 'fashion', 'grocery', 'health', 'office', 'goods' ];

const WHITE = 0xf6f3ea, BLACK = 0x17181a, RED = 0xb5161e, YELLOW = 0xf3bf16, GREEN = 0x0f5a33, NAVY = 0x16294f, BLUE = 0x1b55a5, BURGUNDY = 0x5f1420, FOREST = 0x173d2b, CREAM = 0xe9dfc6, GOLD = 0xd8b25a;

// By kind: `signs` ( the board's colour and its letters' ), `cloth` ( an awning's ), how often it has an awning
// ( and of which shapes: b a box, r a round one, s a straight slope ), how often its sign's a lit box,
// `body` what its posts and the wall under its glass are of, `sill` how high that is, `hang` how often a sign
// hangs out over the sidewalk, `tall` how often one stands up the wall, `open` how often there's a neon OPEN.
const KINDS = {
	deli: { signs: [ [ YELLOW, RED ], [ RED, WHITE ], [ GREEN, YELLOW ], [ WHITE, RED ], [ BLUE, WHITE ] ], cloth: [ [ YELLOW, RED ], [ RED, WHITE ], [ GREEN, WHITE ], [ GREEN, YELLOW ], [ YELLOW, BLACK ], [ RED, YELLOW ], [ NAVY, WHITE ] ], awning: 0.78, shapes: 'bbbrrs', lit: 0.8, body: [ 'tile', 'metal', 'metal' ], sill: 0.55, open: 0.9 },
	market: { signs: [ [ GREEN, WHITE ], [ RED, WHITE ], [ YELLOW, GREEN ] ], cloth: [ [ GREEN, WHITE ], [ RED, WHITE ], [ YELLOW, RED ] ], awning: 0.8, shapes: 'bbr', lit: 0.8, body: [ 'metal', 'tile' ], sill: 0.4, open: 0.5 },
	florist: { signs: [ [ FOREST, WHITE ], [ WHITE, GREEN ] ], cloth: [ [ FOREST, WHITE ], [ GREEN, WHITE ], [ BURGUNDY, WHITE ] ], awning: 0.75, shapes: 'srb', lit: 0.3, body: [ 'wood', 'metal' ], sill: 0.4, open: 0.4 },
	pizza: { signs: [ [ RED, WHITE ], [ WHITE, RED ], [ GREEN, WHITE ], [ YELLOW, RED ] ], cloth: [ [ RED, WHITE ], [ GREEN, WHITE ], [ RED, YELLOW ] ], awning: 0.45, shapes: 'brs', lit: 0.9, body: [ 'tile', 'metal', 'brick' ], sill: 0.7, open: 0.9, tall: 0.3 },
	nails: { signs: [ [ 0xd23f86, WHITE ], [ 0x6a2a82, WHITE ], [ WHITE, 0xb0266f ], [ 0x1c1b2c, 0xf4bcd6 ], [ 0x4f9fae, WHITE ] ], cloth: [ [ 0x6a2a82, WHITE ], [ BURGUNDY, WHITE ], [ 0xb63a75, WHITE ] ], awning: 0.35, shapes: 'brs', lit: 0.9, body: [ 'metal' ], sill: 0.3, open: 0.9 },
	barber: { signs: [ [ BLACK, WHITE ], [ WHITE, RED ], [ NAVY, WHITE ], [ RED, WHITE ] ], cloth: [ [ BLACK, WHITE ], [ NAVY, WHITE ], [ BURGUNDY, WHITE ] ], awning: 0.45, shapes: 'srb', lit: 0.5, body: [ 'metal', 'wood', 'brick' ], sill: 0.5, open: 0.6 },
	laundry: { signs: [ [ BLUE, WHITE ], [ WHITE, BLUE ], [ YELLOW, BLUE ] ], cloth: [ [ BLUE, WHITE ], [ NAVY, WHITE ], [ 0x2b8fc4, WHITE ] ], awning: 0.55, shapes: 'brb', lit: 0.85, body: [ 'metal', 'tile' ], sill: 0.5, open: 0.5 },
	cleaners: { signs: [ [ WHITE, BLUE ], [ GREEN, WHITE ], [ NAVY, WHITE ] ], cloth: [ [ NAVY, WHITE ], [ FOREST, WHITE ], [ BURGUNDY, WHITE ] ], awning: 0.65, shapes: 'rbs', lit: 0.6, body: [ 'metal' ], sill: 0.5, open: 0.4 },
	pharmacy: { signs: [ [ WHITE, RED ], [ BLUE, WHITE ], [ RED, WHITE ], [ WHITE, 0x17702f ] ], cloth: [ [ NAVY, WHITE ], [ FOREST, WHITE ] ], awning: 0.2, shapes: 'bs', lit: 0.95, body: [ 'metal', 'stone' ], sill: 0.3, open: 0.3, tall: 0.3, hang: 0.4 },
	bank: { signs: [ [ 0x15181c, WHITE ], [ NAVY, WHITE ], [ FOREST, WHITE ], [ 0x3a3d42, WHITE ] ], cloth: [ [ NAVY, WHITE ] ], awning: 0, lit: 0.6, body: [ 'dark' ], sill: 0.12, open: 0, hang: 0.55, glass: 'bank' },
	bar: { signs: [ [ BLACK, GOLD ], [ FOREST, GOLD ], [ BURGUNDY, GOLD ], [ 0x2b1c12, CREAM ] ], cloth: [ [ BLACK, WHITE ], [ FOREST, GOLD ] ], awning: 0.12, shapes: 's', lit: 0.05, body: [ 'wood' ], paint: [ 0x17120f, 0x2a1a10, 0x16241c, 0x33110f, 0x141519 ], sill: 0.95, open: 0.3, hang: 0.6, beer: true, tall: 0.12, lamps: 0.85 },
	diner: { signs: [ [ RED, WHITE ], [ 0x1c3f78, WHITE ], [ 0xc9ced2, RED ] ], cloth: [ [ RED, WHITE ] ], awning: 0, lit: 0.6, body: [ 'chrome' ], sill: 0.85, open: 0.9, tall: 0.4 },
	restaurant: { signs: [ [ BLACK, WHITE ], [ BURGUNDY, GOLD ], [ RED, YELLOW ], [ 0xd8531f, WHITE ], [ FOREST, CREAM ], [ WHITE, BLACK ], [ 0x1c5a63, WHITE ] ], cloth: [ [ BURGUNDY, WHITE ], [ FOREST, WHITE ], [ BLACK, WHITE ], [ NAVY, WHITE ], [ RED, WHITE ] ], awning: 0.55, shapes: 'ssrb', lit: 0.35, body: [ 'wood', 'metal', 'brick' ], sill: 0.6, open: 0.45, hang: 0.35, lamps: 0.45 },
	cafe: { signs: [ [ BLACK, WHITE ], [ 0x3a251a, CREAM ], [ FOREST, WHITE ], [ WHITE, BLACK ], [ 0xc65a26, WHITE ] ], cloth: [ [ FOREST, WHITE ], [ BLACK, WHITE ], [ BURGUNDY, WHITE ], [ 0x3a251a, CREAM ] ], awning: 0.5, shapes: 'ssr', lit: 0.3, body: [ 'wood', 'metal' ], sill: 0.45, open: 0.4, hang: 0.45, lamps: 0.35 },
	hardware: { signs: [ [ RED, WHITE ], [ YELLOW, BLACK ], [ GREEN, WHITE ], [ 0xd8531f, WHITE ] ], cloth: [ [ RED, WHITE ], [ GREEN, WHITE ] ], awning: 0.35, shapes: 'br', lit: 0.5, body: [ 'metal', 'brick' ], sill: 0.6, open: 0.4 },
	liquor: { signs: [ [ RED, WHITE ], [ BLACK, YELLOW ], [ BURGUNDY, WHITE ], [ GREEN, WHITE ] ], cloth: [ [ BURGUNDY, WHITE ], [ BLACK, WHITE ], [ FOREST, WHITE ] ], awning: 0.45, shapes: 'brs', lit: 0.7, body: [ 'metal', 'wood' ], sill: 0.5, open: 0.6, tall: 0.55 },
	phones: { signs: [ [ YELLOW, BLACK ], [ BLUE, WHITE ], [ RED, WHITE ], [ WHITE, BLUE ] ], cloth: [ [ BLUE, WHITE ], [ RED, WHITE ] ], awning: 0.2, shapes: 'b', lit: 0.95, body: [ 'metal' ], sill: 0.35, open: 0.8 },
	discount: { signs: [ [ YELLOW, RED ], [ RED, WHITE ], [ 0xe0457b, WHITE ] ], cloth: [ [ YELLOW, RED ], [ RED, WHITE ] ], awning: 0.45, shapes: 'bb', lit: 0.8, body: [ 'metal' ], sill: 0.3, open: 0.5 },
	gifts: { signs: [ [ RED, WHITE ], [ YELLOW, RED ], [ BLUE, WHITE ], [ WHITE, RED ] ], cloth: [ [ RED, WHITE ], [ NAVY, WHITE ] ], awning: 0.25, shapes: 'bb', lit: 1, body: [ 'metal' ], sill: 0.15, open: 0.6 },
	books: { signs: [ [ FOREST, CREAM ], [ BURGUNDY, CREAM ], [ NAVY, WHITE ], [ BLACK, WHITE ] ], cloth: [ [ FOREST, WHITE ], [ BURGUNDY, WHITE ], [ NAVY, WHITE ], [ BLACK, WHITE ] ], awning: 0.5, shapes: 'ssr', lit: 0.1, body: [ 'wood', 'metal' ], sill: 0.5, open: 0.2, hang: 0.35, lamps: 0.3 },
	boutique: { signs: [ [ BLACK, WHITE ], [ WHITE, BLACK ], [ 0x3d4247, WHITE ], [ CREAM, BLACK ] ], cloth: [ [ BLACK, WHITE ], [ NAVY, WHITE ], [ 0x7d7466, WHITE ] ], awning: 0.18, shapes: 's', lit: 0.1, body: [ 'metal', 'dark', 'wood' ], sill: 0.18, open: 0, hang: 0.3 },
	flagship: { signs: [ [ BLACK, WHITE ], [ WHITE, BLACK ], [ 0xc4161c, WHITE ], [ 0x1b1c20, WHITE ] ], awning: 0, lit: 0.8, body: [ 'dark', 'stone' ], sill: 0.08, open: 0, glass: 'hall' },
	shutter: { signs: [ [ 0x8c2f24, 0xd8cdb4 ], [ 0x2e4a66, 0xd8d2c2 ], [ 0xb39a3c, 0x3a2a1a ], [ 0x55605a, 0xd8d2c2 ] ], cloth: [ [ 0x5b2a2a, 0xd8cdb4 ], [ 0x27473a, 0xd8d2c2 ] ], awning: 0.25, shapes: 'bs', lit: 0, body: [ 'metal', 'brick' ], sill: 0, open: 0, glass: 'shut' },
	vacant: { signs: [ [ 0x8d8a82, 0x5a5751 ], [ WHITE, RED ], [ 0x54575a, 0x7e8286 ] ], awning: 0, lit: 0, body: [ 'metal', 'stone' ], sill: 0.4, open: 0, glass: 'papered' },
};
const FRAMES = { metal: [ 0x2b2e31, 0x8d9296, 0x3a2c22, 0xb9bdbf ], dark: [ 0x15171a, 0x1f2226 ], wood: [ 0x1f3a2f, 0x23282d, 0x54201f, 0x24405c, 0x33261d, 0x6d5b45, 0xd9d1be, 0x17181a ], chrome: [ 0xc4c9cd ], tile: [ 0x9ba0a4, 0x2b2e31 ], brick: [ 0x2b2e31, 0x23282d ], stone: [ 0x4a4136, 0x15171a, 0x7a6a4a ], iron: [ 0x1c1e20 ] };
const TILES = [ 0xe9e6dc, 0xf0ede4, 0x9c2b26, 0x1f4c3a, 0x23406e, 0xd8c9a2 ];
const BRICKS = [ 0x7c3b2b, 0x8a4a35, 0x9a8266, 0x6a332a ];
const STONES = [ 0xb9b2a2, 0x9a958b, 0x3b3d40, 0xcfc8b8 ];
// SoHo's iron, all one colour up a building.
const IRON = [ 0xe6e0d0, 0xd9d2be, 0xc9c6bc, 0xf0ece2, 0x8f8a7c, 0x3a4a44, 0xb8a98c, 0x4c4f52 ];
const PAPER = [ 0xb58d5a, 0xd8d3c8, 0xc9c3b4 ];

const pick = ( list, share ) => list[ Math.min( list.length - 1, Math.floor( share * list.length ) ) ];
const darker = ( c, by ) => ( Math.round( ( c >> 16 & 255 ) * by ) << 16 ) | ( Math.round( ( c >> 8 & 255 ) * by ) << 8 ) | Math.round( ( c & 255 ) * by );
const bright = c => 0.3 * ( c >> 16 & 255 ) + 0.59 * ( c >> 8 & 255 ) + 0.11 * ( c & 255 );

// By Times Square a whole wall's shops are as high as one another, one floor or two: its screens hang from there up
// ( signs.js ). 0 anywhere else.
const squareTop = ( { part, long, tall, wall } ) => part !== 'square' ? 0 : long > 12 && tall > 18 && hash( wall + 5 ) < 0.5 ? 7.4 + hash( wall + 6 ) * 0.9 : 4.7;

/** What a front is like: the same each time it's asked, so it can be drawn afresh as the ride comes by. */
export function lookOf( front ) {

	const { type, part, n, width, f } = front, r = k => hash( n * 17 + k ), mine = front.round?.look;
	const storey = f.storey > 2.4 && f.storey < 7 ? f.storey : 3.6;
	if ( type === 'doorway' || type === 'lobby' || type === 'theatre' ) {

		const high = squareTop( front ) || Math.max( 3.3, Math.min( type === 'lobby' ? 5.4 : 4.4, storey + 0.1 ) );
		return { type, high, top: type === 'theatre' ? 6.3 : high, body: type === 'lobby' ? pick( STONES, r( 1 ) ) : pick( [ ...BRICKS, ...STONES ], r( 1 ) ), paint: pick( [ 0x17181a, 0x3a1a16, 0x1b3527, 0x2a3440, 0x5a2a1e, 0x4a3a2a ], r( 2 ) ), number: pick( NUMBERS, r( 3 ) ), door: width / 2, down: pick( [ '|THEATRE', '|THEATRE' ], 0 ), show: Math.floor( r( 4 ) * 4 ) };

	}

	const kind = KINDS[ type ] ?? KINDS.books, iron = part === 'soho', fancy = part === 'fifth' || part === 'square';
	const square = squareTop( front );
	const hall = square ? square > 5 && ! /shutter|vacant/.test( type ) && width > 3 : kind.glass === 'hall' && width > 5 && front.tall > 11;
	// How high it goes up the wall: over the whole of the ground floor, two floors of it for a great glass hall.
	const top = square ? square : mine ? mine.top : hall ? Math.min( front.tall - 3, 6.6 + r( 1 ) * 1.6 ) : iron ? Math.max( 4.2, Math.min( 5.2, storey + 0.35 ) ) : Math.max( 3.45, Math.min( fancy || front.tall > 34 ? 5 : 4.5, storey + 0.2 ) );
	const awning = ! hall && ! iron && kind.awning && width > 2.4 ? ( mine ? !! mine.awning : r( 2 ) < kind.awning * ( fancy ? 0.4 : 1 ) ) : false;
	const boardHigh = hall ? 1.1 : iron ? 0.5 : Math.min( 1.15, Math.max( 0.62, top * ( 0.17 + r( 3 ) * 0.09 ) ) );
	const body = iron ? 'iron' : mine ? mine.body : pick( kind.body, r( 4 ) );
	const frame = kind.paint ? pick( kind.paint, r( 5 ) ) : pick( FRAMES[ body ], r( 5 ) );
	const [ board, ink ] = mine ? [ mine.board, mine.ink ] : pick( kind.signs, r( 6 ) ), [ cloth, cloths ] = mine?.cloth ? [ mine.cloth, mine.clothInk ] : pick( kind.cloth ?? kind.signs, r( 7 ) );
	const glass = type === 'shutter' || ( r( 8 ) < 0.02 && ! front.real ) ? GLASS.shut : hall ? GLASS.hall : GLASS[ kind.glass === 'hall' ? 'shop' : kind.glass ?? 'shop' ];
	const lit = mine ? mine.lit : r( 9 ) < kind.lit;
	const post = iron ? 0.34 : hall ? 0.3 : 0.16 + r( 10 ) * 0.16;
	return {
		type, top, awning: awning ? mine?.awning ?? pick( [ ...kind.shapes ], r( 11 ) ) : null, body, frame, board, ink, cloth, clothInk: cloths, glass, lit, post, hall, iron,
		// The glass goes up to the board, or under an awning to about the same height.
		high: top - ( iron ? 0.96 : boardHigh + 0.12 ), boardHigh,
		face: body === 'iron' ? pick( IRON, hash( f.index * 5 + f.p.length * 3 + 1 ) ) : body === 'tile' ? pick( TILES, r( 12 ) ) : body === 'brick' ? pick( BRICKS, r( 12 ) ) : body === 'stone' ? pick( STONES, r( 12 ) ) : body === 'wood' ? frame : body === 'dark' ? 0x1b1d20 : body === 'chrome' ? 0xc9ced2 : pick( [ 0x8e8b84, 0x6f6a62, 0x3a3c3e, 0xa9a395, 0xc4bca9 ], r( 12 ) ),
		sill: glass === GLASS.shut ? 0 : hall ? 0.1 : iron ? 0.45 : kind.sill, door: width > 5.2 && r( 13 ) < 0.45 ? width / 2 : r( 13 ) < 0.72 ? post + 0.75 : width - post - 0.75,
		letters: ! awning && ( iron || hall || type === 'boutique' || type === 'bank' || type === 'bar' ) && r( 14 ) < 0.75, words: TRADES[ type ] ?? [], hang: ! front.round && ! fancy && r( 15 ) < ( kind.hang ?? 0.12 ),
		tall: ! front.round && front.tall > 9 && width > 3 && r( 16 ) < ( kind.tall ?? 0 ) * ( fancy ? 0 : 1 ), open: glass === GLASS.shop && r( 17 ) < ( kind.open ?? 0 ), lamps: ! awning && r( 18 ) < ( kind.lamps ?? 0.12 ), beer: !! kind.beer, end: r( 19 ) < 0.5 ? 0 : 1,
		reach: awning ? Math.min( 1.25, Math.max( 0.7, front.deep - 1.4 ), 0.85 + r( 20 ) * 0.4 ) : 0, number: pick( NUMBERS, r( 21 ) ), paper: pick( PAPER, r( 22 ) ),
		// How a real shop's name is lettered: its face ( york-words.js's ), in capitals or as it's spelled.
		letter: mine ? mine.letter : Math.floor( r( 23 ) * 8 ), capitals: mine ? mine.capitals : r( 24 ) < 0.68,
	};

}

// An advert painted on the side wall above the house next door, a hundred years of weather on it.
const FADED = [ [ 0x5a5650, 0xd6cfbd ], [ 0x4b5560, 0xd8d3c4 ], [ 0xb9ae96, 0x5c4a3c ], [ 0x6b4438, 0xd9cdb6 ], [ 0x4c5a50, 0xd3ccb8 ], [ 0x8f8674, 0x3f3a36 ] ];
function painted( { painted: { way, side, from, to, deep, k }, ground }, signs ) {

	const [ bg, ink ] = FADED[ k * 5 % FADED.length ];
	signs.end( { at: side + way * 0.05, way, o0: - deep, o1: - 0.8, y0: from - ground, y1: to - ground, word: pictureOf( 'painted', k ), bg, ink, glow: 0, picture: true, cut: k % 3 === 0 } );

}

const TALL_WORD = { liquor: '|LIQUORS', pizza: '|PIZZA', pharmacy: '|DRUGS', diner: '|DINER', bar: '|BAR', books: '|BOOKS', nails: '|NAILS', deli: '|DELI' };
const TRADE_PICTURE = { cafe: 0, restaurant: 1, diner: 1, pizza: 1, bar: 2, liquor: 2, boutique: 3, flagship: 3, cleaners: 3, deli: 4, market: 4, pharmacy: 5, barber: 6, nails: 6, books: 7, bank: 5 };

/**
 * @param pen { solid, signs, glass }: solid.paint( colour, finish ) then .box / .quad; signs.board( … ); glass.pane( … )
 * @param words york-words.js's sheet; front.word its own name's place there, or null
 */
export function drawFar( front, look, { solid, signs, glass }, words ) {

	const { width: w, off } = front, { type } = look;
	const name = front.word ?? words.word( ( NAMES[ type ] ?? [] )[ front.n % ( NAMES[ type ]?.length || 1 ) ] ?? '' ) ?? words.word( front.name );
	const own = front.named ? name : words.word( front.name ) ?? name;
	if ( front.painted ) painted( front, signs );
	if ( type === 'doorway' ) return doorway( front, look, { solid, signs, glass }, words );
	if ( type === 'lobby' ) return lobby( front, look, { solid, signs, glass }, words );
	if ( type === 'theatre' ) return theatre( front, look, { solid, signs, glass }, words, own );

	const { top, high, post, sill, face, frame, body, door } = look, o = off + 0.05;
	const finish = FINISH[ { tile: 'tile', brick: 'brick', stone: 'stone', chrome: 'chrome', iron: 'satin', wood: 'satin', dark: 'satin' }[ body ] ?? 'matte' ];

	// The glass, between its posts.
	const row = ROOMS.indexOf( front.room );
	glass.pane( post, w - post, o, 0, high, { row: row < 0 ? 7 : row, mode: look.glass, door: door - post, sill, frame: look.iron ? darker( face, 0.8 ) : look.glass === GLASS.papered ? look.paper : look.glass === GLASS.shut ? pick( [ 0x8b9094, 0x6c7378, 0x4e6474, 0x7a4038, 0xa7a08c ], hash( front.n + 8 ) ) : frame, seed: front.n % 997 } );

	// Its posts, and the wall under the glass (open at the door), a hand's breadth out from it.
	const out = off + ( look.iron ? 0.3 : look.hall ? 0.34 : 0.2 );
	solid.paint( face, finish );
	solid.box( 0, post, off, out, - 1.2, top, 'flr' );
	solid.box( w - post, w, off, out, - 1.2, top, 'flr' );
	if ( sill > 0.02 ) {

		const base = body === 'metal' && look.type !== 'boutique' ? pick( [ 0x6d6a64, 0x2c2e30, 0x8a8781 ], hash( front.n + 9 ) ) : face;
		solid.paint( base, finish );
		for ( const [ a0, a1 ] of [ [ post, door - 0.62 ], [ door + 0.62, w - post ] ] ) if ( a1 - a0 > 0.15 ) solid.box( a0, a1, off, out - 0.06, - 1.2, sill, 'ft' );

	}
	solid.paint( 0x7b766e, FINISH.matte );
	solid.box( door - 0.62, door + 0.62, off, out, - 1.2, 0.03, 'ft' );

	// --- over the glass --------------------------------------------------------------------------------
	const band = look.iron ? face : look.awning || look.letters ? ( body === 'wood' || body === 'dark' || body === 'stone' || body === 'chrome' ? face : darker( face, 0.92 ) ) : darker( look.board, 0.7 );
	const stand = out + ( look.hall ? 0.12 : 0.05 );
	solid.paint( band, look.letters || look.awning ? finish : FINISH.satin );
	if ( look.awning || look.letters ) solid.box( 0, w, off, stand, high, top - 0.08, 'flrb' );
	else solid.box( 0, w, off, stand, high, top - 0.08, 'lrb' );
	// A moulding along its top: a deep one on old iron and wood.
	const deep = look.iron ? 0.42 : body === 'wood' ? 0.24 : 0.09;
	solid.paint( look.iron ? face : body === 'wood' ? darker( frame, 1.1 ) : 0x77746d, FINISH.satin );
	solid.box( - 0.02, w + 0.02, off, stand + deep, top - ( look.iron ? 0.2 : 0.08 ), top + 0.02, 'flrtb' );

	const bh = top - 0.08 - high;
	if ( look.awning ) awning( front, look, { solid, signs }, words, own );
	else if ( look.letters ) {

		// Letters standing on the wall itself, lit from behind on some.
		const tone = bright( band ) > 120 ? ( bright( look.ink ) > 150 ? BLACK : look.ink ) : bright( look.ink ) < 110 ? WHITE : look.ink;
		// ( On iron, below the cornice and its blocks: they'd hide it from the street. )
		signs.board( { a0: 0.1, a1: w - 0.1, o: stand + 0.04, y0: look.iron ? high + 0.03 : high + bh * 0.08, y1: top - ( look.iron ? 0.42 : 0.12 ), word: own, bg: band, ink: tone, cut: true, glow: look.hall ? 0.75 : look.iron ? 0.15 : 0.3, most: look.hall ? 0.8 : look.iron ? 0.8 : 0.62 } );

	} else {

		// A board the width of the shop: a lit box of coloured plastic, or painted.
		signs.board( { a0: 0, a1: w, o: stand + 0.01, y0: high + 0.02, y1: top - 0.08, word: own, bg: look.board, ink: look.ink, glow: look.lit ? 0.55 : 0.08, most: 0.92 } );

	}

	// --- hung out over the sidewalk ----------------------------------------------------------------------
	const at = look.end ? w - 0.2 : 0.2;
	if ( look.tall ) {

		const word = words.word( TALL_WORD[ type ] ?? DOWN[ front.n % DOWN.length ] ), long = Math.min( front.tall - top - 1, 3 + hash( front.n + 31 ) * 1.6 ), y0 = top + 0.45, wide = 0.78;
		solid.paint( darker( look.board, 0.6 ), FINISH.satin );
		solid.box( at - 0.11, at + 0.11, off + 0.3, off + 0.3 + wide, y0, y0 + long, 'ftb' );
		const neon = hash( front.n + 32 ) < 0.6;
		signs.fin( { at, thick: 0.115, o0: off + 0.3, o1: off + 0.3 + wide, y0, y1: y0 + long, word, bg: neon ? darker( look.board, 0.45 ) : look.board, ink: neon ? pick( [ 0xff3b2e, 0xff6a4a, 0x37d3ff, 0xffd24a ], hash( front.n + 33 ) ) : look.ink, glow: 0.7, neon } );

	} else if ( look.hang ) {

		const picture = pictureOf( 'trade', TRADE_PICTURE[ type ] ?? 7 ), size = 0.7, y0 = Math.max( 2.75, high + 0.12 ), light = hash( front.n + 34 ) < 0.5;
		solid.paint( 0x1c1d1f, FINISH.satin );
		solid.box( at - 0.03, at + 0.03, stand + 0.12, stand + 0.12 + size, y0, y0 + size, 'ftb' );
		signs.fin( { at, thick: 0.034, o0: stand + 0.12, o1: stand + 0.12 + size, y0, y1: y0 + size, word: picture, bg: type === 'pharmacy' ? 0x0e7a3a : light ? WHITE : look.board, ink: type === 'pharmacy' ? WHITE : light ? BLACK : look.ink, glow: type === 'pharmacy' ? 0.6 : 0.12, picture: true } );

	}

	// In the window: a neon OPEN, a beer's glow in a bar's, bills stuck up inside a deli's.
	const from = door > w / 2 ? post + 0.12 : door + 0.8, room = ( door > w / 2 ? door - 0.8 : w - post - 0.12 ) - from;
	if ( look.open && room > 0.7 ) signs.board( { a0: from, a1: from + 0.8, o: o + 0.03, y0: 1.9, y1: 2.2, word: words.word( 'OPEN' ), bg: 0x14161c, ink: pick( [ 0xff2f2f, 0xff4a3a, 0x3fb8ff ], hash( front.n + 35 ) ), glow: 1, neon: true, most: 0.8 } );
	if ( look.beer && room > 1.6 ) signs.board( { a0: from + 0.95, a1: from + 1.6, o: o + 0.03, y0: 1.5, y1: 1.85, word: words.word( front.n % 2 ? 'BEER' : 'BAR' ), bg: 0x14161c, ink: pick( [ 0xffb02a, 0xff5a2a, 0x52e08a ], hash( front.n + 36 ) ), glow: 1, neon: true, cut: true, most: 0.9 } );
	if ( look.glass === GLASS.papered ) signs.board( { a0: Math.max( post + 0.1, w / 2 - 1.3 ), a1: Math.min( w - post - 0.1, w / 2 + 1.3 ), o: o + 0.03, y0: 1.55, y1: 2.15, word: words.word( NAMES.vacant[ front.n % 2 ] ), bg: pick( [ RED, WHITE, 0x1d4c8a ], hash( front.n + 37 ) ), ink: pick( [ WHITE, RED, WHITE ], hash( front.n + 37 ) ), glow: 0, most: 0.9 } );
	else if ( /deli|market|discount|phones|gifts|pizza|liquor/.test( type ) && room > 1.7 && look.glass === GLASS.shop ) {

		const many = Math.min( 3, Math.floor( room / 0.9 ) );
		for ( let k = 0; k < many; k ++ ) {

			const a = from + 0.1 + ( k + 0.2 * hash( front.n + k + 40 ) ) * room / many, ink = pick( [ RED, BLUE, GREEN, 0xd8531f, 0x7a2a82 ], hash( front.n + k + 44 ) ), up = sill + 0.08;
			signs.board( { a0: a, a1: a + 0.46, o: o + 0.025, y0: up, y1: up + 0.69, word: pictureOf( 'poster', Math.floor( hash( front.n + k + 50 ) * 8 ) ), bg: pick( [ WHITE, YELLOW, WHITE ], hash( front.n + k + 47 ) ), ink, glow: 0, picture: true } );

		}

	}

}

// The three kinds of awning New York has: a square box of cloth or plastic lit from inside, a quarter-round
// one, a straight slope; each with the name on its face and small words along its hem.
function awning( front, look, { solid, signs }, words, own ) {

	const { width: w, off } = front, { cloth, clothInk: ink, reach, top } = look, shape = look.awning;
	const o0 = off + 0.24, o1 = o0 + reach, low = Math.max( 2.28, look.high - 0.55 ), glow = look.lit ? 0.32 : 0.04;
	const hem = 0.24, trade = look.words.length ? words.word( look.words[ front.n % look.words.length ] ) : null;
	const small = hash( front.n + 60 ) < 0.45 ? words.word( PHONES[ front.n % PHONES.length ] ) : words.word( look.number );
	const dark = darker( cloth, 0.82 );
	// Along the hem: what it sells, or the number at both ends.
	const valance = ( y0, y1, o ) => { if ( trade && w > 3.4 ) signs.board( { a0: 0, a1: w, o, y0, y1, word: trade, bg: cloth, ink, glow, most: 0.86 } ); else signs.board( { a0: 0, a1: w, o, y0, y1, word: small, bg: cloth, ink, glow, most: 0.8 } ); };
	if ( shape === 'b' ) {

		// A box: a tall face, its top falling a little to the wall, and its ends lettered for those coming along the sidewalk.
		const high = Math.min( top - 0.1, low + 1.25 ), face0 = low + hem;
		valance( low, face0, o1 );
		signs.board( { a0: 0, a1: w, o: o1, y0: face0, y1: high - 0.12, word: own, bg: cloth, ink, glow, most: 0.95 } );
		solid.paint( dark, FINISH.cloth );
		solid.quad( 0, o1, high - 0.12, w, o1, high - 0.12, w, o0, high, 0, o0, high, 0, 0.1, 1, w, reach );
		solid.quad( 0, o0, low, w, o0, low, w, o1, low + 0.02, 0, o1, low + 0.02, 0, 0, - 1, w, reach );
		const side = words.word( { deli: 'DELI', pizza: 'PIZZA', nails: 'NAILS', pharmacy: 'DRUGS', liquor: 'BEER' }[ look.type ] ?? look.number );
		signs.end( { at: 0, way: - 1, o0, o1, y0: low, y1: high - 0.06, word: side, bg: cloth, ink, glow } );
		signs.end( { at: w, way: 1, o0, o1, y0: low, y1: high - 0.06, word: side, bg: cloth, ink, glow } );

	} else if ( shape === 'r' ) {

		// A quarter-round: up from the hem and over to the wall, the name on the curve.
		const high = Math.min( top - 0.06, low + hem + 1.05 ), rise = high - low - hem, steps = 5, points = [];
		for ( let k = 0; k <= steps; k ++ ) { const t = k / steps * Math.PI / 2; points.push( [ o0 + ( o1 - o0 ) * Math.cos( t ), low + hem + rise * Math.sin( t ) ] ); }
		valance( low, low + hem, o1 );
		signs.curve( { a0: 0, a1: w, points, word: own, bg: cloth, ink, glow, most: 0.9, from: 0, to: 0.8 } );
		solid.paint( dark, FINISH.cloth );
		solid.quad( 0, o0, low, w, o0, low, w, o1, low + 0.02, 0, o1, low + 0.02, 0, 0, - 1, w, reach );
		for ( const [ a, way ] of [ [ 0, - 1 ], [ w, 1 ] ] ) {

			// ( Its end: two four-sided pieces from the corner by the wall. )
			const [ p0, p1, , p3, , p5 ] = points;
			solid.quad( a, o0, low, a, o1, low, a, ...p0, a, ...p1, way, 0, 0, reach, 1 );
			solid.quad( a, o0, low, a, ...p1, a, ...p3, a, ...p5, way, 0, 0, reach, 1 );

		}

	} else {

		// A straight slope, its ends open or closed in.
		const high = Math.min( top - 0.04, low + hem + 0.95 );
		valance( low, low + hem, o1 );
		signs.curve( { a0: 0, a1: w, points: [ [ o1, low + hem ], [ o0, high ] ], word: own, bg: cloth, ink, glow, most: 0.7, from: 0, to: 1 } );
		solid.paint( dark, FINISH.cloth );
		solid.quad( 0, o0, high - 0.02, w, o0, high - 0.02, w, o1, low + hem - 0.02, 0, o1, low + hem - 0.02, 0, - 0.6, - 0.8, w, reach );
		if ( hash( front.n + 61 ) < 0.75 ) for ( const [ a, way ] of [ [ 0, - 1 ], [ w, 1 ] ] ) solid.quad( a, o0, low + hem, a, o1, low + hem, a, o1, low + hem, a, o0, high, way, 0, 0, reach, 1 );

	}

}

// The narrow door up to the flats, between two shops: its step, a light over it, its number, the bells.
function doorway( front, look, { solid, signs }, words ) {

	const { width: w, off } = front, { high, body, paint } = look, out = off + 0.16;
	const finish = bright( body ) < 110 ? FINISH.brick : FINISH.stone;
	solid.paint( body, finish );
	solid.box( 0, 0.17, off, out, - 1.2, high, 'flr' );
	solid.box( w - 0.17, w, off, out, - 1.2, high, 'flr' );
	solid.box( 0.17, w - 0.17, off, out, 2.72, high, 'fb' );
	solid.paint( 0x77746d, FINISH.satin );
	solid.box( - 0.01, w + 0.01, off, out + 0.07, high - 0.06, high + 0.02, 'fltrb' );
	// The door, a little back; glass over it.
	solid.paint( paint, FINISH.satin );
	solid.quad( 0.17, off + 0.03, 0.1, w - 0.17, off + 0.03, 0.1, w - 0.17, off + 0.03, 2.2, 0.17, off + 0.03, 2.2, 0, 1, 0, w, 2.1 );
	solid.paint( 0xffd9a0, FINISH.nightglow );
	solid.quad( 0.24, off + 0.035, 2.27, w - 0.24, off + 0.035, 2.27, w - 0.24, off + 0.035, 2.66, 0.24, off + 0.035, 2.66, 0, 1, 0, w, 0.4 );
	solid.paint( 0x1f262c, FINISH.satin );
	solid.quad( 0.36, off + 0.04, 0.95, w - 0.36, off + 0.04, 0.95, w - 0.36, off + 0.04, 2.05, 0.36, off + 0.04, 2.05, 0, 1, 0, w, 1 );
	solid.paint( 0x8a857b, FINISH.matte );
	solid.box( 0.1, w - 0.1, off, off + 0.3, - 1.2, 0.11, 'ftlr' );
	signs.board( { a0: w / 2 - 0.24, a1: w / 2 + 0.24, o: out + 0.012, y0: 2.8, y1: 3, word: words.word( look.number ), bg: body, ink: bright( body ) > 110 ? BLACK : GOLD, cut: true, glow: 0.05, most: 0.9 } );

}

// An office tower's way in: tall glass doors between polished stone, under a thin metal canopy.
function lobby( front, look, { solid, signs, glass }, words ) {

	const { width: w, off } = front, { high, body } = look, out = off + 0.22, post = 0.55;
	glass.pane( post, w - post, off + 0.05, 0, high - 0.7, { row: 6, mode: GLASS.bank, door: w / 2 - post, sill: 0.06, frame: 0x8a7a55, seed: front.n % 997 } );
	solid.paint( body, FINISH.stone );
	solid.box( 0, post, off, out, - 1.2, high, 'flr' );
	solid.box( w - post, w, off, out, - 1.2, high, 'flr' );
	solid.box( post, w - post, off, out, high - 0.7, high, 'fb' );
	solid.paint( 0xb5b8ba, FINISH.chrome );
	const reach = Math.min( 2.2, front.deep - 1.6 );
	if ( reach > 0.7 ) {

		solid.box( post - 0.15, w - post + 0.15, out, out + reach, high - 0.86, high - 0.7, 'flrt' );
		solid.paint( 0xfff0cf, FINISH.nightglow );
		solid.quad( post - 0.15, out, high - 0.865, w - post + 0.15, out, high - 0.865, w - post + 0.15, out + reach, high - 0.865, post - 0.15, out + reach, high - 0.865, 0, 0, - 1, w, reach );

	}
	signs.board( { a0: w / 2 - 0.9, a1: w / 2 + 0.9, o: out + 0.03, y0: high - 0.6, y1: high - 0.14, word: words.word( look.number ), bg: body, ink: bright( body ) > 110 ? BLACK : 0xd9dcde, cut: true, glow: 0.25, most: 0.95 } );
	solid.paint( 0x3a3b3d, FINISH.matte );
	solid.box( post, w - post, off, out + 0.02, - 1.2, 0.03, 'ft' );

}

// A theatre: doors along its front with bills in lit cases between, the marquee out over the sidewalk with
// the show's name on its three faces and bulbs all under it, and its own name up a tall sign.
function theatre( front, look, { solid, signs, glass }, words, own ) {

	const { width: w, off } = front, out = off + 0.2, high = 3.35, face = pick( [ 0xb9a582, 0x8a4a35, 0xcfc4a8, 0x6d5a48 ], hash( front.n + 1 ) );
	const wide = Math.min( w - 0.6, 15 ), a0 = ( w - wide ) / 2, a1 = a0 + wide, side = Math.max( 0.9, ( w - wide * 0.78 ) / 2 );
	glass.pane( side, w - side, off + 0.05, 0, high - 0.35, { row: 2, mode: GLASS.shop, door: ( w - side * 2 ) / 2, sill: 0.1, frame: 0x8a6a2e, seed: front.n % 997, pane: 1.05 } );
	solid.paint( face, FINISH.stone );
	solid.box( 0, side, off, out, - 1.2, 6.2, 'flr' );
	solid.box( w - side, w, off, out, - 1.2, 6.2, 'flr' );
	solid.box( side, w - side, off, out, high - 0.35, 6.2, 'fb' );
	solid.paint( darker( face, 1.05 ), FINISH.satin );
	solid.box( - 0.02, w + 0.02, off, out + 0.3, 6.1, 6.34, 'flrtb' );
	// The marquee.
	const reach = Math.max( 1.4, Math.min( 3.2, front.deep - 1 ) ), o0 = out, o1 = out + reach, y0 = 3.55, y1 = 5.15, trim = pick( [ 0x8e1b1b, 0x1a2f5c, 0xb08a3a, 0x17181a ], hash( front.n + 2 ) );
	const show = pictureOf( 'show', look.show );
	solid.paint( 0xffd488, FINISH.bulbs );
	solid.quad( a0, o0, y0, a1, o0, y0, a1, o1, y0, a0, o1, y0, 0, 0, - 1, wide, reach );
	solid.paint( trim, FINISH.satin );
	solid.quad( a0, o1, y1, a1, o1, y1, a1, o0, y1, a0, o0, y1, 0, 0, 1, wide, reach );
	// (A band of bulbs along its foot and its top, the lettered board between.)
	solid.paint( 0xffc86a, FINISH.bulbs );
	for ( const [ b0, b1 ] of [ [ y0, y0 + 0.24 ], [ y1 - 0.24, y1 ] ] ) {

		solid.quad( a0, o1, b0, a1, o1, b0, a1, o1, b1, a0, o1, b1, 0, 1, 0, wide, 0.24 );
		solid.quad( a0, o0, b0, a0, o1, b0, a0, o1, b1, a0, o0, b1, - 1, 0, 0, reach, 0.24 );
		solid.quad( a1, o1, b0, a1, o0, b0, a1, o0, b1, a1, o1, b1, 1, 0, 0, reach, 0.24 );

	}
	signs.board( { a0, a1, o: o1, y0: y0 + 0.24, y1: y1 - 0.24, word: own, bg: trim, ink: 0xffe9b8, glow: 0.8, most: 0.9 } );
	for ( const [ at, way ] of [ [ a0, - 1 ], [ a1, 1 ] ] ) signs.end( { at, way, o0, o1, y0: y0 + 0.24, y1: y1 - 0.24, word: show, bg: 0xfff6df, ink: BLACK, glow: 0.8, picture: true } );
	// The show up on a board over it.
	signs.board( { a0: w / 2 - 2.6, a1: w / 2 + 2.6, o: out + 0.5, y0: y1 + 0.1, y1: y1 + 2.7, word: show, bg: pick( [ 0x2a1450, 0x7a1220, 0x10343f, 0x1b1b1f ], hash( front.n + 3 ) ), ink: pick( [ 0xffd24a, 0xffffff, 0xff7a4a, 0x7ae0ff ], hash( front.n + 4 ) ), glow: 0.85, picture: true } );
	solid.paint( 0x1c1d1f, FINISH.satin );
	solid.box( w / 2 - 2.62, w / 2 + 2.62, out, out + 0.49, y1 + 0.08, y1 + 2.72, 'lrt' );
	// Its tall sign, bulbs down both edges.
	const at = look.show % 2 ? w - 1 : 1, long = Math.min( front.tall - 7.5, 8 );
	if ( long > 3.5 ) {

		const t0 = 6.6, b0 = out + 0.25, b1 = b0 + 1.15;
		solid.paint( 0xffc86a, FINISH.bulbs );
		solid.box( at - 0.17, at + 0.17, b0, b1, t0, t0 + long, 'ftb' );
		signs.fin( { at, thick: 0.175, o0: b0, o1: b1, y0: t0, y1: t0 + long, word: words.word( look.down ), bg: trim, ink: 0xffe2a0, glow: 0.8, neon: true } );

	}
	for ( const a of [ side / 2, w - side / 2 ] ) signs.board( { a0: a - 0.4, a1: a + 0.4, o: out + 0.03, y0: 0.95, y1: 2.15, word: pictureOf( 'poster', ( front.n + ( a > w / 2 ? 3 : 0 ) ) % 8 ), bg: 0xf4e6c8, ink: pick( [ 0x8e1b1b, 0x1a2f5c, 0x3a1a4a ], hash( front.n + a ) ), glow: 0.4, picture: true } );

}

/** The small things on a front, for the nearest ones only. */
export function drawNear( front, look, { solid } ) {

	const { width: w, off, n } = front, { type } = look, r = k => hash( n * 23 + k );
	if ( type === 'doorway' ) {

		// The door's panels, handle and plate, the bells beside it, a lamp in a cage.
		const o = off + 0.035;
		solid.paint( darker( look.paint, 0.7 ), FINISH.satin );
		for ( const [ y0, y1 ] of [ [ 0.24, 0.8 ] ] ) solid.box( 0.34, w - 0.34, o, o + 0.02, y0, y1, 'flrtb' );
		solid.paint( 0xc9a24a, FINISH.chrome );
		solid.box( w - 0.36, w - 0.31, o, o + 0.07, 0.95, 1.25, 'flrtb' );
		solid.box( 0.2, w - 0.2, o, o + 0.012, 0.12, 0.22, 'ft' );
		solid.paint( 0x9ea3a6, FINISH.chrome );
		solid.box( 0.04, 0.14, off + 0.16, off + 0.185, 1.3, 1.62, 'flrtb' );
		solid.paint( 0x1c1d1f, FINISH.satin );
		solid.box( w / 2 - 0.09, w / 2 + 0.09, off + 0.16, off + 0.34, 3.08, 3.16, 'flrt' );
		solid.paint( 0xffe2ae, FINISH.nightglow );
		solid.box( w / 2 - 0.07, w / 2 + 0.07, off + 0.18, off + 0.32, 2.98, 3.08, 'flrb' );
		return;

	}

	if ( type === 'lobby' || type === 'theatre' ) {

		// Brass posts and handles.
		solid.paint( 0xc3a45e, FINISH.chrome );
		const many = type === 'theatre' ? 6 : 2;
		for ( let k = 0; k < many; k ++ ) { const a = w / 2 + ( k - ( many - 1 ) / 2 ) * 1.05; solid.box( a - 0.03, a + 0.03, off + 0.06, off + 0.13, 0.85, 1.35, 'flrtb' ); }
		// A fire brigade's twin inlet, as every big building has at its foot.
		inlet( solid, w - 0.3, off + 0.22 );
		return;

	}

	const { top, high, post, sill, door, face, frame, body } = look, o = off + 0.05, out = off + ( look.iron ? 0.3 : look.hall ? 0.34 : 0.2 );
	if ( look.glass === GLASS.shop || look.glass === GLASS.shut || look.glass === GLASS.papered ) {

		if ( ! look.iron && body !== 'chrome' && ( r( 1 ) < 0.75 || look.glass === GLASS.shut ) ) {

			// The box a roll-down shutter winds up into, its rails, and on some a hand's breadth of it left down.
			solid.paint( pick( [ 0x84888b, 0x5c6165, 0x3a3d40, 0x6b5a48 ], r( 2 ) ), FINISH.slats );
			solid.box( post - 0.02, w - post + 0.02, out - 0.02, out + 0.2, high - 0.32, high, 'flrb' );
			solid.paint( 0x6d7276, FINISH.satin );
			for ( const a of [ post - 0.02, w - post - 0.05 ] ) solid.box( a, a + 0.07, o, out + 0.03, 0.02, high - 0.32, 'flr' );

		}

	}
	// The door's handle, its kick plate and what's stuck on its glass; the letterbox.
	if ( look.glass !== GLASS.shut ) {

		solid.paint( 0xc6cacd, FINISH.chrome );
		solid.box( door + 0.3, door + 0.35, o, o + 0.09, 0.85, 1.4, 'flrtb' );
		solid.box( door - 0.46, door + 0.46, o, o + 0.012, 0.05, 0.2, 'ft' );
		solid.paint( 0xe9e5da, FINISH.matte );
		solid.box( door - 0.2, door + 0.12, o, o + 0.01, 1.45, 1.62, 'f' );
		solid.paint( [ 0x2f62ad, 0xc4252a ][ n % 2 ], FINISH.matte );
		solid.box( door - 0.2, door - 0.06, o, o + 0.012, 1.3, 1.4, 'f' );

	}
	if ( body === 'wood' && sill > 0.3 ) {

		// Panels under the glass, the sill over them, and a moulding round the posts.
		solid.paint( darker( frame, 0.72 ), FINISH.satin );
		for ( const [ a0, a1 ] of [ [ post, door - 0.62 ], [ door + 0.62, w - post ] ] ) if ( a1 - a0 > 0.5 ) {

			const many = Math.max( 1, Math.round( ( a1 - a0 ) / 1.1 ) ), wide = ( a1 - a0 ) / many;
			for ( let k = 0; k < Math.min( 5, many ); k ++ ) solid.box( a0 + k * wide + 0.09, a0 + ( k + 1 ) * wide - 0.09, out - 0.06, out - 0.045, 0.14, sill - 0.1, 'ftb' );
			solid.box( a0, a1, out - 0.06, out + 0.02, sill, sill + 0.05, 'ftb' );

		}
		for ( const a of [ 0, w - post ] ) { solid.box( a - 0.02, a + post + 0.02, out, out + 0.04, - 0.3, 0.26, 'flrt' ); solid.box( a - 0.02, a + post + 0.02, out, out + 0.05, high - 0.16, high, 'flrb' ); }

	}
	if ( look.iron ) {

		// Cast iron: round columns with flutes, a base and a spread capital, before each post and between the panes.
		const many = Math.min( 5, Math.max( 1, Math.round( w / 2.3 ) ) );
		for ( let k = 0; k <= many; k ++ ) {

			const a = Math.min( w - 0.17, Math.max( 0.17, w * k / many ) );
			if ( Math.abs( a - door ) < 0.75 && k > 0 && k < many ) continue;
			column( solid, a, out - 0.02, high, face );

		}
		// Small blocks under the cornice.
		solid.paint( darker( face, 0.94 ), FINISH.satin );
		const blocks = Math.min( 8, Math.floor( w / 0.7 ) );
		for ( let k = 0; k < blocks; k ++ ) { const a = ( k + 0.5 ) * w / blocks; solid.box( a - 0.07, a + 0.07, out + 0.05, out + 0.36, top - 0.34, top - 0.2, 'flrb' ); }

	} else if ( body === 'chrome' ) {

		// Bands of ribbed steel, and a red line of neon.
		solid.paint( 0xd5dadd, FINISH.chrome );
		for ( let k = 0; k < 5; k ++ ) for ( const [ a0, a1 ] of [ [ post, door - 0.62 ], [ door + 0.62, w - post ] ] ) if ( a1 - a0 > 0.2 ) solid.box( a0, a1, out - 0.06, out - 0.02, 0.1 + k * 0.15, 0.2 + k * 0.15, 'ftb' );
		solid.paint( 0xff4436, FINISH.glow );
		solid.box( 0, w, out + 0.06, out + 0.09, high - 0.05, high - 0.01, 'flrb' );
		solid.box( 0, w, out + 0.06, out + 0.09, top - 0.06, top - 0.02, 'flrt' );

	} else if ( look.hall ) {

		// Fins of steel up its glass, and lights along the soffit.
		solid.paint( 0x8f9498, FINISH.chrome );
		const many = Math.min( 9, Math.max( 2, Math.round( ( w - post * 2 ) / 1.8 ) ) );
		for ( let k = 1; k < many; k ++ ) { const a = post + ( w - post * 2 ) * k / many; if ( Math.abs( a - door ) > 0.8 ) solid.box( a - 0.025, a + 0.025, o, o + 0.24, 0.1, high, 'flr' ); }
		solid.paint( 0xfff4dc, FINISH.glow );
		solid.quad( post, off + 0.1, high - 0.012, w - post, off + 0.1, high - 0.012, w - post, out, high - 0.012, post, out, high - 0.012, 0, 0, - 1, w, 0.2 );

	}
	if ( look.lamps && ! look.hall ) {

		// Lamps on bent arms, over the sign.
		const many = Math.min( look.iron ? 3 : 5, Math.max( 2, Math.round( w / 1.7 ) ) ), dark = r( 4 ) < 0.6 ? 0x1b1c1e : 0x9aa0a4;
		for ( let k = 0; k < many; k ++ ) {

			const a = ( k + 0.5 ) * w / many, y = top + 0.32, x = out + 0.62;
			solid.paint( dark, FINISH.satin );
			solid.box( a - 0.015, a + 0.015, off, x, y, y + 0.03, 'lrb' );
			solid.cone( a, x, y - 0.2, 0.15, y, 0.05 );
			solid.paint( 0xffe2ae, FINISH.nightglow );
			solid.quad( a - 0.1, x - 0.1, y - 0.19, a + 0.1, x - 0.1, y - 0.19, a + 0.1, x + 0.1, y - 0.19, a - 0.1, x + 0.1, y - 0.19, 0, 0, - 1, 0.2, 0.2 );

		}

	}
	if ( look.awning ) {

		// The frame inside it, and the arms back to the wall.
		solid.paint( 0x9aa0a4, FINISH.satin );
		const o0 = off + 0.24, o1 = o0 + look.reach, low = Math.max( 2.28, high - 0.55 ), many = Math.min( 5, Math.max( 2, Math.round( w / 1.6 ) ) );
		for ( let k = 0; k <= many; k ++ ) { const a = Math.min( w - 0.03, Math.max( 0.03, w * k / many ) ); solid.box( a - 0.014, a + 0.014, o0, o1 - 0.02, low + 0.01, low + 0.04, 'lrb' ); }
		solid.box( 0, w, o1 - 0.03, o1 - 0.005, low + 0.005, low + 0.035, 'b' );
		// (Lights inside a lit one.)
		if ( look.lit ) { solid.paint( 0xfff3d8, FINISH.nightglow ); solid.box( 0.2, w - 0.2, o0 + look.reach * 0.45, o0 + look.reach * 0.45 + 0.05, low + 0.3, low + 0.34, 'b' ); }

	}
	// Over the door: the cooler every small shop has, dripping on the step.
	if ( /deli|nails|barber|laundry|pizza|phones|discount|liquor|cleaners|hardware|restaurant/.test( type ) && r( 5 ) < 0.4 && look.glass === GLASS.shop ) {

		const up = high - 0.82;
		solid.paint( 0xc9c5b8, FINISH.slats );
		solid.box( door - 0.32, door + 0.32, o, o + 0.42, up, up + 0.42, 'flrtb' );
		solid.paint( 0x55585a, FINISH.satin );
		solid.box( door - 0.26, door + 0.26, o + 0.42, o + 0.43, up + 0.06, up + 0.36, 'f' );

	}
	if ( type === 'barber' ) {

		// (The pole: a tube of stripes between two caps; its stripes are drawn by the finish.)
		const a = look.end ? w - post / 2 : post / 2;
		solid.paint( 0xd6dadd, FINISH.chrome );
		solid.box( a - 0.08, a + 0.08, out, out + 0.2, 1.42, 1.5, 'flrtb' );
		solid.box( a - 0.08, a + 0.08, out, out + 0.2, 2.2, 2.3, 'flrtb' );
		for ( let k = 0; k < 6; k ++ ) { solid.paint( [ 0xc4161c, 0xf4f1ea, 0x1f4aa0 ][ k % 3 ], FINISH.nightglow ); solid.box( a - 0.06, a + 0.06, out + 0.03, out + 0.15, 1.5 + k * 0.117, 1.5 + ( k + 1 ) * 0.117, 'flr' ); }

	}
	// The doors down to its cellar, steel, flat in the sidewalk before it.
	if ( front.deep > 3 && /deli|market|restaurant|bar|pizza|liquor|hardware|discount/.test( type ) && w > 4.4 && r( 6 ) < 0.6 ) {

		const a = door > w / 2 ? Math.max( 0.9, w * 0.25 ) : Math.min( w - 0.9, w * 0.75 );
		solid.paint( 0x6e7174, FINISH.plate );
		for ( const s of [ - 0.72, 0.01 ] ) solid.box( a + s, a + s + 0.71, out + 0.12, out + 1.55, - 0.2, 0.035, 'flrt' );

	}
	if ( r( 7 ) < 0.3 ) inlet( solid, look.end ? 0.12 : w - 0.12, out );

}

function column( solid, a, o, high, face ) {

	solid.paint( face, FINISH.flutes );
	const r = 0.12, sides = 4, foot = 0.42, head = high - 0.26;
	for ( let k = 0; k < sides; k ++ ) {

		const t0 = Math.PI * k / sides, t1 = Math.PI * ( k + 1 ) / sides, m = ( t0 + t1 ) / 2;
		const x0 = a - Math.cos( t0 ) * r, x1 = a - Math.cos( t1 ) * r, p0 = o + Math.sin( t0 ) * r, p1 = o + Math.sin( t1 ) * r;
		solid.quad( x0, p0, foot, x1, p1, foot, x1, p1, head, x0, p0, head, - Math.cos( m ), Math.sin( m ), 0, 0.075, high );

	}
	solid.paint( face, FINISH.satin );
	solid.box( a - 0.16, a + 0.16, o - 0.05, o + 0.17, - 0.4, foot, 'flrt' );
	// ( Its capital spreads as it goes up. )
	const [ a0, a1, o1 ] = [ a - 0.13, a + 0.13, o + 0.13 ], [ b0, b1, o2 ] = [ a - 0.21, a + 0.21, o + 0.21 ];
	solid.quad( a0, o1, head, a1, o1, head, b1, o2, high, b0, o2, high, 0, 1, - 0.4, 0.3, 0.26 );
	solid.quad( a0, o - 0.05, head, a0, o1, head, b0, o2, high, b0, o - 0.05, high, - 1, 0, - 0.4, 0.2, 0.26 );
	solid.quad( a1, o1, head, a1, o - 0.05, head, b1, o - 0.05, high, b1, o2, high, 1, 0, - 0.4, 0.2, 0.26 );

}

// Two capped brass mouths on a pipe out of the wall, for the fire brigade's hoses.
function inlet( solid, a, o ) {

	solid.paint( 0xb08d3e, FINISH.chrome );
	solid.box( a - 0.05, a + 0.05, o - 0.02, o + 0.08, 0.42, 0.62, 'flrt' );
	for ( const s of [ - 0.12, 0.03 ] ) solid.box( a + s, a + s + 0.09, o + 0.06, o + 0.17, 0.48, 0.58, 'lrt' );
	solid.paint( 0xa81e1e, FINISH.satin );
	for ( const s of [ - 0.125, 0.025 ] ) solid.box( a + s, a + s + 0.1, o + 0.17, o + 0.2, 0.475, 0.585, 'flrt' );

}
