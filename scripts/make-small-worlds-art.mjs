// node scripts/make-small-worlds-art.mjs [deimos] [bennu]: Deimos's and Bennu's pictures, drawn from the
// game's own data rather than painted (as make-enceladus-wait.mjs and make-enceladus-icons.mjs draw
// Enceladus's), both worlds when none is named:
//
// - drive/public/wait/<world>.webp, the drop-in card's picture (wait-art.js), 960 × 540: the world's
//   ground (drive/public/<world>/colour.webp) laid out flat to the horizon under a black sky of seeded
//   stars; over Deimos, Mars (drive/public/orrery/mars.webp) as a lit globe; over Bennu, the Sun.
// - exports/icons-src/achievements/<world>-{1,10,50,half,book}.webp, the masters of its five
//   achievement icons (384 px, on the icons' dark navy): the world as a lit globe from its map, with a
//   mark of its own on each (Mars behind Deimos, a gold sampler touching Bennu, a loop of tyre tracks,
//   a gold wreath, half a gold ring, a gold ring all round). Then node scripts/drive-icons.mjs makes the
//   game's icons from them.

import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const root = new URL( '../drive/public/', import.meta.url );
const icons = new URL( '../exports/icons-src/achievements/', import.meta.url );
const asked = process.argv.slice( 2 );
const worlds = asked.length ? asked : [ 'deimos', 'bennu' ];

async function load( path ) {

	const { data, info } = await sharp( new URL( path, root ).pathname ).removeAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { data, width: info.width, height: info.height };

}

// Its colour at ( u, v ) (0 to 1 across and down, u wrapping), bilinearly.
const sample = ( { data, width, height }, u, v ) => {

	const fx = ( ( ( u % 1 ) + 1 ) % 1 ) * width - 0.5;
	const fy = Math.min( height - 1, Math.max( 0, v * height - 0.5 ) );
	const [ x0, y0 ] = [ Math.floor( fx ), Math.floor( fy ) ];
	const [ tx, ty ] = [ fx - x0, fy - y0 ];
	const at = ( x, y ) => ( Math.min( height - 1, y ) * width + ( ( x % width ) + width ) % width ) * 3;
	return [ 0, 1, 2 ].map( c => ( data[ at( x0, y0 ) + c ] * ( 1 - tx ) + data[ at( x0 + 1, y0 ) + c ] * tx ) * ( 1 - ty )
		+ ( data[ at( x0, y0 + 1 ) + c ] * ( 1 - tx ) + data[ at( x0 + 1, y0 + 1 ) + c ] * tx ) * ty );

};

// A lit globe of `map` into `rgb` (width × height), radius r px about ( cx, cy ), seen from latitude
// lat0 over longitude lon0 (degrees), lit along `light`; `gain` brightens a dark world's map.
function globe( rgb, width, height, map, { cx, cy, r, lat0 = 0, lon0 = 0, light = [ - 0.55, 0.6, 0.58 ], gain = 1, night = 0.18, shine = 90 } ) {

	const [ c0, s0 ] = [ Math.cos( lat0 * Math.PI / 180 ), Math.sin( lat0 * Math.PI / 180 ) ];
	for ( let y = Math.floor( cy - r ); y <= cy + r; y ++ ) for ( let x = Math.floor( cx - r ); x <= cx + r; x ++ ) {

		const [ nx, ny ] = [ ( x + 0.5 - cx ) / r, - ( y + 0.5 - cy ) / r ];
		const d = nx * nx + ny * ny;
		if ( d > 1 || x < 0 || y < 0 || x >= width || y >= height ) continue;
		const nz = Math.sqrt( 1 - d );
		const [ py, pz ] = [ ny * c0 + nz * s0, - ny * s0 + nz * c0 ];
		const lat = Math.asin( py );
		const lon = Math.atan2( nx, pz ) + lon0 * Math.PI / 180;
		const colour = sample( map, lon / ( 2 * Math.PI ) + 0.5, 0.5 - lat / Math.PI );
		const lit = Math.max( 0, nx * light[ 0 ] + ny * light[ 1 ] + nz * light[ 2 ] );
		const glint = Math.pow( lit, 24 ) * shine;
		const edge = Math.min( 1, ( 1 - Math.sqrt( d ) ) * r / 1.5 );
		const i = ( y * width + x ) * 3;
		for ( let c = 0; c < 3; c ++ ) {

			const value = Math.min( 255, colour[ c ] * gain * ( night + 0.95 * lit ) + glint );
			rgb[ i + c ] = rgb[ i + c ] * ( 1 - edge ) + value * edge;

		}

	}

}

// --- the drop-in cards ---

const [ WIDTH, HEIGHT ] = [ 960, 540 ];
const HORIZON = 330;
// Each card's ground: where it looks from (lat0, lon0), how far it reaches to the horizon (degrees, as
// the world's curve is close), how bright, and what hangs in its sky.
const CARDS = {
	deimos: { lat0: 15, lon0: 0, reach: 40, gain: 1, sky: 'mars' },
	bennu: { lat0: 50, lon0: 40, reach: 50, gain: 0.75, sky: 'sun' },
};

async function card( world ) {

	const { lat0, lon0, reach, gain, sky } = CARDS[ world ];
	const ground = await load( `${ world }/colour.webp` );
	const rgb = new Uint8Array( WIDTH * HEIGHT * 3 );
	let seed = 11;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let k = 0; k < 500; k ++ ) {

		const [ x, y, b ] = [ Math.floor( random() * WIDTH ), Math.floor( random() * HORIZON ), 60 + random() * 195 ];
		rgb.fill( b, ( y * WIDTH + x ) * 3, ( y * WIDTH + x ) * 3 + 3 );

	}

	if ( sky === 'mars' ) {

		// Mars, big over the horizon, lit from the left: from under Deimos it's about 17° across.
		globe( rgb, WIDTH, HEIGHT, await load( 'orrery/mars.webp' ), { cx: 600, cy: 190, r: 150, lat0: 0, lon0: - 70, light: [ - 0.75, 0.25, 0.6 ], night: 0.03, shine: 0 } );

	} else {

		// The Sun, small and white, with a glow, high on the left.
		const [ sx, sy ] = [ 230, 110 ];
		for ( let y = 0; y < HORIZON; y ++ ) for ( let x = 0; x < WIDTH; x ++ ) {

			const d = Math.hypot( x - sx, y - sy );
			const glow = d < 14 ? 255 : 255 * Math.exp( - ( d - 14 ) / 22 ) * 0.7;
			const i = ( y * WIDTH + x ) * 3;
			for ( let c = 0; c < 3; c ++ ) rgb[ i + c ] = Math.min( 255, rgb[ i + c ] + glow * [ 1, 0.97, 0.9 ][ c ] );

		}

	}

	for ( let y = HORIZON; y < HEIGHT; y ++ ) {

		const depth = Math.min( reach, 200 / ( y - HORIZON + 3 ) );
		for ( let x = 0; x < WIDTH; x ++ ) {

			const across = ( x - WIDTH / 2 ) / WIDTH * depth * 0.8;
			const lat = Math.max( - 89, Math.min( 89, lat0 + depth * 0.5 ) );
			const lon = lon0 + across / Math.cos( lat * Math.PI / 180 );
			const colour = sample( ground, ( lon + 180 ) / 360, ( 90 - lat ) / 180 );
			const fade = Math.exp( - depth * 0.04 );
			const shade = 0.55 + 0.45 * ( 1 - x / WIDTH );
			const at = ( y * WIDTH + x ) * 3;
			for ( let c = 0; c < 3; c ++ ) rgb[ at + c ] = Math.min( 255, colour[ c ] * gain * shade * ( 0.35 + 0.65 * fade ) + 20 * ( 1 - fade ) );

		}

	}

	writeFileSync( new URL( `wait/${ world }.webp`, root ), await sharp( rgb, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } } ).blur( 0.6 ).webp( { quality: 80 } ).toBuffer() );
	console.log( `wait/${ world }.webp` );

}

// --- the achievement icons ---

const SIZE = 384;
const NAVY = [ 0x10, 0x14, 0x1f ];
const GOLD = '#f2c14e';
const leaves = ( from, to ) => {

	let svg = '';
	for ( let a = from; a <= to; a += 14 ) {

		const t = a * Math.PI / 180;
		const [ x, y ] = [ 192 + 150 * Math.cos( t ), 192 + 150 * Math.sin( t ) ];
		svg += `<ellipse cx="${ x.toFixed( 1 ) }" cy="${ y.toFixed( 1 ) }" rx="17" ry="8" fill="${ GOLD }" transform="rotate(${ a + 60 } ${ x.toFixed( 1 ) } ${ y.toFixed( 1 ) })"/>`;

	}
	return svg;

};
const TRACKS = `<ellipse cx="192" cy="200" rx="168" ry="56" fill="none" stroke="#2a2f3a" stroke-width="16" transform="rotate(-14 192 200)"/>
	<ellipse cx="192" cy="200" rx="168" ry="56" fill="none" stroke="#8a93a3" stroke-width="5" stroke-dasharray="10 8" transform="rotate(-14 192 200)"/>`;
const HALF = `<path d="M 192 42 A 150 150 0 0 1 192 342" fill="none" stroke="${ GOLD }" stroke-width="14" stroke-linecap="round"/>`;
const RING = `<circle cx="192" cy="192" r="150" fill="none" stroke="${ GOLD }" stroke-width="14"/>
	<circle cx="192" cy="192" r="164" fill="none" stroke="${ GOLD }" stroke-opacity="0.45" stroke-width="4"/>`;
// Each icon: what's drawn behind the globe (Mars, as a globe of its own), the globe's place, size and
// view, and what's drawn in front.
const ICONS = {
	deimos: {
		gain: 1.1,
		'1': { mars: { cx: 275, cy: 105, r: 85 }, globe: { cx: 160, cy: 230, r: 110, lat0: - 10, lon0: 0 } },
		'10': { globe: { cx: 192, cy: 192, r: 128, lat0: - 20, lon0: 60 }, front: TRACKS },
		'50': { globe: { cx: 192, cy: 192, r: 118, lat0: - 25, lon0: 120 }, front: leaves( 20, 160 ) + leaves( 200, 340 ) },
		half: { globe: { cx: 192, cy: 192, r: 128, lat0: - 50, lon0: 180 }, front: HALF },
		book: { globe: { cx: 192, cy: 192, r: 128, lat0: 30, lon0: - 90 }, front: RING },
	},
	bennu: {
		gain: 0.7,
		// A gold sampler on its long arm, coming down to touch it.
		'1': { globe: { cx: 192, cy: 230, r: 120, lat0: 35, lon0: 40 }, front: `<line x1="300" y1="30" x2="215" y2="130" stroke="${ GOLD }" stroke-width="10" stroke-linecap="round"/>
			<rect x="188" y="118" width="40" height="22" rx="5" fill="${ GOLD }" transform="rotate(-40 208 129)"/>` },
		'10': { globe: { cx: 192, cy: 192, r: 128, lat0: 0, lon0: 25 }, front: TRACKS },
		'50': { globe: { cx: 192, cy: 192, r: 118, lat0: - 20, lon0: 130 }, front: leaves( 20, 160 ) + leaves( 200, 340 ) },
		half: { globe: { cx: 192, cy: 192, r: 128, lat0: 20, lon0: - 90 }, front: HALF },
		book: { globe: { cx: 192, cy: 192, r: 128, lat0: - 40, lon0: 0 }, front: RING },
	},
};

const svg = body => Buffer.from( `<svg xmlns="http://www.w3.org/2000/svg" width="${ SIZE }" height="${ SIZE }">${ body }</svg>` );

async function iconsOf( world ) {

	const map = await load( `${ world }/colour.webp` );
	const mars = await load( 'orrery/mars.webp' );
	const { gain, ...each } = ICONS[ world ];
	for ( const [ kind, { mars: behind, globe: view, front } ] of Object.entries( each ) ) {

		const rgb = new Uint8Array( SIZE * SIZE * 3 );
		for ( let i = 0; i < rgb.length; i += 3 ) rgb.set( NAVY, i );
		if ( behind ) globe( rgb, SIZE, SIZE, mars, { ...behind, lon0: - 70, night: 0.06, shine: 0 } );
		globe( rgb, SIZE, SIZE, map, { ...view, gain } );
		let image = sharp( rgb, { raw: { width: SIZE, height: SIZE, channels: 3 } } );
		if ( front ) image = sharp( await image.composite( [ { input: svg( front ) } ] ).removeAlpha().raw().toBuffer(), { raw: { width: SIZE, height: SIZE, channels: 3 } } );
		await image.webp( { quality: 88 } ).toFile( new URL( `${ world }-${ kind }.webp`, icons ).pathname );

	}

	console.log( `Drew ${ world }'s ${ Object.keys( each ).length } icons in exports/icons-src/achievements/` );

}

for ( const world of worlds ) {

	if ( ! CARDS[ world ] ) throw new Error( `No art for ${ world }: deimos or bennu` );
	await card( world );
	await iconsOf( world );

}
