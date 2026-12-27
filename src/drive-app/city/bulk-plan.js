// Docks and yards for what's shipped loose (coal, iron ore, salt, gravel ...), wherever the world map has one: long heaps in rows with
// the machines that pile them up between, a loader on the quay with a ship under it, and the conveyors over the ground. bulk.js draws
// them. The map says which ground it is, and where the conveyors go; the heaps are laid out from the ground's shape. Plain sums, tested
// in node (scripts/test-city-bulk.mjs).
import { isContainerDock, quaysOf } from './docks-plan.js';

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const hash = text => { let h = 2166136261; for ( const c of String( text ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };

// What's in the heaps, by the words for it in the map's own languages.
const STUFF = [
	[ 'coal', /\bcoals?\b|kohle|charbon|carb[oó]n\b|carv[aã]o|carbone\b|węgl|уголь|угольн|煤|石炭|kolen|petcoke/i ],
	[ 'iron', /iron|\bore\b|\berz|\bminerai|min[ée]rio|hierro|ferro\b|铁矿|矿石|BHP|Fortescue|Rio Tinto|\bVale\b/i ],
	[ 'salt', /\bsalt\b|\bsalz\b|\bsal\b|\bsel\b|salines?|salinas?/i ], [ 'sulphur', /sul(ph|f)ur|azufre|soufre|schwefel/i ], [ 'bauxite', /bauxit|alumina/i ],
	[ 'stone', /gravel|aggregate|\bsand\b|kies|limestone|gypsum|granulat|áridos|stone/i ],
];
// (Kept under a roof, never in heaps outside.)
const INDOORS = /grain|cereal|soy|soja|sugar|az[uú]car|a[cç][uú]car|sucre|potash|fertili[sz]er|flour|rice\b|wheat|\bmalt|getreide|silo\b|cement/i;

/** What's heaped on a piece of the map's ground: 'coal', 'iron' ... 'mixed'; 'indoors' if it's a dock whose loose goods are kept in sheds; null if it isn't one. */
export function heapedOn( p ) {

	if ( ! /^(industrial|port)$/.test( p.class ) || isContainerDock( p ) ) return null;
	const tags = tagsOf( p ), said = `${ p[ '@name' ] ?? '' } ${ tags.name ?? '' } ${ tags[ 'name:en' ] ?? '' } ${ tags.resource ?? '' } ${ tags.product ?? '' } ${ tags.operator ?? '' } ${ tags.content ?? '' } ${ tags.industrial ?? '' }`;
	const named = STUFF.find( ( [ , words ] ) => words.test( said ) )?.[ 0 ], loose = /dry_bulk|\bbulk\b/.test( String( tags.cargo ?? '' ).replace( /(liquid|break)_bulk/g, '' ) );
	const works = /power|plant|kraftwerk|centrale|factory|station\b/i.test( `${ p[ '@name' ] ?? '' } ${ tags.industrial ?? '' }` );
	if ( tags.industrial === 'stockpile' ) return named ?? 'mixed';
	if ( works ) return null;
	if ( ! ( loose && /^(port|storage|coal|terminal|stockpile)$/.test( tags.industrial ?? '' ) ) && ! ( named && /terminal|\bport\b|dock|wharf|quay|kai\b|muelle|porto?\b|stockyard|stockpile|码头/i.test( `${ p[ '@name' ] ?? '' } ${ tags.industrial ?? '' }` ) ) && ! ( tags.industrial === 'coal' && /coal service|terminal|yard/i.test( said ) ) ) return null;
	return INDOORS.test( said ) && ! named ? 'indoors' : named ?? 'mixed';

}

/** The docks and yards in a square: [ { key, pieces: rings (m), stuff, quay: whether ships come to it } ]. */
export function bulkGrounds( uses ) {

	const whole = new Map();
	for ( const [ type, ring, p ] of uses ?? [] ) {

		if ( type !== 3 || ring.length < 3 ) continue;
		const stuff = heapedOn( p );
		if ( ! stuff ) continue;
		const key = p.id ?? `${ ring[ 0 ] }`, one = whole.get( key );
		if ( one ) one.pieces.push( ring ); else whole.set( key, { key, pieces: [ ring ], stuff, quay: tagsOf( p ).industrial !== 'stockpile' } );

	}

	const all = [ ...whole.values() ].map( one => ( { ...one, area: one.pieces.reduce( ( sum, ring ) => sum + area2( ring ), 0 ) } ) ).filter( one => one.area > 6000 ).sort( ( a, b ) => a.area - b.area );
	// (One that doesn't say what, by the ones beside it that do.)
	const middle = one => { const r = one.pieces[ 0 ]; return [ 0, 1 ].map( k => r.reduce( ( s, q ) => s + q[ k ], 0 ) / r.length ); };
	for ( const one of all ) if ( one.stuff === 'mixed' ) {

		const [ x, y ] = middle( one );
		const near = all.filter( o => o.stuff !== 'mixed' && o.stuff !== 'indoors' ).map( o => { const [ a, b ] = middle( o ); return { stuff: o.stuff, d: Math.hypot( a - x, b - y ) }; } ).sort( ( a, b ) => a.d - b.d )[ 0 ];
		if ( near && near.d < 900 ) one.stuff = near.stuff;

	}

	return all;

}

const SHIPS = [ [ 'port-collier', 250, 43 ], [ 'port-collier-red', 250, 43 ], [ 'bulk-carrier', 228, 32 ] ], SMALL = [ 'bulk-carrier-geared', 198, 31 ];

/**
 * The quays of these docks: loaders, and ships under them.
 * @param half the square's half side (m); wet( e, n ); free( e, n ): nothing of a landmark's own there
 * @return { docks (as docks-plan.js's), loaders: [ { at: [ e, n ], dir: [ along ], reach, stuff } ], ways: [ the quays used: { x, y, dir, long } ] }
 */
export function planQuays( grounds, { half, wet, free = () => true } ) {

	const docks = [], loaders = [], ways = [], taken = [];
	for ( const { key, pieces, stuff, quay } of grounds ) {

		if ( ! quay ) continue;
		const pick = hash( key );
		for ( const [ n, { x, y, dir: [ dx, dy ], long } ] of quaysOf( pieces, { wet, half } ).sort( ( a, b ) => b.long - a.long ).slice( 0, 2 ).entries() ) {

			const spot = ( u, v ) => [ x + dx * u - dy * v, y + dy * u + dx * v ];
			if ( ! [ 0.1, 0.5, 0.9 ].every( t => free( ...spot( long * t, - 20 ) ) && free( ...spot( long * t, 20 ) ) ) ) continue;
			const parts = [], fits = [ ...SHIPS.slice( pick % 2 ), ...SHIPS.slice( 0, pick % 2 ), SMALL ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).filter( ship => stuff !== 'indoors' || ship[ 1 ] < 240 );
			for ( let u0 = 0, k = 0; u0 < long - 120 && k < 3; k ++ ) {

				const ship = fits.find( ( [ , l, b ] ) => {

					const u = Math.min( u0 + l / 2, Math.max( long / 2, long - l / 2 ) ), at = spot( u, b / 2 + 3 );
					return ( u0 + l < long + 90 || ! k && l < long + 130 ) && [ - 0.52, - 0.26, 0, 0.26, 0.52 ].every( t => [ 8, b + 8 ].every( v => wet( ...spot( u + l * t, v ) ) ) ) && ! taken.some( q => Math.hypot( q[ 0 ] - at[ 0 ], q[ 1 ] - at[ 1 ] ) < ( l + q[ 2 ] ) / 2 );

				} );
				if ( ! ship ) { u0 += 60; continue; }
				const [ id, l, b ] = ship, u = Math.min( u0 + l / 2, Math.max( long / 2, long - l / 2 ) ), at = spot( u, b / 2 + 3 );
				taken.push( [ ...at, l ] );
				parts.push( [ id, Math.round( u - long / 2 ), - Math.round( b / 2 + 3 ), 0, 0 ] );
				const mine = Math.max( 14, Math.min( long - 14, u + ( ( pick >> 3 & 7 ) - 3 ) * l * 0.05 ) );
				if ( ! wet( ...spot( mine, - 14 ) ) ) loaders.push( { at: spot( mine, - 9 ), dir: [ dx, dy ], reach: 9 + 3 + b * 0.55, stuff } );
				u0 += l + 35;

			}

			ways.push( { x, y, dir: [ dx, dy ], long, n } );
			if ( parts.length ) docks.push( { id: 'dock', code: true, at: spot( long / 2, 0 ).map( v => Math.round( v * 10 ) / 10 ), heading: Math.round( ( Math.atan2( dx, dy ) * 180 / Math.PI + 360 ) % 360 * 100 ) / 100, size: [ 60, Math.round( long ) ], parts } );

		}

	}

	return { docks, loaders, ways };

}

const WIDE = 36, LANE = 13, LONG = 230, GAP = 16, LEAST = 44, MOST = 90, STEP = 6;

/**
 * The heaps, in pairs with a machine's lane between: only on open ground.
 * @param open( e, n ) whether nothing's there: no building, road, rail or water
 * @return { heaps: [ { at: [ middle ], dir, long, wide, high, stuff, seed } ], machines: [ { at, dir, long: its lane's, stuff, u: where along, swing } ] }
 */
export function planHeaps( grounds, { half, open, ways = [] } ) {

	const heaps = [], machines = [];
	for ( const { key, pieces, stuff, area } of [ ...grounds ].sort( ( a, b ) => a.area - b.area ) ) {

		if ( stuff === 'indoors' ) continue;
		// Along its longest side; a small yard has smaller heaps.
		let way = 0, most = 0;
		const sides = new Map();
		for ( const ring of pieces ) for ( let i = 0; i < ring.length; i ++ ) { const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), t = Math.round( ( Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ) + Math.PI * 2 ) % Math.PI / Math.PI * 60 ) % 60, one = sides.get( t ) ?? { long: 0, best: 0 }; one.long += l; if ( l > one.best ) { one.best = l; one.way = Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ); } sides.set( t, one ); }
		for ( const one of sides.values() ) if ( one.long > most ) { most = one.long; way = one.way; }
		if ( Math.cos( way ) < - 1e-9 || Math.abs( Math.cos( way ) ) < 1e-9 && Math.sin( way ) < 0 ) way += Math.PI;
		const size = Math.max( 0.5, Math.min( 1, Math.sqrt( area ) / 260 ) ), wide = WIDE * size, lane = LANE * size, dx = Math.cos( way ), dy = Math.sin( way ), pick = hash( key );
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const ring of pieces ) for ( const [ x, y ] of ring ) { const u = x * dx + y * dy, v = y * dx - x * dy; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
		const pair = wide * 2 + lane + 9, on = ( u, v ) => { const x = u * dx - v * dy, y = u * dy + v * dx; return Math.abs( x ) < half - 2 && Math.abs( y ) < half - 2 && pieces.some( ring => inside( ring, x, y ) ) && open( x, y ) && ! ways.some( q => { const a = ( x - q.x ) * q.dir[ 0 ] + ( y - q.y ) * q.dir[ 1 ], b = ( y - q.y ) * q.dir[ 0 ] - ( x - q.x ) * q.dir[ 1 ]; return a > - 10 && a < q.long + 10 && b > - 34; } ); };
		for ( let v = v0 + 8 + wide / 2, row = 0; v < v1 - wide / 2; row ++, v += row % 2 ? wide + lane : pair - wide - lane ) {

			// (Clear all across it, and a little to spare.)
			const clear = u => [ - 0.55, - 0.28, 0, 0.28, 0.55 ].every( t => on( u, v + t * wide ) ), runs = [];
			for ( let u = Math.ceil( Math.max( u0, - half * 1.5 ) / STEP ) * STEP, from = null; u <= Math.min( u1, half * 1.5 ) + STEP; u += STEP ) { const ok = u <= u1 && clear( u ); if ( ok && from === null ) from = u; if ( ! ok && from !== null ) { runs.push( [ from, u - STEP ] ); from = null; } }
			for ( const [ a, b ] of runs ) {

				const all = b - a;
				if ( all < LEAST * size ) continue;
				const n = Math.max( 1, Math.ceil( ( all + GAP ) / ( LONG + GAP ) ) ), each = ( all - GAP * ( n - 1 ) ) / n;
				for ( let k = 0; k < n; k ++ ) {

					const seed = hash( `${ key } ${ row } ${ Math.round( a ) } ${ k }` ), much = seed % 7;
					if ( heaps.length >= MOST ) break;
					// (Some are half used up, a few gone.)
					if ( much === 6 && n * runs.length > 1 ) continue;
					const long = each * ( much === 5 ? 0.55 : 1 ), u = a + ( each + GAP ) * k + ( seed & 8 ? long / 2 : each - long / 2 );
					heaps.push( { at: [ u * dx - v * dy, u * dy + v * dx ], dir: [ dx, dy ], long, wide, high: wide * ( 0.31 + ( seed >> 4 & 7 ) * 0.008 ), stuff, seed } );

				}

				// One machine to a lane, on the row after which it runs, where there's a good length of it.
				if ( row % 2 === 0 && all > 110 && size > 0.7 && machines.length < 8 ) {

					const lv = v + wide / 2 + lane / 2, good = u => on( u, lv ) && on( u, lv - lane * 0.4 ) && on( u, lv + lane * 0.4 );
					let from = null, best = null;
					for ( let u = a; u <= b + 0.1; u += STEP ) { if ( good( u ) ) { from ??= u; if ( ! best || u - from > best[ 1 ] - best[ 0 ] ) best = [ from, u ]; } else from = null; }
					if ( best && best[ 1 ] - best[ 0 ] > 90 ) { const mid = ( best[ 0 ] + best[ 1 ] ) / 2, s = hash( `${ key } lane ${ row }` ); machines.push( { at: [ mid * dx - lv * dy, mid * dy + lv * dx ], dir: [ dx, dy ], long: best[ 1 ] - best[ 0 ], u: ( ( s % 100 ) / 100 - 0.5 ) * ( best[ 1 ] - best[ 0 ] - 60 ), swing: ( s >> 7 & 1 ? 1 : - 1 ) * ( 0.75 + ( s >> 8 & 7 ) * 0.06 ), wide: lane, reach: lane / 2 + wide * 0.55, stuff, pick: pick % 3 } ); }

				}

			}

		}

	}

	return { heaps, machines };

}

/** The conveyors over the ground: [ { line: [ [ e, n ] ... ], long } ] */
export function conveyorsOf( infra, { half } ) {

	const seen = new Set(), out = [];
	for ( const [ type, line, p ] of infra ?? [] ) {

		if ( type !== 2 || tagsOf( p ).man_made !== 'goods_conveyor' ) continue;
		const key = `${ Math.round( line[ 0 ][ 0 ] ) },${ Math.round( line[ 0 ][ 1 ] ) } ${ Math.round( line.at( - 1 )[ 0 ] ) },${ Math.round( line.at( - 1 )[ 1 ] ) }`, long = line.slice( 1 ).reduce( ( sum, q, i ) => sum + Math.hypot( q[ 0 ] - line[ i ][ 0 ], q[ 1 ] - line[ i ][ 1 ] ), 0 );
		if ( seen.has( key ) || long < 25 || ! line.some( q => Math.abs( q[ 0 ] ) < half && Math.abs( q[ 1 ] ) < half ) ) continue;
		seen.add( key );
		out.push( { line, long } );

	}

	return out.slice( 0, 40 );

}

/** The heaps' and lanes' ground, for what mustn't stand there: their outlines (m). */
export const bulkRings = ( { heaps, machines } ) => [ ...heaps.map( h => [ h.at, h.dir, h.long / 2 + 3, h.wide / 2 + 2 ] ), ...machines.map( m => [ m.at, m.dir, m.long / 2 + 4, m.wide / 2 ] ) ].map( ( [ [ x, y ], [ dx, dy ], a, b ] ) => [ [ - a, - b ], [ a, - b ], [ a, b ], [ - a, b ] ].map( ( [ u, v ] ) => [ x + dx * u - dy * v, y + dy * u + dx * v ] ) );
