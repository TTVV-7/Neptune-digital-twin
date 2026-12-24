// A raised roadway that has a shape of its own (viaduct-parts.js draws it): where it runs and how high. The map says only that
// these roads are bridges, so decks.js had each of them down to the street and up again wherever nothing passes beneath, and Park
// Avenue rose and fell like a roller coaster round Grand Central. Plain JS, in metres (d along it, s to its left), tested in node
// (scripts/test-city-viaduct.mjs).

// Park Avenue over 42nd Street: up from 40th Street, three steel arches between piers of granite (1919: Pershing Square), then
// level round both sides of Grand Central on its terrace, over 45th Street, and down inside the Helmsley Building.
// `line`: from the ramp's top to the terminal's front; `road`: its end pieces, and what's level between; `level`: how far over
// the ground at some places along it that is (the first of them in the square is the one it goes by).
export const VIADUCTS = [ {
	id: 'park-avenue', line: [ 40.7513349, - 73.9782517, 40.7521946, - 73.9776202 ],
	level: [ [ 16.6, 5.4 ], [ 99.4, 7.7 ], [ 150, 8.5 ], [ 200, 7.8 ] ],
	up: [ - 36, 13 ], down: [ 238, 353 ], wide: 62, narrow: 109,
	// Between here and there, the private drives off it aren't in the city: the post office's ramp down through the terrace to
	// Depew Place, half under the road the map has beside it, and those into the tower's garage, which end in a wall.
	shut: [ 116, 240 ],
	// Where it's arched ([ from, to, the rise of its arch ]), and which of those are shut in, with the café there; its last stone.
	arches: [ [ 11.2, 22, 0.5 ], [ 25.4, 52.8, 3 ], [ 56.6, 84.4, 3 ], [ 87.4, 110.6, 3 ] ], cafe: [ 1, 2 ], end: 115.6,
	// Where its last stone's open, before the terminal's doors ( from, to, across it ).
	through: [ - 5.4, 3.7 ],
} ];

const smooth = t => { const k = Math.min( 1, Math.max( 0, t ) ); return k * k * ( 3 - 2 * k ); };

/**
 * One of them, laid in a square: null if none of it is.
 * @param project ( lat, lon ) => [ east, north ]
 * @param half half the square's width
 * @param ground ( east, north ) => the ground's height
 */
export function layViaduct( entry, project, half, ground ) {

	const [ e0, n0 ] = project( entry.line[ 0 ], entry.line[ 1 ] ), [ e1, n1 ] = project( entry.line[ 2 ], entry.line[ 3 ] );
	const length = Math.hypot( e1 - e0, n1 - n0 ), ux = ( e1 - e0 ) / length, uy = ( n1 - n0 ) / length;
	const place = ( d, s ) => [ e0 + ux * d - uy * s, n0 + uy * d + ux * s ], spot = ( e, n ) => [ ( e - e0 ) * ux + ( n - n0 ) * uy, ( n - n0 ) * ux - ( e - e0 ) * uy ];
	const here = ( d, s = 0 ) => { const [ e, n ] = place( d, s ); return Math.abs( e ) < half && Math.abs( n ) < half; };
	const known = entry.level.find( ( [ d ] ) => here( d ) );
	if ( ! known ) return null;
	const level = ground( ...place( known[ 0 ], 0 ) ) + known[ 1 ], [ u0, u1 ] = entry.up, [ f0, f1 ] = entry.down;
	const foot = here( u0 ) ? ground( ...place( u0, 0 ) ) : level - 3.6;
	const end = s => here( f1, s ) ? ground( ...place( f1, s ) ) : level - 7;
	return { entry, line: [ e0, n0, e1, n1 ], length, level, place, spot, here,
		// How high its road is.
		height: ( d, s = 0 ) => d < u1 ? foot + ( level - foot ) * smooth( ( d - u0 ) / ( u1 - u0 ) ) : d > f0 ? level + ( end( Math.sign( s ) * 54 ) - level ) * smooth( ( d - f0 ) / ( f1 - f0 ) ) : level,
	};

}

/**
 * The city's roads put right for one: those on it at its height, those the arches carry marked as having sides of their own
 * (build.js), and the low building the map has under it taken away.
 * @param roads [ line (dm), width, kind, deck heights (dm), its sides ... ]
 * @returns what's to be drawn ( city.viaducts ), and the buildings `gone` and roads `shut` with it
 */
export function raiseViaduct( v, roads, buildings ) {

	const { entry } = v, gone = [], shut = [];
	let on = 0;
	for ( const road of roads ) {

		const [ line, , kind, deck, , , bored ] = road;
		if ( ! deck || bored || kind === 'path' ) continue;
		const at = deck.map( ( _, i ) => v.spot( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ) );
		if ( kind === 'major' && at.every( ( [ d, s ] ) => d > entry.up[ 0 ] - 16 && d < entry.down[ 1 ] + 4 && Math.abs( s ) < ( d < entry.narrow - 1 ? 4 : entry.wide ) ) ) {

			on ++;
			// (Below the ramp's foot it's on the street already.)
			road[ 3 ] = deck.map( ( h, i ) => at[ i ][ 0 ] < entry.up[ 0 ] ? h : Math.round( v.height( ...at[ i ] ) * 10 ) );
			if ( at.every( ( [ d, s ] ) => d < entry.narrow + 2 && Math.abs( s ) < 3 ) ) road[ 4 ] = 2;

		} else if ( kind === 'minor' && at.every( ( [ d, s ] ) => d > entry.shut[ 0 ] && d < entry.shut[ 1 ] && Math.abs( s ) < entry.wide ) ) shut.push( road );

	}

	if ( ! on ) return { gone, shut };
	const [ a ] = entry.arches[ entry.cafe[ 0 ] ], z = entry.arches[ entry.cafe[ entry.cafe.length - 1 ] ][ 1 ];
	for ( const building of buildings ) {

		const [ ring, , top ] = building;
		if ( top > 60 ) continue;
		let inside = true;
		for ( let i = 0; i < ring.length && inside; i += 2 ) { const [ d, s ] = v.spot( ring[ i ] / 10, ring[ i + 1 ] / 10 ); inside = Math.abs( s ) < 8 && d > a - 6 && d < z + 6; }
		if ( inside ) gone.push( building );

	}

	const deck = [];
	for ( let d = entry.up[ 0 ]; d < entry.end + 2; d += 2 ) deck.push( [ d, + v.height( d ).toFixed( 2 ) ] );
	return { gone, shut, drawn: { id: entry.id, line: v.line.map( x => + x.toFixed( 2 ) ), deck, arches: entry.arches, cafe: entry.cafe, end: entry.end, through: entry.through } };

}
