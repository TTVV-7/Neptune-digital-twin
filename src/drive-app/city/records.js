// A city's own records of its buildings, for the ones nobody's photo here shows: what its walls are, their colour, its
// roof and its floors' height, worked out ahead of time (scripts/new-york/records.mjs) into a file to a map tile
// (zoom 14), and the buildings the open map hasn't got yet. place.js asks as it reads the map, in the page, its
// workers and node: plain data and sums only.
//
// A file: how long its words are (4 bytes), its words (JSON: `styles`, `colours`, `heights` [ which one, dm ], `more` [ which
// one, its outline ]), then six bytes a building:
//   x, y      where in its tile (three bytes, 4096ths, y down)
//   style     and its roof, times 64: 0 as its part of the world has it, 1 flat, 2 gabled, 3 hipped
//   colour    of `colours`
//   floor     its floors' height, dm (0 not known)
// Where a city says what each building's for and how high it is, not what it looks like (Japan's), its words have `uses` in
// place of styles, and it's seven bytes a building: its use for its style, and its height in dm for its colour and a seventh.
const WHERE = { nyc: 'new-york', boroughs: 'new-york', tokyo: 'tokyo', osaka: 'osaka', kyoto: 'kyoto' };
const TILES = { 'new-york': () => import( './looks/new-york-records.js' ), tokyo: () => import( './looks/tokyo-records.js' ), osaka: () => import( './looks/osaka-records.js' ), kyoto: () => import( './looks/kyoto-records.js' ) };
// (As the city asks: whose they are, which ones, and that they've been worked on.)
const NEW_YORK = ' · New York\'s records: NYC Open Data (OTI Building Footprints, City Planning PLUTO 26v3, LPC Individual Landmark and Historic District Building Database), Dec 2026, reworked for the game';
const plateau = ( name, of ) => ` · ${ name }'s building heights, floors and uses: 3D City Model (Project PLATEAU) of ${ of }, 2025, Ministry of Land, Infrastructure, Transport and Tourism of Japan (www.mlit.go.jp/plateau), reworked for the game`;
export const RECORDS_CREDIT = { nyc: NEW_YORK, boroughs: NEW_YORK, tokyo: plateau( 'Tokyo', 'Tokyo\'s 23 wards' ), osaka: plateau( 'Osaka', 'Osaka' ), kyoto: plateau( 'Kyoto', 'Kyoto' ) };
const Z = 14, NONE = 63;

// records: [ { x, y (0 to 1), style, colour, roof, floor (m), height (m, 0 as mapped), ring } ], or with `use` for a style and a colour
export function packRecords( records ) {

	const uses = records.some( r => r.use ), EACH = uses ? 7 : 6, styles = [], colours = [], heights = [], more = [], at = ( list, v ) => { const i = list.indexOf( v ); return i < 0 ? list.push( v ) - 1 : i; };
	// (Its commonest colours have a number each; past 256 the rest take the nearest one's.)
	const often = new Map();
	for ( const r of records ) if ( r.colour ) often.set( r.colour, ( often.get( r.colour ) ?? 0 ) + 1 );
	colours.push( ...[ ...often ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 256 ).map( ( [ c ] ) => c ) );
	const nearest = c => { const i = colours.indexOf( c ); if ( i >= 0 ) return i; const rgb = v => [ 1, 3, 5 ].map( k => parseInt( v.slice( k, k + 2 ), 16 ) ), a = rgb( c ); return colours.map( ( v, k ) => [ Math.hypot( ...rgb( v ).map( ( w, j ) => w - a[ j ] ) ), k ] ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] )[ 0 ][ 1 ]; };
	const body = new Uint8Array( records.length * EACH ), twelve = v => Math.max( 0, Math.min( 4095, Math.floor( v * 4096 ) ) );
	records.sort( ( a, b ) => twelve( a.y ) - twelve( b.y ) || a.x - b.x ).forEach( ( r, i ) => {

		const x = twelve( r.x ), y = twelve( r.y );
		if ( uses ) { const high = Math.round( ( r.height || 0 ) * 10 ); body.set( [ x & 255, x >> 8 | ( y & 15 ) << 4, y >> 4, r.use ? at( styles, r.use ) : NONE, high & 255, Math.round( ( r.floor ?? 0 ) * 10 ), high >> 8 ], i * EACH ); }
		else body.set( [ x & 255, x >> 8 | ( y & 15 ) << 4, y >> 4, r.style ? at( styles, r.style ) + 64 * ( r.roof ?? 0 ) : NONE, r.colour ? nearest( r.colour ) : 0, Math.round( ( r.floor ?? 0 ) * 10 ) ], i * EACH );
		if ( r.height && ! uses ) heights.push( [ i, Math.round( r.height * 10 ) ] );
		if ( r.ring ) more.push( [ i, r.ring.flatMap( q => q.map( v => Math.round( v * 16384 ) ) ) ] );

	} );
	const words = new TextEncoder().encode( JSON.stringify( { [ uses ? 'uses' : 'styles' ]: styles, colours, heights, more } ) ), out = new Uint8Array( 4 + words.length + body.length );
	new DataView( out.buffer ).setUint32( 0, words.length, true );
	out.set( words, 4 );
	out.set( body, 4 + words.length );
	return out;

}

export function unpackRecords( bytes, tx = 0, ty = 0 ) {

	const long = new DataView( bytes.buffer, bytes.byteOffset ).getUint32( 0, true ), { styles, uses, colours, heights, more } = JSON.parse( new TextDecoder().decode( bytes.subarray( 4, 4 + long ) ) );
	const out = [], EACH = uses ? 7 : 6;
	for ( let k = 4 + long; k + EACH <= bytes.length; k += EACH ) {

		const style = bytes[ k + 3 ], known = ( style & 63 ) !== NONE;
		if ( uses ) { out.push( { x: tx + ( bytes[ k ] + ( ( bytes[ k + 1 ] & 15 ) << 8 ) + 0.5 ) / 4096, y: ty + ( ( bytes[ k + 1 ] >> 4 ) + ( bytes[ k + 2 ] << 4 ) + 0.5 ) / 4096, use: known ? uses[ style ] : null, floor: bytes[ k + 5 ], height: ( bytes[ k + 4 ] + ( bytes[ k + 6 ] << 8 ) ) / 10, ring: null } ); continue; }
		out.push( { x: tx + ( bytes[ k ] + ( ( bytes[ k + 1 ] & 15 ) << 8 ) + 0.5 ) / 4096, y: ty + ( ( bytes[ k + 1 ] >> 4 ) + ( bytes[ k + 2 ] << 4 ) + 0.5 ) / 4096, style: known ? styles[ style & 63 ] : null, colour: known ? colours[ bytes[ k + 4 ] ] : null, roof: style >> 6, floor: bytes[ k + 5 ], height: 0, ring: null } );

	}

	for ( const [ i, dm ] of heights ) out[ i ].height = dm / 10;
	for ( const [ i, flat ] of more ) out[ i ].ring = Array.from( { length: flat.length / 2 }, ( _, k ) => [ tx + flat[ 2 * k ] / 16384, ty + flat[ 2 * k + 1 ] / 16384 ] );
	return out;

}

// The records of the tiles a square touches, or null (nobody keeps any there, or they didn't come: the place is built
// without). `tiles`: [ [ z, x, y ] ] at zoom 14; `read( path )`: a site file's bytes, or null.
export async function cityRecords( region, tiles, read ) {

	const city = WHERE[ region ];
	if ( ! city || ! read ) return null;
	try {

		const has = ( await TILES[ city ]() ).default;
		const lists = await Promise.all( tiles.filter( ( [ z, x, y ] ) => z === Z && has[ x ]?.includes( y ) ).map( async ( [ , x, y ] ) => {

			const bytes = await read( `/cities/records/${ city }/${ x }-${ y }.bin` );
			return bytes ? unpackRecords( bytes, x, y ) : [];

		} ) );
		return lists.flat();

	} catch ( err ) { console.warn( 'City Drive: no city records', err?.message ?? err ); return null; }

}

// A longitude the usual way, -180 to 180: a map scrolled round the world gives ones past that.
export const wrapLon = lon => lon >= - 180 && lon < 180 ? lon : ( ( lon + 180 ) % 360 + 360 ) % 360 - 180;

// A site file, asked for by the page or one of its workers.
export async function readSite( path ) {

	const res = await fetch( path );
	return res.ok && ! /text\/html/.test( res.headers.get( 'content-type' ) ?? '' ) ? new Uint8Array( await res.arrayBuffer() ) : null;

}
