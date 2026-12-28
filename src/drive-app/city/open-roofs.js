// Roofs on posts drawn (roofs-plan.js says where): a flat deck with a band round its edge, beams under a big one, and its posts.
import { Group, Mesh, ShapeUtils, Vector2, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';

const FAR = 700;
// Their tops, bands and posts: painted steel, mostly pale.
const LOOKS = [ [ 0xd6d6d0, 0xeeeeea, 0xb9bec0 ], [ 0xc4c8c8, 0xdfe3e3, 0x8f979b ], [ 0x9aa1a4, 0x5b6a74, 0x5b6a74 ], [ 0xcfc6b2, 0xe6dcc6, 0x8a7a66 ], [ 0xb8bdb6, 0x3f6f62, 0x3f6f62 ] ];

/** One roof into `parts`: { ring (dm, flat), y (its underside), thick, posts: [ [ x, y, the ground there ] ], pick }. */
export function raiseRoof( parts, { ring, y, thick, posts, pick = 0 } ) {

	const [ top, band, steel ] = LOOKS[ pick % LOOKS.length ], line = [];
	for ( let i = 0; i + 1 < ring.length; i += 2 ) line.push( new Vector2( ring[ i ] / 10, ring[ i + 1 ] / 10 ) );
	const cw = ShapeUtils.area( line ) < 0;
	for ( const [ a, b, c ] of ShapeUtils.triangulateShape( line, [] ) ) for ( const [ h, out, hex ] of [ [ y + thick, 1, top ], [ y, - 1, 0xdedcd4 ] ] ) { const [ p, q, r ] = [ a, b, c ].map( k => [ line[ k ].x, h, line[ k ].y ] ); parts.quad( p, q, r, r, [ 0, out, 0 ], hex ); }
	line.forEach( ( p, i ) => {

		const q = line[ ( i + 1 ) % line.length ], l = p.distanceTo( q );
		if ( l < 0.05 ) return;
		const s = cw ? - 1 : 1, out = [ ( q.y - p.y ) / l * s, 0, - ( q.x - p.x ) / l * s ];
		parts.quad( [ p.x, y - 0.06, p.y ], [ q.x, y - 0.06, q.y ], [ q.x, y + thick + 0.12, q.y ], [ p.x, y + thick + 0.12, p.y ], out, band );
		parts.quad( [ p.x, y + thick, p.y ], [ q.x, y + thick, q.y ], [ q.x, y + thick + 0.12, q.y ], [ p.x, y + thick + 0.12, p.y ], out.map( v => - v ), band );

	} );
	const r = thick < 0.3 ? 0.06 : thick < 0.6 ? 0.14 : 0.2;
	for ( const [ x, z, g ] of posts ) { parts.box( x - r, x + r, g - 0.3, y, z - r, z + r, steel, { under: false } ); if ( r > 0.1 ) parts.box( x - r * 1.9, x + r * 1.9, y - 0.16, y, z - r * 1.9, z + r * 1.9, steel ); }

}

/** @param roofs what place.js keeps: { rings, list: raiseRoof's }; but: the ones left to features.js */
export function buildOpenRoofs( roofs, { but = null } = {} ) {

	const group = new Group(), solid = new Group(), cells = [], parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 240 ), list = ( roofs?.list ?? [] ).filter( one => ! but?.has( one ) );
	group.name = 'open roofs'; solid.name = 'roofs to run into';
	for ( const one of list ) raiseRoof( parts, one );
	for ( const mesh of parts.meshes( steelPaint(), 'open-roof' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh );
		mesh.geometry.computeBoundingSphere();
		const { center, radius } = mesh.geometry.boundingSphere, hard = new Mesh( mesh.geometry, mesh.material );
		cells.push( { mesh, x: center.x, z: center.z, r: radius } );
		hard.name = 'open-roof'; hard.visible = false;
		solid.add( hard );

	}

	return { group, solid: cells.length ? solid : null, count: list.length, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
