// Train sheds drawn (sheds-plan.js says where): arched roofs of iron ribs and glass on rows of columns, or a flat one on steel, over
// the station's tracks and platforms.
import { DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';

const FAR = 900, ARC = 12;
const LOOKS = {
	britain: { steel: 0x7c8f96, roof: 0x5d656b, under: 0xcfcabb, wall: 0x9a6f58, stone: 0xd2c5aa },
	japan: { steel: 0xc9d0d0, roof: 0xdfe3e2, under: 0xd3d7d5, wall: 0xb9b8b2, stone: 0xd5d4ce },
	europe: { steel: 0x5f7472, roof: 0x707a7c, under: 0xd4cfc0, wall: 0xc2b08e, stone: 0xddd0b4 },
	america: { steel: 0x54625e, roof: 0x5c6664, under: 0xc6c5ba, wall: 0xa7785e, stone: 0xcfc4ae },
};
const PANE = 0x9fb4ba, GLASSED = 0x2c3a40;

let glass = null;
const panes = () => glass ??= new MeshStandardMaterial( { vertexColors: true, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.42, side: DoubleSide, depthWrite: false } );

// What a raised one stands on: a storey of arches with shops in them round its tracks, open where a street or a path goes through; `foot`
// is the street's height from the rails (below 0).
const FLOOR = - 0.42;
function under( parts, one, look, at, local, sheet, foot ) {

	const { spots, reach: [ left, right ] = [ one.left, one.right ], open = [ [], [], [], [] ] } = one, last = spots.length - 1, top = FLOOR - 0.75, wide = left + right;
	// The floor the tracks lie on, and its underside.
	for ( let i = 0; i < last; i ++ ) { sheet( parts, i, - right, FLOOR, left, FLOOR, [ 0, 1 ], 0x8f8b82 ); sheet( parts, i, - right, top, left, top, [ 0, - 1 ], 0xb5b2a8 ); }
	// One bay of wall, `long` wide, in its own measures: along it, up, out from it.
	const bay = ( w, long, way ) => {

		const h = long / 2, pier = Math.min( 0.9, long * 0.12 ), a = h - pier, spring = Math.max( foot + 1.6, top - 1.1 - a * 0.55 ), rise = top - 0.9 - spring, N = 8;
		w.box( - h, h, top - 0.25, FLOOR + 0.55, - 0.35, 0.3, look.stone );
		for ( const s of [ - 1, 1 ] ) { w.box( s > 0 ? a : - h, s > 0 ? h : - a, foot - 1.2, top - 0.25, - 0.3, 0.12, look.wall, { under: false } ); w.box( s > 0 ? a - 0.06 : - h, s > 0 ? h : - a + 0.06, spring - 0.2, spring + 0.08, - 0.3, 0.2, look.stone ); }
		const arc = k => { const t = Math.PI * k / N; return [ - Math.cos( t ) * a, spring + Math.sin( t ) * rise ]; };
		for ( let k = 0; k < N; k ++ ) {

			const [ x0, y0 ] = arc( k ), [ x1, y1 ] = arc( k + 1 );
			for ( const [ z, out ] of [ [ 0.05, 1 ], [ - 0.3, - 1 ] ] ) w.quad( [ x0, y0, z ], [ x1, y1, z ], [ x1, top - 0.25, z ], [ x0, top - 0.25, z ], [ 0, 0, out ], look.wall );
			w.quad( [ x0, y0, 0.05 ], [ x1, y1, 0.05 ], [ x1, y1, - 0.3 ], [ x0, y0, - 0.3 ], [ - x0 - x1, - 1, 0 ], look.stone );
			if ( ! way ) w.quad( [ x0, spring, - 0.22 ], [ x1, spring, - 0.22 ], [ x1, y1, - 0.22 ], [ x0, y0, - 0.22 ], [ 0, 0, 1 ], GLASSED );

		}
		if ( way ) return;
		w.quad( [ - a, foot + 0.5, - 0.22 ], [ a, foot + 0.5, - 0.22 ], [ a, spring, - 0.22 ], [ - a, spring, - 0.22 ], [ 0, 0, 1 ], GLASSED );
		w.box( - a, a, foot - 1.2, foot + 0.5, - 0.3, - 0.12, look.stone, { under: false } );
		w.box( - a, a, spring - 0.09, spring + 0.09, - 0.24, - 0.1, look.steel );
		for ( const x of [ - a / 3, a / 3 ] ) w.box( x - 0.06, x + 0.06, foot + 0.5, top - 1, - 0.24, - 0.12, look.steel );

	};
	// ( along a line from p to q, out to its right )
	const wall = ( p, q, way ) => { const long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 2 ] - p[ 2 ] ), c = ( q[ 0 ] - p[ 0 ] ) / long, s = ( q[ 2 ] - p[ 2 ] ) / long, mx = ( p[ 0 ] + q[ 0 ] ) / 2, mz = ( p[ 2 ] + q[ 2 ] ) / 2, y = p[ 1 ]; bay( parts.within( ( [ a, up, out ] ) => [ mx + c * a + s * out, y + up, mz + s * a - c * out ] ), long, way ); };
	for ( let i = 0; i < last; i ++ ) { wall( at( i + 1, left, 0 ), at( i, left, 0 ), open[ 0 ].includes( i ) ); wall( at( i, - right, 0 ), at( i + 1, - right, 0 ), open[ 1 ].includes( i ) ); }
	const n = Math.max( 1, Math.round( wide / 8 ) ), off = j => - right + wide * j / n;
	for ( let j = 0; j < n; j ++ ) { wall( at( 0, off( j + 1 ), 0 ), at( 0, off( j ), 0 ), open[ 2 ].includes( j ) ); wall( at( last, off( j ), 0 ), at( last, off( j + 1 ), 0 ), open[ 3 ].includes( j ) ); }
	// Posts under the floor, out of the ways through.
	for ( let i = 1; i < last; i += 1 ) if ( ! [ i - 1, i ].some( k => open[ 0 ].includes( k ) || open[ 1 ].includes( k ) ) ) for ( let j = 1; j < n; j ++ ) if ( ! open[ 2 ].length && ! open[ 3 ].length ) local( i, off( j ) ).box( - 0.35, 0.35, foot - 0.5, top, - 0.35, 0.35, 0xb5b2a8, { under: false } );

}

/** One shed into `parts`, its glass into `clear`; `y` the ground's height there. */
export function raiseShed( parts, clear, one, y, ground = null ) {

	const { spots, lines, vault, tracks, walls, left, right } = one, look = LOOKS[ one.style ] ?? LOOKS.europe, last = spots.length - 1, widest = Math.max( ...lines.slice( 1 ).map( ( v, i ) => v - lines[ i ] ) );
	const at = ( i, off, up ) => { const s = spots[ i ]; return [ s[ 0 ] - s[ 3 ] * off, y + up, s[ 1 ] + s[ 2 ] * off ]; };
	const local = ( i, off ) => { const s = spots[ i ], o = at( i, off, 0 ); return parts.within( ( [ a, up, c ] ) => [ o[ 0 ] + s[ 2 ] * a - s[ 3 ] * c, o[ 1 ] + up, o[ 2 ] + s[ 3 ] * a + s[ 2 ] * c ] ); };
	const sheet = ( to, i, o0, u0, o1, u1, out, hex ) => { const s = spots[ i ]; to.quad( at( i, o0, u0 ), at( i + 1, o0, u0 ), at( i + 1, o1, u1 ), at( i, o1, u1 ), [ - s[ 3 ] * out[ 0 ], out[ 1 ], s[ 2 ] * out[ 0 ] ], hex ); };
	const riseOf = w => one.high > w * 0.36 ? Math.min( w * 0.5, one.high - 6.8 ) : Math.max( 3.5, Math.min( 17, w * 0.32 ) ), eave = vault ? Math.max( 6.8, Math.min( 13, ( one.high ?? 0 ) - riseOf( widest ) ) ) : Math.max( 6.8, Math.min( 13, one.high ?? 8 ) );
	const free = off => tracks.every( ( [ a, b ] ) => off < a - 1.95 || off > b + 1.95 );
	const walled = off => vault && free( off ) && ( off === left && walls[ 0 ] || off === - right && walls[ 1 ] );
	let columns = 0;
	if ( ground !== null ) under( parts, one, look, at, local, sheet, ground - y );
	for ( const off of lines ) if ( ! walled( off ) ) for ( let i = 0; i <= last; i ++ ) if ( free( off ) ) {

		const here = local( i, off );
		columns ++;
		here.box( - 0.2, 0.2, 0, eave, - 0.2, 0.2, look.steel, { under: false } );
		here.box( - 0.34, 0.34, 0, 1.5, - 0.34, 0.34, look.steel, { under: false } );
		here.box( - 0.32, 0.32, eave - 0.5, eave - 0.2, - 0.32, 0.32, look.steel );

	}

	// A girder along each row of them.
	for ( const off of lines ) for ( let i = 0; i < last; i ++ ) { sheet( parts, i, off + 0.16, eave - 0.6, off + 0.16, eave + 0.1, [ 1, 0 ], look.steel ); sheet( parts, i, off - 0.16, eave - 0.6, off - 0.16, eave + 0.1, [ - 1, 0 ], look.steel ); sheet( parts, i, off - 0.16, eave - 0.6, off + 0.16, eave - 0.6, [ 0, - 1 ], look.steel ); }

	if ( vault ) for ( let k = 1; k < lines.length; k ++ ) {

		const a = lines[ k - 1 ], b = lines[ k ], mid = ( a + b ) / 2, half = ( b - a ) / 2, rise = riseOf( b - a );
		const arc = ( j, r = 0 ) => { const t = Math.PI * j / ARC; return [ mid - Math.cos( t ) * ( half - r ), eave + Math.sin( t ) * ( rise - r ) ]; };
		for ( let j = 0; j < ARC; j ++ ) {

			const [ o0, u0 ] = arc( j ), [ o1, u1 ] = arc( j + 1 ), t = Math.PI * ( j + 0.5 ) / ARC, out = [ - Math.cos( t ) / half, Math.sin( t ) / rise ], l = Math.hypot( ...out ); out[ 0 ] /= l; out[ 1 ] /= l;
			const lit = j >= 3 && j < ARC - 3, [ p0, q0 ] = arc( j, 0.55 ), [ p1, q1 ] = arc( j + 1, 0.55 );
			for ( let i = 0; i < last; i ++ ) {

				if ( lit ) sheet( clear, i, o0, u0, o1, u1, out, PANE );
				else { sheet( parts, i, o0, u0 + 0.06, o1, u1 + 0.06, out, look.roof ); sheet( parts, i, o0, u0 - 0.06, o1, u1 - 0.06, out.map( v => - v ), look.under ); }
				// (The bars its panes lie on.)
				if ( lit ) sheet( parts, i, o0 - 0.05, u0 + 0.05, o0 + 0.05, u0 + 0.05, [ 0, 1 ], look.steel ), sheet( parts, i, o0 - 0.05, u0 - 0.05, o0 + 0.05, u0 - 0.05, [ 0, - 1 ], look.steel );

			}

			// Its ribs, one to each pair of columns.
			for ( let i = 0; i <= last; i ++ ) {

				const s = spots[ i ], push = ( o, u, d ) => { const v = at( i, o, u ); return [ v[ 0 ] + s[ 2 ] * d, v[ 1 ], v[ 2 ] + s[ 3 ] * d ]; };
				for ( const d of [ 1, - 1 ] ) parts.quad( push( o0, u0, 0.14 * d ), push( o1, u1, 0.14 * d ), push( p1, q1, 0.14 * d ), push( p0, q0, 0.14 * d ), [ s[ 2 ] * d, 0, s[ 3 ] * d ], look.steel );
				parts.quad( push( p0, q0, 0.14 ), push( p1, q1, 0.14 ), push( p1, q1, - 0.14 ), push( p0, q0, - 0.14 ), [ s[ 3 ] * out[ 0 ], - out[ 1 ], - s[ 2 ] * out[ 0 ] ], look.steel );

			}

		}
		// Glass across each end, over the trains.
		for ( const i of [ 0, last ] ) for ( let j = 0; j < ARC; j ++ ) {

			const [ o0, u0 ] = arc( j ), [ o1, u1 ] = arc( j + 1 ), s = spots[ i ];
			clear.quad( at( i, o0, eave - 0.2 ), at( i, o1, eave - 0.2 ), at( i, o1, u1 ), at( i, o0, u0 ), [ s[ 2 ], 0, s[ 3 ] ], PANE );
			if ( j ) local( i, o0 ).box( - 0.08, 0.08, eave - 0.2, u0, - 0.08, 0.08, look.steel );

		}
		for ( const i of [ 0, last ] ) local( i, mid ).box( - 0.2, 0.2, eave - 0.7, eave - 0.1, - half, half, look.steel );

	} else {

		// A flat roof, lit by a strip of glass along the middle of each span.
		for ( let i = 0; i < last; i ++ ) for ( let k = 1; k < lines.length; k ++ ) {

			const a = lines[ k - 1 ], b = lines[ k ], w = Math.min( 1.6, ( b - a ) * 0.12 ), m = ( a + b ) / 2;
			for ( const [ p, q ] of [ [ a, m - w ], [ m + w, b ] ] ) { sheet( parts, i, p, eave + 0.7, q, eave + 0.7, [ 0, 1 ], look.roof ); sheet( parts, i, p, eave + 0.1, q, eave + 0.1, [ 0, - 1 ], look.under ); }
			sheet( clear, i, m - w, eave + 0.7, m + w, eave + 0.7, [ 0, 1 ], PANE );

		}
		for ( let i = 0; i < last; i ++ ) for ( const [ off, sign ] of [ [ left, 1 ], [ - right, - 1 ] ] ) sheet( parts, i, off + 0.02 * sign, eave - 0.1, off + 0.02 * sign, eave + 0.95, [ sign, 0 ], look.steel );
		for ( const [ i, sign ] of [ [ 0, - 1 ], [ last, 1 ] ] ) for ( const d of [ 1, - 1 ] ) { const s = spots[ i ]; parts.quad( at( i, - right, eave - 0.1 ), at( i, left, eave - 0.1 ), at( i, left, eave + 0.95 ), at( i, - right, eave + 0.95 ), [ s[ 2 ] * sign * d, 0, s[ 3 ] * sign * d ], look.steel ); }
		for ( let i = 0; i <= last; i ++ ) local( i, ( left - right ) / 2 ).box( - 0.12, 0.12, eave - 0.35, eave + 0.1, - ( left + right ) / 2, ( left + right ) / 2, look.steel );

	}

	// Brick along an arched one's side where nothing else is built: a pier to each rib, a round-headed window's panes between.
	for ( const [ sign, off ] of [ [ 1, left ], [ - 1, - right ] ] ) if ( walled( off ) ) for ( let i = 0; i < last; i ++ ) {

		for ( const [ u0, u1, hex, back ] of [ [ - 0.8, 0.9, look.stone, 0.06 ], [ 0.9, 2.4, look.wall, 0 ], [ 2.4, eave - 1.4, PANE, - 0.12 ], [ eave - 1.4, eave - 0.3, look.wall, 0 ], [ eave - 0.3, eave + 0.25, look.stone, 0.12 ] ] ) for ( const face of [ 1, - 1 ] ) { const o = off + sign * ( 0.3 + face * ( 0.12 + back ) ); sheet( parts, i, o, u0, o, u1, [ sign * face, 0 ], hex ); }
		const here = local( i, off + sign * 0.3 );
		here.box( - 0.55, 0.55, 0, eave - 0.3, - 0.26, 0.26, look.wall, { under: false } );

	}

	return { columns, eave };

}

// How high the rails of a raised one run: planElevated's points by its middle, the lowest but for one that dips, or they would sink in its floor. Null where it
// has next to none up there (a single line high over a station that's on the ground).
const STOREYS = 13;
export function railsBy( { spots, left, right, y: ground }, rails ) {

	const heights = [], [ x, y, ux, uy ] = spots[ spots.length >> 1 ], long = Math.hypot( spots.at( - 1 )[ 0 ] - spots[ 0 ][ 0 ], spots.at( - 1 )[ 1 ] - spots[ 0 ][ 1 ] ) / 2;
	let many = 0;
	for ( const { points } of rails?.tracks ?? [] ) {

		const own = points.filter( p => { const dx = p.e - x, dy = p.n - y, off = - dx * uy + dy * ux; return Math.abs( dx * ux + dy * uy ) < long && off < left && off > - right && p.h - ground < STOREYS; } );
		if ( own.length ) many ++;
		for ( const p of own ) heights.push( p.h );

	}
	const most = heights.sort( ( a, b ) => a - b )[ heights.length >> 1 ];
	return many * 45 > left + right && most - ground > 4 ? heights.find( h => h > most - 0.8 ) : null;

}

// How far out each side of a raised one's floor goes: past its roof to the far side of a track or a platform along its edge, unless there's a
// street down there.
const REACH = 9, SHELF = 2.3;
function footing( { spots, left, right }, rails, roadsNear ) {

	const reach = [ left, right ];
	for ( const [ k, sign ] of [ [ 0, 1 ], [ 1, - 1 ] ] ) {

		const own = reach[ k ], past = [], out = ( e, n ) => { for ( const [ x, y, ux, uy ] of spots ) { const dx = e - x, dy = n - y, off = sign * ( dy * ux - dx * uy ); if ( Math.abs( dx * ux + dy * uy ) < 6 && off > own - 4 && off < own + REACH ) past.push( off ); } };
		for ( const run of rails?.runs ?? [] ) for ( const p of run ) for ( const lat of [ p.lo - SHELF, p.hi + SHELF ] ) out( p.e + p.un * lat, p.n - p.ue * lat );
		const far = Math.max( own, ...past );
		if ( far > own + 0.1 && spots.filter( ( [ x, y, ux, uy ] ) => roadsNear?.( x - uy * far * sign, y + ux * far * sign, 0.3 ) ).length < spots.length * 0.3 ) reach[ k ] = far;

	}
	return reach;

}

/** Whether a spot is up in a raised station's hall, or on its floor. */
export function hallTest( sheds, rails = null, roadsNear = null ) {

	const halls = ( sheds?.list ?? [] ).filter( one => one.raised && railsBy( one, rails ) !== null ).map( one => ( { spots: one.spots, reach: footing( one, rails, roadsNear ) } ) );
	return ( e, n ) => halls.some( ( { spots, reach: [ left, right ] } ) => {

		const first = spots[ 0 ], last = spots.at( - 1 ), along = ( [ x, y, ux, uy ] ) => ( e - x ) * ux + ( n - y ) * uy;
		if ( along( first ) < - 0.5 || along( last ) > 0.5 ) return false;
		const [ x, y, ux, uy ] = spots.reduce( ( a, b ) => Math.abs( along( b ) ) < Math.abs( along( a ) ) ? b : a ), off = ( n - y ) * ux - ( e - x ) * uy;
		return off < left + 0.1 && off > - right - 0.1;

	} );

}

/** @param sheds what place.js keeps: { list: [ planShed's, with y ] }; rails: the raised tracks (elevated.js's planElevated) */
export function buildSheds( sheds, { rails = null, roadsNear = null } = {} ) {

	const group = new Group(), solid = new Group(), cells = [], place = ( [ e, y, n ] ) => new Vector3( - e, y, n ), parts = new Parts( place, 240 ), clear = new Parts( place, 240 );
	group.name = 'sheds'; solid.name = 'sheds to run into';
	for ( const one of sheds?.list ?? [] ) { const up = one.raised ? railsBy( one, rails ) : null; raiseShed( parts, clear, up === null ? one : { ...one, reach: footing( one, rails, roadsNear ) }, up ?? one.y, up === null ? null : one.y ); }
	for ( const [ mesh, see ] of [ ...parts.meshes( steelPaint(), 'shed' ).map( m => [ m, false ] ), ...clear.meshes( panes(), 'shed-glass' ).map( m => [ m, true ] ) ] ) {

		mesh.castShadow = ! see; mesh.receiveShadow = true;
		group.add( mesh );
		mesh.geometry.computeBoundingSphere();
		const { center, radius } = mesh.geometry.boundingSphere;
		cells.push( { mesh, x: center.x, z: center.z, r: radius } );
		if ( see ) continue;
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'shed'; hard.visible = false;
		solid.add( hard );

	}

	return { group, solid: cells.length ? solid : null, count: sheds?.list.length ?? 0, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
