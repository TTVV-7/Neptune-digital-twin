// What's sown in the fields of the US and Canada, from their governments' maps (worker/drive/crops.js), as farms
// ( farm-plan.js ). The open map draws few farms there and seldom says their crop; these say it for every field.
//
// Plain JS, asked by place.js in the page, its workers and node.
import { farmId } from './farm-plan.js';
import { fillRounds, findRounds, MOST } from './round-fields.js';
import { readSite, wrapLon } from './records.js';

export const CROP_CREDIT = {
	us: ' · Crops: USDA NASS Cropland Data Layer 2023',
	ca: ' · Crops: Agriculture and Agri-Food Canada, Annual Crop Inventory 2025; contains information licensed under the Open Government Licence – Canada',
};
const SIDE = 128, ZOOM = 13, PATIENCE = 6000;
const BOXES = { us: [ 24, - 125, 49.5, - 66.5 ], ca: [ 41.6, - 141.1, 70, - 52.5 ] };

const names = list => Object.fromEntries( Object.entries( list ).flatMap( ( [ name, classes ] ) => classes.map( k => [ k, farmId( name ) ] ) ) );
// Each map's class numbers. What isn't here ( town, woods, water, fallow ) says nothing.
export const CLASSES = {
	us: names( {
		corn: [ 1, 12, 13 ], cotton: [ 2, 232 ], rice: [ 3 ], grain: [ 4, 21, 22, 23, 24, 25, 27, 28, 29, 30, 39, 205, 225, 226, 228, 230, 233, 234, 235, 236, 237 ], soybeans: [ 5, 26, 239, 240, 241, 254 ],
		sunflowers: [ 6 ], canola: [ 31, 34, 38 ], mustard: [ 35 ], flax: [ 32 ], hay: [ 36, 37, 58 ], sugarcane: [ 45 ], potatoes: [ 43 ], pulses: [ 10, 42, 51, 52, 53, 224 ],
		vegetables: [ 14, 41, 46, 47, 48, 49, 50, 54, 57, 206, 207, 208, 209, 213, 214, 216, 219, 222, 229, 231, 243, 244, 245, 246, 247, 248, 249 ], berries: [ 55, 221, 242, 250 ], hops: [ 56 ],
		cherries: [ 66 ], apples: [ 68, 77 ], vineyard: [ 69 ], citrus: [ 72, 212 ], nuts: [ 74, 75, 76, 204 ], olives: [ 211 ], orchard: [ 67, 70, 71, 210, 217, 218, 220, 223 ], pasture: [ 176 ],
	} ),
	ca: names( {
		greenhouses: [ 35 ], pasture: [ 122 ], grain: [ 132, 133, 134, 135, 136, 137, 138, 139, 140, 142, 145, 146, 195, 196 ], corn: [ 147 ], canola: [ 153 ], flax: [ 154 ], mustard: [ 155 ],
		sunflowers: [ 157 ], soybeans: [ 158 ], pulses: [ 160, 162, 163, 167, 174 ], vegetables: [ 175, 176, 178, 179 ], potatoes: [ 177 ], orchard: [ 180, 188, 189 ], berries: [ 181, 182, 183, 185 ],
		vineyard: [ 190 ], hops: [ 191 ], nursery: [ 194 ],
	} ),
};

export const cropSpot = ( lat, lon ) => {

	const n = 2 ** ZOOM * SIDE, x = Math.floor( ( wrapLon( lon ) + 180 ) / 360 * n ), y = Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n );
	return [ `${ ZOOM }/${ Math.floor( x / SIDE ) }/${ Math.floor( y / SIDE ) }`, x % SIDE, y % SIDE ];

};

const inflate = async bytes => new Uint8Array( await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'deflate' ) ) ).arrayBuffer() );

// Whether a zoom 13 tile is on a map at all (crops.js turns down one that isn't).
export function onCropMap( key, x, y ) {

	const n = 2 ** ZOOM, latOf = row => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * row / n ) ) ) * 180 / Math.PI, lonOf = column => column / n * 360 - 180;
	const [ south, west, north, east ] = BOXES[ key ];
	return latOf( y ) >= south && latOf( y + 1 ) <= north && lonOf( x + 1 ) >= west && lonOf( x ) <= east;

}

// Which of the maps cover any of a box.
export const cropMaps = ( south, west, north, east ) => Object.keys( BOXES ).filter( key => { const [ s, w, n, e ] = BOXES[ key ]; return north > s && south < n && east > w && west < e; } );

/**
 * A grid's crops.
 * @param grid { columns, rows, latAt( r ), lonAt( c ) }, north to south and west to east
 * @returns { farm: a FARMS index at each point, 0 none; rounds: its round fields, [ { x, y, r } ] in the grid's columns and rows;
 *   inside: which points are in one; credit; bytes }, or null where nothing came
 */
export async function cropMap( { columns, rows, latAt, lonAt }, { read = readSite, patience = PATIENCE } = {} ) {

	if ( typeof DecompressionStream === 'undefined' ) return null;
	const maps = cropMaps( latAt( rows - 1 ), wrapLon( lonAt( 0 ) ), latAt( 0 ), wrapLon( lonAt( columns - 1 ) ) );
	if ( ! maps.length ) return null;
	const names = new Set();
	for ( let r = 0; ; r = Math.min( rows - 1, r + 16 ) ) {

		for ( let c = 0; ; c = Math.min( columns - 1, c + 16 ) ) {

			names.add( cropSpot( latAt( r ), lonAt( c ) )[ 0 ] );
			if ( c === columns - 1 ) break;

		}

		if ( r === rows - 1 ) break;

	}

	const tiles = new Map();
	let bytes = 0, late = false, timer;
	const all = Promise.all( maps.flatMap( map => [ ...names ].filter( name => onCropMap( map, ...name.split( '/' ).slice( 1 ).map( Number ) ) ).map( async name => {

		try {

			const packed = await read( `/api/crops?at=${ map }/${ name }` );
			if ( late || ! packed?.length ) return;
			const points = await inflate( packed );
			if ( late || points.length !== SIDE * SIDE ) return;
			bytes += packed.length;
			tiles.set( `${ map }/${ name }`, points );

		} catch { /* its fields stay plain */ }

	} ) ) );
	await Promise.race( [ all, new Promise( done => { timer = setTimeout( done, patience ); } ) ] );
	clearTimeout( timer );
	late = true;
	if ( ! tiles.size ) return null;
	const farm = new Uint8Array( columns * rows ), used = new Set();
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const [ name, x, y ] = cropSpot( latAt( r ), lonAt( c ) );
		// (Over the border one map's blank and the other isn't.)
		for ( const map of maps ) {

			const id = CLASSES[ map ][ tiles.get( `${ map }/${ name }` )?.[ y * SIDE + x ] ];
			if ( id ) { farm[ r * columns + c ] = id; used.add( map ); break; }

		}

	}

	if ( ! used.size ) return null;
	const { rounds, speck } = roundsIn( { columns, rows, latAt, lonAt }, maps[ 0 ], tiles ), inside = fillRounds( farm, { columns, rows }, rounds, speck );
	return { farm, rounds, inside, credit: [ ...used ].map( map => CROP_CREDIT[ map ] ).join( '' ), bytes };

}

// The round fields on and by a grid, as far as the tiles that came show them: in its columns and rows.
function roundsIn( { columns, rows, latAt, lonAt }, map, tiles ) {

	const n = 2 ** ZOOM * SIDE, across = lon => ( wrapLon( lon ) + 180 ) / 360 * n, down = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n;
	const west = across( lonAt( 0 ) ), east = across( lonAt( columns - 1 ) ), north = down( latAt( 0 ) ), south = down( latAt( rows - 1 ) ), speck = ( columns - 1 ) / ( east - west );
	// (A square of the map in metres: the whole way round the world at this latitude, shared out. One the grid's on the edge of is seen whole.)
	const size = 40075017 * Math.cos( latAt( rows >> 1 ) * Math.PI / 180 ) / n, more = Math.ceil( MOST / size ) + 3;
	if ( ! ( speck > 0 ) || ! ( east - west < 1000 ) ) return { rounds: [], speck: 1 };
	const x0 = Math.floor( west ) - more, y0 = Math.floor( north ) - more, wide = Math.ceil( east ) + more - x0, high = Math.ceil( south ) + more - y0, data = new Uint8Array( wide * high ).fill( 255 );
	for ( const [ name, points ] of tiles ) {

		const [ from, , tx, ty ] = name.split( '/' );
		if ( from !== map ) continue;
		for ( let y = Math.max( y0, ty * SIDE ); y < Math.min( y0 + high, ty * SIDE + SIDE ); y ++ ) for ( let x = Math.max( x0, tx * SIDE ); x < Math.min( x0 + wide, tx * SIDE + SIDE ); x ++ ) data[ ( y - y0 ) * wide + x - x0 ] = points[ ( y - ty * SIDE ) * SIDE + x - tx * SIDE ];

	}

	// (A square's middle is half on from its corner.)
	const rounds = findRounds( { wide, high, data }, size ).map( ( { x, y, r } ) => ( { x: ( x + x0 + 0.5 - west ) * speck, y: ( y + y0 + 0.5 - north ) * ( rows - 1 ) / ( south - north ), r: r * speck } ) );
	return { rounds: rounds.filter( ( { x, y, r } ) => x > - r && y > - r && x < columns + r && y < rows + r ), speck };

}
