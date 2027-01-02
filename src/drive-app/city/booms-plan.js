// Where booms of logs and barges lie tied up along a working waterfront: on the water side of industrial ground, as on the Fraser
// and in Burrard Inlet, in rows of booms end to end with a pile at each corner, a loaded barge here and there. Plain sums: harbour.js
// draws them with the shapes its tugs tow (tows.js).

const SIZE = { logs: [ 19, 84 ], chips: [ 16.5, 62 ], gravel: [ 15.5, 58 ] };
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * @param yards the industrial grounds' rings ([ x, y, ... ] in dm)
 * @param wet( e, n ) whether it's water there, clear( e, n, margin ) whether nothing else has that spot of it (piers, docked ships)
 * @param logs whether it's a coast that floats its timber; half how far the square goes (m)
 * @returns [ { kind, at: [ e, n ], heading (degrees from north), size: [ across, along ], piles: [ [ e, n ] ] } ]
 */
export function planBooms( yards, { wet, clear = () => true, logs = true, half = Infinity, most = 26 } ) {

	const list = [];
	const open = ( e, n, ue, un, [ across, along ], out ) => {

		// (All of it on open water, and room for a boat to pass on the far side.)
		for ( let a = - along / 2 - 4; a <= along / 2 + 4.01; a += ( along + 8 ) / 6 ) for ( const b of [ - across / 2 - 2, 0, across / 2 + 2, across / 2 + 26 ] ) { const x = e + ue * a + un * b * out, y = n + un * a - ue * b * out; if ( ! wet( x, y ) || b < 20 && ! clear( x, y, 3 ) ) return false; }
		return ! list.some( one => Math.abs( ( one.at[ 0 ] - e ) * one.ue + ( one.at[ 1 ] - n ) * one.un ) < ( one.size[ 1 ] + along ) / 2 + 3 && Math.abs( ( one.at[ 0 ] - e ) * one.un - ( one.at[ 1 ] - n ) * one.ue ) < ( one.size[ 0 ] + across ) / 2 + 3 );

	};
	for ( const ring of yards ) for ( let i = 0, j = ring.length - 2; i < ring.length && list.length < most; j = i, i += 2 ) {

		const ax = ring[ j ] / 10, ay = ring[ j + 1 ] / 10, l = Math.hypot( ring[ i ] / 10 - ax, ring[ i + 1 ] / 10 - ay );
		if ( l < 20 ) continue;
		const ue = ( ring[ i ] / 10 - ax ) / l, un = ( ring[ i + 1 ] / 10 - ay ) / l;
		// (A reach of bank has booms or it hasn't: some do.)
		for ( let d = Math.min( 20, l / 2 ); d < l && list.length < most; d += 45 ) {

			const x = ax + ue * d, y = ay + un * d;
			if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half - 70 || hash( Math.round( x / 180 ), Math.round( y / 180 ) ) > 0.5 ) continue;
			for ( const out of [ 1, - 1 ] ) {

				// (How far off the bank the water begins, square to it.)
				let bank = null;
				for ( let b = 0; b <= 60; b += 4 ) if ( wet( x + un * b * out, y - ue * b * out ) ) { bank = b; break; }
				if ( bank === null ) continue;
				const roll = hash( x, y ), kind = logs ? roll < 0.72 ? 'logs' : roll < 0.9 ? 'chips' : 'gravel' : 'gravel', size = SIZE[ kind ];
				for ( let b = bank + size[ 0 ] / 2 + 6; b < bank + 40; b += 6 ) {

					const e = x + un * b * out, n = y - ue * b * out;
					if ( ! open( e, n, ue, un, size, out ) ) continue;
					const put = ( q, r ) => { const s = ( size[ 1 ] + 4 ) * q, e1 = e + ue * s + un * r * out, n1 = n + un * s - ue * r * out; if ( ( q || r ) && ! open( e1, n1, ue, un, size, out ) ) return; list.push( { kind, at: [ e1, n1 ], ue, un, heading: ( Math.atan2( ue, un ) * 180 / Math.PI + 360 ) % 360, size, piles: [ - 1, 1 ].map( p => [ e1 + ue * p * size[ 1 ] * 0.4 - un * out * ( size[ 0 ] / 2 + 1.3 ), n1 + un * p * size[ 1 ] * 0.4 + ue * out * ( size[ 0 ] / 2 + 1.3 ) ] ) } ); };
					put( 0, 0 );
					// (Logs lie in rafts: another beyond it, and the next along.)
					if ( kind === 'logs' ) { if ( hash( y, x ) < 0.6 ) put( 0, size[ 0 ] + 4 ); if ( hash( y, x + 1 ) < 0.7 ) put( 1, 0 ); }
					break;

				}

			}

		}

	}
	return list.map( ( { ue, un, ...one } ) => one );

}
