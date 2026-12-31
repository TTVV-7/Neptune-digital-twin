// The plain shapes that the standard structures are put together from (works.js, refinery.js).
import { BoxGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, Vector3 } from 'three';
import { box, part } from './rooftops.js';

// A bar from one spot to another, `t` thick.
export function strut( a, b, t, hex ) {

	const from = new Vector3( ...a ), to = new Vector3( ...b ), long = from.distanceTo( to ), g = new BoxGeometry( t, t, long );
	g.lookAt( to.clone().sub( from ) );
	const mid = from.add( to ).multiplyScalar( 0.5 );
	return part( g, hex, mid.x, mid.y, mid.z );

}

export const hoop = ( r, t, hex, y, sides = 28 ) => part( new TorusGeometry( r, t, 3, sides ).rotateX( Math.PI / 2 ), hex, 0, y, 0 );
export const wall = ( r0, r1, y0, y1, hex, sides = 28 ) => part( new CylinderGeometry( r1, r0, y1 - y0, sides, 1, true ), hex, 0, ( y0 + y1 ) / 2, 0 );
// (A seam or a hoop close on a wall: its outer face alone.)
export const seam = ( r, hex, y, tall, sides ) => wall( r, r, y - tall / 2, y + tall / 2, hex, sides );
export const cap = ( r0, r1, y0, y1, hex, sides = 28 ) => part( r1 ? new CylinderGeometry( r1, r0, y1 - y0, sides ) : new ConeGeometry( r0, y1 - y0, sides ), hex, 0, ( y0 + y1 ) / 2, 0 );
export const round = ( n, fn ) => Array.from( { length: n }, ( _, i ) => fn( Math.cos( i / n * Math.PI * 2 ), Math.sin( i / n * Math.PI * 2 ), i ) ).flat();
// A ladder up a side, out at z.
export const ladder = ( z, y0, y1, hex ) => [ box( 0.05, y1 - y0, 0.05, hex, - 0.22, y0, z ), box( 0.05, y1 - y0, 0.05, hex, 0.22, y0, z ), ...Array.from( { length: Math.floor( ( y1 - y0 ) / 0.6 ) }, ( _, i ) => box( 0.42, 0.035, 0.035, hex, 0, y0 + 0.4 + i * 0.6, z ) ) ];
