// Weirs (the open map's `weir`): where each runs, and which way the river goes over it. The map has most as a line across the
// river, some as the area of the sloping apron, and a few as no more than a spot: a spot's is run across to both banks.
// The game's rivers lie flat at the sea's height (place.js), so a weir is a low sill and white water, not a step in the river.

// How near a river's line must run to tell which way it flows, how far a spot's weir is run out each way, and how short a
// piece is no weir at all.
const FLOW_NEAR = 80, REACH = 70, SHORT = 3;
const FLOWING = /^(river|canal|stream)$/;
const dm = line => line.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
export const pairs = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] );
export const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };
const length = line => line.reduce( ( sum, [ x, y ], i ) => i ? sum + Math.hypot( x - line[ i - 1 ][ 0 ], y - line[ i - 1 ][ 1 ] ) : 0, 0 );

// The way the nearest river's line runs at a spot (a unit [ east, north ], downstream: the map draws them so), or null.
function flowAt( rivers, x, y ) {

	let best = FLOW_NEAR, way = null;
	for ( const line of rivers ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], dx = line[ i ][ 0 ] - ax, dy = line[ i ][ 1 ] - ay, long = Math.hypot( dx, dy );
		if ( long < 0.5 ) continue;
		const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( long * long ) ) ), d = Math.hypot( ax + dx * t - x, ay + dy * t - y );
		if ( d < best ) { best = d; way = [ dx / long, dy / long ]; }

	}

	return way;

}

// ( features: base.layers.infrastructure; waters: base.layers.water; wet: ( x, y ) => is it river there; free: ( x, y ) => no
// landmark's model stands there. )
export function planWeirs( features = [], waters = [], { half, wet, free = () => true } ) {

	// (The river's own lines where it has them: a mill's cut beside a weir runs another way.)
	const lineOf = test => waters.filter( ( [ type, , p ] ) => type === 2 && test.test( p.subtype ?? '' ) ).map( ( [ , line ] ) => line );
	const main = lineOf( /^river$/ ), rivers = main.length ? main : lineOf( FLOWING );
	const weirs = features.filter( ( [ , , p ] ) => p.class === 'weir' );
	const areas = [], lines = [], near = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half;
	const flowOr = ( x, y, or ) => { const way = flowAt( rivers, x, y ) ?? flowAt( lineOf( FLOWING ), x, y ) ?? or; return [ Math.round( way[ 0 ] * 100 ) / 100, Math.round( way[ 1 ] * 100 ) / 100 ]; };

	for ( const [ type, shape ] of weirs ) {

		if ( type !== 3 ) continue;
		const ring = Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape[ 0 ] : shape;
		if ( ring.length < 3 ) continue;
		const x = ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / ring.length, y = ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / ring.length;
		if ( near( x, y ) && free( x, y ) ) areas.push( { ring, way: flowOr( x, y, [ 0, - 1 ] ) } );

	}

	const drawn = ( x, y ) => areas.some( a => inside( a.ring, x, y ) );
	// A line, cut to where it's over the water (a weir's ends run up its banks).
	const lay = line => {

		let run = [];
		const done = () => {

			if ( run.length > 1 && length( run ) >= SHORT ) {

				const [ x, y ] = run[ run.length >> 1 ], [ ax, ay ] = run[ 0 ], [ bx, by ] = run[ run.length - 1 ], long = Math.hypot( bx - ax, by - ay ) || 1;
				lines.push( { line: dm( run ), way: flowOr( x, y, [ ( by - ay ) / long, ( ax - bx ) / long ] ) } );

			}

			run = [];

		};

		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], steps = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 2 ) );
			for ( let k = i === 1 ? 0 : 1; k <= steps; k ++ ) {

				const x = ax + ( bx - ax ) * k / steps, y = ay + ( by - ay ) * k / steps;
				if ( near( x, y ) && wet( x, y ) && free( x, y ) && ! drawn( x, y ) ) run.push( [ x, y ] ); else done();

			}

		}

		done();

	};

	for ( const [ type, shape ] of weirs ) if ( type === 2 ) lay( shape );

	// (A spot by a weir the map draws as well is the same one.)
	const already = ( x, y ) => areas.some( a => a.ring.some( ( [ u, v ] ) => Math.hypot( u - x, v - y ) < 40 ) || inside( a.ring, x, y ) ) || lines.some( l => pairs( l.line ).some( ( [ u, v ] ) => Math.hypot( u - x, v - y ) < 40 ) );
	for ( const [ type, at ] of weirs ) {

		if ( type !== 1 ) continue;
		const [ x, y ] = Array.isArray( at[ 0 ] ) ? at[ 0 ] : at;
		const way = flowAt( rivers, x, y ) ?? flowAt( lineOf( FLOWING ), x, y );
		if ( ! way || already( x, y ) || ! wet( x, y ) ) continue;
		const out = side => {

			let d = 0;
			while ( d < REACH && wet( x - way[ 1 ] * side * ( d + 2 ), y + way[ 0 ] * side * ( d + 2 ) ) ) d += 2;
			return d;

		};

		const left = out( 1 ), right = out( - 1 );
		// (Water as far as it's looked, both ways, is a lake or the sea: no weir runs across that.)
		if ( left >= REACH && right >= REACH ) continue;
		lay( [ [ x + way[ 1 ] * right, y - way[ 0 ] * right ], [ x - way[ 1 ] * left, y + way[ 0 ] * left ] ] );

	}

	return { lines, areas: areas.map( a => ( { ring: dm( a.ring ), way: a.way } ) ) };

}
