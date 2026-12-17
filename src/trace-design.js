// Tracing a scanned drawing into CAD lines: a picture of a drawing (a scan, a photo of a sheet) in,
// straight lines, arcs and circles out, for a CAD underlay (cad-underlay-design.js) that the object
// snaps, Measure and Export DXF work with. Pure: no three.js and no page, so it runs in a Web
// Worker (trace-worker.js) and in Node's tests.
//
// traceImage( gray, width, height, options ) -> { lines, circles, stats }, in pixels (x right, y
// down, a pixel's middle at +0.5):
//   lines: [ { points: [ [ x, y ] ... ], closed, smooth?, kind: 'line' | 'arc', heavy, text } ]
//          (an arc's points along its curve listed in smooth, as dxf.js lists them, so the snaps
//          find its centre); heavy: drawn noticeably thicker than most of the drawing's lines;
//          text: part of a mark too small to be anything but lettering, a symbol or a speck
//   circles: [ { centre: [ x, y ], radius, heavy, text } ]
//   stats: { threshold, stroke (px, a typical line's width), ink, lines, arcs, circles (not
//          counting lettering's), lettering (its pieces), ms }
//
// How:
//   1. Ink: pixels darker than a threshold (Otsu's, unless one is given).
//   2. Marks (8-connected runs of ink) smaller than minSize px across are specks and dropped; those
//      smaller than textSize are lettering or symbols, kept apart (their lines' text flag).
//   3. Thinned to one pixel wide (Zhang-Suen, then stair steps taken out), and how thick the ink
//      was at each pixel kept (a distance transform), so lines can be told heavy or light.
//   4. Followed into chains from end to end or junction to junction (a junction a cluster of
//      pixels with three or more neighbours, at its middle); short spurs (thinning's whiskers) off.
//   5. Each chain cut into pieces that are straight (every pixel within `tolerance` of the line) or
//      round (within it of a circle: an arc, or a whole circle when the chain is closed).
//   6. Cleaned up: lines in a row that are one line (dashes, a line broken by a junction or a gap
//      in the scan) joined, arcs on one circle joined, lines within a degree and a half of the
//      drawing's square (its most common direction, and at right angles) squared to it, and ends
//      that nearly meet made to meet (or to touch the line they nearly reach).

const DEG = Math.PI / 180;

// The defaults, scaled to the picture (its longer side, px) where it matters.
export function traceDefaults( width, height ) {

	const side = Math.max( width, height );
	const minSize = Math.max( 4, Math.round( side * 0.0012 ) );
	return {
		threshold: null,
		minSize,
		textSize: Math.max( 14, Math.round( side * 0.0055 ) ),
		tolerance: null,
		gap: null,
		square: true,
		keepText: true,
	};

}

// --- ink ---------------------------------------------------------------------------------------------

// Otsu's threshold of a grey picture: the level that best splits it in two.
export function otsu( gray ) {

	const histogram = new Float64Array( 256 );
	for ( let i = 0; i < gray.length; i ++ ) histogram[ gray[ i ] ] ++;
	const total = gray.length;
	let sum = 0;
	for ( let i = 0; i < 256; i ++ ) sum += i * histogram[ i ];
	let below = 0, sumBelow = 0, best = 0, threshold = 128;
	for ( let t = 0; t < 256; t ++ ) {

		below += histogram[ t ];
		if ( ! below ) continue;
		const above = total - below;
		if ( ! above ) break;
		sumBelow += t * histogram[ t ];
		const m0 = sumBelow / below, m1 = ( sum - sumBelow ) / above;
		const between = below * above * ( m0 - m1 ) * ( m0 - m1 );
		if ( between > best ) {

			best = between;
			threshold = t;

		}

	}

	return threshold;

}

// A picture's RGBA pixels (a canvas's ImageData) as grey, one byte a pixel; transparent is paper.
export function grayOf( rgba ) {

	const n = rgba.length >> 2;
	const out = new Uint8Array( n );
	for ( let i = 0, j = 0; i < n; i ++, j += 4 ) {

		const a = rgba[ j + 3 ] / 255;
		const y = 0.299 * rgba[ j ] + 0.587 * rgba[ j + 1 ] + 0.114 * rgba[ j + 2 ];
		out[ i ] = Math.round( y * a + 255 * ( 1 - a ) );

	}

	return out;

}

// --- marks -------------------------------------------------------------------------------------------

// The ink's 8-connected marks: each pixel's mark (0 none), and each mark's box. Marks smaller than
// minSize across are taken out of ink.
function marksOf( ink, w, h, minSize ) {

	const label = new Int32Array( w * h );
	const boxes = [ null ];
	const stack = new Int32Array( w * h );
	for ( let start = 0; start < ink.length; start ++ ) {

		if ( ! ink[ start ] || label[ start ] ) continue;
		const id = boxes.length;
		let top = 0, x0 = w, y0 = h, x1 = - 1, y1 = - 1, count = 0;
		stack[ top ++ ] = start;
		label[ start ] = id;
		while ( top ) {

			const p = stack[ -- top ];
			const x = p % w, y = ( p - x ) / w;
			count ++;
			if ( x < x0 ) x0 = x;
			if ( x > x1 ) x1 = x;
			if ( y < y0 ) y0 = y;
			if ( y > y1 ) y1 = y;
			for ( let dy = - 1; dy <= 1; dy ++ ) {

				const yy = y + dy;
				if ( yy < 0 || yy >= h ) continue;
				for ( let dx = - 1; dx <= 1; dx ++ ) {

					const xx = x + dx;
					if ( xx < 0 || xx >= w ) continue;
					const q = yy * w + xx;
					if ( ink[ q ] && ! label[ q ] ) {

						label[ q ] = id;
						stack[ top ++ ] = q;

					}

				}

			}

		}

		boxes.push( { x0, y0, x1, y1, count, size: Math.max( x1 - x0, y1 - y0 ) + 1 } );

	}

	// Specks out.
	for ( let p = 0; p < ink.length; p ++ ) {

		if ( label[ p ] && boxes[ label[ p ] ].size < minSize ) {

			ink[ p ] = 0;
			label[ p ] = 0;

		}

	}

	return { label, boxes };

}

// --- thinning ----------------------------------------------------------------------------------------

// The 8 neighbours' offsets, clockwise from north: N NE E SE S SW W NW.
function ringOf( w ) {

	return [ - w, - w + 1, 1, w + 1, w, w - 1, - 1, - w - 1 ];

}

// Ink thinned to lines one pixel wide (Zhang and Suen's), in place. The border row and column are
// cleared first, so neighbours never wrap.
function thin( ink, w, h ) {

	for ( let x = 0; x < w; x ++ ) ink[ x ] = ink[ ( h - 1 ) * w + x ] = 0;
	for ( let y = 0; y < h; y ++ ) ink[ y * w ] = ink[ y * w + w - 1 ] = 0;
	const ring = ringOf( w );
	let active = [];
	for ( let p = 0; p < ink.length; p ++ ) if ( ink[ p ] ) active.push( p );
	const n = new Uint8Array( 8 );
	let changed = true;
	while ( changed ) {

		changed = false;
		for ( let pass = 0; pass < 2; pass ++ ) {

			const off = [];
			for ( const p of active ) {

				let b = 0;
				for ( let k = 0; k < 8; k ++ ) b += n[ k ] = ink[ p + ring[ k ] ] ? 1 : 0;
				if ( b < 2 || b > 6 ) continue;
				let a = 0;
				for ( let k = 0; k < 8; k ++ ) if ( ! n[ k ] && n[ ( k + 1 ) & 7 ] ) a ++;
				if ( a !== 1 ) continue;
				// N E S W are n[ 0 ], n[ 2 ], n[ 4 ], n[ 6 ].
				if ( pass === 0 ? ( n[ 0 ] && n[ 2 ] && n[ 4 ] ) || ( n[ 2 ] && n[ 4 ] && n[ 6 ] ) : ( n[ 0 ] && n[ 2 ] && n[ 6 ] ) || ( n[ 0 ] && n[ 4 ] && n[ 6 ] ) ) continue;
				off.push( p );

			}

			for ( const p of off ) ink[ p ] = 0;
			if ( off.length ) changed = true;
			active = active.filter( p => ink[ p ] );

		}

	}

	// Stair steps: a pixel at the inside of an L (two neighbours at right angles) whose neighbours
	// stay joined without it.
	for ( const p of active ) {

		if ( ! ink[ p ] ) continue;
		for ( let k = 0; k < 8; k ++ ) n[ k ] = ink[ p + ring[ k ] ] ? 1 : 0;
		const ell = ( n[ 0 ] && n[ 2 ] ) || ( n[ 2 ] && n[ 4 ] ) || ( n[ 4 ] && n[ 6 ] ) || ( n[ 6 ] && n[ 0 ] );
		if ( ell && joinedWithout( n ) ) ink[ p ] = 0;

	}

	return active.filter( p => ink[ p ] );

}

// Whether a pixel's set neighbours (n, clockwise from north) are one 8-connected group among
// themselves.
const RING_XY = [ [ 0, - 1 ], [ 1, - 1 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ], [ - 1, 1 ], [ - 1, 0 ], [ - 1, - 1 ] ];
function joinedWithout( n ) {

	const set = [];
	for ( let k = 0; k < 8; k ++ ) if ( n[ k ] ) set.push( k );
	if ( set.length < 2 ) return false;
	const seen = new Set( [ set[ 0 ] ] );
	const queue = [ set[ 0 ] ];
	while ( queue.length ) {

		const a = queue.pop();
		for ( const b of set ) {

			if ( seen.has( b ) ) continue;
			if ( Math.abs( RING_XY[ a ][ 0 ] - RING_XY[ b ][ 0 ] ) <= 1 && Math.abs( RING_XY[ a ][ 1 ] - RING_XY[ b ][ 1 ] ) <= 1 ) {

				seen.add( b );
				queue.push( b );

			}

		}

	}

	return seen.size === set.length;

}

// How far (px) each ink pixel is from paper (a 3-4 chamfer distance, / 3), 0 on paper.
function distanceOf( ink, w, h ) {

	const d = new Uint16Array( w * h );
	const BIG = 65000;
	for ( let p = 0; p < d.length; p ++ ) d[ p ] = ink[ p ] ? BIG : 0;
	for ( let y = 0; y < h; y ++ ) {

		for ( let x = 0; x < w; x ++ ) {

			const p = y * w + x;
			if ( ! d[ p ] ) continue;
			let v = d[ p ];
			if ( x > 0 ) v = Math.min( v, d[ p - 1 ] + 3 );
			if ( y > 0 ) {

				v = Math.min( v, d[ p - w ] + 3 );
				if ( x > 0 ) v = Math.min( v, d[ p - w - 1 ] + 4 );
				if ( x < w - 1 ) v = Math.min( v, d[ p - w + 1 ] + 4 );

			} else v = Math.min( v, 3 );
			if ( x === 0 || x === w - 1 || y === h - 1 ) v = Math.min( v, 3 );
			d[ p ] = v;

		}

	}

	for ( let y = h - 1; y >= 0; y -- ) {

		for ( let x = w - 1; x >= 0; x -- ) {

			const p = y * w + x;
			if ( ! d[ p ] ) continue;
			let v = d[ p ];
			if ( x < w - 1 ) v = Math.min( v, d[ p + 1 ] + 3 );
			if ( y < h - 1 ) {

				v = Math.min( v, d[ p + w ] + 3 );
				if ( x < w - 1 ) v = Math.min( v, d[ p + w + 1 ] + 4 );
				if ( x > 0 ) v = Math.min( v, d[ p + w - 1 ] + 4 );

			}

			d[ p ] = v;

		}

	}

	return d;

}

// --- chains ------------------------------------------------------------------------------------------

// The thinned lines as chains of pixels: [ { pixels: [ p ... ], from, to } ], from and to each a
// junction's middle ([ x, y ]) or null at a free end. A closed loop with no junction has both null
// and closed true.
function chainsOf( skeleton, ink, w ) {

	const ring = ringOf( w );
	const degree = new Map();
	for ( const p of skeleton ) {

		let b = 0;
		for ( let k = 0; k < 8; k ++ ) if ( ink[ p + ring[ k ] ] ) b ++;
		degree.set( p, b );

	}

	const isNode = p => degree.get( p ) >= 3;
	// Junctions: clusters of node pixels, each at its middle.
	const cluster = new Map();
	const middles = [];
	for ( const p of skeleton ) {

		if ( ! isNode( p ) || cluster.has( p ) ) continue;
		const id = middles.length;
		const queue = [ p ];
		cluster.set( p, id );
		let sx = 0, sy = 0, count = 0;
		while ( queue.length ) {

			const q = queue.pop();
			sx += q % w;
			sy += Math.floor( q / w );
			count ++;
			for ( const o of ring ) {

				const r = q + o;
				if ( ink[ r ] && isNode( r ) && ! cluster.has( r ) ) {

					cluster.set( r, id );
					queue.push( r );

				}

			}

		}

		middles.push( [ sx / count + 0.5, sy / count + 0.5 ] );

	}

	const visited = new Set();
	const chains = [];
	// Four neighbours first, so a walk doesn't cut a corner past a pixel it should take.
	const ORDER = [ 0, 2, 4, 6, 1, 3, 5, 7 ];
	const walk = ( first, fromCluster ) => {

		const pixels = [ first ];
		visited.add( first );
		let cur = first, to = null;
		for ( ;; ) {

			let next = - 1, node = - 1;
			for ( const k of ORDER ) {

				const r = cur + ring[ k ];
				if ( ! ink[ r ] ) continue;
				if ( isNode( r ) ) {

					if ( node < 0 && ! ( cluster.get( r ) === fromCluster && pixels.length < 3 ) ) node = r;

				} else if ( ! visited.has( r ) && next < 0 ) next = r;

			}

			if ( next >= 0 ) {

				visited.add( next );
				pixels.push( next );
				cur = next;
				continue;

			}

			if ( node >= 0 ) to = cluster.get( node );
			break;

		}

		return { pixels, to };

	};

	for ( const p of skeleton ) {

		if ( ! isNode( p ) ) continue;
		const from = cluster.get( p );
		for ( const o of ring ) {

			const r = p + o;
			if ( ! ink[ r ] || isNode( r ) || visited.has( r ) ) continue;
			const { pixels, to } = walk( r, from );
			chains.push( { pixels, from: middles[ from ], to: to === null ? null : middles[ to ], fromId: from, toId: to } );

		}

	}

	// Two junctions side by side with nothing between: a chain of no pixels.
	const linked = new Set();
	for ( const p of skeleton ) {

		if ( ! isNode( p ) ) continue;
		for ( const o of ring ) {

			const r = p + o;
			if ( ! ink[ r ] || ! isNode( r ) ) continue;
			const a = cluster.get( p ), b = cluster.get( r );
			if ( a === b ) continue;
			const key = Math.min( a, b ) * 1e7 + Math.max( a, b );
			if ( linked.has( key ) ) continue;
			linked.add( key );
			chains.push( { pixels: [], from: middles[ a ], to: middles[ b ], fromId: a, toId: b } );

		}

	}

	// Free ends to free ends (or round loops): walked from an end, then what's left are loops.
	for ( const p of skeleton ) {

		if ( visited.has( p ) || isNode( p ) || degree.get( p ) > 1 ) continue;
		const { pixels, to } = walk( p, - 1 );
		chains.push( { pixels, from: null, to: to === null ? null : middles[ to ], fromId: null, toId: to } );

	}

	for ( const p of skeleton ) {

		if ( visited.has( p ) || isNode( p ) ) continue;
		const { pixels } = walk( p, - 1 );
		chains.push( { pixels, from: null, to: null, fromId: null, toId: null, closed: pixels.length > 2 } );

	}

	return chains;

}

// A chain's points: its pixels' middles, from its first junction's middle to its last's.
function pointsOf( chain, w ) {

	const points = chain.pixels.map( p => [ p % w + 0.5, Math.floor( p / w ) + 0.5 ] );
	if ( chain.from ) points.unshift( chain.from );
	if ( chain.to ) points.push( chain.to );
	return points;

}

// Chains joined through the junctions they cross: at each junction, the two chains that carry on
// most nearly straight through it (within 30 degrees) are one path, and so on while pairs are
// left; a junction with only two chains left joins them whatever the angle (it was a junction
// only for a whisker taken off). So a line that crosses others, or a curve that does, is one
// path to fit, not a piece between each crossing. [ { points, pixels, closed } ].
function joinThrough( chains, w, reach ) {

	// Each chain's ends at junctions: [ chain, which end ('from' | 'to'), junction, direction ].
	const atJunction = new Map();
	const points = chains.map( c => pointsOf( c, w ) );
	chains.forEach( ( c, i ) => {

		for ( const end of [ 'from', 'to' ] ) {

			const id = c[ end + 'Id' ];
			if ( id === null || id === undefined ) continue;
			const pts = points[ i ];
			if ( pts.length < 2 ) continue;
			const first = end === 'from' ? pts[ 0 ] : pts.at( - 1 );
			// The direction away from the junction: to the point `reach` along (or the far end).
			let far = end === 'from' ? pts.at( - 1 ) : pts[ 0 ];
			let along = 0;
			for ( let k = 1; k < pts.length; k ++ ) {

				const a = end === 'from' ? pts[ k - 1 ] : pts[ pts.length - k ];
				const b = end === 'from' ? pts[ k ] : pts[ pts.length - 1 - k ];
				along += Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
				if ( along >= reach ) {

					far = b;
					break;

				}

			}

			const dx = far[ 0 ] - first[ 0 ], dy = far[ 1 ] - first[ 1 ];
			const l = Math.hypot( dx, dy );
			if ( l < 1e-9 ) continue;
			if ( ! atJunction.has( id ) ) atJunction.set( id, [] );
			atJunction.get( id ).push( { chain: i, end, d: [ dx / l, dy / l ] } );

		}

	} );

	// Pairs: chain end -> the chain end it carries on into.
	const next = new Map();
	const key = ( chain, end ) => chain * 2 + ( end === 'to' ? 1 : 0 );
	const STRAIGHT = Math.cos( 150 * DEG );
	for ( const ends of atJunction.values() ) {

		const left = ends;
		const pairs = [];
		for ( let i = 0; i < left.length; i ++ ) for ( let j = i + 1; j < left.length; j ++ ) {

			const dot = left[ i ].d[ 0 ] * left[ j ].d[ 0 ] + left[ i ].d[ 1 ] * left[ j ].d[ 1 ];
			pairs.push( [ dot, left[ i ], left[ j ] ] );

		}

		pairs.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		const used = new Set();
		for ( const [ dot, a, b ] of pairs ) {

			if ( used.has( a ) || used.has( b ) ) continue;
			if ( dot > STRAIGHT && left.length !== 2 ) continue;
			used.add( a );
			used.add( b );
			next.set( key( a.chain, a.end ), [ b.chain, b.end ] );
			next.set( key( b.chain, b.end ), [ a.chain, a.end ] );

		}

	}

	const done = new Uint8Array( chains.length );
	const paths = [];
	const follow = ( start, startEnd ) => {

		// Walk from the chain's startEnd (unpaired) through the pairs.
		const out = [];
		const pixels = [];
		let chain = start, entry = startEnd, closed = false;
		for ( ;; ) {

			done[ chain ] = 1;
			const pts = entry === 'from' ? points[ chain ] : points[ chain ].slice().reverse();
			const px = entry === 'from' ? chains[ chain ].pixels : chains[ chain ].pixels.slice().reverse();
			for ( const p of px ) pixels.push( p );
			if ( out.length ) out.push( ...pts.slice( 1 ) );
			else out.push( ...pts );
			const exit = entry === 'from' ? 'to' : 'from';
			const n = next.get( key( chain, exit ) );
			if ( ! n ) break;
			if ( done[ n[ 0 ] ] ) {

				closed = n[ 0 ] === start;
				break;

			}

			[ chain, entry ] = n;

		}

		if ( closed && out.length > 2 ) out.pop();
		return { points: out, pixels, closed };

	};

	chains.forEach( ( c, i ) => {

		if ( done[ i ] || c.closed ) return;
		if ( ! next.has( key( i, 'from' ) ) ) paths.push( follow( i, 'from' ) );
		else if ( ! next.has( key( i, 'to' ) ) ) paths.push( follow( i, 'to' ) );

	} );
	// What's left goes round in loops (or is a loop on its own).
	chains.forEach( ( c, i ) => {

		if ( done[ i ] ) return;
		const path = follow( i, 'from' );
		if ( c.closed ) path.closed = true;
		paths.push( path );

	} );
	return paths;

}

// --- fitting -----------------------------------------------------------------------------------------

// The circle nearest points (Kasa's least squares): { centre, radius, worst (the farthest a point
// is from it) }, or null.
export function fitCircle( points ) {

	const n = points.length;
	if ( n < 3 ) return null;
	let mx = 0, my = 0;
	for ( const [ x, y ] of points ) {

		mx += x;
		my += y;

	}

	mx /= n;
	my /= n;
	let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
	for ( const [ x, y ] of points ) {

		const u = x - mx, v = y - my;
		suu += u * u;
		svv += v * v;
		suv += u * v;
		suuu += u * u * u;
		svvv += v * v * v;
		suvv += u * v * v;
		svuu += v * u * u;

	}

	const det = suu * svv - suv * suv;
	if ( Math.abs( det ) < 1e-9 ) return null;
	const a = ( suuu + suvv ) / 2, b = ( svvv + svuu ) / 2;
	const uc = ( a * svv - b * suv ) / det, vc = ( b * suu - a * suv ) / det;
	const centre = [ uc + mx, vc + my ];
	const radius = Math.sqrt( uc * uc + vc * vc + ( suu + svv ) / n );
	let worst = 0;
	for ( const [ x, y ] of points ) worst = Math.max( worst, Math.abs( Math.hypot( x - centre[ 0 ], y - centre[ 1 ] ) - radius ) );
	return { centre, radius, worst };

}

// How far round a circle (radians, signed) points go, in order.
function sweepOf( points, centre ) {

	let total = 0;
	let last = Math.atan2( points[ 0 ][ 1 ] - centre[ 1 ], points[ 0 ][ 0 ] - centre[ 0 ] );
	for ( let i = 1; i < points.length; i ++ ) {

		const a = Math.atan2( points[ i ][ 1 ] - centre[ 1 ], points[ i ][ 0 ] - centre[ 0 ] );
		let d = a - last;
		while ( d > Math.PI ) d -= 2 * Math.PI;
		while ( d < - Math.PI ) d += 2 * Math.PI;
		total += d;
		last = a;

	}

	return total;

}

function arcOf( c, sweep, A, B, i, j ) {

	// Its ends on its circle.
	const onCircle = p => {

		const t = Math.atan2( p[ 1 ] - c.centre[ 1 ], p[ 0 ] - c.centre[ 0 ] );
		return [ c.centre[ 0 ] + Math.cos( t ) * c.radius, c.centre[ 1 ] + Math.sin( t ) * c.radius ];

	};
	return { kind: 'arc', centre: c.centre, radius: c.radius, start: Math.atan2( A[ 1 ] - c.centre[ 1 ], A[ 0 ] - c.centre[ 0 ] ), sweep, a: onCircle( A ), b: onCircle( B ), i, j };

}

// A chain's points cut into straight and round pieces: [ { kind: 'line', a, b } | { kind: 'arc',
// centre, radius, start, sweep (radians), a, b } ].
function fitPieces( points, tolerance, maxRadius, minArcPoints ) {

	const out = [];
	const piece = ( i, j ) => {

		const A = points[ i ], B = points[ j ];
		const dx = B[ 0 ] - A[ 0 ], dy = B[ 1 ] - A[ 1 ];
		const length = Math.hypot( dx, dy );
		let worst = 0, far = - 1;
		for ( let k = i + 1; k < j; k ++ ) {

			const [ px, py ] = points[ k ];
			const d = length < 1e-9 ? Math.hypot( px - A[ 0 ], py - A[ 1 ] ) : Math.abs( dx * ( py - A[ 1 ] ) - dy * ( px - A[ 0 ] ) ) / length;
			if ( d > worst ) {

				worst = d;
				far = k;

			}

		}

		if ( worst <= tolerance ) {

			out.push( { kind: 'line', a: A, b: B, i, j } );
			return;

		}

		if ( j - i + 1 >= minArcPoints ) {

			const run = points.slice( i, j + 1 );
			const c = fitCircle( run );
			if ( c && c.worst <= tolerance && c.radius <= maxRadius ) {

				const sweep = sweepOf( run, c.centre );
				if ( Math.abs( sweep ) >= 12 * DEG && Math.abs( sweep ) < 2 * Math.PI - 1e-3 ) {

					out.push( arcOf( c, sweep, A, B, i, j ) );
					return;

				}

			}

		}

		if ( far < 0 ) {

			out.push( { kind: 'line', a: A, b: B, i, j } );
			return;

		}

		piece( i, far );
		piece( far, j );

	};

	if ( points.length >= 2 ) piece( 0, points.length - 1 );

	// Pieces in a row that are one gentle curve (a big radius comes out as short straight chords,
	// each within tolerance of its curve): one arc, when three or more of them (or any arc among
	// them) fit a circle.
	const merged = [];
	for ( let k = 0; k < out.length; ) {

		let best = null, bestM = k;
		for ( let m = k + 1; m < out.length; m ++ ) {

			const run = points.slice( out[ k ].i, out[ m ].j + 1 );
			if ( run.length < minArcPoints ) continue;
			const c = fitCircle( run );
			if ( ! c || c.worst > tolerance || c.radius > maxRadius ) break;
			const sweep = sweepOf( run, c.centre );
			if ( Math.abs( sweep ) >= 2 * Math.PI - 1e-3 ) break;
			let arcsIn = 0;
			for ( let q = k; q <= m; q ++ ) if ( out[ q ].kind === 'arc' ) arcsIn ++;
			if ( Math.abs( sweep ) >= 12 * DEG && ( m - k + 1 >= 3 || arcsIn ) ) {

				best = arcOf( c, sweep, points[ out[ k ].i ], points[ out[ m ].j ], out[ k ].i, out[ m ].j );
				bestM = m;

			}

		}

		if ( best ) {

			merged.push( best );
			k = bestM + 1;

		} else merged.push( out[ k ++ ] );

	}

	return merged;

}

// --- cleaning up -------------------------------------------------------------------------------------

const angleOf = s => Math.atan2( s.b[ 1 ] - s.a[ 1 ], s.b[ 0 ] - s.a[ 0 ] );
const lengthOf = s => Math.hypot( s.b[ 0 ] - s.a[ 0 ], s.b[ 1 ] - s.a[ 1 ] );

// The drawing's square: its lines' most common direction (radians, 0 to 90 degrees), by length.
export function squareOf( segments ) {

	const BINS = 360;
	const histogram = new Float64Array( BINS );
	for ( const s of segments ) {

		let a = angleOf( s ) % ( Math.PI / 2 );
		if ( a < 0 ) a += Math.PI / 2;
		histogram[ Math.floor( a / ( Math.PI / 2 ) * BINS ) % BINS ] += lengthOf( s );

	}

	// Smoothed over half a degree each way, round the 90 degrees; then its weighted middle there.
	let best = 0, at = 0;
	for ( let i = 0; i < BINS; i ++ ) {

		let v = 0;
		for ( let k = - 2; k <= 2; k ++ ) v += histogram[ ( i + k + BINS ) % BINS ];
		if ( v > best ) {

			best = v;
			at = i;

		}

	}

	// The lines' own directions near it (not the bins'), weighted by length.
	const centre = ( at + 0.5 ) / BINS * ( Math.PI / 2 );
	let sum = 0, weight = 0;
	for ( const s of segments ) {

		let d = ( angleOf( s ) - centre ) % ( Math.PI / 2 );
		if ( d > Math.PI / 4 ) d -= Math.PI / 2;
		if ( d < - Math.PI / 4 ) d += Math.PI / 2;
		if ( Math.abs( d ) > 0.75 * DEG ) continue;
		const l = lengthOf( s );
		sum += d * l;
		weight += l;

	}

	return weight ? centre + sum / weight : 0;

}

// Lines within maxTurn of the square (or at right angles to it) turned onto it about their middles.
function squareUp( segments, square, maxTurn ) {

	for ( const s of segments ) {

		const a = angleOf( s );
		const quarter = Math.PI / 2;
		const k = Math.round( ( a - square ) / quarter );
		const target = square + k * quarter;
		if ( Math.abs( a - target ) > maxTurn ) continue;
		const mx = ( s.a[ 0 ] + s.b[ 0 ] ) / 2, my = ( s.a[ 1 ] + s.b[ 1 ] ) / 2;
		const half = lengthOf( s ) / 2;
		const ux = Math.cos( target ), uy = Math.sin( target );
		s.a = [ mx - ux * half, my - uy * half ];
		s.b = [ mx + ux * half, my + uy * half ];

	}

}

// Lines that are one line (near enough the same direction and offset, overlapping or with at most
// `gap` between) joined into one, of the same weight and text-ness. Returns the lines left.
export function joinCollinear( segments, { tolerance, gap, dashGap = gap, maxTurn = 2 * DEG } ) {

	let lines = segments.slice();
	for ( let round = 0; round < 3; round ++ ) {

		// Bucketed by direction (0 to 180 degrees) and offset from the origin.
		const angleBin = 2 * DEG;
		const offsetBin = Math.max( 2, tolerance * 4 );
		const buckets = new Map();
		const info = lines.map( ( s, i ) => {

			let a = angleOf( s );
			if ( a < 0 ) a += Math.PI;
			if ( a >= Math.PI ) a -= Math.PI;
			const nx = - Math.sin( a ), ny = Math.cos( a );
			const offset = s.a[ 0 ] * nx + s.a[ 1 ] * ny;
			const key = [ Math.floor( a / angleBin ), Math.floor( offset / offsetBin ) ];
			const id = key[ 0 ] * 1e6 + key[ 1 ];
			if ( ! buckets.has( id ) ) buckets.set( id, [] );
			buckets.get( id ).push( i );
			return { a, offset, key };

		} );
		const parent = lines.map( ( _, i ) => i );
		const find = i => {

			while ( parent[ i ] !== i ) i = parent[ i ] = parent[ parent[ i ] ];
			return i;

		};

		const ANGLE_BINS = Math.round( Math.PI / angleBin );
		for ( let i = 0; i < lines.length; i ++ ) {

			const { a, offset, key } = info[ i ];
			const s = lines[ i ];
			const ux = Math.cos( a ), uy = Math.sin( a );
			const t0 = Math.min( s.a[ 0 ] * ux + s.a[ 1 ] * uy, s.b[ 0 ] * ux + s.b[ 1 ] * uy );
			const t1 = Math.max( s.a[ 0 ] * ux + s.a[ 1 ] * uy, s.b[ 0 ] * ux + s.b[ 1 ] * uy );
			for ( let da = - 1; da <= 1; da ++ ) {

				const ab = ( key[ 0 ] + da + ANGLE_BINS ) % ANGLE_BINS;
				for ( let dofs = - 1; dofs <= 1; dofs ++ ) {

					// Near 0 / 180 degrees, the other end's offset is the negative.
					const wrap = key[ 0 ] + da < 0 || key[ 0 ] + da >= ANGLE_BINS;
					const ob = wrap ? Math.floor( - offset / offsetBin ) + dofs : key[ 1 ] + dofs;
					const bucket = buckets.get( ab * 1e6 + ob );
					if ( ! bucket ) continue;
					for ( const j of bucket ) {

						if ( j <= i ) continue;
						const o = lines[ j ];
						if ( !! o.heavy !== !! s.heavy || !! o.text !== !! s.text ) continue;
						let turn = Math.abs( info[ j ].a - a );
						turn = Math.min( turn, Math.PI - turn );
						if ( turn > maxTurn ) continue;
						// Both of its ends near the line through this one.
						const nx = - uy, ny = ux;
						const da0 = Math.abs( ( o.a[ 0 ] - s.a[ 0 ] ) * nx + ( o.a[ 1 ] - s.a[ 1 ] ) * ny );
						const db0 = Math.abs( ( o.b[ 0 ] - s.a[ 0 ] ) * nx + ( o.b[ 1 ] - s.a[ 1 ] ) * ny );
						if ( da0 > tolerance * 1.5 || db0 > tolerance * 1.5 ) continue;
						const u0 = Math.min( o.a[ 0 ] * ux + o.a[ 1 ] * uy, o.b[ 0 ] * ux + o.b[ 1 ] * uy );
						const u1 = Math.max( o.a[ 0 ] * ux + o.a[ 1 ] * uy, o.b[ 0 ] * ux + o.b[ 1 ] * uy );
						const between = Math.max( u0 - t1, t0 - u1 );
						if ( between > ( s.dash || o.dash ? dashGap : gap ) ) continue;
						parent[ find( j ) ] = find( i );

					}

				}

			}

		}

		const groups = new Map();
		lines.forEach( ( s, i ) => {

			const r = find( i );
			if ( ! groups.has( r ) ) groups.set( r, [] );
			groups.get( r ).push( s );

		} );
		if ( groups.size === lines.length ) break;
		lines = [ ...groups.values() ].map( group => group.length === 1 ? group[ 0 ] : joinGroup( group ) );

	}

	return lines;

}

// One line through a group of lines: the line nearest all their ends (each weighted by its line's
// length, so a long line counts for more than a dash), end to end.
function joinGroup( group ) {

	let mx = 0, my = 0, weight = 0;
	for ( const s of group ) {

		const l = Math.max( 1e-6, lengthOf( s ) );
		mx += ( s.a[ 0 ] + s.b[ 0 ] ) * l;
		my += ( s.a[ 1 ] + s.b[ 1 ] ) * l;
		weight += 2 * l;

	}

	mx /= weight;
	my /= weight;
	let sxx = 0, syy = 0, sxy = 0;
	for ( const s of group ) {

		const l = Math.max( 1e-6, lengthOf( s ) );
		// The line's own spread along it (not only its ends), so a single line's direction is its own.
		for ( const t of [ 0, 0.25, 0.5, 0.75, 1 ] ) {

			const x = s.a[ 0 ] + ( s.b[ 0 ] - s.a[ 0 ] ) * t - mx, y = s.a[ 1 ] + ( s.b[ 1 ] - s.a[ 1 ] ) * t - my;
			sxx += x * x * l;
			syy += y * y * l;
			sxy += x * y * l;

		}

	}

	const a = 0.5 * Math.atan2( 2 * sxy, sxx - syy );
	const ux = Math.cos( a ), uy = Math.sin( a );
	let t0 = Infinity, t1 = - Infinity;
	for ( const s of group ) for ( const p of [ s.a, s.b ] ) {

		const t = ( p[ 0 ] - mx ) * ux + ( p[ 1 ] - my ) * uy;
		if ( t < t0 ) t0 = t;
		if ( t > t1 ) t1 = t;

	}

	let longest = group[ 0 ];
	for ( const s of group ) if ( lengthOf( s ) > lengthOf( longest ) ) longest = s;
	const at = t => [ mx + ux * t, my + uy * t ];
	return { kind: 'line', a: at( t0 ), b: at( t1 ), heavy: longest.heavy, text: longest.text, width: longest.width, dash: group.every( s => s.dash ) };

}

// Arcs on one circle that follow on (an end of one near an end of the other) joined.
function joinArcs( arcs, tolerance, gap ) {

	let list = arcs.slice();
	const cell = Math.max( 1, gap );
	for ( let round = 0; round < 12; round ++ ) {

		const grid = new Map();
		const keyOf = p => Math.floor( p[ 0 ] / cell ) * 1e6 + Math.floor( p[ 1 ] / cell );
		list.forEach( ( s, i ) => {

			for ( const p of [ s.a, s.b ] ) {

				const k = keyOf( p );
				if ( ! grid.has( k ) ) grid.set( k, [] );
				grid.get( k ).push( i );

			}

		} );
		const used = new Uint8Array( list.length );
		const out = [];
		let joined = 0;
		for ( let i = 0; i < list.length; i ++ ) {

			if ( used[ i ] ) continue;
			const s = list[ i ];
			let done = null;
			for ( const p of [ s.a, s.b ] ) {

				const cx = Math.floor( p[ 0 ] / cell ), cy = Math.floor( p[ 1 ] / cell );
				for ( let dx = - 1; dx <= 1 && ! done; dx ++ ) for ( let dy = - 1; dy <= 1 && ! done; dy ++ ) {

					for ( const j of grid.get( ( cx + dx ) * 1e6 + cy + dy ) ?? [] ) {

						if ( j === i || used[ j ] ) continue;
						const m = joinTwoArcs( s, list[ j ], tolerance, gap );
						if ( m ) {

							done = m;
							used[ j ] = 1;
							break;

						}

					}

				}

			}

			used[ i ] = 1;
			if ( done ) joined ++;
			out.push( done ?? s );

		}

		list = out;
		if ( ! joined ) break;

	}

	return list;

}

// Two arcs as one, if they're on one circle and follow on; else null.
function joinTwoArcs( s, o, tolerance, gap ) {

	if ( !! s.heavy !== !! o.heavy || !! s.text !== !! o.text ) return null;
	if ( Math.abs( s.radius - o.radius ) > tolerance * 2 ) return null;
	if ( Math.hypot( s.centre[ 0 ] - o.centre[ 0 ], s.centre[ 1 ] - o.centre[ 1 ] ) > tolerance * 3 ) return null;
	const near = ( p, q ) => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) <= gap;
	let first, second;
	if ( near( s.b, o.a ) ) [ first, second ] = [ s, o ];
	else if ( near( o.b, s.a ) ) [ first, second ] = [ o, s ];
	else if ( near( s.b, o.b ) ) [ first, second ] = [ s, reverseArc( o ) ];
	else if ( near( s.a, o.a ) ) [ first, second ] = [ reverseArc( s ), o ];
	else return null;
	if ( Math.sign( first.sweep ) !== Math.sign( second.sweep ) ) return null;
	const radius = ( s.radius + o.radius ) / 2;
	const centre = [ ( s.centre[ 0 ] + o.centre[ 0 ] ) / 2, ( s.centre[ 1 ] + o.centre[ 1 ] ) / 2 ];
	const start = Math.atan2( first.a[ 1 ] - centre[ 1 ], first.a[ 0 ] - centre[ 0 ] );
	const end = Math.atan2( second.b[ 1 ] - centre[ 1 ], second.b[ 0 ] - centre[ 0 ] );
	const total = Math.abs( first.sweep ) + Math.abs( second.sweep );
	let sweep = end - start;
	const sign = Math.sign( first.sweep );
	while ( sign > 0 && sweep <= 0 ) sweep += 2 * Math.PI;
	while ( sign < 0 && sweep >= 0 ) sweep -= 2 * Math.PI;
	// The joined sweep is the two together (not round the other way), and short of a whole turn.
	if ( Math.abs( Math.abs( sweep ) - total ) > 20 * DEG || Math.abs( sweep ) >= 2 * Math.PI - 1e-3 ) return null;
	return { ...first, kind: 'arc', centre, radius, start, sweep, a: first.a, b: second.b };

}

function reverseArc( s ) {

	return { ...s, a: s.b, b: s.a, start: s.start + s.sweep, sweep: - s.sweep };

}

// Ends that nearly meet made to meet (each cluster of ends within `reach` at its middle), then an
// end within reach of a line's side moved onto it.
function weldEnds( lines, arcs, reach ) {

	const ends = [];
	for ( const s of [ ...lines, ...arcs ] ) ends.push( { s, end: 'a' }, { s, end: 'b' } );
	const cell = Math.max( 1, reach );
	const grid = new Map();
	const keyOf = p => Math.floor( p[ 0 ] / cell ) * 1e6 + Math.floor( p[ 1 ] / cell );
	ends.forEach( ( e, i ) => {

		const k = keyOf( e.s[ e.end ] );
		if ( ! grid.has( k ) ) grid.set( k, [] );
		grid.get( k ).push( i );

	} );
	const parent = ends.map( ( _, i ) => i );
	const find = i => {

		while ( parent[ i ] !== i ) i = parent[ i ] = parent[ parent[ i ] ];
		return i;

	};

	ends.forEach( ( e, i ) => {

		const p = e.s[ e.end ];
		const cx = Math.floor( p[ 0 ] / cell ), cy = Math.floor( p[ 1 ] / cell );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) {

			for ( const j of grid.get( ( cx + dx ) * 1e6 + cy + dy ) ?? [] ) {

				if ( j <= i || ends[ j ].s === e.s ) continue;
				const q = ends[ j ].s[ ends[ j ].end ];
				if ( Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) <= reach ) parent[ find( j ) ] = find( i );

			}

		}

	} );

	const groups = new Map();
	ends.forEach( ( e, i ) => {

		const r = find( i );
		if ( ! groups.has( r ) ) groups.set( r, [] );
		groups.get( r ).push( e );

	} );

	for ( const group of groups.values() ) {

		if ( group.length < 2 ) continue;
		// A line square to the drawing keeps its direction: the meeting point is where the lines
		// cross when two lines meet, else the middle.
		let at = null;
		const straight = group.filter( e => e.s.kind === 'line' );
		if ( straight.length === 2 && group.length === 2 ) at = crossing( straight[ 0 ].s, straight[ 1 ].s, reach * 2 );
		if ( ! at ) {

			let x = 0, y = 0;
			for ( const e of group ) {

				x += e.s[ e.end ][ 0 ];
				y += e.s[ e.end ][ 1 ];

			}

			at = [ x / group.length, y / group.length ];

		}

		for ( const e of group ) e.s[ e.end ] = [ at[ 0 ], at[ 1 ] ];

	}

	// Free ends near another line's side: onto it (a T).
	const free = [ ...groups.values() ].filter( g => g.length === 1 ).map( g => g[ 0 ] ).filter( e => e.s.kind === 'line' );
	const lineGrid = new Map();
	const big = Math.max( 8, reach * 8 );
	lines.forEach( ( s, i ) => {

		const x0 = Math.floor( Math.min( s.a[ 0 ], s.b[ 0 ] ) / big ), x1 = Math.floor( Math.max( s.a[ 0 ], s.b[ 0 ] ) / big );
		const y0 = Math.floor( Math.min( s.a[ 1 ], s.b[ 1 ] ) / big ), y1 = Math.floor( Math.max( s.a[ 1 ], s.b[ 1 ] ) / big );
		if ( ( x1 - x0 + 1 ) * ( y1 - y0 + 1 ) > 4096 ) return;
		for ( let x = x0; x <= x1; x ++ ) for ( let y = y0; y <= y1; y ++ ) {

			const k = x * 1e6 + y;
			if ( ! lineGrid.has( k ) ) lineGrid.set( k, [] );
			lineGrid.get( k ).push( i );

		}

	} );

	for ( const e of free ) {

		const p = e.s[ e.end ];
		const other = e.s[ e.end === 'a' ? 'b' : 'a' ];
		let best = null, bestD = reach;
		for ( const i of lineGrid.get( Math.floor( p[ 0 ] / big ) * 1e6 + Math.floor( p[ 1 ] / big ) ) ?? [] ) {

			const s = lines[ i ];
			if ( s === e.s ) continue;
			const dx = s.b[ 0 ] - s.a[ 0 ], dy = s.b[ 1 ] - s.a[ 1 ];
			const l2 = dx * dx + dy * dy;
			if ( l2 < 1e-9 ) continue;
			const t = ( ( p[ 0 ] - s.a[ 0 ] ) * dx + ( p[ 1 ] - s.a[ 1 ] ) * dy ) / l2;
			if ( t <= 0 || t >= 1 ) continue;
			const q = [ s.a[ 0 ] + dx * t, s.a[ 1 ] + dy * t ];
			const d = Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] );
			if ( d < bestD ) {

				bestD = d;
				// Along this line's own direction where it can be, so it stays square.
				best = crossing( e.s, s, reach * 2 ) ?? q;

			}

		}

		if ( best && Math.hypot( best[ 0 ] - other[ 0 ], best[ 1 ] - other[ 1 ] ) > 1e-6 ) {

			e.s[ e.end ] = best;
			continue;

		}

		// An end on its own: thinning wore it back about half the line's width (and a pixel), from
		// the middle of its round end, where the line was drawn to.
		const length = Math.hypot( p[ 0 ] - other[ 0 ], p[ 1 ] - other[ 1 ] );
		const add = Math.max( 0, ( e.s.width ?? 1 ) / 2 + 1 );
		if ( length > 1e-6 ) e.s[ e.end ] = [ p[ 0 ] + ( p[ 0 ] - other[ 0 ] ) / length * add, p[ 1 ] + ( p[ 1 ] - other[ 1 ] ) / length * add ];

	}

}

// Where the lines through two lines cross, if it's within `reach` of both their nearer ends.
function crossing( s, o, reach ) {

	const d1x = s.b[ 0 ] - s.a[ 0 ], d1y = s.b[ 1 ] - s.a[ 1 ];
	const d2x = o.b[ 0 ] - o.a[ 0 ], d2y = o.b[ 1 ] - o.a[ 1 ];
	const den = d1x * d2y - d1y * d2x;
	if ( Math.abs( den ) < 1e-9 * Math.hypot( d1x, d1y ) * Math.hypot( d2x, d2y ) ) return null;
	// Nearly parallel: no crossing worth taking.
	if ( Math.abs( den ) / ( Math.hypot( d1x, d1y ) * Math.hypot( d2x, d2y ) ) < Math.sin( 10 * DEG ) ) return null;
	const t = ( ( o.a[ 0 ] - s.a[ 0 ] ) * d2y - ( o.a[ 1 ] - s.a[ 1 ] ) * d2x ) / den;
	const p = [ s.a[ 0 ] + d1x * t, s.a[ 1 ] + d1y * t ];
	const near = q => Math.min( Math.hypot( q.a[ 0 ] - p[ 0 ], q.a[ 1 ] - p[ 1 ] ), Math.hypot( q.b[ 0 ] - p[ 0 ], q.b[ 1 ] - p[ 1 ] ) );
	return near( s ) <= reach && near( o ) <= reach ? p : null;

}

// An arc as points along it, no farther apart than 5 degrees or than keeps it within a tenth of a
// pixel of the curve.
function arcPoints( arc ) {

	// From its ends as they are now (moved to meet others' ends), round its circle the way it went.
	const start = Math.atan2( arc.a[ 1 ] - arc.centre[ 1 ], arc.a[ 0 ] - arc.centre[ 0 ] );
	let sweep = Math.atan2( arc.b[ 1 ] - arc.centre[ 1 ], arc.b[ 0 ] - arc.centre[ 0 ] ) - start;
	while ( sweep - arc.sweep > Math.PI ) sweep -= 2 * Math.PI;
	while ( arc.sweep - sweep > Math.PI ) sweep += 2 * Math.PI;
	const steps = Math.max( 2, Math.ceil( Math.abs( sweep ) / Math.min( 5 * DEG, 2 * Math.acos( Math.max( - 1, 1 - 0.1 / arc.radius ) ) || 5 * DEG ) ) );
	const on = t => [ arc.centre[ 0 ] + Math.cos( t ) * arc.radius, arc.centre[ 1 ] + Math.sin( t ) * arc.radius ];
	const points = [ arc.a ];
	for ( let i = 1; i < steps; i ++ ) points.push( on( start + sweep * i / steps ) );
	points.push( arc.b );
	return points;

}

// --- the whole of it ---------------------------------------------------------------------------------

export function traceImage( gray, width, height, options = {}, progress = () => {} ) {

	const started = Date.now();
	const o = { ...traceDefaults( width, height ), ...Object.fromEntries( Object.entries( options ).filter( ( [ , v ] ) => v !== undefined && v !== null ) ) };
	const w = width, h = height;
	const threshold = Number.isFinite( o.threshold ) ? o.threshold : Math.min( 200, otsu( gray ) );
	progress( 'Finding the ink', 0.05 );
	const ink = new Uint8Array( w * h );
	let inkCount = 0;
	for ( let i = 0; i < ink.length; i ++ ) if ( gray[ i ] <= threshold ) {

		ink[ i ] = 1;
		inkCount ++;

	}

	// Mostly ink: a negative (white lines on dark), turned the right way.
	if ( inkCount > ink.length / 2 ) {

		for ( let i = 0; i < ink.length; i ++ ) ink[ i ] = 1 - ink[ i ];
		inkCount = ink.length - inkCount;

	}

	progress( 'Sorting lines from lettering and specks', 0.15 );
	const { label, boxes } = marksOf( ink, w, h, o.minSize );
	progress( 'Measuring line weights', 0.25 );
	const distance = distanceOf( ink, w, h );
	progress( 'Thinning the lines', 0.35 );
	const skeleton = thin( ink, w, h );
	// A typical line's width: twice the median distance from paper along the thinned lines (px).
	const sample = [];
	for ( let i = 0; i < skeleton.length; i += Math.max( 1, Math.floor( skeleton.length / 20000 ) ) ) sample.push( distance[ skeleton[ i ] ] );
	sample.sort( ( a, b ) => a - b );
	const stroke = Math.max( 1, 2 * ( sample[ sample.length >> 1 ] ?? 3 ) / 3 - 1 );
	const tolerance = o.tolerance ?? Math.max( 1.25, stroke * 0.6 ) * ( o.tolerancePerStroke ?? 1 );
	const gap = o.gap ?? Math.max( 3, stroke * 3 );
	progress( 'Following the lines', 0.55 );
	const chains = chainsOf( skeleton, ink, w );
	// Whiskers off a line (thinning leaves them at corners and in blobs) out first.
	const spur = Math.max( 3, stroke * 2 );
	const kept = chains.filter( c => {

		if ( c.closed || ( c.from && c.to ) || ( ! c.from && ! c.to ) ) return true;
		return c.pixels.length + 1 >= spur;

	} );
	const paths = joinThrough( kept, w, Math.max( 6, stroke * 4 ) );

	progress( 'Fitting straight lines and arcs', 0.7 );
	const maxRadius = Math.max( w, h ) * 2;
	const pieces = [];
	const circles = [];
	for ( const path of paths ) {

		const points = path.points;
		if ( points.length < 2 ) continue;
		// Weight and mark from the ink under it.
		let thick = 0, mark = 0;
		for ( const p of path.pixels ) {

			thick += distance[ p ];
			if ( ! mark && label[ p ] ) mark = label[ p ];

		}

		const width = path.pixels.length ? 2 * thick / path.pixels.length / 3 - 1 : stroke;
		const heavy = width >= stroke * 1.6 && width - stroke >= 1.5;
		const tag = s => ( { ...s, heavy, width, mark } );
		if ( path.closed ) {

			const c = fitCircle( points );
			if ( c && c.worst <= tolerance && c.radius >= 1.5 ) {

				circles.push( { centre: c.centre, radius: c.radius, heavy, mark, kind: 'circle' } );
				continue;

			}

			// Cut at the point farthest from its first.
			let far = 0, best = - 1;
			for ( let i = 1; i < points.length; i ++ ) {

				const d = Math.hypot( points[ i ][ 0 ] - points[ 0 ][ 0 ], points[ i ][ 1 ] - points[ 0 ][ 1 ] );
				if ( d > best ) {

					best = d;
					far = i;

				}

			}

			for ( const run of [ points.slice( 0, far + 1 ), [ ...points.slice( far ), points[ 0 ] ] ] ) {

				for ( const s of fitPieces( run, tolerance, maxRadius, 8 ) ) pieces.push( tag( s ) );

			}

			continue;

		}

		for ( const s of fitPieces( points, tolerance, maxRadius, 8 ) ) pieces.push( tag( s ) );

	}

	// Lettering: a mark (or what's left of one once specks are out) no bigger than textSize across
	// whose pieces are all short is letters, a symbol or a speck; and a bigger mark made only of
	// pieces no longer than a letter is a word (letters that touch).
	const longest = new Map();
	const pieceLength = s => s.kind === 'arc' ? Math.abs( s.sweep ) * s.radius : s.kind === 'circle' ? 2 * Math.PI * s.radius : lengthOf( s );
	for ( const s of [ ...pieces, ...circles ] ) longest.set( s.mark, Math.max( longest.get( s.mark ) ?? 0, pieceLength( s ) ) );
	const isText = s => {

		const box = boxes[ s.mark ];
		if ( ! box ) return false;
		if ( box.size < o.textSize ) return true;
		const short = Math.min( box.x1 - box.x0, box.y1 - box.y0 ) + 1;
		return short < o.textSize * 1.5 && box.size < o.textSize * 16 && longest.get( s.mark ) < o.textSize * 0.9;

	};

	// A dash: a small mark that's one short straight stroke (a dashed or centre line's), kept as a
	// line so it joins the dashes beside it; one that joins none is lettering after all (below).
	const pieceCount = new Map();
	for ( const s of pieces ) pieceCount.set( s.mark, ( pieceCount.get( s.mark ) ?? 0 ) + 1 );
	const isDash = s => {

		const box = boxes[ s.mark ];
		if ( ! box || s.kind !== 'line' || pieceCount.get( s.mark ) !== 1 ) return false;
		const short = Math.min( box.x1 - box.x0, box.y1 - box.y0 ) + 1;
		return short <= Math.max( 3, stroke * 2.5 ) && lengthOf( s ) >= Math.max( 2 * short, box.size * 0.5 );

	};

	const lines = [];
	const arcs = [];
	for ( const s of pieces ) {

		s.dash = isDash( s );
		s.text = ! s.dash && isText( s );
		if ( s.text && ! o.keepText ) continue;
		( s.kind === 'arc' ? arcs : lines ).push( s );

	}

	for ( let i = circles.length - 1; i >= 0; i -- ) {

		circles[ i ].text = isText( circles[ i ] );
		if ( circles[ i ].text && ! o.keepText ) circles.splice( i, 1 );

	}

	progress( 'Joining lines that are one', 0.85 );
	let straight = lines.filter( s => lengthOf( s ) > 1e-6 );
	const square = squareOf( straight.filter( s => ! s.text ) );
	if ( o.square ) squareUp( straight, square, 1.5 * DEG );
	straight = joinCollinear( straight, { tolerance, gap, dashGap: Math.max( gap, o.textSize * 1.5 ) } );
	if ( o.square ) squareUp( straight, square, 1.5 * DEG );
	// Dashes that didn't make a dashed line: lettering (a hyphen, a 1, an I).
	for ( const s of straight ) if ( s.dash && lengthOf( s ) < o.textSize * 3 ) s.text = true;
	if ( ! o.keepText ) straight = straight.filter( s => ! s.text );
	const round = joinArcs( arcs, tolerance, gap );
	weldEnds( straight, round, Math.max( 2, stroke * 1.5 ) );
	// Short lines left on their own (bits of hatching, scan noise) out.
	const minLength = Math.max( 2, o.minSize );
	straight = straight.filter( s => lengthOf( s ) >= minLength || s.text );

	progress( 'Done', 1 );
	const out = [
		...straight.map( s => ( { kind: 'line', points: [ s.a, s.b ], closed: false, heavy: !! s.heavy, text: !! s.text } ) ),
		...round.map( s => {

			const points = arcPoints( s );
			return { kind: 'arc', points, closed: false, smooth: points.map( ( _, i ) => i ).slice( 1, - 1 ), heavy: !! s.heavy, text: !! s.text, centre: s.centre, radius: s.radius };

		} ),
	];
	return {
		lines: out,
		circles,
		square: square / DEG,
		stats: { threshold, stroke: Math.round( stroke * 10 ) / 10, tolerance: Math.round( tolerance * 100 ) / 100, ink: inkCount, lines: straight.filter( s => ! s.text ).length, arcs: round.filter( s => ! s.text ).length, circles: circles.filter( c => ! c.text ).length, lettering: out.filter( s => s.text ).length + circles.filter( c => c.text ).length, ms: Date.now() - started },
	};

}

// --- as a drawing --------------------------------------------------------------------------------------

// The layers a trace is put on: [ name, colour (#rrggbb), off to start with ].
export const TRACE_LAYERS = {
	heavy: [ 'Traced heavy lines', '#ffd166', false ],
	lines: [ 'Traced lines', '#7fdbff', false ],
	arcs: [ 'Traced arcs and circles', '#c3a6ff', false ],
	text: [ 'Traced lettering', '#9aa5b1', true ],
};

// A trace (traceImage's, in pixels) as a drawing as dxf.js gives one (parseDxf), in metres: x east
// of the picture's middle, y north of it, metresPerPixel each pixel. So makeUnderlay makes a CAD
// underlay of it, laid where the picture is.
export function traceDrawing( trace, { width, height, metresPerPixel } ) {

	const k = metresPerPixel;
	const at = ( [ x, y ] ) => [ ( x - width / 2 ) * k, ( height / 2 - y ) * k ];
	const layerOf = s => s.text ? TRACE_LAYERS.text[ 0 ] : s.kind === 'arc' || s.radius ? TRACE_LAYERS.arcs[ 0 ] : s.heavy ? TRACE_LAYERS.heavy[ 0 ] : TRACE_LAYERS.lines[ 0 ];
	const lines = trace.lines.map( s => ( { layer: layerOf( s ), points: s.points.map( at ), closed: !! s.closed, from: s.kind === 'arc' ? 'arc' : 'line', ...s.smooth?.length ? { smooth: s.smooth } : {} } ) );
	const circles = trace.circles.map( c => ( { layer: c.text ? TRACE_LAYERS.text[ 0 ] : TRACE_LAYERS.arcs[ 0 ], centre: at( c.centre ), radius: c.radius * k } ) );
	const used = new Set( [ ...lines, ...circles ].map( x => x.layer ) );
	const layers = Object.values( TRACE_LAYERS ).filter( ( [ name ] ) => used.has( name ) ).map( ( [ name, colour, off ] ) => ( { name, colour, on: ! off, frozen: false } ) );
	const half = [ width * k / 2, height * k / 2 ];
	return {
		lines,
		circles,
		points: [],
		texts: [],
		layers,
		extents: { min: [ - half[ 0 ], - half[ 1 ] ], max: [ half[ 0 ], half[ 1 ] ] },
		units: { key: 'm' },
	};

}
