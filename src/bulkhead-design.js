// Bulkheads: a pour's face marked as a construction joint, where this pour stops and the next one
// (or the next lift) carries on. The face is formed by a bulkhead (a stop-end) rather than the
// pour's usual forms: a ply panel on 2x4 studs, a keyway (a bevelled 2x4, 38 x 89, nailed to the
// ply's inside along the joint's long way, so the next pour keys into this one) and, where they're
// given, dowels through the ply (bars cast in here, sticking out for the next pour to lap onto).
//
// params.bulkheads: [ { face, keyway, size, spacing, projection } ], face its number as the pour's
// faces are numbered (extrude-design.js extrudeFaces: round each tier's outline from its first
// point, tier by tier), keyway true unless false, and the dowels only with a size and a spacing
// (projection out of the face, m; as far into the pour). In words (the P panel): "2 keyway 15M@300
// x600; 4 no keyway", a face each, split by ; or ,.
//
// A face that's also cast against (`against`) is cast against: its bulkhead is left out, and a note
// says so. Sources: ACI 347R-14 (construction joints and their forms), CSA A23.1-19 6.3.9
// (construction joints: located and prepared as the drawings show, bonding to the next pour),
// tool defaults for the keyway (a 2x4) and the stud spacing.
//
// No scene, no DOM and no three.js: extrude-design.js, extrude.js, the MCP server and
// scripts/test-bulkheads.mjs use it.

import { BARS, barOf } from './rebar-sizes.js';

// The keyway: a 2x4 on edge, bevelled, along the joint (m).
export const KEYWAY = { width: 0.089, depth: 0.038 };
// The bulkhead's ply (19 mm) and its 2x4 studs (38 x 89 on the flat, at 400 mm).
export const BULKHEAD_PLY = 0.019;
export const BULKHEAD_STUD = { b: 0.038, d: 0.089, at: 0.4 };
// The dowels stop this far (m) from the face's edges, and stick out this far unless given.
const EDGE = 0.075;
const PROJECTION = 0.6;
const MOST = 40;

const num = ( value, least, most ) => {

	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( most, Math.max( least, n ) ) : null;

};

// The list as kept: one per face (the last given for a face wins), in face order. Never throws.
export function bulkheadsOf( value ) {

	if ( ! Array.isArray( value ) ) return [];
	const byFace = new Map();
	for ( const b of value ) {

		const face = Math.round( Number( typeof b === 'object' && b ? b.face : b ) );
		if ( ! Number.isInteger( face ) || face < 1 || face > 400 ) continue;
		const out = { face, keyway: b?.keyway !== false };
		const size = typeof b?.size === 'string' ? b.size.toUpperCase() : null;
		const spacing = num( b?.spacing >= 10 ? b.spacing / 1000 : b?.spacing, 0.1, 1 );
		if ( size && BARS[ size ] && spacing ) {

			out.size = size;
			out.spacing = Math.round( spacing * 1000 ) / 1000;
			const projection = num( b.projection >= 10 ? b.projection / 1000 : b.projection, 0.1, 3 );
			out.projection = Math.round( ( projection ?? PROJECTION ) * 1000 ) / 1000;

		}

		byFace.set( face, out );

	}

	return [ ...byFace.values() ].sort( ( a, b ) => a.face - b.face ).slice( 0, MOST );

}

// In words: "2 keyway 15M@300 x600; 4 no keyway".
export function bulkheadsText( list ) {

	return bulkheadsOf( list ).map( b => [
		b.face,
		b.keyway ? 'keyway' : 'no keyway',
		b.size ? `${ b.size }@${ Math.round( b.spacing * 1000 ) } x${ Math.round( b.projection * 1000 ) }` : '',
	].filter( Boolean ).join( ' ' ) ).join( '; ' );

}

// Words back to a list: { list, bad: [ the parts that weren't one ] }.
export function parseBulkheads( text ) {

	const list = [];
	const bad = [];
	for ( const part of String( text ?? '' ).split( /[;,]/ ).map( s => s.trim() ).filter( Boolean ) ) {

		const m = part.match( /^(?:face\s*)?(\d+)(?:\s+(no\s+keyway|keyway))?(?:\s+(#?\d+M?)\s*@\s*([\d.]+)(?:\s*x\s*([\d.]+))?)?$/i );
		if ( ! m || ( m[ 3 ] && ! BARS[ m[ 3 ].toUpperCase() ] ) ) {

			bad.push( part );
			continue;

		}

		const b = { face: Number( m[ 1 ] ), keyway: ! /^no/i.test( m[ 2 ] ?? '' ) };
		if ( m[ 3 ] ) Object.assign( b, { size: m[ 3 ].toUpperCase(), spacing: Number( m[ 4 ] ), ...m[ 5 ] ? { projection: Number( m[ 5 ] ) } : {} } );
		list.push( b );

	}

	return { list: bulkheadsOf( list ), bad };

}

// Evenly from EDGE in from each end at no more than `at` apart: their distances along.
function spread( length, at ) {

	const span = length - 2 * EDGE;
	if ( span < - 1e-9 ) return [];
	const n = Math.max( 1, Math.floor( span / at + 1e-9 ) + 1 );
	return n === 1 ? [ length / 2 ] : Array.from( { length: n }, ( _, i ) => EDGE + span * i / ( n - 1 ) );

}

// What each bulkhead is: faces (extrude-design.js extrudeFaces), against (the numbers cast against).
// { list: [ { face, n, a, b, dir, out, length, height, from, to, area, keyway: { length, along:
// 'level' | 'upright' } | null, studs, dowels: { size, spacing, projection, embed, count, length, kg,
// runs } | null } ], area, keyway (m), studs, sheets, dowels: { [ size ]: { count, kg } }, kg, flags }.
// Runs are [ [ u, y, -v ], [ u, y, -v ] ] up from the pour's bottom, as the bars' are.
export function bulkheadPlan( params, faces, against = [] ) {

	const flags = [];
	const named = against === 'all' ? faces.map( f => f.n ) : against ?? [];
	const list = [];
	const missing = [];
	const cast = [];
	for ( const b of bulkheadsOf( params.bulkheads ) ) {

		const f = faces.find( x => x.n === b.face );
		if ( ! f ) {

			missing.push( b.face );
			continue;

		}

		if ( named.includes( f.n ) ) {

			cast.push( f.n );
			continue;

		}

		const height = f.to - f.from;
		const area = f.length * height;
		// The keyway along the joint's long way, in the middle of the face.
		const keyway = b.keyway ? ( f.length >= height ? { along: 'level', length: Math.max( 0, f.length - 2 * BULKHEAD_PLY ) } : { along: 'upright', length: height } ) : null;
		const studs = Math.max( 2, Math.ceil( f.length / BULKHEAD_STUD.at - 1e-9 ) + 1 );
		let dowels = null;
		if ( b.size ) {

			const embed = b.projection;
			const runs = [];
			for ( const s of spread( f.length, b.spacing ) ) for ( const y of spread( height, b.spacing ) ) {

				const [ u, v ] = [ f.a[ 0 ] + f.dir[ 0 ] * s, f.a[ 1 ] + f.dir[ 1 ] * s ];
				const at = d => [ u + f.out[ 0 ] * d, f.from + y, - ( v + f.out[ 1 ] * d ) ];
				runs.push( [ at( - embed ), at( b.projection ) ].map( p => p.map( x => Math.round( x * 10000 ) / 10000 ) ) );

			}

			const length = embed + b.projection;
			dowels = { size: b.size, spacing: b.spacing, projection: b.projection, embed, count: runs.length, length, kg: runs.length * length * barOf( b.size ).kg, runs };

		}

		list.push( { face: b.face, n: f.n, tier: f.tier, a: f.a, b: f.b, dir: f.dir, out: f.out, length: f.length, height, from: f.from, to: f.to, area, keyway, studs, dowels } );

	}

	if ( missing.length ) flags.push( { id: 'bulkhead-face', level: 'warn', text: `No face ${ missing.join( ', ' ) } on this pour for a bulkhead: its faces are 1 to ${ faces.length }.`, source: 'tool default' } );
	if ( cast.length ) flags.push( { id: 'bulkhead-against', level: 'warn', text: `Face ${ cast.join( ', ' ) } is cast against existing work or the earth, so it has no bulkhead: take it out of one or the other.`, source: 'tool default' } );
	const area = list.reduce( ( s, b ) => s + b.area, 0 );
	const keyway = list.reduce( ( s, b ) => s + ( b.keyway?.length ?? 0 ), 0 );
	const dowels = {};
	for ( const b of list ) if ( b.dowels ) {

		const d = dowels[ b.dowels.size ] ??= { count: 0, kg: 0 };
		d.count += b.dowels.count;
		d.kg += b.dowels.kg;

	}

	const kg = Object.values( dowels ).reduce( ( s, d ) => s + d.kg, 0 );
	if ( list.length ) flags.push( { id: 'bulkhead', level: 'note', text: `Construction joint${ list.length > 1 ? 's' : '' } at face ${ list.map( b => b.n ).join( ', ' ) }: formed by a bulkhead (19 mm ply on 2x4 studs at 400)${ keyway > 0 ? `, a 2x4 keyway along ${ keyway.toFixed( 2 ) } m` : '' }${ kg > 0 ? `, dowels through it for the next pour` : '' }. Clean and roughen the joint, and wet it, before the next pour; locate joints as the drawings show.`, source: 'CSA A23.1-19 6.3.9; ACI 347R-14' } );
	const sheet = 4 * 0.3048 * 8 * 0.3048;
	return {
		list,
		area,
		keyway,
		studs: list.reduce( ( s, b ) => s + b.studs, 0 ),
		sheets: list.reduce( ( s, b ) => s + Math.ceil( b.area / sheet - 1e-9 ), 0 ),
		dowels,
		kg,
		flags,
	};

}

// The plan's line in words, or '' with none: "face 2: 1.60 m², keyway 2.10 m, 12 15M dowels".
export function bulkheadSummary( plan ) {

	if ( ! plan?.list.length ) return '';
	const dowels = Object.entries( plan.dowels ).map( ( [ size, d ] ) => `${ d.count } ${ size } dowels (${ d.kg.toFixed( 1 ) } kg)` ).join( ', ' );
	return `face ${ plan.list.map( b => b.n ).join( ', ' ) }: ${ plan.area.toFixed( 2 ) } m² of bulkhead${ plan.keyway > 0 ? `, keyway ${ plan.keyway.toFixed( 2 ) } m` : '' }${ dowels ? `, ${ dowels }` : '' }`;

}
