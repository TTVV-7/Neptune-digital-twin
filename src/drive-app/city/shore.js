import { BufferAttribute, BufferGeometry, Color, Mesh } from 'three';

// Where City Drive's land meets its water. The ground is a point every 10 m or so, each land or
// sea, and drawn straight from that a coast is a flight of steps. Here every point near a coast knows how
// far it is from it (place.js measures that off the map's own outline; a listed city's is worked out from its
// points and smoothed), so the ground can be cut off along the real line: at a stone quay in
// town, a beach where there's sand, a rocky bank along parks and wild land. The same distances colour the
// water by how far out it is (water.js). The ponds are cut out of theirs the same way.

// The ground is level with what's built at the shore (build.js's SHORE, 0.8 m) where it'd slope under it.
const EDGE = 0.72;
const known = new WeakMap();

const kindOf = ( ground, name ) => ( ground.kinds_names ?? [ 'land', 'sea', 'green', 'sand', 'lake' ] ).indexOf( name );

// How far each of the ground's points is outside (below 0) or inside (above) its waters of a kind (m): the
// sea, unless it's `lake` (its ponds).
export function seaDistance( ground, name = 'sea' ) {

	let kept = known.get( ground );
	if ( ! kept ) known.set( ground, kept = {} );
	return kept[ name ] ??= measure( ground, kindOf( ground, name ), ground.shores );

}

// A river between stone walls (place.js's `walled`): the ground's heights with each wet point beside the land as high as the
// land round it, so the city is level right to the wall's top and not let down to the river's bed.
// A harbour city (`quays`, in its file's ground) has the same along its built shores only: not by its beaches and parks,
// nor where the shore's a bank higher than a quay.
const walls = new WeakMap(), QUAY = 5;
export function toTheWall( ground ) {

	let made = walls.get( ground );
	if ( made ) return made;
	const { columns, rows, kinds, heights } = ground, sea = kindOf( ground, 'sea' ), land = kindOf( ground, 'land' ), beach = kindOf( ground, 'sand' );
	made = Float32Array.from( heights );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c;
		if ( kinds[ i ] !== sea ) continue;
		let sum = 0, n = 0, built = 0, sand = 0;
		for ( let y = Math.max( 0, r - 1 ); y <= Math.min( rows - 1, r + 1 ); y ++ ) for ( let x = Math.max( 0, c - 1 ); x <= Math.min( columns - 1, c + 1 ); x ++ ) {

			const j = y * columns + x;
			if ( kinds[ j ] !== sea ) { sum += heights[ j ]; n ++; built += kinds[ j ] === land; sand += kinds[ j ] === beach; }

		}

		if ( n && ( ground.walled || ! sand && built * 2 > n && sum < QUAY * n ) ) made[ i ] = sum / n;

	}

	walls.set( ground, made );
	return made;

}

function measure( { columns, rows, spacing, kinds }, kind, shores ) {

	const exact = shores ? new Float32Array( columns * rows ) : null;
	if ( shores ) for ( let k = 0; k + 1 < shores.length; k += 2 ) exact[ shores[ k ] ] = shores[ k + 1 ] / 100;

	const n = columns * rows, far = 1e5, out = new Float32Array( n ).fill( far );
	const wet = i => kinds[ i ] === kind;
	// The points beside the line first: as the map's outline says, or half a square off it.
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c, is = wet( i );
		const edge = ( c > 0 && wet( i - 1 ) !== is ) || ( c < columns - 1 && wet( i + 1 ) !== is ) || ( r > 0 && wet( i - columns ) !== is ) || ( r < rows - 1 && wet( i + columns ) !== is );
		if ( edge ) out[ i ] = exact?.[ i ] > 0 ? Math.min( exact[ i ], spacing ) : spacing / 2;

	}

	// Then each from its neighbours, down the rows and back up.
	const a = spacing, b = spacing * 1.414;
	const from = ( i, j, d ) => { if ( out[ j ] + d < out[ i ] ) out[ i ] = out[ j ] + d; };
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c;
		if ( c > 0 ) from( i, i - 1, a );
		if ( r > 0 ) { from( i, i - columns, a ); if ( c > 0 ) from( i, i - columns - 1, b ); if ( c < columns - 1 ) from( i, i - columns + 1, b ); }

	}

	for ( let r = rows - 1; r >= 0; r -- ) for ( let c = columns - 1; c >= 0; c -- ) {

		const i = r * columns + c;
		if ( c < columns - 1 ) from( i, i + 1, a );
		if ( r < rows - 1 ) { from( i, i + columns, a ); if ( c > 0 ) from( i, i + columns - 1, b ); if ( c < columns - 1 ) from( i, i + columns + 1, b ); }

	}

	for ( let i = 0; i < n; i ++ ) out[ i ] *= wet( i ) ? 1 : - 1;
	if ( ! exact ) for ( let pass = 0; pass < 2; pass ++ ) {

		// (The steps eased out of it: each point near the line takes its neighbours' middle, but stays on its side.)
		const was = out.slice();
		for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

			const i = r * columns + c;
			if ( Math.abs( was[ i ] ) > spacing * 2.5 ) continue;
			const mean = ( was[ i ] * 2 + was[ i - 1 ] + was[ i + 1 ] + was[ i - columns ] + was[ i + columns ] + ( was[ i - columns - 1 ] + was[ i - columns + 1 ] + was[ i + columns - 1 ] + was[ i + columns + 1 ] ) * 0.5 ) / 8;
			out[ i ] = wet( i ) ? Math.max( mean, spacing * 0.2 ) : Math.min( mean, - spacing * 0.2 );

		}

	}

	return out;

}

// A polygon of points { x, y, z, h, s, ... } cut where `of( point )` is 0, keeping where it's below.
function cut( polygon, of ) {

	const out = [];
	for ( let i = 0; i < polygon.length; i ++ ) {

		const a = polygon[ i ], b = polygon[ ( i + 1 ) % polygon.length ], fa = of( a ), fb = of( b );
		if ( fa <= 0 ) out.push( a );
		if ( ( fa < 0 && fb > 0 ) || ( fa > 0 && fb < 0 ) ) {

			const t = fa / ( fa - fb ), land = a.s < b.s ? a : b;
			const p = { kind: land.kind, colour: land.colour, gx: a.gx + ( b.gx - a.gx ) * t, gz: a.gz + ( b.gz - a.gz ) * t };
			for ( const key of [ 'x', 'z', 'h', 's' ] ) p[ key ] = a[ key ] + ( b[ key ] - a[ key ] ) * t;
			if ( Math.abs( of( p ) ) < 1e-3 && of === shoreLine ) { p.s = 0; p.line = true; }
			out.push( p );

		}

	}

	return out;

}

const shoreLine = p => p.s;
const STONE = new Color( 0x9d968a ), WEED = new Color( 0x4b4a3a ), DEEP = new Color( 0x2e302a ), GOLDEN = new Color( 0xd9c594 ), GOLDEN_DAMP = new Color( 0x9c8559 ), ROCK = new Color( 0x7d776b ), SLICK = new Color( 0x45433a );
const jitter = ( x, z, k ) => { const v = Math.sin( x * 12.9898 + z * 78.233 + k * 37.719 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * The ground's squares that are part land and part sea, cut off along the shore, and what stands at the cut: a
 * quay's wall, a beach running down into the water, or rocks.
 * @param mixed( r, c ) is called for buildGround's squares: true when it's done here.
 * @param tint( i ): a point's colour
 * @param sand: its beaches' colour, where they aren't golden
 * What it returns has a 1 in `walls` for each point of a quay's wall (ground-materials.js lays it in courses of stone).
 */
export function shoreline( ground, first, tint, sand = null ) {

	const SAND = sand === null ? GOLDEN : new Color( sand ), DAMP = sand === null ? GOLDEN_DAMP : new Color( sand ).multiplyScalar( 0.45 );
	const { columns, rows, spacing, west, north, kinds, walled } = ground, heights = walled || ground.quays ? toTheWall( ground ) : ground.heights;
	const names = ground.kinds_names ?? [ 'land', 'sea', 'green', 'sand', 'lake' ], sea = names.indexOf( 'sea' );
	const s = seaDistance( ground ), position = [], colour = [], index = [], walls = [];
	const slope = ( i, r, c ) => {

		const gx = - ( ( c < columns - 1 ? s[ i + 1 ] : s[ i ] ) - ( c > 0 ? s[ i - 1 ] : s[ i ] ) ), gz = - ( ( r < rows - 1 ? s[ i + columns ] : s[ i ] ) - ( r > 0 ? s[ i - columns ] : s[ i ] ) );
		return [ gx, gz ];

	};
	const corner = ( r, c ) => {

		const i = r * columns + c, [ gx, gz ] = slope( i, r, c ), kind = names[ kinds[ i ] ];
		return { x: - ( west + c * spacing ), z: north - r * spacing, h: heights[ i ], s: s[ i ] || - 0.01, gx, gz, kind: walled || kind === 'land' || kind === 'lake' ? 0 : kind === 'sand' ? 1 : 2, colour: kinds[ i ] === sea ? null : tint( i ) };

	};
	const push = ( x, y, z, c, wall = 0 ) => { position.push( x, y, z ); colour.push( c.r, c.g, c.b ); walls.push( wall ); return first + position.length / 3 - 1; };
	const c0 = new Color();
	// A point's height on the cut ground: never under the shore's own, and a beach or a bank lower at the water.
	const top = p => p.line ? Math.max( p.h, p.kind === 0 ? EDGE : p.kind === 1 ? 0.34 : 0.6 ) : Math.max( p.h, Math.min( EDGE, p.own ?? EDGE ) );
	const fan = polygon => {

		if ( polygon.length < 3 ) return;
		const at = polygon.map( p => push( p.x, top( p ), p.z, p.line && p.kind === 1 ? c0.copy( p.colour ?? SAND ).lerp( SAND, 0.7 ) : p.colour ?? STONE ) );
		for ( let i = 1; i + 1 < at.length; i ++ ) index.push( at[ 0 ], at[ i ], at[ i + 1 ] );

	};
	// What's below the cut at a point: [ how far out, height, colour ] down to under the water.
	const below = p => {

		const y = top( p ), k = Math.hypot( p.gx, p.gz ) || 1, ox = p.gx / k, oz = p.gz / k;
		const at = ( out, down, c ) => [ p.x + ox * out, down, p.z + oz * out, c ];
		if ( p.kind === 0 && ( walled || y < 5 ) ) return [ at( 0, y, STONE ), at( 0.05, 0.3, STONE ), at( 0.06, 0.12, WEED ), at( 0.1, - 3, DEEP ) ].map( v => [ ...v, 1 ] );
		if ( p.kind === 1 && y < 2 ) return [ at( 0, y, SAND ), at( 2.4, Math.min( y, 0.08 ), DAMP ), at( 5, - 0.3, DAMP ), at( 12, - 1.4, DEEP ) ];
		const wide = Math.min( 7, 1.2 + y * 0.45 ), j = jitter( Math.round( p.x * 4 ), Math.round( p.z * 4 ), 1 ), q = jitter( Math.round( p.x * 4 ), Math.round( p.z * 4 ), 2 );
		return [ at( 0, y, ROCK ), at( wide * ( 0.3 + 0.4 * j ), y * ( 0.45 + 0.3 * q ), ROCK ), at( wide * ( 0.8 + 0.5 * q ), 0.18 + 0.2 * j, SLICK ), at( wide * 1.2 + 1.8 + 1.4 * j, - 2, DEEP ) ];

	};

	return {
		position, colour, index, walls,
		mixed( r, c ) {

			const a = r * columns + c, ids = [ a, a + 1, a + columns, a + columns + 1 ];
			let wet = 0;
			for ( const i of ids ) if ( kinds[ i ] === sea ) wet ++;
			if ( ! wet || wet === 4 ) return false;
			const [ A, B, D, E ] = [ corner( r, c ), corner( r, c + 1 ), corner( r + 1, c ), corner( r + 1, c + 1 ) ];
			for ( const p of [ A, B, D, E ] ) p.own = p.h;
			// (On the same two triangles as the rest of the ground, so what's laid on it sits on it.)
			for ( const triangle of [ [ A, D, B ], [ B, D, E ] ] ) {

				const land = cut( triangle, shoreLine );
				if ( land.length < 3 ) continue;
				fan( cut( land, p => EDGE - p.h ) );
				fan( cut( land, p => p.h - EDGE ) );
				for ( let i = 0; i < land.length; i ++ ) {

					const p = land[ i ], q = land[ ( i + 1 ) % land.length ];
					if ( ! p.line || ! q.line ) continue;
					const from = below( p ), to = below( q );
					for ( let k = 0; k + 1 < from.length; k ++ ) {

						const four = [ from[ k ], from[ k + 1 ], to[ k + 1 ], to[ k ] ].map( v => push( ...v ) );
						index.push( four[ 0 ], four[ 1 ], four[ 2 ], four[ 0 ], four[ 2 ], four[ 3 ] );

					}

				}

			}

			return true;

		},
	};

}

// The ponds' and small lakes' surfaces: the ground's squares within them, cut along their edges, a little over it.
export function pondSurfaces( ground, material, more = [] ) {

	const { columns, rows, spacing, west, north, heights, kinds } = ground, lake = kindOf( ground, 'lake' );
	const some = lake >= 0 && kinds.includes( lake ), position = more;
	if ( ! some && ! more.length ) return null;
	const s = some ? seaDistance( ground, 'lake' ) : null;
	const corner = ( r, c ) => { const i = r * columns + c; return { x: - ( west + c * spacing ), z: north - r * spacing, h: heights[ i ], s: - ( s[ i ] || - 0.01 ), gx: 0, gz: 0, kind: 0, colour: null }; };
	if ( some ) for ( let r = 0; r < rows - 1; r ++ ) for ( let c = 0; c < columns - 1; c ++ ) {

		const a = r * columns + c;
		if ( kinds[ a ] !== lake && kinds[ a + 1 ] !== lake && kinds[ a + columns ] !== lake && kinds[ a + columns + 1 ] !== lake ) continue;
		const [ A, B, D, E ] = [ corner( r, c ), corner( r, c + 1 ), corner( r + 1, c ), corner( r + 1, c + 1 ) ];
		for ( const triangle of [ [ A, D, B ], [ B, D, E ] ] ) {

			const p = cut( triangle, shoreLine );
			for ( let i = 1; i + 1 < p.length; i ++ ) for ( const q of [ p[ 0 ], p[ i ], p[ i + 1 ] ] ) position.push( q.x, q.h + 0.07, q.z );

		}

	}

	if ( ! position.length ) return null;
	const geometry = new BufferGeometry(), up = new Float32Array( position.length );
	for ( let i = 1; i < up.length; i += 3 ) up[ i ] = 1;
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( up, 3 ) );
	geometry.computeBoundingSphere();
	geometry.computeBoundingBox();
	const mesh = new Mesh( geometry, material );
	mesh.name = 'ponds';
	return mesh;

}
