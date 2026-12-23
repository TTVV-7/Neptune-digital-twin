import { shrink, stack } from '../../new-york/shape.mjs';

// The West Royal towers over Park Royal: white balconies floor on floor, stepping in at the top under a pale green tin pyramid.
const wall = { style: 'balcony_bands', wall: '#f0ebdf', glass: 'green', floor: 2.9, bay: 3.2 }, green = { finish: 'ribs', wall: '#a5cdb0' }, white = { finish: 'stone', wall: '#eee9dc' };
export const royal = ( ring, h ) => {

	const eave = h - 10.5, roof = shrink( ring, 0.9 );
	return [
		...stack( [ [ ring, eave - 4.5 ], [ shrink( ring, 0.9 ), eave - 1.5 ], [ shrink( ring, 0.82 ), eave ] ], wall ),
		{ ring: roof, y: [ eave, eave + 0.5 ], ...white }, { ring: roof, y: [ eave + 0.5, h ], top: shrink( ring, 0.12 ), ...green },
	];

};
export default { id: 'west-royal', at: [ 49.326428, - 123.133582 ], heading: 121.1, pieces: royal( [ [ - 16.3, 1.4 ], [ - 13.7, 0.3 ], [ - 13.8, - 7.3 ], [ - 16, - 9.6 ], [ - 11.3, - 14.7 ], [ - 10.4, - 13 ], [ - 3.6, - 13 ], [ - 3.5, - 9.9 ], [ 3.3, - 9.9 ], [ 3.3, - 13.1 ], [ 9.5, - 13.2 ], [ 11.3, - 14.7 ], [ 15.8, - 10.3 ], [ 13.7, - 8.5 ], [ 13.5, 0.2 ], [ 15, 1.2 ], [ 15.5, 5.8 ], [ 11.1, 9.9 ], [ 7.9, 10.4 ], [ 7.1, 12.3 ], [ 5.3, 12.9 ], [ 4.7, 15.1 ], [ - 4.4, 15.1 ], [ - 4.7, 13.1 ], [ - 6.5, 12.3 ], [ - 6.3, 10.4 ], [ - 10.8, 10.4 ], [ - 15.8, 6.6 ] ], 73 ) };
