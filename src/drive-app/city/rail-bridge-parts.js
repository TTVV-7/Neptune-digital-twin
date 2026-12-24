import { BufferAttribute, BufferGeometry, Color, Group, MeshLambertMaterial } from 'three';
import { Copies, Solid } from './district.js';
import { columnsHold, elevatedRails, latOf, planElevated, side } from './elevated.js';
import { metroLines } from './metro.js';
import { whole } from './slices.js';

// The railways' bridges and viaducts, drawn: place.js brings where they run and how high (city.over, whose heights are
// rail-bridges.js's), and this what stands under them.
// - `girders`: a ballasted deck between two plate girders, on concrete piers every 30 m: columns under a beam where it's
//   low, a tall portal with an arched top where it's high.
// - `arches`: a brick viaduct, an arch every 10 m, some shut in with doors; a steel span over each street.
// - Both: a truss over wide water, and walls of the same stuff where it comes down to the ground.
// No pier stands in a street, in a building or on another track.

const BAY = 2;	// points of a track (5 m) to a bay
const EDGE = 2.35;	// from an outer track's middle to the structure's edge
const PANEL = 2.4;	// one length of track
const LOW = 2.3;	// under this over the ground, it's a bank between walls
const TRUSS = 58;	// as much water as this under it, and it's a truss
const HIGH = 7.6;	// how tall one is
const TALL = 13;	// and over this it's up on tall shafts

const BRICK = [ 0x8d6249, 0x85593f, 0x946a50, 0x7e5742 ], STONE = 0xb3a894, SOOT = 0x5b4438, CONCRETE = 0xa9a599, WORN = 0x97948a, BALLAST = 0x7b756b, BUFF = 0xbfa680, RED = 0x7c3b3d, MAST = 0x4a3a33;
const STEELS = [ 0x5f6f68, 0x6c7478, 0x7b4b3a, 0x59616b ];
const DOORS = [ 0x2f4a3b, 0x2c3f57, 0x5b2f2b, 0x474a4d, 0x6d6a60 ];

// Whether a spot's on one of the tracks on the ground (lines in dm).
export function trackTest( rails = [] ) {

	const CELL = 12, cells = new Map(), key = ( e, n ) => Math.floor( e / CELL ) * 65536 + Math.floor( n / CELL );
	for ( const line of rails ) for ( let i = 2; i < line.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ i - 2 ], line[ i - 1 ], line[ i ], line[ i + 1 ] ].map( v => v / 10 ), many = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 3 ) );
		for ( let k = 0; k <= many; k ++ ) { const e = ax + ( bx - ax ) * k / many, n = ay + ( by - ay ) * k / many, at = key( e, n ); if ( ! cells.has( at ) ) cells.set( at, [] ); cells.get( at ).push( e, n ); }

	}

	return ( e, n ) => {

		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) { const list = cells.get( key( e + i * CELL, n + j * CELL ) ); if ( list ) for ( let k = 0; k < list.length; k += 2 ) if ( Math.hypot( list[ k ] - e, list[ k + 1 ] - n ) < 2.6 ) return true; }
		return false;

	};

}

// Where all of it goes, without drawing it.
export const planOver = ( over, at ) => ( { ...planElevated( { ...over, bay: BAY }, at ), style: over?.style, carried: over?.carried } );

// Its trains: on the longest of its lines, a few, in the plain colours of a railway of no particular name.
export function overTrains( plan, { few = false } = {} ) {

	const rails = elevatedRails( plan ), lines = metroLines( rails ).filter( line => line.long > 320 ).sort( ( a, b ) => b.long - a.long ).slice( 0, few ? 3 : 6 );
	if ( ! lines.length ) return null;
	// (Handed on as whole lines: each a track of its own.)
	return [ { tracks: lines.map( ( { points } ) => [ points.flatMap( p => [ p[ 0 ] * 10, p[ 1 ] * 10 ] ), points.map( p => p[ 2 ] * 10 ) ] ), halls: [] }, { liveries: plan.style === 'arches' ? [ 0x2d5a3c, 0xd9dcdc, 0x27406b ] : [ 0xc9ced1, 0x35506f, 0xd9dcdc ], form: [ [ 'trainend', false ], [ 'trainmiddle', false ], [ 'trainmiddle', false ], [ 'trainend', true ] ], lit: 0.3, name: 'viaduct-train' } ];

}

// One length of track in its ballast: ties and two rails, the rails' tops on y = 0, along z.
let panel = null;
function trackPanel() {

	if ( panel ) return panel;
	const position = [], normal = [], color = [], c = new Color();
	const face = ( corners, n, hex, shade = 1 ) => { for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) { position.push( ...corners[ i ] ); normal.push( ...n ); c.setHex( hex ).multiplyScalar( shade ); color.push( c.r * 255, c.g * 255, c.b * 255 ); } };
	const l = PANEL / 2;
	for ( let k = 0; k < 4; k ++ ) {

		const z0 = - 1.02 + k * 0.6, z1 = z0 + 0.25, y = - 0.17, hex = k % 2 ? 0x5d5348 : 0x534a40;
		face( [ [ - 1.28, y, z0 ], [ - 1.28, y, z1 ], [ 1.28, y, z1 ], [ 1.28, y, z0 ] ], [ 0, 1, 0 ], hex );

	}

	for ( const x of [ - 0.75, 0.68 ] ) {

		face( [ [ x, 0, - l ], [ x, 0, l ], [ x + 0.07, 0, l ], [ x + 0.07, 0, - l ] ], [ 0, 1, 0 ], 0x9aa0a4 );
		face( [ [ x + 0.07, - 0.18, - l ], [ x + 0.07, 0, - l ], [ x + 0.07, 0, l ], [ x + 0.07, - 0.18, l ] ], [ 1, 0, 0 ], 0x6d5d50 );
		face( [ [ x, - 0.18, - l ], [ x, - 0.18, l ], [ x, 0, l ], [ x, 0, - l ] ], [ - 1, 0, 0 ], 0x6d5d50 );

	}

	panel = new BufferGeometry();
	panel.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	panel.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	panel.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
	return panel;

}

/**
 * What each bay of a run is, from its section before to its own: 'low', 'arch', 'solid', 'span', 'truss' or 'carried' (tested in node).
 * @param run planOver()'s: its sections
 * @param carried whether a landmark's own model carries it at a spot
 * @param crosses whether a street is under a spot; walked whether a path is; wet whether water is
 */
export function baysOf( run, style, { crosses, walked = crosses, wet, carried = () => false } ) {

	const kinds = [];
	for ( let k = 1; k < run.length; k ++ ) {

		const a = run[ k - 1 ], b = run[ k ], clear = Math.min( a.h - Math.max( a.g, 0 ), b.h - Math.max( b.g, 0 ) );
		if ( carried( ( a.e + b.e ) / 2, ( a.n + b.n ) / 2 ) ) { kinds.push( 'carried' ); continue; }
		let over = false, path = false, afloat = 0, dots = 0;
		for ( let t = 0.1; t < 1; t += 0.2 ) {

			const lo = a.lo + ( b.lo - a.lo ) * t - EDGE + 0.4, hi = a.hi + ( b.hi - a.hi ) * t + EDGE - 0.4, many = Math.max( 1, Math.ceil( ( hi - lo ) / 4 ) );
			for ( let i = 0; i <= many; i ++ ) {

				const p = side( a, lo + ( hi - lo ) * i / many ), q = side( b, lo + ( hi - lo ) * i / many ), e = p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, n = p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t;
				dots ++;
				if ( wet( e, n ) ) afloat ++;
				else if ( crosses( e, n ) ) over = true;
				else if ( walked( e, n ) ) path = true;

			}

		}

		kinds.push( afloat > dots * 0.5 ? 'wet' : ( over || path && clear < 3.6 ) && clear > 1.6 ? 'span' : clear < LOW ? 'low' : style === 'arches' ? clear < 3.6 ? 'solid' : 'arch' : 'span' );

	}

	// (Enough water in a row for a truss, from bank to bank.)
	for ( let k = 0; k < kinds.length; k ++ ) if ( kinds[ k ] === 'wet' ) {

		let to = k;
		while ( kinds[ to + 1 ] === 'wet' ) to ++;
		let long = 0;
		for ( let i = k; i <= to; i ++ ) long += Math.hypot( run[ i + 1 ].e - run[ i ].e, run[ i + 1 ].n - run[ i ].n );
		kinds.fill( long > TRUSS ? 'truss' : 'span', k, to + 1 );
		k = to;

	}

	return kinds;

}

/**
 * @param plan planOver()'s
 * @param at the ground's height at (east, north), under 0 where it's water
 * @param built whether a spot's in a building; roadsNear whether it's on a street or a path, streetsNear on a street;
 *   own whether it's on a track on the ground
 */
export const buildOver = ( ...args ) => whole( overParts( ...args ) );

// The same, a part at a time (slices.js).
export function* overParts( plan, at, { built = () => false, roadsNear = () => false, streetsNear = roadsNear, own = () => false } = {} ) {

	const group = new Group(), cells = [], posts = [], count = { piers: 0, arches: 0, spans: 0, trusses: 0, metres: 0 }, brick = plan.style === 'arches';
	group.name = 'rail-bridges';
	const solids = new Map();
	let solid;
	const at120 = ( e, n ) => { const key = `${ Math.floor( e / 120 ) },${ Math.floor( n / 120 ) }`; if ( ! solids.has( key ) ) solids.set( key, new Solid() ); solid = solids.get( key ); };
	const wet = ( e, n ) => at( e, n ) < 0.1, ground = ( e, n ) => { const g = at( e, n ); return g < 0.1 ? - 1.5 : g; };
	const crosses = ( e, n ) => streetsNear( e, n, 0.5 ), walked = ( e, n ) => roadsNear( e, n, 0.3 );
	// Whether a landmark's own model carries it there (its towers reach 12 m past the line between them).
	const carried = ( e, n ) => ( plan.carried ?? [] ).some( line => {

		const [ ax, ay, bx, by ] = line.map( v => v / 10 ), l = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / l, uy = ( by - ay ) / l, d = ( e - ax ) * ux + ( n - ay ) * uy;
		return d > - 10 && d < l + 10 && Math.abs( ( e - ax ) * uy - ( n - ay ) * ux ) < 24;

	} );

	// Four corners ([ east, north, height ]) and the way they face.
	const flat = ( a, b, c, d, n, hex, shade ) => solid.quad( ...[ a, b, c, d ].map( p => [ - p[ 0 ], p[ 2 ], p[ 1 ] ] ), n, hex, shade );
	const both = ( a, b, c, d, n, hex, shade ) => { flat( a, b, c, d, n, hex, shade ); flat( a, b, c, d, n.map( v => - v ), hex, shade ); };
	const mix = ( p, q, t ) => p.map( ( v, i ) => v + ( q[ i ] - v ) * t );
	// A bar between two spots, wide across it and deep up.
	const bar = ( a, b, wide, deep, hex ) => {

		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy ) || 1e-6, nx = dy / l, ny = - dx / l, P = ( p, s, h ) => [ p[ 0 ] + nx * s * wide / 2, p[ 1 ] + ny * s * wide / 2, p[ 2 ] + h * deep / 2 ];
		flat( P( a, - 1, 1 ), P( b, - 1, 1 ), P( b, 1, 1 ), P( a, 1, 1 ), [ 0, 1, 0 ], hex );
		flat( P( a, - 1, - 1 ), P( b, - 1, - 1 ), P( b, 1, - 1 ), P( a, 1, - 1 ), [ 0, - 1, 0 ], hex, 0.75 );
		for ( const s of [ - 1, 1 ] ) flat( P( a, s, - 1 ), P( b, s, - 1 ), P( b, s, 1 ), P( a, s, 1 ), [ - nx * s, 0, ny * s ], hex, 0.95 );

	};
	const near = [];
	for ( const { points } of plan.tracks ) near.push( ...points );
	// Whether a pier there would stand on another track of a railway lower down.
	const onTrack = ( e, n, h ) => own( e, n ) || near.some( p => p.h < h - 3 && Math.abs( p.e - e ) < 4 && Math.abs( p.n - n ) < 4 && Math.abs( latOf( p, e, n ) ) < 2.2 );
	const free = ( e, n, h, margin, tall ) => ! ( tall ? streetsNear : roadsNear )( e, n, margin ) && ! built( e, n ) && ! onTrack( e, n, h );
	const wall = ( p, q, r = 0.75 ) => { const l = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), many = Math.max( 1, Math.ceil( l / 1.5 ) ); for ( let i = 0; i < many; i ++ ) { const [ e, n ] = mix( p, q, ( i + 0.5 ) / many ); posts.push( { e, n, y: at( e, n ), r } ); } };

	for ( const [ id, run ] of plan.runs.entries() ) {

		const kinds = baysOf( run, plan.style, { crosses, walked, wet, carried } ), steel = STEELS[ ( Math.round( Math.abs( run[ 0 ].e + run[ 0 ].n ) / 90 ) + id ) % ( brick ? 4 : 2 ) ];
		let since = 20;
		for ( let k = 1; k < run.length; k ++ ) {

			const a = run[ k - 1 ], b = run[ k ], kind = kinds[ k - 1 ], before = kinds[ k - 2 ] ?? null, long = Math.hypot( b.e - a.e, b.n - a.n );
			at120( b.e, b.n );
			yield;
			if ( long < 0.2 ) continue;
			count.metres += long;
			const A = ( lat, y = 0 ) => [ ...side( a, lat ), level( a, lat ) + y ], B = ( lat, y = 0 ) => [ ...side( b, lat ), level( b, lat ) + y ];
			const La = a.lo - EDGE, Lb = b.lo - EDGE, Ra = a.hi + EDGE, Rb = b.hi + EDGE, sides = [ [ - 1, La, Lb ], [ 1, Ra, Rb ] ], out = s => [ - b.un * s, 0, - b.ue * s ];
			// The ballast it lies in, whatever's under that.
			flat( A( La + 0.2, - 0.2 ), A( Ra - 0.2, - 0.2 ), B( Rb - 0.2, - 0.2 ), B( Lb + 0.2, - 0.2 ), [ 0, 1, 0 ], BALLAST );
			if ( kind === 'low' || kind === 'solid' ) bank( a, b, A, B, sides, out );
			else if ( kind === 'arch' ) arch( a, b, A, B, sides, out, long, ( id * 7 + k * 13 ) % 10 );
			else if ( kind !== 'carried' ) beams( kind, a, b, A, B, sides, out, long, k );
			// (Where one of them gives way to another, the face across its end.)
			if ( kind !== before && ( masonry( kind ) || masonry( before ) ) ) {

				const l = A( La ), r = A( Ra ), hex = brick ? BRICK[ 0 ] : CONCRETE, foot = p => Math.min( ground( p[ 0 ], p[ 1 ] ) - 0.4, a.h - 0.4 );
				both( [ l[ 0 ], l[ 1 ], foot( l ) ], [ r[ 0 ], r[ 1 ], foot( r ) ], [ r[ 0 ], r[ 1 ], a.h - 0.25 ], [ l[ 0 ], l[ 1 ], a.h - 0.25 ], [ - a.ue, 0, a.un ], hex, 0.85 );
				if ( a.h - Math.max( a.g, 0 ) > 1.2 ) wall( l, r, 0.6 );

			}

			// The piers, wherever there's been room for none in the last 28 m.
			since += long;
			if ( kind === 'span' || kind === 'truss' ) {

				if ( masonry( before ) || before === 'carried' ) since = 0;
				const every = kind === 'truss' ? 46 : 28;
				if ( since > every - 1 && kinds[ k ] && ! masonry( kinds[ k ] ) && kinds[ k ] !== 'carried' && ! b.hung && pier( b, kind ) ) since = 0;

			} else since = 0;

		}

	}

	// How high the rails are at a spot across a section: from its first track to its last.
	function level( s, lat ) {

		if ( s.hi - s.lo < 0.5 ) return s.h;
		s.edges ??= [ ...s.offs.values() ].sort( ( p, q ) => p[ 0 ] - q[ 0 ] ).map( o => o[ 1 ] );
		const t = Math.max( 0, Math.min( 1, ( lat - s.lo ) / ( s.hi - s.lo ) ) ), l = s.edges[ 0 ], r = s.edges[ s.edges.length - 1 ];
		return l + ( r - l ) * t;

	}

	function masonry( kind ) { return kind === 'low' || kind === 'solid' || kind === 'arch'; }

	// Solid between two walls, with a coping along each.
	function bank( a, b, A, B, sides, out ) {

		for ( const [ s, la, lb ] of sides ) {

			const p = A( la ), q = B( lb ), g0 = ground( p[ 0 ], p[ 1 ] ), g1 = ground( q[ 0 ], q[ 1 ] ), hex = brick ? BRICK[ s > 0 ? 0 : 2 ] : CONCRETE, tall = Math.max( p[ 2 ] - g0, q[ 2 ] - g1 );
			if ( tall < 0.35 ) continue;
			both( [ p[ 0 ], p[ 1 ], Math.min( g0, p[ 2 ] ) - 0.4 ], [ q[ 0 ], q[ 1 ], Math.min( g1, q[ 2 ] ) - 0.4 ], [ q[ 0 ], q[ 1 ], q[ 2 ] + 0.55 ], [ p[ 0 ], p[ 1 ], p[ 2 ] + 0.55 ], out( s ), hex, 0.97 );
			bar( [ p[ 0 ], p[ 1 ], p[ 2 ] + 0.62 ], [ q[ 0 ], q[ 1 ], q[ 2 ] + 0.62 ], 0.42, 0.16, brick ? STONE : WORN );
			if ( tall > 0.8 ) wall( p, q );

		}

	}

	// One arch of a brick viaduct, from the middle of one pier to the next one's.
	function arch( a, b, A, B, sides, out, long, dice ) {

		count.arches ++;
		const N = 8, thick = 0.95 / long, low = ( Math.max( a.g, 0 ) + Math.max( b.g, 0 ) ) / 2, h = ( a.h + b.h ) / 2, crown = h - 1.15, rise = Math.min( ( long / 2 - 0.95 ) * 0.92, ( crown - low ) * 0.72 );
		// (Across t from pier to pier, how high the arch is; and the spots along it either side.)
		const t = i => thick + ( 1 - 2 * thick ) * i / N, curve = i => crown - rise * ( 1 - Math.sqrt( Math.max( 0, 1 - ( 2 * i / N - 1 ) ** 2 ) ) );
		const spots = sides.map( ( [ , la, lb ] ) => { const p = A( la ), q = B( lb ); return u => mix( p, q, u ); } );
		sides.forEach( ( [ s ], w ) => {

			const spot = spots[ w ], face = out( s ), hex = BRICK[ ( dice + w ) % 4 ], P = ( u, y ) => { const p = spot( u ); return [ p[ 0 ], p[ 1 ], y ]; }, top = u => spot( u )[ 2 ];
			// Its half of each pier, down into the ground.
			for ( const [ u0, u1 ] of [ [ 0, thick ], [ 1 - thick, 1 ] ] ) {

				const p = spot( u0 ), q = spot( u1 ), g0 = ground( p[ 0 ], p[ 1 ] ) - 0.4, g1 = ground( q[ 0 ], q[ 1 ] ) - 0.4;
				flat( P( u0, g0 ), P( u1, g1 ), P( u1, top( u1 ) + 0.95 ), P( u0, top( u0 ) + 0.95 ), face, hex );
				posts.push( { e: ( p[ 0 ] + q[ 0 ] ) / 2, n: ( p[ 1 ] + q[ 1 ] ) / 2, y: g0 + 0.4, r: 0.6 } );

			}

			for ( let i = 0; i < N; i ++ ) flat( P( t( i ), curve( i ) ), P( t( i + 1 ), curve( i + 1 ) ), P( t( i + 1 ), top( t( i + 1 ) ) + 0.95 ), P( t( i ), top( t( i ) ) + 0.95 ), face, hex );
			// The ring of the arch, the course under the parapet, its coping, and its back.
			const n = [ face[ 0 ] * 0.05, 0, face[ 2 ] * 0.05 ], off = p => [ p[ 0 ] - n[ 0 ], p[ 1 ] + n[ 2 ], p[ 2 ] ];
			for ( let i = 0; i < N; i ++ ) flat( off( P( t( i ), curve( i ) ) ), off( P( t( i + 1 ), curve( i + 1 ) ) ), off( P( t( i + 1 ), curve( i + 1 ) + 0.42 ) ), off( P( t( i ), curve( i ) + 0.42 ) ), face, SOOT );
			bar( P( 0, top( 0 ) - 0.12 ), P( 1, top( 1 ) - 0.12 ), 0.34, 0.2, STONE );
			bar( P( 0, top( 0 ) + 1 ), P( 1, top( 1 ) + 1 ), 0.44, 0.14, STONE );
			flat( P( 0, top( 0 ) - 0.2 ), P( 1, top( 1 ) - 0.2 ), P( 1, top( 1 ) + 0.95 ), P( 0, top( 0 ) + 0.95 ), face.map( v => - v ), hex, 0.9 );

		} );
		// Under it: the vault and the piers' faces.
		const [ L, R ] = spots, V = ( spot, u, y ) => { const p = spot( u ); return [ p[ 0 ], p[ 1 ], y ]; }, foot = ( spot, u ) => { const p = spot( u ); return ground( p[ 0 ], p[ 1 ] ) - 0.4; };
		for ( let i = 0; i < N; i ++ ) { const slope = ( i + 0.5 ) / N * 2 - 1; flat( V( L, t( i ), curve( i ) ), V( L, t( i + 1 ), curve( i + 1 ) ), V( R, t( i + 1 ), curve( i + 1 ) ), V( R, t( i ), curve( i ) ), [ b.ue * slope * 0.7, - 1, - b.un * slope * 0.7 ], SOOT, 0.85 ); }
		for ( const [ u, s, i ] of [ [ thick, 1, 0 ], [ 1 - thick, - 1, N ] ] ) flat( V( L, u, foot( L, u ) ), V( R, u, foot( R, u ) ), V( R, u, curve( i ) ), V( L, u, curve( i ) ), [ - b.ue * s, 0, b.un * s ], SOOT );
		// Six in ten are somebody's workshop: shut in a little way back, a pair of doors and a fanlight. The others are open.
		const across = Math.hypot( ...[ 0, 1 ].map( i => L( 0.5 )[ i ] - R( 0.5 )[ i ] ) );
		if ( dice < 6 ) sides.forEach( ( [ s ], w ) => {

			const inset = Math.min( 0.9, across * 0.2 ) / across, spot = u => mix( spots[ w ]( u ), spots[ 1 - w ]( u ), inset ), face = out( s ), P = ( u, y ) => { const p = spot( u ); return [ p[ 0 ], p[ 1 ], y ]; }, g = u => { const p = spot( u ); return ground( p[ 0 ], p[ 1 ] ); };
			for ( let i = 0; i < N; i ++ ) flat( P( t( i ), g( t( i ) ) - 0.3 ), P( t( i + 1 ), g( t( i + 1 ) ) - 0.3 ), P( t( i + 1 ), curve( i + 1 ) ), P( t( i ), curve( i ) ), face, BRICK[ ( dice + 2 ) % 4 ], 0.9 );
			const m = g( 0.5 ), tall = Math.min( 3, ( curve( 2 ) - m ) * 0.82 ), Q = ( u, y, by ) => { const p = P( u, y ); return [ p[ 0 ] - face[ 0 ] * by, p[ 1 ] + face[ 2 ] * by, p[ 2 ] ]; };
			if ( tall < 1.9 ) return;
			flat( Q( 0.27, m, 0.05 ), Q( 0.73, m, 0.05 ), Q( 0.73, m + tall, 0.05 ), Q( 0.27, m + tall, 0.05 ), face, DOORS[ ( dice + w * 2 ) % 5 ] );
			flat( Q( 0.495, m, 0.07 ), Q( 0.505, m, 0.07 ), Q( 0.505, m + tall, 0.07 ), Q( 0.495, m + tall, 0.07 ), face, 0x1e1f20 );
			if ( curve( 3 ) > m + tall + 0.8 ) flat( Q( 0.3, m + tall + 0.15, 0.05 ), Q( 0.7, m + tall + 0.15, 0.05 ), Q( 0.64, Math.min( curve( 3 ), m + tall + 1.6 ) - 0.1, 0.05 ), Q( 0.36, Math.min( curve( 3 ), m + tall + 1.6 ) - 0.1, 0.05 ), face, 0x2a343a );
			wall( spot( 0.1 ), spot( 0.9 ), 0.6 );

		} );
		else for ( const u of [ 0, 1 ] ) wall( L( u ), R( u ), 0.8 );

	}

	// A length of steel over what's under it: plate girders up its sides, or a truss's panel.
	function beams( kind, a, b, A, B, sides, out, long, k ) {

		if ( kind === 'truss' ) count.trusses ++; else count.spans ++;
		const steel = STEELS[ kind === 'truss' ? 1 : brick ? 2 : 0 ], hex = ! brick && kind === 'span' && a.h - Math.max( a.g, 0 ) > TALL ? RED : steel, deep = kind === 'truss' ? 1.3 : 1.75;
		flat( A( sides[ 0 ][ 1 ], - 0.95 ), A( sides[ 1 ][ 1 ], - 0.95 ), B( sides[ 1 ][ 2 ], - 0.95 ), B( sides[ 0 ][ 2 ], - 0.95 ), [ 0, - 1, 0 ], hex, 0.62 );
		for ( const [ s, la, lb ] of sides ) {

			const rise = kind === 'truss' ? 0.1 : 0.8;
			both( A( la, - deep ), B( lb, - deep ), B( lb, rise ), A( la, rise ), out( s ), hex, 0.95 );
			bar( A( la, rise ), B( lb, rise ), 0.42, 0.1, hex );
			bar( A( la, - deep ), B( lb, - deep ), 0.46, 0.1, hex );
			// (Its stiffeners.)
			const many = Math.max( 2, Math.round( long / 1.7 ) );
			for ( let i = 0; i < many; i ++ ) { const t = ( i + 0.5 ) / many, p = mix( A( la ), B( lb ), t ), q = [ p[ 0 ] + b.un * 0.18 * s, p[ 1 ] - b.ue * 0.18 * s, p[ 2 ] ]; both( [ p[ 0 ], p[ 1 ], p[ 2 ] - deep + 0.05 ], [ q[ 0 ], q[ 1 ], p[ 2 ] - deep + 0.05 ], [ q[ 0 ], q[ 1 ], p[ 2 ] + rise - 0.05 ], [ p[ 0 ], p[ 1 ], p[ 2 ] + rise - 0.05 ], [ - b.ue, 0, b.un ], hex, 0.88 ); }
			if ( kind !== 'truss' ) continue;
			// A truss: a post at each bay, a diagonal that leans the other way in the next, and a chord along the top.
			const tall = Math.abs( sides[ 1 ][ 1 ] - sides[ 0 ][ 1 ] ) > 15 ? 5 : HIGH;
			bar( A( la, tall ), B( lb, tall ), 0.5, 0.55, steel );
			post( B( lb, 0 ), tall, b, steel );
			if ( k === 1 || ! ( k % 2 ) ) post( A( la, 0 ), tall, a, steel );
			const [ from, to ] = k % 2 ? [ A( la, 0 ), B( lb, tall ) ] : [ A( la, tall ), B( lb, 0 ) ];
			both( ...[ [ from, - 0.22 ], [ to, - 0.22 ], [ to, 0.22 ], [ from, 0.22 ] ].map( ( [ p, y ] ) => [ p[ 0 ], p[ 1 ], p[ 2 ] + y ] ), out( s ), steel );

		}

		// (Over the tracks: a strut across at each bay and a cross between them.)
		if ( kind === 'truss' && Math.abs( sides[ 1 ][ 1 ] - sides[ 0 ][ 1 ] ) < 15 ) {

			bar( B( sides[ 0 ][ 2 ], HIGH ), B( sides[ 1 ][ 2 ], HIGH ), 0.36, 0.5, steel );
			bar( A( sides[ 0 ][ 1 ], HIGH ), B( sides[ 1 ][ 2 ], HIGH ), 0.2, 0.16, steel );
			bar( A( sides[ 1 ][ 1 ], HIGH ), B( sides[ 0 ][ 2 ], HIGH ), 0.2, 0.16, steel );

		}

	}

	function post( p, tall, s, hex ) { solid.box( p[ 0 ], p[ 1 ], p[ 2 ], p[ 2 ] + tall, { x: s.ue, y: s.un }, 0.24, 0.16, hex ); }

	// A pier under a section, moved along a little if there's something there.
	function pier( s, kind ) {

		const lo = s.lo - EDGE + 0.5, hi = s.hi + EDGE - 0.5, clear = s.h - Math.max( s.g, 0 ), tall = clear > TALL && ! brick, water = kind === 'truss' || wet( s.e, s.n );
		if ( clear < 2.6 && ! water ) return false;
		const legs = tall ? 2 : Math.max( 2, Math.ceil( ( hi - lo ) / 6 ) + 1 ), r = tall ? 1.25 : 0.5;
		// (A path may go through a tall one's arch.)
		for ( const shift of [ 0, 2.5, - 2.5, 5, - 5 ] ) {

			const p = { ...s, e: s.e + s.ue * shift, n: s.n + s.un * shift }, feet = Array.from( { length: legs }, ( _, i ) => ( tall ? [ lo + 0.9, hi - 0.9 ][ i ] : lo + 0.3 + ( hi - lo - 0.6 ) * i / ( legs - 1 ) ) ), spots = feet.map( lat => side( p, lat ) );
			if ( ! spots.every( ( [ e, n ] ) => free( e, n, s.h, r + 0.2, tall ) ) ) continue;
			const dir = { x: s.ue, y: s.un }, top = s.h - ( kind === 'truss' ? 1.35 : 1.8 ), hex = brick ? water ? STONE : BRICK[ 1 ] : CONCRETE, [ me, mn ] = side( p, ( lo + hi ) / 2 ), half = ( hi - lo ) / 2;
			at120( p.e, p.n );
			count.piers ++;
			if ( water || brick ) {

				// (In the water, a wall of stone with a wider foot.)
				const g = Math.min( ...spots.map( q => ground( ...q ) ) );
				solid.box( me, mn, g - 0.5, top - 0.5, dir, 0.95, half, hex );
				solid.box( me, mn, top - 0.5, top, dir, 1.2, half + 0.25, STONE );
				if ( water ) solid.box( me, mn, - 1.5, 1.1, dir, 1.7, half + 0.7, WORN );
				else wall( spots[ 0 ], spots[ legs - 1 ], 0.95 );
				return true;

			}

			if ( tall ) portal( p, me, mn, dir, lo, hi, top, spots );
			else {

				solid.box( me, mn, top - 0.95, top, dir, 0.6, half + 0.35, CONCRETE );
				for ( const [ e, n ] of spots ) { const g = ground( e, n ); solid.shell( e, n, g - 0.3, top - 0.95, 0.5, 0.5, WORN, 10 ); posts.push( { e, n, y: g, r: 0.6 } ); }

			}

			return true;

		}

		return false;

	}

	// A tall one: a shaft of concrete that widens to its foot, with a tall narrow arch through it, and a stepped cap
	// (as the Hell Gate Bridge's viaducts have, from photos).
	function portal( p, me, mn, dir, lo, hi, top, spots ) {

		const half = ( hi - lo ) / 2, foot = Math.min( ...spots.map( q => ground( ...q ) ) ) - 0.5, high = top - 1.3 - foot, gap = half * 0.34, spring = foot + high * 0.66 - gap, N = 8;
		// (How far it reaches, across and along, at a height.)
		const wide = y => half * ( 1 + 0.16 * ( 1 - ( y - foot ) / high ) ), deep = y => 1.3 + 0.75 * ( 1 - ( y - foot ) / high ), end = top - 1.3;
		const P = ( lat, along, y ) => [ ...side( p, ( lo + hi ) / 2 + lat, along ), y ], x = i => - gap * Math.cos( Math.PI * i / N ), y = i => spring + gap * Math.sin( Math.PI * i / N );
		for ( const f of [ - 1, 1 ] ) {

			const face = [ - p.ue * f, 0, p.un * f ], Q = ( lat, h ) => P( lat, deep( h ) * f, h );
			for ( let i = 0; i < N; i ++ ) flat( Q( x( i ), y( i ) ), Q( x( i + 1 ), y( i + 1 ) ), Q( x( i + 1 ), end ), Q( x( i ), end ), face, BUFF, 0.92 );
			for ( const w of [ - 1, 1 ] ) {

				flat( Q( w * gap, foot ), Q( w * wide( foot ), foot ), Q( w * wide( spring ), spring ), Q( w * gap, spring ), face, BUFF, 0.92 );
				flat( Q( w * gap, spring ), Q( w * wide( spring ), spring ), Q( w * wide( end ), end ), Q( w * gap, end ), face, BUFF, 0.92 );

			}

			// (Its sides, and the arch's own.)
			const flank = [ - p.un * f, 0, - p.ue * f ];
			flat( P( f * wide( foot ), - deep( foot ), foot ), P( f * wide( foot ), deep( foot ), foot ), P( f * wide( end ), deep( end ), end ), P( f * wide( end ), - deep( end ), end ), flank, BUFF );
			flat( P( f * gap, - deep( foot ), foot ), P( f * gap, deep( foot ), foot ), P( f * gap, deep( spring ), spring ), P( f * gap, - deep( spring ), spring ), flank.map( v => - v ), BUFF, 0.8 );
			const [ e, n ] = side( p, ( lo + hi ) / 2 + f * ( gap + wide( foot ) ) / 2 );
			posts.push( { e, n, y: foot + 0.5, r: Math.max( 1.6, ( wide( foot ) - gap ) / 2 ) } );

		}

		for ( let i = 0; i < N; i ++ ) { const m = Math.PI * ( i + 0.5 ) / N, c = - Math.cos( m ), d = deep( y( i ) ); flat( P( x( i ), - d, y( i ) ), P( x( i + 1 ), - d, y( i + 1 ) ), P( x( i + 1 ), d, y( i + 1 ) ), P( x( i ), d, y( i ) ), [ p.un * c, - Math.sin( m ), p.ue * c ], BUFF, 0.72 ); }
		solid.box( me, mn, end, end + 0.45, dir, 1.45, half + 0.2, BUFF );
		solid.box( me, mn, end + 0.45, end + 0.95, dir, 1.7, half + 0.45, BUFF );
		solid.box( me, mn, end + 0.95, top, dir, 1.1, half - 0.2, RED );
		// The wires' mast, over every other one: a leg each side, and a beam that dips between them.
		if ( count.piers % 2 ) return;
		const rail = p.h, legs = [ - 1, 1 ].map( f => side( p, ( lo + hi ) / 2 + f * ( half + 0.35 ) ) );
		for ( const [ e, n ] of legs ) { solid.box( e, n, rail - 1.2, rail + 5, dir, 0.32, 0.22, MAST ); solid.box( e, n, rail + 5, rail + 11, dir, 0.17, 0.13, MAST ); solid.box( e, n, rail + 9, rail + 9.14, { x: - dir.y, y: dir.x }, 0.8, 0.07, MAST ); }
		const L = [ ...legs[ 0 ], rail + 7 ], R = [ ...legs[ 1 ], rail + 7 ], M = [ me, mn, rail + 6 ];
		bar( L, M, 0.2, 0.3, MAST );
		bar( M, R, 0.2, 0.3, MAST );

	}

	const material = new MeshLambertMaterial( { vertexColors: true } );
	for ( const part of solids.values() ) {

		if ( ! part.position.length ) continue;
		const mesh = part.mesh( material, 'rail-bridges' );
		mesh.receiveShadow = mesh.castShadow = true;
		group.add( mesh );
		yield;

	}

	// The tracks along the top.
	const lengths = new Copies( trackPanel(), new MeshLambertMaterial( { vertexColors: true } ), 120 );
	for ( const { points, long } of plan.tracks ) {

		const many = Math.max( 1, Math.round( long / PANEL ) ), each = long / many;
		const where = s => { const k = Math.min( points.length - 2, Math.floor( s / long * ( points.length - 1 ) ) ), a = points[ k ], b = points[ k + 1 ], t = ( s - a.s ) / ( b.s - a.s || 1 ); return [ a.e + ( b.e - a.e ) * t, a.n + ( b.n - a.n ) * t, a.h + ( b.h - a.h ) * t ]; };
		for ( let i = 0; i < many; i ++ ) {

			const p = where( i * each ), q = where( ( i + 1 ) * each );
			lengths.add( ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 2 ] + q[ 2 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2, Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), Math.atan2( q[ 2 ] - p[ 2 ], each ), 1, 1, each / PANEL, 0xffffff );

		}

	}

	yield* lengths.building( group, cells, false, 420 );
	return {
		group, posts, count, hold: columnsHold( posts ),
		// (The tracks only near by: from the street they're out of sight behind the sides.)
		update( camera ) { for ( const { mesh, x, z, half, range } of cells ) mesh.visible = Math.hypot( camera.x - x, camera.z - z ) < range + half; },
	};

}
