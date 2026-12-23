import { box } from '../../new-york/shape.mjs';

// The flats by Waterfront Park with the pale green tin roofs: cream walls, a steep green roof on each wing.
const wall = { style: 'stucco_apartments', wall: '#ddd0b4', glass: 'smoke', floor: 2.9, bay: 3.4 }, green = { finish: 'ribs', wall: '#9cc7ab' };
const wing = ( x0, z0, x1, z1 ) => { const long = x1 - x0 > z1 - z0, r = 4.5; const a = [ x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5 ]; const mz = ( z0 + z1 ) / 2, mx = ( x0 + x1 ) / 2; return [ { ring: box( x0, z0, x1, z1 ), y: [ 0, 8.8 ], ...wall }, { ring: box( ...a ), y: [ 8.8, 13.6 ], top: long ? box( x0 + r, mz - 0.6, x1 - r, mz + 0.6 ) : box( mx - 0.6, z0 + r, mx + 0.6, z1 - r ), ...green } ]; };
export default { id: 'quayside-village', at: [ 49.311718, - 123.084328 ], heading: 124, pieces: [ ...wing( - 41.5, - 24.3, 49.2, - 11 ), ...wing( - 34, - 11, - 17, 30.4 ), ...wing( 27, - 15, 50, 30.6 ) ] };
