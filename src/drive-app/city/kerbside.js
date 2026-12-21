// Which side of a street cars park on, for the parked ones (models.js) and for the traffic that has
// to get past them (traffic.js).

// From the middle of a parked car to the kerb (m), and the room one takes up.
export const PARKED_IN = 1.05;
export const PARKED_WIDE = 2.1;

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * The sides of a street cars park on: [ -1 (left of its line), 1 (right) ], one of them on a street
 * too narrow for both, or none.
 * @param id its place in the city file's roads
 */
export function parkingSides( id, width, kind, bridge = false ) {

	if ( kind !== 'minor' || bridge || width < 7 || width > 15 ) return [];
	return width < 9.5 ? [ hash( id, 71 ) < 0.5 ? - 1 : 1 ] : [ - 1, 1 ];

}
