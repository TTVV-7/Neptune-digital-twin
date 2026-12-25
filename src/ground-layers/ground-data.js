import { drilled, laidDown, soilLayer } from './words.js';

// BC's maps of the ground, a cell at a time (worker/drive/ground.js), and what they say of one place. No page needed
// but for fetching.

export const CELL = { lon: 0.03, lat: 0.02, west: - 140, south: 48 };
export const KINDS = [ 'soil', 'wells', 'aquifers', 'flood' ];
const FOOT = 0.3048;
const R = Math.PI / 180;

export const cellOf = ( lat, lon ) => [ Math.floor( ( lon - CELL.west ) / CELL.lon ), Math.floor( ( lat - CELL.south ) / CELL.lat ) ];

// Inside BC, near enough to be worth asking about.
export function inBC( { lat, lon } ) {

	if ( ! ( lat > 48.2 && lat < 60.01 && lon > - 139.1 ) ) return false;
	if ( lat < 49 && lon > - 123.25 ) return false;
	return lon < ( lat < 53.8 ? - 114.05 - ( lat - 49 ) * 5.95 / 4.8 : - 120 );

}

const metres = ( a, b ) => Math.hypot( ( b.lon - a.lon ) * 111320 * Math.cos( a.lat * R ), ( b.lat - a.lat ) * 111195 );

export class GroundData {

	constructor( { fetcher = ( ...ask ) => fetch( ...ask ), base = '/' } = {} ) {

		this.fetcher = fetcher;
		this.base = base;
		this.cells = new Map(); // `${ kind } ${ i }_${ j }` -> what's there, or null while it's asked for
		this.failed = new Map(); // the same -> when
		this.soils = null;
		this.version = 0; // goes up as more is known

	}

	// Ask for what's within `reach` m of a place; what's here already isn't asked for again.
	near( { lat, lon }, reach ) {

		if ( this.soils === null ) {

			this.soils = {};
			this.fetcher( `${ this.base }ground/soils.json` ).then( res => res.ok ? res.json() : Promise.reject( new Error( String( res.status ) ) ) )
				.then( soils => { this.soils = soils; this.version ++; }, error => { console.warn( 'Ground: no soil table', error ); setTimeout( () => { this.soils = null; }, 20000 ); } );

		}

		const up = reach / 111195, across = reach / ( 111320 * Math.cos( lat * R ) );
		const [ a, b ] = cellOf( lat - up, lon - across ), [ c, d ] = cellOf( lat + up, lon + across );
		for ( let i = a; i <= c; i ++ ) for ( let j = b; j <= d; j ++ ) for ( const kind of KINDS ) this.load( kind, i, j );

	}

	load( kind, i, j ) {

		const key = `${ kind } ${ i }_${ j }`;
		if ( this.cells.has( key ) || Date.now() - ( this.failed.get( key ) ?? 0 ) < 20000 ) return;
		this.cells.set( key, null );
		this.fetcher( `/api/ground?layer=${ kind }&cell=${ i }_${ j }` ).then( res => res.ok ? res.json() : Promise.reject( new Error( String( res.status ) ) ) ).then( found => {

			this.cells.set( key, kind === 'wells' ? wellsOf( found ) : areasOf( found ) );
			this.failed.delete( key );
			this.version ++;

		} ).catch( error => {

			console.warn( 'Ground:', key, error?.message ?? error );
			this.cells.delete( key );
			this.failed.set( key, Date.now() );
			this.version ++;

		} );

	}

	at( kind, { lat, lon } ) {

		return this.cells.get( `${ kind } ${ cellOf( lat, lon ).join( '_' ) }` );

	}

	// 'known', 'asking' or 'failed'.
	state( kind, place ) {

		return this.at( kind, place ) ? 'known' : this.failed.has( `${ kind } ${ cellOf( place.lat, place.lon ).join( '_' ) }` ) ? 'failed' : 'asking';

	}

	areas( kind, place ) {

		return ( this.at( kind, place ) ?? [] ).filter( area => inside( area, place.lon, place.lat ) );

	}

	// Every area of a kind loaded so far, each once.
	all( kind ) {

		const found = new Map();
		for ( const [ key, areas ] of this.cells ) if ( areas && key.startsWith( `${ kind } ` ) ) for ( const area of areas ) if ( ! found.has( area.id ) ) found.set( area.id, area );
		return [ ...found.values() ];

	}

	// The well logs within `most` m of a place, nearest first: [ { ...well, away } ].
	wells( place, most = Infinity ) {

		return this.all( 'wells' ).map( well => ( { ...well, away: metres( place, well ) } ) ).filter( well => well.away <= most ).sort( ( a, b ) => a.away - b.away );

	}

	// The soils of the survey's area at a place, the most of it first: { parts: [ { name, percent, stuff, ... } ], survey }, or null.
	soil( place ) {

		const area = this.areas( 'soil', place )[ 0 ];
		return area ? this.soilIn( area ) : null;

	}

	soilIn( area ) {

		// (Kept, once the table it's looked up in is here.)
		if ( area.soils !== this.soils ) [ area.soils, area.soil ] = [ this.soils, soilOf( area.tells, this.soils ?? {} ) ];
		return area.soil;

	}

}

// ---------- what the maps answer ----------

export function areasOf( { features = [] } ) {

	return features.filter( f => /Polygon$/.test( f.geometry?.type ?? '' ) ).map( f => {

		const shapes = f.geometry.type === 'Polygon' ? [ f.geometry.coordinates ] : f.geometry.coordinates;
		// (The server's own names for them change from one answer to the next.)
		return { id: f.properties.SIFT_ID ?? f.properties.AQUIFER_ID ?? f.properties.FLOODPLAINS_BC_AREA_ID ?? f.id, tells: f.properties, shapes: shapes.map( rings => ( { rings, box: boxOf( rings[ 0 ] ) } ) ) };

	} );

}

function boxOf( ring ) {

	const box = [ Infinity, Infinity, - Infinity, - Infinity ];
	for ( const [ x, y ] of ring ) {

		box[ 0 ] = Math.min( box[ 0 ], x );
		box[ 1 ] = Math.min( box[ 1 ], y );
		box[ 2 ] = Math.max( box[ 2 ], x );
		box[ 3 ] = Math.max( box[ 3 ], y );

	}

	return box;

}

export function inside( { shapes }, x, y ) {

	return shapes.some( ( { rings, box } ) => x >= box[ 0 ] && x <= box[ 2 ] && y >= box[ 1 ] && y <= box[ 3 ] && rings.reduce( ( within, ring ) => {

		for ( let k = 0, l = ring.length - 1; k < ring.length; l = k ++ ) {

			const [ ax, ay ] = ring[ k ], [ bx, by ] = ring[ l ];
			if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) within = ! within;

		}

		return within;

	}, false ) );

}

const said = v => { const text = String( v ?? '' ).trim(); return /^(unspecified|none|n\/a|-|)$/i.test( text ) ? '' : text; };
const feet = v => v === null || v === undefined || v === '' || ! Number.isFinite( Number( v ) ) ? null : Number( v ) * FOOT;

// A point for each layer of each well, gathered into wells: { id, lat, lon, deep, water, rock, url, layers: [ { top, bottom, text, stuff } ] }, metres down.
export function wellsOf( { features = [] } ) {

	const wells = new Map();
	for ( const { geometry, properties: p } of features ) {

		if ( geometry?.type !== 'Point' ) continue;
		const id = p.WELL_TAG_NUMBER, top = feet( p.LITHOLOGY_FROM ), bottom = feet( p.LITHOLOGY_TO );
		let well = wells.get( id );
		if ( ! well ) wells.set( id, well = { id, lon: geometry.coordinates[ 0 ], lat: geometry.coordinates[ 1 ], deep: feet( p.FINISHED_WELL_DEPTH ), water: feet( p.STATIC_WATER_LEVEL ), rock: feet( p.BEDROCK_DEPTH ), url: p.WELL_DETAILS_URL, layers: [] } );
		const raw = said( p.LITHOLOGY_RAW_DATA ) || said( p.LITHOLOGY_OBSERVATION );
		const text = raw || [ p.LITHOLOGY_COLOUR, p.LITHOLOGY_HARDNESS, p.LITHOLOGY_DESCRIPTION, p.LITHOLOGY_MATERIAL ].map( said ).filter( Boolean ).join( ' ' );
		if ( top === null || bottom === null || bottom <= top || ! text ) continue;
		// ("-?-": they didn't know either.)
		well.layers.push( { top, bottom, text: /[a-z]/i.test( text ) ? tidy( text ) : 'Not said', stuff: drilled( said( p.LITHOLOGY_MATERIAL ) && drilled( raw ) === 'unknown' ? p.LITHOLOGY_MATERIAL : text ) } );

	}

	for ( const well of wells.values() ) well.layers.sort( ( a, b ) => a.top - b.top || a.bottom - b.bottom );
	return [ ...wells.values() ].filter( well => well.layers.some( layer => layer.stuff !== 'unknown' ) );

}

const tidy = text => { const t = text.replace( /\s+/g, ' ' ); return ( t === t.toUpperCase() ? t.toLowerCase() : t ).replace( /^./, c => c.toUpperCase() ); };

// ---------- a soil area ----------

// (The survey's own symbols come with blanks, or without the last letter, for the table's.)
export function soilRow( symbol, soils ) {

	const s = String( symbol ?? '' ).trim();
	if ( ! s ) return null;
	const like = s.replace( /[\s~]/g, '~' );
	return soils[ s ] ?? soils[ like ] ?? soils[ `${ like.slice( 0, 5 ).padEnd( 10, '~' ) }N` ] ?? soils[ `${ like.slice( 0, 5 ).padEnd( 10, '~' ) }A` ] ?? null;

}

const UNMAPPED = { 'unclassified urban': 'built over, so not surveyed', 'open water': 'open water', 'not mapped': 'not surveyed here', 'unclassified': 'not surveyed here' };

export function soilOf( tells, soils ) {

	const parts = [];
	for ( const n of [ 1, 2, 3 ] ) {

		const name = said( tells[ `SOILNAME_${ n }` ] );
		if ( ! name ) continue;
		const row = soilRow( tells[ `SOILSYM_${ n }` ], soils );
		const layers = ( row?.[ 7 ] ?? [] ).map( layer => { const [ text, stuff ] = soilLayer( layer ); return { top: layer[ 0 ] / 100, bottom: layer[ 1 ] / 100, text, stuff, sinks: layer[ 9 ] }; } );
		const laid = tells[ `MDEP_${ n }` ] || row?.[ 5 ];
		parts.push( {
			name: row?.[ 0 ] ?? tidy( name.toUpperCase() ), percent: Number( tells[ `PERCENT_${ n }` ] ) || null, kind: row?.[ 1 ] ?? '',
			drain: tells[ `DRAIN_${ n }` ] || row?.[ 2 ], laid, water: row?.[ 3 ], stops: row?.[ 4 ], layers,
			stuff: mostly( layers, laid, tells[ `TEXTURE_${ n }` ] ),
		} );

	}

	if ( ! parts.length ) return null;
	// (Not soils: what the surveyors wrote where they mapped none.)
	const none = parts.length === 1 && Object.entries( UNMAPPED ).find( ( [ word ] ) => parts[ 0 ].name.toLowerCase().includes( word ) )?.[ 1 ];
	if ( none ) return { parts: [], none, survey: said( tells.PROJ_NAME ) };
	parts.sort( ( a, b ) => ( b.percent ?? 0 ) - ( a.percent ?? 0 ) );
	return { parts, survey: said( tells.PROJ_NAME ) };

}

// What a soil is painted as: most of its depth, but as peat if it's laid down as that.
function mostly( layers, laid, texture ) {

	if ( /peat|organic/.test( laidDown( laid ) ?? '' ) ) return 'organic';
	if ( laidDown( laid ) === 'glacial till' ) return 'till';
	const deep = {};
	for ( const { top, bottom, stuff } of layers ) if ( stuff !== 'unknown' ) deep[ stuff ] = ( deep[ stuff ] ?? 0 ) + bottom - top;
	return Object.entries( deep ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] )[ 0 ]?.[ 0 ] ?? soilLayer( [ 0, 1, '', texture, 0, 0, 0, 0, 0 ] )[ 1 ];

}

// ---------- everything under one place ----------

// The nearest well that tells of more than the soil survey does, or just the nearest.
export function wellFor( wells, soil ) {

	const down = ( soil?.parts[ 0 ]?.layers.at( - 1 )?.bottom ?? 0 ) + 1;
	return wells.find( well => well.layers.some( layer => layer.bottom > down && layer.stuff !== 'unknown' ) ) ?? wells[ 0 ] ?? null;

}

// The surveyed soil, the nearest log below it, the mains near and the water, as one column from the top down:
// [ { top, bottom, text, stuff, from: 'soil' | 'well' } or { at, text, mark: 'pipe' | 'water', colour } ].
export function coreOf( { soil, well, pipes = [], most = 60 } ) {

	const layers = [];
	for ( const layer of soil?.parts[ 0 ]?.layers ?? [] ) {

		// (A soil's thin leaves are said with the next.)
		const last = layers.at( - 1 );
		if ( last && last.text === layer.text ) last.bottom = layer.bottom;
		else layers.push( { ...layer, from: 'soil' } );

	}

	const down = layers.at( - 1 )?.bottom ?? 0;
	for ( const layer of well?.layers ?? [] ) if ( layer.bottom > down + 0.05 && layer.top < most ) layers.push( { ...layer, top: Math.max( down, layer.top ), from: 'well' } );
	const marks = pipes.map( pipe => ( { ...pipe, mark: 'pipe' } ) );
	if ( well?.water > 0 && well.water < most ) marks.push( { at: well.water, text: `Water stood here in well ${ well.id }`, mark: 'water' } );
	return [ ...layers, ...marks ].sort( ( a, b ) => ( a.at ?? a.top ) - ( b.at ?? b.top ) || ( a.mark ? 1 : - 1 ) );

}
