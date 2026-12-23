import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { FINISH } from './walls-names.js';
import { RIBBON, WIDE, lowScreens, ribbonPicture, widePicture } from './york-screens.js';

// The big lit screens of the few squares known for them (Times Square, where more people drop in than
// anywhere else): hung on the mapped buildings' own walls that face a street, with made-up adverts
// drawn here (nobody's brand), changing every few seconds. Four draw calls in all, and three more where
// the street's lowest floors are a wall of light too ( `low`: york-screens.js's ).

// lat, lon: the middle; reach: how far round it (m) walls carry screens; share: how many of the walls;
// full: every wall from over the shops up to that height (m), over a square's paving as well as a street;
// words: whose adverts, where they aren't in English;
// low: wide screens, ribbons of words and signs standing out, from the shopfronts' tops to the big ones.
export const SIGN_PLACES = [
	{ id: 'times-square', lat: 40.7580, lon: - 73.98555, reach: 300, share: 1, full: 72, low: true },
	{ id: 'shibuya', lat: 35.6595, lon: 139.7005, reach: 130, share: 0.7, words: 'japan' },
	{ id: 'dotonbori', lat: 34.66873, lon: 135.50135, reach: 120, share: 0.6, words: 'japan' },
	{ id: 'piccadilly', lat: 51.51, lon: - 0.1347, reach: 55, share: 0.6 },
];

// Each: its words, its small print, the colours behind (top, bottom) and in front, and what's drawn on it.
const ADVERTS = [
	[ 'WORLD DRIVE', 'THE WHOLE EARTH. ONE TANK.', '#ff2d55', '#ff7a18', '#ffffff', 'car' ],
	[ 'DRIFT', 'THE SCENT OF RUBBER', '#07070d', '#2b1055', '#36f1cd', 'bottle' ],
	[ 'BOOST', 'ENERGY YOU CAN HEAR', '#ff6a00', '#ffd000', '#1a0b00', 'can' ],
	[ 'SLICE KING', 'OPEN TILL SUNRISE', '#c81d25', '#7d0a12', '#fff1c9', 'pizza' ],
	[ 'SHOWTIME', 'TONIGHT AT EIGHT', '#2b0a3d', '#8b1e8f', '#ffd9fb', 'mask' ],
	[ 'MOON TOURS', 'ONE SMALL TICKET', '#0b1b3a', '#2a4b8d', '#eaf1ff', 'moon' ],
	[ 'FIZZ', 'COLD. LOUD. LEMON.', '#00a6fb', '#0466c8', '#ffffff', 'can' ],
	[ 'OPEN LATE', 'BURGERS & SHAKES', '#ffe600', '#ffb700', '#1b1300', 'burger' ],
	[ 'ENCORE', 'THE MUSICAL', '#6a040f', '#d00000', '#ffd166', 'star' ],
	[ 'TACO TOWN', 'TWO FOR TUESDAY', '#0a9396', '#005f73', '#ffe8b6', 'taco' ],
	[ 'NEW KICKS', 'WALK LIKE YOU MEAN IT', '#f8f9fa', '#cfd8e3', '#e5383b', 'shoe' ],
	[ 'THE LOW NOTE', 'LIVE JAZZ NIGHTLY', '#1d3557', '#0b132b', '#a8dadc', 'record' ],
	[ 'MARS OR BUST', 'NOW BOARDING', '#d1491f', '#5b1a0c', '#ffe3cf', 'rocket' ],
	[ 'GRAND HOTEL', 'ROOMS WITH A VIEW', '#240046', '#5a189a', '#f0d9ff', 'key' ],
	[ 'ARCADE', 'ONE MORE GO', '#031d44', '#04395e', '#04e762', 'stick' ],
	[ 'DAILY GRIND', 'COFFEE, PROPERLY', '#f1e3d3', '#d6a77a', '#3b1f0e', 'cup' ],
];
// Japan's, in the same places on the picture: a line where it says something else, its thing drawn too.
const IN_JAPANESE = [
	[ 'WORLD DRIVE', '地球まるごとドライブ' ], [ 'ドリフト', 'タイヤの香り' ], [ 'ブースト', '聞こえるエネルギー' ], [ 'ピザの王様', '朝まで営業' ],
	[ '今夜開演', '夜八時から' ], [ '月面ツアー', 'きっぷ発売中' ], [ 'シュワッ!', '冷たいレモン' ], [ '深夜営業', 'バーガーとシェイク' ],
	[ '大感謝祭', '全館セール' ], [ 'ラーメン横丁', '替え玉無料', 'ramen' ], [ '新しい靴', '歩きたくなる一足' ],
	[ 'ジャズ喫茶', '毎晩ライブ' ], [ '火星へ行こう', 'まもなく搭乗' ], [ 'ホテル', '眺めのいい部屋' ], [ 'ゲームセンター', 'もう一回だけ' ], [ '珈琲', 'ていねいに一杯' ],
];
const TILES = 4;

// What's on an advert, drawn about ( 0, 0 ) in a box from -1 to 1: ink, the front colour; paper, the back.
const PICTURES = {
	ramen( c ) {

		c.strokeStyle = 'rgba( 255, 255, 255, 0.55 )'; c.lineWidth = 0.06; c.lineCap = 'round';
		for ( const x of [ - 0.35, 0, 0.35 ] ) { c.beginPath(); c.moveTo( x, - 0.5 ); c.bezierCurveTo( x + 0.16, - 0.66, x - 0.16, - 0.8, x, - 0.98 ); c.stroke(); }
		c.fillStyle = '#f2b84b'; c.beginPath(); c.ellipse( 0, - 0.1, 0.9, 0.26, 0, 0, 7 ); c.fill();
		c.strokeStyle = '#ffe9a8'; c.lineWidth = 0.05;
		for ( let k = 0; k < 5; k ++ ) { c.beginPath(); c.ellipse( - 0.2 + k * 0.05, - 0.08, 0.5 - k * 0.09, 0.13 - k * 0.02, 0, 0, 7 ); c.stroke(); }
		disc( c, 0.42, - 0.12, 0.17, '#ffffff' ); disc( c, 0.42, - 0.12, 0.09, '#ff9f1c' ); disc( c, 0.08, - 0.2, 0.12, '#ffffff' ); disc( c, 0.08, - 0.2, 0.05, '#ff5d8f' );
		c.fillStyle = '#c1121f'; c.beginPath(); c.moveTo( - 0.95, - 0.08 ); c.quadraticCurveTo( 0, 0.36, 0.95, - 0.08 ); c.quadraticCurveTo( 0.8, 0.72, 0.36, 0.8 ); c.lineTo( - 0.36, 0.8 ); c.quadraticCurveTo( - 0.8, 0.72, - 0.95, - 0.08 ); c.fill();
		c.strokeStyle = '#3b1f0e'; c.lineWidth = 0.07; c.beginPath(); c.moveTo( 0.3, - 0.2 ); c.lineTo( 1.05, - 0.85 ); c.moveTo( 0.42, - 0.14 ); c.lineTo( 1.14, - 0.7 ); c.stroke();

	},
	car( c, ink, paper ) {

		c.fillStyle = ink;
		c.beginPath(); c.moveTo( - 1, 0.35 ); c.lineTo( - 0.95, 0 ); c.lineTo( - 0.5, - 0.08 ); c.lineTo( - 0.22, - 0.42 ); c.lineTo( 0.35, - 0.42 ); c.lineTo( 0.62, - 0.06 ); c.lineTo( 0.98, 0.04 ); c.lineTo( 1, 0.35 ); c.closePath(); c.fill();
		c.fillStyle = paper;
		c.beginPath(); c.moveTo( - 0.34, - 0.08 ); c.lineTo( - 0.16, - 0.33 ); c.lineTo( 0.03, - 0.33 ); c.lineTo( 0.03, - 0.08 ); c.closePath(); c.fill();
		c.beginPath(); c.moveTo( 0.1, - 0.08 ); c.lineTo( 0.1, - 0.33 ); c.lineTo( 0.31, - 0.33 ); c.lineTo( 0.47, - 0.08 ); c.closePath(); c.fill();
		for ( const x of [ - 0.58, 0.6 ] ) { disc( c, x, 0.36, 0.25, paper ); disc( c, x, 0.36, 0.2, '#14141a' ); disc( c, x, 0.36, 0.09, ink ); }

	},
	bottle( c, ink ) {

		const glow = c.createLinearGradient( - 0.45, 0, 0.45, 0 );
		glow.addColorStop( 0, ink ); glow.addColorStop( 0.5, '#ffffff' ); glow.addColorStop( 1, ink );
		c.fillStyle = glow; round( c, - 0.45, - 0.3, 0.9, 1.15, 0.14 );
		c.fillStyle = '#d9b45b'; round( c, - 0.17, - 0.86, 0.34, 0.5, 0.05 );
		c.fillStyle = 'rgba( 0, 0, 0, 0.55 )'; round( c, - 0.28, 0.02, 0.56, 0.42, 0.04 );

	},
	can( c, ink, paper ) {

		c.save(); c.rotate( 0.16 );
		const metal = c.createLinearGradient( - 0.42, 0, 0.42, 0 );
		metal.addColorStop( 0, '#8d99a6' ); metal.addColorStop( 0.3, '#ffffff' ); metal.addColorStop( 1, '#77838f' );
		c.fillStyle = metal; round( c, - 0.42, - 0.92, 0.84, 1.84, 0.12 );
		c.fillStyle = paper; c.fillRect( - 0.42, - 0.68, 0.84, 1.36 );
		c.fillStyle = ink; c.beginPath(); c.moveTo( 0.12, - 0.55 ); c.lineTo( - 0.26, 0.08 ); c.lineTo( - 0.02, 0.08 ); c.lineTo( - 0.14, 0.56 ); c.lineTo( 0.27, - 0.1 ); c.lineTo( 0.03, - 0.1 ); c.closePath(); c.fill();
		c.fillStyle = 'rgba( 255, 255, 255, 0.3 )'; c.fillRect( - 0.3, - 0.68, 0.1, 1.36 );
		c.restore();

	},
	pizza( c ) {

		c.fillStyle = '#c9803a'; c.beginPath(); c.moveTo( - 0.92, - 0.62 ); c.quadraticCurveTo( 0, - 1.08, 0.92, - 0.62 ); c.lineTo( 0.8, - 0.4 ); c.lineTo( - 0.8, - 0.4 ); c.closePath(); c.fill();
		c.fillStyle = '#ffc94a'; c.beginPath(); c.moveTo( - 0.8, - 0.46 ); c.quadraticCurveTo( 0, - 0.82, 0.8, - 0.46 ); c.lineTo( 0, 1 ); c.closePath(); c.fill();
		for ( const [ x, y, r ] of [ [ - 0.36, - 0.36, 0.17 ], [ 0.3, - 0.4, 0.18 ], [ 0.02, 0.02, 0.17 ], [ 0.06, 0.5, 0.1 ] ] ) { disc( c, x, y, r, '#b3261e' ); disc( c, x - 0.04, y - 0.04, r * 0.6, '#d4493c' ); }

	},
	mask( c, ink ) {

		for ( const [ x, up, color ] of [ [ - 0.42, 1, ink ], [ 0.42, - 1, '#ffd166' ] ] ) {

			c.save(); c.translate( x, up * - 0.08 ); c.rotate( up * - 0.14 );
			c.fillStyle = color; c.beginPath(); c.moveTo( - 0.46, - 0.6 ); c.quadraticCurveTo( 0, - 0.44, 0.46, - 0.6 ); c.quadraticCurveTo( 0.5, 0.5, 0, 0.74 ); c.quadraticCurveTo( - 0.5, 0.5, - 0.46, - 0.6 ); c.fill();
			c.fillStyle = c.strokeStyle = '#3a0c4e'; c.lineWidth = 0.09; c.lineCap = 'round';
			for ( const e of [ - 0.19, 0.19 ] ) { c.beginPath(); c.ellipse( e, - 0.14, 0.11, 0.06, 0, 0, 7 ); c.fill(); }
			c.beginPath(); c.arc( 0, up > 0 ? 0.16 : 0.52, 0.24, up > 0 ? 0.3 : Math.PI + 0.3, up > 0 ? Math.PI - 0.3 : - 0.3 ); c.stroke();
			c.restore();

		}

	},
	moon( c, ink ) {

		disc( c, 0, 0, 0.9, ink );
		for ( const [ x, y, r ] of [ [ - 0.3, - 0.35, 0.2 ], [ 0.35, - 0.1, 0.14 ], [ - 0.1, 0.32, 0.25 ], [ 0.42, 0.45, 0.12 ], [ - 0.58, 0.12, 0.1 ] ] ) disc( c, x, y, r, 'rgba( 90, 110, 150, 0.35 )' );
		c.strokeStyle = '#ff5d8f'; c.lineWidth = 0.09; c.beginPath(); c.ellipse( 0, 0, 1.2, 0.34, - 0.35, 0.1, Math.PI - 0.1 ); c.stroke();

	},
	burger( c ) {

		c.fillStyle = '#d98324'; c.beginPath(); c.moveTo( - 0.92, - 0.12 ); c.bezierCurveTo( - 0.9, - 1, 0.9, - 1, 0.92, - 0.12 ); c.closePath(); c.fill();
		for ( const [ x, y ] of [ [ - 0.4, - 0.45 ], [ 0, - 0.6 ], [ 0.4, - 0.45 ], [ - 0.15, - 0.35 ], [ 0.2, - 0.32 ] ] ) disc( c, x, y, 0.045, '#fff3c4' );
		c.fillStyle = '#5bb450'; round( c, - 1, - 0.14, 2, 0.16, 0.08 );
		c.fillStyle = '#e63946'; round( c, - 0.88, 0, 1.76, 0.12, 0.06 );
		c.fillStyle = '#5b2a12'; round( c, - 0.92, 0.1, 1.84, 0.26, 0.12 );
		c.fillStyle = '#d98324'; round( c, - 0.88, 0.38, 1.76, 0.36, 0.16 );

	},
	star( c, ink ) {

		c.fillStyle = ink; c.beginPath();
		for ( let k = 0; k < 10; k ++ ) c.lineTo( Math.sin( k * Math.PI / 5 ) * ( k % 2 ? 0.42 : 1 ), - Math.cos( k * Math.PI / 5 ) * ( k % 2 ? 0.42 : 1 ) );
		c.closePath(); c.fill();
		for ( let k = 0; k < 10; k ++ ) disc( c, Math.sin( k * Math.PI / 5 ) * ( k % 2 ? 0.32 : 0.78 ), - Math.cos( k * Math.PI / 5 ) * ( k % 2 ? 0.32 : 0.78 ), 0.05, '#ffffff' );

	},
	taco( c ) {

		for ( let k = 0; k < 9; k ++ ) disc( c, Math.cos( Math.PI * ( 1 + ( k + 0.5 ) / 9 ) ) * 0.78, 0.42 + Math.sin( Math.PI * ( 1 + ( k + 0.5 ) / 9 ) ) * 0.84, 0.2, [ '#6bbf59', '#e63946', '#ffd166' ][ k % 3 ] );
		c.fillStyle = '#f4a93b'; c.beginPath(); c.arc( 0, 0.5, 0.84, Math.PI, 0 ); c.closePath(); c.fill();
		for ( const [ x, y ] of [ [ - 0.4, 0.2 ], [ 0.1, - 0.06 ], [ 0.42, 0.24 ], [ - 0.08, 0.3 ] ] ) disc( c, x, y, 0.05, '#c97b1a' );

	},
	shoe( c, ink ) {

		c.fillStyle = ink; c.beginPath(); c.moveTo( - 0.92, - 0.5 ); c.lineTo( - 0.34, - 0.56 ); c.quadraticCurveTo( - 0.1, - 0.1, 0.45, - 0.02 ); c.quadraticCurveTo( 1, 0.06, 0.98, 0.36 ); c.lineTo( - 0.95, 0.36 ); c.closePath(); c.fill();
		c.fillStyle = '#ffffff'; round( c, - 1, 0.34, 2.02, 0.2, 0.1 );
		c.strokeStyle = '#ffffff'; c.lineWidth = 0.06; c.lineCap = 'round';
		for ( let k = 0; k < 4; k ++ ) { c.beginPath(); c.moveTo( - 0.2 + k * 0.15, - 0.32 + k * 0.1 ); c.lineTo( - 0.36 + k * 0.15, - 0.12 + k * 0.08 ); c.stroke(); }
		c.lineWidth = 0.13; c.beginPath(); c.moveTo( - 0.75, 0.2 ); c.quadraticCurveTo( - 0.2, 0.28, 0.12, - 0.02 ); c.stroke();

	},
	record( c, ink ) {

		disc( c, 0, 0, 0.94, '#08080c' );
		c.strokeStyle = 'rgba( 255, 255, 255, 0.2 )'; c.lineWidth = 0.02;
		for ( let k = 0; k < 6; k ++ ) { c.beginPath(); c.arc( 0, 0, 0.42 + k * 0.08, 0, 7 ); c.stroke(); }
		disc( c, 0, 0, 0.33, '#e63946' ); disc( c, 0, 0, 0.06, ink );

	},
	rocket( c, ink ) {

		c.save(); c.rotate( 0.6 );
		c.fillStyle = '#ffba08'; c.beginPath(); c.moveTo( - 0.2, 0.55 ); c.lineTo( 0, 1.15 ); c.lineTo( 0.2, 0.55 ); c.fill();
		c.fillStyle = '#e63946'; c.beginPath(); c.moveTo( - 0.24, 0.1 ); c.lineTo( - 0.56, 0.62 ); c.lineTo( 0.56, 0.62 ); c.lineTo( 0.24, 0.1 ); c.fill();
		c.fillStyle = ink; c.beginPath(); c.moveTo( 0, - 1 ); c.quadraticCurveTo( 0.44, - 0.45, 0.3, 0.6 ); c.lineTo( - 0.3, 0.6 ); c.quadraticCurveTo( - 0.44, - 0.45, 0, - 1 ); c.fill();
		disc( c, 0, - 0.24, 0.15, '#1d3557' );
		c.restore();

	},
	key( c ) {

		c.strokeStyle = '#ffd166'; c.lineWidth = 0.15; c.beginPath(); c.arc( - 0.55, 0, 0.3, 0, 7 ); c.stroke();
		c.fillStyle = '#ffd166'; c.fillRect( - 0.25, - 0.075, 1.2, 0.15 ); c.fillRect( 0.55, 0, 0.13, 0.32 ); c.fillRect( 0.8, 0, 0.13, 0.26 );

	},
	stick( c, ink ) {

		c.fillStyle = '#c9d6df'; c.fillRect( - 0.09, - 0.5, 0.18, 0.9 );
		disc( c, 0, - 0.6, 0.34, '#ff3864' ); disc( c, - 0.1, - 0.71, 0.1, 'rgba( 255, 255, 255, 0.7 )' );
		c.fillStyle = ink; round( c, - 0.9, 0.36, 1.8, 0.5, 0.14 );
		for ( const [ x, color ] of [ [ 0.38, '#ffe600' ], [ 0.66, '#00a6fb' ] ] ) disc( c, x, 0.56, 0.1, color );

	},
	cup( c, ink ) {

		c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo( - 0.6, - 0.5 ); c.lineTo( 0.6, - 0.5 ); c.lineTo( 0.42, 0.95 ); c.lineTo( - 0.42, 0.95 ); c.closePath(); c.fill();
		c.fillStyle = ink; round( c, - 0.7, - 0.72, 1.4, 0.26, 0.08 );
		c.fillStyle = '#b5713a'; c.beginPath(); c.moveTo( - 0.555, - 0.12 ); c.lineTo( 0.555, - 0.12 ); c.lineTo( 0.48, 0.48 ); c.lineTo( - 0.48, 0.48 ); c.closePath(); c.fill();
		disc( c, 0, 0.18, 0.18, '#ffffff' );

	},
};
function disc( c, x, y, r, color ) { c.fillStyle = color; c.beginPath(); c.arc( x, y, r, 0, 7 ); c.fill(); }
function round( c, x, y, w, h, r ) { c.beginPath(); c.roundRect( x, y, w, h, r ); c.fill(); }

// The adverts, 4 by 4 on one picture. What matters on each is within its middle 60%: a wide or a tall
// screen shows no more of it than that.
function advertPicture( size, own = null ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = size;
	const c = canvas.getContext( '2d' ), t = size / TILES;
	ADVERTS.forEach( ( [ words_, small_, top, bottom, front, thing_ ], i ) => {

		const [ words, small, thing = thing_ ] = own?.[ i ] ?? [ words_, small_ ];
		c.save();
		c.translate( i % TILES * t, Math.floor( i / TILES ) * t );
		c.beginPath(); c.rect( 0, 0, t, t ); c.clip();
		const back = c.createLinearGradient( 0, 0, t * 0.3, t );
		back.addColorStop( 0, top ); back.addColorStop( 1, bottom );
		c.fillStyle = back; c.fillRect( 0, 0, t, t );
		// A light behind what's drawn, and a different pattern on each: rays, dots, bars or rings.
		const light = c.createRadialGradient( t / 2, t * 0.4, 0, t / 2, t * 0.4, t * 0.5 );
		light.addColorStop( 0, 'rgba( 255, 255, 255, 0.42 )' ); light.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
		c.fillStyle = light; c.fillRect( 0, 0, t, t );
		c.fillStyle = front; c.globalAlpha = 0.1;
		for ( let k = 0; k < 12; k ++ ) {

			c.beginPath();
			if ( i % 4 === 0 ) { c.moveTo( t / 2, t * 0.4 ); c.arc( t / 2, t * 0.4, t, k * Math.PI / 6, k * Math.PI / 6 + 0.26 ); }
			else if ( i % 4 === 1 ) c.arc( ( k % 4 + 0.5 ) * t / 4, ( Math.floor( k / 4 ) + 0.5 ) * t / 3, t * 0.05, 0, 7 );
			else if ( i % 4 === 2 ) { c.moveTo( k * t / 6 - t / 2, t ); c.lineTo( k * t / 6 - t / 2 + t / 14, t ); c.lineTo( k * t / 6 + t / 14, 0 ); c.lineTo( k * t / 6, 0 ); }
			else { c.arc( t / 2, t * 0.4, t * ( 0.08 + k * 0.07 ), 0, 7 ); c.lineWidth = t * 0.014; c.strokeStyle = front; c.stroke(); continue; }
			c.fill();

		}

		c.globalAlpha = 1;
		c.save();
		c.translate( t / 2, t * 0.4 );
		c.scale( t * 0.185, t * 0.185 );
		PICTURES[ thing ]( c, front, bottom );
		c.restore();
		c.fillStyle = front;
		c.textAlign = 'center'; c.textBaseline = 'middle';
		c.shadowColor = 'rgba( 0, 0, 0, 0.35 )'; c.shadowBlur = t * 0.012;
		const say = ( text, y, high, wide, weight ) => {

			c.font = `${ weight } ${ high }px system-ui, sans-serif`;
			c.font = `${ weight } ${ Math.min( high, high * wide / c.measureText( text ).width ) }px system-ui, sans-serif`;
			c.fillText( text, t / 2, y );

		};
		say( words, t * 0.675, t * 0.16, t * 0.74, 900 );
		say( small, t * 0.768, t * 0.045, t * 0.6, 700 );
		c.restore();

	} );
	return canvas;

}

// Where the screens hang in a city record: none where it's not one of the places. footprints: build.js's (each
// building's ring and heights); built( east, north ): in a building; road( east, north, margin ): on a street.
// `shops`: buildShops()'s, whose fronts' tops the lowest start from. The list's `ribbons` and `fins` are york-screens.js's.
export function screensIn( data, { footprints, built, road, shops = null } ) {

	const [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	const half = data.size[ 0 ] / 2, screens = Object.defineProperties( [], { ribbons: { value: [] }, fins: { value: [] }, words: { value: null, writable: true } } );
	const fronts = new Map();
	for ( const front of shops?.fronts ?? [] ) if ( front.f ) { if ( fronts.has( front.f ) ) fronts.get( front.f ).push( front ); else fronts.set( front.f, [ front ] ); }
	for ( const place of SIGN_PLACES ) {

		const e = ( place.lon - lon0 ) * Math.PI / 180 * 6371008.8 * cos, n = ( place.lat - lat0 ) * Math.PI / 180 * 6371008.8;
		if ( Math.abs( e ) > half || Math.abs( n ) > half ) continue;
		screens.words ??= place.words;
		for ( const f of footprints ) screens.push( ...f.finish === FINISH.glow ? litPanel( f, e, n, place, footprints ) : f.finish || f.leans ? [] : screensOn( f, e, n, place, built, road, fronts.get( f ), screens ) );
		if ( place.low ) { apart( [ screens.filter( s => ! s.wideOne ) ], TILES * TILES, 3, 5 ); apart( [ screens.filter( s => s.wideOne ), screens.fins ], WIDE.across * WIDE.down, 2, 3 ); }

	}

	return screens;

}

// The screens themselves (small: a phone's, a smaller picture): null for none, or { group, count, update( seconds ) }.
export function buildSigns( data, { small = false, ...city } ) {

	const screens = screensIn( data, city );
	if ( ! screens.length ) return null;
	const group = new Group();
	group.name = 'signs';
	// Lit by themselves, day and night; a little over white, so they glow after dark. (One picture on the
	// graphics card, however many show it: each has only its own place on it.)
	const show = ( picture, sets, shape, name = 'signs' ) => {

		const first = Object.assign( new CanvasTexture( picture ), { colorSpace: SRGBColorSpace, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 4 } );
		return Array.from( { length: sets }, ( _, which ) => {

			const map = which ? first.clone() : first, mesh = new Mesh( shape( which ), new MeshBasicMaterial( { map } ) );
			mesh.material.color.setScalar( 1.12 );
			map.needsUpdate = true;
			mesh.name = name;
			group.add( mesh );
			return map;

		} );

	};
	const { ribbons, fins } = screens, big = screens.filter( s => ! s.wideOne ), wide = screens.filter( s => s.wideOne );
	const sets = show( advertPicture( small ? 1024 : 2048, screens.words === 'japan' ? IN_JAPANESE : null ), 3, which => quads( big.filter( ( _, i ) => i % 3 === which ), 0.45 ) );
	const wides = ! wide.length ? [] : show( widePicture( small ? 512 : 1024 ), 2, which => quads( [ ...wide.filter( ( _, i ) => i % 2 === which ), ...finFaces( fins.filter( ( _, i ) => i % 2 === which ) ) ], 0.45, WIDE ) );
	const words = ! ribbons.length ? [] : show( ribbonPicture(), 1, () => quads( ribbons, 0.45, RIBBON ) );
	const frames = new Mesh( boxes( [ ...screens, ...ribbons ], fins ), new MeshStandardMaterial( { color: 0x17181b, roughness: 0.7 } ) );
	frames.name = 'sign-frames';
	group.add( frames );
	return {
		group, count: screens.length,
		// Each set steps on to its next advert in turn; the wide ones drift a little as they show, and the words run along.
		update( seconds ) {

			sets.forEach( ( map, i ) => {

				const step = Math.floor( ( seconds + i * 2.3 ) / 7 ) + i * 5;
				map.offset.set( step % TILES / TILES, - Math.floor( step / TILES ) % TILES / TILES );

			} );
			wides.forEach( ( map, i ) => {

				const at = ( seconds + i * 3.1 ) / 6, step = Math.floor( at ) + i * 3, drift = ( at % 1 - 0.5 ) * 0.07;
				map.offset.set( ( step % WIDE.across + drift ) / WIDE.across, - Math.floor( step / WIDE.across ) % WIDE.down / WIDE.down );

			} );
			if ( words.length ) words[ 0 ].offset.x = seconds * 0.075 % 1;

		},
	};

}

// The screens on one building's walls: { x, y (its middle, m), ux, uy (along), nx, ny (out), wide, low, high, tile }.
// (`fronts`: the shops along its foot; `also` is given what hangs lower: york-screens.js.)
function screensOn( f, e, n, place, built, road, fronts = [], also = null ) {

	// (A tower's upper part has its own from where it begins; the street's have shops under them.)
	const out = [], ring = f.p, ground = f.foot ?? 0, base = f.low ?? ground, tall = f.top, above = base > ground ? base + 1.4 : base + 5.5;
	if ( ! ( tall - base > 7 ) || Math.hypot( ring[ 0 ].x - e, ring[ 0 ].y - n ) > place.reach + 60 ) return out;
	const looks = ring.map( ( a, i ) => {

		const b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b.x - a.x, b.y - a.y );
		const mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
		if ( long < 7 || Math.hypot( mx - e, my - n ) > place.reach ) return null;
		const ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long;
		// Which side's outside, and whether it looks onto a street and not another wall.
		let nx = uy, ny = - ux;
		if ( built( mx + nx * 0.7, my + ny * 0.7 ) ) { nx = - nx; ny = - ny; }
		const street = ( place.full ? [ 6, 12, 18, 26, 34 ] : [ 6, 12, 18 ] ).find( d => road( mx + nx * d, my + ny * d, 0.5 ) );
		if ( [ 0.7, 5, 9 ].some( d => built( mx + nx * d, my + ny * d ) ) || ! street ) return null;
		// (A wall's own number: the same screens there every time.)
		const seed = Math.abs( Math.round( mx * 7.3 ) * 31 + Math.round( my * 5.1 ) * 17 );
		return seed % 100 >= place.share * 100 ? null : { a, long, ux, uy, nx, ny, seed, mx, my };

	} );
	for ( const [ i, wall ] of looks.entries() ) {

		if ( ! wall ) continue;
		const { ux, uy, nx, ny, seed } = wall;
		let { a, long } = wall, first = above, most = place.full ? 6 : 3;
		if ( place.low && also && base <= ground + 0.5 ) {

			// ( Its shops' tops, where it has them; a side street has less of it than the avenues and the square. )
			let from = 0, theatre = false;
			for ( const { at: [ x, y ], out: o, top, type } of fronts ) if ( o[ 0 ] * nx + o[ 1 ] * ny > 0.9 && Math.abs( ( x - a.x ) * nx + ( y - a.y ) * ny ) < 1.5 && ( x - a.x ) * ux + ( y - a.y ) * uy > 0 && ( x - a.x ) * ux + ( y - a.y ) * uy < long ) { from = Math.max( from, top ); theatre ||= type === 'theatre'; }
			// ( Round a corner that turns outward, the next wall's start where this one's end. )
			const joins = [ looks.at( i - 1 ), looks[ ( i + 1 ) % ring.length ] ].map( ( next, end ) => !! next && ( end ? 1 : - 1 ) * ( next.nx * ux + next.ny * uy ) > 0.3 );
			// ( Down a side street they come round the corner from the avenue and stop: the theatres' lights take
			// over from there, with a painted board here and there. )
			const side = Math.abs( ny ) > 0.8;
			if ( side ) {

				const [ start, end ] = [ looks.at( i - 1 ), looks[ ( i + 1 ) % ring.length ] ].map( ( next, k ) => joins[ k ] && Math.abs( next.ny ) < 0.8 );
				if ( ! start && ! end ) { if ( seed % 3 ) continue; first = ground + Math.max( from, 5 ) + 3; most = 1; }
				else if ( long > ROUND + 6 && start !== end ) { if ( end ) a = { x: a.x + ux * ( long - ROUND ), y: a.y + uy * ( long - ROUND ) }; long = ROUND; joins[ end ? 0 : 1 ] = false; }

			}
			if ( most > 1 ) {

				const low = lowScreens( { ...wall, a, long, foot: ground, tall, from: from || 5, ends: joins, quiet: theatre || side } );
				if ( ! theatre ) { out.push( ...low.screens ); also.ribbons.push( ...low.ribbons ); first = ground + low.next + 0.4; }
				also.fins.push( ...low.fins );

			}

		}
		const across = Math.max( 1, Math.round( long / ( place.full ? 26 : 22 ) ) ), room = long / across;
		for ( let k = 0; k < across; k ++ ) {

			let low = first;
			for ( let level = 0; level < most; level ++ ) {

				const pick = ( seed + k * 13 + level * 29 ) % 97;
				const wide = Math.min( room - 1.2, place.full ? 26 : 20 ), high = Math.min( wide * [ 0.6, 1, 0.8, 1.35 ][ pick % 4 ], place.full ? 30 : 24, tall - low - 1 );
				if ( wide < 5 || high < 3.5 || low > ground + ( place.full ?? 48 ) ) break;
				const at = ( k + 0.5 ) * room;
				out.push( { x: a.x + ux * at, y: a.y + uy * at, ux, uy, nx, ny, wide, low, high, tile: pick % ( TILES * TILES ) } );
				low += high + 1.4;
				// (Not every wall is covered to the top.)
				if ( place.full ? low > ground + 30 && pick % 3 === 0 : pick % 5 === 0 ) break;

			}

		}

	}

	return out;

}

// How far round a corner they go, down a side street (m).
const ROUND = 32;

// Gives each its advert, so that no two alike hang near one another: `kinds` pictures in `sets` meshes, which
// take a list's in turn, each set `ahead` further on than the last (buildSigns).
function apart( lists, kinds, sets, ahead ) {

	const hung = [];
	for ( const list of lists ) for ( const [ i, s ] of list.entries() ) {

		const nearest = new Array( kinds ).fill( Infinity );
		for ( const { x, y, low, kind } of hung ) { const d = ( x - s.x ) ** 2 + ( y - s.y ) ** 2 + ( low - s.low ) ** 2 * 2; if ( d < nearest[ kind ] ) nearest[ kind ] = d; }
		let kind = s.tile % kinds;
		for ( let k = 1; k < kinds; k ++ ) { const at = ( s.tile + k ) % kinds; if ( nearest[ at ] > nearest[ kind ] ) kind = at; }
		hung.push( { x: s.x, y: s.y, low: s.low, kind } );
		s.tile = ( ( kind - i % sets * ahead ) % kinds + kinds ) % kinds;

	}

}

// A real building's own lit panels (One Times Square's, one over another): an advert that fits each just so.
function litPanel( f, e, n, place, footprints ) {

	const out = [], ring = f.p, high = f.top - f.low - 0.6, h = ( f.top + f.low ) / 2;
	if ( high < 3.5 || f.leans || Math.hypot( ring[ 0 ].x - e, ring[ 0 ].y - n ) > place.reach ) return out;
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b.x - a.x, b.y - a.y );
		if ( long < 5 ) continue;
		const ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long, side = f.ccw ? 1 : - 1, nx = uy * side, ny = - ux * side;
		const x = ( a.x + b.x ) / 2, y = ( a.y + b.y ) / 2, at = { x: x + nx * 0.8, y: y + ny * 0.8 };
		// (Its back's against the building.)
		if ( footprints.some( o => o !== f && ( o.low ?? o.foot ) < h && o.top > h && holds( o.p, at ) ) ) continue;
		const across = Math.max( 1, Math.round( long / high / 1.6 ) ), room = long / across;
		for ( let k = 0; k < across; k ++ ) out.push( { x: a.x + ux * ( k + 0.5 ) * room, y: a.y + uy * ( k + 0.5 ) * room, ux, uy, nx, ny, wide: room - 0.6, low: f.low + 0.3, high, tile: Math.abs( Math.round( f.low * 7 + x * 3 ) + ( i + k ) * 5 ) % ( TILES * TILES ) } );

	}

	return out;

}

function holds( ring, { x, y } ) {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ].y > y ) !== ( ring[ j ].y > y ) && x < ( ring[ j ].x - ring[ i ].x ) * ( y - ring[ i ].y ) / ( ring[ j ].y - ring[ i ].y ) + ring[ i ].x ) hit = ! hit;
	return hit;

}

// The two sides of each sign standing out from a wall: a wide advert each, turned on its end.
function finFaces( fins ) {

	return fins.flatMap( ( { x, y, ux, uy, nx, ny, low, high, reach, tile } ) => [ - 1, 1 ].map( side => ( {
		x: x + nx * ( 0.7 + reach / 2 ) + ux * side * ( FIN - 0.45 ), y: y + ny * ( 0.7 + reach / 2 ) + uy * side * ( FIN - 0.45 ),
		ux: nx, uy: ny, nx: ux * side, ny: uy * side, wide: reach, low, high, tile, onEnd: true,
	} ) ) );

}
// Half how thick one is (m).
const FIN = 0.24;

// A flat panel for each screen, `off` m out from its wall, each showing its own tile of the picture:
// `grid`: its tiles across and down, or a ribbon's rows, which run on along it.
function quads( screens, off, grid = { across: TILES, down: TILES } ) {

	const position = [], uv = [], normal = [];
	for ( const s of screens ) {

		// Left to right as seen from the street: along the wall, whichever way round it was drawn.
		const flip = s.ux * s.ny - s.uy * s.nx < 0 ? 1 : - 1, hx = s.ux * s.wide / 2 * flip, hy = s.uy * s.wide / 2 * flip;
		const x = s.x + s.nx * off, y = s.y + s.ny * off, top = s.low + s.high;
		const L = [ x - hx, y - hy ], R = [ x + hx, y + hy ];
		const corners = [ [ L, s.low ], [ R, s.low ], [ R, top ], [ L, s.low ], [ R, top ], [ L, top ] ];
		const us = [ 0, 1, 1, 0, 1, 0 ], vs = [ 0, 0, 1, 0, 1, 1 ];
		// (The advert's cut to the screen's shape, not stretched much.)
		const across = grid.across ?? 1, down = grid.down ?? grid.rows, wide = down / across, shape = ( s.onEnd ? s.high / s.wide : s.wide / s.high ) / wide;
		const cu = Math.min( 1, Math.max( grid === WIDE ? 0.55 : 0.8, shape ) ), cv = Math.min( 1, Math.max( 0.62, 1 / shape ) ), kept = grid === WIDE ? 0.91 : 0.98;
		const u0 = s.tile % across / across, v0 = 1 - ( Math.floor( s.tile / across ) % down + 1 ) / down;
		corners.forEach( ( [ p, h ], i ) => {

			// (East is -x and north is z, as for the whole city.)
			position.push( - p[ 0 ], h, p[ 1 ] );
			normal.push( - s.nx, 0, s.ny );
			if ( grid.rows ) uv.push( us[ i ] * s.wide / s.high / grid.shape + s.x * 0.013, 1 - ( s.row + 0.98 - vs[ i ] * 0.96 ) / grid.rows );
			else {

				const [ u, v ] = s.onEnd ? [ vs[ i ], 1 - us[ i ] ] : [ us[ i ], vs[ i ] ];
				uv.push( u0 + ( 0.5 + ( u - 0.5 ) * cu * kept ) / across, v0 + ( 0.5 + ( v - 0.5 ) * cv * 0.98 ) / down );

			}

		} );

	}

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	g.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	return g;

}

// The dark box each screen's face stands on: its four edges (the face covers the front, the wall the back).
function boxes( screens, fins = [] ) {

	const position = [], normal = [];
	const face = ( a, b, c, d, n ) => { for ( const p of [ a, b, c, a, c, d ] ) { position.push( ...p ); normal.push( ...n ); } };
	for ( const s of screens ) {

		const flip = s.ux * s.ny - s.uy * s.nx < 0 ? 1 : - 1, ax = s.ux * flip, ay = s.uy * flip, w = s.wide / 2 + 0.25;
		const at = ( along, out, h ) => [ - ( s.x + ax * along + s.nx * out ), h, s.y + ay * along + s.ny * out ];
		const lo = s.low - 0.25, hi = s.low + s.high + 0.25, o = 0.42, N = [ - s.nx, 0, s.ny ];
		face( at( - w, o, lo ), at( w, o, lo ), at( w, o, hi ), at( - w, o, hi ), N );
		face( at( - w, 0, hi ), at( - w, o, hi ), at( w, o, hi ), at( w, 0, hi ), [ 0, 1, 0 ] );
		face( at( - w, o, lo ), at( - w, 0, lo ), at( w, 0, lo ), at( w, o, lo ), [ 0, - 1, 0 ] );
		face( at( w, o, lo ), at( w, 0, lo ), at( w, 0, hi ), at( w, o, hi ), [ - ax, 0, ay ] );
		face( at( - w, 0, lo ), at( - w, o, lo ), at( - w, o, hi ), at( - w, 0, hi ), [ ax, 0, - ay ] );

	}

	// ( Those standing out from it: a box round, the faces on its two sides, and two arms back to the wall. )
	for ( const s of fins ) {

		const at = ( along, out, h ) => [ - ( s.x + s.ux * along + s.nx * out ), h, s.y + s.uy * along + s.ny * out ];
		const box = ( t, o0, o1, lo, hi ) => {

			const flip = s.ux * s.ny - s.uy * s.nx < 0 ? 1 : - 1, w = t * flip;
			face( at( - w, o1, lo ), at( w, o1, lo ), at( w, o1, hi ), at( - w, o1, hi ), [ - s.nx, 0, s.ny ] );
			face( at( w, o1, lo ), at( w, o0, lo ), at( w, o0, hi ), at( w, o1, hi ), [ - s.ux * flip, 0, s.uy * flip ] );
			face( at( - w, o0, lo ), at( - w, o1, lo ), at( - w, o1, hi ), at( - w, o0, hi ), [ s.ux * flip, 0, - s.uy * flip ] );
			face( at( - w, o0, hi ), at( - w, o1, hi ), at( w, o1, hi ), at( w, o0, hi ), [ 0, 1, 0 ] );
			face( at( - w, o1, lo ), at( - w, o0, lo ), at( w, o0, lo ), at( w, o1, lo ), [ 0, - 1, 0 ] );

		};
		box( FIN - 0.03, 0.55, 0.85 + s.reach, s.low - 0.15, s.low + s.high + 0.15 );
		for ( const h of [ s.low + s.high * 0.15, s.low + s.high * 0.85 ] ) box( 0.07, 0, 0.6, h, h + 0.14 );

	}

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	return g;

}
