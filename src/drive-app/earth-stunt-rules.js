import Pbf from 'pbf';
import { VectorTile } from '@mapbox/vector-tile';

// Where a stunt ramp could stand on the real 3D Earth (earth-stunts.js), from the open map alone (the
// same OpenFreeMap tiles the traffic's roads come from; © OpenMapTiles, © OpenStreetMap contributors):
// on the grass of a park, on a beach, or along a car park's or a service road's lane, with a run at it
// and a landing beyond clear of buildings, water and woods. One or so to a neighbourhood, always the
// same ones. Whether Google's ground there is fit for it is looked at once you're near. No three here,
// so node's tests can take it.

// The ramp's length, and the room before and after it (m), as City Drive's (city/stunts.js).
export const LENGTH = 7.5, RUN = 30, LAND = 38;
// A neighbourhood: this many to a tile's side (a z14 tile's 1.6 km at Vancouver, 2.4 km at the equator).
export const CELLS = 4;
// The most spots to try in each.
const TRIES = 24;
// The tile as a grid this many to a side (3 to 5 m each): what's there.
const GRID = 512;
export const NONE = 0, GREEN = 1, SAND = 2, ROAD = 3, SHUT = 4;
const DEG = Math.PI / 180;
const GREENS = new Set( [ 'park', 'grass', 'grassland', 'meadow', 'recreation_ground', 'village_green' ] );
// Ground that's no place for a stunt, whatever grows on it.
const SOLEMN = new Set( [ 'cemetery', 'military', 'railway', 'school', 'kindergarten', 'hospital', 'playground', 'pitch', 'stadium', 'zoo' ] );
const ROADS = new Set( [ 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'rail', 'transit' ] );

const hash = ( a, b ) => { const s = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return s - Math.floor( s ); };

// Fills a polygon (its rings, in the grid's units, holes and all) with `value`.
export function fill( grid, rings, value, size = GRID ) {

	let low = Infinity, high = - Infinity;
	for ( const ring of rings ) for ( const p of ring ) low = Math.min( low, p.y ), high = Math.max( high, p.y );
	for ( let row = Math.max( 0, Math.floor( low ) ); row <= Math.min( size - 1, Math.ceil( high ) ); row ++ ) {

		const y = row + 0.5, cuts = [];
		for ( const ring of rings ) for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

			const a = ring[ i ], b = ring[ j ];
			if ( a.y > y !== b.y > y ) cuts.push( a.x + ( y - a.y ) / ( b.y - a.y ) * ( b.x - a.x ) );

		}

		cuts.sort( ( a, b ) => a - b );
		for ( let k = 0; k + 1 < cuts.length; k += 2 ) {

			const from = Math.max( 0, Math.round( cuts[ k ] ) ), to = Math.min( size, Math.round( cuts[ k + 1 ] ) );
			if ( to > from ) grid.fill( value, row * size + from, row * size + to );

		}

	}

}

// Marks a line's own squares and those beside it.
function draw( grid, line, value ) {

	for ( let i = 1; i < line.length; i ++ ) {

		const a = line[ i - 1 ], b = line[ i ], steps = Math.max( 1, Math.ceil( Math.hypot( b.x - a.x, b.y - a.y ) ) );
		for ( let s = 0; s <= steps; s ++ ) {

			const x = Math.floor( a.x + ( b.x - a.x ) * s / steps ), y = Math.floor( a.y + ( b.y - a.y ) * s / steps );
			for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) if ( x + dx >= 0 && x + dx < GRID && y + dy >= 0 && y + dy < GRID ) grid[ ( y + dy ) * GRID + x + dx ] = value;

		}

	}

}

/**
 * The spots to try in a tile's neighbourhoods: Map of key ("x/y" of the neighbourhood, over the whole
 * Earth) -> [ { lat, lon, heading (radians from north), where: 'park', 'beach' or 'car park' } ], the
 * first the one to try first. In steps, a few ms each, for a page with a drive going on: spotsOf does
 * it in one go.
 */
export function spotsOf( bytes, tile ) {

	const steps = findSpots( bytes, tile );
	for ( ;; ) {

		const { done, value } = steps.next();
		if ( done ) return value;

	}

}

export function* findSpots( bytes, { x, y, z } ) {

	const tile = new VectorTile( new Pbf( bytes ) ), grid = new Uint8Array( GRID * GRID );
	const n = 2 ** z;
	const latOf = v => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + v / GRID ) / n ) ) ) / DEG;
	const lonOf = u => ( x + u / GRID ) / n * 360 - 180;
	const metres = 40075016 * Math.cos( latOf( GRID / 2 ) * DEG ) / n / GRID; // to a square of the grid
	const each = function* ( name, fn ) {

		const layer = tile.layers[ name ];
		for ( let i = 0; i < ( layer?.length ?? 0 ); i ++ ) {

			const feature = layer.feature( i ), k = GRID / feature.extent;
			fn( feature.properties, feature.type, () => feature.loadGeometry().map( ring => ring.map( p => ( { x: p.x * k, y: p.y * k } ) ) ) );
			if ( i % 150 === 149 ) yield;

		}

		yield;

	};

	const lanes = [], shut = [], roads = [];
	yield* each( 'landcover', ( { class: kind, subclass }, type, shape ) => {

		if ( type !== 3 ) return;
		if ( kind === 'sand' && ( subclass === 'beach' || subclass === 'sand' ) ) fill( grid, shape(), SAND );
		else if ( kind === 'grass' && GREENS.has( subclass ) ) fill( grid, shape(), GREEN );
		else if ( kind !== 'farmland' ) shut.push( shape() );

	} );
	yield* each( 'landuse', ( { class: kind }, type, shape ) => type === 3 && SOLEMN.has( kind ) && shut.push( shape() ) );
	yield* each( 'water', ( p, type, shape ) => type === 3 && shut.push( shape() ) );
	yield* each( 'building', ( p, type, shape ) => type === 3 && shut.push( shape() ) );
	yield* each( 'transportation', ( { class: kind, service, brunnel }, type, shape ) => {

		if ( type !== 2 || brunnel === 'tunnel' ) return;
		if ( ROADS.has( kind ) ) roads.push( ...shape() );
		else if ( kind === 'service' && ! brunnel && ( ! service || service === 'parking_aisle' ) ) lanes.push( ...shape() );

	} );
	for ( const line of roads ) draw( grid, line, ROAD );
	yield;
	for ( let i = 0; i < shut.length; i ++ ) {

		fill( grid, shut[ i ], SHUT );
		if ( i % 300 === 299 ) yield;

	}


	const at = ( u, v ) => u < 0 || v < 0 || u >= GRID || v >= GRID ? SHUT : grid[ Math.floor( v ) * GRID + Math.floor( u ) ];
	// Room for a run at it and a landing, by the map; `lane`: its own ground is a lane, no green.
	const room = ( u, v, heading, lane ) => {

		const du = Math.sin( heading ) / metres, dv = - Math.cos( heading ) / metres;
		for ( let d = - RUN; d <= LAND; d += 3 ) for ( const side of [ - 3, 0, 3 ] ) {

			const kind = at( u + du * d - dv * side, v + dv * d + du * side );
			if ( kind === SHUT ) return false;
			if ( d > - 4 && d <= LENGTH + 1 && ( kind === ROAD || ! lane && kind === NONE ) ) return false;

		}

		return true;

	};

	const cells = new Map(), size = GRID / CELLS;
	const add = ( u, v, heading, where ) => {

		const key = `${ x * CELLS + Math.floor( u / size ) }/${ y * CELLS + Math.floor( v / size ) }`;
		if ( ! cells.has( key ) ) cells.set( key, [] );
		const tries = cells.get( key );
		if ( tries.length < TRIES ) tries.push( { lat: latOf( v ), lon: lonOf( u ), heading, where } );

	};

	// On open ground: a scatter over each neighbourhood.
	for ( let cx = 0; cx < CELLS; cx ++ ) for ( let cy = 0; cy < CELLS; cy ++ ) for ( let i = 0; i < 140; i ++ ) {

		if ( ! i ) yield;
		const u = ( cx + hash( x + cx * 7.3 + i, y + cy ) ) * size, v = ( cy + hash( x + cx, y + cy * 5.1 + i ) ) * size, kind = at( u, v );
		if ( kind !== GREEN && kind !== SAND ) continue;
		for ( let k = 0; k < 8; k ++ ) {

			const heading = ( Math.floor( hash( u, v ) * 8 ) + k ) % 8 * Math.PI / 4;
			if ( ! room( u, v, heading, false ) ) continue;
			add( u, v, heading, kind === SAND ? 'beach' : 'park' );
			break;

		}

	}

	// Then along the lanes that run straight for long enough.
	for ( const line of lanes ) for ( let i = 1; i < line.length; i ++ ) {

		const a = line[ i - 1 ], b = line[ i ], long = Math.hypot( b.x - a.x, b.y - a.y ) * metres;
		if ( long < RUN + LAND ) continue;
		const t = RUN / long, u = a.x + ( b.x - a.x ) * t, v = a.y + ( b.y - a.y ) * t, heading = Math.atan2( b.x - a.x, a.y - b.y );
		if ( at( u, v ) !== SHUT && room( u, v, heading, true ) ) add( u, v, heading, 'car park' );

	}

	return cells;

}

// The spots along a ramp's run, its own length and its landing to look at the ground at: { along,
// across } (m), those likeliest to rule it out first.
export const LOOKS = [];
for ( const along of [ 0, LENGTH, 18, - 15, 30, - RUN, LAND, - 7, 12, - 22, 24, 4 ] ) for ( const across of along >= - 7 && along <= LENGTH ? [ 0, - 2.4, 2.4 ] : [ 0, - 2, 2 ] ) LOOKS.push( { along, across } );

// Whether the ground's fit, given its heights where LOOKS says: a true run in, nothing in the way
// beyond. { low, high }, the ramp's foot and lip on the ground, or null.
export function fits( heights ) {

	const at = ( along, across ) => heights[ LOOKS.findIndex( look => look.along === along && look.across === across ) ];
	const low = at( 0, 0 ), high = at( LENGTH, 0 );
	if ( Math.abs( high - low ) > 1 ) return null;
	for ( let i = 0; i < LOOKS.length; i ++ ) if ( ! fitsAt( LOOKS[ i ], heights[ i ], low, high ) ) return null;
	return { low, high };

}

export function fitsAt( { along }, height, low, high ) {

	const slope = ( high - low ) / LENGTH, level = low + slope * along;
	// (Under the ramp: nothing to stick up through it. On the way in: no step, no car in the picture.)
	if ( along >= 0 && along <= LENGTH ) return Math.abs( height - level ) < 0.45;
	if ( along < 0 ) return Math.abs( height - level ) < ( along > - 10 ? 0.6 : 1.3 );
	return height < low + 1.4 && height > low - 12;

}
