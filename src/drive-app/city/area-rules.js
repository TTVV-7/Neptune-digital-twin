// The names of areas: which neighbourhood, or town, a spot anywhere on Earth is in, from the open map's
// own divisions (Overture's, most of them OpenStreetMap's), and how much of one's streets there are.
// Its rules, with no page and no fetching in them (areas.js does that; npm run test:city-street-boards checks
// them in node). An answer depends only on the spot, not on which square was built or how it was come
// to, so two drivers on one street are always on the same area's board.

const RAD = Math.PI / 180, M = 6371008.8 * RAD; // m, a degree of latitude
// A name's looked for by spots this far apart (degrees, about 55 m), so an edge is a little stepped.
export const STEP = 0.0005;
// How far (m) a name reaches from its middle where the map has no outline for it: a district's, and a
// lesser neighbourhood's.
const REACH = { macrohood: 1500, neighborhood: 900 };
// Further than this (m) from the middle, and it's a side of it: "Newton (north)". A suburb's 40 km² is
// too much to finish in one.
const MIDDLE = 1500;
// Offices' areas, that nobody calls where they live.
const OFFICIAL = /\b(community (board|district)|zone|ward|census|cdp)\b/i;
// Cities the map has no outline for, only their boroughs' or wards': [ name, lat, lon, how far (m) ].
const CITIES = [ [ 'London', 51.5074, - 0.1278, 20000 ], [ 'Tokyo', 35.68, 139.74, 14000 ], [ 'Mumbai', 19.03, 72.86, 18000 ] ];
// The map's tiles the names are read from, and how far (m) past a spot's own one can be from.
export const NAMES_ZOOM = 12;
export const EDGE = Math.max( ...Object.values( REACH ) );

export const tileX = ( lon, z ) => ( lon + 180 ) / 360 * 2 ** z;
export const tileY = ( lat, z ) => ( 1 - Math.asinh( Math.tan( lat * RAD ) ) / Math.PI ) / 2 * 2 ** z;
export const lonOf = ( x, z ) => x / 2 ** z * 360 - 180;
export const latOf = ( y, z ) => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / 2 ** z ) ) ) / RAD;
export const metresApart = ( a, b ) => Math.hypot( ( a.lat - b.lat ) * M, ( a.lon - b.lon ) * M * Math.cos( a.lat * RAD ) );

const parsed = text => { try { return JSON.parse( text ); } catch { return null; } };
// A name as the boards take it (worker/drive/names.js's cleanPlace), short enough to go with a town's.
export const plain = name => [ ...String( name ?? '' ).normalize( 'NFC' ).replace( /[^\p{L}\p{M}\p{N} .,'’\-#&/()°]+/gu, ' ' ).replace( /\s+/g, ' ' ).trim() ].slice( 0, 36 ).join( '' ).trim();

// A map tile's divisions, as they're kept: { spots: [ { id, kind, name, lat, lon, above } ],
// shapes: [ { id, kind, name, shape } ] } (shape(): { rings, box }, rings flat lon, lat). layers: the tile's (place.js's layersOf).
export function readNames( layers, z, x, y ) {

	const spots = [], shapes = [];
	const nameOf = p => { const names = parsed( p.names ); return plain( names?.common?.en ?? p[ '@name' ] ?? names?.primary ); };
	for ( const [ layer, into ] of [ [ layers.division, spots ], [ layers.division_area, shapes ] ] ) for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

		const feature = layer.feature( i ), p = feature.properties, kind = p.subtype;
		if ( ! /^(macrohood|neighborhood|locality|localadmin|county|region)$/.test( kind ) || into === shapes && p.class === 'maritime' ) continue;
		// (A lesser one nobody's written about, a housing estate or a trailer park, isn't used.)
		if ( into === spots && kind === 'neighborhood' && ! p.wikidata ) continue;
		const name = nameOf( p );
		if ( ! name || REACH[ kind ] && OFFICIAL.test( name ) ) continue;
		const at = q => [ lonOf( x + q.x / layer.extent, z ), latOf( y + q.y / layer.extent, z ) ];
		if ( into === spots ) {

			const [ lon, lat ] = at( feature.loadGeometry()[ 0 ][ 0 ] );
			spots.push( { id: p.id, kind, name, lat, lon, above: ( parsed( p.hierarchies )?.[ 0 ] ?? [] ).map( one => ( { id: one.division_id, kind: one.subtype, name: plain( one.name ) } ) ) } );

		} else {

			// (Its outline's read when it's first asked for: Tokyo's tiles have thousands, and few are.)
			let feat = feature, made = null;
			const shape = () => {

				if ( made ) return made;
				const rings = feat.loadGeometry().map( ring => Float64Array.from( ring.flatMap( at ) ) ), box = [ Infinity, Infinity, - Infinity, - Infinity ];
				for ( const ring of rings ) for ( let k = 0; k < ring.length; k += 2 ) {

					box[ 0 ] = Math.min( box[ 0 ], ring[ k ] ); box[ 1 ] = Math.min( box[ 1 ], ring[ k + 1 ] );
					box[ 2 ] = Math.max( box[ 2 ], ring[ k ] ); box[ 3 ] = Math.max( box[ 3 ], ring[ k + 1 ] );

				}

				feat = null;
				return made = { rings, box };

			};
			shapes.push( { id: p.division_id, kind, name, shape } );

		}

	}

	return { spots, shapes };

}

function holds( outline, lat, lon ) {

	const { rings, box } = outline.shape();
	if ( lon < box[ 0 ] || lat < box[ 1 ] || lon > box[ 2 ] || lat > box[ 3 ] ) return false;
	let odd = false;
	for ( const r of rings ) for ( let i = 0, j = r.length - 2; i < r.length; j = i, i += 2 )
		if ( r[ i + 1 ] > lat !== r[ j + 1 ] > lat && lon < ( r[ j ] - r[ i ] ) * ( lat - r[ i + 1 ] ) / ( r[ j + 1 ] - r[ i + 1 ] ) + r[ i ] ) odd = ! odd;
	return odd;

}

// The compass side of a middle a spot's on, or '' near it.
function sideOf( middle, spot ) {

	if ( ! middle || metresApart( middle, spot ) <= MIDDLE ) return '';
	const north = spot.lat - middle.lat, east = ( spot.lon - middle.lon ) * Math.cos( spot.lat * RAD );
	return Math.abs( north ) > Math.abs( east ) ? north > 0 ? 'north' : 'south' : east > 0 ? 'east' : 'west';

}

// Places the map has no name of this kind for: [ id, name, lat, lon, how far (m) ].
const OWN = [ [ 'stanley-park', 'Stanley Park', 49.302, - 123.142, 1500 ] ];

// A tile's outlines with only those that count: a neighbourhood's or a district's with a middle among `spots`.
export function outlinesFor( shapes, spots ) {

	const middles = new Set( spots.map( spot => spot.id ) );
	return shapes.filter( shape => ! REACH[ shape.kind ] || middles.has( shape.id ) );

}

// The area a spot's in: { id, name, town: { id, name } | null, label }, or null where the map has no name.
// shapes: those of the spot's own tile; spots: those of it and every tile round it.
export function areaOf( { lat, lon }, { spots, shapes } ) {

	const here = { lat, lon }, own = OWN.find( ( [ , , la, lo, reach ] ) => metresApart( { lat: la, lon: lo }, here ) < reach ), round = shapes.filter( shape => holds( shape, lat, lon ) ), outlined = new Set( shapes.map( shape => shape.id ) ), inside = new Set( round.map( shape => shape.id ) );
	const byId = new Map( spots.map( spot => [ spot.id, spot ] ) );
	const named = one => byId.get( one.id )?.name || shapes.find( shape => shape.id === one.id )?.name || one.name;
	const last = kind => {

		// (Of two towns one in the other, the inner one: the one with more above it.)
		const all = round.filter( shape => shape.kind === kind );
		return all.sort( ( a, b ) => ( byId.get( b.id )?.above.length ?? 0 ) - ( byId.get( a.id )?.above.length ?? 0 ) || ( a.id < b.id ? - 1 : 1 ) )[ 0 ];

	};
	let near = null;
	for ( const spot of spots ) if ( spot.kind === 'locality' ) { const d = metresApart( spot, here ); if ( d < 3000 && d < ( near?.d ?? Infinity ) ) near = { ...spot, d }; }
	const ground = last( 'locality' ) ?? near ?? last( 'localadmin' ) ?? last( 'county' ) ?? last( 'region' );

	let hood = null, least = Infinity;
	if ( ! own ) for ( const spot of spots ) {

		if ( ! REACH[ spot.kind ] || spot.name === ground?.name ) continue;
		const within = inside.has( spot.id );
		// (Not one across the river, in another county.)
		const county = spot.above.findLast( one => one.kind === 'county' );
		if ( ! within && county && outlined.has( county.id ) && ! inside.has( county.id ) ) continue;
		if ( outlined.has( spot.id ) && ! within ) continue;
		let d = metresApart( spot, here );
		if ( ! within && d > REACH[ spot.kind ] ) continue;
		if ( within ) {

			// (One with districts of its own in it is only for where none of them reaches.)
			d /= 2;
			const shape = round.find( one => one.id === spot.id );
			if ( spots.some( other => other !== spot && other.kind === 'macrohood' && holds( shape, other.lat, other.lon ) ) ) d = Math.max( d, 1200 );

		}

		if ( d < least || d === least && spot.id < hood.id ) [ hood, least ] = [ spot, d ];

	}

	const above = hood?.above.filter( one => one.id !== hood.id ) ?? [], city = CITIES.find( ( [ , la, lo, reach ] ) => metresApart( { lat: la, lon: lo }, here ) < reach );
	const over = above.findLast( one => one.kind === 'locality' ) ?? last( 'locality' ) ?? ( hood ? above.findLast( one => one.kind === 'county' ) : null ) ?? ground;
	const town = city ? { id: city[ 0 ].toLowerCase(), name: city[ 0 ] } : over ? { id: over.id, name: plain( named( over ) ) } : null;
	if ( own ) return { id: own[ 0 ], name: own[ 1 ], town, label: town ? `${ own[ 1 ] }, ${ town.name }` : own[ 1 ] };
	const what = hood ?? ground;
	if ( ! what ) return null;
	const side = sideOf( byId.get( what.id ), here ), name = `${ named( what ) }${ side && ` (${ side })` }`;
	const land = byId.get( what.id )?.above.findLast( one => one.kind === 'region' ) ?? last( 'region' );
	const beyond = hood || city ? town?.name : land && land.id !== what.id ? named( land ) : '';
	return { id: side ? `${ what.id }.${ side[ 0 ] }` : what.id, name, town, label: beyond ? `${ name }, ${ beyond }` : name };

}

// --- how much of an area there is -----------------------------------------------------------------

// (OpenFreeMap's tiles at this zoom have every street, at a tenth of the weight of the ones a place is built from.)
export const STREETS_ZOOM = 13;
// The most of them an area's streets are read from: one bigger has no percent, only what's driven.
export const TILES = 12;
// What a percent counts, uncover-rules.js's STREET (6 m wide and up).
const COUNTED = /^(motorway|trunk|primary|secondary|tertiary|minor)$/;

// A tile's streets that count: { ax, ay, bx, by }, lon and lat of each straight bit's ends. Not tunnels: they're not lit.
export function readStreets( layers, z, x, y ) {

	const layer = layers.transportation, lines = [];
	for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

		const feature = layer.feature( i ), p = feature.properties, E = layer.extent;
		if ( feature.type !== 2 || p.brunnel === 'tunnel' || ! COUNTED.test( p.class ) && ! ( p.class === 'path' && p.subclass === 'pedestrian' ) ) continue;
		for ( const line of feature.loadGeometry() ) {

			const ends = line.map( q => [ lonOf( x + q.x / E, z ), latOf( y + q.y / E, z ) ] );
			for ( let k = 1; k < ends.length; k ++ ) lines.push( { ax: ends[ k - 1 ][ 0 ], ay: ends[ k - 1 ][ 1 ], bx: ends[ k ][ 0 ], by: ends[ k ][ 1 ] } );

		}

	}

	return lines;

}

// An area's streets, gathered a tile at a time, and how much of them is lit. gridOf( lat, lon, heading ):
// { y, x, way } (uncover-rules.js's); isLit( y, x, way ).
export function createWhole( { id, gridOf, isLit } ) {

	const cells = new Map(), pieces = [];
	const key = ( y, x ) => y * 4194304 + x;
	let total = 0, lit = 0;
	// (The map's lines and a built square's aren't cut up alike, so a piece is lit by one next to it too.)
	const beside = ( y, x, way, fn ) => { for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( let w = 3; w <= 5; w ++ ) if ( fn( y + i, x + j, ( way + w ) % 4 ) ) return true; return false; };
	return {
		id,
		get total() { return total; },
		get lit() { return lit; },
		// lines: readStreets'; idAt( lat, lon ): the area's id there; within( lat, lon ): it's the tile's own.
		// How many of the pieces were this area's.
		add( lines, idAt, within ) {

			let ours = 0;
			for ( const { ax, ay, bx, by } of lines ) {

				const east = ( bx - ax ) * M * Math.cos( ay * RAD ), north = ( by - ay ) * M, length = Math.hypot( east, north );
				if ( length < 0.05 ) continue;
				const n = Math.ceil( length / 16 ), heading = Math.atan2( east, north ) / RAD;
				for ( let k = 0; k < n; k ++ ) {

					const lon = ax + ( bx - ax ) * ( k + 0.5 ) / n, lat = ay + ( by - ay ) * ( k + 0.5 ) / n;
					if ( ! within( lat, lon ) || idAt( lat, lon ) !== id ) continue;
					ours ++;
					const { y, x, way } = gridOf( lat, lon, heading ), on = beside( y, x, way, isLit );
					const piece = { length: length / n, way, on }, at = cells.get( key( y, x ) );
					pieces.push( piece );
					if ( at ) at.push( piece );
					else cells.set( key( y, x ), [ piece ] );
					total += piece.length;
					if ( on ) lit += piece.length;

				}

			}

			return ours;

		},
		// A cell's just been lit.
		light( { y, x, way } ) {

			beside( y, x, 0, ( i, j, w ) => {

				if ( w === 0 ) for ( const piece of cells.get( key( i, j ) ) ?? [] ) if ( ! piece.on && ( piece.way - way + 4 ) % 4 !== 2 ) { piece.on = true; lit += piece.length; }
				return false;

			} );

		},
	};

}
