// The animals of towns, by city and by part of the world, over wild-kinds.js's own for the open
// country: [ kind, share, the ground it keeps to ]. Rough ranges, not a survey.

const STREET = [ 'land', 'green' ], PARK = [ 'green', 'meadow' ], SHORE = [ 'lake', 'sea' ], OPEN = [ 'meadow', 'scrub', 'forest', 'bare', 'crop' ];
const HIGH = [ 'land', ...PARK, 'scrub', 'forest', 'bare', 'crop', 'tundra' ];

// What a city's known for: [ name, latitude, longitude, km, on land, in the sky ], besides what lives round about.
const CITIES = [
	[ 'london', 51.5, - 0.12, 30, [ [ 'fox', 2.5, STREET ], [ 'squirrel', 3, PARK ], [ 'deer', 1, [ 'meadow' ] ] ], [ [ 'parakeet', 2.5, PARK ], [ 'swan', 2, [ 'lake' ] ] ] ],
	[ 'paris', 48.86, 2.34, 20, [], [ [ 'parakeet', 1, PARK ], [ 'crow', 1.5, STREET ] ] ],
	...[ [ 'brussels', 50.85, 4.35 ], [ 'amsterdam', 52.37, 4.9 ], [ 'the hague', 52.07, 4.3 ], [ 'cologne', 50.94, 6.96 ], [ 'dusseldorf', 51.23, 6.78 ] ].map( ( [ name, lat, lon ] ) => [ name, lat, lon, 15, [], [ [ 'parakeet', 2, PARK ], [ 'heron', 2, [ 'lake', 'green' ] ] ] ] ),
	...[ [ 'barcelona', 41.39, 2.17 ], [ 'madrid', 40.42, - 3.7 ], [ 'seville', 37.39, - 5.99 ], [ 'rome', 41.9, 12.48 ], [ 'athens', 37.98, 23.73 ], [ 'lisbon', 38.72, - 9.14 ] ].map( ( [ name, lat, lon ] ) => [ name, lat, lon, 18, [ [ 'cat', name === 'rome' || name === 'athens' ? 3 : 1, STREET ] ], [ [ 'parakeet', 2, STREET ] ] ] ),
	// (Its cats, asleep on everything; and its dogs, tagged and fed.)
	[ 'istanbul', 41.02, 28.98, 35, [ [ 'cat', 6, STREET ], [ 'dog', 2, STREET ] ], [ [ 'crow', 1, STREET ] ] ],
	[ 'gibraltar', 36.14, - 5.35, 5, [ [ 'macaque', 6, [ ...STREET, ...OPEN ] ] ], [] ],
	// (The deer that bow for crackers.)
	[ 'nara', 34.685, 135.84, 6, [ [ 'deer', 14, [ ...PARK, 'forest' ] ] ], [] ],
	[ 'miyajima', 34.297, 132.32, 4, [ [ 'deer', 8, [ ...PARK, 'forest' ] ] ], [] ],
	[ 'tokyo', 35.68, 139.75, 40, [ [ 'cat', 1.5, STREET ] ], [ [ 'crow', 3, STREET ] ] ],
	[ 'hong kong', 22.33, 114.17, 28, [ [ 'macaque', 3, [ 'forest', 'scrub', ...PARK ] ], [ 'cat', 1, STREET ] ], [ [ 'cockatoo', 1.5, PARK ], [ 'kite', 2, HIGH ] ] ],
	[ 'singapore', 1.33, 103.83, 28, [ [ 'macaque', 1.5, [ 'forest' ] ], [ 'cat', 1.5, STREET ] ], [ [ 'parakeet', 1.5, PARK ] ] ],
	[ 'dubai', 25.17, 55.24, 35, [ [ 'cat', 2, STREET ] ], [ [ 'flamingo', 5, SHORE ], [ 'parakeet', 2, STREET ], [ 'egret', 2, SHORE ] ] ],
	[ 'abu dhabi', 24.45, 54.4, 30, [ [ 'cat', 2, STREET ] ], [ [ 'flamingo', 4, SHORE ], [ 'parakeet', 2, STREET ] ] ],
	// (Flamingos in their thousands on its creek's mud.)
	[ 'mumbai', 19.05, 72.88, 35, [], [ [ 'flamingo', 4, SHORE ] ] ],
	[ 'cairo', 30.04, 31.23, 30, [ [ 'cat', 3, STREET ] ], [ [ 'egret', 2, [ ...SHORE, 'green', 'crop' ] ] ] ],
	[ 'miami', 25.79, - 80.2, 45, [ [ 'iguana', 4, [ 'green', 'sand', 'meadow' ] ] ], [ [ 'parakeet', 1.2, STREET ], [ 'flamingo', 0.5, SHORE ] ] ],
	[ 'san francisco', 37.76, - 122.44, 15, [], [ [ 'parakeet', 1.5, PARK ] ] ],
	[ 'los angeles', 34.05, - 118.3, 45, [], [ [ 'parakeet', 1.5, STREET ] ] ],
	[ 'new york', 40.75, - 73.97, 25, [ [ 'squirrel', 3, PARK ], [ 'raccoon', 1, PARK ] ], [ [ 'kite', 0.5, HIGH ] ] ],
	[ 'toronto', 43.66, - 79.39, 35, [ [ 'raccoon', 3, STREET ], [ 'squirrel', 2, PARK ] ], [ [ 'swan', 0.8, [ 'lake' ] ] ] ],
	[ 'vancouver', 49.27, - 123.12, 25, [ [ 'raccoon', 1.5, STREET ], [ 'squirrel', 2, PARK ] ], [ [ 'crow', 3, STREET ], [ 'heron', 2, [ ...SHORE, 'green' ] ] ] ],
	[ 'rio', - 22.95, - 43.25, 30, [ [ 'capybara', 2.5, PARK ] ], [ [ 'macaw', 0.8, [ 'forest', 'green' ] ], [ 'egret', 1, SHORE ] ] ],
	[ 'sao paulo', - 23.56, - 46.65, 35, [ [ 'capybara', 3, PARK ] ], [ [ 'parakeet', 1.5, STREET ] ] ],
	[ 'buenos aires', - 34.6, - 58.43, 35, [ [ 'capybara', 2, PARK ], [ 'cat', 1, STREET ] ], [ [ 'parakeet', 3, STREET ] ] ],
	[ 'cape town', - 33.98, 18.45, 35, [ [ 'penguin', 6, [ 'sand', 'bare' ] ] ], [ [ 'flamingo', 1.5, [ 'lake' ] ] ] ],
	[ 'sydney', - 33.87, 151.2, 40, [], [ [ 'ibis', 4, [ ...STREET, 'sand' ] ], [ 'cockatoo', 3, PARK ] ] ],
	[ 'nakuru', - 0.36, 36.09, 20, [], [ [ 'flamingo', 8, [ 'lake' ] ] ] ],
];

const between = ( x, a, b ) => x > a && x < b;

/** { land, sky }: what a place's streets, parks and ponds have, each a list of [ kind, share, on ]. */
export function townsfolk( lat, lon, { desert = false } = {} ) {

	const land = [], sky = [], far = Math.abs( lat );
	const northAmerica = between( lat, 24, 62 ) && between( lon, - 130, - 52 ), latin = between( lat, - 56, 33 ) && between( lon, - 118, - 34 ) && ! ( lat > 24 && lon > - 98 );
	const europe = between( lat, 36, 66 ) && between( lon, - 11, 40 ), britain = between( lat, 49.8, 59 ) && between( lon, - 11, 1.9 );
	const mediterranean = between( lat, 30, 44.5 ) && between( lon, - 10, 37 ), africa = between( lat, - 35.5, 37 ) && between( lon, - 18, 52 ) && ! ( lat > 12 && lon > 43 );
	const india = between( lat, 5, 32 ) && between( lon, 68, 92 ), southeast = between( lat, - 11, 24 ) && between( lon, 92, 127 ), japan = between( lat, 30, 46 ) && between( lon, 129, 146 );
	const australia = between( lat, - 44, - 10 ) && between( lon, 112, 154 ), newZealand = between( lat, - 48, - 34 ) && lon > 165, asia = lat > - 11 && between( lon, 60, 150 );

	if ( far < 64 ) sky.push( [ 'sparrow', desert ? 1 : 2, STREET ] );
	if ( northAmerica || europe && far > 41 || asia && far < 56 || australia ) sky.push( [ 'crow', india || japan ? 2.4 : 1.2, [ ...STREET, 'crop', 'meadow' ] ] );
	if ( far > 20 && far < 68 ) sky.push( [ 'duck', 3, [ 'lake' ] ] );
	if ( europe && lat > 44 || newZealand ) sky.push( [ 'swan', 1.6, [ 'lake' ] ] );
	if ( northAmerica || europe || japan ) sky.push( [ 'heron', 1, [ 'lake' ] ] );
	if ( far < 38 && ! desert ) sky.push( [ 'egret', 1.4, [ ...SHORE, 'crop' ] ] );
	if ( far < 66 ) sky.push( [ 'kite', india ? 3 : japan || africa ? 1.4 : 0.7, HIGH ] );
	if ( australia ) sky.push( [ 'pelican', 2, SHORE ], [ 'cockatoo', lon > 138 && lat > - 40 ? 1.6 : 0.8, [ ...PARK, 'crop' ] ] );
	if ( australia && lon > 138 && lat > - 39 ) sky.push( [ 'ibis', 1.6, [ ...STREET, 'sand' ] ] );
	if ( between( lat, - 6, 38.5 ) && between( lon, - 125, - 58 ) ) sky.push( [ 'brownpelican', 2, [ 'sea' ] ] );
	if ( between( lat, 24, 32.5 ) && between( lon, - 95, - 78 ) ) sky.push( [ 'whiteibis', 2.4, [ 'green', 'lake', 'meadow' ] ] );
	if ( india ) sky.push( [ 'parakeet', 1.6, [ ...PARK, 'land' ] ] );
	if ( between( lat, - 18, 18 ) && between( lon, - 92, - 44 ) ) sky.push( [ 'macaw', 1.5, [ 'forest', 'green' ] ] );

	if ( northAmerica && far < 53 && ! desert ) land.push( [ 'squirrel', 2, PARK ], [ 'raccoon', 0.6, STREET ] );
	if ( northAmerica && lat > 28 && ! desert ) land.push( [ 'deer', 1.4, [ ...PARK, 'forest' ] ] );
	else if ( europe && lat > 43 ) land.push( [ 'deer', 0.9, [ 'meadow', 'forest', 'crop' ] ] );
	if ( europe && lat > 41 ) land.push( [ 'fox', britain ? 1.2 : 0.5, STREET ] );
	if ( britain ) land.push( [ 'squirrel', 1.6, PARK ] );
	if ( india || southeast || latin || africa || between( lat, 36, 47 ) && between( lon, 19, 45 ) ) land.push( [ 'dog', india || latin ? 2 : 1.3, [ ...STREET, 'bare' ] ] );
	if ( far < 60 ) land.push( [ 'cat', mediterranean ? 1.6 : 0.5, STREET ] );
	if ( india ) land.push( [ 'zebu', 2.2, [ ...STREET, 'crop', 'meadow', 'scrub' ] ], [ 'macaque', 1.3, [ ...STREET, 'forest' ] ] );
	else if ( southeast && far < 19 ) land.push( [ 'macaque', 1, [ 'forest' ] ] );
	else if ( japan && lat < 41 ) land.push( [ 'macaque', 0.6, [ 'forest' ] ] );
	if ( between( lat, - 36, 8 ) && between( lon, - 72, - 40 ) ) land.push( [ 'capybara', 1.4, PARK ] );
	if ( between( lat, 8, 23 ) && between( lon, - 106, - 60 ) ) land.push( [ 'iguana', 1.4, [ 'green', 'sand', 'bare' ] ] );
	if ( australia ) land.push( [ 'kangaroo', 3, OPEN ] );
	if ( lat < - 40 && between( lon, - 76, - 56 ) || lat < - 62 ) land.push( [ 'penguin', 3, [ 'sand', 'bare', 'tundra' ] ] );

	for ( const [ , a, o, km, beasts, birds ] of CITIES ) {

		if ( Math.hypot( ( lat - a ) * 111, ( lon - o ) * 111 * Math.cos( a * Math.PI / 180 ) ) > km ) continue;
		// (Its own share in place of the region's.)
		for ( const [ list, more ] of [ [ land, beasts ], [ sky, birds ] ] ) for ( const one of more ) { const at = list.findIndex( old => old[ 0 ] === one[ 0 ] ); if ( at < 0 ) list.push( one ); else list[ at ] = one; }
		break;

	}

	return { land, sky, cows: india ? null : 'cow' };

}

export const WILD_CITIES = CITIES;
