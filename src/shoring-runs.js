import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { FT } from './box-run.js';
import { PAINT, SHEET, braceWaler, hydraulicCylinder, hydraulicShore, manholeBoxPanel, rollerStrut, sheetWall, sheetingPanel, slideRailPanel, slideRailPost, strutPipe, trenchBox, walerRun } from './shoring-models.js';

// A trench's shoring plan (trench-shoring.js), or a manhole pit's (manhole-shoring.js), built into
// shoring-models.js's Parts: every member at its size, where the plan puts it. The trench's frame maps to the frame being built in with `frame`
// ({ x( u, v ), z( u, v ), y( level ) }: trenches.js builds in its content's frame, x = u, z = -v,
// y from the item's height). What's drawn is counted for the tests.

// Each paint, as the meshes are named.
export const SHORING_NAMES = new Map( [
	[ PAINT.box, 'trench box' ], [ PAINT.boxTrim, 'trench box' ], [ PAINT.spreader, 'trench box' ],
	[ PAINT.aluminium, 'hydraulic shores' ], [ PAINT.cylinder, 'hydraulic shores' ], [ PAINT.rod, 'hydraulic shores' ],
	[ PAINT.timber, 'sheeting' ],
	[ PAINT.railPanel, 'slide rail' ], [ PAINT.railPost, 'slide rail' ],
	[ PAINT.sheet, 'sheet piles' ], [ PAINT.pile, 'sheet piles' ], [ PAINT.earth, 'sheet piles' ],
	[ PAINT.waler, 'walers' ],
	[ PAINT.strut, 'struts' ],
] );

// A manhole's meshes are named as the P panel calls its systems: a box's panels 'manhole box', a
// brace's walers, cylinders and rails 'hydraulic brace'.
export const MANHOLE_NAMES = new Map( [
	...SHORING_NAMES,
	[ PAINT.box, 'manhole box' ], [ PAINT.boxTrim, 'manhole box' ],
	[ PAINT.aluminium, 'hydraulic brace' ], [ PAINT.cylinder, 'hydraulic brace' ], [ PAINT.rod, 'hydraulic brace' ],
] );

// Builds `plan`'s members into `parts`: { system, boxes, shores, posts, panels, sheets, struts },
// how many of each (boxes: box and stacker units, as trenches.js always counted them, or a manhole
// box's panels), and a brace's walers as frames where it has them.
export function buildTrenchShoring( parts, plan, frame ) {

	const counts = { system: plan.system, boxes: 0, shores: 0, posts: 0, panels: 0, sheets: 0, struts: 0 };
	const point = ( [ u, v ], level ) => new Vector3( frame.x( u, v ), frame.y( level ), frame.z( u, v ) );
	// A level direction in the trench's frame, in the frame being built in.
	const direction = ( [ du, dv ] ) => new Vector3( frame.x( du, dv ) - frame.x( 0, 0 ), 0, frame.z( du, dv ) - frame.z( 0, 0 ) ).normalize();
	// A yaw (the way the trench's frame turns, as members have it: atan2( du, dv )) as Parts.box turns.
	const turn = yaw => {

		const along = direction( [ Math.sin( yaw ), Math.cos( yaw ) ] );
		return Math.atan2( along.x, along.z );

	};
	for ( const m of plan.members ) {

		if ( m.type === 'box' ) {

			// The box's own frame: along z, centred on its middle, standing on y0; then turned and moved.
			const one = new parts.constructor();
			let y0 = 0;
			for ( const [ k, ft ] of m.stack.entries() ) {

				trenchBox( one, { length: m.length, height: ft * FT, width: m.width, y0, spreaderAt: k === 0 ? m.spreaderAt : undefined } );
				y0 += ft * FT;
				counts.boxes ++;

			}

			const at = point( m.at, m.y0 );
			const yaw = turn( m.yaw );
			for ( const [ paint, list ] of one.lists ) for ( const geometry of list ) parts.add( paint, geometry.rotateY( yaw ).translate( at.x, at.y, at.z ) );

		} else if ( m.type === 'shore' ) {

			const at = point( m.at, 0 );
			// Parts.box's yaw turns its z along the trench.
			hydraulicShore( parts, { x: at.x, z: at.z, yaw: turn( m.yaw ), across: m.across, y0: frame.y( m.y0 ), y1: frame.y( m.y1 ), rows: m.rows.map( frame.y ) } );
			counts.shores ++;

		} else if ( m.type === 'sheeting' ) {

			sheetingPanel( parts, { a: point( m.a, 0 ), b: point( m.b, 0 ), inward: direction( m.inward ), y0: frame.y( m.y0 ), y1: frame.y( m.y1 ), thick: m.thick } );

		} else if ( m.type === 'post' ) {

			const at = point( m.at, m.y0 );
			// A pit's corner post is 0.3 m square.
			if ( m.square ) parts.box( PAINT.railPost, [ 0.3, m.y1 - m.y0, 0.3 ], [ at.x, at.y, at.z ] );
			else slideRailPost( parts, { x: at.x, z: at.z, y0: at.y, height: m.y1 - m.y0, yaw: turn( m.yaw ) } );
			counts.posts ++;

		} else if ( m.type === 'panel' ) {

			slideRailPanel( parts, { a: point( m.a, 0 ), b: point( m.b, 0 ), inward: direction( m.inward ), y0: frame.y( m.y0 ), height: m.y1 - m.y0 } );
			counts.panels ++;

		} else if ( m.type === 'strut' ) {

			const [ a, b ] = [ point( m.a, m.y ), point( m.b, m.y ) ];
			if ( m.kind === 'roller' ) rollerStrut( parts, a, b );
			else strutPipe( parts, a, b, m.radius );
			counts.struts ++;

		} else if ( m.type === 'waler' ) {

			walerRun( parts, point( m.a, m.ya ), point( m.b, m.yb ), direction( m.inward ) );

		} else if ( m.type === 'sheets' ) {

			const { line, pockets } = corrugated( m, frame );
			parts.add( PAINT.sheet, sheetWall( line, frame.y( m.y0 ), frame.y( m.y1 ), false ) );
			// Earth at the ground's level in the pockets behind the sheets, out to where the ground's
			// wall goes up behind them (shoring-ground.js), as shoring.js fills a pit's.
			parts.add( PAINT.earth, pockets );
			counts.sheets += Math.max( 1, Math.round( lineLength( m.line ) / SHEET.width ) );

		} else if ( m.type === 'corner-pile' ) {

			const at = point( m.at, m.y0 );
			parts.box( PAINT.pile, [ 0.3, m.y1 - m.y0, 0.3 ], [ at.x, at.y, at.z ] );

		} else if ( m.type === 'box-panel' ) {

			manholeBoxPanel( parts, { a: point( m.a, m.y0 ), b: point( m.b, m.y0 ), inward: direction( m.inward ), y0: frame.y( m.y0 ), height: m.height, cuts: m.cuts } );
			counts.boxes ++;

		} else if ( m.type === 'box-pin' ) {

			const at = point( m.at, m.y0 );
			parts.box( PAINT.boxTrim, [ 0.15, m.y1 - m.y0, 0.15 ], [ at.x, at.y, at.z ] );

		} else if ( m.type === 'brace-waler' ) {

			braceWaler( parts, point( m.a, m.y ), point( m.b, m.y ), direction( m.inward ) );
			counts.frames = ( counts.frames ?? 0 ) + 1;

		} else if ( m.type === 'cylinder' ) {

			hydraulicCylinder( parts, point( m.a, m.y ), point( m.b, m.y ) );

		} else if ( m.type === 'brace-rail' ) {

			const at = point( m.at, m.y0 );
			parts.box( PAINT.aluminium, [ 0.09, m.y1 - m.y0, 0.09 ], [ at.x, at.y, at.z ] );

		}

	}

	return counts;

}

// A wall of sheets (a `sheets` member): along each piece of its line ([ [ u, v ], ... ] in the
// trench's frame), sheets about 0.6 m wide, flange, web, flange, their corrugations either side of it,
// as [ x, z ] (line); and the earth at the ground's level from them back to just behind their outer
// flanges (pockets), on the member's `out` side (+1: right of the line as it runs).
function corrugated( { line, out: outward = 1, grounds = [] }, frame ) {

	const h = SHEET.depth / 2;
	const out = [];
	const positions = [];
	const back = h + 0.02;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ a, b ] = [ line[ i - 1 ], line[ i ] ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( length < 1e-6 ) continue;
		const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
		const across = [ dir[ 1 ], - dir[ 0 ] ];
		const n = Math.max( 1, Math.round( length / SHEET.width ) );
		const pitch = length / n;
		const flange = Math.min( SHEET.flange, pitch / 4 );
		const at = ( t, d ) => [ a[ 0 ] + dir[ 0 ] * t + across[ 0 ] * d, a[ 1 ] + dir[ 1 ] * t + across[ 1 ] * d ];
		const piece = [];
		for ( let k = 0; k < n; k ++ ) {

			const d = k % 2 ? h : - h;
			piece.push( [ k * pitch, d ], [ k * pitch + flange, d ], [ ( k + 1 ) * pitch - flange, - d ] );

		}

		piece.push( [ length, n % 2 ? h : - h ] );
		out.push( ...piece.map( ( [ t, d ] ) => at( t, d ) ) );
		// The pockets: from each point of the sheet back to the line behind it, at the ground there.
		const [ ga, gb ] = [ grounds[ i - 1 ] ?? 0, grounds[ i ] ?? 0 ];
		const xyz = ( t, d ) => {

			const [ u, v ] = at( t, d );
			return [ frame.x( u, v ), frame.y( ga + ( gb - ga ) * t / length ) + 0.01, frame.z( u, v ) ];

		};
		for ( let k = 1; k < piece.length; k ++ ) {

			const [ [ t0, d0 ], [ t1, d1 ] ] = [ piece[ k - 1 ], piece[ k ] ];
			const quad = [ xyz( t0, d0 ), xyz( t0, outward * back ), xyz( t1, outward * back ), xyz( t1, d1 ) ];
			for ( const [ p, q, r ] of [ [ quad[ 0 ], quad[ 1 ], quad[ 2 ] ], [ quad[ 0 ], quad[ 2 ], quad[ 3 ] ] ] ) {

				// Wound anticlockwise seen from above, so it faces up whichever way the wall runs.
				const up = ( q[ 2 ] - p[ 2 ] ) * ( r[ 0 ] - p[ 0 ] ) - ( q[ 0 ] - p[ 0 ] ) * ( r[ 2 ] - p[ 2 ] ) > 0;
				for ( const vertex of up ? [ p, q, r ] : [ p, r, q ] ) positions.push( ...vertex );

			}

		}

	}

	const pockets = new BufferGeometry();
	pockets.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	pockets.setAttribute( 'normal', new Float32BufferAttribute( Array.from( { length: positions.length / 3 }, () => [ 0, 1, 0 ] ).flat(), 3 ) );
	pockets.setAttribute( 'uv', new Float32BufferAttribute( new Float32Array( positions.length / 3 * 2 ), 2 ) );
	return { line: out.map( ( [ u, v ] ) => [ frame.x( u, v ), frame.z( u, v ) ] ), pockets };

}

function lineLength( line ) {

	let length = 0;
	for ( let i = 1; i < line.length; i ++ ) length += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
	return length;

}
