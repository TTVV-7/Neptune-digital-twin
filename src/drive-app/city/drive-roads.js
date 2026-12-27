import { offsetOf } from './wonders.js';

// The famous roads and race tracks among the wonders (wonders.js: `drive`): the Stelvio Pass, the coast road at Big Sur,
// the Nordschleife, Spa. Each one's line, heights, widths and leans, baked by scripts/wonders/drives.py from OpenStreetMap
// and the open elevation tiles, come here in one file; the squares built from the map (place.js) are set to it, and
// drive-build.js draws it whole. Plain data and sums only: the page, the background workers and node all read it.

const roads = new Map();
/** Its road. read( path ): a site file's bytes. Every list has a number for each point along it, in m. */
export function driveRoad( wonder, read ) {

	if ( ! roads.has( wonder.id ) ) roads.set( wonder.id, ( async () => unpackRoad( JSON.parse( new TextDecoder().decode( await read( `/cities/wonders/${ wonder.id }-road.json` ) ) ) ) )().catch( err => { roads.delete( wonder.id ); throw err; } ) );
	return roads.get( wonder.id );

}

export function unpackRoad( file ) {

	const sum = ( list, by ) => { let at = 0; return Float64Array.from( list, step => ( at += step ) / by ); }, p = file.points;
	const road = { loop: file.loop, long: file.long, names: file.names, spans: file.spans, count: p.along.length, along: sum( p.along, 1 ), east: sum( p.east, 100 ), north: sum( p.north, 100 ), high: sum( p.high, 100 ), half: sum( p.wide, 200 ), bank: sum( p.bank, 1000 ), turn: sum( p.turn, 1e4 ), left: sum( p.left, 10 ), right: sum( p.right, 10 ) };
	const n = road.count, bridge = road.bridge = new Uint8Array( n ), bowl = road.bowl = new Float32Array( n );
	for ( const [ a, b ] of road.spans ) bridge.fill( 1, a, b + 1 );
	// (Where it's in a tunnel: from point to point, and the hill over it, at ROOF m to its left, over its middle's own height.)
	road.bores = file.bores ?? [];
	const bore = road.bore = new Uint8Array( n );
	for ( const { from, to } of road.bores ) bore.fill( 1, from, to + 1 );
	// (The two bends driven in a concrete gutter: how far (m) their inner edge lies under the rest.)
	for ( const [ i, name ] of road.names ) if ( /karussell/i.test( name ) ) {

		const next = road.names.find( other => other[ 0 ] > i )?.[ 0 ] ?? n, deep = /mini|klein/i.test( name ) ? 0.75 : 1.5;
		for ( let k = Math.max( 0, i - 6 ); k < Math.min( n, next + 6 ); k ++ ) bowl[ k ] = deep * ease( ( Math.abs( road.turn[ k ] ) - 0.013 ) / 0.01 );

	}
	return road;

}

/** How far to the left of a tunnel's middle its hill's height is known (drives.py). */
export const ROOF = [ 30, 22, 15, 9, 4.5, 0, - 4.5, - 9, - 15, - 22, - 30 ];

export const ease = v => { const t = Math.min( 1, Math.max( 0, v ) ); return t * t * ( 3 - 2 * t ); };

/** How high its surface is `across` m to the left of its middle at a point, over the middle's own height. */
export const crossAt = ( road, i, across ) => - road.bank[ i ] * across - ( road.bowl[ i ] ? road.bowl[ i ] * ease( ( across * Math.sign( road.turn[ i ] ) - 0.4 ) / ( road.half[ i ] - 1.2 ) ) : 0 );
/** How far under its middle the lowest of it lies. */
const lowest = ( road, i ) => Math.abs( road.bank[ i ] ) * road.half[ i ] + road.bowl[ i ];

/** The road on a place's own flat map: { x, y } m east and north of the place's middle; near( x, y, reach ) the nearest spot on it. */
export function layRoad( road, wonder, at, cos ) {

	const { east, north, wide } = offsetOf( wonder, at, cos ), n = road.count, x = new Float64Array( n ), y = new Float64Array( n );
	for ( let i = 0; i < n; i ++ ) { x[ i ] = road.east[ i ] * wide - east; y[ i ] = road.north[ i ] - north; }
	const CELL = 40, cells = new Map(), last = road.loop ? n : n - 1;
	for ( let i = 0; i < last; i ++ ) {

		const j = ( i + 1 ) % n;
		for ( let cx = Math.floor( Math.min( x[ i ], x[ j ] ) / CELL ); cx <= Math.floor( Math.max( x[ i ], x[ j ] ) / CELL ); cx ++ ) for ( let cy = Math.floor( Math.min( y[ i ], y[ j ] ) / CELL ); cy <= Math.floor( Math.max( y[ i ], y[ j ] ) / CELL ); cy ++ ) {

			const key = cx * 65536 + cy;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( i );

		}

	}

	const spot = ( i, px, py ) => { const j = ( i + 1 ) % n, ex = x[ j ] - x[ i ], ey = y[ j ] - y[ i ], t = Math.min( 1, Math.max( 0, ( ( px - x[ i ] ) * ex + ( py - y[ i ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); return { i, t, d: Math.hypot( px - x[ i ] - ex * t, py - y[ i ] - ey * t ), left: ex * ( py - y[ i ] ) - ey * ( px - x[ i ] ) > 0 }; };
	return {
		road, x, y, slopes: slopesOf( wonder ),
		near( px, py, reach = CELL ) {

			let best = null;
			const over = Math.ceil( reach / CELL ), cx = Math.floor( px / CELL ), cy = Math.floor( py / CELL );
			for ( let a = - over; a <= over; a ++ ) for ( let b = - over; b <= over; b ++ ) for ( const i of cells.get( ( cx + a ) * 65536 + cy + b ) ?? [] ) { const s = spot( i, px, py ); if ( s.d <= reach && ( ! best || s.d < best.d ) ) best = s; }
			return best;

		},
		/** How high the road is at a spot on it (m over the wonder's level), or null off it. */
		heightAt( px, py, past = 0.6 ) {

			const s = this.near( px, py, 14 );
			if ( ! s ) return null;
			const j = ( s.i + 1 ) % n, half = road.half[ s.i ] + ( road.half[ j ] - road.half[ s.i ] ) * s.t;
			if ( s.d > half + past ) return null;
			const across = Math.min( s.d, half ) * ( s.left ? 1 : - 1 ), a = road.high[ s.i ] + crossAt( road, s.i, across ), b = road.high[ j ] + crossAt( road, j, across );
			return a + ( b - a ) * s.t;

		},
	};

}

// How far under the road's edge the ground is laid (m).
export const UNDER = 0.24;

/** How steeply (m to the metre) the land's banked down from a wonder's road, and cut up over it; mend.py's carve is told the same. */
export const slopesOf = wonder => ( { bank: wonder.slopes?.[ 0 ] ?? 1.05, cut: wonder.slopes?.[ 1 ] ?? 1.25, gullies: !! wonder.masonry } );
const BORED = 6;	// (and beside a tunnel, under the rock laid over it)

/** A square's heights set to the road (as mend.py's carve does the country round): cut into the slope over it, banked up from the one below, and under all of it. */
export function setLand( laid, heights, { columns, rows, spacing, half } ) {

	const { road, x, y, slopes } = laid, n = road.count, FAR = 42, all = columns * rows, cap = new Float32Array( all ).fill( Infinity );
	// Each spot no lower than a bank down from the road over it, nor higher than a cut up from the road under it (and how far, m, it is from those two).
	const low = new Float32Array( all ).fill( - Infinity ), top = new Float32Array( all ).fill( Infinity ), nearest = slopes.gullies ? new Float32Array( all ).fill( Infinity ) : null, spanned = new Uint8Array( slopes.gullies ? all : 0 ), lowOff = new Float32Array( all ), topOff = new Float32Array( all );
	for ( let i = 0; i < ( road.loop ? n : n - 1 ); i ++ ) {

		const j = ( i + 1 ) % n, ex = x[ j ] - x[ i ], ey = y[ j ] - y[ i ], l2 = ex * ex + ey * ey || 1;
		const c0 = Math.max( 0, Math.ceil( ( Math.min( x[ i ], x[ j ] ) - FAR + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.floor( ( Math.max( x[ i ], x[ j ] ) + FAR + half ) / spacing ) );
		const r0 = Math.max( 0, Math.ceil( ( half - Math.max( y[ i ], y[ j ] ) - FAR ) / spacing ) ), r1 = Math.min( rows - 1, Math.floor( ( half - Math.min( y[ i ], y[ j ] ) + FAR ) / spacing ) );
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

			const px = - half + c * spacing, py = half - r * spacing, t = Math.min( 1, Math.max( 0, ( ( px - x[ i ] ) * ex + ( py - y[ i ] ) * ey ) / l2 ) ), d = Math.hypot( px - x[ i ] - ex * t, py - y[ i ] - ey * t ), k = r * columns + c;
			if ( d >= FAR ) continue;
			const high = road.high[ i ] + ( road.high[ j ] - road.high[ i ] ) * t;
			if ( d < road.half[ i ] + 1.2 + spacing ) cap[ k ] = Math.min( cap[ k ], high - ( road.bridge[ i ] ? 2.5 : UNDER + lowest( road, i ) ) );
			// (A bridge's own gully isn't banked up from its two ends.)
			if ( nearest && d < nearest[ k ] ) { nearest[ k ] = d; spanned[ k ] = road.bridge[ i ] && t > 0 && t < 1 ? 1 : 0; }
			if ( road.bridge[ i ] ) continue;
			const bed = high - UNDER - lowest( road, i ), off = Math.max( 0, d - road.half[ i ] - ( ex * ( py - y[ i ] ) - ey * ( px - x[ i ] ) > 0 ? road.left[ i ] : road.right[ i ] ) - spacing * 0.6 );
			if ( bed - off * slopes.bank > low[ k ] ) { low[ k ] = bed - off * slopes.bank; lowOff[ k ] = off; }
			const cut = road.bore[ i ] ? BORED : slopes.cut;
			if ( bed + off * cut < top[ k ] ) { top[ k ] = bed + off * cut; topOff[ k ] = off; }

		}

	}

	const banks = [];
	for ( let k = 0; k < all; k ++ ) {

		// (Between two legs of a hairpin too close for either: one slope from the one to the other.)
		const was = heights[ k ];
		if ( nearest && spanned[ k ] ) low[ k ] = - Infinity;
		if ( low[ k ] <= top[ k ] ) heights[ k ] = Math.min( Math.max( heights[ k ], low[ k ] ), top[ k ] );
		else heights[ k ] = ( low[ k ] * topOff[ k ] + top[ k ] * lowOff[ k ] ) / ( lowOff[ k ] + topOff[ k ] || 1 ) + ( lowOff[ k ] + topOff[ k ] ? 0 : top[ k ] );
		heights[ k ] = Math.min( heights[ k ], cap[ k ] );
		if ( heights[ k ] !== was && cap[ k ] === Infinity && lowOff[ k ] > 0 && topOff[ k ] > 0 ) banks.push( k );

	}

	// (The cuts and banks made smooth, all but what's by the road itself: which stretch of it a spot goes by changes from one to the next, which left folds down them.)
	const next = new Float32Array( banks.length );
	for ( let pass = 0; pass < 10; pass ++ ) {

		banks.forEach( ( k, b ) => { const c = k % columns, r = ( k - c ) / columns; next[ b ] = c && r && c < columns - 1 && r < rows - 1 ? heights[ k ] * 0.4 + ( heights[ k - 1 ] + heights[ k + 1 ] + heights[ k - columns ] + heights[ k + columns ] ) * 0.15 : heights[ k ]; } );
		banks.forEach( ( k, b ) => { heights[ k ] = next[ b ]; } );

	}

}

// How far (m) past a square's edge its pieces go on: where it runs along the edge, the square beside it has to know of it too, or it plants trees on it.
const OVER = 20;

/** The pieces of it in a square, as place.js's streets are (road[ 6 ] 4: drawn by drive-build.js, not with the streets). */
export function piecesOf( { road, x, y }, half ) {

	const out = [], n = road.count, reach = half + OVER, inside = i => Math.abs( x[ i % n ] ) <= reach && Math.abs( y[ i % n ] ) <= reach;
	let run = null;
	const close = () => { if ( run && run.line.length > 3 ) out.push( [ run.line, + ( run.wide * 2 ).toFixed( 1 ), 'major', null, null, 0, 4 ] ); run = null; };
	for ( let i = 0; i < n + ( road.loop ? 1 : 0 ); i ++ ) {

		const k = i % n, p = [ Math.round( x[ k ] * 10 ), Math.round( y[ k ] * 10 ) ];
		if ( ! inside( i ) ) { close(); continue; }
		if ( run ) run.line.push( ...p ); else run = { line: p, wide: road.half[ k ] };
		run.wide = Math.max( run.wide, road.half[ k ] );
		if ( run.line.length > 48 ) { close(); run = { line: p, wide: road.half[ k ] }; }

	}

	close();
	return out;

}

/** A line of the map's with what lies on the road left out: the pieces of it further than `clear( i )` m off. */
export function besides( laid, line, clear ) {

	const out = [];
	let run = [];
	const end = () => { if ( run.length > 1 ) out.push( run ); run = []; };
	for ( let i = 1; i < line.length; i ++ ) {

		const [ x0, y0 ] = line[ i - 1 ], [ x1, y1 ] = line[ i ], steps = Math.max( 1, Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / 2.5 ) );
		for ( let k = i === 1 ? 0 : 1; k <= steps; k ++ ) {

			const p = [ x0 + ( x1 - x0 ) * k / steps, y0 + ( y1 - y0 ) * k / steps ], s = laid.near( ...p, 24 );
			if ( s && s.d < clear( s.i ) ) { if ( run.held ) run.push( run.held ); end(); continue; }
			// (Only the line's own corners, and where it's cut.)
			if ( k === steps || k === 0 || ! run.length ) { run.push( p ); run.held = null; } else run.held = p;

		}

	}

	end();
	return out;

}
