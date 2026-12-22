// A hand on the wheel for Hometown Heist (the 2D game, /heist/), for its test and its films: finds its way to the
// cash over the ground it can drive on, as the police find theirs to you. Runs in the page.
export function robot() {

	const S = 4, N = 190;
	let way = null, goal = null, back = 0, stuck = 0, last = 0;
	window.heist.drive( ( game, world ) => {

		const you = game.you, bag = game.bag, now = game.state.time, dt = Math.min( 0.05, Math.max( 0, now - last ) );
		last = now;
		if ( ! bag ) return { gas: 0.6, steer: 0, brake: false };
		if ( goal !== bag ) {

			goal = bag;
			const ox = Math.floor( bag.x / S ) - N, oy = Math.floor( bag.y / S ) - N, M = N * 2, far = new Uint16Array( M * M ).fill( 65535 ), line = [ N * M + N ];
			far[ line[ 0 ] ] = 0;
			for ( let h = 0; h < line.length; h ++ ) { const k = line[ h ], i = k % M, j = k / M | 0; for ( const [ a, b ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) { const p = i + a, q = j + b; if ( p < 1 || q < 1 || p >= M - 1 || q >= M - 1 || far[ q * M + p ] !== 65535 ) continue; const x = ( ox + p + 0.5 ) * S, y = ( oy + q + 0.5 ) * S; if ( ! ( world.bits( x, y ) & 4 ) || [ [ 3, 0 ], [ - 3, 0 ], [ 0, 3 ], [ 0, - 3 ] ].some( ( [ p, q ] ) => world.bits( x + p, y + q ) & 1 ) ) continue; far[ q * M + p ] = far[ k ] + 1; line.push( q * M + p ); } }
			way = { ox, oy, M, far };

		}

		let i = Math.floor( you.x / S ) - way.ox, j = Math.floor( you.y / S ) - way.oy, known = true;
		const v = Math.hypot( you.vx, you.vy );
		for ( let n = 0; n < 3 + v / 7; n ++ ) { let best = way.far[ j * way.M + i ] ?? 65535, bi = i, bj = j; for ( let b = - 1; b <= 1; b ++ ) for ( let a = - 1; a <= 1; a ++ ) { const f = way.far[ ( j + b ) * way.M + i + a ] ?? 65535; if ( f < best ) { best = f; bi = i + a; bj = j + b; } } if ( best === 65535 ) { known = n > 0; break; } i = bi; j = bj; }
		let tx = ( way.ox + i + 0.5 ) * S, ty = ( way.oy + j + 0.5 ) * S;
		if ( ! known ) { const s = world.streetAt( you.x, you.y, 200 ); if ( s ) { tx = s.x; ty = s.y; } }
		if ( Math.hypot( bag.x - you.x, bag.y - you.y ) < 14 ) { tx = bag.x; ty = bag.y; }
		const to = Math.atan2( ty - you.y, tx - you.x ) - you.a, off = Math.atan2( Math.sin( to ), Math.cos( to ) );
		stuck = v < 2 ? stuck + dt : 0;
		if ( stuck > 0.7 ) { back = 0.9; stuck = 0; }
		if ( back > 0 ) { back -= dt; return { gas: - 1, steer: - Math.sign( off ), brake: false }; }
		return { gas: Math.abs( off ) > 0.9 && v > 15 ? - 0.5 : 1, steer: Math.max( - 1, Math.min( 1, off * 2.4 ) ), brake: Math.abs( off ) > 0.7 && v > 13 };

	} );

}
