import { box } from '../shape.mjs';

// 53 West 53: three blades of glass side by side that lean in as they rise and end at three heights, one gold, one black
// (the highest) and one silver, with the concrete frame showing as slanting lines all over them.
const line = ( from, to ) => ( { from, to } );
// Four walls from a ring to another, with its frame: lines on wall i from (along, up) to (along, up), 0 to 1.
const blade = ( ring, top, y1, look, frame, walls, lines ) => {

	const mix = ( p, q, k ) => [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * k, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * k ];
	const list = [];
	for ( const i of walls ) for ( const { from, to } of lines ) {

		const j = ( i + 1 ) % 4, a = ring[ i ], b = ring[ j ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ex = ( b[ 0 ] - a[ 0 ] ) / long, ez = ( b[ 1 ] - a[ 1 ] ) / long, w = 0.6;
		const at = ( [ u, v ] ) => { const m = mix( mix( a, b, u ), mix( top[ i ], top[ j ], u ), v ); return [ [ w, - 0.4 ], [ - w, - 0.4 ], [ - w, 0.4 ], [ w, 0.4 ] ].map( ( [ t, o ] ) => [ m[ 0 ] + ex * t + ez * o, m[ 1 ] + ez * t - ex * o ] ); };
		list.push( { ring: at( from ), y: [ from[ 1 ] * y1, to[ 1 ] * y1 ], top: at( to ), finish: 'metal', wall: frame } );

	}

	return [ ...look.map( ( [ v0, v1, style ] ) => ( { ring: ring.map( ( p, k ) => mix( p, top[ k ], v0 ) ), y: [ v0 * y1, v1 * y1 ], top: ring.map( ( p, k ) => mix( p, top[ k ], v1 ) ), ...style } ) ), ...list ];

};
const wide = [ line( [ 0, 0.02 ], [ 1, 0.2 ] ), line( [ 1, 0.02 ], [ 0, 0.27 ] ), line( [ 1, 0.2 ], [ 0.1, 0.42 ] ), line( [ 0, 0.27 ], [ 1, 0.5 ] ), line( [ 0, 0.44 ], [ 0.95, 0.71 ] ), line( [ 1, 0.5 ], [ 0, 0.76 ] ), line( [ 0, 0.68 ], [ 1, 0.93 ] ), line( [ 1, 0.74 ], [ 0.1, 0.98 ] ) ];
const thin = [ line( [ 0, 0.03 ], [ 1, 0.24 ] ), line( [ 1, 0.24 ], [ 0, 0.46 ] ), line( [ 0, 0.46 ], [ 1, 0.7 ] ), line( [ 1, 0.7 ], [ 0, 0.95 ] ), line( [ 1, 0.03 ], [ 0.05, 0.35 ] ), line( [ 0.1, 0.6 ], [ 1, 0.9 ] ) ];
const pane = { style: 'glass_fins', floor: 4.1, bay: 2.6 };
const blue = { ...pane, wall: '#7d8a94', glass: 'blue' }, black = { ...pane, style: 'glass_dark', wall: '#3e4246', glass: 'black' };
const silver = { ...pane, wall: '#dde2e4', glass: 'silver' }, gold = { ...pane, wall: '#cbb173', glass: 'gold' };

export default {
	id: '53w53', at: [ 40.761711, - 73.978198 ], heading: 28.3, pieces: [
		{ ring: [ [ 16, - 15.1 ], [ 40.8, - 14.7 ], [ 40.7, 18.4 ], [ 21.5, 18 ], [ 21.5, 10.3 ], [ 16, 10.3 ] ], y: [ 0, 24.6 ], ...blue, glass: 'smoke' },
		...blade( box( - 19.5, - 13.5, 16.5, 5.6 ), box( - 2, - 12.4, 7, 3.6 ), 320, [ [ 0, 0.77, blue ], [ 0.77, 1, black ] ], '#33373b', [ 1, 3 ], wide ),
		...blade( box( - 19.5, 5.6, 16.4, 18 ), box( - 6, 5.8, 2, 11 ), 272, [ [ 0, 0.3, blue ], [ 0.3, 1, silver ] ], '#5d6469', [ 1, 2, 3 ], thin ),
		...blade( box( - 19.5, - 21, 16.4, - 13.5 ), box( - 11, - 18.6, - 1, - 13.7 ), 238, [ [ 0, 0.35, blue ], [ 0.35, 1, gold ] ], '#6d5b36', [ 0, 1, 3 ], thin ),
	],
};
