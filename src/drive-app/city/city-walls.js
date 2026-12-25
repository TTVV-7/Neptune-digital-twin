// Old towns' walls, where the open map knows them (class city_wall: a line, or the wall's own outline): Avignon's,
// York's, Rothenburg's, Tallinn's. A walk along the top behind battlements on the side away from the town, and an
// opening wherever a road goes through. cityWalls() reads them off the map (place.js), wallWorks() draws them
// (landmarks.js: they can be bumped into). A landmark that brings its own (icon-places.js's `walls`: so many metres
// round it) keeps the map's away, and none is drawn on the ground a landmark clears for itself.
//   regions.js's `ramparts`: { high: m, stone: colour, corbels: true for a parapet standing out over a row of them,
//   roof: the colour of the tiles over the walk, where it's a covered one, with slits to look out of and no teeth,
//   plain: true for the thick parapet of a bastion made for guns, with no teeth either }
//
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-walls.mjs).

import { ShapeUtils, Vector2 } from 'three';

const HIGH = 7, THICK = 2.3, STEP = 4.4, STONE = 0xb8ac97, BRICK = 0xa86a50;

const inside = ( ring, x, y ) => {

	let odd = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ];
		if ( ( ay > y ) !== ( by > y ) && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) odd = ! odd;

	}

	return odd;

};
// What the map notes of a wall that holds up the far bank of a moat.
const MOAT = /futtermauer|st(ü|ue)tzmauer|retaining|contre-?escarpe|counterscarp/i;
// What a tower's called in the towns that have such walls.
const TOWER = /(turm|türm|tower|torn|torni|toren|tour|torre|tornis|baszta|bašta|kula|\bbar\b|bargate|\bporta\b|puerta|porte|\btor\b|tor$)/i;

// How far a point is from a stretch between two.
const near = ( q, a, b ) => {

	const x = b[ 0 ] - a[ 0 ], y = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( q[ 0 ] - a[ 0 ] ) * x + ( q[ 1 ] - a[ 1 ] ) * y ) / ( x * x + y * y || 1 ) ) );
	return Math.hypot( a[ 0 ] + x * t - q[ 0 ], a[ 1 ] + y * t - q[ 1 ] );

};

const area = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return sum / 2; };

// Whether a spot is in a building, asked of those near it only. ( buildings: [ ring in dm, … ] )
function builtUp( buildings, cell = 40 ) {

	const grid = new Map(), key = ( x, y ) => `${ Math.floor( x / cell ) },${ Math.floor( y / cell ) }`;
	for ( const [ flat ] of buildings ) {

		const ring = [];
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i < flat.length; i += 2 ) { const x = flat[ i ] / 10, y = flat[ i + 1 ] / 10; ring.push( [ x, y ] ); x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y ); }
		for ( let x = Math.floor( x0 / cell ); x <= Math.floor( x1 / cell ); x ++ ) for ( let y = Math.floor( y0 / cell ); y <= Math.floor( y1 / cell ); y ++ ) { const k = `${ x },${ y }`; if ( ! grid.has( k ) ) grid.set( k, [] ); grid.get( k ).push( ring ); }

	}

	return ( x, y ) => grid.get( key( x, y ) )?.some( ring => inside( ring, x, y ) ) ?? false;

}

// The roads' pieces near a spot: how high an opening one needs there (m), or 0. ( roads: [ line in dm, width, kind, … ] )
function ways( roads, cell = 30 ) {

	const grid = new Map();
	for ( const [ line, width, kind ] of roads ) for ( let i = 2; i < line.length; i += 2 ) {

		const a = [ line[ i - 2 ] / 10, line[ i - 1 ] / 10 ], b = [ line[ i ] / 10, line[ i + 1 ] / 10 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), seen = new Set();
		const piece = { a, b, long, half: width / 2 + ( kind === 'path' ? 0.5 : 0.9 ), clear: kind === 'path' ? 3.4 : 5 };
		for ( let s = 0; s <= long + 10; s += 10 ) { const t = Math.min( 1, s / ( long || 1 ) ), k = `${ Math.floor( ( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t ) / cell ) },${ Math.floor( ( a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ) / cell ) }`; if ( ! seen.has( k ) ) { seen.add( k ); if ( ! grid.has( k ) ) grid.set( k, [] ); grid.get( k ).push( piece ); } }

	}

	return ( x, y, nx, ny ) => {

		let clear = 0;
		const cx = Math.floor( x / cell ), cy = Math.floor( y / cell );
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const { a, b, long, half, clear: needs } of grid.get( `${ cx + i },${ cy + j }` ) ?? [] ) {

			if ( long < 0.1 ) continue;
			const ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, along = ( x - a[ 0 ] ) * ux + ( y - a[ 1 ] ) * uy, off = Math.abs( ( x - a[ 0 ] ) * uy - ( y - a[ 1 ] ) * ux );
			// (One running along the wall's foot goes by it, not through it.)
			if ( along > - 1 && along < long + 1 && off < half && Math.abs( ux * nx + uy * ny ) > 0.45 ) clear = Math.max( clear, needs );

		}

		return clear;

	};

}

// Both sides of a line, as one outline: up its left and back down its right.
function outlineOf( line, thick ) {

	const left = [], right = [];
	for ( let i = 0; i < line.length; i ++ ) {

		const a = line[ Math.max( 0, i - 1 ) ], b = line[ i ], c = line[ Math.min( line.length - 1, i + 1 ) ];
		let x1 = b[ 0 ] - a[ 0 ], y1 = b[ 1 ] - a[ 1 ], x2 = c[ 0 ] - b[ 0 ], y2 = c[ 1 ] - b[ 1 ];
		const l1 = Math.hypot( x1, y1 ), l2 = Math.hypot( x2, y2 );
		if ( l1 ) { x1 /= l1; y1 /= l1; } else { x1 = x2 / l2; y1 = y2 / l2; }
		if ( l2 ) { x2 /= l2; y2 /= l2; } else { x2 = x1; y2 = y1; }
		let nx = - ( y1 + y2 ), ny = x1 + x2;
		const l = Math.hypot( nx, ny ) || 1; nx /= l; ny /= l;
		const out = thick / 2 / Math.max( 0.5, nx * - y1 + ny * x1 );
		left.push( [ b[ 0 ] + nx * out, b[ 1 ] + ny * out ] ); right.push( [ b[ 0 ] - nx * out, b[ 1 ] - ny * out ] );

	}

	return [ ...left, ...right.reverse() ];

}

/**
 * The walls the map has ( features: Overture's infrastructure, in metres ), each as an outline cut fine enough to follow
 * the ground: { p: [ dm … ], gate: how high an opening each side has under it (dm, 0 for none), out: 1 where it looks away from the town, high (m), brick }.
 */
export function cityWalls( features, { inFrame = () => true, icons = [], roads = [], buildings = [], high = HIGH, facts = null, roofed = false, town = false, gone = null } = {} ) {

	const found = features.filter( ( [ type, , p ] ) => ( type === 2 || type === 3 ) && p.class === 'city_wall' ), walls = [];
	if ( ! found.length && ! town ) return walls;
	const built = builtUp( buildings ), way = ways( roads );
	const taken = ( x, y ) => icons.some( icon => {

		const h = icon.heading * Math.PI / 180, e = x - icon.e, n = y - icon.n;
		if ( icon.walls ) return Math.hypot( e, n ) < icon.walls;
		const u = e * Math.sin( h ) + n * Math.cos( h ), v = e * Math.cos( h ) - n * Math.sin( h );
		return [ icon.clear, ...icon.also ?? [] ].some( b => b && u > b[ 0 ] - 1 && u < b[ 2 ] + 1 && v > b[ 1 ] - 1 && v < b[ 3 ] + 1 );

	} );
	const crowd = ( x, y, nx, ny ) => { let n = 0; for ( const d of [ 10, 18, 28, 40, 55 ] ) if ( built( x + nx * d, y + ny * d ) ) n ++; return n; };

	// (The wall that holds up a moat's far bank is a wall from down in the moat; from the street it's a parapet. The map says
	// so of a stretch of it, and nothing of the next: those that carry on from one are the same.)
	const tagsOf = p => { try { return JSON.parse( p.source_tags ?? '{}' ); } catch { return {}; } }, tell = ( p, tags ) => parseFloat( p.height ?? tags.height );
	const banks = [], rest = [];
	for ( const [ type, shape, p ] of found ) if ( type === 2 ) { const tags = tagsOf( p ), told = tell( p, tags ), line = Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape.flat() : shape; if ( MOAT.test( `${ tags.note } ${ tags.description }` ) ) banks.push( { p, line } ); else if ( ! told || told < 2 ) rest.push( { p, line } ); }
	for ( let i = 0; i < banks.length; i ++ ) for ( let j = rest.length - 1; j >= 0; j -- ) { const ends = ( { line } ) => [ line[ 0 ], line.at( - 1 ) ]; if ( ends( banks[ i ] ).some( a => ends( rest[ j ] ).some( b => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 1.5 ) ) ) banks.push( ...rest.splice( j, 1 ) ); }
	const bank = new Set( banks.map( b => b.p ) );

	for ( const [ type, shape, p ] of found ) {

		const tags = tagsOf( p );
		if ( tags.ruins === 'yes' || tags.historic === 'ruins' || tags.location === 'underground' ) continue;
		const told = tell( p, tags ), low = type === 2 && ( told < 2 || ! told && bank.has( p ) );
		const tall = low ? Math.max( 0.6, told || 1.1 ) : Math.max( 2.5, Math.min( 13, told || high ) ), brick = /brick/.test( tags.material ?? '' ) ? 1 : 0;
		const lines = Array.isArray( shape[ 0 ]?.[ 0 ] ) ? ( type === 3 ? [ shape[ 0 ] ] : shape ) : [ shape ];
		for ( let line of lines ) {

			line = line.filter( ( q, i ) => ! i || Math.hypot( q[ 0 ] - line[ i - 1 ][ 0 ], q[ 1 ] - line[ i - 1 ][ 1 ] ) > 0.3 );
			if ( type === 2 ) {

				// (In pieces: without what a landmark has, or what's all inside a building.)
				let run = [];
				const cut = () => { if ( run.length > 1 ) raise( outlineOf( run, low ? 0.5 : Math.min( THICK, tall * 0.4 ) ), run.length, tall, brick, low ? { low } : null ); run = []; };
				const fine = [];
				for ( let i = 0; i < line.length; i ++ ) { if ( i ) { const a = line[ i - 1 ], b = line[ i ], many = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / STEP ); for ( let k = 1; k < many; k ++ ) fine.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / many, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / many ] ); } fine.push( line[ i ] ); }
				// (A road goes over a parapet's line where it's left out, there being nothing to go under.)
				const crossed = ( [ x, y ], i ) => { const a = fine[ Math.max( 0, i - 1 ) ], b = fine[ Math.min( fine.length - 1, i + 1 ) ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return way( x, y, ( b[ 1 ] - a[ 1 ] ) / long, ( a[ 0 ] - b[ 0 ] ) / long ) > 0; };
				for ( const [ i, q ] of fine.entries() ) if ( inFrame( ...q ) && ! taken( ...q ) && ! built( ...q ) && ! ( low && crossed( q, i ) ) ) run.push( q ); else cut();
				cut();

			} else {

				if ( Math.hypot( line[ 0 ][ 0 ] - line.at( - 1 )[ 0 ], line[ 0 ][ 1 ] - line.at( - 1 )[ 1 ] ) < 0.3 ) line = line.slice( 0, - 1 );
				if ( line.length < 3 || Math.abs( area( line ) ) < 3 ) continue;
				const mid = line.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / line.length, m[ 1 ] + q[ 1 ] / line.length ], [ 0, 0 ] );
				if ( ! inFrame( ...mid ) || taken( ...mid ) || line.filter( q => taken( ...q ) ).length > line.length / 2 ) continue;
				raise( line, 0, tall, brick );

			}

		}

	}

	// The towers in them: a slim building of nobody's at the wall ( facts: what the map says of each ), its name or its height
	// a tower's; and the pieces of wall that the map holds as buildings, long and thin, from one to the next. Drawn as stone,
	// and not as the houses they'd be ( gone: the set they're added to ). In a town known for its walls ( town ), one called a
	// tower needn't stand at any.
	if ( facts && gone && ( walls.length || town ) ) {

		const line_ = [], add = wall => { for ( let i = 0; i < wall.p.length; i += 2 ) line_.push( [ wall.p[ i ] / 10, wall.p[ i + 1 ] / 10 ] ); };
		for ( const wall of walls ) add( wall );
		const at = ( ring, far ) => line_.some( q => Math.abs( q[ 0 ] - ring[ 0 ][ 0 ] ) < 140 && Math.abs( q[ 1 ] - ring[ 0 ][ 1 ] ) < 140 && ring.some( ( a, i ) => near( q, a, ring[ ( i + 1 ) % ring.length ] ) < far ) );
		let likely = [];
		for ( const b of buildings ) {

			const p = facts.get( b )?.p, flat = b[ 0 ];
			if ( ! p || p.class || p.subtype || b[ 1 ] || flat.length > ( town ? 1600 : 160 ) ) continue;
			const ring = [];
			for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
			const size = Math.abs( area( ring ) ), round = ring.reduce( ( sum, q, i ) => { const o = ring[ ( i + 1 ) % ring.length ]; return sum + Math.hypot( o[ 0 ] - q[ 0 ], o[ 1 ] - q[ 1 ] ); }, 0 );
			const told = Number.isFinite( p.height ) ? p.height : 0, even = 4 * Math.PI * size / round ** 2, circle = even > 0.9 && ring.length > 7;
			if ( town && size > 45 && round > 40 && 2 * size / round < 4.6 && told < 16 ) { likely.push( { b, ring, reach: 2, tall: told >= 4 ? Math.min( told, high + 3 ) : high } ); continue; }
			if ( size < 12 || size > ( circle ? 420 : 160 ) || even < 0.6 ) continue;
			const wide = Math.sqrt( size ), named = TOWER.test( p.names?.primary ?? '' );
			if ( ! named && ! circle && ( told < 8 || told < wide ) ) continue;
			const all = told >= 8 ? told : Math.max( high + 4, Math.min( wide, 11 ) * 1.6 ), pointed = roofed || /pyram|con|spher|dome|round/.test( p.roof_shape ?? '' ), rise = pointed ? Math.min( all * 0.4, Math.max( p.roof_height || 0, wide * 0.95 ) ) : 0;
			likely.push( { b, ring, reach: named && town ? Infinity : 3, tall: Math.round( ( all - rise ) * 10 ) / 10, tower: { tower: Math.round( rise * 10 ) } } );

		}
		for ( let more = true; more && likely.length; ) {

			more = false;
			likely = likely.filter( ( { b, ring, reach, tall, tower } ) => {

				if ( reach < 9 && ! at( ring, reach ) ) return true;
				gone.add( b );
				raise( ring, 0, tall, 0, tower );
				add( walls.at( - 1 ) );
				more = true;
				return false;

			} );

		}

	}

	function raise( ring, up, tall, brick, tower = null ) {

		if ( area( ring ) < 0 ) { ring = [ ...ring ].reverse(); if ( up ) up = - up; }
		const fine = [], sides = [];
		for ( let i = 0; i < ring.length; i ++ ) {

			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), many = Math.max( 1, Math.ceil( long / STEP ) );
			for ( let k = 0; k < many; k ++ ) { fine.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / many, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / many ] ); sides.push( { nx: ( b[ 1 ] - a[ 1 ] ) / long, ny: - ( b[ 0 ] - a[ 0 ] ) / long, long } ); }

		}

		// Which way each side looks: out where there's less built than behind it (the sides next to it count too).
		const many = fine.length, lean = [], gate = [];
		for ( let i = 0; i < many; i ++ ) {

			const a = fine[ i ], b = fine[ ( i + 1 ) % many ], x = ( a[ 0 ] + b[ 0 ] ) / 2, y = ( a[ 1 ] + b[ 1 ] ) / 2, { nx, ny } = sides[ i ];
			lean.push( crowd( x, y, nx, ny ) - crowd( x, y, - nx, - ny ) );
			gate.push( tower?.low ? 0 : Math.round( Math.min( way( x, y, nx, ny ), tall - 0.8 ) * 10 ) );

		}

		// (In at one face and out at the other, or it's no way through.)
		const through = gate.map( ( g, i ) => g && gate.some( ( o, j ) => o && sides[ i ].nx * sides[ j ].nx + sides[ i ].ny * sides[ j ].ny < - 0.5 && Math.hypot( fine[ i ][ 0 ] - fine[ j ][ 0 ], fine[ i ][ 1 ] - fine[ j ][ 1 ] ) < 12 ) ? g : 0 );
		const out = lean.map( ( _, i ) => {

			let sum = 0;
			for ( let k = - 8; k <= 8; k ++ ) { const j = ( i + k + many * 9 ) % many, alike = sides[ i ].nx * sides[ j ].nx + sides[ i ].ny * sides[ j ].ny; if ( alike > 0.6 ) sum += lean[ j ]; }
			return sum <= 0 && sides[ i ].long > 1.2 ? 1 : 0;

		} );
		walls.push( { p: fine.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] ), gate: through, out, high: tall, ...( brick ? { brick } : {} ), ...tower } );

	}
	return walls;

}

/** Draws one. ( solid: district.js's Solid; at: how high the ground is; look: the region's `ramparts`. ) */
export function wallWorks( wall, solid, at, look = {} ) {

	const many = wall.p.length / 2, pts = [], hex = wall.brick ? BRICK : look.stone ?? STONE, high = wall.high;
	for ( let i = 0; i < many; i ++ ) pts.push( [ wall.p[ i * 2 ] / 10, wall.p[ i * 2 + 1 ] / 10 ] );
	const ground = pts.map( ( [ x, y ] ) => at( x, y ) ), around = pts.map( ( [ x, y ], i ) => Math.max( ground[ i ], ...[ [ 3, 0 ], [ - 3, 0 ], [ 0, 3 ], [ 0, - 3 ] ].map( ( [ u, v ] ) => at( x + u, y + v ) ) ) );
	const tower = wall.tower !== undefined, level = tower ? ( Math.min( ...ground ) + Math.max( ...ground ) ) / 2 + high : 0;
	const top = tower ? around.map( () => level ) : around.map( ( h, i ) => high + ( around[ ( i + many - 1 ) % many ] + 2 * h + around[ ( i + 1 ) % many ] ) / 4 );
	const V = ( [ x, y ], h ) => [ - x, h, y ], next = i => ( i + 1 ) % many;
	// (How high the way through is over the road.)
	const over = i => Math.max( ground[ i ], ground[ next( i ) ] ) + wall.gate[ i ] / 10;

	for ( let i = 0; i < many; i ++ ) {

		const a = pts[ i ], b = pts[ next( i ) ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( long < 0.05 ) continue;
		const nx = ( b[ 1 ] - a[ 1 ] ) / long, ny = - ( b[ 0 ] - a[ 0 ] ) / long, N = [ - nx, 0, ny ], open = wall.gate[ i ] > 0;
		solid.quad( V( a, open ? over( i ) : ground[ i ] - 1.6 ), V( b, open ? over( i ) : ground[ next( i ) ] - 1.6 ), V( b, top[ next( i ) ] ), V( a, top[ i ] ), N, hex );
		if ( wall.low || ( tower ? wall.tower : ! wall.out[ i ] ) ) continue;

		// The parapet and its teeth, on corbels where they have them.
		const proud = look.corbels ? 0.42 : 0.06, deep = look.corbels ? 0.62 : 0.5, P = ( s, o ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * s / long + nx * o, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * s / long + ny * o ], Y = s => top[ i ] + ( top[ next( i ) ] - top[ i ] ) * s / long;
		const block = ( s0, s1, y0, y1, ends ) => {

			solid.quad( V( P( s0, proud ), Y( s0 ) + y0 ), V( P( s1, proud ), Y( s1 ) + y0 ), V( P( s1, proud ), Y( s1 ) + y1 ), V( P( s0, proud ), Y( s0 ) + y1 ), N, hex );
			solid.quad( V( P( s0, proud - deep ), Y( s0 ) + Math.max( y0, 0 ) ), V( P( s1, proud - deep ), Y( s1 ) + Math.max( y0, 0 ) ), V( P( s1, proud - deep ), Y( s1 ) + y1 ), V( P( s0, proud - deep ), Y( s0 ) + y1 ), [ nx, 0, - ny ], hex );
			solid.quad( V( P( s0, proud ), Y( s0 ) + y1 ), V( P( s1, proud ), Y( s1 ) + y1 ), V( P( s1, proud - deep ), Y( s1 ) + y1 ), V( P( s0, proud - deep ), Y( s0 ) + y1 ), [ 0, 1, 0 ], hex, 0.94 );
			if ( ends ) for ( const [ s, way ] of [ [ s0, - 1 ], [ s1, 1 ] ] ) solid.quad( V( P( s, proud ), Y( s ) + y0 ), V( P( s, proud - deep ), Y( s ) + y0 ), V( P( s, proud - deep ), Y( s ) + y1 ), V( P( s, proud ), Y( s ) + y1 ), [ - way * ( b[ 0 ] - a[ 0 ] ) / long, 0, way * ( b[ 1 ] - a[ 1 ] ) / long ], hex, 0.92 );

		};

		if ( look.roof && ! tower ) {

			// (Covered: the wall goes on up with a slit in each length, tiles over it and the walk, and posts on the town's side.)
			block( 0, long, - 0.02, 1.95, false );
			const slit = P( long / 2 - 0.09, proud + 0.02 ), slot = P( long / 2 + 0.09, proud + 0.02 ), h = Y( long / 2 );
			if ( long > 1.5 ) solid.quad( V( slit, h + 0.75 ), V( slot, h + 0.75 ), V( slot, h + 1.6 ), V( slit, h + 1.6 ), N, 0x2a2622 );
			const eave = 0.42, ridge = - 1.05, back = - 2.5;
			solid.quad( V( P( 0, eave ), Y( 0 ) + 1.85 ), V( P( long, eave ), Y( long ) + 1.85 ), V( P( long, ridge ), Y( long ) + 3.0 ), V( P( 0, ridge ), Y( 0 ) + 3.0 ), [ - nx * 0.6, 0.8, ny * 0.6 ], look.roof );
			solid.quad( V( P( 0, back ), Y( 0 ) + 1.85 ), V( P( long, back ), Y( long ) + 1.85 ), V( P( long, ridge ), Y( long ) + 3.0 ), V( P( 0, ridge ), Y( 0 ) + 3.0 ), [ nx * 0.6, 0.8, - ny * 0.6 ], look.roof, 0.92 );
			if ( long > 1.5 ) { const [ e, n ] = P( long / 2, back + 0.45 ); solid.box( e, n, h - 0.1, h + 2, { x: ( b[ 0 ] - a[ 0 ] ) / long, y: ( b[ 1 ] - a[ 1 ] ) / long }, 0.09, 0.09, 0x6a5240 ); }
			continue;

		}

		block( 0, long, look.corbels ? - 0.5 : - 0.02, 0.85, false );
		if ( look.plain ) {

			// (A round moulding under it, all the way along.)
			const m = 0.26, at = ( s, o, h ) => V( P( s, o ), Y( s ) + h );
			solid.quad( at( 0, 0, - 0.75 ), at( long, 0, - 0.75 ), at( long, m, - 0.5 ), at( 0, m, - 0.5 ), [ - nx * 0.7, - 0.7, ny * 0.7 ], hex, 0.92 );
			solid.quad( at( 0, m, - 0.5 ), at( long, m, - 0.5 ), at( long, 0.06, - 0.22 ), at( 0, 0.06, - 0.22 ), [ - nx * 0.7, 0.7, ny * 0.7 ], hex, 1.06 );
			continue;

		}

		const teeth = Math.max( 1, Math.round( long / 2.2 ) ), pitch = long / teeth;
		for ( let k = 0; k < teeth; k ++ ) block( pitch * ( k + 0.2 ), pitch * ( k + 0.8 ), 0.85, 1.75, true );
		if ( ! look.corbels ) continue;
		const row = Math.max( 1, Math.round( long / 1.15 ) ), step = long / row;
		for ( let k = 0; k < row; k ++ ) {

			// (A wedge: its sloping front, and its two sides.)
			const s0 = step * ( k + 0.34 ), s1 = step * ( k + 0.66 ), lip = - 0.5, foot = - 1.45;
			solid.quad( V( P( s0, 0 ), Y( s0 ) + foot ), V( P( s1, 0 ), Y( s1 ) + foot ), V( P( s1, proud ), Y( s1 ) + lip ), V( P( s0, proud ), Y( s0 ) + lip ), [ - nx * 0.9, - 0.4, ny * 0.9 ], hex, 0.9 );
			for ( const [ s, way ] of [ [ s0, - 1 ], [ s1, 1 ] ] ) solid.quad( V( P( s, 0 ), Y( s ) + foot ), V( P( s, proud ), Y( s ) + lip ), V( P( s, 0 ), Y( s ) + lip ), V( P( s, 0 ), Y( s ) + lip ), [ - way * ( b[ 0 ] - a[ 0 ] ) / long, 0, way * ( b[ 1 ] - a[ 1 ] ) / long ], hex, 0.8 );

		}

		// (The floor of the overhang, seen from below.)
		solid.quad( V( P( 0, 0 ), Y( 0 ) - 0.5 ), V( P( long, 0 ), Y( long ) - 0.5 ), V( P( long, proud ), Y( long ) - 0.5 ), V( P( 0, proud ), Y( 0 ) - 0.5 ), [ 0, - 1, 0 ], hex, 0.6 );

	}

	if ( tower ) towerWorks( wall, solid, { pts, hex, level, foot: Math.max( ...ground ), look } );
	if ( wall.tower ) return ways_();

	// The walk along the top.
	for ( const [ i, j, k ] of ShapeUtils.triangulateShape( pts.map( ( [ x, y ] ) => new Vector2( x, y ) ), [] ) ) solid.quad( V( pts[ i ], top[ i ] ), V( pts[ j ], top[ j ] ), V( pts[ k ], top[ k ] ), V( pts[ k ], top[ k ] ), [ 0, 1, 0 ], hex, 0.86 );

	ways_();

	// The ways through: from one face to the other, their sides and what's overhead.
	function ways_() {

		const runs = [];
		for ( let i = 0; i < many; i ++ ) if ( wall.gate[ i ] && ! wall.gate[ ( i + many - 1 ) % many ] ) { let j = i; while ( wall.gate[ next( j ) ] && next( j ) !== i ) j = next( j ); runs.push( { from: i, to: next( j ), y: Math.min( ...Array.from( { length: ( j - i + many ) % many + 1 }, ( _, k ) => over( ( i + k ) % many ) ) ) } ); }
		const middle = r => [ ( pts[ r.from ][ 0 ] + pts[ r.to ][ 0 ] ) / 2, ( pts[ r.from ][ 1 ] + pts[ r.to ][ 1 ] ) / 2 ];
		for ( const r of runs ) {

			const other = runs.filter( q => q !== r && ! q.done ).map( q => [ q, Math.hypot( middle( q )[ 0 ] - middle( r )[ 0 ], middle( q )[ 1 ] - middle( r )[ 1 ] ) ] ).filter( q => q[ 1 ] < 12 ).sort( ( p, q ) => p[ 1 ] - q[ 1 ] )[ 0 ]?.[ 0 ];
			if ( r.done || ! other ) continue;
			r.done = other.done = true;
			const jamb = ( i, j, k ) => { const a = pts[ i ], b = pts[ j ], c = pts[ k ], y = Math.min( r.y, other.y ) + 0.4, long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, s = Math.sign( ( c[ 0 ] - a[ 0 ] ) * ( b[ 1 ] - a[ 1 ] ) - ( c[ 1 ] - a[ 1 ] ) * ( b[ 0 ] - a[ 0 ] ) ) || 1; solid.quad( V( a, ground[ i ] - 1.6 ), V( b, ground[ j ] - 1.6 ), V( b, y ), V( a, y ), [ - s * ( b[ 1 ] - a[ 1 ] ) / long, 0, - s * ( b[ 0 ] - a[ 0 ] ) / long ], hex, 0.8 ); };
			jamb( r.from, other.to, r.to ); jamb( r.to, other.from, r.from );
			solid.quad( V( pts[ r.from ], r.y ), V( pts[ r.to ], r.y ), V( pts[ other.from ], other.y ), V( pts[ other.to ], other.y ), [ 0, - 1, 0 ], hex, 0.6 );

		}

	}

}

// What a tower has over a wall: worked stones at its corners, slits up its sides, and its roof if it has one ( wall.tower:
// how much of its height that is, dm ).
function towerWorks( wall, solid, { pts, hex, level, foot, look } ) {

	const many = pts.length, V = ( [ x, y ], h ) => [ - x, h, y ], next = i => ( i + 1 ) % many;
	const face = pts.map( ( a, i ) => { const b = pts[ next( i ) ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return { x: ( b[ 0 ] - a[ 0 ] ) / long, y: ( b[ 1 ] - a[ 1 ] ) / long, long }; } );
	const turns = i => { const a = face[ ( i + many - 1 ) % many ], b = face[ i ]; return a.x * b.x + a.y * b.y < 0.6; }, corners = pts.map( ( _, i ) => i ).filter( turns );
	const P = ( i, s, o ) => { const f = face[ i ]; return [ pts[ i ][ 0 ] + f.x * s + f.y * o, pts[ i ][ 1 ] + f.y * s - f.x * o ]; };
	const plate = ( i, s0, s1, y0, y1, o, c ) => solid.quad( V( P( i, s0, o ), y0 ), V( P( i, s1, o ), y0 ), V( P( i, s1, o ), y1 ), V( P( i, s0, o ), y1 ), [ - face[ i ].y, 0, - face[ i ].x ], c );

	const pale = look.quoin ?? 0;
	if ( pale ) for ( const i of corners ) {

		const before = ( i + many - 1 ) % many, tall = 0.62;
		for ( let y = foot - 0.4, k = 0; y < level - 0.1; y += tall, k ++ ) {

			const up = Math.min( level, y + tall - 0.03 ), one = k % 2 ? 0.95 : 0.5, two = k % 2 ? 0.5 : 0.95;
			if ( face[ i ].long > one * 2.4 ) plate( i, - 0.04, one, y, up, 0.04, pale );
			if ( face[ before ].long > two * 2.4 ) plate( before, face[ before ].long - two, face[ before ].long + 0.04, y, up, 0.04, pale );

		}

	}

	// (One row of slits a side: in the middle of it, or round a round tower on every third stretch.)
	const sides = corners.length > 2 ? corners.map( ( i, k ) => { const to = corners[ ( k + 1 ) % corners.length ]; let long = 0; for ( let j = i; j !== to; j = next( j ) ) long += face[ j ].long; let j = i, s = long / 2; while ( s > face[ j ].long ) { s -= face[ j ].long; j = next( j ); } return [ j, s, long ]; } ) : pts.map( ( _, i ) => [ i, face[ i ].long / 2, 9 ] ).filter( ( _, i ) => i % 3 === 0 );
	for ( const [ i, s, long ] of sides ) {

		if ( long < 2.6 ) continue;
		for ( let y = level - 2.6; y > foot + 4.6; y -= 5.2 ) {

			plate( i, s - 0.42, s + 0.42, y - 0.75, y + 0.75, 0.05, pale || 0xcfc6b2 );
			plate( i, s - 0.2, s + 0.2, y - 0.52, y + 0.52, 0.08, 0x24211f );

		}

	}

	if ( ! wall.tower ) return;
	const rise = wall.tower / 10, tiles = look.roof ?? 0x8f4c38, mid = pts.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / many, m[ 1 ] + q[ 1 ] / many ], [ 0, 0 ] );
	const eave = q => { const x = q[ 0 ] - mid[ 0 ], y = q[ 1 ] - mid[ 1 ], far = Math.hypot( x, y ) || 1; return [ q[ 0 ] + x / far * 0.62, q[ 1 ] + y / far * 0.62 ]; }, peak = V( mid, level + rise );
	for ( let i = 0; i < many; i ++ ) {

		const a = eave( pts[ i ] ), b = eave( pts[ next( i ) ] ), f = face[ i ], wide = Math.abs( ( pts[ i ][ 0 ] - mid[ 0 ] ) * f.y - ( pts[ i ][ 1 ] - mid[ 1 ] ) * f.x ) || 1, l = Math.hypot( rise, wide );
		solid.quad( V( a, level - 0.25 ), V( b, level - 0.25 ), peak, peak, [ - f.y * rise / l, wide / l, - f.x * rise / l ], tiles );
		solid.quad( V( a, level - 0.25 ), V( b, level - 0.25 ), V( pts[ next( i ) ], level - 0.25 ), V( pts[ i ], level - 0.25 ), [ 0, - 1, 0 ], 0x5a4a3c );

	}

	solid.box( mid[ 0 ], mid[ 1 ], level + rise - 0.3, level + rise + 1.5, { x: 1, y: 0 }, 0.06, 0.06, 0x3a3a38 );

}
