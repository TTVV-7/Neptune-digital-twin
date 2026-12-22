import { move, shrink } from '../shape.mjs';

// The IAC Building: ten floors of white-banded glass bent like sails, five bulging bays below and a narrower, twisted
// set above them. x ahead: uptown; z left: Eleventh Avenue and the river.
const sail = { style: 'ribbon', wall: '#f3f6f6', glass: 'sky', floor: 4.4, bay: 3 }, clear = { style: 'glass_fins', wall: '#dfe6e8', glass: 'silver', floor: 4.4, bay: 2 };
const low = [ [ 21.4, - 0.5 ], [ 22, 15.1 ], [ 3.9, 15.1 ], [ - 13.3, 17.3 ], [ - 12.6, 33.8 ], [ - 30.5, 34.9 ], [ - 31.4, 18.8 ], [ - 27.9, 15.1 ], [ - 31.1, 6.5 ], [ - 32.4, - 1.7 ], [ - 26.1, - 6.2 ], [ - 22.6, - 4.6 ], [ - 15.4, - 11.1 ], [ - 12.3, - 9.4 ], [ - 4.5, - 15.8 ], [ - 1.3, - 14.1 ], [ 5.8, - 20.6 ], [ 10.6, - 18.1 ], [ 16, - 24.8 ], [ 18.1, - 15.4 ], [ 16.8, - 4.5 ] ];
const high = [ [ 13.8, - 15.4 ], [ 14.2, - 7.1 ], [ 16.7, 3 ], [ 7.4, 13 ], [ 1.3, 10.9 ], [ - 6.6, 14.2 ], [ - 13.3, 14.6 ], [ - 13.8, 25 ], [ - 18.2, 25.6 ], [ - 23.3, 23.4 ], [ - 19, 13.9 ], [ - 22.4, 13.8 ], [ - 16.4, 2.8 ], [ - 19.8, 0.6 ], [ - 19.1, - 4.1 ], [ - 16.7, - 7.2 ], [ - 7, - 9.5 ], [ - 6.5, - 11.3 ], [ 2.2, - 13.6 ], [ 4.2, - 16.4 ] ];
// (The bays lean: in toward the back as they rise, by the river side more than the other.)
const lean = ( ring, k, dx, dz ) => move( shrink( ring, k ), dx, dz );

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'iac-building', at: [ 40.745652, - 74.007726 ], heading: 31.7, pieces: [
		{ ring: low, y: [ 0, 4.4 ], ...clear },
		{ ring: low, y: [ 4.4, 26.4 ], top: lean( low, 0.93, 0.6, 1.6 ), ...sail },
		{ ring: lean( high, 1.04, 0, 0.3 ), y: [ 26.4, 46.2 ], top: lean( high, 0.9, - 1.2, 1.6 ), ...sail },
	].map( outward ),
};
