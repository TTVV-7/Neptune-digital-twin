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
const PANE = 0x9fb4ba;

let glass = null;
const panes = () => glass ??= new MeshStandardMaterial( { vertexColors: true, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.42, side: DoubleSide, depthWrite: false } );

/** One shed into `parts`, its glass into `clear`; `y` the ground's height there. */
export function raiseShed( parts, clear, one, y ) {

	const { spots, lines, vault, tracks, walls, left, right } = one, look = LOOKS[ one.style ] ?? LOOKS.europe, last = spots.length - 1, widest = Math.max( ...lines.slice( 1 ).map( ( v, i ) => v - lines[ i ] ) );
	const at = ( i, off, up ) => { const s = spots[ i ]; return [ s[ 0 ] - s[ 3 ] * off, y + up, s[ 1 ] + s[ 2 ] * off ]; };
	const local = ( i, off ) => { const s = spots[ i ], o = at( i, off, 0 ); return parts.within( ( [ a, up, c ] ) => [ o[ 0 ] + s[ 2 ] * a - s[ 3 ] * c, o[ 1 ] + up, o[ 2 ] + s[ 3 ] * a + s[ 2 ] * c ] ); };
	const sheet = ( to, i, o0, u0, o1, u1, out, hex ) => { const s = spots[ i ]; to.quad( at( i, o0, u0 ), at( i + 1, o0, u0 ), at( i + 1, o1, u1 ), at( i, o1, u1 ), [ - s[ 3 ] * out[ 0 ], out[ 1 ], s[ 2 ] * out[ 0 ] ], hex ); };
	const riseOf = w => one.high > w * 0.36 ? Math.min( w * 0.5, one.high - 6.8 ) : Math.max( 3.5, Math.min( 17, w * 0.32 ) ), eave = vault ? Math.max( 6.8, Math.min( 13, ( one.high ?? 0 ) - riseOf( widest ) ) ) : Math.max( 6.8, Math.min( 13, one.high ?? 8 ) );
	const free = off => tracks.every( ( [ a, b ] ) => off < a - 1.95 || off > b + 1.95 );
	const walled = off => vault && free( off ) && ( off === left && walls[ 0 ] || off === - right && walls[ 1 ] );
	let columns = 0;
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

/** @param sheds what place.js keeps: { list: [ planShed's, with y ] } */
export function buildSheds( sheds ) {

	const group = new Group(), solid = new Group(), cells = [], place = ( [ e, y, n ] ) => new Vector3( - e, y, n ), parts = new Parts( place, 240 ), clear = new Parts( place, 240 );
	group.name = 'sheds'; solid.name = 'sheds to run into';
	for ( const one of sheds?.list ?? [] ) raiseShed( parts, clear, one, one.y );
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
