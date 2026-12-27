// The electricity round a place, wherever the world map has it: wind turbines, the tall pylons and the wires hung between them, and
// solar farms. Which is where and how big; power.js draws them. Plain sums.

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const metres = said => { const v = parseFloat( said ); return Number.isFinite( v ) && v > 0 ? /ft|'/.test( said ) ? v * 0.3048 : v : null; };
const hash = ( x, y ) => { let h = Math.imul( Math.round( x * 10 ), 73856093 ) ^ Math.imul( Math.round( y * 10 ), 19349663 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const clamp = ( v, low, high ) => Math.max( low, Math.min( high, v ) );
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const isSolar = tags => /solar/.test( `${ tags[ 'generator:source' ] ?? '' } ${ tags[ 'plant:source' ] ?? '' } ${ tags[ 'generator:method' ] ?? '' }` ) && ! /roof|indoor/.test( tags.location ?? '' ) && tags.building === undefined;

/** A wind turbine's hub height and rotor's width (m): as the map has them, or what one of its power is like. */
export function turbineSize( p, pick = 0 ) {

	const tags = tagsOf( p ), out = /([\d.]+)\s*(k|M)W/i.exec( tags[ 'generator:output:electricity' ] ?? '' ), power = out ? parseFloat( out[ 1 ] ) / ( out[ 2 ].toLowerCase() === 'k' ? 1000 : 1 ) : 2 + pick % 3 * 0.4;
	const wide = clamp( metres( tags[ 'rotor:diameter' ] ?? '' ) ?? 56 * Math.sqrt( power ), 8, 240 ), whole = Number.isFinite( p.height ) ? p.height : metres( tags.height ?? '' );
	// (Its height is sometimes its hub's, sometimes to the tip of a blade.)
	const hub = metres( tags[ 'height:hub' ] ?? '' ) ?? ( whole ? whole > wide * 1.15 ? whole - wide / 2 : whole : wide * ( power < 1 ? 1 : 0.92 ) );
	return [ clamp( hub, wide / 2 + 6, 170 ), wide ];

}

// How tall a line's pylons are, by what it carries (V).
const tall = tags => { const v = Math.max( 0, ...String( tags.voltage ?? '' ).split( ';' ).map( Number ).filter( Number.isFinite ) ); return v >= 300000 ? 50 : v >= 200000 ? 42 : v >= 100000 ? 34 : v ? 27 : 36; };
const MOST = 5000, ROW = 7, TABLE = 10.6;

/**
 * @param things the map's infrastructure: [ kind of shape, ring, line or spot (m), properties ], pylons from past the square too
 * @param half the square's half side (m); south whether it's south of the equator (its panels face north)
 * @param free( x, y ) whether nothing else has the spot
 * @return null where there's none, or { turbines: [ [ e, n, hub, rotor, pick ] ], pylons: [ [ e, n, height, turn ] ], spans: [ [ pylon, pylon ] ] (each as in pylons, whichever square it's in), panels: [ [ e, n, turn ] ] } (m; turns in rad, clockwise from north: a pylon's the way its line runs)
 */
export function planPower( things, { half, south = false, free = () => true } ) {

	const here = ( x, y ) => x >= - half && x < half && y >= - half && y < half, turbines = [], pylons = [], spans = [], panels = [];
	const spots = [], lines = new Map(), farms = [];
	for ( const [ type, shape, p ] of things ?? [] ) {

		if ( p.subtype !== 'power' ) continue;
		if ( type === 1 && p.class === 'power_tower' ) spots.push( { x: shape[ 0 ], y: shape[ 1 ], p, ways: [] } );
		else if ( type === 2 && p.class === 'power_line' ) { const key = p.id ?? `${ shape[ 0 ] }`; if ( lines.has( key ) ) lines.get( key ).pieces.push( [ ...shape ] ); else lines.set( key, { p, pieces: [ [ ...shape ] ] } ); }
		else if ( type === 1 && p.class === 'generator' ) {

			const [ x, y ] = shape, tags = tagsOf( p ), pick = hash( x, y );
			if ( ! /wind/.test( `${ tags[ 'generator:source' ] ?? '' }${ tags[ 'generator:method' ] ?? '' }` ) || tags[ 'generator:type' ] === 'vertical_axis' || /roof/.test( tags.location ?? '' ) || ! here( x, y ) || ! free( x, y ) || turbines.some( t => Math.hypot( t[ 0 ] - x, t[ 1 ] - y ) < 20 ) ) continue;
			turbines.push( [ x, y, ...turbineSize( p, pick ), pick ] );

		} else if ( type === 3 && ( p.class === 'generator' || p.class === 'plant' ) && isSolar( tagsOf( p ) ) && area2( shape ) > 200 ) farms.push( { ring: shape, plant: p.class === 'plant' } );

	}

	// The wires: each line's pylons in the order it passes them. (Cut at a tile's edge, its pieces are joined again.)
	const cells = new Map(), CELL = 100, key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`;
	for ( const s of spots ) { const k = key( s.x, s.y ); if ( cells.has( k ) ) cells.get( k ).push( s ); else cells.set( k, [ s ] ); }
	const wired = new Set();
	for ( const { p, pieces } of lines.values() ) {

		const joined = [ pieces.shift() ], meet = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 2;
		while ( pieces.length ) {

			const line = joined.at( - 1 ), i = pieces.findIndex( q => [ q[ 0 ], q.at( - 1 ) ].some( e => meet( e, line[ 0 ] ) || meet( e, line.at( - 1 ) ) ) );
			if ( i < 0 ) { joined.push( pieces.shift() ); continue; }
			let [ q ] = pieces.splice( i, 1 );
			if ( meet( q[ 0 ], line[ 0 ] ) || meet( q.at( - 1 ), line[ 0 ] ) ) { if ( meet( q[ 0 ], line[ 0 ] ) ) q = q.reverse(); line.unshift( ...q ); } else { if ( meet( q.at( - 1 ), line.at( - 1 ) ) ) q = q.reverse(); line.push( ...q ); }

		}

		const high = tall( tagsOf( p ) );
		for ( const line of joined ) {

			let last = null;
			for ( let i = 0; i < line.length; i ++ ) {

				// (The pylons by this piece of it, in order.)
				const a = line[ i ], b = line[ i + 1 ] ?? a, l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), by = new Set();
				for ( let d = 0; d <= l; d += 60 ) { const x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * ( l ? d / l : 0 ), y = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( l ? d / l : 0 ); for ( let u = - 1; u <= 1; u ++ ) for ( let v = - 1; v <= 1; v ++ ) for ( const s of cells.get( key( x + u * CELL, y + v * CELL ) ) ?? [] ) by.add( s ); }
				const along = [];
				for ( const s of by ) { const t = l ? clamp( ( ( s.x - a[ 0 ] ) * ( b[ 0 ] - a[ 0 ] ) + ( s.y - a[ 1 ] ) * ( b[ 1 ] - a[ 1 ] ) ) / l / l, 0, 1 ) : 0; if ( Math.hypot( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t - s.x, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t - s.y ) < 5 ) along.push( [ t, s ] ); }
				for ( const [ , s ] of along.sort( ( q, r ) => q[ 0 ] - r[ 0 ] ) ) {

					if ( s === last ) continue;
					s.high = Math.max( s.high ?? 0, high );
					const long = last && Math.hypot( s.x - last.x, s.y - last.y );
					if ( last && long > 25 && long < 900 ) {

						const way = [ ( s.x - last.x ) / long, ( s.y - last.y ) / long ], id = [ `${ s.x },${ s.y }`, `${ last.x },${ last.y }` ].sort().join( ' ' );
						s.ways.push( way ); last.ways.push( way );
						// (Two circuits mapped as two lines on the same pylons: hung once.)
						if ( ! wired.has( id ) ) { wired.add( id ); spans.push( [ last, s ] ); }

					}

					last = s;

				}

			}

		}

	}

	for ( const s of spots ) {

		// The way its line runs through it: half way between how it comes and how it goes.
		let e = 0, n = 0;
		for ( const [ x, y ] of s.ways ) { const side = e * x + n * y < 0 ? - 1 : 1; e += x * side; n += y * side; }
		const tags = tagsOf( s.p ), said = Number.isFinite( s.p.height ) ? s.p.height : metres( tags.height ?? '' );
		s.record = [ s.x, s.y, clamp( said ?? s.high ?? 34, 14, 120 ), s.ways.length ? Math.atan2( e, n ) : 0 ];
		if ( here( s.x, s.y ) && free( s.x, s.y ) ) pylons.push( s.record );

	}

	const hung = spans.filter( ( [ a, b ] ) => here( ( a.x + b.x ) / 2, ( a.y + b.y ) / 2 ) ).map( ( [ a, b ] ) => [ a.record, b.record ] );
	// The solar farms: rows running east and west, a table of panels after another. (A farm's whole ground only where its rows aren't mapped.)
	const blocks = farms.filter( f => ! f.plant || ! farms.some( g => ! g.plant && inside( f.ring, ...g.ring[ 0 ] ) ) );
	for ( const { ring } of blocks ) {

		const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), x0 = Math.max( - half, Math.min( ...xs ) ), x1 = Math.min( half, Math.max( ...xs ) ), y0 = Math.max( - half, Math.min( ...ys ) ), y1 = Math.min( half, Math.max( ...ys ) );
		// (Rows by the map's own metres, not the block's: the next block's, and the next tile's half, go on in line.)
		for ( let y = Math.ceil( y0 / ROW ) * ROW; y < y1 && panels.length < MOST; y += ROW ) for ( let x = Math.ceil( x0 / TABLE ) * TABLE; x < x1; x += TABLE ) {

			if ( ! here( x, y ) || Math.round( x / TABLE ) % 12 === 0 || ! inside( ring, x - TABLE * 0.45, y ) || ! inside( ring, x + TABLE * 0.45, y ) || ! free( x, y ) ) continue;
			panels.push( [ x, y, south ? 0 : Math.PI ] );

		}

	}

	return turbines.length + pylons.length + hung.length + panels.length ? { turbines, pylons, spans: hung, panels } : null;

}

/** ( east, north ) => whether a place's solar panels, or the foot of a turbine or a pylon, are there (so nothing grows through them), or null with none. */
export function powerTest( power ) {

	if ( ! power ) return null;
	const cells = new Map(), SIZE = 40, add = ( x, y, wide, deep ) => { const k = `${ Math.floor( x / SIZE ) },${ Math.floor( y / SIZE ) }`, one = [ x, y, wide, deep ]; if ( cells.has( k ) ) cells.get( k ).push( one ); else cells.set( k, [ one ] ); };
	for ( let i = 0; i + 1 < ( power.panels?.length ?? 0 ); i += 2 ) add( power.panels[ i ] / 10, power.panels[ i + 1 ] / 10, 6.5, 4 );
	for ( const [ x, y ] of power.turbines ?? [] ) add( x / 10, y / 10, 6, 6 );
	for ( const [ x, y ] of power.pylons ?? [] ) add( x / 10, y / 10, 6, 6 );
	return ( e, n ) => {

		const cx = Math.floor( e / SIZE ), cy = Math.floor( n / SIZE );
		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const [ x, y, wide, deep ] of cells.get( `${ cx + a },${ cy + b }` ) ?? [] ) if ( Math.abs( e - x ) < wide && Math.abs( n - y ) < deep ) return true;
		return false;

	};

}
