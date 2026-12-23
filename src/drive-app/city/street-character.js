// What makes a real city's streets its own, a switch to each: the glass canopies over its sidewalks
// (canopies.js), the lamp posts of its quarters (lamp-posts.js), its trolleybus wires (trolley-wires.js) and
// the brick and stone its streets are laid with (laid-streets.js). A city that isn't here, or a switch
// that's left out, has the plain streets every place has.
//
//   lamp      the lamp post by name (lamp-posts.js); none: the plain one with an arm (props.glb's)
//   canopies  how many of the walls with shops have a canopy over the sidewalk, 0 to 1
//   solid     how many of those are plain steel ones, not glass
//   fill      the listed city's shopping streets with shops side by side, as a built place's (shops.js)
//   trolley   the streets with trolleybus wires over them: a file of lines of [ lat, lon, ... ]
//   laid      streets laid with something of their own: [ kind (laid-streets.js), metres either side, lat, lon, ... ]
//   areas     quarters with a lamp or canopies of their own, the first that holds a spot: in: [ south, west, north, east ]
//   along     streets with a lamp of their own: [ { line: [ lat, lon, ... ], reach (m either side), lamp } ], before any quarter's
//
// By `city.region` (regions.js): the same for a city in the list and one built on demand.
export const CHARACTER = {
	// New York: steel posts with an arm, and the old bishop's crooks downtown and in the Village.
	nyc: { lamp: 'lamp_cobra', areas: [ { in: [ 40.7000, - 74.0190, 40.7255, - 73.9945 ], lamp: 'lamp_crook' }, { in: [ 40.7255, - 74.0085, 40.7365, - 73.9930 ], lamp: 'lamp_crook' } ] },
	// (Coney Island's boardwalk, the Riegelmann: boards from Sea Gate to Brighton Beach. As wide as place.js's BOARDWALKS has it.)
	boroughs: { lamp: 'lamp_cobra', laid: [ [ 'boards', 11, 40.57535, - 73.95518, 40.57518, - 73.95898, 40.57505, - 73.96107, 40.57496, - 73.96283, 40.57486, - 73.96384, 40.57480, - 73.96464, 40.57477, - 73.96561, 40.57479, - 73.96682, 40.57485, - 73.96759, 40.57452, - 73.96906, 40.57431, - 73.97012, 40.57411, - 73.97128, 40.57388, - 73.97293, 40.57297, - 73.98138, 40.57251, - 73.98518, 40.57246, - 73.98734, 40.57171, - 73.99045, 40.57154, - 73.99242, 40.57140, - 73.99591, 40.57166, - 73.99895 ] ] },
	// San Francisco: steel posts with an arm, but for its streets with lamps everyone knows; the trolleybuses' wires, and the old streetcars' along Market Street.
	sanfrancisco: {
		lamp: 'lamp_cobra', trolley: () => import( './looks/san-francisco-trolley.js' ),
		areas: [
			// Grant Avenue and Stockton Street through Chinatown.
			{ in: [ 37.7903, - 122.4090, 37.7978, - 122.4051 ], lamp: 'lamp_dragon' },
			// North Beach: Columbus Avenue, Washington Square and round it.
			{ in: [ 37.7978, - 122.4125, 37.8026, - 122.4050 ], lamp: 'lamp_tricolore' },
			// The Castro, and Market Street up to it.
			{ in: [ 37.7588, - 122.4370, 37.7638, - 122.4330 ], lamp: 'lamp_pride' },
			{ in: [ 37.7638, - 122.4345, 37.7672, - 122.4290 ], lamp: 'lamp_pride' },
			// Union Square, the waterfront and Fisherman's Wharf, Hayes Valley.
			{ in: [ 37.7866, - 122.4090, 37.7890, - 122.4060 ], lamp: 'lamp_acorn' },
			{ in: [ 37.8052, - 122.4240, 37.8100, - 122.4080 ], lamp: 'lamp_acorn' },
			{ in: [ 37.7757, - 122.4275, 37.7775, - 122.4205 ], lamp: 'lamp_acorn' },
		],
		// Market Street, from the Ferry Building to Van Ness Avenue.
		along: [ { line: [ 37.7947, - 122.3950, 37.7750, - 122.4190 ], reach: 24, lamp: 'lamp_gold' } ],
	},
	// Paris: iron lanterns, in threes along the avenues, the quays and the big squares.
	london: {
		lamp: 'lamp_london',
		along: [
			{ line: [ 51.5010, - 0.1246, 51.5063, - 0.1218, 51.5098, - 0.1160, 51.5110, - 0.1065 ], reach: 26, lamp: 'lamp_dolphin' },	// the Victoria Embankment
			{ line: [ 51.4990, - 0.1208, 51.5030, - 0.1198, 51.5062, - 0.1165, 51.5082, - 0.1090 ], reach: 16, lamp: 'lamp_dolphin' },	// the walk along the other bank, past the wheel
			{ line: [ 51.4865, - 0.1290, 51.4925, - 0.1240, 51.4985, - 0.1240 ], reach: 14, lamp: 'lamp_dolphin' },	// Millbank
		],
	},
	paris: {
		lamp: 'lamp_paris',
		along: [
			{ line: [ 48.8738, 2.2950, 48.8656, 2.3212 ], reach: 45, lamp: 'lamp_paris_grand' },	// the Champs-Elysees to the Concorde
			{ line: [ 48.8656, 2.3212, 48.8606, 2.3410, 48.8556, 2.3600 ], reach: 30, lamp: 'lamp_paris_grand' },	// the Rue de Rivoli
			{ line: [ 48.8700, 2.3320, 48.8640, 2.3340 ], reach: 28, lamp: 'lamp_paris_grand' },	// the Avenue de l'Opera
			{ line: [ 48.8637, 2.3135, 48.8600, 2.3270, 48.8585, 2.3420, 48.8545, 2.3530 ], reach: 30, lamp: 'lamp_paris_grand' },	// the quays
			{ line: [ 48.8583, 2.2945, 48.8530, 2.3030 ], reach: 120, lamp: 'lamp_paris_grand' },	// the Champ de Mars
			{ line: [ 48.8738, 2.2950, 48.8739, 2.2951 ], reach: 160, lamp: 'lamp_paris_grand' },	// the Etoile
		],
	},
	// Rio: Copacabana's black and white waves underfoot, white stone with black diamonds along Ipanema and in the middle, setts up in Santa Teresa and Lapa; iron lanterns there.
	// (paving: what the whole city's sidewalks are laid with, laid-streets.js.)
	rio: {
		paving: 'mosaic',
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 22.9155, - 43.1870, - 22.9080, - 43.1740 ], lamp: 'lamp_globes' },
			{ in: [ - 22.9330, - 43.2050, - 22.9155, - 43.1790 ], lamp: 'lamp_lantern' },
		],
		laid: [
			[ 'waves', 42, - 22.96360, - 43.17080, - 22.96550, - 43.17450, - 22.96760, - 43.17850, - 22.96910, - 43.18080, - 22.97120, - 43.18380, - 22.97300, - 43.18560, - 22.97500, - 43.18720, - 22.97750, - 43.18860, - 22.98000, - 43.18950, - 22.98300, - 43.18975, - 22.98530, - 43.18920 ],
			[ 'calcada', 45, - 22.98760, - 43.19360, - 22.98690, - 43.20600, - 22.98740, - 43.22400 ],
			[ 'calcada', 30, - 22.90150, - 43.17810, - 22.90650, - 43.17740, - 22.91280, - 43.17600 ],
			[ 'setts', 8, - 22.91560, - 43.18000, - 22.91800, - 43.18130, - 22.92000, - 43.18500 ],
		],
	},
	// Toronto: steel posts with an arm, the old acorns in Yorkville, Cabbagetown and by the market; brick lanes at the Distillery; the streetcars' wires.
	toronto: {
		lamp: 'lamp_cobra', trolley: () => import( './looks/toronto-trolley.js' ),
		areas: [
			{ in: [ 43.6495, - 79.3620, 43.6515, - 79.3560 ], lamp: 'lamp_lantern' },
			{ in: [ 43.6470, - 79.3760, 43.6500, - 79.3690 ], lamp: 'lamp_acorn' },
			{ in: [ 43.6690, - 79.3970, 43.6725, - 79.3870 ], lamp: 'lamp_acorn' },
			{ in: [ 43.6620, - 79.3720, 43.6700, - 79.3630 ], lamp: 'lamp_acorn' },
		],
		laid: [ [ 'brick', 45, 43.65050, - 79.36110, 43.65010, - 79.35750 ] ],
	},
	// Mexico City: stone underfoot in the old middle, iron lamps there, in Coyoacan and round Condesa's parks.
	mexico: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ 19.4280, - 99.1420, 19.4400, - 99.1280 ], lamp: 'lamp_globes' },
			{ in: [ 19.4335, - 99.1480, 19.4375, - 99.1420 ], lamp: 'lamp_globes' },
			{ in: [ 19.3440, - 99.1700, 19.3540, - 99.1580 ], lamp: 'lamp_lantern' },
			{ in: [ 19.4080, - 99.1760, 19.4160, - 99.1660 ], lamp: 'lamp_acorn' },
		],
		laid: [
			[ 'stone', 8, 19.43360, - 99.14080, 19.43290, - 99.13400 ],
			[ 'stone', 95, 19.43260, - 99.13400, 19.43270, - 99.13220 ],
			[ 'setts', 9, 19.34960, - 99.17000, 19.34930, - 99.16200 ],
		],
	},
	// São Paulo: black and white stones underfoot in the old middle, Liberdade's red posts and white lanterns, globes round the cathedral, setts in the lane of painted walls.
	saopaulo: {
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 23.5640, - 46.6380, - 23.5535, - 46.6310 ], lamp: 'lamp_suzuran' },
			{ in: [ - 23.5535, - 46.6400, - 23.5420, - 46.6310 ], lamp: 'lamp_globes' },
		],
		laid: [
			[ 'calcada', 260, - 23.5505, - 46.6345, - 23.5450, - 46.6365 ],
			[ 'calcada', 150, - 23.5455, - 46.6425, - 23.5435, - 46.6410 ],
			[ 'setts', 7, - 23.55650, - 46.68640, - 23.55500, - 46.68600 ],
		],
	},
	// Buenos Aires: the old lanterns along Avenida de Mayo and in San Telmo and La Boca, and granite setts in their streets.
	buenosaires: {
		paving: 'tiles',
		lamp: 'lamp_cobra',
		areas: [
			{ in: [ - 34.6280, - 58.3790, - 34.6135, - 58.3660 ], lamp: 'lamp_lantern' },
			{ in: [ - 34.6420, - 58.3680, - 34.6350, - 58.3580 ], lamp: 'lamp_lantern' },
			{ in: [ - 34.6105, - 58.3930, - 34.6070, - 58.3700 ], lamp: 'lamp_globes' },
			{ in: [ - 34.5920, - 58.3960, - 34.5830, - 58.3850 ], lamp: 'lamp_acorn' },
		],
		laid: [
			[ 'setts', 9, - 34.61280, - 58.37130, - 34.62200, - 58.37180, - 34.62800, - 58.37020 ],
			[ 'setts', 60, - 34.62080, - 58.37300, - 34.62080, - 58.37000 ],
			[ 'setts', 70, - 34.63980, - 58.36310, - 34.63840, - 58.36190 ],
			[ 'setts', 9, - 34.58800, - 58.43060, - 34.58400, - 58.42600 ],
		],
	},
	vancouver: {
		canopies: 0.35, solid: 0.35, fill: true,
		trolley: () => import( './looks/vancouver-trolley.js' ),
		areas: [
			// Gastown: iron posts with five globes, brick underfoot, cloth awnings more than glass.
			{ in: [ 49.2822, - 123.1118, 49.2862, - 123.0992 ], lamp: 'lamp_globes', canopies: 0.15 },
			// Chinatown: red posts with a gold dragon.
			{ in: [ 49.2772, - 123.1068, 49.2822, - 123.0958 ], lamp: 'lamp_dragon', canopies: 0.3 },
			// Yaletown: steel canopies over the old loading docks.
			{ in: [ 49.2722, - 123.1245, 49.2782, - 123.1165 ], lamp: 'lamp_acorn', canopies: 0.85, solid: 0.6 },
			// Granville Island and the West End's side streets: low posts.
			{ in: [ 49.2675, - 123.1385, 49.2735, - 123.1295 ], lamp: 'lamp_acorn', canopies: 0.2 },
			// Robson, Denman and Davie, and all of downtown: tall posts with banners and baskets of flowers.
			{ in: [ 49.2852, - 123.1405, 49.2925, - 123.1262 ], lamp: 'lamp_banner', canopies: 0.6 },
			{ in: [ 49.2735, - 123.1290, 49.2915, - 123.0990 ], lamp: 'lamp_banner', canopies: 0.68, solid: 0.25 },
			{ in: [ 49.2770, - 123.1480, 49.2935, - 123.1262 ], lamp: 'lamp_acorn', canopies: 0.4 },
			// North Vancouver's Lower Lonsdale.
			{ in: [ 49.3085, - 123.0860, 49.3230, - 123.0690 ], lamp: 'lamp_banner', canopies: 0.5 },
			// Central Lonsdale, up the hill to the highway: the same posts and their banners.
			{ in: [ 49.3230, - 123.0765, 49.3345, - 123.0685 ], lamp: 'lamp_banner', canopies: 0.45, solid: 0.5 },
			// The District's villages, by its own list of light poles: Edgemont's low red ones, Deep Cove's black ones.
			{ in: [ 49.3345, - 123.1050, 49.3395, - 123.0975 ], lamp: 'lamp_dome_red', canopies: 0.3, solid: 0.8 },
			{ in: [ 49.3262, - 122.9570, 49.3305, - 122.9455 ], lamp: 'lamp_dome', canopies: 0.25, solid: 0.8 },
			// The Village at Park Royal.
			{ in: [ 49.3243, - 123.1450, 49.3263, - 123.1405 ], lamp: 'lamp_lantern', canopies: 0.7, solid: 0.8 },
			// Ambleside and Dundarave, along Marine Drive in West Vancouver.
			{ in: [ 49.3250, - 123.1640, 49.3295, - 123.1470 ], lamp: 'lamp_banner', canopies: 0.45 },
			{ in: [ 49.3325, - 123.1880, 49.3365, - 123.1790 ], lamp: 'lamp_acorn', canopies: 0.35, solid: 0.6 },
		],
		laid: [
			// Water Street, Alexander and Carrall Streets, from Maple Tree Square: red brick; Granville Street's mall: grey stone.
			[ 'brick', 12, 49.28467, - 123.11095, 49.28432, - 123.10881, 49.28388, - 123.10640, 49.28349, - 123.10433 ],
			[ 'brick', 10, 49.28349, - 123.10433, 49.28355, - 123.10349, 49.28377, - 123.10218, 49.28411, - 123.10029 ],
			[ 'brick', 10, 49.28399, - 123.10430, 49.28248, - 123.10431, 49.28148, - 123.10434 ],
			[ 'stone', 13, 49.27926, - 123.12304, 49.28249, - 123.11814, 49.28532, - 123.11388 ],
		],
	},
};

const DEGREE = 111195;

/**
 * A city's character with its own metres: { lampAt( e, n ), canopiesAt( e, n ), trolley: [ [ e, n, ... ] ], ... }, or null.
 * @param city its record: region, origin [ lat, lon ], cos
 */
const known = new WeakMap(), lines = new Map();
export function characterOf( city ) {

	const own = CHARACTER[ city?.region ];
	if ( ! own ) return null;
	if ( known.has( city ) ) return known.get( city );
	const [ lat0, lon0 ] = city.origin, cos = city.cos ?? Math.cos( lat0 * Math.PI / 180 );
	const metres = line => { const out = []; for ( let i = 0; i + 1 < line.length; i += 2 ) out.push( ( line[ i + 1 ] - lon0 ) * DEGREE * cos, ( line[ i ] - lat0 ) * DEGREE ); return out; };
	const areaAt = ( e, n ) => {

		const lat = lat0 + n / DEGREE, lon = lon0 + e / ( DEGREE * cos );
		return own.areas?.find( ( { in: [ s, w, north, east ] } ) => lat >= s && lat <= north && lon >= w && lon <= east ) ?? own;

	};
	const along = ( own.along ?? [] ).map( way => ( { ...way, line: metres( way.line ) } ) );
	const alongAt = ( e, n ) => along.find( ( { line, reach } ) => { for ( let i = 2; i + 1 < line.length; i += 2 ) { const x = line[ i - 2 ], y = line[ i - 1 ], u = line[ i ] - x, v = line[ i + 1 ] - y, t = Math.max( 0, Math.min( 1, ( ( e - x ) * u + ( n - y ) * v ) / ( u * u + v * v || 1 ) ) ); if ( Math.hypot( e - x - u * t, n - y - v * t ) < reach ) return true; } return false; } );
	const made = {
		paving: own.paving, fill: !! own.fill, canopies: own.canopies !== undefined || !! own.areas?.some( area => area.canopies ),
		lampAt: ( e, n ) => alongAt( e, n )?.lamp ?? areaAt( e, n ).lamp ?? own.lamp ?? 'lamp',
		canopiesAt: ( e, n ) => { const area = areaAt( e, n ); return [ area.canopies ?? own.canopies ?? 0, area.solid ?? own.solid ?? 0 ]; },
		get trolley() { return ( lines.get( city.region ) ?? [] ).map( metres ); },
		laid: ( own.laid ?? [] ).map( ( [ kind, wide, ...line ] ) => ( { kind, wide, line: metres( line ) } ) ),
	};
	known.set( city, made );
	return made;

}

// The files it needs, before the city's built (once a region; the squares past the first have them then).
export async function loadCharacter( region ) {

	const own = CHARACTER[ region ];
	if ( ! own?.trolley || lines.has( region ) ) return;
	try { lines.set( region, ( await own.trolley() ).default ); } catch ( err ) { console.warn( 'City Drive: no trolley wires', err ); }

}
