// What stands on the world's beaches, as each coast has it: on the Pacific Northwest's the sea-worn logs laid in rows to lean on and the
// driftwood along the high-water line; parasols and loungers where it's hot; painted huts along the back of Britain's; hooded wicker
// chairs on the Baltic's and the North Sea's; a lifeguard's chair or tower; boards and kayaks on a rack. Where the sand lies is the
// ground's own map. Plain sums: beach.js draws them.

const hash = ( a, b = 0 ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/** Which coast a spot's on: 'logs', 'sun', 'huts', 'wicker', 'towers' (California's), or 'mild' (a chair and a parasol or two). */
export function beachZone( lat, lon ) {

	if ( lat > 42 && lat < 61 && lon > - 160 && lon < - 121 ) return 'logs';
	if ( lat > 32 && lat <= 42 && lon > - 125 && lon < - 116 ) return 'towers';
	if ( lat > 49.8 && lat < 60 && lon > - 9 && lon < 1.9 ) return 'huts';
	if ( lat > 51 && lat < 60 && lon > 2.5 && lon < 25 ) return 'wicker';
	return Math.abs( lat ) < 43.9 ? 'sun' : 'mild';

}

// Each thing: how far from the water's edge its rows are (m), how far apart along and how near anything else may come, and which beaches
// (`wide`: that broad at least), how many of a stretch have it.
const ROWS = {
	logs: [
		{ kind: 'chair', out: [ 8.5 ], along: 170, room: 4, wide: 24 }, { kind: 'rack', back: 4, along: 260, room: 5, wide: 24 },
		{ kind: 'log', out: [ 13, 23, 33 ], along: 13.5, room: 4.9, wide: 24 }, { kind: 'drift', out: [ 6, 8.5 ], along: 7, room: 2.6, some: 0.75 },
		{ kind: 'towel', out: [ 17, 27 ], along: 11, room: 1.8, some: 0.35, wide: 24 }, { kind: 'brolly', out: [ 18, 28 ], along: 24, room: 2.2, some: 0.4, wide: 24 },
	],
	towers: [ { kind: 'tower', out: [ 30, 16 ], along: 260, room: 5, wide: 22, one: true }, { kind: 'brolly', out: [ 12, 18, 25, 33 ], along: 10, room: 2.4, some: 0.34 }, { kind: 'towel', out: [ 10, 15, 21, 29 ], along: 8, room: 1.8, some: 0.3 }, { kind: 'rack', back: 5, along: 420, room: 5, wide: 30 } ],
	sun: [
		{ kind: 'chair', out: [ 7.5 ], along: 190, room: 4, wide: 18 }, { kind: 'beds', out: [ 11, 15.6, 20.2, 24.8, 29.4 ], along: 4.7, room: 2.25, club: true, wide: 16 },
		{ kind: 'brolly', out: [ 9, 13.5, 19, 26 ], along: 8, room: 2.3, some: 0.4 }, { kind: 'towel', out: [ 8, 12, 17, 23 ], along: 7, room: 1.7, some: 0.3 }, { kind: 'rack', back: 4, along: 340, room: 5, wide: 20 },
	],
	huts: [ { kind: 'hut', back: 2.6, along: 2.75, room: 1.36, some: 0.62, stretch: 70, wide: 14 }, { kind: 'chair', out: [ 9 ], along: 240, room: 4, wide: 20 }, { kind: 'break', out: [ 12, 20, 29 ], along: 13, room: 2.8, some: 0.45 }, { kind: 'towel', out: [ 10, 16, 24 ], along: 10, room: 1.8, some: 0.3 }, { kind: 'rack', back: 6, along: 400, room: 5, wide: 26 } ],
	wicker: [ { kind: 'korb', out: [ 11, 16, 21, 26, 31 ], along: 5.4, room: 2, some: 0.72, stretch: 60, wide: 18 }, { kind: 'tower', out: [ 12 ], along: 320, room: 5, wide: 22, one: true }, { kind: 'towel', out: [ 9, 14 ], along: 10, room: 1.8, some: 0.25 }, { kind: 'rack', back: 5, along: 420, room: 5, wide: 26 } ],
	mild: [ { kind: 'chair', out: [ 8 ], along: 190, room: 4, wide: 20 }, { kind: 'brolly', out: [ 11, 18, 26 ], along: 12, room: 2.3, some: 0.38 }, { kind: 'towel', out: [ 9, 14, 21 ], along: 9, room: 1.8, some: 0.32 }, { kind: 'rack', back: 4, along: 400, room: 5, wide: 24 } ],
};
// Nothing's in the way of anything nearer than the larger's own room; how far round a beach is felt (m).
const REACH = 70;

/**
 * @param ground { columns, rows, spacing, west, north, kinds, kinds_names } the ground's map
 * @param zone beachZone()'s; free( e, n, room ) whether that's dry and nothing else's; half how far the square goes (m)
 * @returns [ { kind, at: [ e, n ], heading (radians from north, its front to the water), seed (0 to 1), club (which one's its colours are) } ]
 */
export function planBeach( ground, { zone = 'mild', free = () => true, half = Infinity, most = 1400, near = [ 0, 0 ] } = {} ) {

	const { columns, rows, spacing, west, north, kinds, kinds_names: names = [ 'land', 'sea', 'green', 'sand', 'lake' ] } = ground, sand = names.indexOf( 'sand' ), sea = names.indexOf( 'sea' ), lake = names.indexOf( 'lake' );
	if ( sand < 0 || ! kinds ) return [];
	// Each spot of sand's nearest water, and its nearest land that's neither: passed on from spot to spot, out to REACH.
	const size = columns * rows, water = new Int32Array( size ).fill( - 1 ), land = new Int32Array( size ).fill( - 1 ), sands = [];
	for ( let i = 0; i < size; i ++ ) if ( kinds[ i ] === sand ) sands.push( i );
	if ( ! sands.length ) return [];
	const far = ( a, b ) => Math.hypot( a % columns - b % columns, Math.floor( a / columns ) - Math.floor( b / columns ) ) * spacing;
	const spread = ( to, is ) => {

		let edge = [];
		for ( const i of sands ) {

			const x = i % columns, y = Math.floor( i / columns );
			for ( let dy = - 1; dy <= 1; dy ++ ) for ( let dx = - 1; dx <= 1; dx ++ ) { const u = x + dx, v = y + dy, j = v * columns + u; if ( u >= 0 && v >= 0 && u < columns && v < rows && is( kinds[ j ] ) && ( to[ i ] < 0 || far( i, j ) < far( i, to[ i ] ) ) ) to[ i ] = j; }
			if ( to[ i ] >= 0 ) edge.push( i );

		}
		while ( edge.length ) {

			const next = new Set();
			for ( const i of edge ) { const x = i % columns, y = Math.floor( i / columns ); for ( let dy = - 1; dy <= 1; dy ++ ) for ( let dx = - 1; dx <= 1; dx ++ ) { const u = x + dx, v = y + dy, j = v * columns + u; if ( u < 0 || v < 0 || u >= columns || v >= rows || kinds[ j ] !== sand ) continue; const d = far( j, to[ i ] ); if ( d < REACH && ( to[ j ] < 0 || d < far( j, to[ j ] ) - 1e-6 ) ) { to[ j ] = to[ i ]; next.add( j ); } } }
			edge = [ ...next ];

		}

	};
	spread( water, k => k === sea || k === lake ); spread( land, k => k !== sea && k !== lake && k !== sand );
	const eastOf = i => west + i % columns * spacing, northOf = i => north - Math.floor( i / columns ) * spacing;
	// From a spot anywhere: how far its edge is (the nearest of those its four neighbours know), and which way.
	const edgeFrom = ( to, e, n ) => {

		let best = null, least = Infinity, ue = 0, un = 0;
		const u = ( e - west ) / spacing, v = ( north - n ) / spacing;
		for ( let y = Math.floor( v ) - 1; y <= Math.floor( v ) + 2; y ++ ) for ( let x = Math.floor( u ) - 1; x <= Math.floor( u ) + 2; x ++ ) { const j = y * columns + x; if ( x < 0 || y < 0 || x >= columns || y >= rows || to[ j ] < 0 ) continue; const de = eastOf( to[ j ] ) - e, dn = northOf( to[ j ] ) - n, d = Math.hypot( de, dn ) || 1e-3; ue += de / d; un += dn / d; if ( d < least ) { least = d; best = to[ j ]; } }
		const l = Math.hypot( ue, un );
		return best === null || l < 1e-3 ? null : { far: least - spacing / 2, ue: ue / l, un: un / l };

	};
	const isSand = ( e, n ) => { const x = Math.round( ( e - west ) / spacing ), y = Math.round( ( north - n ) / spacing ); return x >= 0 && y >= 0 && x < columns && y < rows && kinds[ y * columns + x ] === sand; };
	// The spots to try, a lattice a metre and a half apart over what sand has water by it, in order along it so that rows fill evenly.
	const STEP = 1.5, fine = Math.max( 1, Math.round( spacing / STEP ) ), spots = [];
	for ( const i of sands ) {

		if ( water[ i ] < 0 ) continue;
		const e0 = eastOf( i ), n0 = northOf( i );
		if ( Math.max( Math.abs( e0 ), Math.abs( n0 ) ) > half - 10 || far( i, water[ i ] ) > 50 ) continue;
		for ( let y = 0; y < fine; y ++ ) for ( let x = 0; x < fine; x ++ ) {

			const e = e0 + ( ( x + 0.5 ) / fine - 0.5 ) * spacing, n = n0 + ( ( y + 0.5 ) / fine - 0.5 ) * spacing, w = edgeFrom( water, e, n );
			if ( ! w || w.far < 4 ) continue;
			const b = edgeFrom( land, e, n );
			spots.push( { e, n, ue: w.ue, un: w.un, out: w.far, back: b ? b.far : REACH } );

		}

	}
	spots.sort( ( a, b ) => a.e - b.e || a.n - b.n );
	const list = [], cells = new Map(), C = 6, put = one => { const k = `${ Math.floor( one.at[ 0 ] / C ) },${ Math.floor( one.at[ 1 ] / C ) }`; cells.has( k ) ? cells.get( k ).push( one ) : cells.set( k, [ one ] ); list.push( one ); };
	const clash = ( e, n, room ) => { const r = Math.ceil( ( room + 5 ) / C ), x = Math.floor( e / C ), y = Math.floor( n / C ); for ( let b = y - r; b <= y + r; b ++ ) for ( let a = x - r; a <= x + r; a ++ ) for ( const one of cells.get( `${ a },${ b }` ) ?? [] ) if ( Math.hypot( one.at[ 0 ] - e, one.at[ 1 ] - n ) < room + one.room ) return true; return false; };
	for ( const [ sort, row ] of ROWS[ zone ].entries() ) {

		const mine = new Map(), tol = STEP * 0.55, W = row.along, like = ( e, n, line ) => { const x = Math.floor( e / W ), y = Math.floor( n / W ); for ( let b = y - 1; b <= y + 1; b ++ ) for ( let a = x - 1; a <= x + 1; a ++ ) for ( const m of mine.get( `${ a },${ b }` ) ?? [] ) if ( Math.hypot( m[ 0 ] - e, m[ 1 ] - n ) < ( m[ 2 ] === line || row.one ? W : Math.min( W, row.room * 2 ) ) * 0.985 ) return true; return false; };
		for ( const line of row.back ? [ row.back ] : row.out ) for ( const s of spots ) {

			const { e, n, ue, un, out, back } = s;
			if ( Math.abs( ( row.back ? back : out ) - line ) > tol || ( row.wide && out + back < row.wide ) || back < ( row.back ? 1.5 : 2.2 ) || row.back && out < 9 ) continue;
			// (A stretch of it has these or it hasn't; a club's are all one colour.)
			const long = row.stretch ?? ( row.club ? 46 : 0 ), patch = long ? hash( Math.floor( ( e + un * 7 ) / long ) * 3.1 + sort, Math.floor( ( n - ue * 7 ) / long ) * 1.7 ) : hash( e * 1.3 + sort, n * 0.7 );
			if ( row.club ? patch > 0.5 : patch > ( row.some ?? 1 ) ) continue;
			if ( like( e, n, line ) ) continue;
			if ( ! isSand( e - ue * 1.5, n - un * 1.5 ) || clash( e, n, row.room ) || ! free( e, n, row.room ) ) continue;
			const turn = row.kind === 'drift' ? ( hash( e, n ) - 0.5 ) * 1.5 : row.kind === 'towel' || row.kind === 'korb' ? ( hash( e, n ) - 0.5 ) * 0.7 : row.kind === 'log' ? ( hash( e, n ) - 0.5 ) * 0.12 : 0;
			const k = `${ Math.floor( e / W ) },${ Math.floor( n / W ) }`; mine.has( k ) ? mine.get( k ).push( [ e, n, line ] ) : mine.set( k, [ [ e, n, line ] ] );
			put( { kind: row.kind, at: [ Math.round( e * 100 ) / 100, Math.round( n * 100 ) / 100 ], heading: Math.atan2( ue, un ) + turn, seed: hash( e + 0.3, n + sort ), club: Math.floor( patch * 97 ), room: row.room } );

		}

	}
	if ( list.length > most ) { const off = one => Math.hypot( one.at[ 0 ] - near[ 0 ], one.at[ 1 ] - near[ 1 ] ); list.sort( ( a, b ) => off( a ) - off( b ) ).length = most; }
	return list;

}
