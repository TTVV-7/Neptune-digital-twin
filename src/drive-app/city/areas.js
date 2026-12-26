import { archiveOf, layersOf, release, steadily } from './archive.js';
import { NAMES_ZOOM, STEP, STREETS_ZOOM, TILES, areaOf, createWhole, latOf, lonOf, outlinesFor, readNames, readStreets, tileX, tileY } from './area-rules.js';
import { gridAt } from './uncover-rules.js';

// The areas City Drive's streets are in (area-rules.js), read from the open map as they're come to: the
// names a place needs, 20 to 200 KB, and for the area being driven its streets, all of them, not only
// those of the squares that are built, so that its percent is the area's own. Kept while the page is.

const DEGREE = 111195;
const STREETS = 'https://tiles.openfreemap.org/planet';
// Areas' streets held at once: the one you're in and the last few (a phone's memory is short).
const HELD = 6;

export function createAreas( { fetcher = fetch, read = null } = {} ) {

	let streets = null;
	const tiles = new Map(), ready = new Map(), round = new Map(), known = new Map(), wholes = new Map();

	// A tile's layers, or none where the map has nothing.
	read ??= async ( theme, z, x, y ) => {

		if ( theme === 'streets' ) {

			streets ??= fetcher( STREETS ).then( res => res.json() ).then( json => json.tiles[ 0 ] );
			streets.catch( () => { streets = null; } );
			const res = await fetcher( ( await streets ).replace( '{z}', z ).replace( '{x}', x ).replace( '{y}', y ), { signal: AbortSignal.timeout( 25000 ) } );
			if ( ! res.ok && res.status !== 404 ) throw new Error( `streets ${ res.status }` );
			const bytes = res.ok ? await res.arrayBuffer() : null;
			return bytes?.byteLength ? layersOf( bytes ) : {};

		}

		const version = await release( fetcher );
		const tile = await steadily( () => archiveOf( version, theme ).getZxy( z, x, y ) );
		return tile?.data ? layersOf( tile.data ) : {};

	};

	function namesOf( x, y ) {

		const key = `${ x }/${ y }`;
		if ( ! tiles.has( key ) ) tiles.set( key, read( 'divisions', NAMES_ZOOM, x, y ).then( layers => { const names = readNames( layers, NAMES_ZOOM, x, y ); ready.set( key, names ); return names; } ).catch( err => { tiles.delete( key ); throw err; } ) );
		return tiles.get( key );

	}

	// What there is to know at a tile's spots: the middles in it and in the eight round it, and its own outlines.
	function namesRound( X, Y ) {

		const key = `${ X }/${ Y }`;
		let names = round.get( key );
		if ( names ) return names;
		const spots = new Map();
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) {

			const one = ready.get( `${ X + i }/${ Y + j }` );
			if ( ! one ) return null;
			// (One on an edge is in both tiles.)
			for ( const spot of one.spots ) spots.set( spot.id, spot );

		}

		const own = ready.get( key );
		names = { spots: [ ...spots.values() ], shapes: outlinesFor( own.shapes, [ ...spots.values() ] ) };
		own.shapes = null;
		round.set( key, names );
		return names;

	}

	const spot = ( lat, lon ) => ( { lat: ( Math.floor( lat / STEP ) + 0.5 ) * STEP, lon: ( Math.floor( lon / STEP ) + 0.5 ) * STEP } );

	// The area a spot's in, or null: no name there, or not read yet (near).
	function at( lat, lon ) {

		const key = Math.floor( lat / STEP ) * 1e6 + Math.floor( lon / STEP );
		if ( known.has( key ) ) return known.get( key );
		const here = spot( lat, lon ), X = Math.floor( tileX( here.lon, NAMES_ZOOM ) ), Y = Math.floor( tileY( here.lat, NAMES_ZOOM ) );
		const names = namesRound( X, Y );
		if ( ! names ) return null;
		const area = areaOf( here, names );
		known.set( key, area );
		return area;

	}

	// Every name within `reach` m of a spot, read.
	async function near( lat, lon, reach = 0 ) {

		const dy = reach / DEGREE, dx = dy / Math.cos( lat * Math.PI / 180 ), asked = [];
		for ( let x = Math.floor( tileX( lon - dx, NAMES_ZOOM ) ) - 1; x <= Math.floor( tileX( lon + dx, NAMES_ZOOM ) ) + 1; x ++ )
			for ( let y = Math.floor( tileY( lat + dy, NAMES_ZOOM ) ) - 1; y <= Math.floor( tileY( lat - dy, NAMES_ZOOM ) ) + 1; y ++ ) asked.push( namesOf( x, y ) );
		await Promise.all( asked );

	}

	// All of an area's streets, from a spot in it outward: createWhole's, or null when it's too big to be
	// finished. lit: uncover-rules.js's createLit.
	async function gather( area, lat, lon, lit ) {

		const whole = createWhole( { id: area.id, gridOf: gridAt, isLit: lit.hasAt } );
		const z = STREETS_ZOOM, first = [ Math.floor( tileX( lon, z ) ), Math.floor( tileY( lat, z ) ) ], asked = new Set( [ first.join() ] );
		let row = [ first ], read_ = 0;
		while ( row.length ) {

			if ( ( read_ += row.length ) > TILES ) return null;
			const next = [];
			row.sort( ( a, b ) => a[ 0 ] - b[ 0 ] || a[ 1 ] - b[ 1 ] );
			const got = await Promise.all( row.map( ( [ x, y ] ) => read( 'streets', z, x, y ) ) );
			for ( const [ i, [ x, y ] ] of row.entries() ) {

				await near( latOf( y + 0.5, z ), lonOf( x + 0.5, z ) );
				const ours = whole.add( readStreets( got[ i ], z, x, y ), ( la, lo ) => at( la, lo )?.id, ( la, lo ) => Math.floor( tileX( lo, z ) ) === x && Math.floor( tileY( la, z ) ) === y );
				// (A breath between tiles: there's driving going on.)
				await new Promise( done => setTimeout( done, 0 ) );
				if ( ours ) for ( const [ dx, dy ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

					const key = [ x + dx, y + dy ].join();
					if ( ! asked.has( key ) ) { asked.add( key ); next.push( [ x + dx, y + dy ] ); }

				}

			}

			row = next;

		}

		return whole;

	}

	return {
		at, near,
		// Whether the names at a spot are read (at() is null there with no name too).
		knows( lat, lon ) {

			const X = Math.floor( tileX( lon, NAMES_ZOOM ) ), Y = Math.floor( tileY( lat, NAMES_ZOOM ) );
			return !! namesRound( X, Y );

		},
		// The areas whose streets are read: [ { area, whole } ].
		get held() { return [ ...wholes.values() ].filter( one => one.whole ); },
		// An area's streets, read if they weren't asked for before, from a spot in it: { area, whole: createWhole's
		// once they're read, or null, big: it's too big for that }. With no spot, only if they were: or null.
		whole( area, lat = null, lon = null, lit = null ) {

			let one = wholes.get( area.id );
			if ( ! one && lit ) {

				wholes.set( area.id, one = { area, whole: null, big: false } );
				const recent = [];
				one.recent = recent;
				gather( area, lat, lon, lit ).then( whole => {

					one.big = ! whole;
					// (What was lit while it was read.)
					for ( const cell of recent ) whole?.light( cell );
					one.recent = null;
					one.whole = whole;

				} ).catch( err => {

					console.info( 'City Drive: no streets of', area.name, err?.message ?? err );
					setTimeout( () => wholes.delete( area.id ), 60000 );

				} );
				for ( const id of wholes.keys() ) if ( wholes.size > HELD && id !== area.id ) wholes.delete( id );

			}

			return one ?? null;

		},
		// Cells lit: { y, x, way }.
		light( cells ) {

			for ( const { whole, recent } of wholes.values() ) if ( recent ) recent.push( ...cells ); else for ( const cell of cells ) whole?.light( cell );

		},
	};

}
