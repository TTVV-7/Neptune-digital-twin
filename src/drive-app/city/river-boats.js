// The boats the map has as buildings: a houseboat, a restaurant on an old ferry, a hotel ship, a museum's sailing ship.
// Its outline is right and its height a guess, so drawn as a building it's a town house standing in the river. Here each
// is a hull with cabins on it, in the same pieces a building's made of ( place.js ), so all that holds for those holds.
//
// afloat( { ring, area, box, kind, whole, wet } ) => whether that's one: `box` its [ long, short ] sides (m), `kind` what the map
// calls it, `whole` that it's no part of something bigger, `wet` how much of its outline is in the water (0..1).
// boatPieces( { ring, name, h } ) => its pieces from the water up: [ ring (m), from, to (m), colour ].
// boatsAfloat( records, outlines ) => what's to go, and what's to come in its place, of place.js's buildings.

const HULLS = [ '#2b3440', '#39434a', '#5a2f2a', '#2f4a3c', '#e4e1d8', '#23303f' ];
const CABINS = [ '#f1eee4', '#e8dfcb', '#dfe3e2', '#c9b18a', '#8f6f4f', '#b9c4bd', '#efe9da' ];
const SAILS = /rickmer rickmers|chapman|seute deern|windjammer|three.?master|dreimaster|clipper|schooner|barque\b/i;
// Never these: what stands on piles or floats and carries something else.
const METAL = 10;	// ( walls-names.js's FINISH.metal: painted, with no windows. )
const NOT = /^(transportation|train_station|bridge|bridge_structure|pier|garage|parking|industrial|warehouse|boathouse|service|roof|storage_tank)$/;

export function afloat( { area, box, kind = '', whole = true, wet = 1 } ) {

	const [ long, short ] = box;
	if ( ! whole || NOT.test( kind ) ) return false;
	if ( kind === 'houseboat' ) return wet >= 0.5 && area > 12 && long < 60 && short < 14;
	return wet === 1 && long > 14 && long < 140 && short > 3.4 && short < 19 && long / short >= 2.3;

}

// The outline drawn in or out about its middle: `along` its length, `across` it, moved `on` along it (a share of its length).
function drawn( ring, axis, along, across, on = 0 ) {

	const { x, y, ux, uy, half } = axis;
	return ring.map( ( [ px, py ] ) => {

		const s = ( ( px - x ) * ux + ( py - y ) * uy ) * along + on * half * 2, t = ( ( py - y ) * ux - ( px - x ) * uy ) * across;
		return [ x + ux * s - uy * t, y + uy * s + ux * t ];

	} );

}

// Which way it lies: along the line between its two corners farthest apart, turned to its long sides.
function axisOf( ring ) {

	let sx = 0, sy = 0;
	for ( const [ i, a ] of ring.entries() ) {

		// (Its long edges say more than its short ones; doubled angles, so the two sides agree.)
		const b = ring[ ( i + 1 ) % ring.length ], ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], l = Math.hypot( ex, ey ), g = 2 * Math.atan2( ey, ex );
		sx += Math.cos( g ) * l * l; sy += Math.sin( g ) * l * l;

	}

	const g = Math.atan2( sy, sx ) / 2, ux = Math.cos( g ), uy = Math.sin( g );
	let s0 = Infinity, s1 = - Infinity, t0 = Infinity, t1 = - Infinity;
	for ( const [ px, py ] of ring ) { const s = px * ux + py * uy, t = py * ux - px * uy; s0 = Math.min( s0, s ); s1 = Math.max( s1, s ); t0 = Math.min( t0, t ); t1 = Math.max( t1, t ); }
	const s = ( s0 + s1 ) / 2, t = ( t0 + t1 ) / 2;
	return { x: ux * s - uy * t, y: uy * s + ux * t, ux, uy, half: ( s1 - s0 ) / 2, beam: t1 - t0 };

}

export function boatPieces( { ring, name = '', h = 0 } ) {

	const axis = axisOf( ring ), { half, beam } = axis, long = half * 2, pieces = [];
	const put = ( shape, from, to, colour ) => pieces.push( [ shape, from, to, colour ] );
	const at = ( along, across, on ) => drawn( ring, axis, along, across, on );
	// A box of its own on the deck: `s` m along from the middle, `w` long, `d` across.
	const box = ( s, w, d ) => [ [ - w / 2, - d / 2 ], [ - w / 2, d / 2 ], [ w / 2, d / 2 ], [ w / 2, - d / 2 ] ].map( ( [ a, b ] ) => [ axis.x + axis.ux * ( s + a ) - axis.uy * b, axis.y + axis.uy * ( s + a ) + axis.ux * b ] );

	// A sailing ship kept as a museum: a tall hull, three masts with their yards.
	if ( SAILS.test( name ) && long > 40 ) {

		put( ring, 0, 3.4, '#e9e7df' ); put( at( 0.995, 0.97 ), 3.4, 4.1, '#7d3f33' );
		put( at( 0.985, 0.9 ), 3.9, 4.2, '#b08d5f' );
		put( box( - long * 0.27, long * 0.16, beam * 0.5 ), 4.1, 6.5, '#e6dcc4' ); put( box( long * 0.12, long * 0.12, beam * 0.45 ), 4.1, 6.3, '#e6dcc4' );
		for ( const [ s, high ] of [ [ - 0.3, 0.42 ], [ 0.02, 0.5 ], [ 0.3, 0.47 ] ] ) {

			put( box( s * long, 0.7, 0.7 ), 4.1, 4.1 + long * high, '#c79a5b' );
			for ( const [ up, wide ] of [ [ 0.34, 1.5 ], [ 0.54, 1.25 ], [ 0.72, 1 ], [ 0.87, 0.75 ] ] ) put( box( s * long + 0.5, 0.35, beam * wide ), 4.1 + long * high * up, 4.4 + long * high * up, '#c79a5b' );

		}

		return pieces;

	}

	const hull = HULLS[ h % HULLS.length ], paint = CABINS[ ( h >>> 4 ) % CABINS.length ];
	// A houseboat: one long low cabin with windows right round, a flat roof with an edge to it.
	if ( long < 32 && beam < 8 ) {

		put( ring, 0, 0.9, hull );
		put( at( 0.8, 0.8 ), 0.9, 3.2, paint );
		for ( let i = 0, n = Math.max( 2, Math.round( long / 4.2 ) ); i < n; i ++ ) put( box( ( ( i + 0.5 ) / n - 0.5 ) * long * 0.66, long * 0.66 / n * 0.62, beam * 0.8 + 0.12 ), 1.6, 2.7, '#4c5c66' );
		put( at( 0.84, 0.9 ), 3.2, 3.4, '#6d6a63' );
		return pieces;

	}

	// A river boat: a hull, a deck of windows, another over it on a big one, the wheelhouse forward, a funnel.
	const decks = long > 45 && beam > 7 ? 2 : 1, white = ( h >>> 7 ) % 4 ? '#f2f1ec' : '#e9e2d0', on = ( h >>> 9 ) % 2 ? 1 : - 1;
	put( ring, 0, 1.9, hull ); put( at( 1.004, 1.02 ), 1.6, 1.95, white );
	let y = 1.9;
	for ( let i = 0; i < decks; i ++ ) {

		const a = 0.86 - i * 0.14, c = 0.86 - i * 0.12, back = - on * ( 0.03 + i * 0.04 );
		put( at( a, c, back ), y, y + 2.7, white ); put( at( a + 0.004, c + 0.02, back ), y + 0.9, y + 2.1, '#3d4c57' );
		put( at( a + 0.03, c + 0.08, back ), y + 2.7, y + 2.85, white );
		y += 2.85;

	}

	put( box( on * long * 0.26, Math.min( 5, long * 0.1 ), beam * 0.42 ), y, y + 2.4, white ); put( box( on * long * 0.26, Math.min( 5, long * 0.1 ) + 0.15, beam * 0.42 + 0.15 ), y + 1, y + 1.9, '#3d4c57' );
	if ( long > 45 ) put( box( - on * long * 0.12, 2.4, 1.6 ), y, y + 3, hull === '#e4e1d8' ? '#2b3440' : hull );
	return pieces;

}

const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ring[ i ][ 1 ] > y !== ring[ j ][ 1 ] > y && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

};

// `records`: [ entry, { ring, area, p } ] of each building; `onWater( x, y )`: a quick look at whether a spot may be in the water at all;
// `outlines`: the waters' and their islands' rings (m); `piers`: the piers', and what stands on one is a building; `box( ring )`: its [ long, short ] sides; `style`: the index of the style 'plain'.
export function boatsAfloat( records, outlines, { onWater, box, style, piers = [] } ) {

	const gone = [], come = [];
	let waters = null;
	for ( const [ entry, { ring, area, p } ] of records ) {

		const kind = p.class ?? '', whole = ! p.building_id && ! p.has_parts;
		if ( ! whole || area > 2000 || ! onWater( ...ring[ 0 ] ) && ! onWater( ...ring[ ring.length >> 1 ] ) ) continue;
		const sides = box( ring );
		if ( ! afloat( { area, box: sides, kind, whole } ) ) continue;
		waters ??= outlines.map( r => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const [ x, y ] of r ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); } return { r, x0, x1, y0, y1 }; } );
		// (In the water, and not on an island in it.)
		const wet = ring.filter( ( [ x, y ] ) => waters.reduce( ( n, w ) => n + ( x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1 && inside( w.r, x, y ) ? 1 : 0 ), 0 ) % 2 ).length / ring.length;
		if ( ! afloat( { area, box: sides, kind, whole, wet } ) ) continue;
		const mx = ring.reduce( ( t, q ) => t + q[ 0 ] / ring.length, 0 ), my = ring.reduce( ( t, q ) => t + q[ 1 ] / ring.length, 0 );
		if ( kind !== 'houseboat' && piers.some( r => inside( r, mx, my ) ) ) continue;
		let h = 7;
		for ( const [ x, y ] of ring ) h = ( h * 31 + Math.round( x * 7 ) + Math.round( y * 13 ) ) >>> 0;
		gone.push( entry );
		for ( const [ shape, from, to, colour ] of boatPieces( { ring, name: p[ '@name' ] ?? '', h } ) ) {

			// (`t`, the same outline at the top: as it's drawn, not a hand in or out as a house's is. `w`: its own colour down to the water.)
			const flat = shape.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
			come.push( [ flat, Math.round( from * 10 ), Math.round( to * 10 ), colour, style, 0, - 1, { m: METAL, t: flat, w: 1 } ] );

		}

	}

	return { gone, come };

}
