// The railways up on a viaduct where they aren't New York's or Chicago's steel (elevated.js, which plans them all, and draws their platforms, stairs
// and trains): a concrete deck on single piers, as Vancouver's SkyTrain, London's Docklands and Bangkok's Skytrain have, or the brick arches of
// London's and Berlin's old railways. Along a street its legs stand at the kerbs, never in a lane.

const DEEP = 1.75, SLAB = 0.5;	// m of deck under the rails, and of its thin edge
const SPAN = 2;	// bays (15 m) from pier to pier
const ARCH = 7.5, LEG = 1.3;	// from one brick arch to the next, and how thick what's between them is

export const GUIDEWAYS = {
	concrete: { steel: 0xb4b1a8, dark: 0x8f8d86, roof: 0x6f7a80, wall: 0xc8d2d6, train: 0xe6e9ec, cars: 4, guideway: true },
	skytrain: { steel: 0xb7b4ab, dark: 0x8f8d86, roof: 0x50667a, wall: 0xc4d2da, train: 0xe9ecee, trains: [ 0xe9ecee, 0x2b62a8 ], cars: 4, guideway: true },
	docklands: { steel: 0xaaa79e, dark: 0x85837c, roof: 0x3d5a86, wall: 0xc4ccd4, train: 0xc92a2a, cars: 4, guideway: true },
	brick: { steel: 0x7d6857, dark: 0x5a4a3e, girder: 0x59635c, roof: 0x55606a, wall: 0xb9b2a6, train: 0xd9dcde, cars: 6, guideway: true, arches: true },
	metropolitan: { steel: 0x8f948c, dark: 0x6a6f68, roof: 0x57626a, wall: 0xc9ccc4, train: 0x8fcab4, cars: 5, guideway: true },
};

// [ style, south, north, west, east ], the first that fits; concrete elsewhere.
const WHERE = [
	[ 'skytrain', 49, 49.4, - 123.3, - 122.5 ], [ 'docklands', 51.487, 51.535, - 0.075, 0.09 ],
	[ 'brick', 51.2, 51.75, - 0.55, 0.35 ], [ 'brick', 53.3, 53.6, - 2.4, - 2.05 ], [ 'brick', 52.3, 52.7, 13.1, 13.75 ],
	[ 'metropolitan', 48.8, 48.92, 2.22, 2.45 ],
];
export const guidewayAt = ( lat, lon ) => WHERE.find( ( [ , s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e )?.[ 0 ] ?? 'concrete';

/**
 * Which of the raised pieces of railway to draw: not a lone bridge over a street, whose line is on a bank either side of it that the map's ground
 * may not have: they'd have to come down at both its ends, into the street.
 * @param pieces [ { line: [ [ e, n ] ... ] } ]
 * @param least m, all told, of those that meet end to end
 */
export function longEnough( pieces, least = 260 ) {

	const lead = pieces.map( ( _, i ) => i ), top = i => { while ( lead[ i ] !== i ) i = lead[ i ] = lead[ lead[ i ] ]; return i; };
	const ends = new Map(), key = ( x, y ) => `${ x },${ y }`;
	pieces.forEach( ( { line }, i ) => {

		for ( const [ x, y ] of [ line[ 0 ], line[ line.length - 1 ] ] ) {

			const a = Math.round( x / 2 ), b = Math.round( y / 2 );
			for ( let k = - 1; k <= 1; k ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const [ other, ox, oy ] of ends.get( key( a + k, b + j ) ) ?? [] ) if ( Math.hypot( ox - x, oy - y ) < 1.5 ) lead[ top( i ) ] = top( other );
			if ( ! ends.has( key( a, b ) ) ) ends.set( key( a, b ), [] );
			ends.get( key( a, b ) ).push( [ i, x, y ] );

		}

	} );
	const long = pieces.map( ( { line } ) => { let l = 0; for ( let i = 1; i < line.length; i ++ ) l += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ); return l; } ), sums = new Map();
	pieces.forEach( ( _, i ) => sums.set( top( i ), ( sums.get( top( i ) ) ?? 0 ) + long[ i ] ) );
	return pieces.filter( ( _, i ) => sums.get( top( i ) ) >= least );

}

/**
 * The structure under the tracks.
 * @param tools elevated.js's: solid() the mesh being filled, move( e, n ) on to another, beam, sheet, floor, ground, side, up, platformBy, crossing, posts, count
 */
export function* guidewayParts( plan, style, EDGE, { solid, move, sheet, floor, ground, side, up, latOf, platformBy, posts, count, built, roadsNear, nearestRoad, sheltered = () => false } ) {

	const { arches } = style;
	let { steel, dark } = style;
	// (Not where a bridge of its own carries it: stayed-bridges.js.)
	const held = ( e, n ) => ( plan.carried ?? [] ).some( across => {

		const [ ax, ay, bx, by ] = across.map( v => v / 10 ), long = Math.hypot( bx - ax, by - ay ), d = ( ( e - ax ) * ( bx - ax ) + ( n - ay ) * ( by - ay ) ) / long;
		return d > - 2 && d < long + 2 && Math.abs( ( n - ay ) * ( bx - ax ) - ( e - ax ) * ( by - ay ) ) / long < 14;

	} );
	for ( const run of plan.runs ) for ( let k = 1; k < run.length; k ++ ) {

		const a = run[ k - 1 ], b = run[ k ];
		move( b.e, b.n );
		yield;
		count.metres += Math.hypot( b.e - a.e, b.n - a.n );
		const A = ( lat, y ) => up( a, lat, a.h + y ), B = ( lat, y ) => up( b, lat, b.h + y ), la = a.lo - EDGE, ra = a.hi + EDGE, lb = b.lo - EDGE, rb = b.hi + EDGE;
		const wall = ( p, q, a0, a1, b0, b1, hex, shade ) => sheet( A( p, 0 ), B( q, 0 ), a.h + a0, a.h + a1, b.h + b0, b.h + b1, hex, shade );
		// (In a station of its own up there, that carries it: sheds.js.)
		if ( [ la, ra ].every( lat => sheltered( ...side( a, lat ) ) ) && [ lb, rb ].every( lat => sheltered( ...side( b, lat ) ) ) ) continue;
		// (Between the arches it crosses a street on iron.)
		const iron = arches && overStreet( a, b );
		steel = iron ? style.girder : style.steel;
		dark = iron ? style.girder : style.dark;
		const low = a.h - Math.max( a.g, 0 ) < 3.4 || b.h - Math.max( b.g, 0 ) < 3.4;
		// The trough the tracks lie in: its floor, and a parapet each side but at a platform.
		floor( A( la, - 0.3 ), A( ra, - 0.3 ), B( rb, - 0.3 ), B( lb, - 0.3 ), arches ? 0x6f6a61 : 0x9b988f, 0 );
		for ( const [ sign, p, q ] of [ [ - 1, la, lb ], [ 1, ra, rb ] ] ) {

			const m = A( p, 0 ), n = B( q, 0 ), by = platformBy( ( m[ 0 ] + n[ 0 ] ) / 2 + b.un * sign, ( m[ 1 ] + n[ 1 ] ) / 2 - b.ue * sign ), top = by ? 0 : 0.85;
			if ( low ) { sheet( m, n, ground( m[ 0 ], m[ 1 ] ) - 0.4, a.h + 0.6, ground( n[ 0 ], n[ 1 ] ) - 0.4, b.h + 0.6, steel, 0.95 ); continue; }
			wall( p, q, - 0.3 - SLAB, top, - 0.3 - SLAB, top, steel );
			if ( by ) continue;
			wall( p - 0.22 * sign, q - 0.22 * sign, - 0.3, top, - 0.3, top, steel, 0.85 );
			floor( A( p, top ), A( p - 0.22 * sign, top ), B( q - 0.22 * sign, top ), B( q, top ), steel, 0 );

		}

		if ( low ) continue;
		if ( arches && ! iron ) { brick( a, b, A, B ); continue; }

		// Under it a box, narrower at its foot, between the slab's thin edges.
		const inset = s => Math.min( 1.5, ( s.hi - s.lo + 2 * EDGE ) * 0.2 ), ia = inset( a ), ib = inset( b ), y0 = - 0.3 - SLAB, y1 = - 0.3 - DEEP;
		floor( A( la, y0 ), A( la + ia, y0 - 0.1 ), B( lb + ib, y0 - 0.1 ), B( lb, y0 ), dark, 0.75 );
		floor( A( ra - ia, y0 - 0.1 ), A( ra, y0 ), B( rb, y0 ), B( rb - ib, y0 - 0.1 ), dark, 0.75 );
		for ( const [ p, q, p1, q1 ] of [ [ la + ia, lb + ib, la + ia + 0.45, lb + ib + 0.45 ], [ ra - ia, rb - ib, ra - ia - 0.45, rb - ib - 0.45 ] ] ) {

			const sign = p === la + ia ? 1 : - 1, c = [ A( p, y0 - 0.1 ), B( q, y0 - 0.1 ), B( q1, y1 ), A( p1, y1 ) ].map( v => [ - v[ 0 ], v[ 2 ], v[ 1 ] ] );
			for ( const f of [ 1, - 1 ] ) solid().quad( ...c, [ b.un * sign * f, - 0.25 * f, b.ue * sign * f ], steel, 0.9 );

		}

		floor( A( la + ia + 0.45, y1 ), A( ra - ia - 0.45, y1 ), B( rb - ib - 0.45, y1 ), B( lb + ib + 0.45, y1 ), steel, 0.72 );
		if ( ! b.hung && k % SPAN === 0 && ! held( b.e, b.n ) ) pier( b, y1 );

	}

	// Whether a street runs under a bay.
	function overStreet( a, b ) {

		for ( const t of [ 0.05, 0.3, 0.55, 0.8 ] ) for ( const f of [ 0.05, 0.5, 0.95 ] ) {

			const e = a.e + ( b.e - a.e ) * t, n = a.n + ( b.n - a.n ) * t, lat = a.lo - EDGE + ( a.hi - a.lo + 2 * EDGE ) * f;
			if ( roadsNear( e + a.un * lat, n - a.ue * lat, 0.4 ) ) return true;

		}

		return false;

	}

	// One pier in the middle, spreading to carry the deck; or two legs and a beam across, where there's a street under it or it's wide.
	function pier( s, y1 ) {

		const l = s.lo - EDGE, r = s.hi + EDGE, wide = r - l, top = s.h + y1;
		for ( const shift of [ 0, 4, - 4, 7.5, - 7.5, 11, - 11 ] ) {

			const p = { ...s, e: s.e + s.ue * shift, n: s.n + s.un * shift }, middle = side( p, ( l + r ) / 2 ), free = ( [ e, n ], room ) => ! roadsNear( e, n, room );
			if ( wide < 13 && free( middle, 0.9 ) ) {

				if ( built( ...middle ) ) return;
				leg( middle, top - 1.3, s, 0.62, Math.min( 0.95, wide * 0.1 ) );
				// (Its head: out from the pier's sides to the box's.)
				const w = Math.max( 1.2, wide / 2 - 1.9 ), n0 = Math.min( 0.95, wide * 0.1 );
				for ( const f of [ - 0.62, 0.62 ] ) { const at_ = ( lat, h ) => { const [ x, z ] = side( p, ( l + r ) / 2 + lat, f ); return [ - x, h, z ]; }, c = [ at_( - n0, top - 1.35 ), at_( n0, top - 1.35 ), at_( w, top ), at_( - w, top ) ]; for ( const d of [ 1, - 1 ] ) solid().quad( ...c, [ - s.ue * d, 0, s.un * d ], steel, 0.93 ); }
				for ( const f of [ - 1, 1 ] ) floor( [ ...side( p, ( l + r ) / 2 + f * n0, - 0.62 ), top - 1.35 ], [ ...side( p, ( l + r ) / 2 + f * n0, 0.62 ), top - 1.35 ], [ ...side( p, ( l + r ) / 2 + f * w, 0.62 ), top ], [ ...side( p, ( l + r ) / 2 + f * w, - 0.62 ), top ], steel, 0.75 );
				count.bents ++;
				return;

			}

			// (At the kerbs of the street it runs along, up to a few metres past its own edges.)
			const road = nearestRoad( ...middle, 16 ), along = road && Math.abs( road[ 3 ] * s.ue + road[ 4 ] * s.un ) > 0.93 * Math.hypot( road[ 3 ], road[ 4 ] );
			const ro = along ? latOf( p, road[ 0 ], road[ 1 ] ) : 0, cL = along ? Math.min( l + 1.2, Math.max( l - 9, ro - road[ 2 ] / 2 - 0.9 ) ) : l + 1.2, cR = along ? Math.max( r - 1.2, Math.min( r + 9, ro + road[ 2 ] / 2 + 0.9 ) ) : r - 1.2;
			const feet = [ cL, cR ].map( lat => side( p, lat ) );
			if ( ! feet.every( f => free( f, 0.5 ) ) ) continue;
			if ( feet.every( f => built( ...f ) ) ) return;
			for ( const f of feet ) if ( ! built( ...f ) ) leg( f, top - 1.2, s, 0.6, 0.5 );
			const y = top - 0.6, [ e, n ] = side( p, ( cL + cR ) / 2 );
			solid().box( e, n, y - 0.6, y + 0.6, { x: s.ue, y: s.un }, 0.65, ( cR - cL ) / 2 + 0.6, steel );
			count.bents ++;
			return;

		}

	}

	function leg( [ e, n ], top, s, along, across ) {

		const g = ground( e, n );
		solid().box( e, n, g - 0.4, top + 0.1, { x: s.ue, y: s.un }, along, across, steel );
		posts.push( { e, n, y: g, r: Math.max( along, across ) } );
		count.columns ++;

	}

	// Arches: legs right across under the tracks, and between them a vault, its sides up to the parapets.
	function brick( a, b, A, B ) {

		const many = Math.max( 1, Math.round( Math.hypot( b.e - a.e, b.n - a.n ) / ARCH ) ), mix = ( p, q, t ) => p.map( ( v, i ) => v + ( q[ i ] - v ) * t );
		for ( let j = 0; j < many; j ++ ) {

			const long = Math.hypot( b.e - a.e, b.n - a.n ) / many, half = LEG / 2 / long, at = ( edge, f ) => mix( A( edge ? a.hi + EDGE : a.lo - EDGE, 0 ), B( edge ? b.hi + EDGE : b.lo - EDGE, 0 ), ( j + f ) / many );
			const foot = [ 0, 1 ].map( edge => { const p = at( edge, 0.5 ); return ground( p[ 0 ], p[ 1 ] ) - 0.4; } ), g = Math.min( ...foot ), rise = ( long - LEG ) / 2;
			// (How high the vault's underside is: a half circle, or as much of one as there's room for.)
			const crown = f => { const h = at( 0, f )[ 2 ] - 1.35, x = ( f - 0.5 ) / ( 0.5 - half ); return Math.max( g, h - Math.min( rise, Math.max( 0.6, h - g - 1 ) ) * ( 1 - Math.sqrt( Math.max( 0, 1 - x * x ) ) ) ); };
			for ( const edge of [ 0, 1 ] ) for ( const [ f0, f1 ] of [ [ 0, half ], [ 1 - half, 1 ] ] ) { const p = at( edge, f0 ), q = at( edge, f1 ); sheet( p, q, foot[ edge ], p[ 2 ] - 0.75, foot[ edge ], q[ 2 ] - 0.75, steel, 0.95 ); }
			for ( const f of [ half, 1 - half ] ) { const p = at( 0, f ), q = at( 1, f ); sheet( p, q, foot[ 0 ], crown( f ), foot[ 1 ], crown( f ), dark, 0.8 ); }
			for ( let i = 0; i < 8; i ++ ) {

				const turn = t => 0.5 - Math.cos( t * Math.PI ) * ( 0.5 - half ), f0 = turn( i / 8 ), f1 = turn( ( i + 1 ) / 8 ), c0 = crown( f0 ), c1 = crown( f1 );
				for ( const edge of [ 0, 1 ] ) { const p = at( edge, f0 ), q = at( edge, f1 ); sheet( p, q, c0, p[ 2 ] - 0.75, c1, q[ 2 ] - 0.75, steel, 0.95 ); }
				const [ p, q, r, s ] = [ at( 0, f0 ), at( 1, f0 ), at( 1, f1 ), at( 0, f1 ) ];
				floor( [ p[ 0 ], p[ 1 ], c0 ], [ q[ 0 ], q[ 1 ], c0 ], [ r[ 0 ], r[ 1 ], c1 ], [ s[ 0 ], s[ 1 ], c1 ], dark, 0.6 );

			}

		}

		// (What a ride meets of them: along both faces, the legs' ends.)
		for ( let j = 0; j < many; j ++ ) for ( let lat = a.lo - EDGE + 0.6; lat < a.hi + EDGE; lat += 1.6 ) {

			const [ e, n ] = side( { ...a, e: a.e + ( b.e - a.e ) * j / many, n: a.n + ( b.n - a.n ) * j / many }, lat );
			posts.push( { e, n, y: ground( e, n ), r: LEG / 2 } );

		}

		count.bents += many;

	}

}

/**
 * Whether a building (its ring, dm, flat) is only the shell of a raised station: one of the platforms (elevated.js's halls) is in it. A
 * ready-made city's file has those as blocks down to the ground, and across the street below.
 */
export function shellOf( halls ) {

	const middles = halls.map( hall => { let x = 0, y = 0; for ( let i = 0; i < hall.length; i += 2 ) { x += hall[ i ]; y += hall[ i + 1 ]; } return [ x * 2 / hall.length, y * 2 / hall.length ]; } );
	return ring => middles.some( ( [ x, y ] ) => {

		let inside = false;
		for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) inside = ! inside;
		return inside;

	} );

}

// Courses of brick on the viaducts that are of it (the brown of their points' colours), as it's drawn: each brick a little its own shade, soot from
// the parapets down, all of it gone to a plain wall far off.
export function bricked( material ) {

	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nvarying vec3 vBrickAt;' ).replace( '#include <project_vertex>', '#include <project_vertex>\n\tvBrickAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nvarying vec3 vBrickAt;\nfloat brickOwn( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }' ).replace( '#include <color_fragment>', `#include <color_fragment>
	if ( diffuseColor.r > diffuseColor.g * 1.28 ) {
		vec3 face = normalize( cross( dFdx( vBrickAt ), dFdy( vBrickAt ) ) );
		if ( abs( face.y ) < 0.75 ) {
			vec2 on = vec2( dot( vBrickAt.xz, normalize( vec2( - face.z, face.x ) + 1e-5 ) ), vBrickAt.y );
			float course = floor( on.y / 0.085 ), wide = max( fwidth( on.x ), fwidth( on.y ) );
			vec2 cell = vec2( on.x / 0.24 + 0.5 * mod( course, 2.0 ), on.y / 0.085 ), in_ = fract( cell );
			float joint = max( step( in_.x, 0.05 ), step( in_.y, 0.14 ) ), near = 1.0 - smoothstep( 0.02, 0.06, wide );
			float patchy = brickOwn( floor( on / vec2( 1.92, 1.105 ) ) ) * 0.2 + sin( on.x * 0.7 + sin( on.y * 1.3 ) ) * 0.05;
			diffuseColor.rgb *= 0.78 + patchy + near * ( brickOwn( floor( cell ) ) - 0.5 ) * 0.45;
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.30, 0.27, 0.23 ), joint * near * 0.6 );
		}
	}` );

	};
	material.customProgramCacheKey = () => 'brick viaduct';
	return material;

}
