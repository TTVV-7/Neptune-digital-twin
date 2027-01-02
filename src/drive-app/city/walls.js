import { NIGHT } from './lighting.js';
import { SURFACE_GLSL } from './surface.js';
import { SNOW_COLOUR, SNOW_GLSL, SNOWFALL } from './snow.js';
import { REGIONS, regionAt, regionStyles } from './regions.js';
import { GLASSES } from './walls-names.js';
import { ESCAPES_TO } from './front-walls.js';
import {
	CanvasTexture, Color, DataArrayTexture, DefaultLoadingManager, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial,
	NoColorSpace, RepeatWrapping, SRGBColorSpace, Vector3,
} from 'three';

// What the city's walls and roofs are made of. The walls' pictures (scripts/make-walls.py: a bay of a
// floor of each style, its ground floor, two upper ones, a way in, and for many a top floor under a
// cornice and a floor with balconies) are a file a style: a place loads only the styles its part of
// the world has (regions.js), into two texture arrays, a layer a tile. So nothing bleeds from one tile
// into the next however far off, and it takes about half the memory the one big sheet did (an eighth on
// a phone, which gets the small set).
//   wallMap    colour, and how much of it is glass
//   wallFace   which way it faces (across, up), how much takes the building's colour, and its second one
// The rest is GLSL in a MeshStandardMaterial: windows set back in the wall with their shadows, rooms
// behind them, blinds, weathering, the shop signs, parkades and big stores.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SIZE = TOUCH ? 256 : 512;
const KIT = '/cities/kit/';
export const FLOOR = 3.2;
export const BAY = 3.6;
// How deep the rooms seen through windows are, in metres.
const ROOM_DEPTH = 4.5;
// How far the glass sits back from the wall's face: windows have reveals, and the sun's shadow in them.
const RECESS = 0.24;
// The styles with shops along the street: their ground floors' rooms are stocked (ROOM_GLSL).
const SHOPS = [ 'brick_red', 'brick_brown', 'shopfront', 'heritage_stone', 'masonry_cream', 'tenement', 'cast_iron', 'loft', 'haussmann', 'mansard', 'shuttered', 'ornate', 'shophouse', 'ldn_stucco', 'ldn_brick', 'ldn_mansion', 'sg_shophouse', 'hk_flats', 'thai_shop', 'roma', 'wien', 'eixample', 'chi_brick', 'la_strip' ];
// The sun's direction (toward it, world space), which main.js sets; the reveals' shadows use it.
export const facadeSun = new Vector3( 0.32, 0.44, - 0.8 ).normalize();

// Each style's tiles, in its picture's order: ground, upper, upper (another), entrance, top, noble (with a
// balcony or, on a tenement, a fire escape), garage. scripts/make-walls.py's COLUMNS.
const TILES = {
	glass_teal: 'guve', glass_blue: 'guve', glass_dark: 'guve', balcony_tower: 'guve', concrete_office: 'guve', stucco_apartments: 'guve', brick_red: 'guvet', brick_brown: 'guvet',
	shopfront: 'guve', house_siding: 'guver', house_stucco: 'guver', industrial: 'guve', civic: 'guvet', shed: 'guve', glass_green: 'guve', glass_banded: 'guve', tower_white: 'guve',
	tower_rails: 'guve', masonry_cream: 'guvet', heritage_stone: 'guvet', house_shingle: 'guve', house_special: 'guve', metal_panel: 'guve', lowrise_wood: 'guve',
	haussmann: 'guvetn', mansard: 'guve', shuttered: 'guvetn', ornate: 'guvetn', terrace: 'guvet', georgian: 'guvetn', tenement: 'guvetn', deco: 'guvetn', loft: 'guvet',
	japan_flats: 'guvet', japan_office: 'guvet', slabs: 'guve', pale: 'guvet', shophouse: 'guvet', house_brick: 'guver', house_japan: 'guve', house_timber: 'guve', chalet: 'guve',
	glass_fins: 'guve', rough_brick: 'guve',
	mies: 'guve', piers_glass: 'guve', ribbon: 'guve', white_brick: 'guve', granite: 'guve', brownstone: 'guvetn', cast_iron: 'guvet', prewar: 'guvet', gothic: 'guvet', eggcrate: 'guve', rockefeller: 'guvet', theatre: 'guvet',
	point_tower: 'guve', balcony_bands: 'guve',
	// (San Francisco's, b a bay window opened out flat; sf_trim no wall, but what fronts.js dresses them with.)
	victorian: 'guverb', edwardian: 'guverb', marina: 'guverb', sf_flats: 'guvetb', sf_trim: 'xxxxx',
	// (Paris's, for fronts-paris.js the same way.)
	paris_trim: 'xxxxx',
	// (Tokyo's, for fronts-tokyo.js.)
	tokyo_office: 'guvet', tokyo_trim: 'xxxxx',
	// (Kyoto's townhouses, for fronts-kyoto.js; then a shop, and the tiles of the little roof over it.)
	machiya: 'guverb',
	// (Miami's, for fronts-miami.js.)
	south_beach: 'guvet', miami_condo: 'guve', miami_trim: 'xxxxx',
	// (India's, for fronts-india.js.)
	india_flats: 'guvet', bombay_stone: 'guvet', cp_white: 'guvet', haveli: 'guvet', india_trim: 'xxxxx',
	// (Rio, Toronto, Mexico City and Buenos Aires, for fronts-americas.js.)
	latin_flats: 'guvet', casona: 'guvetn', bay_gable: 'guveb', conventillo: 'guve', americas_trim: 'xxxxx',
	// (Hong Kong's, Singapore's, Seoul's and Dubai's, for fronts-asia.js.)
	hk_flats: 'guvet', hk_estate: 'guve', sg_shophouse: 'guvet', sg_hdb: 'guve', seoul_villa: 'guvet', seoul_flats: 'guve', dxb_flats: 'guvet', asia_trim: 'xxxxx',
	// (London's, for fronts-london.js.)
	ldn_stucco: 'guvetn', ldn_brick: 'guvetn', portland: 'guvetn', ldn_mansion: 'guvetb', ldn_villa: 'guvet', ldn_trim: 'xxxxxx',
	// (Washington's, Boston's, Seattle's and New Orleans's, for fronts-america.js.)
	bos_row: 'guvetb', bos_hill: 'guvetb', dc_row: 'guvetb', creole: 'guvet', shotgun: 'guvetb', decker: 'guvetb', bungalow: 'guvetb',
	// (Sydney's, for fronts-sydney.js: p the parapet.)
	syd_terrace: 'guvetp',
	// (Cape Town's, for fronts-cape-town.js: t the wall over the eaves.)
	cape_row: 'guvet',
	// (Montreal's, for fronts-north.js; Philadelphia's, for fronts-america.js.)
	mtl_plex: 'guvet', phl_row: 'guvetb',
	// (Rome's, for fronts-rome.js.)
	roma: 'guvetn', roma_grand: 'guvetn', roma_trim: 'xxxxxx',
	// (The rest of Europe's old cities', for fronts-europe.js.)
	wien: 'guvetn', eixample: 'guvetn', gracht: 'guvetn', fachwerk: 'guvet', lauben: 'guvet', portici: 'guvet', gallarija: 'guvet',
	// (Shanghai's, Beijing's, Bangkok's and Cairo's, for fronts-east.js.)
	china_flats: 'guvet', lilong: 'guvet', hutong: 'guvet', thai_shop: 'guvet', cairo_flats: 'guvet', cairo_brick: 'guvet', khedivial: 'guvet', cairo_old: 'guvet', east_trim: 'xxxxx',
	// (Chicago's, Los Angeles's and Las Vegas's, for fronts-chicago.js, fronts-losangeles.js and fronts-vegas.js.)
	chi_greystone: 'guvetb', chi_brick: 'guvetb', chi_school: 'guvet', chi_trim: 'xxxxx',
	la_spanish: 'guvet', la_dingbat: 'guve', la_strip: 'guvet', la_trim: 'xxxxx',
	lv_tower: 'guve', lv_casino: 'guve', lv_trim: 'xxxxx',
	// (Castles' walls and towers, with battlements: build.js.)
	castle: 'guve',
};
// Metres of wall to a bay, and to a floor, where a style's aren't the usual.
export const BAYS = { mtl_plex: 2.55, phl_row: 2.45, machiya: 3.7, cape_row: 6, bos_row: 2.45, bos_hill: 2.45, dc_row: 2.85, creole: 3.3, shotgun: 3.9, decker: 3.6, bungalow: 3.9, latin_flats: 4.2, casona: 3.7, bay_gable: 5.2, conventillo: 3.3, hk_flats: 3.6, hk_estate: 4.2, sg_shophouse: 5.2, sg_hdb: 4.6, seoul_villa: 4.1, seoul_flats: 5.6, dxb_flats: 4, india_flats: 3.5, bombay_stone: 4, cp_white: 4, haveli: 3.4, haussmann: 4.9, shuttered: 5, ornate: 4.6, terrace: 5, georgian: 4.8, tenement: 4.2, deco: 4.4, loft: 5.6, japan_flats: 5.4, japan_office: 5, slabs: 5, pale: 5, shophouse: 4.8, chalet: 5, house_timber: 3.9, house_brick: 4.1, house_japan: 3.6,
	mies: 3, piers_glass: 2.9, ribbon: 5.4, white_brick: 5.2, granite: 3, brownstone: 5.6, cast_iron: 3.8, prewar: 5.2, gothic: 4, eggcrate: 2.9, rockefeller: 4.4, theatre: 6, victorian: 3.8, edwardian: 3.8, marina: 3.8, sf_flats: 3.9, balcony_bands: 4.2, tokyo_office: 4.4, south_beach: 4.2, miami_condo: 4.4, ldn_stucco: 4.7, ldn_brick: 4.6, portland: 4.8, ldn_mansion: 4.5, ldn_villa: 2.7, syd_terrace: 4.9, castle: 4.2, roma: 4.8, roma_grand: 5, wien: 4.7, fachwerk: 3.4, lauben: 4, portici: 3.9, gallarija: 4.3, eixample: 4.9, gracht: 3.7,
	china_flats: 3.6, lilong: 3.6, hutong: 3.4, thai_shop: 4, cairo_flats: 3.8, cairo_brick: 3.8, khedivial: 4.2, cairo_old: 3.6,
	chi_greystone: 3.8, chi_brick: 4.4, chi_school: 5.2, la_spanish: 4.2, la_dingbat: 4.6, la_strip: 4.6, lv_tower: 4.2, lv_casino: 6 };
export const FLOORS = { mtl_plex: 3.25, phl_row: 3.1, machiya: 3, cape_row: 3.6, bos_row: 3.3, bos_hill: 3.1, dc_row: 3.4, creole: 3.7, shotgun: 3.7, decker: 3, bungalow: 3, latin_flats: 3, casona: 4, bay_gable: 3.1, conventillo: 3, hk_flats: 3, hk_estate: 2.85, sg_shophouse: 3.7, sg_hdb: 2.85, seoul_villa: 2.9, seoul_flats: 2.85, dxb_flats: 3.2, india_flats: 3, bombay_stone: 4.2, cp_white: 4.2, haveli: 3.4, haussmann: 3.35, ornate: 3.5, deco: 3.5, loft: 3.9, glass_fins: 3.9, glass_blue: 3.6, glass_dark: 3.6, glass_banded: 3.6, glass_teal: 3.4, concrete_office: 3.5, metal_panel: 3.6, terrace: 2.9, japan_flats: 3, house_brick: 2.9, house_siding: 2.9, house_stucco: 2.9, house_japan: 2.8, house_timber: 2.8, chalet: 2.8,
	mies: 3.8, piers_glass: 3.9, ribbon: 3.7, white_brick: 2.85, granite: 3.9, brownstone: 3.5, cast_iron: 4.1, prewar: 3.1, gothic: 3.8, eggcrate: 3.5, rockefeller: 3.6, theatre: 4.5, victorian: 3.15, edwardian: 3.1, marina: 2.9, sf_flats: 3.05, point_tower: 2.9, balcony_bands: 2.8, tokyo_office: 3.4, south_beach: 3.3, miami_condo: 3.05, ldn_stucco: 3.5, ldn_brick: 3.2, portland: 3.8, ldn_mansion: 3.2, ldn_villa: 3, syd_terrace: 3.4, castle: 3.7, roma: 3.6, roma_grand: 4.1, wien: 3.9, fachwerk: 2.9, lauben: 3.4, portici: 3.7, gallarija: 3.9, eixample: 3.7, gracht: 3.3,
	china_flats: 2.9, lilong: 3.4, hutong: 3.5, thai_shop: 3.3, cairo_flats: 3.1, cairo_brick: 3, khedivial: 4.2, cairo_old: 3.6,
	chi_greystone: 3.5, chi_brick: 3.1, chi_school: 3.8, la_spanish: 3.1, la_dingbat: 2.8, la_strip: 3.6, lv_tower: 3, lv_casino: 5 };
// Styles whose top floor has a cornice under the parapet, built out from the wall (build.js): how far (m).
export const CORNICES = { phl_row: 0.36, bos_row: 0.26, bos_hill: 0.22, dc_row: 0.42, creole: 0.32, decker: 0.5, haussmann: 0.55, ornate: 0.55, tenement: 0.6, deco: 0.3, loft: 0.8, brick_red: 0.4, brick_brown: 0.4, civic: 0.45, masonry_cream: 0.45, heritage_stone: 0.5, georgian: 0.25, shuttered: 0.45, brownstone: 0.5, cast_iron: 0.8, prewar: 0.5, gothic: 0.4, theatre: 0.6, ldn_stucco: 0.5, ldn_brick: 0.12, portland: 0.7, ldn_mansion: 0.4, ldn_villa: 0.28, roma: 0.5, roma_grand: 0.8, wien: 0.62, eixample: 0.3, gracht: 0.5, khedivial: 0.6, chi_greystone: 0.5, chi_school: 0.8, chi_brick: 0.14 };
export const SHEER = new Set( [ 'glass_teal', 'glass_blue', 'glass_dark', 'balcony_tower', 'glass_green', 'glass_banded', 'tower_rails', 'glass_fins', 'mies' ] );
export const HOMES = new Set( [ 'house_siding', 'bay_gable', 'house_stucco', 'shed', 'house_shingle', 'house_special', 'house_brick', 'house_japan', 'house_timber', 'chalet', 'victorian', 'edwardian', 'marina' ] );
const GLASS_LIST = Object.values( GLASSES );
// A wall with no tile: just its colour (parapets, plant rooms).
export const PLAIN = [ 0, 0, 9 ], PLAIN_CELL = [ 0, 0.4 ];

// What a wall's third number says (the first is its style's first layer, plus 256 for each floor):
// a tile to show everywhere (0 up), 6 a big store, 7 a parkade, 9 plain; or, below 0, how its floors are laid out
// (and front-walls.js's ESCAPE_BAY, a bay with a real fire escape down it when it's near).
export function layoutOf( style, floors ) {

	const tiles = TILES[ style ] ?? '';
	if ( HOMES.has( style ) ) return style === 'shed' ? - 1 : - 7;
	if ( floors < 3 || tiles[ 4 ] !== 't' ) return - 1;
	if ( tiles[ 5 ] !== 'n' ) return - 2;
	return { haussmann: - 5, tenement: - 4, deco: - 6, brownstone: - 2 }[ style ] ?? - 3;

}

let kit = null;

// The styles' layers for a city about to be built, and its textures (filled in when they've loaded).
export function openKit( styles, region = null, at = null ) {

	const names = [ ...new Set( region ? [ ...regionStyles( region ), ...styles ] : styles ) ].filter( name => TILES[ name ] );
	const key = `${ region }:${ names.join() }:${ at ? regionAt( ...at ) : "" }`;
	if ( kit?.key === key ) return kit;
	kit?.dispose();
	const base = {};
	let depth = 0;
	for ( const name of names ) { base[ name ] = depth; depth += TILES[ name ].length; }
	// (In the background worker only its styles' layers matter: no pictures.)
	const seen = typeof document !== 'undefined';
	const map = seen ? blank( [ 150, 146, 138, 0 ], true ) : null, face = seen ? blank( [ 128, 128, 200, 0 ], false ) : null;
	const accents = ( REGIONS[ region ]?.accents ?? [ '#e9e6df', '#2c3034', '#5a3a2c', '#2f4a40', '#33485c', '#7a7f82', '#b9ab92', '#6a2f2a' ] ).map( hex => new Color( hex ) );
	// (The shader's list is eight long: a shorter one goes round again.)
	while ( accents.length < 8 ) accents.push( accents[ accents.length % 5 ] ?? accents[ 0 ] );
	let live = true;
	kit = {
		key, names, region, map, face, accents, signs: seen ? genericSigns() : null, panes: REGIONS[ region ?? ( at ? regionAt( ...at ) : null ) ]?.panes ?? null, many: !! REGIONS[ region ]?.signs,
		// A style that isn't here (the country past the city's edge can want one) gets the nearest that is.
		has: name => base[ name ] !== undefined,
		base( name ) { return base[ name ] ?? base[ HOMES.has( name ) ? names.find( n => HOMES.has( n ) ) : names.find( n => ! HOMES.has( n ) && n !== 'mansard' && ! n.endsWith( '_trim' ) ) ] ?? 0; },
		dispose() { live = false; map?.dispose(); face?.dispose(); this.signs?.dispose(); },
	};
	// (The loading screen waits for this, or a city comes up in blank walls; main.js.)
	kit.ready = seen ? fill() : null;
	return kit;

	async function fill() {

		DefaultLoadingManager.itemStart( key );
		const S = SIZE, F = S / 2;
		// (Let go of below: the textures' own onUpdate keeps this function's names alive as long as they live.)
		let colour = new Uint8Array( S * S * 4 * depth ), facing = new Uint8Array( F * F * 4 * depth );
		const canvas = document.createElement( 'canvas' );
		const ctx = canvas.getContext( '2d', { willReadFrequently: true } );
		const one = async name => {

			const picture = await ( await fetch( `${ KIT }${ TOUCH ? 'walls-small' : 'walls' }/${ name }.webp` ) ).blob().then( createImageBitmap );
			for ( let i = 0; i < TILES[ name ].length && live; i ++ ) {

				// (A tile at a time, with a breath between, so the page isn't held up.)
				canvas.width = S; canvas.height = 3 * S;
				ctx.drawImage( picture, i * S, 0, S, 3 * S, 0, 0, S, 3 * S );
				const from = ctx.getImageData( 0, 0, S, 3 * S ).data, layer = base[ name ] + i;
				// (Row 0 of a layer is the tile's foot.)
				for ( let y = 0; y < S; y ++ ) for ( let x = 0, a = ( S - 1 - y ) * S * 4, b = a + S * S * 4, c = ( layer * S + y ) * S * 4; x < S; x ++, a += 4, b += 4, c += 4 ) {

					colour[ c ] = from[ a ]; colour[ c + 1 ] = from[ a + 1 ]; colour[ c + 2 ] = from[ a + 2 ]; colour[ c + 3 ] = from[ b ];

				}

				for ( let y = 0; y < F; y ++ ) for ( let x = 0, a = ( 2 * S + F - 1 - y ) * S * 4, b = a + F * S * 4, c = ( layer * F + y ) * F * 4; x < F; x ++, a += 4, b += 4, c += 4 ) {

					facing[ c ] = from[ a ]; facing[ c + 1 ] = from[ a + F * 4 ]; facing[ c + 2 ] = from[ b ]; facing[ c + 3 ] = from[ b + F * 4 ];

				}

				await new Promise( done => setTimeout( done ) );

			}

			picture.close();

		};
		try {

			const queue = [ ...names ];
			await Promise.all( [ 0, 1, 2, 3 ].map( async () => { while ( queue.length && live ) await one( queue.shift() ); } ) );
			if ( live ) for ( const [ texture, data, size ] of [ [ map, colour, S ], [ face, facing, F ] ] ) {

				texture.dispose();
				texture.image = { data, width: size, height: size, depth };
				texture.needsUpdate = true;
				// (On the graphics card now: the page's own copy goes. If the card ever loses it, load again.)
				texture.onUpdate = () => { if ( texture.image.data ) texture.image.data = null; else if ( live ) { texture.onUpdate = null; fill(); } };

			}
			colour = facing = null;

		} catch ( err ) {

			console.warn( 'City Drive: no walls', err?.message ?? err );
			DefaultLoadingManager.itemError( key );

		}

		DefaultLoadingManager.itemEnd( key );

	}

}

export const currentKit = () => kit;

function blank( rgba, colour ) {

	const texture = new DataArrayTexture( new Uint8Array( rgba ), 1, 1, 1 );
	texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
	texture.anisotropy = TOUCH ? 4 : 8;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.unpackAlignment = 4;
	texture.needsUpdate = true;
	return texture;

}

// The kit's shopfronts have blank boards over them. Where OpenStreetMap names no shop, each sign gets one
// of these, picked per shop: the trades a high street has.
const TRADES = [ 'DELI', 'FLOWERS', 'BOOKS', 'NOODLE HOUSE', 'BARBER', 'PHARMACY', 'SUSHI', 'PIZZA',
	'BAKERY', 'COFFEE', 'MARKET', 'TAILOR', 'SHOES', 'WINE & SPIRITS', 'THAI KITCHEN', 'HARDWARE',
	'OPTICAL', 'CYCLES', 'RECORDS', 'GALLERY', 'TEA HOUSE', 'NAILS', 'DIM SUM', 'CAFE', 'ANTIQUES', 'PHO',
	'JEWELLERS', 'FRAMING', 'GROCERY', 'LAUNDROMAT', 'TATTOO', 'PRINT SHOP' ];

function genericSigns() {

	// 2 across by 16 down, 512 by 64 px: the lettering alone (white on clear).
	const canvas = document.createElement( 'canvas' );
	canvas.width = 1024;
	canvas.height = 1024;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#ffffff';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	TRADES.forEach( ( name, i ) => {

		const x = ( i % 2 ) * 512 + 256, y = Math.floor( i / 2 ) * 64 + 33;
		let size = 40;
		do {

			ctx.font = `500 ${ size }px "Helvetica Neue", Arial, sans-serif`;
			ctx.letterSpacing = `${ Math.round( size / 5 ) }px`;
			size -= 2;

		} while ( ctx.measureText( name ).width > 470 );
		ctx.fillText( name, x, y );

	} );
	const texture = new CanvasTexture( canvas );
	texture.anisotropy = 8;
	return texture;

}

// The room behind a window, looked into from where the camera is: `uv` (0..1 across and up the room's
// front), `dir` (across, up, into the wall, in room units), its look picked from `id`, `lit` if its lights are on.
const ROOM_GLSL = /* glsl */`
vec3 wallRoom( vec2 uv, vec3 dir, vec2 id, float lit, float shop ) {
	vec3 d = normalize( dir );
	vec3 t = vec3(
		( d.x > 0.0 ? 1.0 - uv.x : - uv.x ) / ( abs( d.x ) > 1e-4 ? d.x : 1e-4 ),
		( d.y > 0.0 ? 1.0 - uv.y : - uv.y ) / ( abs( d.y ) > 1e-4 ? d.y : 1e-4 ),
		1.0 / max( d.z, 1e-4 ) );
	float near = min( min( t.x, t.y ), t.z );
	vec3 hit = vec3( uv, 0.0 ) + d * near;
	float r1 = wearHash( id + 3.7 ), r2 = wearHash( id + 17.3 );
	vec3 paint = mix( vec3( 0.62, 0.60, 0.56 ), mix( vec3( 0.44, 0.50, 0.52 ), vec3( 0.66, 0.58, 0.48 ), r2 ), r1 );
	vec3 c = paint * 0.8;
	if ( near == t.z ) {
		// The back wall: a door, a shelf of things, a picture.
		float door = step( abs( hit.x - 0.16 - 0.6 * r2 ), 0.11 ) * step( hit.y, 0.68 );
		c = mix( paint, vec3( 0.16, 0.12, 0.09 ), door );
		vec2 shelf = vec2( ( hit.x - 0.3 * r1 ) * 14.0, hit.y * 7.0 );
		float stood = step( 0.42 * r2 + 0.25, hit.x ) * step( hit.x, 0.42 * r2 + 0.58 ) * step( hit.y, 0.62 ) * ( 1.0 - door );
		c = mix( c, vec3( 0.12, 0.10, 0.09 ) + 0.34 * wearHash( floor( shelf ) + id ) * step( 0.2, fract( shelf.y ) ), stood * step( 0.45, r1 ) );
	} else if ( near == t.y ) {
		if ( d.y < 0.0 ) c = mix( vec3( 0.22, 0.15, 0.10 ), vec3( 0.26, 0.27, 0.28 ), step( 0.5, r2 ) );
		else {
			// The ceiling, with strips of light in it.
			c = vec3( 0.62 ) + lit * 2.6 * step( abs( abs( hit.x - 0.5 ) - 0.22 ), 0.045 ) * step( 0.5, fract( hit.z * 3.0 ) );
		}
	}
	// A shop's walls are shelves of its goods, back and sides, over cupboards.
	if ( shop > 0.5 && near != t.y ) {
		float back = near == t.z ? 1.0 : 0.0, run = mix( hit.z * 1.6, hit.x, back ) * 7.0, row = ( hit.y - 0.16 ) * 8.5;
		vec2 slot = vec2( floor( run * 2.6 ), floor( row ) ) + id * 3.1 + back * 17.0;
		float pick = wearHash( slot ), tall = 0.45 + 0.4 * wearHash( slot + 7.1 );
		vec3 wood = mix( vec3( 0.20, 0.13, 0.08 ), vec3( 0.34, 0.32, 0.29 ), step( 0.5, r1 ) );
		vec3 goods = 0.5 + 0.5 * cos( 6.2832 * ( pick * 0.9 + r2 + vec3( 0.0, 0.33, 0.67 ) ) );
		goods = mix( vec3( dot( goods, vec3( 0.333 ) ) ), goods, 0.45 ) * ( 0.25 + 0.5 * wearHash( slot + 2.3 ) );
		vec2 in_ = fract( vec2( run * 2.6, row ) );
		float stood = step( in_.y, tall ) * step( 0.1, in_.x ) * step( 0.14, pick );
		vec3 shelves = mix( wood * 0.45, goods, stood );
		shelves = mix( shelves, wood, max( step( 0.9, in_.y ), step( fract( run * 0.5 ), 0.04 ) ) );
		c = hit.y < 0.16 ? wood * 0.7 : hit.y < 0.75 ? shelves : c;
	}
	// (Darker into every corner.)
	vec3 wall3 = min( hit, 1.0 - hit );
	float corner = near == t.z ? min( wall3.x, wall3.y ) : near == t.y ? min( wall3.x, 1.0 - hit.z ) : min( wall3.y, 1.0 - hit.z );
	c *= 0.6 + 0.4 * smoothstep( 0.0, 0.16, corner );
	// Desks, tables and chairs: dark shapes low down in the room, against the light.
	float along = 0.35 + 0.3 * r1, there = uv.x + d.x / max( d.z, 1e-3 ) * along, high = uv.y + d.y / max( d.z, 1e-3 ) * along;
	if ( along / max( d.z, 1e-3 ) < near && there > 0.12 && there < 0.88 && high < 0.25 + 0.12 * step( 0.55, fract( there * 3.0 + r2 ) ) ) c = vec3( 0.09, 0.075, 0.065 ) * ( 0.7 + 0.6 * r2 );
	// Daylight comes in at the front and is spent by the back; the lamps fill it.
	float deep = clamp( hit.z, 0.0, 1.0 );
	return c * ( mix( 0.55, 0.13, deep ) + lit * vec3( 0.72, 0.64, 0.52 ) );
}`;

export function facadeMaterial( kit ) {

	const material = new MeshStandardMaterial( { side: DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 1 } );
	// (What a shape that's plain all over leaves out: build.js's Walls.)
	material.defaultAttributeValues = { cell: PLAIN_CELL, facade: PLAIN };
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, {
			wallMap: { value: kit.map }, wallFace: { value: kit.face }, wallAccents: { value: kit.accents }, facadeSun: { value: facadeSun }, cityDark: NIGHT, facadeSigns: { value: kit.signs },
		} );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec2 cell;
attribute vec3 facade;
attribute vec3 tint;
varying vec2 vCell;
varying vec3 vFacade;
varying float vPane;
varying vec3 vTint;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
// (tiles.js keeps the facade in 16 bits, where a number below 0 comes round from the top.)
vCell = cell; vFacade = vec3( facade.xy, facade.z > 32767.5 ? facade.z - 65536.0 : facade.z ); vTint = tint;
// (Its glass is counted in 32s over that: GLASSES.)
vPane = floor( ( vFacade.z + 8.0 ) / 32.0 ); vFacade.z -= 32.0 * vPane;
vWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray wallMap;
uniform sampler2DArray wallFace;
uniform vec3 wallAccents[ 8 ];
uniform vec3 facadeSun;
uniform float cityDark;
uniform sampler2D facadeSigns;
varying vec2 vCell;
varying vec3 vFacade;
varying float vPane;
varying vec3 vTint;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
${ SURFACE_GLSL }
${ ROOM_GLSL }
float kitHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 12.9898, 4.1414 ) ) ) * 43758.5453 ); }` )
			.replace( '#include <map_fragment>', `
float kitDist = length( vWorldPos - cameraPosition );
float floorIndex = floor( vCell.y + 0.001 );
float bay = floor( vCell.x );
// (Rounded: a varying's value wobbles a little across a triangle, and the hash mustn't see it.)
float building = floor( vFacade.y + 0.5 );
float style = floor( vFacade.x + 0.5 );
float floors = floor( style / 256.0 );
style -= floors * 256.0;
float layout_ = floor( vFacade.z + 0.5 );
bool tiled = layout_ < 5.5;
vec2 f = clamp( fract( vCell ), 0.002, 0.998 );
vec2 kitDx = dFdx( vCell ), kitDy = dFdy( vCell );
// How many bays or floors a pixel covers: past a quarter, which of two tiles it is, and which rooms
// are lit, turn to noise, and their average is drawn instead.
float kitFar = smoothstep( 0.18, 0.5, max( max( abs( kitDx.x ), abs( kitDy.x ) ), max( abs( kitDx.y ), abs( kitDy.y ) ) ) );
float layer = style, other = - 1.0;
float ground = 0.0;
if ( layout_ >= 0.0 ) layer += layout_;
else {
	bool escape = layout_ < - 7.5, homely = layout_ < - 6.5 && ! escape;
	float topped = layout_ < - 1.5 && ! homely ? 1.0 : 0.0;
	// (Its painted fire escape only past where fire-escapes.js's real one ends.)
	if ( escape ) layer += floorIndex > floors - 1.5 ? 4.0 : kitDist > ${ ESCAPES_TO.toFixed( 1 ) } ? 5.0 : 1.0;
	else if ( floorIndex < 0.5 && ! homely ) { layer += kitHash( vec2( bay, building ) ) < 0.2 ? 3.0 : 0.0; ground = 1.0; }
	else if ( topped > 0.5 && floorIndex > floors - 1.5 ) layer += 4.0;
	else if ( ( layout_ < - 2.5 && ! homely ) && (
		( layout_ > - 3.5 && floorIndex < 1.5 ) || ( layout_ < - 4.5 && layout_ > - 5.5 && floorIndex > 1.5 && floorIndex < 2.5 )
		|| ( layout_ < - 3.5 && layout_ > - 4.5 && mod( bay + building, 4.0 ) < 0.5 )
		|| ( layout_ < - 5.5 && ( floorIndex < 2.5 || floorIndex > floors - 3.5 ) ) ) ) layer += 5.0;
	else {
		// (A bay keeps to one tile most of the way up, as real fronts do.)
		float which = kitHash( vec2( bay * 0.37 + ( kitHash( vec2( building, 9.1 ) ) < 0.35 ? floorIndex : 0.0 ), building ) ) < 0.6 ? 1.0 : 2.0;
		layer += which;
		other = style + 3.0 - which;
	}
}
vec3 wallN = normalize( vWorldNormal );
vec3 view = ( vWorldPos - cameraPosition ) / max( kitDist, 1e-3 );
if ( dot( view, wallN ) > 0.0 ) wallN = - wallN;
// (Bays run left to right as seen from outside, buildBuildings's ccw, which is across.)
vec3 across = normalize( cross( vec3( 0.0, 1.0, 0.0 ), wallN ) + 1e-5 );
vec2 kitAt = f;
float kitReveal = 0.0, kitShade = 1.0;
vec4 kit = vec4( 0.92, 0.92, 0.92, 0.0 );
vec4 face = vec4( 0.5, 0.5, 1.0, 0.0 );
if ( tiled ) {
	// Window depth: the glass sits ${ RECESS } m back. Where this pixel is in a window, follow the view
	// in to the glass: if it lands on wall, this pixel sees the window's reveal (its side or sill);
	// else it sees the glass there, shifted (parallax). Then, from that spot on the glass, toward the
	// sun: if that way out is blocked by wall, the glass is in the reveal's shadow.
	if ( kitDist < 80.0 && textureGrad( wallMap, vec3( f, layer ), kitDx * 2.0, kitDy * 2.0 ).a > 0.4 ) {
		vec2 perM = vec2( ${ ( 1 / BAY ).toFixed( 4 ) }, ${ ( 1 / FLOOR ).toFixed( 4 ) } );
		vec2 g = f + clamp( vec2( dot( view, across ), view.y ) * perM * ${ RECESS.toFixed( 2 ) } / max( dot( view, - wallN ), 0.08 ), - 0.4, 0.4 );
		float fade = 1.0 - smoothstep( 45.0, 80.0, kitDist );
		bool inside = g.x > 0.002 && g.x < 0.998 && g.y > 0.002 && g.y < 0.998;
		float back = inside ? textureGrad( wallMap, vec3( g, layer ), kitDx * 2.0, kitDy * 2.0 ).a : 0.0;
		kitReveal = fade * ( 1.0 - smoothstep( 0.3, 0.6, back ) );
		if ( inside && back > 0.4 ) {
			kitAt = mix( kitAt, g, fade );
			float sunIn = dot( facadeSun, wallN );
			if ( sunIn > 0.02 ) {
				vec2 out2 = g + clamp( vec2( dot( facadeSun, across ), facadeSun.y ) * perM * ${ RECESS.toFixed( 2 ) } / max( sunIn, 0.08 ), - 0.4, 0.4 );
				bool open = out2.x > 0.002 && out2.x < 0.998 && out2.y > 0.002 && out2.y < 0.998 && textureGrad( wallMap, vec3( out2, layer ), kitDx * 2.0, kitDy * 2.0 ).a > 0.4;
				kitShade = mix( 1.0, open ? 1.0 : 0.5, fade );
			}
		}
	}
	kit = textureGrad( wallMap, vec3( kitAt, layer ), kitDx, kitDy );
	face = textureGrad( wallFace, vec3( kitAt, layer ), kitDx, kitDy );
	if ( other >= 0.0 && kitFar > 0.01 ) {
		kit = mix( kit, textureGrad( wallMap, vec3( kitAt, other ), kitDx, kitDy ), kitFar * 0.4 );
		face = mix( face, textureGrad( wallFace, vec3( kitAt, other ), kitDx, kitDy ), kitFar * 0.4 );
	}
	// The reveal: the wall's own colour (the tile's average), in its own shade.
	if ( kitReveal > 0.0 ) {
		kit = mix( kit, vec4( textureLod( wallMap, vec3( 0.5, 0.02, layer ), 6.0 ).rgb * 0.5, 0.0 ), kitReveal );
		face = mix( face, vec4( 0.5, 0.5, 0.8, 0.0 ), kitReveal );
	}
} else if ( layout_ > 6.5 && layout_ < 7.5 ) {
	// A parkade, drawn here rather than from the kit: open decks between concrete spandrels and
	// columns, dark inside, with the odd car's roof showing over the spandrel.
	float solid = clamp( step( f.y, 0.34 ) + step( 0.92, f.y ) + step( f.x, 0.06 ) + step( 0.94, f.x ), 0.0, 1.0 );
	vec3 concrete = vec3( 0.80, 0.79, 0.76 ) * ( 0.9 + 0.1 * kitHash( vec2( bay, floorIndex * 3.0 + building ) ) );
	concrete *= 1.0 - 0.25 * step( f.y, 0.34 ) * step( 0.30, f.y );
	float car = step( 0.34, f.y ) * step( f.y, 0.5 ) * step( 0.14, f.x ) * step( f.x, 0.86 ) * step( 0.5, kitHash( vec2( bay + 0.5, floorIndex + building * 0.7 ) ) );
	vec3 paint = 0.5 + 0.5 * cos( 6.2832 * ( kitHash( vec2( bay * 1.3, floorIndex + 3.1 ) ) + vec3( 0.0, 0.33, 0.67 ) ) );
	paint = mix( vec3( dot( paint, vec3( 0.333 ) ) ), paint, 0.45 ) * 0.3;
	kit.rgb = mix( mix( vec3( 0.05, 0.055, 0.06 ) * ( 1.0 + 2.0 * f.y ), paint, car ), concrete, solid );
	kit.rgb = mix( kit.rgb, vec3( 0.44, 0.435, 0.42 ), kitFar );
} else if ( layout_ < 6.5 ) {
	// A mall, supermarket or other big store, also drawn here: long blank walls of pale panels with a
	// coloured band over the ground floor, and glazed entrances every so often.
	vec3 accent = 0.5 + 0.5 * cos( 6.2832 * ( kitHash( vec2( building, 5.5 ) ) + vec3( 0.0, 0.33, 0.67 ) ) );
	accent = mix( vec3( dot( accent, vec3( 0.333 ) ) ), accent, 0.7 ) * 0.6;
	kit.rgb = vec3( 0.9, 0.88, 0.84 ) * ( 0.95 + 0.05 * kitHash( vec2( bay, floorIndex + building ) ) );
	kit.rgb *= 1.0 - 0.2 * ( 1.0 - kitFar ) * clamp( step( f.x, 0.012 ) + step( 0.988, f.x ) + step( f.y, 0.01 ), 0.0, 1.0 );
	if ( floorIndex < 0.5 ) {
		float entrance = step( kitHash( vec2( floor( bay / 3.0 ), building ) ), 0.3 );
		float frame = clamp( step( f.x, 0.04 ) + step( 0.96, f.x ) + step( f.y, 0.05 ) + step( 0.62, f.y ) * step( f.y, 0.66 ), 0.0, 1.0 );
		vec3 front = mix( mix( vec3( 0.07, 0.10, 0.12 ), vec3( 0.2, 0.27, 0.31 ), f.y ), vec3( 0.2 ), frame );
		kit.rgb = mix( kit.rgb, front, entrance * step( f.y, 0.8 ) );
		if ( f.y > 0.8 ) kit.rgb = accent * ( 0.9 + 0.1 * step( 0.97, f.y ) );
	}
} else if ( layout_ > 7.5 && layout_ < 8.5 ) {
	// A bridge's tower: courses of big blocks (or plates), till they're too small to see.
	vec2 q = vec2( vCell.x * 1.6 + 0.5 * mod( floor( vCell.y * 3.0 ), 2.0 ), vCell.y * 3.0 );
	vec2 e = min( fract( q ), 1.0 - fract( q ) ) * vec2( 2.25, 1.07 );
	float close = 1.0 - smoothstep( 0.1, 0.4, max( abs( kitDx.y ), abs( kitDy.y ) ) + max( abs( kitDx.x ), abs( kitDy.x ) ) );
	kit.rgb = vec3( 0.93 ) * mix( 1.0, ( 0.92 + 0.16 * kitHash( floor( q ) ) ) * ( 1.0 - 0.3 * step( min( e.x, e.y ), 0.025 ) ), close );
} else if ( layout_ > 12.5 ) {
	// A place of worship's walls (worship-plan.js): cut stone (13), brick (14), painted boards (15), limewash (16); each its own size, till it's too small to see.
	vec2 m = vec2( vCell.x * ${ BAY.toFixed( 2 ) }, vCell.y * ${ FLOOR.toFixed( 2 ) } );
	float per = max( length( kitDx.y ), length( kitDy.y ) ) * ${ FLOOR.toFixed( 2 ) } + max( abs( kitDx.x ), abs( kitDy.x ) ) * ${ BAY.toFixed( 2 ) };
	// (Damp up from the ground, and years of rain down it.)
	float worn = 0.93 + 0.07 * smoothstep( 0.0, 1.4, m.y ) + 0.035 * sin( m.x * 0.9 + building ) * sin( m.x * 0.37 + m.y * 0.23 );
	kit.rgb = vec3( 0.95 * worn );
	if ( layout_ < 14.5 ) {
		vec2 size = layout_ < 13.5 ? vec2( 0.72, 0.34 ) : vec2( 0.24, 0.085 );
		float row = floor( m.y / size.y );
		vec2 q = vec2( m.x / size.x + 0.5 * mod( row, 2.0 ) + ( layout_ < 13.5 ? 0.35 * kitHash( vec2( row, 3.7 ) ) : 0.0 ), m.y / size.y );
		vec2 e = min( fract( q ), 1.0 - fract( q ) ) * size;
		float close = 1.0 - smoothstep( size.y * 0.15, size.y * 0.6, per );
		float joint = step( min( e.x, e.y ), layout_ < 13.5 ? 0.012 : 0.007 );
		kit.rgb *= mix( 1.0, ( 0.87 + 0.24 * kitHash( floor( q ) + building ) ) * ( 1.0 - ( layout_ < 13.5 ? 0.24 : - 0.22 ) * joint ), close );
	} else if ( layout_ < 15.5 ) {
		float lap = fract( m.y / 0.19 );
		kit.rgb *= mix( 0.97, 1.0 - 0.34 * smoothstep( 0.86, 0.97, lap ), 1.0 - smoothstep( 0.03, 0.11, per ) );
	}
} else if ( layout_ > 9.5 ) {
	// A real building's crown, spire or dome: sheet metal in seams (12), plain polished (10), or lit up at night (11).
	kit.rgb = vec3( 0.92 );
	if ( layout_ > 11.5 ) kit.rgb *= mix( 0.62 + 0.38 * smoothstep( 0.0, 0.12, abs( fract( vCell.x * 5.0 ) - 0.5 ) ), 0.95, smoothstep( 0.05, 0.25, abs( kitDx.x ) + abs( kitDy.x ) ) );
	else if ( layout_ < 10.5 ) kit.rgb *= mix( 1.0 - 0.18 * step( fract( vCell.y * 1.2 ), 0.03 ) - 0.12 * step( fract( vCell.x ), 0.02 ), 1.0, kitFar );
} else if ( vCell.y > 0.82 && vCell.y < 1.0 ) {
	// Parapets carry height in cell.y. The coping casts a narrow shadow below its lip.
	kit.rgb = vCell.y < 0.88 ? vec3( 0.32 ) : ( vCell.y < 0.97 ? vec3( 0.65, 0.69, 0.72 ) : vec3( 1.25 ) );
}
// A trade on the shopfronts' blank boards.
${ [ 'brick_red', 'brick_brown', 'shopfront' ].filter( kit.has ).map( name => `if ( ground > 0.5 && kitDist < 160.0 && abs( style - ${ kit.base( name ).toFixed( 1 ) } ) < 0.5 ) {
	const vec4 rect = ${ name === 'shopfront' ? 'vec4( 0.2422, 0.8066, 0.7578, 0.8672 )' : 'vec4( 0.2422, 0.8496, 0.7578, 0.9102 )' };
	if ( f.x > rect.x && f.x < rect.z && f.y > rect.y && f.y < rect.w ) {
		vec2 l = ( f - rect.xy ) / ( rect.zw - rect.xy );
		float id = floor( kitHash( vec2( bay * 1.73 + 0.5, building + 0.25 ) ) * 32.0 );
		vec2 suv = vec2( ( mod( id, 2.0 ) + l.x ) / 2.0, 1.0 - ( floor( id / 2.0 ) + 1.0 - l.y ) / 16.0 );
		vec2 per = vec2( 0.5, 0.0625 ) / ( rect.zw - rect.xy );
		kit.rgb = mix( kit.rgb, vec3( 0.86, 0.83, 0.75 ), textureGrad( facadeSigns, suv, kitDx * per, kitDy * per ).a );
	}
}` ).join( '\n' ) }
// (Glass is darkest up under the window's head and along its side, where the wall round it keeps the sky off.)
if ( tiled && kit.a > 0.3 && kitDist < 260.0 ) {
	float head = textureGrad( wallMap, vec3( kitAt.x, min( kitAt.y + 0.07, 0.998 ), layer ), kitDx * 2.0, kitDy * 2.0 ).a;
	float jamb = textureGrad( wallMap, vec3( min( kitAt.x + 0.035, 0.998 ), kitAt.y, layer ), kitDx * 2.0, kitDy * 2.0 ).a;
	kitShade *= 1.0 - ( 0.42 * ( 1.0 - head ) + 0.2 * ( 1.0 - jamb ) ) * ( 1.0 - smoothstep( 160.0, 260.0, kitDist ) );
}
kit.rgb *= kitShade;
float glassy = kit.a;
{
	// (Signs change colour from shop to shop; doors and shutters from building to building.)
	float whose = ${ kit.many ? 'building + floor( bay * 0.5 ) * 7.0 + floor( floorIndex * 0.5 ) * 3.0' : 'building + ( ground > 0.5 ? floor( bay * 0.34 ) * 5.0 : 0.0 )' };
	vec3 second = wallAccents[ int( kitHash( vec2( whose, 2.7 ) ) * 7.99 ) ];
	diffuseColor.rgb *= kit.rgb * mix( mix( vec3( 1.0 ), vTint, face.b ), second, face.a );
}
// Each building a touch lighter or darker than its colour says, so a row of the same isn't one slab.
diffuseColor.rgb *= 0.93 + 0.14 * kitHash( vec2( building, 1.3 ) );
// What's plain and level (the paving before a house, a step, a ledge): walked on and rained on, not clean paint.
if ( layout_ > 8.5 && layout_ < 9.5 ) {
	float level = smoothstep( 0.93, 0.98, abs( wallN.y ) );
	if ( level > 0.0 ) {
		vec2 at = vWorldPos.xz;
		float near = 1.0 - smoothstep( 25.0, 70.0, kitDist );
		float stain = wearNoise( at * 0.45 ) * 0.6 + wearNoise( at * 1.9 + 7.0 ) * 0.4, grit = mix( 0.5, wearNoise( at * 38.0 ), near );
		diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.66, 0.655, 0.64 ) * ( 0.78 + 0.34 * stain ) * ( 0.88 + 0.24 * grit ), level );
	}
}` )
			.replace( '#include <roughnessmap_fragment>', `
float roughnessFactor = layout_ > 9.5 && layout_ < 10.5 ? 0.34 : mix( 0.88, 0.06, glassy );
// Blinds and curtains: in about one window in four, a building's all one colour and drawn to one of a
// few heights; from far off, their average.
float kitBlind = 0.0;
vec2 roomId = floor( vCell ) + building * 1.618;
if ( tiled && glassy > 0.02 && ground < 0.5 ) {
	float r = kitHash( roomId * 1.7 + 0.3 );
	float hem = r < 0.07 ? 0.12 : r < 0.15 ? 0.45 : r < 0.27 ? 0.72 : 1.1;
	kitBlind = mix( smoothstep( hem - 0.004, hem + 0.004, kitAt.y ), 0.1, max( kitFar, smoothstep( 300.0, 600.0, kitDist ) ) );
	float slat = 0.9 + 0.1 * step( 0.3, fract( kitAt.y * 42.0 ) ) * ( 1.0 - smoothstep( 15.0, 40.0, kitDist ) );
	vec3 cloth = mix( vec3( 0.33, 0.325, 0.31 ), vec3( 0.28, 0.25, 0.21 ), kitHash( vec2( building, 7.7 ) ) ) * slat;
	// (Behind a real building's tinted glass they hardly show.)
	if ( vPane > 0.5 ) kitBlind *= 0.22;
	diffuseColor.rgb = mix( diffuseColor.rgb, cloth * ( 0.55 + 0.45 * kitShade ), kitBlind * glassy * 0.8 );
}
float mirror = glassy * ( 1.0 - 0.72 * kitBlind );
// (No two alike: some clean, some dull, some with a dark room behind.)
if ( tiled ) diffuseColor.rgb *= mix( 1.0, 0.62 + 0.76 * kitHash( roomId * 2.3 + 5.1 ), mirror * ( 1.0 - kitFar ) );
// Glass: seen into square on, a mirror of the sky aslant (a metal of the glass's own dark colour, which
// three.js brightens toward the edge-on as glass does).
diffuseColor.rgb = mix( diffuseColor.rgb, min( diffuseColor.rgb * 1.9 + 0.07, vec3( 1.0 ) ), mirror );
// A real building's own glass (GLASSES).
if ( vPane > 0.5 ) {
	vec3 own[ ${ GLASS_LIST.length } ] = vec3[]( ${ GLASS_LIST.map( hex => new Color( hex ) ).map( c => `vec3( ${ [ c.r, c.g, c.b ].map( v => v.toFixed( 4 ) ).join( ', ' ) } )` ).join( ', ' ) } );
	diffuseColor.rgb = mix( diffuseColor.rgb, own[ int( min( vPane - 0.5, ${ GLASS_LIST.length - 0.5 } ) ) ] * ( 0.6 + 0.4 * kitShade ), mirror * 0.8 );
}
${ kit.panes ? `// Paler glass where a city's towers have it, each building's its own (regions.js's panes), unless it has a real building's.
if ( vPane < 0.5 ) {
	vec3 panes[ ${ kit.panes.length } ] = vec3[]( ${ kit.panes.map( hex => new Color( hex ) ).map( c => `vec3( ${ [ c.r, c.g, c.b ].map( v => v.toFixed( 4 ) ).join( ', ' ) } )` ).join( ', ' ) } );
	diffuseColor.rgb = mix( diffuseColor.rgb, panes[ int( kitHash( vec2( building, 9.1 ) ) * ${ kit.panes.length - 0.01 } ) ] * ( 0.6 + 0.4 * kitShade ), mirror * 0.62 );
}` : '' }
// Weathering on the walls (not the glass), up close only: past a couple of hundred metres it's its average.
if ( kitDist < 260.0 ) {
	vec3 worn = applyWear( diffuseColor.rgb, vWorldPos, wallN, vCell.y * ${ FLOOR.toFixed( 2 ) }, fract( building * 0.137 ) * 9.0 );
	diffuseColor.rgb = mix( mix( worn, diffuseColor.rgb * 0.95, smoothstep( 180.0, 260.0, kitDist ) ), diffuseColor.rgb, glassy );
} else diffuseColor.rgb *= mix( 0.95, 1.0, glassy );
// Rooms behind the windows, looked into from where the camera is: the room is the bay and floor the
// window's in, ${ BAY } m by ${ FLOOR } m and ${ ROOM_DEPTH } m deep. By day most have their lights off.
float lampAt = kitHash( roomId * 1.31 + 41.9 );
float roomLamp = step( mix( 0.8, 0.6, cityDark ), lampAt );
vec3 roomLight = vec3( 0.0 );
float roomy = 0.0;
if ( glassy > 0.1 && layout_ < 5.5 && kitDist < 110.0 ) {
	vec3 dir = vec3( dot( view, across ) * ${ ( 1 / BAY ).toFixed( 4 ) }, view.y * ${ ( 1 / FLOOR ).toFixed( 4 ) }, dot( view, - wallN ) * ${ ( 1 / ROOM_DEPTH ).toFixed( 4 ) } );
	float shop = ground > 0.5 && ( false${ SHOPS.filter( kit.has ).map( name => ` || abs( style - ${ kit.base( name ).toFixed( 1 ) } ) < 0.5` ).join( '' ) } ) ? 1.0 : 0.0;
	roomLight = wallRoom( clamp( kitAt, 0.0, 1.0 ), dir, roomId, max( roomLamp, 0.75 * shop ), shop );
	// Fade out with distance: far off, rooms only add shimmer.
	roomy = mirror * ( 1.0 - smoothstep( 50.0, 110.0, kitDist ) );
}
roomLamp = mix( roomLamp, mix( 0.2, 0.4, cityDark ), kitFar );
vec3 lampColour = fract( building * 0.37 ) > 0.45 ? vec3( 1.0, 0.8, 0.52 ) : vec3( 0.86, 0.93, 1.0 );` )
			.replace( '#include <metalnessmap_fragment>', `
float metalnessFactor = layout_ > 9.5 && layout_ < 10.5 ? 0.85 : mirror * 0.94;` )
			.replace( '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if ( tiled && kitDist < 400.0 ) {
	// Mouldings, sills and bricks catch the light as they stand; and no two panes hang quite true, so
	// the sky in them breaks from one to the next.
	vec2 lean = ( face.rg - 0.502 ) * 2.0 * ( 1.0 - glassy );
	vec2 pane = floor( vCell * vec2( 2.0, 1.0 ) ) + building;
	lean += glassy * ( vec2( kitHash( pane ), kitHash( pane + 5.3 ) ) - 0.5 ) * 0.07 * ( 1.0 - kitFar );
	lean *= 1.0 - smoothstep( 250.0, 400.0, kitDist );
	normal = normalize( ( viewMatrix * vec4( wallN + across * lean.x + vec3( 0.0, lean.y, 0.0 ), 0.0 ) ).xyz );
}` )
			// What the glass looks out on: over the street stand other fronts, and only above them the sky. Each way it
			// looks there's another, taller or lower, paler or darker; from high up they're all below.
			.replace( '#include <lights_fragment_end>', `#include <lights_fragment_end>
if ( glassy > 0.1 && kitDist < 600.0 ) {
	vec3 thrown = reflect( view, inverseTransformDirection( normal, viewMatrix ) );
	float way = atan( thrown.x, thrown.z ) * 5.0, one = kitHash( vec2( floor( way ), 3.1 ) ), high = vCell.y * ${ FLOOR.toFixed( 2 ) };
	float skyline = ( 9.0 + 20.0 * one - high ) / 24.0;
	float over = ( 1.0 - smoothstep( - 0.03, 0.03, thrown.y - skyline ) ) * mirror * ( 1.0 - smoothstep( 350.0, 600.0, kitDist ) );
	vec3 front = mix( vec3( 0.20, 0.19, 0.19 ), vec3( 0.62, 0.55, 0.47 ), kitHash( vec2( floor( way ), 8.7 ) ) );
	front *= 0.75 + 0.25 * step( 0.45, fract( thrown.y * 9.0 + one ) ) * step( 0.3, fract( way * 3.0 ) );
	reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), front, over );
}` )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
	float facing = abs( dot( view, wallN ) );
	if ( layout_ > 10.5 && layout_ < 11.5 ) totalEmissiveRadiance += vTint * mix( 0.05, 1.5, cityDark );
	totalEmissiveRadiance += roomLight * roomy * kitShade * mix( 0.1, 0.62, facing ) * mix( 0.5, mix( 0.04, 1.1, roomLamp ), cityDark );
	// (From far off: a soft glow in the window, brighter toward its ceiling, each room its own
	// strength, so a tower reads as lit rooms and not as a chequerboard.)
	float reach = 1.0 - smoothstep( mix( 600.0, 1800.0, cityDark ), mix( 900.0, 2400.0, cityDark ), kitDist );
	if ( tiled && glassy > 0.0 && reach > 0.0 ) {
		vec2 pane = fract( vCell );
		float glow = mix( smoothstep( 0.0, 0.18, pane.x ) * smoothstep( 1.0, 0.82, pane.x ) * smoothstep( 0.1, 0.75, pane.y ) * smoothstep( 1.0, 0.9, pane.y ), 0.45, kitFar );
		float strength = mix( mix( 0.45, 1.0, kitHash( floor( vCell ) * 1.31 + building ) ), 0.72, kitFar );
		totalEmissiveRadiance += lampColour * roomLamp * glassy * ( 1.0 - roomy ) * glow * strength * mix( 0.05, 0.7, cityDark ) * reach;
	}
}` );

	};

	material.customProgramCacheKey = () => `walls2-${ kit.key }`;
	return material;

}

// --- roofs --------------------------------------------------------------------------------------

// A roof's third number: which finish. Slopes from the kit's pictures, flat ones drawn in the shader.
export const ROOFING = { gravel: 0, shingles: 1, metal: 2, tile: 3, membrane: 4, terrace: 5, slate: 6, dust: 7 };
const SURFACES = 8;

let roofMap = null;
function roofPictures() {

	if ( roofMap ) return roofMap;
	const texture = roofMap = blank( [ 173, 173, 173, 255 ], true );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	const fill = async () => {

		try {

			const picture = await ( await fetch( `${ KIT }${ TOUCH ? 'walls-small' : 'walls' }/roofs.webp` ) ).blob().then( createImageBitmap );
			const S = picture.height, data = new Uint8Array( S * S * 4 * SURFACES );
			const ctx = Object.assign( document.createElement( 'canvas' ), { width: S, height: S } ).getContext( '2d', { willReadFrequently: true } );
			for ( let i = 0; i < SURFACES; i ++ ) {

				// (Turned over: row 0 is the foot of the slope.)
				ctx.setTransform( 1, 0, 0, - 1, 0, S );
				ctx.drawImage( picture, i * S, 0, S, S, 0, 0, S, S );
				data.set( ctx.getImageData( 0, 0, S, S ).data, i * S * S * 4 );

			}

			picture.close();
			texture.dispose();
			texture.image = { data, width: S, height: S, depth: SURFACES };
			texture.needsUpdate = true;
			texture.onUpdate = () => { if ( texture.image.data ) texture.image.data = null; else { texture.onUpdate = null; fill(); } };

		} catch ( err ) { console.warn( 'City Drive: no roofs', err?.message ?? err ); }

	};
	fill();
	return texture;

}

// The roofs' material: pictures of each surface from straight above, repeating every few metres, laid
// over with each roof's own colour, and on flat ones broad stains where the rain stands.
export function roofMaterial() {

	const material = new MeshStandardMaterial( { side: DoubleSide, roughness: 0.85, metalness: 0, vertexColors: true } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, SNOWFALL, { roofMap: { value: roofPictures() } } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec3 roof;
varying vec3 vRoof;
varying float vRoofUp;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vRoof = roof;
vRoofUp = abs( normal.y );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray roofMap;
varying vec3 vRoof;
varying float vRoofUp;
${ SNOW_GLSL }
float roofHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float roofNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( roofHash( i ), roofHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( roofHash( i + vec2( 0.0, 1.0 ) ), roofHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}` )
			.replace( '#include <map_fragment>', `
{
	float finish = floor( vRoof.z + 0.5 );
	// (Each picture's size on the roof: 4 m of tiles, 8 of paving, 12 of flat roof. vRoof counts by 4 m.)
	bool flat_ = finish < 0.5 || finish > 3.5 && finish < 5.5 || finish > 6.5;
	float size = flat_ ? ( finish > 4.5 && finish < 5.5 ? 0.5 : 0.3333 ) : 1.0;
	vec2 at = vRoof.xy * size;
	// (Roofs start at different places in the picture, or every one has the same patch in it.)
	if ( flat_ ) at += fract( vec2( vColor.r * 37.3, vColor.g * 53.9 ) );
	vec3 tile = texture( roofMap, vec3( at, finish ) ).rgb * 2.38;
	vec2 p = vRoof.xy * 4.0;
	if ( flat_ ) {
		float broad = roofNoise( p * 0.11 ), mid = roofNoise( p * 0.43 + 7.0 );
		tile *= 0.84 + 0.22 * broad + 0.12 * mid;
		tile *= 1.0 - 0.18 * ( 1.0 - smoothstep( 0.0, 0.07, abs( broad * 0.6 + mid * 0.4 - 0.66 ) ) );
	} else tile *= 0.88 + 0.24 * roofNoise( p * 0.35 + vColor.r * 91.0 );
	diffuseColor.rgb *= tile;
}` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	float finish = floor( vRoof.z + 0.5 );
	// (How white with snow: what's over the finish's whole number, build.js's Roofs. A steep one sheds it.)
	float white = snowCover( clamp( ( vRoof.z - finish ) * 2.5, 0.0, 1.0 ), roofNoise( vRoof.xy * 3.6 ) * 0.7 ) * smoothstep( 0.42, 0.72, vRoofUp );
	diffuseColor.rgb = mix( diffuseColor.rgb, ${ SNOW_COLOUR } * ( 0.95 + 0.06 * roofNoise( vRoof.xy * 2.0 ) ), white );
}` );

	};

	material.customProgramCacheKey = () => 'cityroof4';
	return material;

}
