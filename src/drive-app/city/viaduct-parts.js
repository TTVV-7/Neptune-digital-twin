// The raised roadways of viaducts.js: a ramp between walls of granite, flat steel arches springing from granite piers, an iron
// railing with a lamp over each pier, and the café shut in under two of the arches with its name along it (Pershing Square).
// Measures (m) and colours are from photos (docs/world-drive.md).
import { Group, Vector3 } from 'three';
import { Parts, bars, barred, railing, steelPaint, words } from './bridge-parts.js';

const GRANITE = [ 0xaaa192, 0xa49b8c, 0xafa697, 0xa0978a ], CAP = 0xb9b0a1, STEEL = 0x64776a, SHADE = 0x51645a, DARK = 0x2c4438, GLASS = 0xc9c39a, GLOW = 0xe2d5a2, WHITE = 0xf3efe2, IRON = 0x33443b;
// Half its width: the asphalt, the stone and steel under it, and the walk's edge over those.
const ROAD = 6, FACE = 6.25, EDGE = 7.05;

export function viaduct( v, { at, half } ) {

	const [ e0, n0, e1, n1 ] = v.line, length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const spot = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ];
	const place = ( [ d, y, s ] ) => { const [ e, n ] = spot( d, s ); return new Vector3( - e, y, n ); };
	const here = d => { const [ e, n ] = spot( d, 0 ); return Math.abs( e ) < half && Math.abs( n ) < half; };
	const [ [ first ] ] = v.deck, step = v.deck[ 1 ][ 0 ] - first;
	const road = d => { const i = Math.min( Math.max( ( d - first ) / step, 0 ), v.deck.length - 1.001 ), k = Math.floor( i ); return v.deck[ k ][ 1 ] * ( 1 - i + k ) + v.deck[ k + 1 ][ 1 ] * ( i - k ); };
	const ground = ( d, s ) => at( ...spot( d, s ) ), p = new Parts( place ), group = new Group();
	group.name = v.id;

	// A wall of granite blocks along a side (`out`: which), from under the ground to `top( d )`.
	const masonry = ( d0, d1, s, out, top ) => {

		const n = Math.max( 1, Math.round( ( d1 - d0 ) / 1.7 ) ), high = 0.72;
		for ( let i = 0; i < n; i ++ ) {

			const a = d0 + ( d1 - d0 ) * i / n, b = d0 + ( d1 - d0 ) * ( i + 1 ) / n, ta = top( a ), tb = top( b ), foot = Math.min( ground( a, s ), ground( b, s ) ) - 0.5, rows = Math.max( 1, Math.round( ( Math.max( ta, tb ) - foot ) / high ) );
			for ( let k = 0; k < rows; k ++ ) {

				const y = ( t, j ) => foot + ( t - foot ) * j / rows;
				p.quad( [ a, y( ta, k ), s ], [ b, y( tb, k ), s ], [ b, y( tb, k + 1 ), s ], [ a, y( ta, k + 1 ), s ], [ 0, 0, out ], GRANITE[ ( i * 7 + k * 5 + ( i + k ) % 3 ) % 4 ] );

			}

		}

	};
	// Across its way, facing along it.
	// How high the way through its last stone is: enough for the camera behind a car as well.
	const wayTop = ( a, b ) => Math.min( Math.max( ground( a, 0 ), ground( b, 0 ) ) + 6.4, Math.min( road( a ), road( b ) ) - 0.8 );
	const across = ( d, out, top, from = - FACE, to = FACE, foot = Math.min( ground( d, - FACE ), ground( d, FACE ) ) - 0.5 ) => {

		const n = Math.max( 1, Math.round( ( to - from ) / 1.56 ) ), rows = Math.max( 1, Math.round( ( top - foot ) / 0.72 ) );
		for ( let i = 0; i <= n; i ++ ) for ( let k = 0; k < rows; k ++ ) {

			// (Its joints step over those of the course below.)
			const cut = j => Math.max( from, Math.min( to, from + ( to - from ) * ( j - k % 2 / 2 ) / n ) ), s0 = cut( i ), s1 = cut( i + 1 ), y0 = foot + ( top - foot ) * k / rows, y1 = foot + ( top - foot ) * ( k + 1 ) / rows;
			p.quad( [ d, y0, s0 ], [ d, y0, s1 ], [ d, y1, s1 ], [ d, y1, s0 ], [ out, 0, 0 ], GRANITE[ ( i * 7 + k * 5 + ( i + k ) % 3 ) % 4 ] );

		}

	};

	// The walks' edges on top, a stone kerb and a lip that stands out over the steel.
	const last = v.end;
	for ( let d = first; d < last; d += 2 ) {

		const b = Math.min( last, d + 2 );
		if ( ! here( d ) ) continue;
		const inner = d < 0 ? 5 : ROAD, h0 = road( d ), h1 = road( b );
		for ( const e of [ - 1, 1 ] ) {

			p.quad( [ d, h0 + 0.2, e * inner ], [ b, h1 + 0.2, e * inner ], [ b, h1 + 0.2, e * EDGE ], [ d, h0 + 0.2, e * EDGE ], [ 0, 1, 0 ], CAP );
			p.quad( [ d, h0 - 0.1, e * inner ], [ b, h1 - 0.1, e * inner ], [ b, h1 + 0.2, e * inner ], [ d, h0 + 0.2, e * inner ], [ 0, 0, - e ], CAP );
			p.quad( [ d, h0 - 0.22, e * EDGE ], [ b, h1 - 0.22, e * EDGE ], [ b, h1 + 0.2, e * EDGE ], [ d, h0 + 0.2, e * EDGE ], [ 0, 0, e ], CAP );
			p.quad( [ d, h0 - 0.22, e * FACE ], [ b, h1 - 0.22, e * FACE ], [ b, h1 - 0.22, e * EDGE ], [ d, h0 - 0.22, e * EDGE ], [ 0, - 1, 0 ], CAP );

		}

	}

	// The ramp, solid between its walls, and the piers.
	const [ [ open ] ] = v.arches, solid = [ [ first, open ], ...v.arches.map( ( [ , to ], i ) => [ to, v.arches[ i + 1 ]?.[ 0 ] ?? last ] ) ];
	for ( const [ i, [ a, b ] ] of solid.entries() ) {

		if ( ! here( ( a + b ) / 2 ) ) continue;
		for ( const e of [ - 1, 1 ] ) masonry( a, b, e * FACE, e, d => road( d ) - 0.2 );
		// (The last stands before the terminal's doors, and it's open in the middle: the way in from the street.)
		const { through } = v;
		if ( through && i === solid.length - 1 ) {

			const over = wayTop( a, b );
			for ( const [ d, out ] of [ [ a, - 1 ], [ b, 1 ] ] ) {

				across( d, out, road( d ) - 0.2, - FACE, through[ 0 ] );
				across( d, out, road( d ) - 0.2, through[ 1 ], FACE );
				across( d, out, road( d ) - 0.2, through[ 0 ], through[ 1 ], over );

			}

			through.forEach( ( s, i ) => masonry( a, b, s, i ? - 1 : 1, () => over ) );
			p.quad( [ a, over, through[ 0 ] ], [ b, over, through[ 0 ] ], [ b, over, through[ 1 ] ], [ a, over, through[ 1 ] ], [ 0, - 1, 0 ], CAP );

		} else {

			if ( i ) across( a, - 1, road( a ) - 0.2 );
			across( b, 1, road( b ) - 0.2 );

		}

		if ( ! i ) continue;
		// Each pier's face stands out as a pillar, up past the road to a lamp.
		const m = i === solid.length - 1 ? a + 1.6 : ( a + b ) / 2, r = Math.min( 1.3, ( b - a ) / 2 - 0.2 );
		for ( const e of [ - 1, 1 ] ) {

			const s0 = Math.min( e * ( FACE - 0.3 ), e * ( EDGE + 0.12 ) ), s1 = Math.max( e * ( FACE - 0.3 ), e * ( EDGE + 0.12 ) ), h = road( m ), foot = ground( m, e * EDGE ) - 0.5;
			p.box( m - r, m + r, foot, foot + 1.3, s0, s1, CAP );
			p.box( m - r + 0.12, m + r - 0.12, foot + 1.3, h - 0.6, s0 + ( e < 0 ? 0.08 : 0 ), s1 - ( e > 0 ? 0.08 : 0 ), GRANITE[ 0 ] );
			p.box( m - r - 0.1, m + r + 0.1, h - 0.6, h - 0.1, s0 - 0.06, s1 + 0.06, CAP );
			p.box( m - 0.62, m + 0.62, h - 0.1, h + 1.35, e * EDGE - 0.55, e * EDGE + 0.2, GRANITE[ 2 ] );
			p.box( m - 0.74, m + 0.74, h + 1.35, h + 1.6, e * EDGE - 0.67, e * EDGE + 0.32, CAP );
			lamp( m, h + 1.6, e * ( EDGE - 0.17 ) );

		}

	}

	function lamp( d, y, s ) {

		const ring = ( r, n = 8 ) => Array.from( { length: n }, ( _, i ) => [ d + Math.cos( i / n * Math.PI * 2 ) * r, s + Math.sin( i / n * Math.PI * 2 ) * r ] );
		p.upright( ring( 0.24 ), y, y + 0.35, IRON );
		p.upright( ring( 0.09 ), y + 0.35, y + 2.7, IRON, false );
		p.upright( ring( 0.2 ), y + 2.7, y + 2.85, IRON );
		for ( const [ r0, r1, y0, y1 ] of [ [ 0.16, 0.3, 2.85, 3.05 ], [ 0.3, 0.3, 3.05, 3.3 ], [ 0.3, 0.12, 3.3, 3.5 ] ] ) {

			const a = ring( r0 ), b = ring( r1 );
			a.forEach( ( q, i ) => { const j = ( i + 1 ) % 8; p.quad( [ q[ 0 ], y + y0, q[ 1 ] ], [ a[ j ][ 0 ], y + y0, a[ j ][ 1 ] ], [ b[ j ][ 0 ], y + y1, b[ j ][ 1 ] ], [ b[ i ][ 0 ], y + y1, b[ i ][ 1 ] ], [ q[ 0 ] - d, 0, q[ 1 ] - s ], WHITE ); } );

		}

	}

	// The arches: a plate each side with ribs up it, a lip round its curve, and the steel over the way under it.
	for ( const [ i, [ a, b, rise ] ] of v.arches.entries() ) {

		const mid = ( a + b ) / 2, reach = ( b - a ) / 2;
		if ( ! here( mid ) ) continue;
		const curve = d => road( d ) - 1.25 - rise * ( 1 - ( 1 - Math.min( 1, Math.abs( ( d - mid ) / reach ) ) ** 2.4 ) ** 0.62 ), n = Math.max( 6, Math.round( reach * 2 / 1.45 ) ), d = k => a + ( b - a ) * k / n;
		for ( let k = 0; k < n; k ++ ) {

			const d0 = d( k ), d1 = d( k + 1 ), y0 = curve( d0 ), y1 = curve( d1 ), h0 = road( d0 ), h1 = road( d1 );
			const under = ( s0, s1, z0 = y0, z1 = y1 ) => {

				p.quad( [ d0, z0, s0 ], [ d1, z1, s0 ], [ d1, z1, s1 ], [ d0, z0, s1 ], [ 0, - 1, 0 ], SHADE );
				// (A girder under it every so often, across.)
				if ( k ) p.box( d0 - 0.09, d0 + 0.09, z0 - 0.22, z0 + 0.1, Math.max( s0, - FACE + 0.1 ), Math.min( s1, FACE - 0.1 ), STEEL );

			};
			// (Where it comes down before the way in to the terminal, it's kept up over that.)
			const top = v.through && i === v.arches.length - 1 ? wayTop( b, b ) + 0.25 : - Infinity;
			if ( Math.min( y0, y1 ) >= top ) under( - FACE, FACE );
			else {

				const [ s0, s1 ] = v.through, z0 = Math.max( y0, top ), z1 = Math.max( y1, top );
				under( - FACE, s0 ); under( s0, s1, z0, z1 ); under( s1, FACE );
				for ( const [ s, n ] of [ [ s0, 1 ], [ s1, - 1 ] ] ) p.quad( [ d0, y0, s ], [ d1, y1, s ], [ d1, z1, s ], [ d0, z0, s ], [ 0, 0, n ], SHADE );

			}

			for ( const e of [ - 1, 1 ] ) {

				const f = e * FACE, o = e * ( FACE + 0.16 );
				p.quad( [ d0, y0, f ], [ d1, y1, f ], [ d1, h1 - 0.2, f ], [ d0, h0 - 0.2, f ], [ 0, 0, e ], STEEL );
				p.quad( [ d0, y0 - 0.1, o ], [ d1, y1 - 0.1, o ], [ d1, y1 + 0.24, o ], [ d0, y0 + 0.24, o ], [ 0, 0, e ], SHADE );
				p.quad( [ d0, y0 + 0.24, f ], [ d1, y1 + 0.24, f ], [ d1, y1 + 0.24, o ], [ d0, y0 + 0.24, o ], [ 0, 1, 0 ], STEEL );
				p.quad( [ d0, y0 - 0.1, f ], [ d1, y1 - 0.1, f ], [ d1, y1 - 0.1, o ], [ d0, y0 - 0.1, o ], [ 0, - 1, 0 ], SHADE );
				p.quad( [ d0, h0 - 0.62, o ], [ d1, h1 - 0.62, o ], [ d1, h1 - 0.22, o ], [ d0, h0 - 0.22, o ], [ 0, 0, e ], SHADE );
				if ( k && h0 - 0.62 - y0 > 0.5 ) p.box( d0 - 0.08, d0 + 0.08, y0 + 0.2, h0 - 0.62, Math.min( f, o ), Math.max( f, o ), STEEL );

			}

		}

		if ( v.cafe.includes( i ) ) cafe( a, b, curve );

	}

	// The café under one: steel to the knee, tall panes between bars up to the arch, a dark band over the doors with its name.
	function cafe( a, b, curve ) {

		const n = Math.round( ( b - a ) / 1.75 ), wall = FACE - 0.55;
		for ( const e of [ - 1, 1 ] ) {

			const s = e * wall, o = e * ( wall + 0.1 ), low = Math.max( ...[ a, ( a + b ) / 2, b ].map( d => ground( d, s ) ) ), side = ( q0, q1 ) => [ Math.min( q0, q1 ), Math.max( q0, q1 ) ];
			for ( let k = 0; k < n; k ++ ) {

				const d0 = a + ( b - a ) * k / n, d1 = a + ( b - a ) * ( k + 1 ) / n, y0 = curve( d0 ), y1 = curve( d1 ), door = k % 5 === 2, base = low + ( door ? 0.05 : 0.7 );
				p.quad( [ d0, Math.min( ground( d0, s ), ground( d1, s ) ) - 0.4, s ], [ d1, Math.min( ground( d0, s ), ground( d1, s ) ) - 0.4, s ], [ d1, base, s ], [ d0, base, s ], [ 0, 0, e ], DARK );
				p.quad( [ d0, base, s ], [ d1, base, s ], [ d1, low + 2.5, s ], [ d0, low + 2.5, s ], [ 0, 0, e ], door ? SHADE : k % 3 ? GLASS : GLOW );
				p.quad( [ d0, low + 3.2, s ], [ d1, low + 3.2, s ], [ d1, Math.max( low + 3.2, y1 ), s ], [ d0, Math.max( low + 3.2, y0 ), s ], [ 0, 0, e ], k % 2 ? GLASS : 0xb9b68f );
				if ( k ) p.box( d0 - 0.06, d0 + 0.06, low, Math.max( low + 3.2, y0 ), ...side( s, o ), DARK );
				if ( k && y0 > low + 4 ) p.box( d0 - 0.85, d0 + 0.85, low + 3.86, low + 3.94, ...side( s, o ), DARK );

			}

			p.box( a, b, low + 2.5, low + 3.2, ...side( s, e * ( wall + 0.2 ) ), DARK );
			// (Its letters are set out for one looking at it, x toward them and z to its own right.)
			words( p.within( ( [ x, y, z ] ) => [ ( a + b ) / 2 + e * z, y, e * x ] ), 'PERSHING SQUARE', wall + 0.22, low + 3.09, 0, 0.07, WHITE );

		}

	}

	// Its name again, across the end of it over 42nd Street.
	const front = v.arches[ v.arches.length - 1 ][ 0 ];
	if ( v.cafe.length && here( front ) ) {

		const y = road( front ) - 3.1;
		p.box( front, front + 0.12, y - 0.95, y + 0.25, - 5.6, 5.6, DARK );
		words( p.within( ( [ x, y, z ] ) => [ x, y, - z ] ), 'PERSHING SQUARE', front + 0.16, y, 0, 0.1, WHITE );

	}

	group.add( ...p.meshes( steelPaint(), v.id ) );
	const lines = [ - 1, 1 ].map( e => { const line = []; for ( let d = first + 4; d <= last; d += 4 ) if ( here( d ) ) line.push( [ d, e * ( EDGE - 0.12 ), road( d ) + 0.2 ] ); return line; } ).filter( line => line.length > 1 );
	if ( lines.length ) group.add( railing( place, road, lines, 1.15, barred( bars, IRON ), `${ v.id }-railing` ) );
	return group;

}
