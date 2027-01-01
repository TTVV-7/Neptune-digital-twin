import { Group, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// What stands on the beaches (beach-plan.js says where): logs worn grey by the sea, driftwood, parasols and loungers, towels, painted
// huts, hooded wicker chairs, windbreaks, lifeguards' chairs and towers, racks of boards and kayaks. Each is one shape copied wherever
// it stands, drawn near the view; all but the logs, huts and towers fly when they're driven into.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const WHITE = 0xffffff, WOOD = 0xa9855a, GREY = 0xa39a8c, END = 0xc3b391, DARK = 0x3a3733, STEEL = 0xb5babd, CREAM = 0xefe7d3, WICKER = 0xb08a54;
// (Bare wood the sea and sun have bleached, in streaks.)
const WORN = [ 0xbab1a2, 0xa69d8e, 0xc4bcae, 0xaea596 ];
// Parasols' and huts' colours, and a club's.
const GAY = [ 0xd8402f, 0x2673b8, 0xf0b72c, 0x2f9e77, 0xe8743b, 0x3fb0c8, 0xd6568c, 0xf2ead8 ], HUTS = [ 0x6fb1cf, 0xf0d27a, 0xd98a8a, 0x8fbf9a, 0xe9e4d6, 0x5f84b0, 0xe7a65c, 0xb9a2cf ];
const pick = ( list, t ) => list[ Math.floor( t * 997 ) % list.length ];

// A round pole lying along z, thinner toward its top, its two sawn ends paler.
function trunk( s, long, r0, r1, sides, bend = 0 ) {

	const ring = ( z, r, x ) => Array.from( { length: sides }, ( _, k ) => { const a = k / sides * Math.PI * 2; return [ x + Math.cos( a ) * r, r0 * 0.72 + Math.sin( a ) * r, z ]; } ), cuts = bend ? [ - 0.5, - 0.1, 0.25, 0.5 ] : [ - 0.5, 0.5 ];
	const rings = cuts.map( t => ring( t * long, r0 + ( r1 - r0 ) * ( t + 0.5 ), bend * Math.cos( t * Math.PI ) ) );
	for ( let i = 0; i + 1 < rings.length; i ++ ) for ( let k = 0; k < sides; k ++ ) { const a = ( k + 0.5 ) / sides * Math.PI * 2; s.face( [ rings[ i ][ k ], rings[ i ][ ( k + 1 ) % sides ], rings[ i + 1 ][ ( k + 1 ) % sides ], rings[ i + 1 ][ k ] ], Math.sin( a ) < - 0.2 ? 0x968d80 : WORN[ ( k * 3 + i ) % 4 ], 0.9, [ Math.cos( a ), Math.sin( a ), 0 ] ); }
	s.face( rings[ 0 ], END, 0.6, [ 0, 0, - 1 ] ); s.face( rings.at( - 1 ), END, 0.6, [ 0, 0, 1 ] );

}

const MAKE = {
	// (A log lies across the way to the water: x is along it, so it's made along z and turned.)
	log( s, fine ) { trunk( s, 8.4, 0.46, 0.34, fine ? 10 : 6 ); },
	drift( s, fine ) {

		s.only( 0, 1 ); trunk( s, 4.6, 0.24, 0.13, fine ? 7 : 4, 0.3 );
		s.only( 2 ); trunk( s, 6.2, 0.36, 0.2, fine ? 8 : 5, 0.22 );
		// (A root end, its stubs spread; a few sticks by it.)
		s.only( 1, 2 ); for ( let k = 0; k < ( fine ? 7 : 3 ); k ++ ) { const a = k * 0.93; s.bar( [ 0.05, 0.3, - 2.2 ], [ Math.cos( a ) * 0.75, 0.34 + Math.sin( a ) * 0.55, - 2.75 - 0.2 * ( k % 3 ) ], 0.13, 0.11, 0x8d8375 ); }
		s.only(); if ( fine ) for ( const [ x, z, t, l ] of [ [ 0.9, 0.5, 0.7, 1.5 ], [ - 0.8, 1.1, - 0.4, 1.1 ], [ 1.3, - 0.9, 1.9, 1 ] ] ) s.bar( [ x, 0.06, z ], [ x + Math.sin( t ) * l, 0.12, z + Math.cos( t ) * l ], 0.09, 0.09, GREY );

	},
	// A lifeguard's chair: four splayed legs, a ladder up the back, a seat with arms under a small roof, a ring buoy on the side.
	chair( s, fine ) {

		s.own = true;
		for ( const x of [ - 1, 1 ] ) for ( const z of [ - 1, 1 ] ) s.bar( [ x * 0.95, 0, z * 0.95 ], [ x * 0.5, 2.15, z * 0.45 ], 0.11, 0.11, WHITE );
		for ( const y of [ 0.55, 1.15, 1.75 ] ) { const w = 0.95 - y * 0.21; s.bar( [ - w, y, - w ], [ w, y, - w ], 0.05, 0.1, WHITE ); if ( fine ) for ( const x of [ - w, w ] ) s.angle( [ x, y, - w ], [ x, y, w ], 0.05, 0.08, WHITE ); }
		s.block( - 0.62, 0.62, 2.1, 2.2, - 0.55, 0.75, WHITE, { sides: 'lrtbnf' } ); s.block( - 0.56, 0.56, 2.2, 2.55, - 0.5, 0.15, 0xc9362c, { sides: 'lrtnf' } ); s.block( - 0.56, 0.56, 2.55, 3.2, - 0.55, - 0.46, 0xc9362c, { sides: 'lrtnf' } );
		for ( const x of [ - 0.6, 0.6 ] ) { s.bar( [ x, 2.2, - 0.5 ], [ x, 4.1, - 0.5 ], 0.06, 0.06, WHITE ); s.bar( [ x, 2.75, - 0.5 ], [ x, 2.75, 0.5 ], 0.08, 0.06, WHITE ); s.bar( [ x, 2.2, 0.5 ], [ x, 2.75, 0.5 ], 0.06, 0.06, WHITE ); }
		s.face( [ [ - 0.85, 4.05, - 0.8 ], [ 0.85, 4.05, - 0.8 ], [ 0.85, 4.25, 0.9 ], [ - 0.85, 4.25, 0.9 ] ], 0xc9362c );
		if ( fine ) for ( let k = 0; k < 10; k ++ ) { const p = ( t, r ) => [ 0.84, 1.45 + Math.sin( t ) * r, Math.cos( t ) * r ], a = k / 10 * Math.PI * 2, b = ( k + 1 ) / 10 * Math.PI * 2; s.face( [ p( a, 0.2 ), p( b, 0.2 ), p( b, 0.36 ), p( a, 0.36 ) ], k % 5 < 1 ? WHITE : 0xe2542c, 0, [ 1, 0, 0 ] ); }
		s.own = false;

	},
	// A lifeguards' hut on legs with a ramp up to it, in its coast's colour.
	tower( s, fine ) {

		s.own = true;
		for ( const x of [ - 1.5, 1.5 ] ) for ( const z of [ - 1.6, 1.3 ] ) s.bar( [ x, 0, z ], [ x, 1.3, z ], 0.16, 0.16, WOOD );
		s.block( - 2.05, 2.05, 1.3, 1.45, - 2.1, 2.3, WOOD, { sides: 'lrtbnf' } );
		s.face( [ [ 2.05, 1.42, - 1.9 ], [ 2.05, 1.42, - 0.7 ], [ 6.2, 0.05, - 0.7 ], [ 6.2, 0.05, - 1.9 ] ], WOOD );
		for ( const z of fine ? [ - 1.9, - 0.7 ] : [ - 1.9 ] ) { s.bar( [ 2.05, 2.35, z ], [ 6.2, 0.95, z ], 0.06, 0.08, WHITE ); for ( const t of [ 0, 0.5, 1 ] ) s.bar( [ 2.05 + t * 4.15, 1.4 - t * 1.37, z ], [ 2.05 + t * 4.15, 2.35 - t * 1.4, z ], 0.07, 0.07, WHITE ); }
		for ( const y of fine ? [ 1.95, 2.4 ] : [ 2.4 ] ) { s.bar( [ - 2, y, 2.25 ], [ 2, y, 2.25 ], 0.06, 0.06, WHITE ); for ( const x of [ - 2, 2 ] ) s.bar( [ x, y, 1.2 ], [ x, y, 2.25 ], 0.06, 0.06, WHITE ); }
		for ( const x of [ - 2, 0, 2 ] ) s.bar( [ x, 1.45, 2.25 ], [ x, 2.4, 2.25 ], 0.07, 0.07, WHITE );
		s.own = false;
		s.block( - 1.5, 1.5, 1.45, 3.75, - 1.9, 1, WHITE, { sides: 'lrnf' } );
		s.own = true;
		for ( const [ x0, x1 ] of [ [ - 1.3, - 0.1 ], [ 0.1, 1.3 ] ] ) s.face( [ [ x0, 2.35, 1.01 ], [ x1, 2.35, 1.01 ], [ x1, 3.35, 1.01 ], [ x0, 3.35, 1.01 ] ], 0x2b3a44 );
		for ( const x of [ - 1, 1 ] ) s.face( [ [ x * 1.51, 2.35, - 0.5 ], [ x * 1.51, 2.35, 0.8 ], [ x * 1.51, 3.35, 0.8 ], [ x * 1.51, 3.35, - 0.5 ] ], 0x2b3a44, 0, [ x, 0, 0 ] );
		s.block( - 1.95, 1.95, 3.75, 3.92, - 2.2, 1.9, 0xe9e5da, { sides: 'lrtbnf' } );
		s.bar( [ - 1.4, 3.9, - 1.8 ], [ - 1.4, 6.1, - 1.8 ], 0.06, 0.06, STEEL ); s.face( [ [ - 1.37, 5.3, - 1.8 ], [ - 0.35, 5.3, - 1.72 ], [ - 0.35, 6.05, - 1.8 ], [ - 1.37, 6.05, - 1.8 ] ], 0xe4b21f );
		s.own = false;

	},
	// A parasol leaned a little to the sun: eight panels, every other one white.
	brolly( s, fine ) {

		s.own = true; s.bar( [ 0, 0, 0 ], [ 0.18, 2.25, 0 ], 0.05, 0.05, CREAM ); s.own = false;
		canopy( s, 0.17, 2.2, 0, 1.28, fine ? 10 : 6 );
		s.own = true; for ( const x of [ - 0.75, 0.85 ] ) s.face( [ [ x - 0.42, 0.025, 1 ], [ x + 0.42, 0.025, 1 ], [ x + 0.42, 0.025, - 0.9 ], [ x - 0.42, 0.025, - 0.9 ] ], x < 0 ? 0x4f8fb5 : 0xe6cf9a ); s.own = false;
		if ( fine ) { s.own = true; s.block( 0.35, 0.8, 0.02, 0.36, - 1.45, - 1.15, 0x3a78a8, { sides: 'lrtnf', top: WHITE } ); s.own = false; }

	},
	// Two loungers and a little table under a thatched or a striped parasol.
	beds( s, fine ) {

		s.own = true;
		for ( const x of [ - 0.98, 0.98 ] ) {

			s.block( x - 0.34, x + 0.34, 0.3, 0.38, - 0.35, 1.05, CREAM, { sides: 'lrtnf' } ); s.face( [ [ x - 0.34, 0.38, - 0.35 ], [ x + 0.34, 0.38, - 0.35 ], [ x + 0.34, 0.86, - 0.92 ], [ x - 0.34, 0.86, - 0.92 ] ], CREAM );
			if ( fine ) for ( const q of [ - 0.3, 0.95 ] ) for ( const w of [ - 0.3, 0.3 ] ) s.angle( [ x + w, 0, q ], [ x + w, 0.32, q ], 0.05, 0.05, WOOD );

		}
		if ( fine ) { s.block( - 0.22, 0.22, 0.36, 0.41, - 0.2, 0.24, WOOD, { sides: 'lrtbnf' } ); s.bar( [ 0, 0, 0 ], [ 0, 0.38, 0 ], 0.08, 0.08, WOOD ); }
		s.bar( [ 0, 0, - 0.45 ], [ 0, 2.5, - 0.45 ], 0.06, 0.06, CREAM ); s.own = false;
		s.only( 0 ); canopy( s, 0, 2.4, - 0.45, 1.5, fine ? 8 : 6, WHITE );
		// (Thatch.)
		s.only( 1 ); s.own = true; s.turned( 0, - 0.45, fine ? [ [ 1.45, 1.98 ], [ 1.3, 2.18 ], [ 0.55, 2.62 ], [ 0, 2.85 ] ] : [ [ 1.45, 1.98 ], [ 0, 2.85 ] ], 0xb29a63, { sides: fine ? 9 : 6, stone: 1 } ); s.own = false; s.only();

	},
	towel( s, fine ) { s.face( [ [ - 0.45, 0.03, 0.95 ], [ 0.45, 0.03, 0.95 ], [ 0.45, 0.03, - 0.95 ], [ - 0.45, 0.03, - 0.95 ] ], WHITE ); s.own = true; for ( const z of fine ? [ - 0.7, 0, 0.7 ] : [ 0 ] ) s.face( [ [ - 0.45, 0.036, z + 0.11 ], [ 0.45, 0.036, z + 0.11 ], [ 0.45, 0.036, z - 0.11 ], [ - 0.45, 0.036, z - 0.11 ] ], CREAM ); if ( fine ) s.block( 0.55, 0.9, 0.02, 0.3, - 0.9, - 0.6, 0xc8603a, { sides: 'lrtnf' } ); s.own = false; },
	// Britain's: a shed of painted boards with a gable, double doors and white trim, on a low step.
	hut( s, fine ) {

		const w = 1.1, h = 2.05, top = 2.75;
		s.own = true; s.block( - w, w, 0, 0.22, - 1.3, 1.75, WOOD, { sides: 'lrtnf' } ); s.own = false;
		for ( const [ z, lit ] of [ [ 1.2, 1 ], [ - 1.3, - 1 ] ] ) s.face( [ [ - w, 0.2, z ], [ w, 0.2, z ], [ w, h, z ], [ 0, top, z ], [ - w, h, z ] ], WHITE, 0.25, [ 0, 0, lit ] );
		for ( const x of [ - w, w ] ) s.face( [ [ x, 0.2, - 1.3 ], [ x, 0.2, 1.2 ], [ x, h, 1.2 ], [ x, h, - 1.3 ] ], WHITE, 0.25, [ x, 0, 0 ] );
		s.own = true;
		for ( const x of [ - 1, 1 ] ) { s.face( [ [ x * ( w + 0.14 ), h - 0.06, - 1.42 ], [ x * ( w + 0.14 ), h - 0.06, 1.42 ], [ 0, top + 0.05, 1.42 ], [ 0, top + 0.05, - 1.42 ] ], 0x5d6468, 0.4 ); s.bar( [ x * ( w + 0.14 ), h - 0.1, 1.43 ], [ 0, top + 0.01, 1.43 ], 0.05, 0.16, WHITE ); }
		s.face( [ [ - 0.68, 0.24, 1.22 ], [ 0.68, 0.24, 1.22 ], [ 0.68, 1.95, 1.22 ], [ - 0.68, 1.95, 1.22 ] ], 0xf3f0e6 );
		if ( fine ) { for ( const x of [ - 0.68, 0, 0.68 ] ) s.block( x - 0.02, x + 0.02, 0.24, 1.95, 1.22, 1.25, 0x8f9a9c, { sides: 'lrf' } ); for ( const y of [ 0.62, 1.55 ] ) s.block( - 0.68, 0.68, y, y + 0.05, 1.22, 1.24, 0x8f9a9c, { sides: 'tbf' } ); s.block( - 0.11, - 0.05, 1, 1.12, 1.22, 1.28, DARK ); for ( let y = 0.45; y < h; y += 0.24 ) for ( const x of [ - 1, 1 ] ) { s.face( [ [ x * ( w + 0.004 ), y, - 1.3 ], [ x * ( w + 0.004 ), y, 1.2 ], [ x * ( w + 0.004 ), y + 0.018, 1.2 ], [ x * ( w + 0.004 ), y + 0.018, - 1.3 ] ], 0x9aa0a0, 0, [ x, 0, 0 ] ); } }
		s.own = false;

	},
	// A hooded basket seat for two: wicker sides and hood, a striped lining, a foot rest.
	korb( s, fine ) {

		s.own = true;
		s.block( - 0.62, 0.62, 0.12, 0.5, - 0.35, 0.45, WICKER, { sides: 'lrnf', stone: 1, } );
		for ( const x of [ - 1, 1 ] ) { s.face( [ [ x * 0.62, 0.5, - 0.4 ], [ x * 0.62, 0.5, 0.42 ], [ x * 0.62, 0.86, 0.42 ], [ x * 0.62, 1.2, 0.3 ], [ x * 0.62, 1.66, 0.34 ], [ x * 0.62, 1.68, - 0.5 ] ], WICKER, 1, [ x, 0, 0 ] ); s.block( x > 0 ? 0.6 : - 0.7, x > 0 ? 0.7 : - 0.6, 0.78, 0.84, - 0.2, 0.5, WHITE, { sides: 'lrtbnf' } ); }
		s.face( [ [ 0.62, 0.12, - 0.4 ], [ - 0.62, 0.12, - 0.4 ], [ - 0.62, 1.68, - 0.5 ], [ 0.62, 1.68, - 0.5 ] ], WICKER, 1, [ 0, 0, - 1 ] ); s.face( [ [ - 0.62, 1.68, - 0.5 ], [ 0.62, 1.68, - 0.5 ], [ 0.62, 1.66, 0.36 ], [ - 0.62, 1.66, 0.36 ] ], WICKER, 1 );
		s.own = false;
		s.block( - 0.56, 0.56, 0.5, 0.6, - 0.3, 0.42, WHITE, { sides: 'tf' } ); s.face( [ [ - 0.56, 0.6, - 0.24 ], [ 0.56, 0.6, - 0.24 ], [ 0.56, 1.6, - 0.42 ], [ - 0.56, 1.6, - 0.42 ] ], WHITE, 0, [ 0, 0.2, 1 ] ); s.face( [ [ - 0.62, 1.66, 0.37 ], [ 0.62, 1.66, 0.37 ], [ 0.62, 1.45, 0.4 ], [ - 0.62, 1.45, 0.4 ] ], WHITE, 0, [ 0, 0, 1 ] );
		s.own = true; if ( fine ) { for ( const x of [ - 0.33, 0, 0.33 ] ) s.face( [ [ x - 0.07, 0.61, - 0.225 ], [ x + 0.07, 0.61, - 0.225 ], [ x + 0.07, 1.59, - 0.405 ], [ x - 0.07, 1.59, - 0.405 ] ], CREAM, 0, [ 0, 0.2, 1 ] ); for ( const x of [ - 0.3, 0.3 ] ) s.block( x - 0.24, x + 0.24, 0.16, 0.3, 0.5, 0.95, WICKER, { sides: 'lrtnf', stone: 1, top: CREAM } ); } s.own = false;

	},
	// A windbreak: striped cloth on five poles, bent round.
	break( s, fine ) {

		const p = [ [ - 2.1, 0.9 ], [ - 1.4, - 0.3 ], [ 0, - 0.75 ], [ 1.4, - 0.3 ], [ 2.1, 0.9 ] ];
		for ( let i = 0; i + 1 < p.length; i ++ ) { const [ a, b ] = [ p[ i ], p[ i + 1 ] ], n = fine ? 5 : 1; for ( let k = 0; k < n; k ++ ) { const at = t => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ], [ q, r ] = [ at( k / n ), at( ( k + 1 ) / n ) ]; s.own = k % 2 === 1; s.face( [ [ q[ 0 ], 0.08, q[ 1 ] ], [ r[ 0 ], 0.08, r[ 1 ] ], [ r[ 0 ], 1.1, r[ 1 ] ], [ q[ 0 ], 1.1, q[ 1 ] ] ], k % 4 === 1 ? 0xf0c23a : WHITE ); } }
		s.own = true; for ( const [ x, z ] of p ) s.bar( [ x, 0, z ], [ x, 1.35, z ], 0.05, 0.05, WOOD ); s.face( [ [ - 0.95, 0.025, 1 ], [ 0.95, 0.025, 1 ], [ 0.95, 0.025, - 0.35 ], [ - 0.95, 0.025, - 0.35 ] ], 0x7c5a86 ); s.own = false;

	},
	// Kayaks and boards on a rack, three high.
	rack( s, fine ) {

		s.own = true;
		for ( const z of [ - 1.1, 1.1 ] ) { for ( const x of [ - 0.55, 0.55 ] ) s.bar( [ x, 0, z ], [ x, 2.1, z ], 0.09, 0.09, WOOD ); for ( const y of [ 0.45, 1.1, 1.75 ] ) s.bar( [ - 0.85, y, z ], [ 0.85, y, z ], 0.07, 0.07, WOOD ); }
		const hulls = [ 0xe0492d, 0xf0b429, 0x2f8fc4, 0x4caf6a, 0xf3f0e6, 0xe8743b ];
		for ( let i = 0; i < 6; i ++ ) { const x = i % 2 ? 0.43 : - 0.43, y = 0.5 + Math.floor( i / 2 ) * 0.65, hex = hulls[ i ], flat = i === 4, w = flat ? 0.38 : 0.31, h = flat ? 0.12 : 0.3, ends = flat ? 1.5 : 1.85; const deck = [ [ - 0.01, - ends ], [ w * 0.7, - ends * 0.55 ], [ w, 0 ], [ w * 0.7, ends * 0.55 ], [ 0.01, ends ], [ - w * 0.7, ends * 0.55 ], [ - w, 0 ], [ - w * 0.7, - ends * 0.55 ] ]; s.face( deck.map( ( [ a, b ] ) => [ x + a, y + h, b ] ), hex, 0, [ 0, 1, 0 ] ); for ( let k = 0; k < 8; k ++ ) { const [ a, b ] = [ deck[ k ], deck[ ( k + 1 ) % 8 ] ]; s.face( [ [ x + a[ 0 ] * 0.5, y, a[ 1 ] * 0.9 ], [ x + b[ 0 ] * 0.5, y, b[ 1 ] * 0.9 ], [ x + b[ 0 ], y + h, b[ 1 ] ], [ x + a[ 0 ], y + h, a[ 1 ] ] ], hex, 0, [ a[ 0 ] + b[ 0 ], - 0.2, ( a[ 1 ] + b[ 1 ] ) * 0.15 ] ); } if ( fine && ! flat ) s.face( [ [ x - 0.17, y + h + 0.01, - 0.4 ], [ x + 0.17, y + h + 0.01, - 0.4 ], [ x + 0.17, y + h + 0.01, 0.35 ], [ x - 0.17, y + h + 0.01, 0.35 ] ], DARK, 0, [ 0, 1, 0 ] ); }
		s.own = false;

	},
};

// A parasol's cloth: panels from its tip, every other one its own colour (`all`: each), and a frill.
function canopy( s, x, y, z, r, sides, all = null ) {

	for ( let k = 0; k < sides; k ++ ) { const at = ( i, q, up ) => { const a = i / sides * Math.PI * 2; return [ x + Math.cos( a ) * q, up, z + Math.sin( a ) * q ]; }, a = ( k + 0.5 ) / sides * Math.PI * 2, lit = [ Math.cos( a ) * 0.5, 1, Math.sin( a ) * 0.5 ]; s.own = ! all && k % 2 === 1; s.face( [ at( k, r, y - 0.42 ), at( k + 1, r, y - 0.42 ), [ x, y + 0.08, z ] ], WHITE, 0, lit ); s.face( [ at( k, r, y - 0.55 ), at( k + 1, r, y - 0.55 ), at( k + 1, r, y - 0.42 ), at( k, r, y - 0.42 ) ], WHITE, 0, [ Math.cos( a ), 0.2, Math.sin( a ) ] ); }
	s.own = false;

}

let kit = null;
/** @returns { kind: { near, far (shapes' geometry), triangles: [ near, far ] } } */
export const beachShapes = () => kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } ); return [ kind, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ]; } ) );

// What each is when it's knocked over (smash.js), how far off it's drawn (m), and what it's like to run into: half its width and length, height.
const KNOCKS = { chair: 'guardchair', brolly: 'parasol', beds: 'loungers', korb: 'beachbasket', break: 'windbreak', rack: 'kayakrack' };
const SEEN = { log: 420, drift: 260, chair: 420, tower: 600, brolly: 420, beds: 420, towel: 150, hut: 520, korb: 380, break: 240, rack: 300 }, HARD = { log: [ 0.42, 4.1, 0.72 ], tower: [ 1.6, 1.9, 3.8 ], hut: [ 1.1, 1.3, 2.6 ] };

/** @param list planBeach()'s, at( e, n ) the ground's height, lat its place's. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* beachParts( list, at, { lat = 45, zone = 'mild' } = {} ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = beachShapes(), count = {}, solid = new Solid();
	let hard = false;
	group.name = 'beach';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind );
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const copies = new FrontCopies( shapes[ kind ].near, { plain: shapes[ kind ].far, near: TOUCH ? 25 : 60, smash: KNOCKS[ kind ] ?? null } );
		for ( const { at: [ e, n ], heading, seed, club } of some ) {

			const lying = kind === 'log', way = lying ? heading + Math.PI / 2 : heading, ue = Math.sin( way ), un = Math.cos( way ), r = lying ? 3.6 : kind === 'drift' || kind === 'rack' ? 1.6 : 0, a = r ? at( e - ue * r, n - un * r ) : at( e, n ), b = r ? at( e + ue * r, n + un * r ) : a;
			const s = lying || kind === 'drift' ? 0.82 + seed * 0.42 : 1, thick = lying ? 0.7 + seed * 5 % 1 * 0.42 : s;
			const hex = kind === 'hut' ? pick( HUTS, seed ) : kind === 'tower' ? zone === 'towers' ? 0x6fa9cf : pick( [ 0xe9e5da, 0xe8b23a, 0xd8543f ], ( club % 7 ) / 7 ) : kind === 'beds' ? GAY[ club % GAY.length ] : lying || kind === 'drift' ? pick( [ 0xffffff, 0xe6ddd0, 0xd2c6b6, 0xf6eee2 ], seed ) : pick( GAY, seed );
			copies.add( e, ( a + b ) / 2 - ( lying ? 0.06 : kind === 'drift' ? 0.03 : 0 ), n, way, r ? Math.atan2( b - a, r * 2 ) : 0, thick, thick, s, hex, kind === 'drift' ? Math.floor( seed * 3 ) : kind === 'beds' ? Math.abs( lat ) < 27 && club % 3 ? 1 : 0 : 0 );
			if ( HARD[ kind ] ) { const [ w, l, h ] = HARD[ kind ]; solid.box( e, n, ( a + b ) / 2 - 0.2, ( a + b ) / 2 + h * ( lying ? thick : 1 ), { x: ue, y: un }, l * s, w * thick, 0xffffff ); hard = true; }

		}
		yield* copies.building( group, cells, kind === 'towel' ? false : 'near', TOUCH ? SEEN[ kind ] * 0.5 : SEEN[ kind ] );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	let walls = null;
	if ( hard ) { walls = new Group(); const mesh = solid.mesh( new MeshBasicMaterial(), 'beach' ); walls.name = 'beach'; mesh.visible = false; walls.add( mesh ); }
	return { group, solid: walls, count, update( camera ) { showCells( cells, camera ); } };

}
