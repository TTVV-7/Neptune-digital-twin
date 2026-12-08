// node scripts/make-enceladus-wait.mjs: drive/public/wait/enceladus.webp, the drop-in card's picture
// for Enceladus (wait-art.js), drawn from the game's own data rather than painted: Saturn's bands
// (drive/public/orrery/saturn.webp, scripts/make-orrery.mjs) as a lit globe hanging over the
// horizon, and Enceladus's ground (drive/public/enceladus/colour.webp, scripts/make-enceladus.mjs)
// laid out flat towards it from Samarkand Sulci, under a black sky of seeded stars. 960 × 540.

import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const [ WIDTH, HEIGHT ] = [ 960, 540 ];
const HORIZON = 330;
const root = new URL( '../drive/public/', import.meta.url );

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

const saturn = await load( 'orrery/saturn.webp' );
const ground = await load( 'enceladus/colour.webp' );
const rgb = new Uint8Array( WIDTH * HEIGHT * 3 );

// Stars.
let seed = 7;
const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
for ( let k = 0; k < 500; k ++ ) {

	const [ x, y, b ] = [ Math.floor( random() * WIDTH ), Math.floor( random() * HORIZON ), 60 + random() * 195 ];
	rgb.fill( b, ( y * WIDTH + x ) * 3, ( y * WIDTH + x ) * 3 + 3 );

}

// Saturn: a globe lit from the left and a little in front, its poles a little tilted.
const [ cx, cy, radius ] = [ 600, 175, 175 ];
const sun = [ - 0.75, 0.25, 0.6 ];
const tilt = 0.12;
for ( let y = cy - radius; y <= cy + radius; y ++ ) {

	for ( let x = cx - radius; x <= cx + radius; x ++ ) {

		const nx = ( x - cx ) / radius;
		const ny = - ( y - cy ) / radius;
		const r2 = nx * nx + ny * ny;
		if ( r2 > 1 || y < 0 ) continue;
		const nz = Math.sqrt( 1 - r2 );
		// Into its own frame: turned by its tilt in the picture's plane.
		const px = nx * Math.cos( tilt ) + ny * Math.sin( tilt );
		const py = - nx * Math.sin( tilt ) + ny * Math.cos( tilt );
		const lat = Math.asin( py );
		const lon = Math.atan2( px, nz );
		const colour = sample( saturn, 0.5 + lon / ( 2 * Math.PI ), 0.5 - lat / Math.PI );
		const light = Math.max( 0, nx * sun[ 0 ] + ny * sun[ 1 ] + nz * sun[ 2 ] );
		const day = 0.03 + 1.05 * Math.pow( light, 0.8 );
		const edge = Math.min( 1, ( 1 - Math.sqrt( r2 ) ) * radius );
		const at = ( y * WIDTH + x ) * 3;
		for ( let c = 0; c < 3; c ++ ) rgb[ at + c ] = rgb[ at + c ] * ( 1 - edge ) + Math.min( 255, colour[ c ] * day ) * edge;

	}

}

// The ground: flat ice running off to the horizon, lit low from the left, fading with distance.
const [ lat0, lon0 ] = [ 30, 33 ];
for ( let y = HORIZON; y < HEIGHT; y ++ ) {

	const depth = Math.min( 60, 200 / ( y - HORIZON + 3 ) );
	for ( let x = 0; x < WIDTH; x ++ ) {

		const across = ( x - WIDTH / 2 ) / WIDTH * depth * 0.8;
		const lat = lat0 + depth * 0.5;
		const lon = lon0 + across / Math.cos( lat * Math.PI / 180 );
		const colour = sample( ground, ( lon + 180 ) / 360, ( 90 - lat ) / 180 );
		const fade = Math.exp( - depth * 0.04 );
		const shade = 0.55 + 0.45 * ( 1 - x / WIDTH );
		const at = ( y * WIDTH + x ) * 3;
		for ( let c = 0; c < 3; c ++ ) rgb[ at + c ] = Math.min( 255, colour[ c ] * shade * ( 0.35 + 0.65 * fade ) + 30 * ( 1 - fade ) );

	}

}

const out = new URL( 'wait/enceladus.webp', root );
writeFileSync( out, await sharp( rgb, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } } ).blur( 0.6 ).webp( { quality: 80 } ).toBuffer() );
console.log( 'wait/enceladus.webp' );
