// Round fields: the ones a sprinkler on wheels waters by walking round its middle, most of what's grown in western
// Kansas, Nebraska and the Texas panhandle. A crop map ( crop-map.js ) is in squares of about 30 m, so a circle comes out
// of it as steps; these find the circle that made them, and the ground, its colours and its rows then follow that.
//
// A ground's `rounds` are flat: metres east and north of its middle, and radius, three numbers a field. Plain sums, asked
// in the page, its workers and node ( scripts/test-round-fields.mjs ).

// How big one is (m): from a small corner's to the ones that fill a square mile.
const LEAST = 230;
export const MOST = 860;
const WAYS = 48, AROUND = Array.from( { length: WAYS }, ( _, k ) => [ Math.cos( k * 2 * Math.PI / WAYS ), Math.sin( k * 2 * Math.PI / WAYS ) ] );

// How much of its edge has to show. A sprinkler as long as a quarter of a square mile takes is by far the likeliest, then
// one for a whole square mile; the field next to it often grows the same, and hides some of it.
const needs = r => r > 365 && r < 425 ? 0.52 : r > 330 ? 0.64 : 0.76;
// Between north, east, south and west is where a circle leaves the corners of its square, and a square field doesn't.
const corner = k => k % 12 >= 3 && k % 12 <= 9, CORNERS = 0.62;
const rank = k => k % 12 === 5 || k % 12 === 8 ? 0 : corner( k ) ? 1 : 2;

/**
 * The circles in a picture of what's grown.
 * @param picture { wide, high, data }: a class at each square, 255 where nothing's known; size: metres to a square
 * @returns [ { x, y, r } ] in its squares, a square's middle on the whole number
 */
export function findRounds( { wide, high, data }, size ) {

	const at = ( x, y ) => { const c = Math.round( x ), r = Math.round( y ); return c >= 0 && r >= 0 && c < wide && r < high ? data[ r * wide + c ] : 255; };
	// How much of the way round something ends at it: one crop just inside and another just outside, and one of them goes on.
	const edged = ( x, y, r ) => {

		let hits = 0, known = 0, turned = 0, corners = 0;
		for ( let k = 0; k < WAYS; k ++ ) {

			const [ dx, dy ] = AROUND[ k ], out = at( x + dx * ( r + 1 ), y + dy * ( r + 1 ) ), inside = at( x + dx * ( r - 1 ), y + dy * ( r - 1 ) );
			if ( out === 255 || inside === 255 ) continue;
			known ++;
			if ( corner( k ) ) corners ++;
			if ( inside === out || inside !== at( x + dx * ( r - 2.7 ), y + dy * ( r - 2.7 ) ) && out !== at( x + dx * ( r + 2.7 ), y + dy * ( r + 2.7 ) ) ) continue;
			hits ++;
			if ( corner( k ) ) turned ++;

		}

		return known < WAYS * 0.55 || turned < corners * CORNERS ? 0 : hits / known;

	};

	// (The same, over the whole picture at every size: by offsets worked out once, with room round the picture, a few ways first.)
	const found = [], r0 = LEAST / size, sizes = Math.ceil( ( MOST - LEAST ) / size ) + 1, room = Math.ceil( MOST / size ) + 5, line = wide + 2 * room;
	const board = new Uint8Array( line * ( high + 2 * room ) ).fill( 255 );
	for ( let y = 0; y < high; y ++ ) board.set( data.subarray( y * wide, ( y + 1 ) * wide ), ( y + room ) * line + room );
	const order = [ ...AROUND.keys() ].sort( ( a, b ) => rank( a ) - rank( b ) || a - b );
	const rings = Array.from( { length: sizes }, ( _, i ) => Int32Array.from( order.flatMap( k => [ 1.2, - 1.2, - 2.9, 2.9 ].map( gap => Math.round( AROUND[ k ][ 1 ] * ( r0 + i + gap ) ) * line + Math.round( AROUND[ k ][ 0 ] * ( r0 + i + gap ) ) ) ) ) );
	for ( let y = 0; y < high; y ++ ) for ( let x = 0; x < wide; x ++ ) for ( let i = 0; i < sizes; i ++ ) {

		const ring = rings[ i ], from = ( y + room ) * line + x + room, need = needs( ( r0 + i ) * size ) - 0.06;
		let hits = 0, known = 0, k = 0;
		for ( ; k < WAYS; k ++ ) {

			if ( ( k === 8 || k === 28 ) && hits < known * ( k === 8 ? 0.6 : CORNERS - 0.05 ) ) break;
			const out = board[ from + ring[ k * 4 ] ], inside = board[ from + ring[ k * 4 + 1 ] ];
			if ( out === 255 || inside === 255 ) continue;
			known ++;
			if ( inside !== out && ( inside === board[ from + ring[ k * 4 + 2 ] ] || out === board[ from + ring[ k * 4 + 3 ] ] ) ) hits ++;

		}

		if ( k === WAYS && known > WAYS * 0.55 && hits >= known * need ) found.push( { x, y, r: r0 + i, score: hits / known } );

	}

	// (The best of each, tried a quarter of a square at a time; a big one before a small one as good, as more says so.)
	const worth = one => one.score + Math.min( 0.1, one.r * size / 8000 );
	found.sort( ( a, b ) => worth( b ) - worth( a ) );
	const kept = [], tried = [];
	const over = ( a, b ) => a.r + b.r - Math.hypot( a.x - b.x, a.y - b.y );
	for ( const one of found ) {

		if ( tried.some( b => Math.hypot( one.x - b.x, one.y - b.y ) < 2.5 && Math.abs( one.r - b.r ) < 2.5 ) || kept.some( b => over( one, b ) > 3.5 ) ) continue;
		tried.push( one );
		const best = settle( one );
		if ( best.score < needs( best.r * size ) || ! oneField( best ) || kept.some( b => over( best, b ) > Math.max( 1.5, Math.min( best.r, b.r ) * 0.1 ) ) ) continue;
		kept.push( best );

	}

	return kept.map( ( { x, y, r } ) => ( { x, y, r } ) );

	// Where it really lies: the circle most of the squares along the edge are on the right side of.
	function settle( { x, y, r } ) {

		// (What's grown in from the edge, each way.)
		const inner = AROUND.map( ( [ dx, dy ] ) => at( x + dx * ( r - 2.6 ), y + dy * ( r - 2.6 ) ) ), near = [];
		for ( let q = Math.floor( y - r - 3 ); q <= y + r + 3; q ++ ) for ( let p = Math.floor( x - r - 3 ); p <= x + r + 3; p ++ ) {

			const off = Math.hypot( p - x, q - y );
			if ( Math.abs( off - r ) > 2.8 ) continue;
			const id = at( p, q ), way = Math.round( ( Math.atan2( q - y, p - x ) / Math.PI / 2 + 1 ) * WAYS ) % WAYS;
			// (A side where the field over it grows the same says nothing.)
			if ( id === 255 || at( x + AROUND[ way ][ 0 ] * ( r + 1.8 ), y + AROUND[ way ][ 1 ] * ( r + 1.8 ) ) === inner[ way ] ) continue;
			near.push( p, q, id === inner[ way ] ? 1 : - 1 );

		}

		let best = { x, y, r, right: - Infinity };
		// (A step at a time to whichever's better, for as long as one is.)
		for ( const step of [ 0.8, 0.4, 0.15 ] ) for ( let tries = 0, from = null; tries < 6 && from !== best; tries ++ ) {

			from = best;
			for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( let c = - 1; c <= 1; c ++ ) {

				const X = from.x + a * step, Y = from.y + b * step, R = from.r + c * step;
				let right = 0;
				// (Counted by how far over the line, up to a square: a fit between squares.)
				for ( let i = 0; i < near.length; i += 3 ) { const dx = near[ i ] - X, dy = near[ i + 1 ] - Y, over = R - Math.sqrt( dx * dx + dy * dy ); right += ( over > 1 ? 1 : over < - 1 ? - 1 : over ) * near[ i + 2 ]; }
				if ( right > best.right + 1e-9 ) best = { x: X, y: Y, r: R, right };

			}

		}

		return { ...best, score: edged( best.x, best.y, best.r ) };

	}

	// Whether it's a field or two inside ( or three ), and not a patchwork that happens to end round.
	function oneField( { x, y, r } ) {

		const tally = new Map();
		let all = 0;
		for ( let q = Math.ceil( y - r + 1 ); q <= y + r - 1; q ++ ) for ( let p = Math.ceil( x - r + 1 ); p <= x + r - 1; p ++ ) {

			const id = Math.hypot( p - x, q - y ) < r - 1 ? at( p, q ) : 255;
			if ( id === 255 ) continue;
			tally.set( id, ( tally.get( id ) ?? 0 ) + 1 );
			all ++;

		}

		const top = [ ...tally.values() ].sort( ( a, b ) => b - a );
		return all > 0 && ( ( top[ 0 ] ?? 0 ) + ( top[ 1 ] ?? 0 ) + ( top[ 2 ] ?? 0 ) ) / all > 0.75;

	}

}

/**
 * A grid of farms with its round fields made good: each filled to its edge and no further, the specks a satellite saw
 * wrong taken out, and the line between two crops on one field smoothed.
 * @param farm a FARMS index at each cell, changed; rounds [ { x, y, r } ] in cells; speck: cells to a square of the picture it came from
 * @returns which cells are in a round field
 */
export function fillRounds( farm, { columns, rows }, rounds, speck = 3 ) {

	const was = farm.slice(), inside = new Uint8Array( farm.length );
	const cells = ( { x, y, r }, more, take ) => {

		for ( let q = Math.max( 0, Math.ceil( y - r - more ) ); q <= Math.min( rows - 1, y + r + more ); q ++ ) for ( let p = Math.max( 0, Math.ceil( x - r - more ) ); p <= Math.min( columns - 1, x + r + more ); p ++ ) {

			const off = Math.hypot( p - x, q - y ) - r;
			if ( off < more ) take( q * columns + p, off, p, q );

		}

	};

	for ( const round of rounds ) cells( round, 0, i => { inside[ i ] = 1; } );
	for ( const round of rounds ) {

		const { x, y, r } = round, tally = new Map();
		let all = 0;
		cells( round, - speck, i => { tally.set( was[ i ], ( tally.get( was[ i ] ) ?? 0 ) + 1 ); all ++; } );
		if ( ! all ) continue;
		const most = [ ...tally ].reduce( ( a, b ) => b[ 1 ] > a[ 1 ] ? b : a )[ 0 ], real = new Set( [ ...tally ].filter( ( [ , n ] ) => n > all * 0.12 ).map( ( [ id ] ) => id ) );
		// (Whatever most of the picture's squares round it say.)
		const reach = Math.round( speck * 2 );
		cells( round, 0, ( i, off, p, q ) => {

			if ( real.size < 2 ) { farm[ i ] = most; return; }
			const near = new Map();
			let best = most, votes = 0;
			for ( let b = - reach; b <= reach; b += speck ) for ( let a = - reach; a <= reach; a += speck ) {

				const c = Math.round( p + a ), d = Math.round( q + b );
				if ( c < 0 || d < 0 || c >= columns || d >= rows || Math.hypot( c - x, d - y ) > r - speck * 0.7 ) continue;
				const id = was[ d * columns + c ];
				if ( ! real.has( id ) ) continue;
				const n = ( near.get( id ) ?? 0 ) + 1;
				near.set( id, n );
				if ( n > votes ) { votes = n; best = id; }

			}

			farm[ i ] = best;

		} );
		// (A square of the picture that's half in it and half out was seen as either, or as some third thing: just past the line it's what's beyond.)
		cells( round, speck * 1.6, ( i, off, p, q ) => {

			if ( off < 0 || inside[ i ] ) return;
			const far = ( r + speck * 2.2 ) / ( r + off ), c = Math.round( x + ( p - x ) * far ), d = Math.round( y + ( q - y ) * far );
			if ( c >= 0 && d >= 0 && c < columns && d < rows && ! inside[ d * columns + c ] ) farm[ i ] = was[ d * columns + c ];

		} );

	}

	return inside;

}

/** The circle a field the open map draws is, { x, y, r, whole: all of it, not cut across by a map tile's side }, or null: it's some other shape. */
export function roundRing( ring ) {

	const on = ring.filter( ( p, i ) => {

		const cut = q => Math.abs( p[ 0 ] - q[ 0 ] ) < 0.15 || Math.abs( p[ 1 ] - q[ 1 ] ) < 0.15, a = ring[ ( i + ring.length - 1 ) % ring.length ], b = ring[ ( i + 1 ) % ring.length ];
		return ! ( cut( a ) && Math.hypot( p[ 0 ] - a[ 0 ], p[ 1 ] - a[ 1 ] ) > 60 ) && ! ( cut( b ) && Math.hypot( p[ 0 ] - b[ 0 ], p[ 1 ] - b[ 1 ] ) > 60 );

	} );
	if ( on.length < 9 ) return null;
	// (Least squares: x² + y² = 2ax + 2by + c.)
	const mx = on.reduce( ( s, p ) => s + p[ 0 ], 0 ) / on.length, my = on.reduce( ( s, p ) => s + p[ 1 ], 0 ) / on.length;
	let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0, zz = 0;
	for ( const p of on ) { const x = p[ 0 ] - mx, y = p[ 1 ] - my, z = x * x + y * y; xx += x * x; xy += x * y; yy += y * y; xz += x * z; yz += y * z; zz += z; }
	const det = 2 * ( xx * yy - xy * xy );
	if ( ! ( Math.abs( det ) > 1e-6 ) ) return null;
	const a = ( xz * yy - yz * xy ) / det, b = ( yz * xx - xz * xy ) / det, r = Math.sqrt( a * a + b * b + zz / on.length ), x = mx + a, y = my + b;
	if ( ! ( r > 60 && r < 1500 ) || on.some( p => Math.abs( Math.hypot( p[ 0 ] - x, p[ 1 ] - y ) - r ) > Math.max( 4, r * 0.03 ) ) ) return null;
	// (Most of the way round, or it's only a bend in a field's side. A tile's cut across it is no matter: every side but those is on the circle.)
	const ways = on.map( p => Math.atan2( p[ 1 ] - y, p[ 0 ] - x ) ).sort( ( p, q ) => p - q );
	const open = ways.reduce( ( most, way, i ) => Math.max( most, ( i + 1 < ways.length ? ways[ i + 1 ] : ways[ 0 ] + 2 * Math.PI ) - way ), 0 );
	const whole = open < 0.9;
	return whole || on.length < ring.length && open < Math.PI * 1.1 ? { x, y, r, whole } : null;

}

export const circleOf = ( { x, y, r } ) => Array.from( { length: 72 }, ( _, k ) => [ x + r * Math.cos( k * Math.PI / 36 ), y + r * Math.sin( k * Math.PI / 36 ) ] );

/**
 * The edge of a round field a spot is close to.
 * @returns { off: metres outside it ( less than 0: in it ), e, n: which way is out }, or null
 */
export function edgeBy( rounds, e, n, reach ) {

	let best = null;
	for ( let k = 0; k < ( rounds?.length ?? 0 ); k += 3 ) {

		const x = e - rounds[ k ], y = n - rounds[ k + 1 ], r = rounds[ k + 2 ];
		if ( Math.abs( x ) > r + reach || Math.abs( y ) > r + reach ) continue;
		const far = Math.hypot( x, y ), off = far - r;
		// (Between two that touch, the one it's in.)
		if ( Math.abs( off ) >= reach ) continue;
		if ( ! best || ( off < 0 && best.off < 0 || off >= 0 && best.off >= 0 ? Math.abs( off ) < Math.abs( best.off ) : off < 0 ) ) best = { off, e: x / far, n: y / far };

	}

	return best;

}

// A cell's corner is this much of its width from its middle: a spot moved so far from an edge is in a cell on its own side of it.
const CORNER = 0.72;

/** A spot, moved clear of a round field's edge on the side it's on: whose cell says what's grown at the spot itself. */
export function clearOf( ground, e, n ) {

	const reach = ground.spacing * CORNER, edge = ground.rounds?.length ? edgeBy( ground.rounds, e, n, reach ) : null;
	if ( ! edge ) return null;
	const by = ( edge.off < 0 ? - reach : reach ) - edge.off;
	return [ e + edge.e * by, n + edge.n * by ];

}

/**
 * What's worked out at a ground's points ( colours, kinds of earth ), run together over a round field's edge by how much of
 * each point's own square is in it, so the edge is drawn as a curve and not as steps.
 * @param lists [ [ values, how many a point ] ], changed; skip( i ): a point to be left as it is
 */
export function softenEdges( ground, lists, skip = () => false ) {

	const { rounds, columns, rows, spacing, west, north } = ground;
	if ( ! rounds?.length ) return;
	const cell = ( e, n ) => { const c = Math.round( ( e - west ) / spacing ), r = Math.round( ( north - n ) / spacing ); return c >= 0 && r >= 0 && c < columns && r < rows ? r * columns + c : - 1; };
	const was = lists.map( ( [ list ] ) => list.slice() ), reach = spacing * 0.6, away = spacing * ( CORNER + 0.5 );
	for ( let k = 0; k < rounds.length; k += 3 ) {

		const E = rounds[ k ], N = rounds[ k + 1 ], R = rounds[ k + 2 ];
		for ( let r = Math.max( 0, Math.floor( ( north - N - R ) / spacing ) - 1 ); r <= Math.min( rows - 1, ( north - N + R ) / spacing + 1 ); r ++ ) for ( let c = Math.max( 0, Math.floor( ( E - R - west ) / spacing ) - 1 ); c <= Math.min( columns - 1, ( E + R - west ) / spacing + 1 ); c ++ ) {

			const x = west + c * spacing - E, y = north - r * spacing - N, far = Math.hypot( x, y ), off = far - R, i = r * columns + c;
			if ( Math.abs( off ) > reach || skip( i ) ) continue;
			const at = by => cell( E + x / far * ( R + by ), N + y / far * ( R + by ) ), a = at( - away ), b = at( away );
			if ( a < 0 || b < 0 || skip( a ) || skip( b ) ) continue;
			const share = 0.5 - off / reach / 2;
			lists.forEach( ( [ list, many ], l ) => { for ( let q = 0; q < many; q ++ ) list[ i * many + q ] = was[ l ][ b * many + q ] + ( was[ l ][ a * many + q ] - was[ l ][ b * many + q ] ) * share; } );

		}

	}

}

/** The round fields whose edge comes through a box [ e0, n0, e1, n1 ], or close by it. */
export function roundsBy( rounds, [ e0, n0, e1, n1 ], by = 20 ) {

	const out = [];
	for ( let k = 0; k < ( rounds?.length ?? 0 ); k += 3 ) {

		const [ e, n, r ] = [ rounds[ k ], rounds[ k + 1 ], rounds[ k + 2 ] ], far = Math.hypot( Math.max( e - e0, e1 - e ), Math.max( n - n0, n1 - n ) );
		if ( Math.hypot( e - Math.max( e0, Math.min( e1, e ) ), n - Math.max( n0, Math.min( n1, n ) ) ) < r + by && far > r - by ) out.push( e, n, r );

	}

	return out;

}

/**
 * The round fields a satellite's plain picture of what's farmed shows, where no map says more: whole circles of it in the desert.
 * @param farmed( i ): whether a cell is; cells `spacing` metres wide
 * @returns [ { x, y, r } ] in cells
 */
export function roundsFarmed( farmed, { columns, rows, spacing } ) {

	const by = Math.max( 1, Math.round( 30 / spacing ) ), mid = by >> 1, wide = Math.floor( columns / by ), high = Math.floor( rows / by ), data = new Uint8Array( wide * high );
	let n = 0;
	for ( let y = 0; y < high; y ++ ) for ( let x = 0; x < wide; x ++ ) if ( farmed( ( y * by + mid ) * columns + x * by + mid ) ) { data[ y * wide + x ] = 1; n ++; }
	// (Hardly any, or hardly anything else: none to be told.)
	if ( n < 200 || n > data.length * 0.97 ) return [];
	return findRounds( { wide, high, data }, by * spacing ).filter( ( { x, y, r } ) => {

		let all = 0, sown = 0;
		for ( let q = Math.max( 0, Math.ceil( y - r ) ); q <= Math.min( high - 1, y + r ); q ++ ) for ( let p = Math.max( 0, Math.ceil( x - r ) ); p <= Math.min( wide - 1, x + r ); p ++ ) if ( Math.hypot( p - x, q - y ) < r ) { all ++; sown += data[ q * wide + p ]; }
		return sown > all * 0.85;

	} ).map( ( { x, y, r } ) => ( { x: x * by + mid, y: y * by + mid, r: r * by } ) );

}

/** Each cell of a grid that's in a round field, or up to `past` metres outside one: take( its index, metres outside, the cell a little further out or -1 ). */
export function overRounds( rounds, { columns, rows, spacing, west, north }, past, take ) {

	for ( let k = 0; k < rounds.length; k += 3 ) {

		const x = ( rounds[ k ] - west ) / spacing, y = ( north - rounds[ k + 1 ] ) / spacing, r = rounds[ k + 2 ] / spacing, more = past / spacing;
		for ( let q = Math.max( 0, Math.ceil( y - r - more ) ); q <= Math.min( rows - 1, y + r + more ); q ++ ) for ( let p = Math.max( 0, Math.ceil( x - r - more ) ); p <= Math.min( columns - 1, x + r + more ); p ++ ) {

			const far = Math.hypot( p - x, q - y );
			if ( far >= r + more ) continue;
			const by = ( r + more * 1.3 ) / Math.max( far, 0.01 ), c = Math.round( x + ( p - x ) * by ), d = Math.round( y + ( q - y ) * by );
			take( q * columns + p, ( far - r ) * spacing, far > r && c >= 0 && d >= 0 && c < columns && d < rows ? d * columns + c : - 1 );

		}

	}

}
