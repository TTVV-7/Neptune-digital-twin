// Where a raised road joins a wider one. The map joins the two at the wider one's middle line, and their heights
// (decks.js) agree there; but it's met at its edge, up to 10 m sooner, and by then a slip road that climbs or falls
// had left it by a step of half a metre and more. So the one that joins is laid as high as the other's surface for as
// long as any of it lies on it, and eases back to its own height after.
// Plain JS, so it's tested in node (scripts/test-city-deck-mouths.mjs).

const LEAST = 0.08;	// m: a step no smaller is seen or felt
const MOST = 2.2;	// m: any bigger, and one passes over the other
const EASE = 26;	// m along for every metre up or down: 1 in 17 at the steepest
const APART_BY = 0.5;	// m up or down between two that run side by side: any more, and there's a wall between them
const APART = 6;	// m between the points put in

/**
 * @param roads the city's (place.js), changed as they are: [ line (dm), width, class, heights (dm) or null, piers, ramp, bored, highway ]
 * @param ground( x, y ) the height of a street on the ground there
 * @param half how far out the place goes (m): past it nothing's known to join
 * @param split( road, line ) puts in a new road along the rest of one on the ground, whose first part is raised to meet a deck
 * @param follow( from, line ) what's known by how a road's line began (its lanes) goes by `line` now too
 * @param still roads left as they are
 * @returns how many were changed
 */
export function levelMouths( roads, { ground, half = Infinity, split, follow, still = new Set() } ) {

	const near = besideOf( roads );
	const read = id => { const [ line, , , heights ] = roads[ id ], out = []; for ( let i = 0; i < line.length; i += 2 ) out.push( [ line[ i ] / 10, line[ i + 1 ] / 10, heights ? heights[ i / 2 ] / 10 : null ] ); return out; };
	// (The widest first: what joins one that has been moved comes to where it is now.)
	const order = roads.map( ( _, id ) => id ).filter( id => roads[ id ][ 2 ] !== 'path' && ! roads[ id ][ 6 ] && roads[ id ][ 0 ].length >= 4 && ! still.has( id ) ).sort( ( a, b ) => roads[ b ][ 1 ] - roads[ a ][ 1 ] || a - b );
	let changed = 0;
	for ( const id of order ) for ( const back of [ false, true ] ) {

		const [ , width, , heights ] = roads[ id ], points = read( id );
		if ( back ) points.reverse();
		const [ x0, y0 ] = points[ 0 ];
		if ( Math.abs( x0 ) > half - 2 || Math.abs( y0 ) > half - 2 ) continue;
		// What it joins: a wider one that goes by there, or one as wide it runs into the side of.
		const way = [ points[ 1 ][ 0 ] - x0, points[ 1 ][ 1 ] - y0 ], long = Math.hypot( ...way ) || 1;
		const joined = near( x0, y0 ).filter( s => s.road !== id && s.far < 0.6 && ( s.width > width + 0.4 || s.width > width - 0.4 && s.through && Math.abs( way[ 0 ] * s.ux + way[ 1 ] * s.uy ) / long < 0.85 ) );
		if ( ! joined.length || ! heights && ! joined.some( s => roads[ s.road ][ 3 ] ) ) continue;
		const broad = Math.min( ...joined.map( s => s.width ) ) - 0.4, others = new Set( joined.map( s => s.road ) );
		// (A slip road the map has in short pieces: as many of them as it may lie along the other.)
		const pieces = [ { id, back, from: 0 } ];
		if ( heights ) while ( lengthOf( points ) < 340 ) {

			const [ x, y ] = points[ points.length - 1 ], [ px, py ] = points[ points.length - 2 ], gone = Math.hypot( x - px, y - py ) || 1;
			const on = near( x, y ).filter( s => s.far < 0.3 && ! s.through && ! others.has( s.road ) && ! pieces.some( p => p.id === s.road ) );
			const next = on.length === 1 && ! still.has( on[ 0 ].road ) && roads[ on[ 0 ].road ][ 3 ] && Math.abs( on[ 0 ].width - width ) < 2.5 ? on[ 0 ].road : null;
			if ( next === null ) break;
			const more = read( next ), turned = Math.hypot( more[ 0 ][ 0 ] - x, more[ 0 ][ 1 ] - y ) > 0.5;
			if ( turned ) more.reverse();
			if ( Math.hypot( more[ 0 ][ 0 ] - x, more[ 0 ][ 1 ] - y ) > 0.5 || ( ( more[ 1 ][ 0 ] - x ) * ( x - px ) + ( more[ 1 ][ 1 ] - y ) * ( y - py ) ) / gone / ( Math.hypot( more[ 1 ][ 0 ] - x, more[ 1 ][ 1 ] - y ) || 1 ) < 0.8 ) break;
			pieces.push( { id: next, back: turned, from: points.length - 1 } );
			points.push( ...more.slice( 1 ) );

		}

		const mine = new Set( pieces.map( p => p.id ) );
		const over = s => { const h = roads[ s.road ][ 3 ]; return h ? ( h[ s.i ] + ( h[ s.i + 1 ] - h[ s.i ] ) * s.t ) / 10 : ground( s.x, s.y ); };
		const at = d => { const p = spotAt( points, d ); return { ...p, h: p.h ?? ground( p.x, p.y ) }; };
		// (Its height there and theirs, while any of it's on them.)
		const total = lengthOf( points ), level = [];
		let edge = - 1, last = points[ 0 ][ 2 ] ?? ground( x0, y0 );
		for ( const p of spotsOf( points, 1, Math.min( total, 300 ) ) ) {

			let best = null;
			for ( const s of near( p.x, p.y ) ) {

				if ( mine.has( s.road ) || s.width < broad || s.past ) continue;
				// (Its corner nearest to them, not just its middle.)
				if ( s.far >= s.width / 2 + width / 2 * Math.abs( p.ux * s.ux + p.uy * s.uy ) ) continue;
				if ( ( ! best || s.far < best.far ) && Math.abs( over( s ) - last ) < ( p.d ? 0.25 : heights ? 1 : MOST ) ) best = s;

			}

			// (Beside them by now, not on them: it leaves them where it climbs or falls away by itself.)
			if ( ! best || best.far > best.width / 2 && Math.abs( over( best ) - at( p.d ).h ) > APART_BY ) break;
			edge = p.d;
			last = over( best );
			level.push( [ p.d, last ] );

		}

		// (Never off them: it runs along inside the other.)
		if ( edge < 0.5 || edge >= total - 1 || edge > 295 ) continue;
		const step = last - at( edge ).h;
		if ( Math.abs( step ) < ( heights ? LEAST : LEAST * 2 ) || Math.abs( step ) > MOST ) continue;
		// (All of it if it's short: but its other end stays where it is.)
		const run = Math.min( total - edge, Math.max( 10, Math.abs( step ) * EASE ) ), end = edge + run;
		const goesOn = total - end > 12;
		if ( ! heights && goesOn && ! split ) continue;
		const marks = level.filter( ( [ d ], i ) => i === level.length - 1 || d % 4 === 0 ).map( ( [ d ] ) => d );
		for ( let d = edge + APART / 2; d < end - 1; d += APART ) marks.push( d );
		marks.push( end );
		// (With the line's own points between them.)
		let gone = 0;
		const all = points.map( ( p, i ) => ( { d: i ? gone += Math.hypot( p[ 0 ] - points[ i - 1 ][ 0 ], p[ 1 ] - points[ i - 1 ][ 1 ] ) : 0, own: i, x: p[ 0 ], y: p[ 1 ] } ) );
		for ( const d of marks ) if ( ! all.some( o => Math.abs( o.d - d ) < 0.8 ) ) { const { x, y } = at( d ); all.push( { d, x, y } ); }
		all.sort( ( a, b ) => a.d - b.d );
		for ( const p of all ) {

			p.h = at( p.d ).h;
			if ( p.d <= edge ) { const i = Math.min( level.length - 1, Math.floor( p.d ) ), j = Math.min( level.length - 1, i + 1 ); p.h = level[ i ][ 1 ] + ( level[ j ][ 1 ] - level[ i ][ 1 ] ) * ( p.d - i ); } else if ( p.d < end ) { const t = ( p.d - edge ) / run; p.h += step * ( 1 - t * t * ( 3 - 2 * t ) ); }

		}

		const put = list => list.flatMap( ( { x, y } ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
		for ( const [ k, piece ] of pieces.entries() ) {

			const a = all.findIndex( p => p.own === piece.from ), b = k + 1 < pieces.length ? all.findIndex( p => p.own === pieces[ k + 1 ].from ) : all.length - 1, road = roads[ piece.id ];
			let list = all.slice( a, b + 1 ), rest = null;
			// (One on the ground is raised only as far as it has to be, and goes on along the ground from there.)
			if ( ! heights && goesOn ) { const cut = list.findIndex( p => p.d > end - 0.9 ); rest = list.slice( cut ); list = list.slice( 0, cut + 1 ); }
			if ( piece.back ) { list.reverse(); rest?.reverse(); }
			const from = road[ 0 ], line = put( list );
			if ( rest ) { split( piece.id, put( rest ) ); follow?.( from, put( rest ) ); }
			follow?.( from, line );
			road[ 0 ] = line;
			road[ 3 ] = list.map( p => Math.round( p.h * 10 ) );
			if ( ! heights ) { road[ 4 ] = 0; road[ 5 ] = 1; }

		}

		// (Moved, or cut in two: where everything is by now.)
		near.again( pieces.map( p => p.id ) );
		changed ++;
		if ( ! heights && goesOn ) break;

	}

	return changed;

}

/**
 * Where a raised road comes down to a street on the ground, it ends at that street's height: a ready-made city's, whose
 * ground has been evened out since its bridges were made.
 * @returns how many ends were changed
 */
export function levelEnds( roads, { ground, follow, still = new Set() } ) {

	const key = ( line, i ) => `${ line[ i ] },${ line[ i + 1 ] }`, streets = new Set(), decks = new Map();
	for ( const [ line, , kind, heights, , , bored ] of roads ) if ( kind !== 'path' && ! bored ) for ( const i of [ 0, line.length - 2 ] ) if ( heights ) decks.set( key( line, i ), ( decks.get( key( line, i ) ) ?? 0 ) + 1 ); else streets.add( key( line, i ) );
	let changed = 0;
	for ( const [ id, road ] of roads.entries() ) for ( const back of [ false, true ] ) {

		const [ line, , kind, heights, , , bored ] = road, end = back ? line.length - 2 : 0, k = key( line, end );
		if ( ! heights || kind === 'path' || bored || still.has( id ) || ! streets.has( k ) || decks.get( k ) > 1 ) continue;
		const step = ground( line[ end ] / 10, line[ end + 1 ] / 10 ) - heights[ end / 2 ] / 10;
		if ( Math.abs( step ) < 0.12 || Math.abs( step ) > MOST ) continue;
		let points = heights.map( ( h, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10, h / 10 ] );
		if ( back ) points.reverse();
		const total = lengthOf( points ), run = Math.min( total, Math.max( 10, Math.abs( step ) * EASE ) ), all = [];
		let gone = 0;
		points.forEach( ( p, i ) => { gone += i ? Math.hypot( p[ 0 ] - points[ i - 1 ][ 0 ], p[ 1 ] - points[ i - 1 ][ 1 ] ) : 0; all.push( [ gone, ...p ] ); } );
		for ( let d = APART; d < run + APART; d += APART ) { const m = Math.min( d, run ); if ( ! all.some( p => Math.abs( p[ 0 ] - m ) < 1.5 ) ) { const p = spotAt( points, m ); all.push( [ m, p.x, p.y, p.h ] ); } }
		all.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		points = all.map( ( [ d, x, y, h ] ) => { const t = Math.min( 1, d / run ); return [ x, y, h + step * ( 1 - t * t * ( 3 - 2 * t ) ) ]; } );
		if ( back ) points.reverse();
		const was = line, now = points.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
		follow?.( was, now );
		road[ 0 ] = now;
		road[ 3 ] = points.map( p => Math.round( p[ 2 ] * 10 ) );
		changed ++;

	}

	return changed;

}

/**
 * Where raised streets cross (a quay and a bridge, all of it on arches): each is level as far as the others are wide. They agree in the middle
 * only, so one that climbed to it ran into the side of the other, half a metre and more under its top.
 * @returns how many ends were changed
 */
export function levelJoints( roads, { half = Infinity, follow, still = new Set() } ) {

	const joints = new Map();
	for ( const [ id, [ line, width, kind, heights, , , bored ] ] of roads.entries() ) if ( kind !== 'path' && ! bored ) for ( let i = 0; i < line.length; i += 2 ) {

		// (Which ways it goes from there.)
		const k = `${ line[ i ] },${ line[ i + 1 ] }`, end = i === 0 || i === line.length - 2;
		if ( ! heights && ! end ) continue;
		if ( ! joints.has( k ) ) joints.set( k, [] );
		for ( const j of [ i - 2, i + 2 ] ) if ( j >= 0 && j < line.length ) { const x = line[ j ] - line[ i ], y = line[ j + 1 ] - line[ i + 1 ], long = Math.hypot( x, y ) || 1; joints.get( k ).push( { id, end, back: j < i, width, raised: !! heights, ux: x / long, uy: y / long } ); }

	}

	let changed = 0;
	for ( const [ k, arms ] of joints ) {

		if ( arms.length < 3 || arms.filter( a => a.raised ).length < 2 ) continue;
		const [ jx, jy ] = k.split( ',' ).map( v => v / 10 );
		if ( Math.abs( jx ) > half - 2 || Math.abs( jy ) > half - 2 ) continue;
		for ( const arm of arms ) {

			if ( ! arm.end || ! arm.raised || still.has( arm.id ) ) continue;
			let flat = 0;
			for ( const o of arms ) {

				const cos = Math.abs( o.ux * arm.ux + o.uy * arm.uy );
				if ( o.id !== arm.id && o.raised && cos < 0.85 ) flat = Math.max( flat, ( o.width / 2 + arm.width / 2 * cos ) / Math.sqrt( 1 - cos * cos ) );

			}

			const road = roads[ arm.id ];
			let points = road[ 3 ].map( ( h, i ) => [ road[ 0 ][ i * 2 ] / 10, road[ 0 ][ i * 2 + 1 ] / 10, h / 10 ] );
			if ( arm.back ) points.reverse();
			const total = lengthOf( points ), top = points[ 0 ][ 2 ];
			flat = Math.min( flat, 14 );
			if ( ! flat || total < flat + 6 ) continue;
			const step = top - spotAt( points, flat ).h;
			if ( Math.abs( step ) < 0.25 || Math.abs( step ) > MOST ) continue;
			const run = Math.min( total - flat, Math.max( 10, Math.abs( step ) * EASE ) ), all = [];
			let gone = 0;
			points.forEach( ( p, i ) => { gone += i ? Math.hypot( p[ 0 ] - points[ i - 1 ][ 0 ], p[ 1 ] - points[ i - 1 ][ 1 ] ) : 0; all.push( [ gone, ...p ] ); } );
			for ( let d = flat; d < flat + run + APART; d += APART ) { const m = Math.min( d, flat + run ); if ( ! all.some( p => Math.abs( p[ 0 ] - m ) < 0.8 ) ) { const p = spotAt( points, m ); all.push( [ m, p.x, p.y, p.h ] ); } }
			all.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
			points = all.map( ( [ d, x, y, h ] ) => { const t = Math.min( 1, Math.max( 0, ( d - flat ) / run ) ); return [ x, y, d <= flat ? top : h + step * ( 1 - t * t * ( 3 - 2 * t ) ) ]; } );
			if ( arm.back ) points.reverse();
			const was = road[ 0 ], now = points.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
			follow?.( was, now );
			road[ 0 ] = now;
			road[ 3 ] = points.map( p => Math.round( p[ 2 ] * 10 ) );
			changed ++;

		}

	}

	return changed;

}

function spotAt( points, d ) {

	for ( let i = 1; i < points.length; i ++ ) {

		const a = points[ i - 1 ], b = points[ i ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( d > long && i < points.length - 1 ) { d -= long; continue; }
		const t = Math.min( 1, d / ( long || 1 ) );
		return { x: a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, y: a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, h: a[ 2 ] === null || b[ 2 ] === null ? null : a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t };

	}

}

const lengthOf = points => { let sum = 0; for ( let i = 1; i < points.length; i ++ ) sum += Math.hypot( points[ i ][ 0 ] - points[ i - 1 ][ 0 ], points[ i ][ 1 ] - points[ i - 1 ][ 1 ] ); return sum; };

// A spot every `step` m along a line, up to `most`: { d, x, y, ux, uy }.
function spotsOf( points, step, most ) {

	const out = [];
	let from = 0;
	for ( let i = 1; i < points.length && from <= most; i ++ ) {

		const [ ax, ay ] = points[ i - 1 ], [ bx, by ] = points[ i ], long = Math.hypot( bx - ax, by - ay );
		if ( long < 0.01 ) continue;
		for ( let d = Math.ceil( from / step ) * step; d < from + long && d <= most; d += step ) out.push( { d, x: ax + ( bx - ax ) * ( d - from ) / long, y: ay + ( by - ay ) * ( d - from ) / long, ux: ( bx - ax ) / long, uy: ( by - ay ) / long } );
		from += long;

	}

	return out;

}

// near( x, y ) => the stretches of road within 20 m or so: { road, width, i: its point before, t: how far on to the next, x, y: the spot on its
// middle line, far: how far off that is, ux, uy, through: the road goes on both ways from there, past: beyond the end of it }.
function besideOf( roads ) {

	const S = 40, REACH = 20, cells = new Map();
	const put = road => {

		const [ line, width, kind, , , , bored ] = roads[ road ];
		if ( kind === 'path' || bored ) return;
		for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, bx = line[ i + 2 ] / 10, by = line[ i + 3 ] / 10, long = Math.hypot( bx - ax, by - ay );
			if ( long < 0.01 ) continue;
			const s = { road, width, i: i / 2, ax, ay, long, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, first: i === 0, last: i + 4 >= line.length }, n = Math.ceil( long / S ), seen = new Set();
			for ( let k = 0; k <= n; k ++ ) {

				const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n;
				for ( let cx = Math.floor( ( x - REACH - S / 2 ) / S ); cx <= Math.floor( ( x + REACH + S / 2 ) / S ); cx ++ ) for ( let cy = Math.floor( ( y - REACH - S / 2 ) / S ); cy <= Math.floor( ( y + REACH + S / 2 ) / S ); cy ++ ) {

					const key = cx * 65536 + cy;
					if ( seen.has( key ) ) continue;
					seen.add( key );
					const list = cells.get( key );
					if ( list ) list.push( s ); else cells.set( key, [ s ] );

				}

			}

		}

	};
	for ( let road = 0; road < roads.length; road ++ ) put( road );
	const near = ( x, y ) => ( cells.get( Math.floor( x / S ) * 65536 + Math.floor( y / S ) ) ?? [] ).map( s => {

		const along = ( x - s.ax ) * s.ux + ( y - s.ay ) * s.uy, d = Math.max( 0, Math.min( s.long, along ) ), px = s.ax + s.ux * d, py = s.ay + s.uy * d;
		return { ...s, t: d / s.long, x: px, y: py, far: Math.hypot( px - x, py - y ), through: ! ( s.first && d < 1 || s.last && d > s.long - 1 ), past: s.first && along < - 0.5 || s.last && along > s.long + 0.5 };

	} );
	// (The roads whose lines have been changed since, and any new ones.)
	let count = roads.length;
	near.again = ids => {

		const old = new Set( ids );
		for ( const [ key, list ] of cells ) if ( list.some( s => old.has( s.road ) ) ) cells.set( key, list.filter( s => ! old.has( s.road ) ) );
		for ( const id of ids ) put( id );
		for ( ; count < roads.length; count ++ ) put( count );

	};
	return near;

}
