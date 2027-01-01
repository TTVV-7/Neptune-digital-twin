// Where an oil refinery's process units stand: the world map has its ground, its tanks and its roads, but the towers and pipes in
// between are at most a few boxes. refinery.js draws them. Plain sums: this runs in a worker.

const NAME = /refiner|raffin|refin[ae]r|рафин|нефтеперераб|製油所|炼油|煉油|정유/i, OTHER = /sugar|sucr|azúcar|açúcar|zucker|gold|silver|copper|cuivre|cobre|nickel|zinc|lead|salt|sel\b|edible|palm|vegetable|starch|metal|lofts?|row\b|apartments|museum|square/i;
const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };

/** Whether a piece of the map's land use is an oil refinery or a petrochemical works. */
export function isRefinery( p ) {

	if ( p.class !== 'industrial' && p.class !== 'works' ) return false;
	const tags = tagsOf( p ), name = p[ '@name' ] ?? '';
	if ( OTHER.test( name ) ) return false;
	return /^(refinery|oil_refinery|petrochemical)$/.test( tags.industrial ?? '' ) || NAME.test( name );

}

/** Whether oil's kept there: a refinery, or a tank farm or terminal by the map's own word. */
export const isOilYard = p => isRefinery( p ) || ( p.class === 'industrial' || p.class === 'works' ) && /^(oil|gas|petroleum|oil_storage|fuel_depot)$/.test( tagsOf( p ).industrial ?? '' );

/** How wide a nameless building in an oil yard is, if it's round: a tank the map has as no more than that (its radius, m), or 0. */
export function drumOf( ring, area ) {

	if ( ring.length < 6 || area < 12 ) return 0;
	// (From its true middle: the corners of a tank drawn by hand crowd to one side.)
	let twice = 0, x = 0, y = 0, round = 0;
	const [ ox, oy ] = ring[ 0 ];
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const ax = ring[ j ][ 0 ] - ox, ay = ring[ j ][ 1 ] - oy, bx = ring[ i ][ 0 ] - ox, by = ring[ i ][ 1 ] - oy, c = ax * by - bx * ay;
		twice += c; x += ( ax + bx ) * c; y += ( ay + by ) * c; round += Math.hypot( bx - ax, by - ay );

	}

	const mx = ox + x / twice / 3, my = oy + y / twice / 3, far = ring.map( q => Math.hypot( q[ 0 ] - mx, q[ 1 ] - my ) ), r = Math.max( ...far );
	// (How much it holds for its way round: 1 for a circle, 0.79 for a square.)
	return r < 50 && Math.min( ...far ) > r * 0.68 && 4 * Math.PI * area / round ** 2 > 0.87 ? r : 0;

}

// Each kind's ground: along it and across (m), and how tall it stands.
export const UNITS = { crude: [ 46, 26, 46 ], cracker: [ 36, 28, 50 ], spheres: [ 42, 20, 17 ], flare: [ 12, 12, 78 ] };
// What's thick enough to run into, inside each model: across it, along it, how wide (radius) and how tall.
export const SOLIDS = { crude: [ [ 8, - 13, 2.3, 32 ], [ 8, 3.4, 1.7, 9 ], [ 8, 17, 3.8, 11 ], [ - 9.4, - 15, 1.3, 30 ] ], cracker: [ [ 5, - 6.6, 1.5, 26 ], [ 1.4, 11.2, 2.4, 38 ], [ 11, 13.6, 1.2, 49 ] ], spheres: [], flare: [] };
const TURN = [ 'crude', 'cracker', 'crude', 'spheres', 'crude', 'crude', 'cracker', 'crude', 'spheres', 'crude', 'crude', 'crude' ];
const within = ( ring, x, y ) => { let is = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) is = ! is; } return is; };
const areaOf = ring => { let a = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) a += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( a ) / 2; };

/**
 * @param areas the refineries' own ground: rings (m, east and north)
 * @param half the square's half side (m)
 * @param lines roads and rails: lists of spots; tanks: [ x, y, r ]; buildings: { ring, area, plain }, plain = nameless, so it may be a unit the map only has the outline of
 * @param free( x, y ) whether a spot's dry and nothing else's
 * @return { units: [ { kind, x, y, heading (from north, clockwise), pick } ], gone: the buildings that units stand in place of }
 */
export function planRefineries( areas, { half, lines = [], tanks = [], buildings = [], free = () => true } ) {

	const units = [], gone = new Set(), C = 16, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	const near = areas.filter( ring => areaOf( ring ) > 30000 );
	if ( ! near.length ) return { units, gone: [] };
	// (Only what's by a refinery is looked at.)
	const box = near.reduce( ( b, ring ) => ring.reduce( ( [ x0, y0, x1, y1 ], [ x, y ] ) => [ Math.min( x0, x ), Math.min( y0, y ), Math.max( x1, x ), Math.max( y1, y ) ], b ), [ Infinity, Infinity, - Infinity, - Infinity ] ), by = ( x, y, d ) => x > Math.max( box[ 0 ], - half ) - d && x < Math.min( box[ 2 ], half ) + d && y > Math.max( box[ 1 ], - half ) - d && y < Math.min( box[ 3 ], half ) + d;
	for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by_ ] = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by_ - ay ) / 5 ) );
		for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by_ - ay ) * k / n; if ( ! by( x, y, 20 ) ) continue; const at = key( x, y ), list = cells.get( at ); if ( list ) list.push( x, y ); else cells.set( at, [ x, y ] ); }

	}

	const road = ( x, y, d ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) { const list = cells.get( key( x + a * C, y + b * C ) ); if ( list ) for ( let i = 0; i < list.length; i += 2 ) if ( ( list[ i ] - x ) ** 2 + ( list[ i + 1 ] - y ) ** 2 < d * d ) return true; } return false; };
	const drums = tanks.filter( ( [ x, y ] ) => by( x, y, 60 ) ), blocks = buildings.filter( b => by( ...b.ring[ 0 ], 80 ) ).map( b => ( { ...b, from: b, x: b.ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / b.ring.length, y: b.ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / b.ring.length, reach: 0 } ) );
	for ( const b of blocks ) b.reach = Math.max( ...b.ring.map( q => Math.hypot( q[ 0 ] - b.x, q[ 1 ] - b.y ) ) );
	for ( const ring of near.sort( ( a, b ) => areaOf( b ) - areaOf( a ) ) ) {

		const inIt = ( x, y ) => Math.abs( x ) < half && Math.abs( y ) < half && within( ring, x, y );
		// Which way its streets run: every stretch of them, turned to the same quarter.
		let cx = 0, sx = 0;
		for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], [ bx, by_ ] = line[ i ]; if ( ! inIt( ( ax + bx ) / 2, ( ay + by_ ) / 2 ) ) continue; const long = Math.hypot( bx - ax, by_ - ay ), t = Math.atan2( bx - ax, by_ - ay ) * 4; cx += Math.cos( t ) * long; sx += Math.sin( t ) * long; }
		const grid = Math.atan2( sx, cx ) / 4;
		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		x0 = Math.max( x0, - half ); x1 = Math.min( x1, half ); y0 = Math.max( y0, - half ); y1 = Math.min( y1, half );
		const spots = [], step = Math.max( 10, Math.sqrt( ( x1 - x0 ) * ( y1 - y0 ) / 5000 ) );
		let mx = 0, my = 0;
		for ( let x = x0 + step / 2; x < x1; x += step ) for ( let y = y0 + step / 2; y < y1; y += step ) if ( inIt( x, y ) ) { spots.push( { x, y, score: 0 } ); mx += x; my += y; }
		if ( ! spots.length ) continue;
		mx /= spots.length; my /= spots.length;
		const wide = Math.max( 60, ...spots.map( s => Math.hypot( s.x - mx, s.y - my ) ) ), ground = spots.length * step * step;
		// (The middle of the works first, and first of all where the map has a nameless block; the flare as far off as can be.)
		for ( const s of spots ) { const f = Math.sin( s.x * 12.9898 + s.y * 78.233 ) * 43758.5453; s.score = 1 - Math.hypot( s.x - mx, s.y - my ) / wide + ( f - Math.floor( f ) ) * 0.12 + ( blocks.some( b => b.plain && b.area > 200 && b.area < 2200 && Math.hypot( b.x - s.x, b.y - s.y ) < 12 ) ? 0.6 : 0 ); }
		spots.sort( ( a, b ) => b.score - a.score );
		const fits = ( kind, s, turn ) => {

			const [ long, broad ] = UNITS[ kind ], heading = grid + turn * Math.PI / 2, ux = Math.sin( heading ), uy = Math.cos( heading ), into = ( x, y ) => [ ( x - s.x ) * ux + ( y - s.y ) * uy, ( x - s.x ) * uy - ( y - s.y ) * ux ];
			const off = ( x, y ) => { const [ a, b ] = into( x, y ); return Math.hypot( Math.max( 0, Math.abs( a ) - long / 2 ), Math.max( 0, Math.abs( b ) - broad / 2 ) ); };
			for ( const u of units ) if ( Math.hypot( u.x - s.x, u.y - s.y ) < Math.hypot( ...UNITS[ u.kind ].slice( 0, 2 ) ) / 2 + Math.hypot( long, broad ) / 2 + 3 || kind === 'flare' && u.kind !== 'flare' && Math.hypot( u.x - s.x, u.y - s.y ) < 60 ) return null;
			for ( const [ x, y, r ] of drums ) if ( off( x, y ) < r + ( kind === 'flare' ? 20 : 4 ) ) return null;
			const nx = Math.ceil( long / 9 ), ny = Math.ceil( broad / 9 );
			for ( let i = 0; i <= nx; i ++ ) for ( let k = 0; k <= ny; k ++ ) { const a = ( i / nx - 0.5 ) * long, b = ( k / ny - 0.5 ) * broad, x = s.x + ux * a + uy * b, y = s.y + uy * a - ux * b; if ( ! inIt( x, y ) || road( x, y, 7.5 ) || ! free( x, y ) ) return null; }
			const eaten = [];
			for ( const b of blocks ) {

				if ( Math.hypot( b.x - s.x, b.y - s.y ) > b.reach + long || gone.has( b.from ) ) continue;
				if ( ! ( off( b.x, b.y ) < 1 || b.ring.some( q => off( ...q ) < 1.5 ) || within( b.ring, s.x, s.y ) ) ) continue;
				if ( ! b.plain || kind === 'flare' || b.area > long * broad * 1.5 ) return null;
				eaten.push( b.from );

			}

			return { heading, eaten };

		};
		const put = ( kind, list ) => { for ( const s of list ) for ( const turn of [ 0, 1 ] ) { const at = fits( kind, s, turn ); if ( ! at ) continue; units.push( { kind, x: s.x, y: s.y, heading: at.heading, pick: Math.abs( Math.round( s.x * 7 + s.y * 13 ) ) % 97 } ); at.eaten.forEach( b => gone.add( b ) ); return true; } return false; };
		const many = Math.min( TURN.length, Math.max( 1, Math.round( ground / 42000 ) ) );
		let stood = 0;
		for ( let i = 0; i < many; i ++ ) if ( put( TURN[ i ], spots ) ) stood ++;
		if ( stood ) put( 'flare', spots.slice().reverse() );

	}

	return { units, gone: [ ...gone ] };

}
