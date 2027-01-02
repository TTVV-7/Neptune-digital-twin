// Quarries and gravel pits, off the open map's own: where the crushing plant stands with its belts, the heaps round about it, and the
// haul trucks and loaders at them; quarry.js draws them. Plain sums.
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ a, b ] = ring[ i ], [ c, d ] = ring[ j ]; if ( b > y !== d > y && x < ( c - a ) * ( y - b ) / ( d - b ) + a ) hit = ! hit; } return hit; };
const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };
const round = ( x, y, r, many = 8 ) => Array.from( { length: many }, ( _, k ) => [ x + Math.sin( k / many * Math.PI * 2 ) * r, y + Math.cos( k / many * Math.PI * 2 ) * r ] );

export const PLANT = 0, HEAP = 1, TRUCK = 2, LOADER = 3;
// How much room each takes round it (m), and how much the ground may fall across it.
export const ROOM = [ 38, 11, 6, 6 ], FALL = [ 2.6, 3.5, 1.1, 1.1 ];
// The least ground that has a plant (m2), and how far apart two are.
const ENOUGH = 14000, APART = 420, STEP = 22;

/** What a quarry of the map's digs: 'stone', 'sand', 'dark' or 'pale'; null if it isn't one, or is one with no plant and heaps (peat, clay pits long shut). */
export function quarryOf( p ) {

	if ( p.class !== 'quarry' ) return null;
	const said = `${ p[ '@name' ] ?? '' } ${ p.source_tags ?? '' }`.replace( /\\/g, '' );
	if ( /peat|torf|tourbe|"resource":"(salt|oil|gas|water|brine)|"(disused|abandoned|historic)|disused|abandoned|former\b|restored/i.test( said ) ) return null;
	if ( /limestone|\blime\b|chalk|marble|gypsum|kaolin|calcaire|kalk|caliza|marmo/i.test( said ) ) return 'pale';
	if ( /basalt|\bcoal\b|slate|trap ?rock|lava|kohle|charbon/i.test( said ) ) return 'dark';
	return /\bsand|gravel|aggregate|\bpit\b|kies|sabli|gravière|arena/i.test( said ) ? 'sand' : 'stone';

}

/**
 * @param lands [ { ring: [ [ x, y ] ] (m), kind: quarryOf()'s } ]
 * @param free( x, y, room ) whether a spot and so much round it is off the streets, the houses and the water
 * @param lie( x, y ) the ground's height
 * @returns [ [ x, y (dm), heading (hundredths of a radian, from north), PLANT | HEAP | TRUCK | LOADER, pick (0 to 99), what it digs (0 stone, 1 sand, 2 dark, 3 pale) ] ]
 */
export function planQuarries( lands, { free = () => true, lie = () => 0, half = Infinity, most = 160 } = {} ) {

	const out = [], near = ( x, y, r, what ) => out.some( q => ( what === undefined || q[ 3 ] === what ) && Math.hypot( q[ 0 ] / 10 - x, q[ 1 ] / 10 - y ) < r + ( what === undefined ? ROOM[ q[ 3 ] ] : 0 ) );
	const fall = ( x, y, r ) => { const all = [ lie( x, y ), ...round( x, y, r * 0.8 ).map( q => lie( ...q ) ), ...round( x, y, r * 0.4, 5 ).map( q => lie( ...q ) ) ]; return Math.max( ...all ) - Math.min( ...all ); };
	const fits = ( ring, x, y, what ) => Math.abs( x ) < half - ROOM[ what ] && Math.abs( y ) < half - ROOM[ what ] && inside( ring, x, y ) && round( x, y, ROOM[ what ] ).every( q => inside( ring, ...q ) ) && free( x, y, ROOM[ what ] );
	const put = ( x, y, turn, what, kind ) => out.length < most && !! out.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( turn * 100 ), what, Math.floor( hash( x, y ) * 100 ), [ 'stone', 'sand', 'dark', 'pale' ].indexOf( kind ) ] );
	for ( const { ring, kind } of [ ...lands ].sort( ( a, b ) => areaOf( b.ring ) - areaOf( a.ring ) ) ) {

		const area = areaOf( ring );
		if ( area < ENOUGH ) continue;
		const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), reach = Math.min( half, 1e5 ), [ x0, x1, y0, y1 ] = [ Math.max( - reach, Math.min( ...xs ) ), Math.min( reach, Math.max( ...xs ) ), Math.max( - reach, Math.min( ...ys ) ), Math.min( reach, Math.max( ...ys ) ) ];
		// (The plant goes on the levellest floor of the pit; a very big one has a second, well away from the first.)
		const floors = [];
		for ( let x = x0 + STEP / 2; x < x1; x += STEP ) for ( let y = y0 + STEP / 2; y < y1; y += STEP ) if ( floors.length < 900 && fits( ring, x, y, PLANT ) ) { const drop = fall( x, y, ROOM[ PLANT ] ); if ( drop < FALL[ PLANT ] ) floors.push( { x, y, drop: drop + hash( x, y ) * 0.3 } ); }
		floors.sort( ( a, b ) => a.drop - b.drop );
		for ( let k = 0; k < ( area > 250000 ? 2 : 1 ); k ++ ) {

			const spot = floors.find( f => ! near( f.x, f.y, APART, PLANT ) && ! near( f.x, f.y, ROOM[ PLANT ] ) );
			if ( ! spot ) break;
			const { x, y } = spot, turn = Math.floor( hash( y, x ) * 8 ) * Math.PI / 4 + 0.2;
			if ( ! put( x, y, turn, PLANT, kind ) ) break;
			// Heaps in rings round it, near ones first, and a truck or a loader by some of them, looking at the heap.
			let heaps = 0;
			for ( const [ r, many ] of [ [ 52, 9 ], [ 78, 12 ], [ 106, 15 ] ] ) for ( let i = 0; i < many && heaps < 11; i ++ ) {

				const a = ( i + hash( x + r, i ) * 0.5 ) / many * Math.PI * 2, hx = x + Math.sin( a ) * r, hy = y + Math.cos( a ) * r;
				if ( hash( hx, hy ) < 0.3 || ! fits( ring, hx, hy, HEAP ) || near( hx, hy, ROOM[ HEAP ] - 3 ) || fall( hx, hy, 9 ) > FALL[ HEAP ] ) continue;
				put( hx, hy, hash( hy, hx ) * 6, HEAP, kind );
				heaps ++;
				if ( heaps % 2 ) continue;
				const what = heaps % 4 ? LOADER : TRUCK, back = a + Math.PI + ( hash( hx, 3 ) - 0.5 ) * 1.6, far = ROOM[ HEAP ] + ( what === LOADER ? 4 : 9 ), vx = hx + Math.sin( back ) * far, vy = hy + Math.cos( back ) * far;
				if ( fits( ring, vx, vy, what ) && ! near( vx, vy, 3.5 ) && fall( vx, vy, 5 ) < FALL[ what ] ) put( vx, vy, what === LOADER ? back + Math.PI : back + Math.PI / 2, what, kind );

			}

		}

	}
	return out;

}

/** Whether a spot's among a quarry's things: ( e, n ) => bool, or null for a place with none. */
export function quarryTest( list ) {

	return list?.length ? ( e, n ) => list.some( ( [ x, y, , what ] ) => Math.hypot( x / 10 - e, y / 10 - n ) < ROOM[ what ] + 1 ) : null;

}
