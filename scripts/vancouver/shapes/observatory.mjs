import { box } from '../../new-york/shape.mjs';

// The Observatory, North Vancouver's tall white tower: two white fins rise past its roof. (Added to it as it's measured.)
const white = { finish: 'stone', wall: '#f2f2ee' };
const fin = ( x0, z0, x1, z1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 68, 84 ], top: [ [ x0, z0 ], [ x1, z0 ], [ x1, ( z0 + z1 ) / 2 ], [ x0, ( z0 + z1 ) / 2 ] ], ...white } );
export default { id: 'observatory', at: [ 49.313307, - 123.078529 ], heading: 23.3, own: true, pieces: [ fin( - 12.6, 4, - 10.6, 11.6 ), fin( 4, - 13, 6, - 5 ), fin( - 8, - 8, - 6.4, - 1 ), fin( 6, 0, 7.8, 5 ) ] };
