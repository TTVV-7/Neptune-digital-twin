// The sports pitches, running tracks and playgrounds the world map has round a place built on the spot, as sports.js and
// playgrounds draw them: what scripts/make-extras.py reads for the listed cities, from Overture's `land_use` instead.

// Half a set of water slides' ground, each way (water-slides.js): always one size.
const HALF = [ 23, 14 ];
const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return sum / 2; };

// The outline round a set of points, the way the hands of a clock don't go.
function hull( points ) {

	const list = [ ...points ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] || a[ 1 ] - b[ 1 ] );
	const half = from => { const out = []; for ( const p of from ) { while ( out.length > 1 && ( out.at( - 1 )[ 0 ] - out.at( - 2 )[ 0 ] ) * ( p[ 1 ] - out.at( - 2 )[ 1 ] ) - ( out.at( - 1 )[ 1 ] - out.at( - 2 )[ 1 ] ) * ( p[ 0 ] - out.at( - 2 )[ 0 ] ) <= 0 ) out.pop(); out.push( p ); } out.pop(); return out; };
	return [ ...half( list ), ...half( list.reverse() ) ];

}

/** The smallest rectangle round some points: { x, y (its middle), dir (along its long side), long, wide (half sizes) }, or null. */
export function boxRound( points ) {

	const round = hull( points );
	if ( round.length < 3 ) return null;
	let best = null;
	for ( let i = 0; i < round.length; i ++ ) {

		const a = round[ i ], b = round[ ( i + 1 ) % round.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( l < 0.5 ) continue;
		const dx = ( b[ 0 ] - a[ 0 ] ) / l, dy = ( b[ 1 ] - a[ 1 ] ) / l;
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const [ x, y ] of round ) { const u = x * dx + y * dy, v = x * dy - y * dx; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		const area = ( u1 - u0 ) * ( v1 - v0 );
		if ( best && area >= best.area ) continue;
		const u = ( u0 + u1 ) / 2, v = ( v0 + v1 ) / 2, along = u1 - u0 >= v1 - v0;
		best = { area, x: dx * u + dy * v, y: dy * u - dx * v, dir: along ? [ dx, dy ] : [ dy, - dx ], long: Math.max( u1 - u0, v1 - v0 ) / 2, wide: Math.min( u1 - u0, v1 - v0 ) / 2 };

	}

	return best;

}

// The same sport by its other names, and the ones there's nothing to draw of.
const SAME = { football: 'soccer', futsal: 'soccer', five_a_side: 'soccer', soccer_golf: 'soccer', hockey: 'field_hockey', rugby_union: 'rugby', rugby_league: 'rugby', skating: 'skateboard', roller_skating: 'skateboard', scooter: 'skateboard', padel: 'tennis', paddle_tennis: 'tennis', beachvolleyball: 'beachvolleyball', beach_volleyball: 'beachvolleyball', lawn_bowls: 'bowls', petanque: 'boules', bocce: 'boules', boule: 'boules', handball: 'multi', 'multi-sport': 'multi', horse_riding: 'equestrian', horse: 'equestrian', dressage: 'equestrian', cricket_nets: 'none',
	roller_hockey: 'hockey_box', street_hockey: 'hockey_box', ball_hockey: 'hockey_box', floor_hockey: 'hockey_box', deck_hockey: 'hockey_box', inline_hockey: 'hockey_box', rink_hockey: 'hockey_box', box_lacrosse: 'hockey_box' };
const NOT = /^(none|athletics|running|long_jump|shot.?put|throwing|table_tennis|chess|climbing|shooting|archery|fitness|gymnastics|yoga|swimming|golf|disc_golf|billiards|ice_.*|curling|motor.*|karting|cycling|horse_racing|dog_.*|model_aerodrome|paintball|trampoline)$/;
const SPLASHES = /splash_?pad/;
const INDOORS = tags => /^(yes|room|hall|area)$/.test( tags.indoor ?? '' ) || /^(indoor|roof|rooftop|underground)$/.test( tags.location ?? '' ) || tags.covered === 'yes' || tags.building && tags.building !== 'no' || Number( tags.layer ) < 0 || Number( tags.level ) > 0;
// What's underfoot, where the map says and it isn't what's usual.
const underfoot = surface => /^(clay|tennis_clay|artificial_clay|crushed_brick)$/.test( surface ) ? 'clay' : /^(dirt|earth|ground|sand|gravel|fine_gravel|compacted|unpaved|mud)$/.test( surface ) ? 'dirt' : /^(asphalt|concrete|paved|acrylic|tartan|rubber|hard|decoturf|rebound_ace)$/.test( surface ) ? 'hard' : /^(grass|artificial_turf|artificial_grass)$/.test( surface ) ? 'grass' : '';

/**
 * @param uses the map's land_use: [ kind of shape, ring (m), properties ]
 * @param half the square's half side (m): each belongs to the square its middle is in
 * @return { pitches: [ [ east, north, half length, half width, heading, sport, underfoot, lit ] ] (dm, m, rad / 100; the last two only where they're known), playgrounds: [ [ east, north, size ] ] }
 */
export function planSports( uses, half ) {

	// (One that crosses a tile's edge comes in pieces: put together by its own number.)
	const whole = new Map();
	for ( const [ type, ring, p ] of uses ?? [] ) {

		if ( type !== 3 || ! /^(pitch|track|playground|water_park|splash_pad)$/.test( p.class ) && ! ( p.class === 'fountain' && SPLASHES.test( p.source_tags ?? '' ) ) ) continue;
		const key = p.id ?? `${ p.class }${ ring[ 0 ] }`, one = whole.get( key );
		if ( one ) { one.points.push( ...ring ); one.area += Math.abs( area2( ring ) ); } else whole.set( key, { p, points: [ ...ring ], area: Math.abs( area2( ring ) ) } );

	}

	const here = ( x, y ) => x >= - half && x < half && y >= - half && y < half, found = [], playgrounds = [];
	for ( const { p, points, area } of whole.values() ) {

		const tags = tagsOf( p ), box = boxRound( points );
		if ( ! box || INDOORS( tags ) || ! here( box.x, box.y ) ) continue;
		if ( p.class === 'playground' ) { if ( area > 40 ) playgrounds.push( [ Math.round( box.x * 10 ), Math.round( box.y * 10 ), Math.round( Math.sqrt( area ) ) ] ); continue; }
		if ( /^(water_park|splash_pad|fountain)$/.test( p.class ) ) {

			// (A splash pad, and not a whole park of slides and pools.)
			if ( area > 25 && area < ( SPLASHES.test( p.source_tags ?? '' ) ? 8000 : 2500 ) ) { const part = Math.sqrt( Math.min( 1, area / ( box.long * box.wide * Math.PI ) ) ); found.push( { ...box, long: Math.min( 15, box.long * part ), wide: Math.min( 12, box.wide * part ), sport: 'splash', area, on: '' } ); }
			continue;

		}

		const said = String( tags.sport ?? '' ).split( ';' )[ 0 ].trim().toLowerCase(), full = area / ( box.long * box.wide * 4 );
		if ( p.class === 'track' ) {

			// (A stadium's oval, and not a horses' or a cars' one.)
			if ( /^(|running|athletics|multi)$/.test( said ) && box.long > 55 && box.long < 110 && box.wide > 30 && box.long / box.wide < 2.6 && box.long / box.wide > 1.35 ) found.push( { ...box, sport: 'track', area: Infinity, on: underfoot( tags.surface ?? '' ) } );
			continue;

		}

		let sport = SAME[ said ] ?? ( said || 'field' );
		// (Box lacrosse, and hockey on a hard court, are played between boards; the field kinds are twice as long.)
		if ( /^(lacrosse|hockey)$/.test( said ) && box.long < 36 && box.long > 15 && ( said === 'lacrosse' || underfoot( tags.surface ?? '' ) === 'hard' ) ) sport = 'hockey_box';
		if ( NOT.test( sport ) || area < 120 || area > 20000 || box.wide < 3 || full < ( /^(base|soft)ball$|^cricket$/.test( sport ) ? 0.45 : /^(skateboard|bmx)$/.test( sport ) ? 0.3 : 0.6 ) ) continue;
		let { dir, long, wide } = box;
		// (A skate park's or a BMX track's any shape at all: the rectangle that has as much room as it.)
		if ( /^(skateboard|bmx)$/.test( sport ) && full < 0.85 ) { const part = Math.sqrt( full ); long *= part; wide *= part; }
		if ( /^(base|soft)ball$/.test( sport ) ) {

			// Home is the corner across from the one the outfield's round fence leaves empty.
			const far = [ 0, 1, 2, 3 ].map( turn => {

				const d = turn & 1 ? [ dir[ 1 ], - dir[ 0 ] ] : dir, s = turn & 2 ? - 1 : 1, L = turn & 1 ? wide : long, W = turn & 1 ? long : wide, u = [ d[ 0 ] * s, d[ 1 ] * s ];
				const cx = box.x + u[ 0 ] * L + u[ 1 ] * W, cy = box.y + u[ 1 ] * L - u[ 0 ] * W;
				return { u, L, W, gap: Math.min( ...points.map( ( [ x, y ] ) => Math.hypot( x - cx, y - cy ) ) ) };

			} ).sort( ( a, b ) => b.gap - a.gap )[ 0 ];
			dir = far.u; long = far.L; wide = far.W;

		}

		found.push( { x: box.x, y: box.y, dir, long, wide, sport, area, on: underfoot( tags.surface ?? '' ), lit: tags.lit === 'yes' } );

	}

	// One field's lines, not two over each other: the ones known for a sport before a nameless one round them, the big before the small.
	const vague = f => /^(field|multi)$/.test( f.sport ) ? 1 : 0, within = ( f, x, y ) => Math.abs( ( x - f.x ) * f.dir[ 0 ] + ( y - f.y ) * f.dir[ 1 ] ) < f.long && Math.abs( ( x - f.x ) * f.dir[ 1 ] - ( y - f.y ) * f.dir[ 0 ] ) < f.wide;
	const kept = [];
	for ( const f of found.sort( ( a, b ) => vague( a ) - vague( b ) || b.area - a.area || a.x - b.x ) ) {

		if ( kept.some( k => k.sport !== 'track' && ( within( k, f.x, f.y ) || within( f, k.x, k.y ) ) || k.sport === f.sport && k.sport === 'track' && within( k, f.x, f.y ) ) ) continue;
		kept.push( f );

	}

	return {
		pitches: kept.map( f => [ Math.round( f.x * 10 ), Math.round( f.y * 10 ), + f.long.toFixed( 1 ), + f.wide.toFixed( 1 ), Math.round( Math.atan2( f.dir[ 0 ], f.dir[ 1 ] ) * 100 ), f.sport, ...f.on || f.lit ? [ f.on ] : [], ...f.lit ? [ 1 ] : [] ] ),
		playgrounds,
	};

}

const within = ( ring, x, y ) => { let on = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) on = ! on; } return on; };

/**
 * A whole water park's slides (water-slides.js), one set for every so much of its ground, where there's room between its buildings, pools and streets.
 * @param shut the rings nothing may stand on; lines [ line, how far to keep off it ] of the streets, and of the paths, which only count against a spot
 */
export function planSlides( uses, half, { shut = [], lines = [], paths = [] } = {} ) {

	const [ L, W ] = HALF, whole = new Map(), out = [];
	for ( const [ type, ring, p ] of uses ?? [] ) if ( type === 3 && p.class === 'water_park' && ! SPLASHES.test( p.source_tags ?? '' ) && ! INDOORS( tagsOf( p ) ) ) { const key = p.id ?? ring; if ( ! whole.has( key ) ) whole.set( key, [] ); whole.get( key ).push( ring ); }
	for ( const rings of whole.values() ) {

		const area = rings.reduce( ( sum, ring ) => sum + Math.abs( area2( ring ) ), 0 ), all = rings.flat(), own = [];
		if ( area < 2500 ) continue;
		const [ x0, y0, x1, y1 ] = [ Math.min( ...all.map( p => p[ 0 ] ) ), Math.min( ...all.map( p => p[ 1 ] ) ), Math.max( ...all.map( p => p[ 0 ] ) ), Math.max( ...all.map( p => p[ 1 ] ) ) ];
		const near = ring => ring.some( ( [ x, y ] ) => x > x0 - 60 && x < x1 + 60 && y > y0 - 60 && y < y1 + 60 ), walls = shut.filter( near );
		const spotsOf = list => list.filter( ( [ line ] ) => near( line ) ).flatMap( ( [ line, by ] ) => line.slice( 1 ).flatMap( ( b, i ) => { const a = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 3 ) ); return Array.from( { length: n + 1 }, ( _, k ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n, by ] ); } ) );
		const streets = spotsOf( lines ), ways = spotsOf( paths ), step = Math.max( 6, Math.sqrt( ( x1 - x0 ) * ( y1 - y0 ) / 1600 ) ), found = [];
		for ( let x = x0; x <= x1; x += step ) for ( let y = y0; y <= y1; y += step ) for ( let turn = 0; turn < 8; turn ++ ) {

			if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half - 4 ) continue;
			const a = turn / 8 * Math.PI * 2, s = Math.sin( a ), c = Math.cos( a ), on = ( by, [ px, py, more = 0 ] ) => Math.abs( ( px - x ) * s + ( py - y ) * c ) < L + by + more && Math.abs( ( px - x ) * c - ( py - y ) * s ) < W + by + more;
			let clear = true;
			for ( let i = - 4; clear && i <= 4; i ++ ) for ( let j = - 3; clear && j <= 3; j ++ ) { const px = x + s * i / 4 * L + c * j / 3 * W, py = y + c * i / 4 * L - s * j / 3 * W; clear = rings.some( ring => within( ring, px, py ) ) && ! walls.some( ring => within( ring, px, py ) ); }
			if ( ! clear || walls.some( ring => ring.some( p => on( 1, p ) ) ) || streets.some( p => on( 0, p ) ) ) continue;
			found.push( { x, y, a, cost: ways.filter( p => on( - 1, p ) ).length } );

		}

		for ( const f of found.sort( ( a, b ) => a.cost - b.cost || a.x - b.x || a.y - b.y || a.a - b.a ) ) { if ( own.length >= Math.min( 4, Math.ceil( area / 9000 ) ) ) break; if ( ! own.some( o => Math.hypot( o.x - f.x, o.y - f.y ) < 52 ) ) own.push( f ); }
		out.push( ...own.map( ( { x, y, a } ) => [ Math.round( x * 10 ), Math.round( y * 10 ), L, W, Math.round( a * 100 ), 'slides' ] ) );

	}

	return out;

}

/**
 * The ground under each pitch made even, as it's graded: level where it's near enough so, else a plain slight slope (a hillside it's not),
 * easing off round it.
 * @param heights the ground's (m), by row from the north; changed in place
 * @param wet( i ) whether a spot is water; north: how far it goes north and south of its middle, if that's not as far as east and west
 * @return how many spots were moved
 */
export function gradePitches( pitches, { heights, columns, rows, spacing, half, north = half, wet = () => false } ) {

	let cells = 0;
	for ( const [ x10, y10, long, wide, turn, sport ] of pitches ) {

		// (The field in a running track is the track's own ground.)
		if ( sport !== 'track' && pitches.some( t => t[ 5 ] === 'track' && Math.hypot( t[ 0 ] - x10, t[ 1 ] - y10 ) < t[ 3 ] * 6 ) ) continue;
		const x = x10 / 10, y = y10 / 10, dx = Math.sin( turn / 100 ), dy = Math.cos( turn / 100 ), room = spacing * 1.1, ease = spacing * 1.6, far = Math.hypot( long, wide ) + room + ease;
		const c0 = Math.max( 0, Math.floor( ( x - far + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( x + far + half ) / spacing ) ), r0 = Math.max( 0, Math.floor( ( north - y - far ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( north - y + far ) / spacing ) );
		const near = [];
		let n = 0, sum = 0, xs = 0, ys = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0;
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

			const i = r * columns + c, ex = - half + c * spacing - x, ey = north - r * spacing - y;
			const off = Math.hypot( Math.max( 0, Math.abs( ex * dx + ey * dy ) - long ), Math.max( 0, Math.abs( ex * dy - ey * dx ) - wide ) );
			if ( off > room + ease || wet( i ) ) continue;
			// (At the square's own edge it stays as it was, so it meets the next one.)
			const rim = Math.min( 1, ( Math.min( half - Math.abs( ex + x ), north - Math.abs( ey + y ) ) ) / spacing / 2 );
			near.push( [ i, ( off <= room ? 1 : 1 - ( off - room ) / ease ) * Math.max( 0, rim ), ex, ey ] );
			if ( off > spacing * 0.6 ) continue;
			const h = heights[ i ];
			n ++; sum += h; xs += ex; ys += ey; xx += ex * ex; yy += ey * ey; xy += ex * ey; xz += ex * h; yz += ey * h;

		}

		if ( n < 3 ) continue;
		// (The plain slope nearest to how it lies.)
		const mx = xs / n, my = ys / n, mean = sum / n, a = xx - n * mx * mx, b = xy - n * mx * my, c = yy - n * my * my, p = xz - n * mx * mean, q = yz - n * my * mean, det = a * c - b * b;
		let gx = det > 1 ? ( p * c - q * b ) / det : 0, gy = det > 1 ? ( q * a - p * b ) / det : 0;
		const steep = Math.hypot( gx, gy );
		if ( steep > 0.13 ) continue;
		const left = steep * long < 0.7 ? 0 : Math.max( Math.min( steep, 0.02 ), steep - 2.2 / long ) / steep;
		gx *= left; gy *= left;
		for ( const [ i, share, ex, ey ] of near ) { heights[ i ] += ( mean + gx * ( ex - mx ) + gy * ( ey - my ) - heights[ i ] ) * share; cells ++; }

	}

	return cells;

}

/** Whether a spot is on one of them: ( east, north ), m. */
export function pitchTest( pitches ) {

	const list = ( pitches ?? [] ).map( ( [ x, y, long, wide, turn ] ) => [ x / 10, y / 10, long, wide, Math.sin( turn / 100 ), Math.cos( turn / 100 ), Math.hypot( long, wide ) ] );
	return ( e, n ) => list.some( ( [ x, y, long, wide, dx, dy, far ] ) => Math.abs( e - x ) < far && Math.abs( n - y ) < far && Math.abs( ( e - x ) * dx + ( n - y ) * dy ) < long && Math.abs( ( e - x ) * dy - ( n - y ) * dx ) < wide );

}
