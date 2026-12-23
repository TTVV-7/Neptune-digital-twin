import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three';
import { roadGrid, roadIndex } from './build.js';
import { canopyParts } from './front-canopies.js';
import { corniceParts } from './cornices.js';
import { buildingTest } from './district.js';
import { escapeParts } from './fire-escapes.js';
import { showCells } from './front-kit.js';
import { FRONTS, WALK_UP } from './front-walls.js';
import { walkMaterial } from './ground-materials.js';
import { WALK } from './pavement.js';
import { stoopParts } from './stoops.js';

// What stands out from the old street fronts of a square, all together: the steps and front yards (stoops.js),
// the fire escapes, the cornices, the canopies, and the paving from the walls to the sidewalk where a map of
// green ground would have grass up to the doors. For the parts of the world front-walls.js's FRONTS lists, and nothing
// anywhere else. main.js builds it for the first square, dress.js for the ones past it.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// (Where nobody says what the sidewalks are made of.)
let spare = null;
const PAVED_TO = TOUCH ? 120 : 260, PATCH = 400;

/**
 * @param city the square's data ({ region, roads })
 * @param footprints build.js's, each with its `front`
 * @param at( e, n ) the ground's height
 * @param shops where the shops' fronts are (shops.js's list: { at, right, out, width }): no steps or canopy over one
 * @param skip( e, n ) whether nothing's to stand there (a ramp down to a tunnel)
 * @param walk what the sidewalks are made of, for the paving that carries on from them
 * @returns { group, update( camera ), paving (for grass.js: [ east, north, heading, across, out ]), paved( e, n ) whether a spot's on that (as high as the
 *   sidewalk: streetlife.js, walkers.js), before( e, n ) the same with what else stands there (gardens.js keeps off it),
 *   solid (for the colliders: what's driven on and into, never drawn), count }, or null where there's none
 */
export function* frontParts( city, footprints, at, { shops = [], skip = null, walk = null } = {} ) {

	if ( ! FRONTS[ city.region ] || ! footprints.some( f => f.front ) ) return null;
	const group = new Group(), cells = [];
	group.name = 'street fronts';
	const roads = city.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 3 ] && road[ 1 ] > 4 );
	const road = roadGrid( { roads } ), nearest = roadIndex( { roads } ), built = buildingTest( footprints );
	yield;
	// How far off the edge of the street is.
	const gapOf = ( e, n, far = 14 ) => { const near = nearest( e, n, far + 7, true ); return near ? Math.hypot( near[ 0 ] - e, near[ 1 ] - n ) - near[ 2 ] / 2 : Infinity; };
	const shopAt = shopTest( shops ?? [] ), taken = ( e, n, margin = 0.4 ) => shopAt( e, n, margin ) || !! skip?.( e, n );
	const known = new Map();
	const wallsOf = f => { if ( ! known.has( f ) ) known.set( f, streetWalls( f, gapOf, built ) ); return known.get( f ); };
	const { solid, yards, count } = yield* stoopParts( footprints, at, { road, built, taken, group, cells } );
	Object.assign( count, yield* escapeParts( footprints, { group, cells } ) );
	Object.assign( count, yield* corniceParts( footprints, { wallsOf, group, cells } ) );
	const canopies = yield* canopyParts( footprints, at, { road, built, taken, group, cells } );
	count.canopies = canopies.count;
	const paving = yield* pavingParts( footprints, at, { wallsOf, gapOf, built, group, cells, skip, walk: walk ?? ( spare ??= walkMaterial( 0 ) ) } );
	// (Squares of 20 m with what's in them, for before().)
	const grid = new Map(), put = item => { const reach = 14; for ( let x = Math.floor( ( item[ 0 ] - reach ) / 20 ); x <= Math.floor( ( item[ 0 ] + reach ) / 20 ); x ++ ) for ( let y = Math.floor( ( item[ 1 ] - reach ) / 20 ); y <= Math.floor( ( item[ 1 ] + reach ) / 20 ); y ++ ) { const key = x * 4096 + y; if ( grid.has( key ) ) grid.get( key ).push( item ); else grid.set( key, [ item ] ); } };
	yield;
	for ( const rect of paving ) put( rect );
	for ( const [ e, n, heading, half, out ] of canopies.before ) put( [ e + Math.sin( heading ) * out / 2, n + Math.cos( heading ) * out / 2, heading, half * 2, out, true ] );
	// (Cut into squares already, for tiles.js; clear of any ramp down to a tunnel, for build.js's openUp; and only what's to cast a shadow does, for main.js.)
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return {
		group, cells, count, paving, yards, solid: colliderOf( solid, cells ),
		paved( e, n ) { return this.before( e, n, 0, true ); },
		before( e, n, margin = 0.3, bare = false ) {

			for ( const [ x, y, heading, across, out, over ] of grid.get( Math.floor( e / 20 ) * 4096 + Math.floor( n / 20 ) ) ?? [] ) {

				if ( bare && over ) continue;
				const s = Math.sin( heading ), c = Math.cos( heading ), u = ( e - x ) * s + ( n - y ) * c, v = ( n - y ) * s - ( e - x ) * c;
				if ( Math.abs( u ) < out / 2 + margin && Math.abs( v ) < across / 2 + margin ) return true;

			}
			return false;

		},
		update( camera ) { showCells( cells, camera ); },
	};

}

// Whether a spot on a wall is in a shop's front: ( e, n, margin ) => boolean.
function shopTest( shops ) {

	const grid = new Map(), key = ( x, y ) => x * 4096 + y;
	for ( const shop of shops ) { const k = key( Math.floor( shop.at[ 0 ] / 16 ), Math.floor( shop.at[ 1 ] / 16 ) ); if ( grid.has( k ) ) grid.get( k ).push( shop ); else grid.set( k, [ shop ] ); }
	return ( e, n, margin ) => {

		const cx = Math.floor( e / 16 ), cy = Math.floor( n / 16 );
		for ( let x = cx - 1; x <= cx + 1; x ++ ) for ( let y = cy - 1; y <= cy + 1; y ++ ) for ( const { at: [ a, b ], right: [ rx, ry ], out: [ ox, oy ], width } of grid.get( key( x, y ) ) ?? [] ) {

			if ( Math.abs( ( e - a ) * rx + ( n - b ) * ry ) < width / 2 + margin && Math.abs( ( e - a ) * ox + ( n - b ) * oy ) < 1.6 ) return true;

		}
		return false;

	};

}

// A building's walls that face a street close by with nothing between, each with how far the street is.
export function streetWalls( f, gapOf, built ) {

	const out = [], n = f.p.length;
	for ( let i = 0; i < n; i ++ ) {

		const a = f.p[ i ], b = f.p[ ( i + 1 ) % n ], long = Math.hypot( b.x - a.x, b.y - a.y );
		if ( long < 1.2 ) continue;
		const ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long, ox = uy, oy = - ux, mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2;
		// (Most have the next house hard by: soonest seen.)
		if ( built( mx + ox * 1.2, my + oy * 1.2, f, 0 ) ) continue;
		const gap = gapOf( mx, my );
		// (Facing it: nearer the street a step out from the wall than at it.)
		if ( gap > 13 || gap < 0.5 || gapOf( mx + ox * 1.5, my + oy * 1.5 ) > gap - 1 ) continue;
		if ( built( mx + ox * Math.min( 3, gap ), my + oy * Math.min( 3, gap ), f, 0 ) ) continue;
		out.push( { i, a, b, long, ux, uy, ox, oy, gap } );

	}
	return out;

}

// The ground in front of the houses, poured like the sidewalk it carries on from: along each side of a house that
// faces a street, from behind its walls (whatever bays they have) out to the sidewalk, and round the corner.
function* pavingParts( footprints, at, { wallsOf, gapOf, built, group, cells, skip, walk } ) {

	const patches = new Map(), paving = [];
	let k = 0;
	for ( const f of footprints ) {

		if ( ! f.lot ) continue;
		if ( ++ k % 10 === 0 ) yield;
		const sides = [];
		for ( const wall of wallsOf( f ).sort( ( p, q ) => q.long - p.long ) ) {

			const { a, ux, uy, ox, oy, long } = wall, across = v => ( v.x - a.x ) * ux + ( v.y - a.y ) * uy, out = v => ( v.x - a.x ) * ox + ( v.y - a.y ) * oy;
			// (Part of a side that's in already: a bay's.)
			const of = sides.find( s => s.ox * ox + s.oy * oy > 0.5 && [ wall.a, wall.b ].every( v => { const z = s.out( v ); return z > - 2.8 && z < 3 && s.across( v ) > s.s0 - 0.3 && s.across( v ) < s.s1 + 0.3; } ) );
			if ( of ) { of.inner = Math.min( of.inner, of.out( wall.a ), of.out( wall.b ) ); continue; }
			if ( long < 2 && sides.length ) continue;
			const near = f.p.filter( v => out( v ) > - 2.8 ).map( across );
			sides.push( { ...wall, across, out, s0: Math.min( ...near ), s1: Math.max( ...near ), inner: 0 } );

		}
		for ( const { a, ux, uy, ox, oy, s0, s1, inner } of sides ) {

			const spot = ( s, z ) => [ a.x + ux * s + ox * z, a.y + uy * s + oy * z ];
			// How far out the sidewalk's inner edge is, at one place along it.
			// (`from`: where it was a step back, so it's mostly there at once.)
			const edge = ( s, from ) => {

				if ( skip?.( ...spot( s, 1 ) ) ) return 0;
				let z = from || 0.6, gap = gapOf( ...spot( s, z ) );
				for ( let i = 0; i < 4 && gap < 12; i ++ ) { const more = gap - WALK + 0.2; z += more; if ( Math.abs( more ) < 0.06 || z < 0 ) break; gap = gapOf( ...spot( s, z ) ); }
				return gap < 12 && z < 10 ? z : 0;

			};
			const line = [], step = ( s1 - s0 ) / Math.max( 1, Math.round( ( s1 - s0 ) / 2.6 ) );
			// (A long side along a straight street needs looking at at its ends and between, not every step.)
			const z0 = edge( s0 ), z1 = edge( s1, z0 ), steps = Math.round( ( s1 - s0 ) / step ), zs = [ z0 ];
			zs[ steps ] = z1;
			const between = ( i, j ) => {

				if ( j - i < 2 ) return;
				const m = ( i + j ) >> 1, want = zs[ i ] + ( zs[ j ] - zs[ i ] ) * ( m - i ) / ( j - i ), z = zs[ m ] = edge( s0 + m * step, want );
				if ( z && zs[ i ] && zs[ j ] && Math.abs( z - want ) < 0.05 && j - i < 9 ) { for ( let k = i + 1; k < j; k ++ ) zs[ k ] ??= k < m ? zs[ i ] + ( z - zs[ i ] ) * ( k - i ) / ( m - i ) : z + ( zs[ j ] - z ) * ( k - m ) / ( j - m ); return; }
				between( i, m );
				between( m, j );

			};
			between( 0, steps );
			for ( let i = 0; i <= steps; i ++ ) line.push( [ s0 + i * step, zs[ i ] ] );
			// (On past its ends while that's open ground, as far as it's deep.)
			const ends = [ line[ 0 ], line[ line.length - 1 ] ];
			for ( const way of [ - 1, 1 ] ) for ( let d = 0.7; d < 7; d += 0.9 ) {

				const s = way < 0 ? s0 - d : s1 + d, z = edge( s );
				if ( z < 0.4 || built( ...spot( s, 0.4 ), null, 0 ) || built( ...spot( s, - 1 ), f, 0 ) || d > Math.max( 2, line[ way < 0 ? 0 : line.length - 1 ][ 1 ] + 1 ) ) break;
				if ( way < 0 ) line.unshift( [ s, z ] ); else line.push( [ s, z ] );

			}
			const inside = Math.min( inner, 0 ) - 0.12, deep = Math.max( ...line.map( ( [ , z ] ) => z ) ), from = line[ 0 ][ 0 ], to = line[ line.length - 1 ][ 0 ];
			if ( deep < 0.25 ) continue;
			// How it goes with the ground from the sidewalk (0) back to the wall (1): in as many strips as that takes, or it
			// and the next house's would be a step apart where they meet.
			const height = ( s, z, t ) => at( ...spot( s, z + ( inside - z ) * t ) ), rows = [ 0, 1 ];
			for ( let pass = 0; pass < 3; pass ++ ) for ( let r = 0; r + 1 < rows.length; r ++ ) {

				const t = rows[ r ], u = rows[ r + 1 ], mid = ( t + u ) / 2;
				if ( ( u - t ) * ( deep - inside ) > 0.8 && line.some( ( [ s, z ] ) => Math.abs( height( s, z, mid ) - ( height( s, z, t ) + height( s, z, u ) ) / 2 ) > 0.02 ) ) rows.splice( ++ r, 0, mid );

			}
			// (Where it runs straight and even, only its ends are needed.)
			even( line, ( [ s, z ] ) => [ z, ...rows.map( t => height( s, z, t ) * ( t ? 2 : 6 ) ) ], 0.04 );
			const mid = spot( ( from + to ) / 2, deep / 2 ), key = `${ Math.floor( mid[ 0 ] / PATCH ) },${ Math.floor( mid[ 1 ] / PATCH ) }`;
			paving.push( [ mid[ 0 ], mid[ 1 ], Math.atan2( ox, oy ), to - from, deep ] );
			if ( ! patches.has( key ) ) patches.set( key, { position: [], normal: [], uv: [] } );
			const { position, normal, uv } = patches.get( key );
			// (A hair higher than the sidewalk, which it goes a hand over: the ground falls away at that one's edge.)
			const set = ( s, z, down = 0 ) => { const [ e, n ] = spot( s, z ); return [ - e, at( e, n ) + WALK_UP + 0.012 - down, n ]; };
			const quad = ( corners, normals, uvs ) => { for ( const c of [ 0, 1, 2, 0, 2, 3 ] ) { position.push( ...corners[ c ] ); normal.push( ...normals ); uv.push( ...uvs[ c ] ); } };
			// (Where along the street it is, by the way the street runs: so the joints carry on from house to house.)
			const along = s => ( a.x + ux * s ) * ux + ( a.y + uy * s ) * uy, wide = z => WALK - 0.2 + deep - z;
			const strip = ( [ p, y ], [ q, z ], down ) => {

				for ( let r = 0; r + 1 < rows.length; r ++ ) {

					const [ p0, q0, q1, p1 ] = [ [ p, y, rows[ r ] ], [ q, z, rows[ r ] ], [ q, z, rows[ r + 1 ] ], [ p, y, rows[ r + 1 ] ] ].map( ( [ s, z, t ] ) => [ s, z + ( inside - z ) * t ] );
					quad( [ p0, q0, q1, p1 ].map( ( [ s, z ] ) => set( s, z, down ) ), [ 0, 1, 0 ], [ p0, q0, q1, p1 ].map( ( [ s, z ] ) => [ along( s ), wide( z ) ] ) );

				}

			};
			for ( let j = 0; j + 1 < line.length; j ++ ) {

				const [ p, y ] = line[ j ], [ q, z ] = line[ j + 1 ];
				strip( line[ j ], line[ j + 1 ], 0 );
				// (At a corner the sidewalk's bend stands further off: a lip under it, a little lower.)
				if ( p < s0 - 0.1 || q > s1 + 0.1 ) quad( [ set( p, y + 1.1, 0.04 ), set( q, z + 1.1, 0.04 ), set( q, z - 0.05, 0.04 ), set( p, y - 0.05, 0.04 ) ], [ 0, 1, 0 ], [ [ along( p ), wide( y ) - 1.1 ], [ along( q ), wide( z ) - 1.1 ], [ along( q ), wide( z ) ], [ along( p ), wide( y ) ] ] );

			}
			// Its edges, where it ends at open ground; and a little way under the next house's where there's one, as the street
			// bends and leaves a crack between them.
			for ( const [ i, way ] of [ [ 0, 1 ], [ line.length - 1, - 1 ] ] ) {

				const [ s, z ] = line[ i ];
				if ( line[ i ] === ends[ way > 0 ? 0 : 1 ] ) { const next = [ s - way * 0.45, z ]; strip( ...way > 0 ? [ next, line[ i ] ] : [ line[ i ], next ], 0.01 ); }
				const corners = [ set( s, inside, 0.5 ), set( s, z, 0.5 ), set( s, z ), set( s, inside ) ];
				quad( way > 0 ? corners : [ corners[ 1 ], corners[ 0 ], corners[ 3 ], corners[ 2 ] ], [ ux * way, 0, - uy * way ], [ [ 0, 3 ], [ 1, 3 ], [ 1, 3.4 ], [ 0, 3.4 ] ] );

			}

		}

	}

	for ( const [ key, { position, normal, uv } ] of patches ) {

		yield;
		const g = new BufferGeometry(), count = position.length / 3, small = new Int8Array( count * 4 );
		for ( let i = 0; i < count; i ++ ) for ( let j = 0; j < 3; j ++ ) small[ i * 4 + j ] = normal[ i * 3 + j ] * 127;
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( small, 4, true ) );
		g.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		const mesh = new Mesh( g, walk ), [ x, y ] = key.split( ',' ).map( Number );
		mesh.name = 'front paving';
		mesh.receiveShadow = true;
		mesh.visible = false;
		cells.push( { mesh, range: PAVED_TO, half: PATCH * 0.75, x: - ( x + 0.5 ) * PATCH, z: ( y + 0.5 ) * PATCH } );
		group.add( mesh );

	}
	return paving;

}

// Takes out of a row of points ( [ how far along, ... ] ) those that the ones left give anyway: whose values, `of` each, are
// within `off` of a straight line between them.
function even( line, of, off ) {

	const values = line.map( of ), kept = [ 0 ];
	for ( let i = 0, j = 2; j <= line.length; j ++ ) {

		let straight = j < line.length;
		for ( let k = i + 1; straight && k < j; k ++ ) {

			const t = ( line[ k ][ 0 ] - line[ i ][ 0 ] ) / ( line[ j ][ 0 ] - line[ i ][ 0 ] );
			straight = values[ k ].every( ( v, q ) => Math.abs( values[ i ][ q ] + ( values[ j ][ q ] - values[ i ][ q ] ) * t - v ) < off );

		}
		if ( ! straight ) kept.push( i = j - 1 );

	}
	line.splice( 0, line.length, ...kept.map( k => line[ k ] ) );

}

// What a car rides on and runs into, never drawn: the paving, a hand over the ground the city has there; and a plain box
// round each flight of steps, sloped as they are ( [ east, north, heading, half its width, how far out, its foot, its top ] each).
function colliderOf( solid, cells ) {

	const group = new Group();
	group.name = 'front steps';
	group.visible = false;
	for ( const { mesh } of cells ) if ( mesh.name === 'front paving' ) group.add( Object.assign( new Mesh( mesh.geometry ), { name: group.name } ) );
	if ( solid.length ) group.add( stepBoxes( solid ) );
	for ( const mesh of group.children ) mesh.userData.clear = true;
	return group.children.length ? group : null;

}

function stepBoxes( solid ) {

	const position = new Float32Array( solid.length * 24 ), index = new Uint32Array( solid.length * 24 );
	solid.forEach( ( [ e, n, heading, half, out, y0, y1 ], k ) => {

		const ox = Math.sin( heading ), oy = Math.cos( heading ), rx = - oy, ry = ox, base = k * 8;
		// (At its far end as high as a car's bumper at least.)
		const low = Math.min( y1, y0 + 0.75 );
		[ [ - half, 0, y0 - 0.6 ], [ half, 0, y0 - 0.6 ], [ half, out, y0 - 0.6 ], [ - half, out, y0 - 0.6 ], [ - half, 0, y1 ], [ half, 0, y1 ], [ half, out, low ], [ - half, out, low ] ].forEach( ( [ x, z, y ], j ) => position.set( [ - ( e + rx * x + ox * z ), y, n + ry * x + oy * z ], ( base + j ) * 3 ) );
		index.set( [ 0, 3, 7, 0, 7, 4, 3, 2, 6, 3, 6, 7, 2, 1, 5, 2, 5, 6, 4, 7, 6, 4, 6, 5 ].map( v => v + base ), k * 24 );

	} );
	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	g.setIndex( new BufferAttribute( index, 1 ) );
	g.computeVertexNormals();
	return Object.assign( new Mesh( g ), { name: 'front steps' } );

}
