// Breakwaters and groynes drawn (breakwaters-plan.js says where): heaps of rock with boulders down their sides, walls of concrete, groynes
// of posts and planks, and pontoons moored in a row. All solid.
import { Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';
import { WALL, moundHeight, shapeOf } from './breakwaters-plan.js';
import { Copies } from './district.js';
import { raiseRoof } from './open-roofs.js';

const FAR = 2200, NEAR = 420;
const DRY = [ 0x8f8b83, 0x9b968c, 0x7f7c76, 0x88837a, 0xa39e93 ], WET = [ 0x55534d, 0x4d4f45, 0x5e5b54 ], GRAVEL = [ 0xa19b8e, 0x9b9588 ], CONCRETE = [ 0xb3aea3, 0xaea99e ], TIMBER = 0x6b5a48, OLD = 0x57493b;
const chance = ( a, b, c = 0 ) => { let h = Math.imul( Math.round( a * 10 ) ^ 0x9e3779b9, 2246822519 ) ^ Math.imul( Math.round( b * 10 ) + 374761393, 3266489917 ) ^ Math.imul( c + 1, 668265263 ); h = Math.imul( h ^ h >>> 15, 2246822519 ); return ( ( h ^ h >>> 13 ) >>> 0 ) / 4294967296; };

let boulder = null;
function boulderShape() {

	if ( boulder ) return boulder;
	const shape = new IcosahedronGeometry( 0.62, 0 ), at = shape.getAttribute( 'position' );
	for ( let i = 0; i < at.count; i ++ ) { const x = at.getX( i ), y = at.getY( i ), z = at.getZ( i ), k = 0.78 + chance( x * 31, y * 47, Math.round( z * 53 ) ) * 0.45; at.setXYZ( i, x * k, y * k, z * k ); }
	shape.computeVertexNormals();
	return boulder = shape;

}

/** One heap or wall into `parts`, and its boulders into `rocks`. `ground`: how high the land is there, `half`: only as far as this square's edge. */
function pile( parts, rocks, mound, { ground, half, share, onWay } ) {

	const { x0, y0, step, across, down, high, far, run } = shapeOf( mound ), wall = mound.made === WALL, inFrame = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half;
	// (Each point of it a stone's width off where it'd be, but for its flat top.)
	const made = new Map(), point = i => { let at = made.get( i ); if ( ! at ) made.set( i, at = place( i ) ); return at; }, place = i => {

		const c = i % across, r = Math.floor( i / across ), x = x0 + c * step, y = y0 + r * step, loose = ! wall && far[ i ] < run - 0.2, by = loose ? step * 0.34 : 0;
		return [ x + ( chance( x, y ) - 0.5 ) * 2 * by, Math.max( high[ i ], ground( x, y ) > 0.5 ? ground( x, y ) + 0.05 : - 9 ) + ( loose ? ( chance( x, y, 1 ) - 0.5 ) * 0.75 : 0 ), y + ( chance( x, y, 2 ) - 0.5 ) * 2 * by ];

	};
	const face = ( i, j, k ) => {

		if ( Math.max( high[ i ], high[ j ], high[ k ] ) < - 1.2 || Math.min( high[ i ], high[ j ], high[ k ] ) < - 5 ) return;
		const a = point( i ), b = point( j ), c = point( k ), u = b.map( ( v, n ) => v - a[ n ] ), w = c.map( ( v, n ) => v - a[ n ] ), n = [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ], l = Math.hypot( ...n ) || 1, up = n[ 1 ] < 0 ? - 1 : 1;
		const mid = ( a[ 1 ] + b[ 1 ] + c[ 1 ] ) / 3, flat = Math.min( far[ i ], far[ j ], far[ k ] ) >= run - 0.2, list = wall ? CONCRETE : mid < 0.75 ? WET : flat ? GRAVEL : DRY;
		parts.quad( a, b, c, c, n.map( v => v / l * up ), list[ Math.floor( chance( a[ 0 ], c[ 2 ], 3 ) * list.length ) ] );

	};
	for ( let r = 0; r + 1 < down; r ++ ) for ( let c = 0; c + 1 < across; c ++ ) {

		const i = r * across + c, x = x0 + ( c + 0.5 ) * step, y = y0 + ( r + 0.5 ) * step;
		if ( ! inFrame( x, y ) ) continue;
		face( i, i + 1, i + across );
		face( i + 1, i + across + 1, i + across );
		if ( wall || far[ i ] < - 1.6 || far[ i ] > run + 0.6 || chance( x, y, 4 ) > share * step * step / 4 || onWay( x, y ) ) continue;
		const e = x + ( chance( x, y, 5 ) - 0.5 ) * step, n = y + ( chance( x, y, 6 ) - 0.5 ) * step, up = moundHeight( [ mound ], e, n ), land = ground( e, n );
		if ( up === null || land > up + 0.3 ) continue;
		const s = ( mound.top < 2 ? 0.9 : 1.25 ) * ( 0.75 + chance( x, y, 7 ) * 0.9 ), list = up < 0.45 ? WET : DRY;
		rocks.add( e, up + s * 0.12, n, chance( x, y, 8 ) * 6.3, ( chance( x, y, 9 ) - 0.5 ) * 1.2, s * ( 0.9 + chance( x, y, 10 ) * 0.5 ), s * 0.85, s * ( 0.9 + chance( x, y, 11 ) * 0.6 ), list[ Math.floor( chance( x, y, 12 ) * list.length ) ] );

	}

}

// A groyne of timber: a post every couple of metres with planks between, stepping down the beach into the sea.
function fence( parts, line, ground, half ) {

	const spots = [];
	for ( let i = 1, over = 0; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], l = Math.hypot( bx - ax, by - ay ); for ( let d = over; d <= l; d += 2.2 ) { spots.push( [ ax + ( bx - ax ) * d / l, ay + ( by - ay ) * d / l ] ); over = d + 2.2 - l; } }
	const tops = spots.map( q => Math.max( 0.75, ground( ...q ) + 0.95 ) );
	spots.forEach( ( [ x, y ], i ) => {

		if ( Math.abs( x ) > half || Math.abs( y ) > half ) return;
		const g = Math.max( - 1.5, ground( x, y ) - 0.4 );
		parts.box( x - 0.14, x + 0.14, g, tops[ i ] + 0.3 + chance( x, y ) * 0.25, y - 0.14, y + 0.14, OLD );
		if ( ! i ) return;
		const [ u, v ] = spots[ i - 1 ];
		for ( const d of [ 0.14, 0.42, 0.7, 0.98 ] ) parts.beam( [ u, tops[ i - 1 ] - d, v ], [ x, tops[ i ] - d, y ], 0.1, 0.24, d === 0.42 ? OLD : TIMBER );

	} );

}

/** @param city what place.js keeps: its breakwaters { fences, floats }, and ground.mounds; ground: how high the land is by itself; share: how much of the slopes have boulders */
export function buildBreakwaters( city, { ground, half = Infinity, share = 0.8 } = {} ) {

	const mounds = city.ground.mounds ?? [], { fences = [], floats = [] } = city.breakwaters ?? {}, group = new Group(), solid = new Group(), cells = [], near = [];
	group.name = 'breakwaters'; solid.name = 'breakwaters to run into';
	const parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 240 ), rocks = new Copies( boulderShape(), new MeshLambertMaterial(), 120 );
	for ( const mound of mounds ) {

		const { x0, y0, step, across, down } = shapeOf( mound ), x1 = x0 + across * step, y1 = y0 + down * step, ways = [];
		for ( const [ line, width ] of city.roads ?? [] ) for ( let i = 0; i + 3 < line.length; i += 2 ) if ( Math.max( line[ i ], line[ i + 2 ] ) > x0 * 10 && Math.min( line[ i ], line[ i + 2 ] ) < x1 * 10 && Math.max( line[ i + 1 ], line[ i + 3 ] ) > y0 * 10 && Math.min( line[ i + 1 ], line[ i + 3 ] ) < y1 * 10 ) ways.push( [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, width / 2 + 1 ] );
		const onWay = ( x, y ) => ways.some( ( [ ax, ay, bx, by, by_ ] ) => { const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); return Math.hypot( ax + dx * t - x, ay + dy * t - y ) < by_; } );
		pile( parts, rocks, mound, { ground, half, share, onWay } );

	}

	for ( const flat of fences ) fence( parts, Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ), ground, half );
	for ( const ring of floats ) if ( Math.abs( ring[ 0 ] ) <= half * 10 && Math.abs( ring[ 1 ] ) <= half * 10 ) raiseRoof( parts, { ring, y: - 0.4, thick: 0.95, posts: [], pick: 1 } );
	for ( const mesh of parts.meshes( steelPaint(), 'breakwater' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh );
		mesh.geometry.computeBoundingSphere();
		const { center, radius } = mesh.geometry.boundingSphere, hard = new Mesh( mesh.geometry, mesh.material );
		cells.push( { mesh, x: center.x, z: center.z, r: radius } );
		hard.name = 'breakwater'; hard.visible = false;
		solid.add( hard );

	}

	if ( rocks.count ) rocks.build( group, near, false, NEAR );
	return { group, solid: cells.length ? solid : null, count: { mounds: mounds.length, rocks: rocks.count, fences: fences.length, floats: floats.length }, update( camera ) {

		for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r;
		for ( const c of near ) c.mesh.visible = Math.hypot( c.x - camera.x, c.z - camera.z ) < ( c.range ?? NEAR ) + ( c.half ?? 60 );

	} };

}
