import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import { NAMES } from './york-fronts.js';
import { sendParts } from './part-send.js';

// The lettering of New York's shopfronts (york-shops.js), all on one picture. It holds no colours, only
// where there's paint: each sign's own two colours come with its shape. So its red, green and blue are
// three pictures in the room of one:
// - red: the real shops' names, a slot each, drawn as the ride comes near them and let go behind it;
// - green: the words any street has (DELI, PIZZA, NAILS, OPEN, a number, the made-up shops' names);
// - blue: what isn't lettering: scrawls for shutters, painted adverts for high walls, posters, the
//   trades' pictures for hung signs, theatres' boards.
// One picture for every square of the city, however many are up.

const SMALL = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SCALE = SMALL ? 0.5 : 1; // 2048 px, a phone's 1024
export const SIDE = 2048;
const W = 512, H = 64, COLUMNS = 4, ROWS = 32;

const FACES = {
	narrow: '800 SIZEpx "Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", Impact, sans-serif',
	bold: '800 SIZEpx "Helvetica Neue", Arial, sans-serif',
	plain: '600 SIZEpx "Helvetica Neue", Arial, sans-serif',
	light: '400 SIZEpx "Helvetica Neue", Arial, sans-serif',
	serif: '700 SIZEpx Georgia, "Times New Roman", serif',
	italic: 'italic 700 SIZEpx Georgia, "Times New Roman", serif',
	script: 'italic 600 SIZEpx "Brush Script MT", "Segoe Script", "Snell Roundhand", Georgia, cursive',
	round: '800 SIZEpx "Arial Rounded MT Bold", "Trebuchet MS", Verdana, sans-serif',
};

// The words besides the made-up shops' names: what's sold, along an awning's hem and down its ends; small
// signs in windows; street numbers and telephone numbers (555s: nobody's); down a tall sign, `|` first.
export const TRADES = {
	deli: [ 'COFFEE · SANDWICHES', 'COLD BEER · SODA', 'FLOWERS · FRUIT', 'HOT & COLD BUFFET', 'GROCERY', 'OPEN 24 HOURS' ], market: [ 'FLOWERS · FRUIT', 'MEATS · PRODUCE' ], pizza: [ 'PIZZA · HEROS · PASTA', 'BY THE SLICE' ],
	nails: [ 'MANICURE · PEDICURE' ], barber: [ 'CUTS · SHAVES' ], laundry: [ 'WASH · DRY · FOLD' ], cleaners: [ 'TAILORING · ALTERATIONS' ], hardware: [ 'KEYS · PAINT · TOOLS' ], liquor: [ 'FREE DELIVERY' ],
	diner: [ 'BREAKFAST · LUNCH · DINNER' ], restaurant: [ 'FREE DELIVERY', 'EAT IN · TAKE OUT' ], cafe: [ 'COFFEE · TEA · PASTRY' ], phones: [ 'REPAIRS · UNLOCKING' ], florist: [ 'FLOWERS · FRUIT' ],
};
const SMALL_WORDS = [ 'OPEN', 'ATM', '24 HRS', 'PIZZA', 'DELI', 'ICE', 'SALE', 'EAT', 'BEER', 'BAR', 'NAILS', 'DRUGS', 'FOOD', 'EXIT' ];
export const NUMBERS = [ '1187', '214', '88', '341', '1520', '77', '609', '455', '2310', '126', '963', '58' ];
export const PHONES = [ '212 555 0142', '212 555 0117', '718 555 0163', '718 555 0199' ];
export const DOWN = [ '|HOTEL', '|LIQUORS', '|PIZZA', '|DRUGS', '|DINER', '|PARKING', '|BAR', '|SHOES', '|DELI', '|THEATRE', '|BOOKS', '|NAILS' ];
export const SHOWS = [ [ 'MIDNIGHT', 'EXPRESS LANE' ], [ 'STARDUST', 'AVENUE' ], [ 'A CAB IN', 'THE RAIN' ], [ 'TAP CITY', 'THE MUSICAL' ] ];

const FACE_OF = { bank: 'serif', bar: 'serif', boutique: 'light', flagship: 'bold', theatre: 'serif', deli: 'narrow', pizza: 'italic', nails: 'script', diner: 'round', barber: 'serif', liquor: 'narrow', restaurant: 'serif', cafe: 'plain' };

// The blue pictures' places: [ x, y, w, h ].
const grid = ( n, across, x, y, w, h ) => Array.from( { length: n }, ( _, i ) => [ x + ( i % across ) * w, y + Math.floor( i / across ) * h, w, h ] );
export const PICTURES = {
	scrawl: grid( 4, 4, 0, 0, 512, 256 ),
	painted: grid( 8, 4, 0, 256, 512, 256 ),
	show: grid( 4, 4, 0, 768, 512, 256 ),
	trade: grid( 8, 16, 0, 1024, 128, 128 ),
	poster: grid( 8, 16, 1024, 1024, 128, 192 ),
	pole: [ [ 0, 1216, 64, 256 ] ],
	menu: grid( 4, 16, 64, 1216, 128, 192 ),
};
// ( Slightly in from the edge: the next one's paint isn't to show. )
export const pictureOf = ( name, k = 0 ) => { const list = PICTURES[ name ], [ x, y, w, h ] = list[ k % list.length ]; return { x, y, w, h, wide: 1, channel: 2 }; };

let sheet = null;
export function yorkWords() {

	if ( sheet ) return sheet;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = SIDE * SCALE;
	const c = canvas.getContext( '2d' );
	c.scale( SCALE, SCALE );
	c.fillStyle = '#000000';
	c.fillRect( 0, 0, SIDE, SIDE );

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = NoColorSpace;
	texture.anisotropy = SMALL ? 4 : 8;
	texture.minFilter = LinearMipmapLinearFilter;

	// One line in a box, as big as fits: the share of the box's width it takes.
	function line( text, x, y, w, h, face, { colour, down = false, most = 0.8 } ) {

		c.save();
		c.beginPath(); c.rect( x, y, w, h ); c.clip();
		c.globalCompositeOperation = 'lighter';
		c.fillStyle = colour;
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		let wide = 1;
		if ( down ) {

			// (Letters one under another, for a sign stood on end: its top is the slot's left.)
			const letters = [ ...text ], step = Math.min( h * 0.86, w * 0.97 / letters.length );
			c.font = FACES[ face ].replace( 'SIZE', Math.round( step * 0.94 ) );
			letters.forEach( ( letter, i ) => { c.save(); c.translate( x + w / 2 + ( i - ( letters.length - 1 ) / 2 ) * step, y + h / 2 ); c.rotate( - Math.PI / 2 ); c.fillText( letter, 0, step * 0.04 ); c.restore(); } );
			wide = letters.length * step / w;

		} else {

			let size = Math.round( h * most );
			c.font = FACES[ face ].replace( 'SIZE', size );
			let long = c.measureText( text ).width;
			// (A long name is set smaller, and squeezed a little before that.)
			const squeeze = Math.max( 0.78, Math.min( 1, w * 0.96 / long ) );
			if ( long * squeeze > w * 0.96 ) { size = Math.max( 10, Math.floor( size * w * 0.96 / ( long * squeeze ) ) ); c.font = FACES[ face ].replace( 'SIZE', size ); long = c.measureText( text ).width; }
			c.translate( x + w / 2, y + h / 2 + h * 0.03 );
			c.scale( squeeze, 1 );
			c.fillText( text, 0, 0 );
			wide = Math.max( 0.05, Math.min( 1, long * squeeze / w ) );

		}
		c.restore();
		return wide;

	}

	// --- the words -------------------------------------------------------------------------------------
	const words = new Map();
	let slot = 0, half = null;
	const word = ( text, face, small = false ) => {

		if ( words.has( text ) ) return;
		let box;
		if ( small && half ) { box = half; half = null; }
		else {

			if ( slot >= COLUMNS * ROWS ) return;
			box = [ slot % COLUMNS * W, Math.floor( slot / COLUMNS ) * H, small ? W / 2 : W, H ];
			slot ++;
			if ( small ) half = [ box[ 0 ] + W / 2, box[ 1 ], W / 2, H ];

		}

		const down = text[ 0 ] === '|', wide = line( down ? text.slice( 1 ) : text, ...box, face, { colour: '#00ff00', down } );
		words.set( text, { x: box[ 0 ], y: box[ 1 ], w: box[ 2 ], h: box[ 3 ], wide, channel: 1, down } );

	};
	const faces = Object.keys( FACES );
	for ( const [ type, names ] of Object.entries( NAMES ) ) names.forEach( ( name, i ) => word( name, i && type !== 'deli' && type !== 'boutique' ? faces[ ( name.length * 5 + i * 3 ) % faces.length ] : FACE_OF[ type ] ?? 'bold' ) );
	for ( const list of Object.values( TRADES ) ) for ( const text of list ) word( text, 'plain' );
	for ( const text of DOWN ) word( text, 'narrow' );
	for ( const text of PHONES ) word( text, 'plain', true );
	for ( const text of SMALL_WORDS ) word( text, 'round', true );
	for ( const text of NUMBERS ) word( text, 'serif', true );

	drawPictures( c, line );

	// --- the real names ----------------------------------------------------------------------------------
	const slots = new Array( COLUMNS * ROWS ).fill( null ), faceList = [ 'narrow', 'bold', 'serif', 'plain', 'italic', 'light', 'round', 'script' ];
	let parts = [], fresh = true;
	sheet = {
		texture, words,
		word: text => words.get( text ) ?? null,
		// A slot for a name, drawn: { x, y, w, h, wide, channel, slot }, or null while they're all in use.
		take( text, face = 0 ) {

			const i = slots.indexOf( null );
			if ( i < 0 ) return null;
			const x = i % COLUMNS * W, y = Math.floor( i / COLUMNS ) * H;
			c.save();
			// (Only the red's wiped: the others' pictures there stay.)
			c.globalCompositeOperation = 'multiply';
			c.fillStyle = '#00ffff';
			c.fillRect( x, y, W, H );
			c.restore();
			const wide = line( text, x, y, W, H, faceList[ face % faceList.length ], { colour: '#ff0000', most: 0.78 } );
			parts.push( [ x * SCALE, y * SCALE, W * SCALE, H * SCALE ] );
			return slots[ i ] = { x, y, w: W, h: H, wide, channel: 0, slot: i };

		},
		give( entry ) { if ( entry ) slots[ entry.slot ] = null; },
		get free() { return slots.reduce( ( n, s ) => n + ( s ? 0 : 1 ), 0 ); },
		// What's been drawn since goes to the graphics card, a slot at a time.
		send() {

			if ( ! parts.length ) return;
			if ( fresh ) texture.needsUpdate = true; else sendParts( texture, parts );
			fresh = false;
			parts = [];

		},
		bytes: canvas.width * canvas.height * 4 * 2.3,
	};
	texture.needsUpdate = true;
	return sheet;

}

// The blue: full paint is 1, half paint the scrawls' filling.
function drawPictures( c, line ) {

	const blue = share => `rgb( 0, 0, ${ Math.round( share * 255 ) } )`;
	const at = ( [ x, y, w, h ], fn ) => { c.save(); c.beginPath(); c.rect( x, y, w, h ); c.clip(); c.translate( x, y ); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round'; fn( w, h ); c.restore(); };
	const rough = k => { const v = Math.sin( k * 127.1 + 311.7 ) * 43758.5453; return v - Math.floor( v ); };

	// Scrawls: fat rounded shapes run together, filled and edged. They say nothing.
	PICTURES.scrawl.forEach( ( box, k ) => at( box, ( w, h ) => {

		const shapes = [];
		const many = 4 + k % 2;
		for ( let i = 0; i < many; i ++ ) {

			const cx = w * ( 0.17 + 0.66 * i / ( many - 1 ) ), cy = h * ( 0.52 + ( rough( k * 9 + i ) - 0.5 ) * 0.14 ), points = [];
			for ( let a = 0; a < 7; a ++ ) { const turn = a / 7 * Math.PI * 2, r = 0.62 + rough( k * 31 + i * 7 + a ) * 0.6; points.push( [ cx + Math.cos( turn ) * w * 0.085 * r, cy + Math.sin( turn ) * h * 0.31 * r ] ); }
			shapes.push( points );

		}

		const path = points => { c.beginPath(); points.forEach( ( p, i ) => { const q = points[ ( i + 1 ) % points.length ], mx = ( p[ 0 ] + q[ 0 ] ) / 2, my = ( p[ 1 ] + q[ 1 ] ) / 2; if ( i ) c.quadraticCurveTo( p[ 0 ], p[ 1 ], mx, my ); else { const o = points[ points.length - 1 ]; c.moveTo( ( o[ 0 ] + p[ 0 ] ) / 2, ( o[ 1 ] + p[ 1 ] ) / 2 ); c.quadraticCurveTo( p[ 0 ], p[ 1 ], mx, my ); } } ); c.closePath(); };
		c.globalCompositeOperation = 'source-over';
		// (Painted over the black, so its edge isn't added to its filling. Nothing else is there yet but the words, which are kept: see below.)
		const own = document.createElement( 'canvas' );
		own.width = w; own.height = h;
		const o = own.getContext( '2d' );
		o.lineJoin = 'round';
		for ( const points of shapes ) {

			o.fillStyle = blue( 0.5 ); o.strokeStyle = blue( 1 ); o.lineWidth = 9;
			o.beginPath();
			points.forEach( ( p, i ) => { const q = points[ ( i + 1 ) % points.length ]; if ( ! i ) { const l = points[ points.length - 1 ]; o.moveTo( ( l[ 0 ] + p[ 0 ] ) / 2, ( l[ 1 ] + p[ 1 ] ) / 2 ); } o.quadraticCurveTo( p[ 0 ], p[ 1 ], ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2 ); } );
			o.closePath(); o.fill(); o.stroke();
			o.lineWidth = 6;
			o.beginPath(); o.moveTo( points[ 0 ][ 0 ] - w * 0.04, points[ 0 ][ 1 ] ); o.quadraticCurveTo( points[ 2 ][ 0 ], points[ 2 ][ 1 ] - h * 0.2, points[ 4 ][ 0 ] + w * 0.03, points[ 4 ][ 1 ] ); o.stroke();

		}

		void path;
		c.globalCompositeOperation = 'lighter';
		c.drawImage( own, 0, 0 );

	} ) );

	// Painted adverts, high on a side wall for a hundred years: words nobody's sold under.
	const PAINTED = [ [ 'HOLLIS & SONS', 'FURS', 'WHOLESALE · RETAIL' ], [ 'KESTREL', 'SODA', 'FIVE CENTS' ], [ 'M. ABELMAN', 'TRIMMINGS', '4TH FLOOR' ], [ 'UNION PIANO CO.', 'PIANOS', 'TO RENT' ], [ 'STORAGE', 'MOVING · PACKING', 'FIREPROOF' ], [ 'BRIGHT STAR', 'FLOUR', 'BEST FOR BREAD' ], [ 'LOFTS TO LET', 'APPLY WITHIN', '' ], [ 'COHAN BROS.', 'HATS & CAPS', 'EST. 1894' ] ];
	PICTURES.painted.forEach( ( [ x, y, w, h ], k ) => {

		const [ top, big, small ] = PAINTED[ k ];
		at( [ x, y, w, h ], () => { c.strokeStyle = blue( 0.8 ); c.lineWidth = 7; if ( k % 3 !== 1 ) c.strokeRect( 14, 14, w - 28, h - 28 ); } );
		line( top, x + 30, y + 26, w - 60, 70, 'serif', { colour: blue( 0.85 ) } );
		line( big, x + 26, y + 92, w - 52, 96, 'narrow', { colour: blue( 1 ), most: 0.95 } );
		if ( small ) line( small, x + 40, y + 188, w - 80, 46, 'plain', { colour: blue( 0.8 ) } );

	} );

	// Theatres' boards: a show's name in two lines, as letters slid on a rail.
	PICTURES.show.forEach( ( [ x, y, w, h ], k ) => {

		const [ one, two ] = SHOWS[ k ];
		line( one, x + 20, y + 14, w - 40, 104, 'narrow', { colour: blue( 1 ), most: 0.9 } );
		line( two, x + 20, y + 112, w - 40, 84, 'narrow', { colour: blue( 1 ), most: 0.9 } );
		line( 'NOW PLAYING · TICKETS INSIDE', x + 40, y + 200, w - 80, 40, 'plain', { colour: blue( 0.9 ) } );

	} );

	// The trades' pictures for hung signs: a cup, a fork and knife, a glass, a hanger, an apple, a cross, scissors, a book.
	const trade = [
		() => { c.beginPath(); c.moveTo( 30, 46 ); c.lineTo( 82, 46 ); c.quadraticCurveTo( 82, 94, 56, 94 ); c.quadraticCurveTo( 30, 94, 30, 46 ); c.fill(); c.beginPath(); c.arc( 86, 62, 13, - 1.4, 1.6 ); c.stroke(); c.fillRect( 24, 100, 66, 7 ); },
		() => { c.fillRect( 42, 24, 9, 82 ); for ( const x of [ 32, 42.5, 53 ] ) c.fillRect( x, 22, 6, 30 ); c.fillRect( 32, 48, 27, 8 ); c.fillRect( 78, 24, 9, 82 ); c.beginPath(); c.ellipse( 84, 44, 12, 22, 0, 0, 7 ); c.fill(); },
		() => { c.beginPath(); c.moveTo( 28, 28 ); c.lineTo( 100, 28 ); c.lineTo( 64, 72 ); c.closePath(); c.fill(); c.fillRect( 60, 66, 8, 34 ); c.fillRect( 42, 98, 44, 8 ); },
		() => { c.beginPath(); c.moveTo( 64, 52 ); c.lineTo( 106, 88 ); c.lineTo( 22, 88 ); c.closePath(); c.stroke(); c.beginPath(); c.arc( 64, 36, 9, 2.6, 7.7 ); c.stroke(); },
		() => { c.beginPath(); c.arc( 50, 74, 24, 0, 7 ); c.arc( 78, 74, 24, 0, 7 ); c.fill(); c.beginPath(); c.moveTo( 64, 50 ); c.lineTo( 70, 28 ); c.stroke(); },
		() => { c.fillRect( 50, 22, 28, 84 ); c.fillRect( 22, 50, 84, 28 ); },
		() => { c.beginPath(); c.moveTo( 36, 24 ); c.lineTo( 80, 88 ); c.moveTo( 92, 24 ); c.lineTo( 48, 88 ); c.stroke(); for ( const x of [ 40, 88 ] ) { c.beginPath(); c.arc( x, 96, 11, 0, 7 ); c.stroke(); } },
		() => { c.beginPath(); c.moveTo( 64, 38 ); c.quadraticCurveTo( 42, 24, 20, 34 ); c.lineTo( 20, 94 ); c.quadraticCurveTo( 42, 84, 64, 98 ); c.quadraticCurveTo( 86, 84, 108, 94 ); c.lineTo( 108, 34 ); c.quadraticCurveTo( 86, 24, 64, 38 ); c.stroke(); c.fillRect( 61, 38, 6, 58 ); },
	];
	PICTURES.trade.forEach( ( box, k ) => at( box, () => { c.fillStyle = c.strokeStyle = blue( 1 ); c.lineWidth = 8; trade[ k ](); } ) );

	// Bills for windows and hoardings: a block of picture, a big word, lines too small to read.
	PICTURES.poster.forEach( ( box, k ) => at( box, ( w, h ) => {

		c.fillStyle = blue( 1 );
		if ( k % 4 === 0 ) { c.beginPath(); c.arc( w / 2, h * 0.36, 34, 0, 7 ); c.fill(); } else if ( k % 4 === 1 ) for ( let i = 0; i < 5; i ++ ) c.fillRect( 16 + i * 20, 22 + i * 9, 13, 84 - i * 9 ); else if ( k % 4 === 2 ) { c.beginPath(); c.moveTo( 16, 104 ); c.lineTo( w / 2, 18 ); c.lineTo( w - 16, 104 ); c.fill(); } else c.fillRect( 18, 20, w - 36, 78 );
		c.fillRect( 14, h * 0.62, w - 28, 22 );
		c.globalAlpha = 0.8;
		for ( let i = 0; i < 3; i ++ ) c.fillRect( 14 + i * 5, h * 0.78 + i * 12, w - 28 - i * 14, 5 );

	} ) );
	// A menu: a heading and columns of lines.
	PICTURES.menu.forEach( ( box, k ) => at( box, ( w, h ) => { c.fillStyle = blue( 1 ); c.fillRect( 24, 14, w - 48, 14 ); c.globalAlpha = 0.7; for ( const x of [ 14, 70 ] ) for ( let i = 0; i < 12; i ++ ) if ( ( i + k ) % 5 ) c.fillRect( x, 42 + i * 11, 24 + ( i * 7 + k * 5 ) % 18, 4 ); } ) );
	// A barber's pole.
	at( PICTURES.pole[ 0 ], ( w, h ) => { c.fillStyle = blue( 1 ); for ( let i = - 1; i < 7; i ++ ) { c.beginPath(); c.moveTo( 0, i * 48 + 48 ); c.lineTo( w, i * 48 ); c.lineTo( w, i * 48 + 24 ); c.lineTo( 0, i * 48 + 72 ); c.fill(); } } );

}
