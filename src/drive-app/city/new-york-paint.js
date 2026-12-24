import { CanvasTexture, Color, BufferAttribute, BufferGeometry, DoubleSide, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { NIGHT } from './lighting.js';

// What New York's street things (new-york-kit.js) are painted with: one material for all of them, so
// that a square's worth goes to the graphics card in one draw. Each point has its own colour, and may
// also have a bit of the one picture sheet here (letters, made-up posters, magazines, plywood), glow by
// itself (a globe, a lit poster), or say that its bit of the sheet is ink (letters on any colour).
// The sheet's drawn here with a canvas, all of it made up: no real brand, poster or paper's on it.

// The sheet: px across and down.
const SIDE = 1024;
// The rows of letters: px tall, and what's in them.
const TALL = 64;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&.\'-/$!,()';
// Where the rest is on it: [ x, y, wide, tall ].
export const PICTURES = {
	white: [ 960, 960, 64, 64 ],
	poster0: [ 0, 256, 128, 224 ], poster1: [ 128, 256, 128, 224 ], poster2: [ 256, 256, 128, 224 ], poster3: [ 384, 256, 128, 224 ],
	poster4: [ 512, 256, 128, 224 ], poster5: [ 640, 256, 128, 224 ], poster6: [ 768, 256, 128, 224 ], poster7: [ 896, 256, 128, 224 ],
	magazines: [ 0, 480, 256, 192 ], snacks: [ 256, 480, 256, 96 ], food: [ 256, 576, 256, 96 ],
	ply: [ 512, 480, 256, 128 ], under: [ 512, 608, 128, 64 ], paper: [ 640, 608, 64, 64 ], bills: [ 768, 480, 256, 128 ],
	walk: [ 704, 608, 64, 64 ], hand: [ 768, 608, 64, 64 ], mesh: [ 832, 608, 64, 64 ], granite: [ 896, 608, 64, 64 ], card: [ 960, 608, 64, 64 ],
	soot: [ 0, 672, 256, 64 ],
	// (Tokyo's, tokyo-kit.js: the tall ones lie on their side, their top to the left.)
	...Object.fromEntries( [ 0, 1, 2, 3 ].map( i => [ `nobori${ i }`, [ 256 + i * 192, 672, 192, 64 ] ] ) ), nobori4: [ 640, 960, 192, 64 ],
	tomare: [ 0, 960, 64, 64 ], denchu0: [ 64, 960, 160, 64 ], denchu1: [ 224, 960, 160, 64 ], chika: [ 384, 960, 256, 64 ], chikaen: [ 832, 960, 128, 64 ],
	// (The posters again, in French, for Paris.)
	...Object.fromEntries( [ 0, 1, 2, 3, 4, 5, 6, 7 ].map( i => [ `affiche${ i }`, [ i * 128, 736, 128, 224 ] ] ) ),
};

// Letters' widths as parts of their height, where there's no canvas to measure with (node).
const wide = ch => ( /[MWmw]/.test( ch ) ? 0.62 : /[ilI1.,'!()j]/.test( ch ) ? 0.24 : /[frt/\-]/.test( ch ) ? 0.32 : /[a-z]/.test( ch ) ? 0.4 : 0.46 );

let sheet = null;
/** The sheet: { texture (null in node), glyphs: { letter: [ u0, v0, u1, v1, width / height ] } }. */
function sheetOf() {

	if ( sheet ) return sheet;
	const glyphs = {}, c = typeof document !== 'undefined' ? document.createElement( 'canvas' ).getContext?.( '2d' ) : null;
	if ( c ) c.canvas.width = c.canvas.height = SIDE, c.fillStyle = '#000', c.fillRect( 0, 0, SIDE, 256 );
	const font = `700 46px "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif`;
	if ( c?.measureText ) c.font = font;
	let x = 0, y = 0;
	for ( const ch of LETTERS ) {

		// (Squeezed a little, as road signs' letters are.)
		const measured = c?.measureText?.( ch )?.width, w = Math.max( 10, Math.round( ( measured ? measured * 0.86 : wide( ch ) * TALL ) + 3 ) );
		if ( x + w + 4 > SIDE ) x = 0, y += TALL;
		if ( c?.save ) {

			c.save(); c.translate( x + 2, y ); c.scale( 0.86, 1 );
			c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
			c.fillText( ch, 1.5, 48 );
			c.restore();

		}

		glyphs[ ch ] = [ ( x + 2 ) / SIDE, 1 - ( y + TALL - 1 ) / SIDE, ( x + 2 + w ) / SIDE, 1 - ( y + 1 ) / SIDE, w / TALL ];
		x += w + 4;

	}

	// (A gap between words: a black bit after the last letter.)
	glyphs[ ' ' ] = [ ( x + 6 ) / SIDE, 1 - ( y + 50 ) / SIDE, ( x + 10 ) / SIDE, 1 - ( y + 14 ) / SIDE, 0.22 ];
	if ( c?.save ) for ( const [ name, [ px, py, w, h ] ] of Object.entries( PICTURES ) ) {

		c.save(); c.beginPath(); c.rect( px, py, w, h ); c.clip(); c.translate( px, py );
		draw( c, name, w, h );
		c.restore();

	}

	let texture = null;
	if ( c?.save ) {

		texture = new CanvasTexture( c.canvas );
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;

	}

	return sheet = { texture, glyphs };

}

// A run of made-up numbers, the same each time.
const dice = seed => () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;

// The posters: [ paper, ink, second colour, lines, picture ].
const POSTERS = [
	[ '#0f3b57', '#ffffff', '#f2b134', [ 'SEE A', 'SHOW' ], 'curtain' ],
	[ '#f4efe4', '#1d1d1b', '#d1462f', [ 'READ', 'MORE', 'BOOKS' ], 'book' ],
	[ '#1b1b3a', '#ffffff', '#ff5d8f', [ 'OPEN', 'LATE' ], 'moon' ],
	[ '#ffcf33', '#1d1d1b', '#ffffff', [ 'TAKE THE', 'FERRY' ], 'boat' ],
	[ '#2f7d5b', '#ffffff', '#bfe3b4', [ 'PLANT', 'A TREE' ], 'tree' ],
	[ '#e9572b', '#ffffff', '#ffd9a0', [ 'HOT', 'SOUP' ], 'bowl' ],
	[ '#dfeaf2', '#16324a', '#4a90c2', [ 'DRINK', 'WATER' ], 'glass' ],
	[ '#6a2c91', '#ffffff', '#f7c5ff', [ 'DANCE', 'ALL WEEK' ], 'record' ],
];
const AFFICHES = [ [ 'CE SOIR', 'AU THÉÂTRE' ], [ 'LISEZ', 'UN LIVRE' ], [ 'OUVERT', 'LA NUIT' ], [ 'SUR', 'LA SEINE' ], [ 'PLANTEZ', 'UN ARBRE' ], [ 'SOUPE', 'CHAUDE' ], [ 'BUVEZ', 'DE L’EAU' ], [ 'DANSE', 'TOUT L’ÉTÉ' ] ];

const MINCHO = '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", Meiryo, sans-serif';
// Tokyo's banners and the adverts on its poles: [ ground, ink, edge, words ].
const SIDEWAYS = {
	nobori0: [ '#d3231f', '#ffffff', '#f7d23a', 'ラーメン' ], nobori1: [ '#f4c81c', '#c3221f', '#c3221f', '大売出し' ], nobori2: [ '#1f4f9c', '#ffffff', '#ffffff', '営業中' ], nobori3: [ '#f6f3ea', '#1d1d1b', '#d3231f', '手打そば' ],
	nobori4: [ '#2f7d4b', '#ffffff', '#f7d23a', 'お弁当' ], denchu0: [ '#ffffff', '#1c5aa8', '#1c5aa8', '歯科医院' ], denchu1: [ '#1d7a4c', '#ffffff', '#ffffff', '質この先' ],
};

function draw( c, name, w, h ) {

	const fill = ( colour, x = 0, y = 0, a = w, b = h ) => { c.fillStyle = colour; c.fillRect( x, y, a, b ); };
	const disc = ( colour, x, y, r ) => { c.fillStyle = colour; c.beginPath(); c.arc( x, y, r, 0, 7 ); c.fill(); };
	const shape = ( colour, ...at ) => { c.fillStyle = colour; c.beginPath(); at.forEach( ( [ x, y ], i ) => c[ i ? 'lineTo' : 'moveTo' ]( x, y ) ); c.fill(); };
	const roll = dice( name.length * 7919 + name.charCodeAt( name.length - 1 ) * 104729 );
	fill( '#fff' );
	if ( /^(poster|affiche)/.test( name ) ) {

		const which = + name.at( - 1 ), [ paper, ink, second, words, picture ] = POSTERS[ which ], lines = name[ 0 ] === 'a' ? AFFICHES[ which ] : words;
		const wash = c.createLinearGradient( 0, 0, 0, h );
		wash.addColorStop( 0, paper ); wash.addColorStop( 1, second === '#ffffff' ? '#f08a24' : paper );
		fill( wash );
		const m = w / 2, y = h * 0.36;
		if ( picture === 'curtain' ) { for ( let i = 0; i < 9; i ++ ) fill( i % 2 ? '#a3182c' : '#7d0f20', i * w / 9, 0, w / 9 + 1, h * 0.56 ); disc( second, m, h * 0.5, 34 ); fill( '#3a2413', 0, h * 0.56, w, 10 ); disc( '#1d1d1b', m, h * 0.42, 9 ); fill( '#1d1d1b', m - 9, h * 0.45, 18, 26 ); }
		if ( picture === 'book' ) { shape( second, [ m, y - 24 ], [ m + 48, y - 40 ], [ m + 48, y + 34 ], [ m, y + 48 ] ); shape( '#e98b4c', [ m, y - 24 ], [ m - 48, y - 40 ], [ m - 48, y + 34 ], [ m, y + 48 ] ); for ( let i = 0; i < 5; i ++ ) { fill( ink, m + 10, y - 12 + i * 9, 28, 2 ); fill( ink, m - 38, y - 12 + i * 9, 28, 2 ); } }
		if ( picture === 'moon' ) { disc( second, m + 8, y, 38 ); disc( paper, m + 24, y - 8, 33 ); for ( let i = 0; i < 26; i ++ ) disc( '#fff', roll() * w, roll() * h * 0.55, 1.4 ); }
		if ( picture === 'boat' ) { fill( '#2b6ca3', 0, y + 26, w, 26 ); shape( '#fff', [ 18, y + 12 ], [ 110, y + 12 ], [ 96, y + 34 ], [ 30, y + 34 ] ); fill( '#f08a24', 40, y - 8, 46, 20 ); fill( '#1d1d1b', 66, y - 26, 10, 18 ); for ( let i = 0; i < 4; i ++ ) fill( '#2b6ca3', 44 + i * 10, y - 3, 6, 7 ); }
		if ( picture === 'tree' ) { fill( '#5b3a21', m - 5, y + 8, 10, 46 ); for ( let i = 0; i < 9; i ++ ) disc( i % 2 ? second : '#8fcf87', m - 26 + roll() * 52, y - 30 + roll() * 40, 18 ); }
		if ( picture === 'bowl' ) { c.fillStyle = '#fff'; c.beginPath(); c.arc( m, y, 42, 0, Math.PI ); c.fill(); fill( second, m - 42, y - 6, 84, 8 ); for ( let i = 0; i < 3; i ++ ) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo( m - 20 + i * 20, y - 14 ); c.bezierCurveTo( m - 32 + i * 20, y - 28, m - 8 + i * 20, y - 34, m - 20 + i * 20, y - 50 ); c.stroke(); } }
		if ( picture === 'glass' ) { shape( '#fff', [ m - 26, y - 44 ], [ m + 26, y - 44 ], [ m + 19, y + 48 ], [ m - 19, y + 48 ] ); shape( second, [ m - 23, y - 18 ], [ m + 23, y - 18 ], [ m + 17, y + 44 ], [ m - 17, y + 44 ] ); }
		if ( picture === 'record' ) { disc( '#141414', m, y, 44 ); disc( '#2c2c2c', m, y, 34 ); disc( '#141414', m, y, 28 ); disc( second, m, y, 14 ); disc( '#141414', m, y, 3 ); }
		c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
		lines.forEach( ( line, i ) => { c.font = `800 ${ Math.min( 34, 190 / line.length ) }px Arial, "Liberation Sans", sans-serif`; c.fillText( line, m, h * 0.74 + i * 30 - ( lines.length - 2 ) * 12 ); } );

	} else if ( /^(nobori|denchu)/.test( name ) ) {

		// A word down it, a letter under another: the picture's top is its left.
		const [ ground, ink, edge, words ] = SIDEWAYS[ name ], step = w / ( words.length + 0.5 );
		fill( ground ); fill( edge, 0, 0, w, 5 ); fill( edge, 0, h - 5, w, 5 ); fill( edge, 0, 0, 7, h ); fill( edge, w - 7, 0, 7, h );
		c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${ Math.min( 50, Math.floor( step * 1.04 ) ) }px ${ MINCHO }`;
		[ ...words ].forEach( ( ch, i ) => { c.save(); c.translate( step * ( i + 0.75 ), h / 2 ); c.rotate( - Math.PI / 2 ); c.fillText( ch === 'ー' ? '｜' : ch, 0, 1 ); c.restore(); } );

	} else if ( name === 'tomare' ) {

		fill( '#c3221f' );
		c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 13px ${ MINCHO }`; c.fillText( '止まれ', w / 2, h * 0.25 );
		c.font = '700 8px Arial, "Liberation Sans", sans-serif'; c.fillText( 'STOP', w / 2, h * 0.43 );

	} else if ( name === 'chika' ) {

		fill( '#1b4fa0' ); fill( '#ffffff', 0, h - 7, w, 3 );
		c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `900 34px ${ MINCHO }`; c.fillText( '地下鉄', 14, h * 0.46 );
		c.font = '700 22px Arial, "Liberation Sans", sans-serif'; c.fillText( 'Subway', 122, h * 0.48 );
		fill( '#f2c21a', 206, 12, 38, 38 ); c.fillStyle = '#1d1d1b'; c.textAlign = 'center'; c.fillText( 'A3', 225, h * 0.5 );

	} else if ( name === 'chikaen' ) {

		// (Half as wide as it's shown.)
		fill( '#1b4fa0' ); fill( '#ffffff', 0, h - 7, w, 3 );
		c.save(); c.scale( 0.5, 1 );
		c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 40px Arial, "Liberation Sans", sans-serif'; c.fillText( 'Subway', 16, h * 0.46 );
		c.fillStyle = '#f2c21a'; c.fillRect( 200, 10, 42, 40 ); c.fillStyle = '#1d1d1b'; c.textAlign = 'center'; c.font = '700 24px Arial, "Liberation Sans", sans-serif'; c.fillText( 'A3', 221, h * 0.48 );
		c.restore();

	} else if ( name === 'magazines' || name === 'snacks' ) {

		// Rows of covers, or of packets, on dark shelves.
		fill( '#1b1c1e' );
		const rows = name === 'magazines' ? 4 : 3, tall = h / rows, inks = [ '#d7263d', '#f4d35e', '#1b998b', '#f7f3ea', '#2e294e', '#ee964b', '#3d7ea6', '#e86a92', '#8cb369', '#ffffff' ];
		for ( let r = 0; r < rows; r ++ ) for ( let x = 2; x < w - 8; ) {

			const a = name === 'magazines' ? 20 + roll() * 6 : 9 + roll() * 8, ink = inks[ Math.floor( roll() * inks.length ) ];
			fill( ink, x, r * tall + 4, a, tall - 7 );
			fill( inks[ Math.floor( roll() * inks.length ) ], x + 2, r * tall + 6, a - 4, 7 );
			if ( name === 'magazines' ) { disc( '#c99a78', x + a / 2, r * tall + 24, 6 ); fill( inks[ Math.floor( roll() * inks.length ) ], x + a / 2 - 8, r * tall + 31, 16, 12 ); }
			x += a + 2;

		}

	} else if ( name === 'food' ) {

		fill( '#7d1420' );
		for ( let i = 0; i < 4; i ++ ) {

			const x = 32 + i * 64;
			disc( '#f6f1e4', x, 40, 27 );
			disc( [ '#c8812f', '#e0b04a', '#9b4a22', '#d8a657' ][ i ], x - 4, 38, 17 );
			disc( [ '#4c8a3a', '#b8322a', '#4c8a3a', '#b8322a' ][ i ], x + 11, 44, 9 );
			fill( '#ffd23f', x - 24, 74, 48, 12 );
			fill( '#1d1d1b', x - 18, 78, 36, 4 );

		}

	} else if ( name === 'ply' ) {

		// Plywood that's been painted over and over, its sheets' edges showing (greys, for the colour to be laid on).
		fill( '#e2e2e2' );
		for ( let i = 0; i < 90; i ++ ) fill( `rgba(${ roll() > 0.5 ? '255,255,255' : '90,90,90' },${ 0.05 + roll() * 0.08 })`, roll() * w, roll() * h, 20 + roll() * 60, 2 + roll() * 14 );
		for ( const x of [ 0, 128, 254 ] ) fill( '#6d6d6d', x, 0, 2, h );
		fill( '#b8b8b8', 0, 0, w, 4 ); fill( '#7a7a7a', 0, h - 5, w, 5 );
		for ( let i = 0; i < 12; i ++ ) fill( 'rgba(70,60,50,0.3)', roll() * w, 8, 1.5, 20 + roll() * 70 );

	} else if ( name === 'under' ) {

		// The deck from below: boards, and the steel across them.
		fill( '#8f8a80' );
		for ( let i = 0; i < 8; i ++ ) fill( i % 2 ? '#7c776d' : '#9b958a', 0, i * 8, w, 7 );
		for ( let i = 0; i < 4; i ++ ) fill( '#5b5a56', i * 32, 0, 5, h );

	} else if ( name === 'paper' ) {

		fill( '#efece4' ); fill( '#1d1d1b', 4, 4, w - 8, 9 );
		fill( '#8f8b83', 5, 18, 30, 26 );
		for ( let i = 0; i < 10; i ++ ) fill( '#77736b', i < 5 ? 38 : 5, i < 5 ? 19 + i * 5 : 23 + i * 5, i < 5 ? 21 : 54, 2 );

	} else if ( name === 'bills' ) {

		// Made-up bills pasted in a row.
		fill( '#d9d6cc' );
		const inks = [ [ '#e4312b', '#fff' ], [ '#111', '#f7e733' ], [ '#f2f2f2', '#111' ], [ '#1c77c3', '#fff' ] ], words = [ 'LIVE', 'NOW', 'LOUD', 'JUNE' ];
		for ( let i = 0; i < 8; i ++ ) {

			const [ paper, ink ] = inks[ ( i * 3 + ( i > 3 ? 1 : 0 ) ) % 4 ];
			fill( paper, ( i % 4 ) * 64 + 1, i > 3 ? 65 : 1, 62, 62 );
			c.fillStyle = ink; c.textAlign = 'center'; c.font = '900 22px Arial, "Liberation Sans", sans-serif';
			c.fillText( words[ ( i * 3 + ( i > 3 ? 1 : 0 ) ) % 4 ], ( i % 4 ) * 64 + 32, ( i > 3 ? 64 : 0 ) + 28 );
			for ( let k = 0; k < 4; k ++ ) fill( ink, ( i % 4 ) * 64 + 12, ( i > 3 ? 64 : 0 ) + 36 + k * 6, 40, 2 );

		}

	} else if ( name === 'walk' || name === 'hand' ) {

		fill( '#070707' );
		c.strokeStyle = c.fillStyle = name === 'walk' ? '#f3f6ff' : '#ff7a1c'; c.lineCap = 'round';
		const line = ( width, ...at ) => { c.lineWidth = width; c.beginPath(); at.forEach( ( [ x, y ], i ) => c[ i ? 'lineTo' : 'moveTo' ]( x, y ) ); c.stroke(); };
		if ( name === 'walk' ) { disc( '#f3f6ff', 36, 12, 6 ); line( 9, [ 33, 24 ], [ 31, 37 ] ); line( 5, [ 31, 37 ], [ 39, 46 ], [ 41, 57 ] ); line( 5, [ 30, 38 ], [ 26, 48 ], [ 18, 56 ] ); line( 4, [ 34, 24 ], [ 43, 30 ], [ 48, 36 ] ); line( 4, [ 30, 24 ], [ 22, 30 ], [ 20, 38 ] ); }
		else { line( 7, [ 24, 34 ], [ 24, 16 ] ); line( 7, [ 32, 34 ], [ 32, 11 ] ); line( 7, [ 40, 34 ], [ 40, 15 ] ); line( 6, [ 47, 38 ], [ 47, 23 ] ); line( 7, [ 24, 44 ], [ 13, 33 ] ); fill( '#ff7a1c', 21, 32, 29, 20 ); disc( '#ff7a1c', 35, 50, 9 ); }

	} else if ( name === 'mesh' ) {

		fill( '#5a5a5a' );
		for ( let i = 0; i < 64; i ++ ) disc( '#101010', 4 + ( i % 8 ) * 8, 4 + Math.floor( i / 8 ) * 8, 2.6 );

	} else if ( name === 'granite' ) {

		fill( '#c9c6c1' );
		for ( let i = 0; i < 420; i ++ ) fill( [ '#8d8a87', '#eceae6', '#a7a29b', '#6e6b69' ][ i % 4 ], roll() * w, roll() * h, 2, 2 );

	} else if ( name === 'card' ) {

		fill( '#c39a6b' );
		for ( let i = 0; i < 9; i ++ ) fill( i % 2 ? '#ad8557' : '#d1ab7d', 0, i * 7, w, 5 );
		fill( '#e8e3d8', 26, 0, 5, h );

	} else if ( name === 'soot' ) {

		const wash = c.createLinearGradient( 0, 0, 0, h );
		wash.addColorStop( 0, '#ffffff' ); wash.addColorStop( 1, '#6f6a64' );
		fill( wash );

	}

}

const colour = new Color();

// A shape being put together, with its colours and its bits of the sheet. Corners are given in turn as
// they're seen from in front (the other way round to a clock's hands).
export class Making {

	constructor() {

		this.at = []; this.up = []; this.dye = []; this.pic = [];
		this.glow = 0;

	}

	/** One point. uv: on the sheet; ink: 0 a picture under the colour, 0.6 dark letters, 1 white ones. */
	point( [ x, y, z ], [ a, b, c ], hex, u, v, ink = 0 ) {

		colour.set( hex );
		this.at.push( x, y, z );
		this.up.push( a, b, c, 0 );
		this.dye.push( Math.round( colour.r * 255 ), Math.round( colour.g * 255 ), Math.round( colour.b * 255 ) );
		this.pic.push( u, v, this.glow, ink );

	}

	/** Four corners, bottom left first. picture: a PICTURES name, or { uv: [ u0, v0, u1, v1 ], ink }. normals: one for each corner. */
	quad( a, b, c, d, hex, picture = null, normals = null ) {

		// (By its diagonals, so that two corners on one spot do no harm: a face with no way up comes out as black squares on the screen.)
		const e = [ c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ], c[ 2 ] - a[ 2 ] ], f = [ d[ 0 ] - b[ 0 ], d[ 1 ] - b[ 1 ], d[ 2 ] - b[ 2 ] ];
		let n = [ e[ 1 ] * f[ 2 ] - e[ 2 ] * f[ 1 ], e[ 2 ] * f[ 0 ] - e[ 0 ] * f[ 2 ], e[ 0 ] * f[ 1 ] - e[ 1 ] * f[ 0 ] ];
		const long = Math.hypot( ...n );
		if ( long < 1e-9 ) return this;
		n = n.map( v => v / long );
		const [ u0, v0, u1, v1 ] = picture ? picture.uv ?? spotOf( picture ) : spotOf( 'white' ), ink = picture?.ink ?? 0;
		const ups = normals ?? [ n, n, n, n ], uv = [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ], all = [ a, b, c, d ];
		const same = ( p, q ) => p[ 0 ] === q[ 0 ] && p[ 1 ] === q[ 1 ] && p[ 2 ] === q[ 2 ];
		if ( ! same( a, b ) && ! same( b, c ) ) for ( const i of [ 0, 1, 2 ] ) this.point( all[ i ], ups[ i ], hex, ...uv[ i ], ink );
		if ( ! same( c, d ) && ! same( d, a ) ) for ( const i of [ 0, 2, 3 ] ) this.point( all[ i ], ups[ i ], hex, ...uv[ i ], ink );
		return this;

	}

	/** A box: its middle, its size. faces: which to draw, of 'x', 'X', 'y', 'Y', 'z', 'Z' (small: the low side). pictures: by face. */
	box( x, y, z, w, h, d, hex, faces = 'xXYzZ', pictures = {} ) {

		const [ x0, x1, y0, y1, z0, z1 ] = [ x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2 ];
		if ( faces.includes( 'Z' ) ) this.quad( [ x0, y0, z1 ], [ x1, y0, z1 ], [ x1, y1, z1 ], [ x0, y1, z1 ], hex, pictures.Z );
		if ( faces.includes( 'z' ) ) this.quad( [ x1, y0, z0 ], [ x0, y0, z0 ], [ x0, y1, z0 ], [ x1, y1, z0 ], hex, pictures.z );
		if ( faces.includes( 'X' ) ) this.quad( [ x1, y0, z1 ], [ x1, y0, z0 ], [ x1, y1, z0 ], [ x1, y1, z1 ], hex, pictures.X );
		if ( faces.includes( 'x' ) ) this.quad( [ x0, y0, z0 ], [ x0, y0, z1 ], [ x0, y1, z1 ], [ x0, y1, z0 ], hex, pictures.x );
		if ( faces.includes( 'Y' ) ) this.quad( [ x0, y1, z1 ], [ x1, y1, z1 ], [ x1, y1, z0 ], [ x0, y1, z0 ], hex, pictures.Y );
		if ( faces.includes( 'y' ) ) this.quad( [ x0, y0, z0 ], [ x1, y0, z0 ], [ x1, y0, z1 ], [ x0, y0, z1 ], hex, pictures.y );
		return this;

	}

	/** A pipe or a pole from a to b: r how thick (r1 at its far end), with so many sides. */
	pipe( a, b, r, hex, sides = 4, r1 = r, turn = 0.785 ) {

		const way = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ], long = Math.hypot( ...way ) || 1, w = way.map( v => v / long );
		const near = Math.abs( w[ 1 ] ) > 0.9 ? [ 1, 0, 0 ] : [ 0, 1, 0 ];
		const cross = ( p, q ) => [ p[ 1 ] * q[ 2 ] - p[ 2 ] * q[ 1 ], p[ 2 ] * q[ 0 ] - p[ 0 ] * q[ 2 ], p[ 0 ] * q[ 1 ] - p[ 1 ] * q[ 0 ] ];
		let s = cross( near, w ); const size = Math.hypot( ...s ); s = s.map( v => v / size );
		const t = cross( w, s ), rim = [];
		for ( let i = 0; i <= sides; i ++ ) { const k = turn + i / sides * Math.PI * 2, x = Math.cos( k ), y = Math.sin( k ); rim.push( [ s[ 0 ] * x + t[ 0 ] * y, s[ 1 ] * x + t[ 1 ] * y, s[ 2 ] * x + t[ 2 ] * y ] ); }
		const on = ( p, k, far ) => [ p[ 0 ] + k[ 0 ] * far, p[ 1 ] + k[ 1 ] * far, p[ 2 ] + k[ 2 ] * far ];
		for ( let i = 0; i < sides; i ++ ) this.quad( on( a, rim[ i ], r ), on( a, rim[ i + 1 ], r ), on( b, rim[ i + 1 ], r1 ), on( b, rim[ i ], r1 ), hex, null, [ rim[ i ], rim[ i + 1 ], rim[ i + 1 ], rim[ i ] ] );
		return this;

	}

	/** Something turned: rings of [ height, radius ] from the bottom up, about ( x, z ). hexes: one, or one for each band. flat: no smoothing round it. */
	turned( x, z, rings, hexes, sides = 10, { flat = false, picture = null, cap = true } = {} ) {

		const rim = i => { const k = i / sides * Math.PI * 2 + Math.PI / sides; return [ Math.sin( k ), Math.cos( k ) ]; };
		for ( let j = 0; j + 1 < rings.length; j ++ ) {

			const [ y0, r0 ] = rings[ j ], [ y1, r1 ] = rings[ j + 1 ], hex = Array.isArray( hexes ) ? hexes[ j ] ?? hexes.at( - 1 ) : hexes;
			if ( hex === null ) continue;
			const slope = Math.atan2( r0 - r1, y1 - y0 ), lift = Math.sin( slope ), out = Math.cos( slope );
			for ( let i = 0; i < sides; i ++ ) {

				const [ s0, c0 ] = rim( i ), [ s1, c1 ] = rim( i + 1 ), up = ( s, c ) => [ s * out, lift, c * out ];
				const [ sm, cm ] = [ ( s0 + s1 ) / 2, ( c0 + c1 ) / 2 ], one = up( sm, cm );
				this.quad( [ x + s0 * r0, y0, z + c0 * r0 ], [ x + s1 * r0, y0, z + c1 * r0 ], [ x + s1 * r1, y1, z + c1 * r1 ], [ x + s0 * r1, y1, z + c0 * r1 ], hex, picture, flat ? [ one, one, one, one ] : [ up( s0, c0 ), up( s1, c1 ), up( s1, c1 ), up( s0, c0 ) ] );

			}

		}

		const [ y, r ] = rings.at( - 1 );
		if ( cap && r > 0.02 ) this.disc( [ x, y, z ], r, Array.isArray( hexes ) ? hexes.at( - 1 ) ?? 0x333333 : hexes, sides );
		return this;

	}

	/** A flat round top, facing up. */
	disc( [ x, y, z ], r, hex, sides = 10 ) {

		const [ u0, v0, u1, v1 ] = spotOf( 'white' );
		for ( let i = 0; i < sides; i ++ ) for ( const k of [ null, i, i + 1 ] ) {

			const a = k === null ? 0 : k / sides * Math.PI * 2 + Math.PI / sides, far = k === null ? 0 : r;
			this.point( [ x + Math.sin( a ) * far, y, z + Math.cos( a ) * far ], [ 0, 1, 0 ], hex, ( u0 + u1 ) / 2, ( v0 + v1 ) / 2 );

		}

		return this;

	}

	/** A lump: a ball pulled about (a bag, a globe, a bush). shade( y -1..1, normal ): its colour there. */
	lump( [ x, y, z ], [ a, b, c ], shade, { sides = 8, rows = 5, rough = 0, seed = 1 } = {} ) {

		const roll = dice( seed * 7907 + 13 ), spots = [], [ u0, v0, u1, v1 ] = spotOf( 'white' ), uv = [ ( u0 + u1 ) / 2, ( v0 + v1 ) / 2 ];
		for ( let j = 0; j <= rows; j ++ ) {

			const row = [], up = Math.cos( Math.PI * ( 1 - j / rows ) ), out = Math.sin( Math.PI * j / rows );
			for ( let i = 0; i < sides; i ++ ) {

				const k = i / sides * Math.PI * 2 + j * 0.4, by = 1 + ( roll() - 0.5 ) * rough * ( out > 0.05 ? 1 : 0 );
				row.push( [ Math.sin( k ) * out * by, up * ( 1 + ( roll() - 0.5 ) * rough * 0.5 ), Math.cos( k ) * out * by ] );

			}

			spots.push( row );

		}

		const put = p => { const l = Math.hypot( p[ 0 ] / a, p[ 1 ] / b, p[ 2 ] / c ) || 1, n = [ p[ 0 ] / a / l, p[ 1 ] / b / l, p[ 2 ] / c / l ]; this.point( [ x + p[ 0 ] * a, y + p[ 1 ] * b, z + p[ 2 ] * c ], n, typeof shade === 'function' ? shade( p[ 1 ], n ) : shade, ...uv ); };
		for ( let j = 0; j < rows; j ++ ) for ( let i = 0; i < sides; i ++ ) {

			const p = spots[ j ][ i ], q = spots[ j ][ ( i + 1 ) % sides ], r = spots[ j + 1 ][ ( i + 1 ) % sides ], s = spots[ j + 1 ][ i ];
			if ( j > 0 ) put( p ), put( q ), put( r );
			if ( j < rows - 1 ) put( p ), put( r ), put( s );

		}

		return this;

	}

	/**
	 * Words on a board, the board being the letters' own tiles, so nothing lies on anything else.
	 * at: the board's middle; right: the way it reads (a unit [ x, y, z ]); tall: the board's height;
	 * wide: how wide the board is at least; ink: 1 white, 0.6 dark. Gives the board's width.
	 */
	words( text, at, right, tall, hex, { wide = 0, ink = 1, squeeze = 1, both = 0 } = {} ) {

		const { glyphs } = sheetOf(), list = [ ...text ].map( ch => glyphs[ ch ] ?? glyphs[ ' ' ] );
		const long = list.reduce( ( sum, g ) => sum + g[ 4 ], 0 ) * tall * squeeze, across = Math.max( wide, long + tall * 0.4 ), gap = glyphs[ ' ' ];
		const from = out => { const s = out < 0 ? - 1 : 1, r = [ right[ 0 ] * s, 0, right[ 2 ] * s ], n = [ - r[ 2 ], 0, r[ 0 ] ]; return { r, base: [ at[ 0 ] + n[ 0 ] * Math.abs( out ), at[ 1 ], at[ 2 ] + n[ 2 ] * Math.abs( out ) ] }; };
		for ( const { r, base } of both ? [ from( both ), from( - both ) ] : [ from( 0 ) ] ) {

			const tile = ( x0, x1, uv ) => {

				const p = ( x, y ) => [ base[ 0 ] + r[ 0 ] * x, base[ 1 ] + y, base[ 2 ] + r[ 2 ] * x ];
				this.quad( p( x0, - tall / 2 ), p( x1, - tall / 2 ), p( x1, tall / 2 ), p( x0, tall / 2 ), hex, { uv: uv.slice( 0, 4 ), ink } );

			};

			let x = - long / 2;
			tile( - across / 2, x, gap );
			for ( const g of list ) tile( x, x += g[ 4 ] * tall * squeeze, g );
			tile( x, across / 2, gap );

		}

		return across;

	}

	/** Everything in it moved: turned about the upright by `turn`, then along. */
	place( other, x = 0, y = 0, z = 0, turn = 0, scale = 1 ) {

		const c = Math.cos( turn ), s = Math.sin( turn );
		for ( let i = 0; i < other.at.length; i += 3 ) {

			const [ a, b, d ] = [ other.at[ i ] * scale, other.at[ i + 1 ] * scale, other.at[ i + 2 ] * scale ], k = i / 3 * 4, [ p, q, r ] = [ other.up[ k ], other.up[ k + 1 ], other.up[ k + 2 ] ];
			this.at.push( x + a * c + d * s, y + b, z - a * s + d * c );
			this.up.push( p * c + r * s, q, - p * s + r * c, 0 );

		}

		for ( const v of other.dye ) this.dye.push( v );
		for ( const v of other.pic ) this.pic.push( v );
		return this;

	}

	/** Lit by itself, for what's drawn in `fn`: 0 to 1. */
	lit( glow, fn ) {

		const was = this.glow;
		this.glow = glow;
		fn( this );
		this.glow = was;
		return this;

	}

	get triangles() { return this.at.length / 9; }

	done() {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.at ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Int8Array( this.up.map( v => Math.round( Math.max( - 1, Math.min( 1, v ) ) * 127 ) ) ), 4, true ) );
		geometry.setAttribute( 'color', new BufferAttribute( new Uint8Array( this.dye ), 3, true ) );
		geometry.setAttribute( 'pic', new BufferAttribute( new Uint16Array( this.pic.map( v => Math.round( v * 65535 ) ) ), 4, true ) );
		return geometry;

	}

}

// A picture's place on the sheet, in from its edges a little.
export function spotOf( name ) {

	const [ x, y, w, h ] = PICTURES[ name ], in0 = name === 'white' ? 24 : 1.5;
	return [ ( x + in0 ) / SIDE, 1 - ( y + h - in0 ) / SIDE, ( x + w - in0 ) / SIDE, 1 - ( y + in0 ) / SIDE ];

}

// The width of some words, for a board of that height.
export const wideOf = ( text, tall ) => [ ...text ].reduce( ( sum, ch ) => sum + ( sheetOf().glyphs[ ch ] ?? sheetOf().glyphs[ ' ' ] )[ 4 ], 0 ) * tall;

let paint = null;
/** The one material. (Made once, and shared by every square.) */
export function kerbPaint() {

	return paint ??= make();

}

function make( hex = 0xffffff ) {

	const material = new MeshLambertMaterial( { color: hex, vertexColors: true, side: DoubleSide } );
	material.name = 'new-york-paint';
	const { texture } = sheetOf();
	material.onBeforeCompile = shader => {

		shader.uniforms.kerbSheet = { value: texture };
		shader.uniforms.kerbDark = NIGHT;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 pic;\nvarying vec4 vPic;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvPic = pic;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec4 vPic;\nuniform sampler2D kerbSheet;\nuniform float kerbDark;' )
			.replace( '#include <color_fragment>', `#include <color_fragment>
				vec3 kerbInk = texture2D( kerbSheet, vPic.xy ).rgb;
				if ( vPic.w > 0.3 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( step( 0.8, vPic.w ) * 0.9 + 0.015 ), kerbInk.r );
				else diffuseColor.rgb *= kerbInk;` )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPic.z * ( 0.5 + kerbDark * 0.95 );' );

	};
	material.customProgramCacheKey = () => 'new-york-paint';
	// (A copy for one that's knocked loose: smash.js, and impacts.js for a signal.)
	material.loose = tint => make( tint );
	material.clone = () => make( material.color );
	return material;

}
