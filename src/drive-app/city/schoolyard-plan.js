// What's round the back of a school: a tarmac court painted with games, with hoops; in North America and Australia a row of portable
// classrooms too. Where on the school's own ground each goes, clear of its buildings, fields and drives. schoolyard.js draws them.
// Plain sums, tested in node (scripts/test-city-schoolyard.mjs).
import { inside } from './services-plan.js';

// Across, back from the front edge (m), and how far apart its heights are kept.
export const COURT = { w: 28, d: 16 }, HUT = { w: 11, d: 7.4, gap: 2.6 }, STEP = 4;
const OLDER = /\b(secondary|high|senior|college|collegiate|university|academy|lyc[eé]e|gymnasium|instituto|adult|driving|dance|music|language)\b/i;
const areaOf = r => Math.abs( r.reduce( ( t, a, i ) => { const b = r[ ( i + 1 ) % r.length ]; return t + a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }, 0 ) / 2 );

/**
 * @param list planServices'; grounds the campuses: [ { ring } ] (m)
 * @param free( x, y ) whether it's open ground: no building, road, field, playground, car park or water; lie( x, y ) the ground's height
 * @returns [ { kind: 'court' or 'huts', at: its middle, out: which way it faces, w, d, many, ground: heights across then back, seed, older } ]
 */
export function planYards( list, grounds, { free = () => true, lie = () => 0, half = Infinity } = {} ) {

	const yards = [];
	for ( const one of list ) {

		if ( one.kind !== 'school' ) continue;
		const { at: [ x, y ], out: [ ox, oy ], seed, style, name } = one, behind = [ x - ox * 6, y - oy * 6 ];
		const ring = grounds.filter( g => inside( g.ring, ...behind ) || inside( g.ring, x, y ) ).map( g => g.ring ).sort( ( a, b ) => areaOf( a ) - areaOf( b ) )[ 0 ];
		if ( ! ring ) continue;
		const older = OLDER.test( name ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), had = [];
		const fits = ( cx, cy, [ ux, uy ], w, d, tilt ) => {

			// (Its own ground, and a step beyond its edge, all clear.)
			const spot = ( u, v ) => [ cx - uy * u + ux * v, cy + ux * u + uy * v ], nu = Math.ceil( ( w + 2 ) / 2.6 ), nv = Math.ceil( ( d + 2 ) / 2.6 );
			for ( const [ k, l ] of [ [ 0, 0 ], [ nu, 0 ], [ 0, nv ], [ nu, nv ] ] ) if ( ! inside( ring, ...spot( ( k / nu - 0.5 ) * w, ( l / nv - 0.5 ) * d ) ) ) return false;
			for ( let k = 0; k <= nu; k ++ ) for ( let l = 0; l <= nv; l ++ ) { const q = spot( ( k / nu - 0.5 ) * ( w + 2 ), ( l / nv - 0.5 ) * ( d + 2 ) ); if ( ! free( ...q ) || had.some( other => Math.hypot( other.at[ 0 ] - q[ 0 ], other.at[ 1 ] - q[ 1 ] ) < Math.hypot( other.w, other.d ) / 2 + 1 ) ) return false; }
			const hs = [ - 0.5, 0, 0.5 ].flatMap( u => [ - 0.5, 0, 0.5 ].map( v => lie( ...spot( u * w, v * d ) ) ) );
			return Math.max( ...hs ) - Math.min( ...hs ) < tilt;

		};
		const put = ( kind, w, d, tilt, more ) => {

			// By the school, sooner behind it than before it, its long side along the walls where that fits.
			let best = null;
			for ( let cx = Math.max( Math.min( ...xs ), x - 110 ); cx <= Math.min( Math.max( ...xs ), x + 110 ); cx += 4 ) for ( let cy = Math.max( Math.min( ...ys ), y - 110 ); cy <= Math.min( Math.max( ...ys ), y + 110 ); cy += 4 ) {

				if ( Math.max( Math.abs( cx ), Math.abs( cy ) ) > half - w || ! inside( ring, cx, cy ) || ! free( cx, cy ) ) continue;
				const dx = cx - x, dy = cy - y, back = - ( dx * ox + dy * oy ), far = Math.hypot( dx, dy );
				// (Never before the front door.)
				if ( back < 4 && Math.abs( dx * oy - dy * ox ) < 16 + w / 2 ) continue;
				for ( const turned of [ 0, 1 ] ) {

					const score = - far + Math.min( 30, back ) * 0.9 - turned * 5 - ( back < 8 ? 50 : 0 );
					if ( best && score <= best.score ) continue;
					const out = turned ? [ - oy, ox ] : [ ox, oy ];
					if ( fits( cx, cy, out, w, d, tilt ) ) best = { score, at: [ cx, cy ], out };

				}

			}
			if ( ! best ) return false;
			const { at, out: [ ux, uy ] } = best, ground = [];
			for ( let v = - d / 2; v <= d / 2 + 0.01; v += STEP ) for ( let u = - w / 2; u <= w / 2 + 0.01; u += STEP ) ground.push( Math.round( lie( at[ 0 ] - uy * u + ux * v, at[ 1 ] + ux * u + uy * v ) * 100 ) / 100 );
			const made = { kind, at, out: [ ux, uy ], w, d, ground, seed, older, ...more };
			yards.push( made ); had.push( made );
			return true;

		};
		if ( ! put( 'court', COURT.w, COURT.d, 1.1 ) ) put( 'court', 16, 12, 0.9 );
		// (Full schools have them: one in two or so, more at the bigger.)
		if ( /^(canada|usa)$/.test( style ) && ( seed >>> 5 ) % 5 < 3 ) for ( let many = 1 + ( seed >>> 9 ) % 4; many > 0; many -- ) if ( put( 'huts', Math.ceil( ( many * ( HUT.w + HUT.gap ) ) / STEP ) * STEP, 12, 1.3, { many } ) ) break;

	}
	return yards;

}

/** The ground they stand on, as services-plan.js's aprons: rings in decimetres. */
export const yardRings = yards => yards.map( ( { at: [ x, y ], out: [ ux, uy ], w, d } ) => [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].flatMap( ( [ a, b ] ) => { const u = a * ( w / 2 + 0.6 ), v = b * ( d / 2 + 0.6 ); return [ Math.round( ( x - uy * u + ux * v ) * 10 ), Math.round( ( y + ux * u + uy * v ) * 10 ) ]; } ) );
