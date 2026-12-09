// node scripts/make-enceladus-icons.mjs: the masters of Enceladus's five achievement icons,
// exports/icons-src/achievements/enceladus-{1,10,50,half,book}.webp (384 px, on the icons' dark navy),
// drawn from the game's own data rather than painted: Enceladus as a lit globe from its Cassini map
// (drive/public/enceladus/colour.webp), the south pole's tiger stripes picked out in their blue, with
// a mark of its own on each (Saturn behind it, a loop of tyre tracks, a gold wreath, half a gold ring,
// a gold ring all round). Then node scripts/drive-icons.mjs makes the game's icons from them.

import sharp from 'sharp';

const SIZE = 384;
const NAVY = [ 0x10, 0x14, 0x1f ];
const root = new URL( '../drive/public/', import.meta.url );
const out = new URL( '../exports/icons-src/achievements/', import.meta.url );

const { data: map, info } = await sharp( new URL( 'enceladus/colour.webp', root ).pathname ).removeAlpha().resize( 2048, 1024 ).raw().toBuffer( { resolveWithObject: true } );
const at = ( u, v ) => {

	const x = Math.min( info.width - 1, Math.floor( ( ( ( u % 1 ) + 1 ) % 1 ) * info.width ) );
	const y = Math.min( info.height - 1, Math.max( 0, Math.floor( v * info.height ) ) );
	const i = ( y * info.width + x ) * 3;
	return [ map[ i ], map[ i + 1 ], map[ i + 2 ] ];

};

// The globe, radius r px about ( cx, cy ), seen from latitude lat0 over longitude lon0 (degrees),
// lit from the top left; the far south's stripes (below 70° S, where the ground is darker than
// round it) tinted blue.
function globe( rgb, cx, cy, r, lat0, lon0 ) {

	const [ c0, s0 ] = [ Math.cos( lat0 * Math.PI / 180 ), Math.sin( lat0 * Math.PI / 180 ) ];
	const light = [ - 0.55, 0.6, 0.58 ];
	for ( let y = Math.floor( cy - r ); y <= cy + r; y ++ ) for ( let x = Math.floor( cx - r ); x <= cx + r; x ++ ) {

		const [ nx, ny ] = [ ( x + 0.5 - cx ) / r, - ( y + 0.5 - cy ) / r ];
		const d = nx * nx + ny * ny;
		if ( d > 1 || x < 0 || y < 0 || x >= SIZE || y >= SIZE ) continue;
		const nz = Math.sqrt( 1 - d );
		// Turned back by lat0 about the x axis: the point's place on the moon.
		const [ py, pz ] = [ ny * c0 + nz * s0, - ny * s0 + nz * c0 ];
		const lat = Math.asin( py );
		const lon = Math.atan2( nx, pz ) + lon0 * Math.PI / 180;
		let colour = at( lon / ( 2 * Math.PI ) + 0.5, 0.5 - lat / Math.PI );
		const grey = ( colour[ 0 ] + colour[ 1 ] + colour[ 2 ] ) / 3;
		if ( lat < - 70 * Math.PI / 180 && grey < 150 ) colour = [ 0x4f, 0xc8, 0xff ].map( ( c, i ) => c * 0.75 + colour[ i ] * 0.25 );
		const lit = Math.max( 0, nx * light[ 0 ] + ny * light[ 1 ] + nz * light[ 2 ] );
		const shine = Math.pow( lit, 24 ) * 90;
		const edge = Math.min( 1, ( 1 - Math.sqrt( d ) ) * r / 1.5 );
		const i = ( y * SIZE + x ) * 3;
		for ( let c = 0; c < 3; c ++ ) {

			const value = Math.min( 255, colour[ c ] * ( 0.18 + 0.95 * lit ) + shine );
			rgb[ i + c ] = rgb[ i + c ] * ( 1 - edge ) + value * edge;

		}

	}

}

function navy() {

	const rgb = new Uint8Array( SIZE * SIZE * 3 );
	for ( let i = 0; i < rgb.length; i += 3 ) rgb.set( NAVY, i );
	return rgb;

}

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

const ICONS = {
	// Saturn hanging behind, its rings round it, then the moon in front.
	'enceladus-1': { behind: `<ellipse cx="270" cy="110" rx="140" ry="26" fill="none" stroke="#d9c79a" stroke-width="10" transform="rotate(-18 270 110)"/>
		<circle cx="270" cy="110" r="62" fill="#d8c48f"/><circle cx="270" cy="110" r="62" fill="url(#bands)"/>`,
	globe: [ 165, 225, 120, - 20, 0 ] },
	'enceladus-10': { globe: [ 192, 192, 128, - 25, 40 ], front: `<ellipse cx="192" cy="200" rx="168" ry="56" fill="none" stroke="#2a2f3a" stroke-width="16" transform="rotate(-14 192 200)"/>
		<ellipse cx="192" cy="200" rx="168" ry="56" fill="none" stroke="#8a93a3" stroke-width="5" stroke-dasharray="10 8" transform="rotate(-14 192 200)"/>` },
	'enceladus-50': { globe: [ 192, 192, 118, - 30, 80 ], front: leaves( 20, 160 ) + leaves( 200, 340 ) },
	'enceladus-half': { globe: [ 192, 192, 128, - 35, 120 ], front: `<path d="M 192 42 A 150 150 0 0 1 192 342" fill="none" stroke="${ GOLD }" stroke-width="14" stroke-linecap="round"/>` },
	'enceladus-book': { globe: [ 192, 192, 128, - 45, 160 ], front: `<circle cx="192" cy="192" r="150" fill="none" stroke="${ GOLD }" stroke-width="14"/>
		<circle cx="192" cy="192" r="164" fill="none" stroke="${ GOLD }" stroke-opacity="0.45" stroke-width="4"/>` },
};

const svg = body => Buffer.from( `<svg xmlns="http://www.w3.org/2000/svg" width="${ SIZE }" height="${ SIZE }">
	<defs><linearGradient id="bands" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0.3" stop-color="#b89a62" stop-opacity="0"/><stop offset="0.45" stop-color="#b89a62" stop-opacity="0.6"/>
		<stop offset="0.55" stop-color="#e8d6a8" stop-opacity="0.2"/><stop offset="0.7" stop-color="#a08050" stop-opacity="0.5"/>
	</linearGradient></defs>${ body }</svg>` );

for ( const [ id, { behind, globe: g, front } ] of Object.entries( ICONS ) ) {

	let rgb = navy();
	if ( behind ) rgb = await sharp( rgb, { raw: { width: SIZE, height: SIZE, channels: 3 } } ).composite( [ { input: svg( behind ) } ] ).removeAlpha().raw().toBuffer();
	rgb = new Uint8Array( rgb );
	globe( rgb, ...g );
	let image = sharp( rgb, { raw: { width: SIZE, height: SIZE, channels: 3 } } );
	if ( front ) image = sharp( await image.composite( [ { input: svg( front ) } ] ).removeAlpha().raw().toBuffer(), { raw: { width: SIZE, height: SIZE, channels: 3 } } );
	await image.webp( { quality: 88 } ).toFile( new URL( `${ id }.webp`, out ).pathname );

}

console.log( `Drew ${ Object.keys( ICONS ).length } icons in exports/icons-src/achievements/` );
