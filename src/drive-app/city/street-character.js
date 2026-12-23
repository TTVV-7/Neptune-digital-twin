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
//
// By `city.region` (regions.js): the same for a city in the list and one built on demand.
export const CHARACTER = {
	// New York: steel posts with an arm, and the old bishop's crooks downtown and in the Village.
	nyc: { lamp: 'lamp_cobra', areas: [ { in: [ 40.7000, - 74.0190, 40.7255, - 73.9945 ], lamp: 'lamp_crook' }, { in: [ 40.7255, - 74.0085, 40.7365, - 73.9930 ], lamp: 'lamp_crook' } ] },
	boroughs: { lamp: 'lamp_cobra' },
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
	const made = {
		fill: !! own.fill, canopies: own.canopies !== undefined || !! own.areas?.some( area => area.canopies ),
		lampAt: ( e, n ) => areaAt( e, n ).lamp ?? own.lamp ?? 'lamp',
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
