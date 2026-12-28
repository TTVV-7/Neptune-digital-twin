// What someone on foot in City Drive walks round rather than through (on-foot.js's `solids`): the
// parked cars, the traffic, the trees and street posts, and the smaller things a car would knock
// flying. None of them are among the walls (a car drives into them), so they're felt for here, flat:
// a car as the box it covers, the rest as a round.
//
// Places are east and north (m); the walker's own is the scene's (x west, y up, z north).

import { SMASH } from './smash.js';

// How far off things are looked for (m): past the longest bus's half.
const REACH = 8;
// The most it's moved out in one go (m), so a car that turns up round it eases it out, not throws it.
const MOST = 0.12;
// Over its feet by this much (m) it's clear over a car's roof, or a thing's top.
const OVER_CAR = 1.3;
const OVER_THING = 1.1;
// A parked car's length and width (m), at size 1 (car-shadows.js's).
const PARKED = [ 4.5, 1.85 ];

// Out of a box `length` by `width` m at ( e, n ), its length along `heading` (radians from north), for
// a round of `radius` at ( pe, pn ): the shortest way out, { e, n } (m), or null if it's clear of it.
export function outOfBox( pe, pn, radius, e, n, heading, length, width ) {

	const se = Math.sin( heading ), sn = Math.cos( heading );
	const along = ( pe - e ) * se + ( pn - n ) * sn;
	const across = ( pe - e ) * sn - ( pn - n ) * se;
	const a = Math.abs( along ) - length / 2, c = Math.abs( across ) - width / 2;
	if ( a >= radius || c >= radius ) return null;
	let da = 0, dc = 0;
	if ( a > 0 && c > 0 ) {

		// Off a corner: straight away from it.
		const far = Math.hypot( a, c );
		if ( far >= radius ) return null;
		da = Math.sign( along ) * a / far * ( radius - far );
		dc = Math.sign( across ) * c / far * ( radius - far );

	} else if ( a > c ) da = ( Math.sign( along ) || 1 ) * ( radius - a );
	else dc = ( Math.sign( across ) || 1 ) * ( radius - c );
	return { e: da * se + dc * sn, n: da * sn - dc * se };

}

// The same out of a round of `size` m.
export function outOfRound( pe, pn, radius, e, n, size ) {

	const de = pe - e, dn = pn - n;
	const far = Math.hypot( de, dn ), keep = radius + size;
	if ( far >= keep || far < 1e-6 ) return null;
	return { e: de / far * ( keep - far ), n: dn / far * ( keep - far ) };

}

// insides(): what's in the buildings gone into (insides.js). city(): the built place (its traffic, models, props and smash), outskirts(): what's past it.
export function createFootSolids( { city, outskirts = () => null, insides = () => null } ) {

	return function solids( pos, radius, hear ) {

		const built = city();
		if ( ! built ) return;
		const move = out => {

			if ( ! out ) return;
			const long = Math.hypot( out.e, out.n );
			if ( long < 1e-4 ) return;
			const k = Math.min( 1, MOST / long );
			// (East is the scene's -x.)
			pos.x -= out.e * k;
			pos.z += out.n * k;
			hear( - out.e / long, out.n / long );

		};

		const clear = ( y, over ) => y !== undefined && ( pos.y - y > over || y - pos.y > 1.8 );
		const box = ( e, y, n, heading, length, width ) => {

			if ( ! clear( y, OVER_CAR ) && Math.abs( e + pos.x ) < REACH && Math.abs( n - pos.z ) < REACH ) move( outOfBox( - pos.x, pos.z, radius, e, n, heading, length, width ) );

		};

		for ( const car of built.traffic?.cars ?? [] ) if ( car.on && ! car.knocked ) box( car.e, car.y, car.n, car.heading, car.length, car.width );
		for ( const { squares, dx, dy } of [ { squares: built.models?.parked ?? [], dx: 0, dy: 0 }, ...outskirts()?.parked ?? [] ] ) for ( const square of squares ) {

			if ( Math.max( Math.abs( square.x - dx - pos.x ), Math.abs( square.z + dy - pos.z ) ) > REACH + square.half ) continue;
			for ( let i = 0; i < square.list.length; i ++ ) {

				if ( square.gone?.[ i ]?.down ) continue;
				const [ e, y, n, heading, , size = 1 ] = square.list[ i ];
				box( e + dx, y, n + dy, heading, PARKED[ 0 ] * size, PARKED[ 1 ] * size );

			}

		}

		// Indoors: the rooms' walls and the furniture, as boxes, clear over what's jumped onto.
		insides()?.near( - pos.x, pos.z, 3, ( { e, y, n, heading, wide, deep, tall } ) => { if ( pos.y < y + tall - 0.25 && pos.y > y - 1.8 ) move( outOfBox( - pos.x, pos.z, radius, e, n, heading, deep, wide ) ); } );
		built.props?.near( - pos.x, pos.z, 2, ( e, n, size ) => move( outOfRound( - pos.x, pos.z, radius, e, n, size ) ) );
		for ( const thing of built.smash?.near( - pos.x, pos.z, 2 ) ?? [] ) {

			// (The parked cars are boxes, above; a flat bed or a bush is walked through.)
			if ( thing.down || thing.name === 'car' || thing.name === 'truck' || SOFT.has( thing.name ) || clear( thing.y, OVER_THING ) ) continue;
			const size = SMASH[ thing.name ]?.[ 2 ];
			if ( size ) move( outOfRound( - pos.x, pos.z, radius, thing.e, thing.n, Math.min( THICKEST, size * 0.7 ) ) );

		}

	};

}

// Walked through: what's soft or lies flat, a second part of something else, and the long thin ones
// (fences and the like), which a round would block a gateway with.
const SOFT = new Set( [ 'flowerbed', 'shrub', 'shrubs', 'sandbox', 'pin', 'blooms', 'crown', 'flag', 'priceBand', 'pumpBand', 'boomRaised', 'boomArm', 'swingGate', 'heightBar', 'heightSign', 'cycleHoop', 'cycleRail', 'wall', 'hedge', 'picket', 'boards', 'slats', 'railing', 'areafence', 'plotRails', 'plotWall', 'plotHedge', 'plotWire', 'plotMesh', 'plotWood', 'plotConcrete', 'plotBrick', 'plotJersey', 'plotGuard', 'plotGate', 'stripLeaves', 'stripTall', 'stripBerries', 'stripFlowers', 'rail', 'patiorail', 'canopypole', 'swing', 'slide', 'umbrella', 'parasol', 'ny-shed', 'ny-shedcorner', 'ny-shedend', 'ny-basketball' ] );
// The widest round (m) any of them is felt as.
const THICKEST = 0.7;
