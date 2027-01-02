// What stands on its own round a place, wherever the world map has it: storage tanks, silos, water towers, phone and radio masts,
// tall floodlights, harbour lights and lighthouses, lookout towers, cooling towers, gasholders and sirens. Which is where, how big and of which kind; works.js draws them. Plain sums.

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const metres = said => { const v = parseFloat( said ); return Number.isFinite( v ) && v > 0 ? /ft|'/.test( said ) ? v * 0.3048 : v : null; };
const hash = ( x, y ) => { let h = Math.imul( Math.round( x * 10 ), 73856093 ) ^ Math.imul( Math.round( y * 10 ), 19349663 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
// A lighthouse by its own name, in the tongues of most of the world's coasts. (Not a church or a pub called after one: how big it is tells.)
const LIGHT = /\b(lighthouse|light house|light station|phare|faro|farol|far de|leuchtt?urm|vuurtoren|fyr|fyrtårn|majakka|latarnia morska|маяк|φάρος)\b|灯台|灯塔|燈塔|등대|fyr$/i;
const CAPS = { red: 1, green: 2 };

/** Whether a building is a lighthouse: by its name, or the map's word for it. */
export const isLighthouse = ( p, area ) => area < 260 && ( p.class === 'lighthouse' || LIGHT.test( p[ '@name' ] ?? '' ) ) && ! /museum|hotel|restaurant|cafe|inn\b|church|school|road|keeper/i.test( p[ '@name' ] ?? '' );

/**
 * How wide a building that can only be a chimney is (its radius, m), or 0: round, without a name, a use or floors of its own, and far
 * taller than it's wide. (The map has the stacks of the world's power stations and mills as no more than that.)
 */
export function stackOf( ring, area, p, tall ) {

	if ( ring.length < 8 || tall < 18 || p[ '@name' ] || p.num_floors > 0 || ! /^(|industrial|chimney|outbuilding|service)$/.test( p.class ?? '' ) || ! /^(|industrial|outbuilding|service)$/.test( p.subtype ?? '' ) ) return 0;
	const x = ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / ring.length, y = ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / ring.length, r = Math.max( ...ring.map( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ) );
	return r > 0.8 && r < 17 && area > Math.PI * r * r * 0.8 && tall > r * 9 ? r : 0;

}

/**
 * How wide a building that's most likely a silo or a tank is (its radius, m), or 0: round, without a name, a use or floors of its own, and
 * as tall as a silo is for its width. (A concrete plant's are on the map as no more than that.) Whether it's one for sure goes by where it stands.
 */
export function siloOf( ring, area, p, tall ) {

	if ( ring.length < 8 || tall < 7 || tall > 60 || p[ '@name' ] || p.num_floors > 0 || ! /^(|industrial|outbuilding|silo|storage_tank)$/.test( p.class ?? '' ) || ! /^(|industrial|outbuilding|agricultural)$/.test( p.subtype ?? '' ) ) return 0;
	const x = ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / ring.length, y = ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / ring.length, far = ring.map( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ), r = Math.max( ...far );
	return r > 1.6 && r < 9 && Math.min( ...far ) > r * 0.78 && area > Math.PI * r * r * 0.8 && tall > r * 1.3 ? r : 0;

}

/**
 * @param things the map's infrastructure: [ kind of shape, ring or spot (m), properties ]
 * @param half the square's half side (m); each is in the square its middle's in
 * @param americas whether water towers are America's, a ball on a stalk or a drum on legs; elsewhere concrete ones
 * @param free( x, y ) whether nothing else has the spot (a landmark's own model); inside( x, y ) the building there, or null
 * @param bySight( x, y ) whether a famous sight's right there: what the map calls a water tower in an ancient place, with nothing else known of it, isn't a modern one
 * @return [ [ kind, x, y, r, h, pick ] ] (m): pick a number to choose its paint by, or a harbour light's cap
 */
export function planWorks( things, { half, americas = false, free = () => true, inside = () => null, bySight = () => false } ) {

	const list = [], seen = new Map();
	const near = ( x, y, by ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const s of seen.get( `${ Math.floor( x / 60 ) + a },${ Math.floor( y / 60 ) + b }` ) ?? [] ) if ( Math.hypot( s[ 1 ] - x, s[ 2 ] - y ) < s[ 3 ] + by ) return true; return false; };
	const put = ( kind, x, y, r, h, pick ) => { const one = [ kind, x, y, r, h, pick ], key = `${ Math.floor( x / 60 ) },${ Math.floor( y / 60 ) }`; list.push( one ); if ( seen.has( key ) ) seen.get( key ).push( one ); else seen.set( key, [ one ] ); };
	// (The ones whose outline's mapped before those that are only a spot.)
	for ( const [ type, shape, p ] of [ ...( things ?? [] ).filter( t => t[ 0 ] === 3 ), ...( things ?? [] ).filter( t => t[ 0 ] === 1 ) ] ) {

		if ( ! /^(utility|tower|communication)$/.test( p.subtype ) ) continue;
		const ring = type === 3 ? shape : null, x = ring ? ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / ring.length : shape[ 0 ], y = ring ? ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / ring.length : shape[ 1 ];
		if ( x < - half || x >= half || y < - half || y >= half ) continue;
		let area = 0;
		if ( ring ) for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) area += ( ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ] ) / 2;
		area = Math.abs( area );
		const round = ring ? Math.max( ...ring.map( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ) ) : 0, tags = tagsOf( p ), said = Number.isFinite( p.height ) ? p.height : metres( tags.height ?? tags[ 'seamark:light:height' ] ?? '' ), pick = hash( x, y );
		if ( Number( tags.layer ) < 0 || /underground/.test( tags.location ?? '' ) || ! free( x, y ) ) continue;
		// (One that's been taken down is on the map only as what used to be there.)
		if ( Object.keys( tags ).some( k => /^(demolished|removed|razed|destroyed|dismantled):(man_made|building|tower:type)$/.test( k ) ) ) continue;
		const under = inside( x, y );
		if ( p.class === 'storage_tank' || p.class === 'silo' ) {

			// (One drawn long or square isn't a drum: it's left to what the map calls a building.)
			if ( ring && ( area < 7 || round > 62 || area < Math.PI * round * round * 0.72 ) ) continue;
			// (Mapped as a building besides: as high as that is, if it's the same thing.)
			if ( under && ( ! ring || under.area > area * 1.5 || under.area < area * 0.6 ) ) continue;
			const silo = p.class === 'silo', r = ring ? round : silo ? 2.6 : 3.6;
			if ( near( x, y, r * 0.7 ) ) continue;
			const h = Math.min( silo ? 80 : 40, said ?? ( silo ? Math.min( 34, Math.max( 9, r * 4.2 ) ) : Math.max( 5, Math.min( 15, r * 0.95 ) ) ) );
			const tall = under ? Math.max( 4, under.high ) : h;
			// (A wide low one is built as a tank is, whatever's in it.)
			put( tall > r * ( silo ? 1.5 : 3 ) ? 'silo' : 'tank', x, y, r, tall, pick );

		} else if ( p.class === 'water_tower' ) {

			if ( near( x, y, 12 ) || ! ring && ! said && bySight( x, y ) ) continue;
			const h = Math.max( 16, Math.min( 75, said ?? 32 + pick % 9 ) );
			put( americas ? pick % 3 ? 'waterball' : 'waterlegs' : 'waterbowl', x, y, 6, h, pick );

		} else if ( p.class === 'cooling' ) {

			// (Only the great ones: a small one's a box of fans on somebody's plant.)
			if ( ! ring || round < 14 || area < Math.PI * round * round * 0.8 || under && under.area > area * 1.5 || near( x, y, round ) ) continue;
			put( 'cooling', x, y, round, Math.max( round * 1.6, Math.min( 210, said ?? ( under?.high > round * 1.6 ? under.high : round * 2.4 ) ) ), pick );

		} else if ( p.class === 'gasometer' ) {

			if ( ! ring || round < 6 || round > 62 || area < Math.PI * round * round * 0.72 || under && ( under.area > area * 1.5 || under.area < area * 0.6 ) || near( x, y, round * 0.7 ) ) continue;
			// (What the map calls one that holds oil or fuel, and any in America, is a tank.)
			const gas = ! americas && ! ( tags.content && ! /gas/i.test( tags.content ) );
			if ( gas ) put( 'gasholder', x, y, round, Math.max( 12, Math.min( 90, said ?? round * 1.25 ) ), pick );
			else { const h = under ? Math.max( 4, under.high ) : Math.min( 40, said ?? Math.max( 6, Math.min( 16, round * 0.8 ) ) ); put( h > round * 3 ? 'silo' : 'tank', x, y, round, h, pick ); }

		} else if ( under ) continue;
		else if ( p.class === 'observation' || p.class === 'watchtower' ) {

			if ( near( x, y, 10 ) || said > 90 ) continue;
			const old = tags.ruins === 'military' || tags.military || /concrete|stone|brick/.test( `${ tags[ 'building:material' ] ?? tags.material ?? tags[ 'tower:construction' ] ?? '' }` ), wood = /wood|timber/.test( `${ tags[ 'building:material' ] ?? tags.material ?? tags[ 'tower:construction' ] ?? '' }` );
			const kind = old ? 'lookoutstone' : wood || ! ( said > 16 ) && ! /steel|metal|lattice/.test( `${ tags.material ?? '' }${ tags[ 'tower:construction' ] ?? '' }` ) ? 'lookoutwood' : 'lookoutsteel';
			put( kind, x, y, 3, Math.max( 5, said ?? ( kind === 'lookoutsteel' ? 24 + pick % 8 : kind === 'lookoutstone' ? 10 + pick % 3 : 9 + pick % 7 ) ), pick );

		} else if ( p.class === 'siren' ) {

			if ( ! near( x, y, 3 ) ) put( 'siren', x, y, 1, Math.max( 6, Math.min( 25, said ?? 10 ) ), pick );

		}
		else if ( p.class === 'mobile_phone_tower' || p.class === 'communication_tower' ) {

			if ( near( x, y, 6 ) || tags[ 'tower:type' ] === 'lighting' ) continue;
			const thin = p.class === 'mobile_phone_tower' || /monopole|mast|tubular/.test( `${ tags[ 'tower:construction' ] }` ), h = Math.max( 8, Math.min( 220, said ?? ( thin ? 24 + pick % 12 : 38 + pick % 20 ) ) );
			put( thin && h < 60 ? 'monopole' : 'lattice', x, y, 1.6, h, pick );

		} else if ( p.class === 'lighting' ) {

			const sea = /^light/.test( tags[ 'seamark:type' ] ?? '' ), range = parseFloat( tags[ 'seamark:light:range' ] ?? tags[ 'seamark:light:1:range' ] ) || 0;
			if ( near( x, y, 3 ) ) continue;
			if ( sea && ( range >= 15 || tags[ 'seamark:type' ] === 'light_major' ) ) put( 'lighthouse', x, y, 3, Math.max( 9, Math.min( 45, said ?? 11 + pick % 7 ) ), pick );
			else if ( sea ) put( 'beacon', x, y, 1, Math.max( 4, Math.min( 12, said ?? 6 ) ), CAPS[ tags[ 'seamark:light:colour' ] ?? tags[ 'seamark:light:1:colour' ] ] ?? 0 );
			else put( 'floodlight', x, y, 1, Math.max( 10, Math.min( 45, said ?? 22 + pick % 9 ) ), pick );

		}

	}

	return list;

}

// How a tank or a silo is painted, by its `pick`: a tank farm's are near enough alike.
export const PAINTS = { tank: [ 0xf2f2ee, 0xe9ebe6, 0xf2f2ee, 0xdfe6df, 0xe8e0cc, 0xf2f2ee, 0xc9d3d2 ], silo: [ 0xd6d2c8, 0xcfcac0, 0xdfe2e2, 0xc3c8ca, 0xe2dccb ] };
export const paintOf = ( kind, x, y, pick ) => { const list = PAINTS[ kind ]; return list?.[ ( Math.abs( Math.floor( x / 400 ) * 7 + Math.floor( y / 400 ) * 3 ) + ( pick % 5 ? 0 : 1 ) ) % list.length ] ?? 0xffffff; };
