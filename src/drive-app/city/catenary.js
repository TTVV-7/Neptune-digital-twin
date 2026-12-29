// The wires over streetcar tracks and electric railways, drawn with their masts, arms and frames (catenary-plan.js says where).
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { FRAME, SPAN } from './catenary-plan.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = TOUCH ? 200 : 380, WIRES = TOUCH ? 130 : 260, CELL = 200;
// How high the wire the cars draw from hangs, what carries it on a railway, and the masts.
export const HIGH = { tram: 5.2, rail: 5.95 };
const CARRIER = 7.2, MAST = { tram: 7, rail: 8.2 };
const GREY = 0x7f8a85, DARK = 0x4b5355, CLAY = 0x7a4636;
let models = null;

// Masts stand on y = 0; what reaches out is a metre long along z, from the mast.
function kit() {

	if ( models ) return models;
	// (A thin bar from a to b, three-sided: a mast has forty of them.)
	const bar = ( a, b, r ) => {

		const way = new Vector3( ...b.map( ( v, i ) => v - a[ i ] ) ), long = way.length();
		return part( new CylinderGeometry( r, r, long, 3, 1, true ).rotateX( Math.acos( way.y / long ) ).rotateY( Math.atan2( way.x, way.z ) ), GREY, ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, ( a[ 2 ] + b[ 2 ] ) / 2 );

	};
	const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], top = MAST.rail, wide = y => 0.27 - 0.13 * y / top, at = ( [ x, z ], y ) => [ x * wide( y ), y, z * wide( y ) ];
	const lattice = [ ...corners.map( c => bar( at( c, 0 ), at( c, top ), 0.045 ) ), ...corners.flatMap( ( c, k ) => Array.from( { length: 11 }, ( _, i ) => { const d = corners[ ( k + 1 ) % 4 ], y = 0.35 + i * 0.7; return bar( at( i % 2 ? c : d, y ), at( i % 2 ? d : c, y + 0.7 ), 0.022 ); } ) ), box( 0.3, 0.05, 0.3, GREY, 0, top - 0.03, 0 ) ];
	return models = {
		tramMast: mergeGeometries( [ part( new CylinderGeometry( 0.085, 0.13, MAST.tram, 8 ), DARK, 0, MAST.tram / 2, 0 ), drum( 0.17, 0.35, DARK, 0, 0, 0, 8 ), drum( 0.1, 0.05, DARK, 0, MAST.tram, 0, 8 ) ] ),
		// (A tapering lattice of steel angles on a concrete foot: Uhlerborn and Bodenheim, on the lines by Mainz.)
		railMast: mergeGeometries( [ ...lattice, box( 0.8, 0.22, 0.8, 0xa9a59b, 0, 0, 0 ) ] ),
		arm: box( 0.06, 0.06, 1, DARK, 0, - 0.03, 0.5 ),
		// (An insulator at the mast's end of a railway's.)
		tube: mergeGeometries( [ box( 0.055, 0.055, 1, GREY, 0, - 0.0275, 0.5 ), box( 0.13, 0.13, 0.12, CLAY, 0, - 0.065, 0.12 ) ] ),
		// (Two rails with a lattice between, seen side on.)
		beam: mergeGeometries( [ box( 0.08, 0.07, 1, GREY, 0, 0, 0.5 ), box( 0.08, 0.07, 1, GREY, 0, 0.5, 0.5 ), ...Array.from( { length: 11 }, ( _, i ) => box( 0.05, 0.5, 0.005, GREY, 0, 0.03, i / 10 ) ) ] ),
		drop: mergeGeometries( [ box( 0.05, 0.9, 0.05, GREY, 0, 0, 0 ), box( 0.12, 0.2, 0.12, CLAY, 0, - 0.12, 0 ) ] ),
	};

}

/** @param plan catenary-plan.js's; at( e, n ) the ground's height; laid( e, n ) whether asphalt's laid there, for no mast to stand in (a corner's, a strip's between two streets) */
export function buildCatenary( { supports, wires }, at, laid = () => false ) {

	const group = new Group(), cells = [], material = paintedMaterial(), parts = kit(), copies = Object.fromEntries( Object.keys( parts ).map( name => [ name, new Copies( parts[ name ], material, 60 ) ] ) ), lines = new Map();
	group.name = 'overhead wires';
	copies.tramMast.smash = copies.railMast.smash = 'overheadMast';
	const line = ( a, b ) => {

		const key = `${ Math.floor( ( a[ 0 ] + b[ 0 ] ) / 2 / CELL ) },${ Math.floor( ( a[ 2 ] + b[ 2 ] ) / 2 / CELL ) }`;
		if ( ! lines.has( key ) ) lines.set( key, [] );
		lines.get( key ).push( - a[ 0 ], a[ 1 ], a[ 2 ], - b[ 0 ], b[ 1 ], b[ 2 ] );

	};
	for ( let i = 0; i < supports.length; i += 9 ) {

		const x = supports[ i + 1 ] / 10, y = supports[ i + 2 ] / 10, turn = supports[ i + 3 ] / 100, [ left, right, lo, hi ] = [ 4, 5, 6, 7 ].map( k => supports[ i + k ] / 10 ), flags = supports[ i + 8 ], rail = flags & 1;
		// (Across the tracks, to the right.)
		const ux = Math.cos( turn ), uy = - Math.sin( turn ), spot = s => [ x + ux * s, y + uy * s ], z = at( x, y ), across = turn + Math.PI / 2, kind = rail ? 'rail' : 'tram', mast = rail ? 'railMast' : 'tramMast';
		const put = ( name, s, up, way, long = 1, pitch = 0 ) => copies[ name ].add( ...( ( [ e, n ] ) => [ e, up, n ] )( spot( s ) ), way, pitch, 1, 1, long, 0xffffff );
		const point = ( s, up ) => { const [ e, n ] = spot( s ); return [ e, up, n ]; }, foot = s => at( ...spot( s ) );
		if ( ! rail && ( ! ( flags & 2 ) && laid( ...spot( left ) ) || ! ( flags & 4 ) && laid( ...spot( right ) ) ) ) continue;
		if ( supports[ i ] === FRAME ) {

			for ( const s of [ left, right ] ) put( mast, s, foot( s ), across );
			put( 'beam', left, z + CARRIER + 0.35, across, right - left );
			for ( let s = lo; s <= hi + 0.1; s += Math.max( 3.6, ( hi - lo ) / Math.max( 1, Math.round( ( hi - lo ) / 4.5 ) ) ) ) put( 'drop', s, z + CARRIER - 0.5, across );

		} else if ( supports[ i ] === SPAN ) {

			const level = z + HIGH.tram + 0.12, ends = [ [ left, flags & 2, lo - 0.7 ], [ right, flags & 4, hi + 0.7 ] ];
			for ( const [ s, wall, to ] of ends ) { if ( ! wall ) put( mast, s, foot( s ), across ); line( point( s, wall ? z + 7.4 : foot( s ) + MAST.tram - 0.25 ), point( to, level ) ); }
			line( point( lo - 0.7, level ), point( hi + 0.7, level ) );

		} else {

			const sign = left < lo ? 1 : - 1, far = sign > 0 ? hi : lo, reach = Math.abs( far - left ) + 0.5, way = sign > 0 ? across : across + Math.PI, up = foot( left );
			put( mast, left, up, across );
			if ( rail ) {

				// (Two tubes to a point over the track: one level, one rising to it from under.)
				const rise = Math.atan2( CARRIER - 6.3, reach );
				put( 'tube', left, z + CARRIER + 0.12, way, reach );
				put( 'tube', left, z + 6.3, way, reach / Math.cos( rise ), rise );

			} else { put( 'arm', left, z + HIGH.tram + 0.32, way, reach ); line( point( left, up + MAST.tram - 0.1 ), point( left + sign * reach * 0.7, z + HIGH.tram + 0.32 ) ); }

		}

	}
	// The wires along each track: a railway's hangs from another over it.
	for ( const kind in wires ) for ( const flat of wires[ kind ] ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		const a = [ flat[ i ] / 10, flat[ i + 1 ] / 10 ], b = [ flat[ i + 2 ] / 10, flat[ i + 3 ] / 10 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), n = Math.max( 1, Math.ceil( long / 24 ) );
		let last = null;
		for ( let k = 0; k <= n; k ++ ) {

			const e = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, m = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n, z = at( e, m ), next = [ e, z + HIGH[ kind ], m ];
			if ( last ) line( last, next );
			if ( kind === 'rail' ) { const over = [ e, z + CARRIER, m ]; if ( last ) { line( [ last[ 0 ], last[ 1 ] + CARRIER - HIGH.rail, last[ 2 ] ], over ); if ( long / n > 6 ) line( next, over ); } }
			last = next;

		}

	}
	for ( const list of Object.values( copies ) ) list.build( group, cells, ! TOUCH, FAR );
	const thin = new LineBasicMaterial( { color: 0x1a1d20, transparent: true, opacity: 0.8 } );
	for ( const [ key, list ] of lines ) {

		const geometry = new BufferGeometry(), [ cx, cy ] = key.split( ',' ).map( Number );
		geometry.setAttribute( 'position', new Float32BufferAttribute( list, 3 ) );
		const mesh = new LineSegments( geometry, thin );
		mesh.name = 'overhead wire';
		group.add( mesh );
		cells.push( { mesh, range: WIRES, half: CELL * 0.7, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } );

	}
	return { group, count: supports.length / 9, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
