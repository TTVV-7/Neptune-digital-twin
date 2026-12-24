// The parks up on an old railway's viaduct (sky-parks.js), drawn from photos of the High Line: riveted girders in near-black
// green on pairs of steel columns, the railway's own railings, long planks of pale concrete that comb out into the beds, rusted
// rails left among the grasses, benches that peel up out of the walk, a flyover through the trees' tops, seats stepping down to
// a window over the avenue. In a run's own measures: d along it, s to its right, y over its walk. What grows there:
// sky-parks.js's skyTrees (props.js) and skyPlants (gardens.js).
import { BufferAttribute, BufferGeometry, Color, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { Parts, bars, barred, railing, steelPaint } from './bridge-parts.js';
import { PLANK, ZONES, across, bedOf, chance, moundAt, stepsOf, stretch } from './sky-parks.js';

const STEEL = 0x38423c, DARK = 0x262d29, SHADE = 0x3b3d39, RUST = 0x74492f, TIMBER = 0x9a7650, WEATHERED = 0xa49680, STONE = 0xb7b3a8, PLINTH = 0x9d9a91, GRATE = 0x7e8481, GLASS = 0x6d8790;
const RAIL = 0x2c3430;
const TOP = 0.32, UNDER = - 1.75, LIP = 0.55;	// its girders' top and bottom, and how wide their top is (m)

// The railway's own railing: posts, a wide band at its foot, bars between two rails.
const panel = ( x, y ) => y > 27 || y < 9 && y > 1 || x % 32 < 4 || y > 19 && y < 22 || ( x % 32 === 13 || x % 32 === 23 ) && y > 8;

export function buildSkyParks( runs, { at, half } ) {

	const group = new Group();
	group.name = 'sky-parks';
	for ( const run of runs ) group.add( oneStretch( run, at, half ) );
	return group;

}

function oneStretch( run, ground, half ) {

	const it = stretch( run ), { line, step, count, from } = it, group = new Group();
	// (Its measures worked out once at each of its points: everything's put by them.)
	const known = Array.from( { length: count }, ( _, i ) => { const d = from + i * step, p = it.at( d ); return { d, ...p, plan: across( line, d, p.half, p.walk ) }; } );
	const place = ( [ d, y, s ] ) => {

		const i = Math.min( count - 2, Math.max( 0, Math.floor( ( d - from ) / step ) ) ), t = ( d - from ) / step - i, a = known[ i ], b = known[ i + 1 ];
		const mix = key => a[ key ] + ( b[ key ] - a[ key ] ) * t;
		return new Vector3( - ( mix( 'e' ) + mix( 'un' ) * s ), mix( 'h' ) + y, mix( 'n' ) - mix( 'ue' ) * s );

	};
	const parts = new Parts( place ), planks = new Planks( place ), beds = new Beds( place ), rails = { panel: [], bars: [], steel: [] };
	const spotOf = i => Math.abs( ( known[ i ].e + known[ i + 1 ].e ) / 2 ) < half && Math.abs( ( known[ i ].n + known[ i + 1 ].n ) / 2 ) < half;
	const open = ( d, side ) => it.open.some( ( [ s, a, b ] ) => s === side && d > a && d < b );
	const under = ( d, s ) => { const [ e, n ] = it.spot( d, s ), p = it.at( d ); return ground( e, n ) - p.h; };	// (the ground there, from its walk)
	const holes = stepsOf( line ).filter( hole => hole.to > from && hole.from < it.to );
	const mine = Array.from( { length: count - 1 }, ( _, i ) => spotOf( i ) );
	const here = d => mine[ Math.min( count - 2, Math.max( 0, Math.floor( ( d - from ) / step ) ) ) ] && d >= from && d <= it.to;
	const railed = { [ - 1 ]: null, 1: null };

	for ( let i = 0; i < count - 1; i ++ ) {

		if ( ! mine[ i ] ) { railed[ - 1 ] = railed[ 1 ] = null; continue; }
		const a = known[ i ], b = known[ i + 1 ], [ d0, d1 ] = [ a.d, b.d ], mid = ( d0 + d1 ) / 2, zone = a.plan.zone, seed = Math.round( d0 / 3 ) + run.of * 900;
		const hole = holes.find( it => it.down && mid > it.from && mid < it.to );
		// How far down it is to the ground: where that's little, it stands on walls.
		const depth = - Math.max( under( mid, - a.half ), under( mid, a.half ), under( mid, 0 ) ), low = depth < 3.6;

		// --- the walk: long planks, and where there are fewer a step on, those left out end in points among the plants.
		const lo = Math.max( a.plan.lo, b.plan.lo ), hi = Math.min( a.plan.hi, b.plan.hi ), up = [ a.plan.lift, b.plan.lift ], stop = hole ? holeEdge( a ) : null;
		const edge = ( p, k ) => p.walk + k * PLANK, right = p => stop === null ? edge( p, hi ) : Math.min( edge( p, hi ), stop );
		planks.strip( d0, d1, [ edge( a, lo ), edge( b, lo ) ], [ right( a ), right( b ) ], up );
		if ( stop === null ) for ( const [ p, q, way ] of [ [ a, b, 1 ], [ b, a, - 1 ] ] ) for ( const side of [ - 1, 1 ] ) {

			const [ base, most ] = side < 0 ? [ lo, p.plan.lo ] : [ hi, p.plan.hi ];
			for ( let k = 0; k < Math.abs( most - base ); k ++ ) {

				// (No longer than the step, so they stop short of the next.)
				const j = base + side * k, long = step * ( 0.35 + 0.6 * chance( seed + k * 7, side + way ) );
				planks.finger( p.d, p.d + way * long, edge( p, j ), edge( p, j + side ), edge( q, j ), long / step );

			}

		}

		if ( up[ 0 ] || up[ 1 ] ) flyover( parts, rails, { a, b, i, lo, hi } );

		// --- the beds.
		const green = ZONES[ zone ].green;
		for ( const side of [ - 1, 1 ] ) {

			const bedA = bedOf( a.plan, a.half, a.walk, side ), bedB = bedOf( b.plan, b.half, b.walk, side );
			if ( side > 0 && hole ) continue;
			// (Drawn from the planks' inner edge, under their points, or right across beneath the flyover.)
			const inA = up[ 0 ] ? a.walk : edge( a, side < 0 ? lo : hi ), inB = up[ 1 ] ? b.walk : edge( b, side < 0 ? lo : hi ), outA = side * ( a.half - LIP ), outB = side * ( b.half - LIP );
			if ( ( outA - inA ) * side < 0.05 || ( outB - inB ) * side < 0.05 ) continue;
			const roomA = bedA ? Math.abs( bedA[ 1 ] - bedA[ 0 ] ) : 0, roomB = bedB ? Math.abs( bedB[ 1 ] - bedB[ 0 ] ) : 0;
			const bandA = Math.min( Math.abs( outA - inA ) * 0.45, 1.6 ), bandB = Math.min( Math.abs( outB - inB ) * 0.45, 1.6 );
			const midA = inA + side * bandA, midB = inB + side * bandB, rise = ( room ) => moundAt( 9, room );
			// (Railway stones along the walk, and between the plants further in; its greens run into each other along it.)
			const next = seed + 1, tint = ( n, k ) => zone === 'lawn' || zone === 'hall' ? green[ 0 ] : k === 0 && chance( n, side + 5 ) < 0.6 ? 0x8d897b : green[ Math.floor( chance( n * 3 + side, 11 + k ) * green.length ) ];
			beds.slab( [ d0, - 0.04, inA, tint( seed, 0 ) ], [ d1, - 0.04, inB, tint( next, 0 ) ], [ d1, - 0.03, midB, tint( next, 1 ) ], [ d0, - 0.03, midA, tint( seed, 1 ) ] );
			beds.slab( [ d0, - 0.03, midA, tint( seed, 1 ) ], [ d1, - 0.03, midB, tint( next, 1 ) ], [ d1, rise( roomB ), outB, tint( next, 2 ) ], [ d0, rise( roomA ), outA, tint( seed, 2 ) ] );

		}

		// --- the rails left where they lay, by the beds.
		if ( [ 'wood', 'grass', 'flowers', 'wild', 'grove', 'sun', 'long' ].includes( zone ) ) for ( const track of [ - 0.5, 0.5 ] ) for ( const gauge of [ - 0.72, 0.72 ] ) {

			const s0 = track * a.half + gauge, s1 = track * b.half + gauge, clear = ( p, s ) => s > edge( p, Math.max( a.plan.hi, b.plan.hi ) ) + 0.12 || s < edge( p, Math.min( a.plan.lo, b.plan.lo ) ) - 0.12;
			if ( ! clear( a, s0 ) || ! clear( b, s1 ) || Math.abs( s0 ) > a.half - LIP - 0.15 || Math.abs( s1 ) > b.half - LIP - 0.15 ) continue;
			strut( parts, d0, d1, s0, s1, 0.035, 0.0, 0.13, RUST );

		}

		// --- its girders, and the parapet they make.
		for ( const side of [ - 1, 1 ] ) {

			const o0 = side * a.half, o1 = side * b.half, n0 = side * ( a.half - LIP ), n1 = side * ( b.half - LIP ), away = [ 0, 0, side ];
			const bare = open( mid, side ), window = side > 0 && hole, foot = low ? Math.min( UNDER, - depth - 0.6 ) : UNDER;
			if ( bare ) parts.quad( [ d0, 0, n0 ], [ d1, 0, n1 ], [ d1, 0, o1 ], [ d0, 0, o0 ], [ 0, 1, 0 ], STONE );
			else {

				parts.quad( [ d0, TOP, n0 ], [ d1, TOP, n1 ], [ d1, TOP, o1 ], [ d0, TOP, o0 ], [ 0, 1, 0 ], STEEL );
				if ( ! window ) parts.quad( [ d0, - 0.06, n0 ], [ d1, - 0.06, n1 ], [ d1, TOP, n1 ], [ d0, TOP, n0 ], [ 0, 0, - side ], STEEL );

			}
			const head = bare ? 0 : TOP;
			if ( window ) parts.quad( [ d0, - 0.12, o0 ], [ d1, - 0.12, o1 ], [ d1, head, o1 ], [ d0, head, o0 ], away, STEEL );
			else {

				parts.quad( [ d0, foot, o0 ], [ d1, foot, o1 ], [ d1, head, o1 ], [ d0, head, o0 ], away, low ? PLINTH : STEEL );
				if ( ! low ) {

					// Its flanges, and the ribs down its web.
					for ( const [ y0, y1 ] of [ [ UNDER, UNDER + 0.05 ], [ head - 0.05, head ] ] ) flange( parts, d0, d1, o0, o1, side, y0, y1 );
					for ( const t of [ 0.02, 0.5 ] ) { const d = d0 + step * t, s = o0 + ( o1 - o0 ) * t; parts.quad( [ d, UNDER, s ], [ d, UNDER, s + side * 0.15 ], [ d, head, s + side * 0.15 ], [ d, head, s ], [ 1, 0, 0 ], DARK ); parts.quad( [ d + 0.05, UNDER, s ], [ d + 0.05, UNDER, s + side * 0.15 ], [ d + 0.05, head, s + side * 0.15 ], [ d + 0.05, head, s ], [ - 1, 0, 0 ], DARK ); parts.quad( [ d, UNDER, s + side * 0.15 ], [ d + 0.05, UNDER, s + side * 0.15 ], [ d + 0.05, head, s + side * 0.15 ], [ d, head, s + side * 0.15 ], away, STEEL ); }

				}

			}
			// (The railing on top: a stretch at a time, as long as it's of one kind.)
			const kind = [ 'plaza', 'sun', 'steps', 'long', 'lawn', 'hall' ].includes( zone ) ? 'panel' : 'bars';
			if ( bare ) railed[ side ] = null;
			else {

				if ( railed[ side ]?.kind !== kind ) { railed[ side ] = { kind, line: [ [ d0, side * ( a.half - 0.2 ), TOP ] ] }; rails[ kind ].push( railed[ side ].line ); }
				railed[ side ].line.push( [ d1, side * ( b.half - 0.2 ), TOP ] );

			}

		}

		// --- its underside, as the street sees it: joists from girder to girder, and two beams along.
		if ( ! low ) {

			parts.quad( [ d0, - 0.75, - a.half ], [ d1, - 0.75, - b.half ], [ d1, - 0.75, hole ? stop : b.half ], [ d0, - 0.75, hole ? stop : a.half ], [ 0, - 1, 0 ], SHADE );
			cross( parts, mid - 0.14, mid + 0.14, - a.half, hole ? stop : a.half, UNDER + 0.15, - 0.75, DARK );
			for ( const share of hole ? [ - 0.33 ] : [ - 0.33, 0.33 ] ) strut( parts, d0, d1, share * a.half, share * b.half, 0.12, - 1.4, - 0.75, DARK, false );

		}

	}

	// --- its columns, in pairs, with a girder from one to the other.
	for ( const [ d, s0, s1 ] of it.posts ) if ( here( d ) ) {

		for ( const s of [ s0, s1 ] ) {

			const foot = under( d, s );
			parts.box( d - 0.26, d + 0.26, foot + 0.3, UNDER, s - 0.24, s + 0.24, STEEL, { under: false } );
			// (Built up of plates: a groove down each face.)
			for ( const side of [ - 1, 1 ] ) parts.quad( [ d - 0.12, foot + 0.45, s + side * 0.245 ], [ d + 0.12, foot + 0.45, s + side * 0.245 ], [ d + 0.12, UNDER - 1, s + side * 0.245 ], [ d - 0.12, UNDER - 1, s + side * 0.245 ], [ 0, 0, side ], DARK );
			parts.box( d - 0.5, d + 0.5, foot - 0.4, foot + 0.32, s - 0.46, s + 0.46, PLINTH, { under: false } );
			const way = Math.sign( s0 + s1 - 2 * s ) || 1;
			parts.beam( [ d, UNDER - 0.55, s + way * 1.5 ], [ d, UNDER - 1.9, s + way * 0.2 ], 0.2, 0.2, STEEL );
			for ( const go of [ - 1, 1 ] ) parts.beam( [ d + go * 1.3, UNDER + 0.05, s ], [ d + go * 0.2, UNDER - 1.2, s ], 0.18, 0.18, STEEL );

		}
		const h = it.at( d ).half;
		cross( parts, d - 0.22, d + 0.22, - h + 0.1, h - 0.1, UNDER - 0.75, UNDER, STEEL, true );

	}

	for ( const hole of holes ) if ( here( ( hole.from + hole.to ) / 2 ) ) ( hole.down ? window : lawnSteps )( parts, rails, it, hole );
	seats( parts, it, here );
	for ( const stair of it.stairs ) if ( here( stair[ 0 ] ) ) stairs( parts, rails, it, stair, under );
	for ( const k of [ 0, 1 ] ) if ( it.ends[ k ] && here( k ? it.to : from ) ) endOf( parts, rails, it, k ? it.to : from, k ? 1 : - 1, under );

	const meshes = parts.meshes( steelPaint(), `${ run.id }-steel` );
	meshes.push( ...planks.mesh( `${ run.id }-walk`, planked ), ...beds.mesh( `${ run.id }-beds`, turf ) );
	const flat = () => 0;
	if ( rails.panel.length ) meshes.push( railing( place, flat, rails.panel, 0.92, barred( panel, RAIL ), `${ run.id }-railing` ) );
	if ( rails.bars.length ) meshes.push( railing( place, flat, rails.bars, 0.92, barred( bars, RAIL ), `${ run.id }-railing` ) );
	if ( rails.steel.length ) meshes.push( railing( place, flat, rails.steel, 1.05, barred( bars, 0x8d9390 ), `${ run.id }-flyover-railing` ) );
	for ( const mesh of meshes ) { mesh.castShadow = ! /railing/.test( mesh.name ); mesh.receiveShadow = true; group.add( mesh ); }
	return group;

}

// A thin beam along it: its sides, and its top or its underside.
function strut( parts, d0, d1, s0, s1, thick, y0, y1, hex, top = true ) {

	for ( const side of [ - 1, 1 ] ) parts.quad( [ d0, y0, s0 + side * thick ], [ d1, y0, s1 + side * thick ], [ d1, y1, s1 + side * thick ], [ d0, y1, s0 + side * thick ], [ 0, 0, side ], hex );
	const y = top ? y1 : y0;
	parts.quad( [ d0, y, s0 - thick ], [ d1, y, s1 - thick ], [ d1, y, s1 + thick ], [ d0, y, s0 + thick ], [ 0, top ? 1 : - 1, 0 ], hex );

}

// A beam across it, seen from below.
function cross( parts, d0, d1, s0, s1, y0, y1, hex, ends = false ) {

	for ( const [ d, way ] of [ [ d0, - 1 ], [ d1, 1 ] ] ) parts.quad( [ d, y0, s0 ], [ d, y0, s1 ], [ d, y1, s1 ], [ d, y1, s0 ], [ way, 0, 0 ], hex );
	parts.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y0, s1 ], [ d0, y0, s1 ], [ 0, - 1, 0 ], hex );
	if ( ends ) for ( const [ s, way ] of [ [ s0, - 1 ], [ s1, 1 ] ] ) parts.quad( [ d0, y0, s ], [ d1, y0, s ], [ d1, y1, s ], [ d0, y1, s ], [ 0, 0, way ], hex );

}

// A girder's flange, standing out of its web.
function flange( parts, d0, d1, s0, s1, side, y0, y1 ) {

	const w = 0.17 * side;
	parts.quad( [ d0, y1, s0 ], [ d1, y1, s1 ], [ d1, y1, s1 + w ], [ d0, y1, s0 + w ], [ 0, 1, 0 ], STEEL );
	parts.quad( [ d0, y0, s0 - w ], [ d1, y0, s1 - w ], [ d1, y0, s1 + w ], [ d0, y0, s0 + w ], [ 0, - 1, 0 ], DARK );
	parts.quad( [ d0, y0, s0 + w ], [ d1, y0, s1 + w ], [ d1, y1, s1 + w ], [ d0, y1, s0 + w ], [ 0, 0, side ], STEEL );

}

// The flyover: a grate of steel on posts, up over the plants.
function flyover( parts, rails, { a, b, i, lo, hi } ) {

	const w0 = lo * PLANK, w1 = hi * PLANK, y0 = a.plan.lift, y1 = b.plan.lift;
	for ( const [ w, side ] of [ [ w0, - 1 ], [ w1, 1 ] ] ) {

		parts.quad( [ a.d, y0 - 0.32, a.walk + w ], [ b.d, y1 - 0.32, b.walk + w ], [ b.d, y1 + 0.04, b.walk + w ], [ a.d, y0 + 0.04, a.walk + w ], [ 0, 0, side ], GRATE );
		if ( y0 + y1 > 0.7 ) rails.steel.push( [ [ a.d, a.walk + w - side * 0.05, y0 ], [ b.d, b.walk + w - side * 0.05, y1 ] ] );

	}
	parts.quad( [ a.d, y0 - 0.1, a.walk + w0 ], [ b.d, y1 - 0.1, b.walk + w0 ], [ b.d, y1 - 0.1, b.walk + w1 ], [ a.d, y0 - 0.1, a.walk + w1 ], [ 0, - 1, 0 ], SHADE );
	if ( i % 2 === 0 && y0 > 0.6 ) for ( const w of [ w0 + 0.3, w1 - 0.3 ] ) parts.box( a.d - 0.07, a.d + 0.07, - 0.05, y0 - 0.1, a.walk + w - 0.07, a.walk + w + 0.07, GRATE, { under: false } );

}

// Where the seats over the avenue begin, across it.
const holeEdge = p => - p.half * 0.12;

// The square over the avenue: timber seats stepping down through the deck to a window as long as they are.
function window( parts, rails, it, { from, to } ) {

	const p = it.at( ( from + to ) / 2 ), s0 = holeEdge( p ), s1 = p.half, ROWS = 6, DROP = 0.41, wide = ( s1 - s0 - 0.9 ) / ROWS, low = - ROWS * DROP;
	// (Drawn a few metres at a time: it bends with the park.)
	const cuts = Math.round( ( to - from ) / 3 ), at = k => from + ( to - from ) * k / cuts;
	for ( let k = 0; k < cuts; k ++ ) {

		const d0 = at( k ), d1 = at( k + 1 );
		for ( let r = 0; r < ROWS; r ++ ) {

			const s = s0 + r * wide, y = - r * DROP, out = r === ROWS - 1 ? s1 : s + wide;
			parts.quad( [ d0, y, s ], [ d1, y, s ], [ d1, y - DROP, s ], [ d0, y - DROP, s ], [ 0, 0, 1 ], 0x86663f );
			parts.quad( [ d0, y - DROP, s ], [ d1, y - DROP, s ], [ d1, y - DROP, out ], [ d0, y - DROP, out ], [ 0, 1, 0 ], r % 2 ? TIMBER : 0xa27e57 );

		}
		// Its underside, a sill and the window's frame. (No glass: you look straight through.)
		parts.quad( [ d0, low - 0.35, s0 ], [ d1, low - 0.35, s0 ], [ d1, low - 0.35, s1 ], [ d0, low - 0.35, s1 ], [ 0, - 1, 0 ], SHADE );
		parts.box( d0, d1, low - 0.35, low + 0.25, s1 - 0.12, s1 + 0.12, STEEL );
		parts.box( d0 - 0.09, d0 + 0.09, low, - 0.1, s1 - 0.12, s1 + 0.1, STEEL, { under: false } );
		// (The way down among them: smaller steps.)
		if ( k === 1 || k === cuts - 2 ) for ( let r = 0; r < ROWS; r ++ ) parts.box( d0 + 0.9, d0 + 2.1, - ( r + 1 ) * DROP, - ( r + 0.5 ) * DROP, s0 + r * wide, s0 + ( r + 0.5 ) * wide, WEATHERED, { under: false } );

	}
	for ( const [ d, way ] of [ [ from, 1 ], [ to, - 1 ] ] ) {

		parts.quad( [ d, low - 0.35, s0 ], [ d, low - 0.35, s1 ], [ d, 0, s1 ], [ d, 0, s0 ], [ way, 0, 0 ], 0x8a6a45 );
		parts.quad( [ d, low - 0.35, s0 ], [ d, low - 0.35, s1 ], [ d, 0, s1 ], [ d, 0, s0 ], [ - way, 0, 0 ], STEEL );
		rails.steel.push( [ [ d - way * 0.05, s0, 0 ], [ d - way * 0.05, s1 - 0.3, 0 ] ] );

	}
	parts.quad( [ from, low - 0.35, s0 ], [ to, low - 0.35, s0 ], [ to, 0, s0 ], [ from, 0, s0 ], [ 0, 0, - 1 ], STEEL );

}

// The seats at the head of the lawn: timber salvaged from a warehouse, looking down it.
function lawnSteps( parts, rails, it, { from, to } ) {

	const p = it.at( from ), s0 = p.walk + 2.4, s1 = p.half - 0.75, ROWS = 6, deep = ( to - from ) / ROWS;
	if ( s1 - s0 < 2 ) return;
	for ( let r = 0; r < ROWS; r ++ ) parts.box( from + r * deep, to, - 0.02 + r * 0.38, ( r + 1 ) * 0.38, s0, s1, r % 2 ? TIMBER : WEATHERED, { under: false } );

}

// Its benches: a plank of the walk that peels up out of it and turns to timber; the chaises of the sundeck; the long bench.
function seats( parts, it, here ) {

	for ( let slot = Math.ceil( it.from / 7 ); slot * 7 < it.to - 3; slot ++ ) {

		const d = slot * 7 + 1, p = it.at( d ), plan = across( it.line, d, p.half, p.walk ), side = slot % 2 ? 1 : - 1;
		if ( ! here( d ) || ! here( d + 2.6 ) || it.open.some( ( [ , a, b ] ) => d + 2.6 > a && d < b ) ) continue;
		const flat = Math.abs( it.at( d + 3 ).h - p.h ) < 0.08;
		if ( plan.zone === 'sun' ) {

			// (Facing the river, their backs to the walk.)
			for ( const more of [ 0, 2.4, 4.8 ] ) if ( here( d + more + 1.5 ) ) chaise( parts, d + more, - p.half + 1.5 );
			continue;

		}
		if ( ! flat || plan.zone === 'fly' || plan.zone === 'hall' || plan.zone === 'long' || plan.zone === 'lawn' || chance( slot, 7 ) < ( plan.zone === 'wild' ? 0.5 : 0.22 ) || stepsOf( it.line ).some( hole => d + 3 > hole.from - 1 && d < hole.to + 1 ) ) continue;
		const edge = p.walk + ( side < 0 ? plan.lo : plan.hi ) * PLANK, s = edge - side * 0.32;
		peel( parts, d, s, chance( slot, 8 ) < 0.5 ? 1 : - 1, chance( slot, 9 ) < 0.45 ? side : 0 );

	}
	// The long bench, round the bend: all timber.
	it.line.zones.forEach( ( [ to, zone ], i ) => {

		if ( zone !== 'long' ) return;
		const from = it.line.zones[ i - 1 ][ 0 ] + 3;
		for ( let d = from; d < to - 5; d += 3 ) {

			if ( ! here( d ) || ! here( d + 3 ) ) continue;
			const p = it.at( d + 1.5 ), s = Math.max( - p.half + 1.4, p.walk + across( it.line, d, p.half, p.walk ).lo * PLANK - 0.55 );
			parts.quad( [ d, 0.45, s - 0.42 ], [ d + 3, 0.45, s - 0.42 ], [ d + 3, 0.45, s + 0.42 ], [ d, 0.45, s + 0.42 ], [ 0, 1, 0 ], TIMBER );
			parts.quad( [ d, 0, s + 0.3 ], [ d + 3, 0, s + 0.3 ], [ d + 3, 0.45, s + 0.42 ], [ d, 0.45, s + 0.42 ], [ 0, 0, 1 ], 0x7d5d3b );
			parts.quad( [ d, - 0.05, s - 0.42 ], [ d + 3, - 0.05, s - 0.42 ], [ d + 3, 0.8, s - 0.52 ], [ d, 0.8, s - 0.52 ], [ 0, 0, - 1 ], 0x7d5d3b );
			parts.quad( [ d, 0.45, s - 0.42 ], [ d + 3, 0.45, s - 0.42 ], [ d + 3, 0.8, s - 0.52 ], [ d, 0.8, s - 0.52 ], [ 0, 0, 1 ], WEATHERED );

		}

	} );

}

function peel( parts, d, s, way, back ) {

	const [ a, b ] = way > 0 ? [ d, d + 2.6 ] : [ d + 2.6, d ], at = t => a + ( b - a ) * t, w = 0.24, y = 0.43;
	// The stone, up out of the walk; the seat, three planks; its foot.
	parts.quad( [ at( 0 ), 0.01, s - w ], [ at( 0 ), 0.01, s + w ], [ at( 0.3 ), y, s + w ], [ at( 0.3 ), y, s - w ], [ 0, 1, 0 ], STONE );
	for ( const side of [ - 1, 1 ] ) parts.quad( [ at( 0 ), 0, s + side * w ], [ at( 0.14 ), 0, s + side * w ], [ at( 0.3 ), y, s + side * w ], [ at( 0.28 ), y, s + side * w ], [ 0, 0, side ], STONE );
	const lo = Math.min( at( 0.3 ), at( 1 ) ), hi = Math.max( at( 0.3 ), at( 1 ) );
	for ( const k of [ - 1, 0, 1 ] ) parts.box( lo, hi, y - 0.06, y, s + k * 0.17 - 0.07, s + k * 0.17 + 0.07, TIMBER, { under: false } );
	const f = at( 0.94 );
	parts.box( f - 0.05, f + 0.05, 0, y - 0.06, s - 0.2, s + 0.2, STONE, { under: false } );
	if ( back ) parts.box( lo, hi, y + 0.14, y + 0.42, s + back * 0.26, s + back * 0.31, TIMBER, { under: true } );

}

function chaise( parts, d, s ) {

	parts.box( d, d + 1.9, 0.02, 0.3, s - 0.85, s + 0.35, TIMBER, { under: false } );
	parts.quad( [ d, 0.3, s + 0.2 ], [ d + 1.9, 0.3, s + 0.2 ], [ d + 1.9, 0.86, s + 0.95 ], [ d, 0.86, s + 0.95 ], [ 0, 1, - 1 ], TIMBER );
	parts.quad( [ d, 0.02, s + 0.35 ], [ d + 1.9, 0.02, s + 0.35 ], [ d + 1.9, 0.86, s + 0.95 ], [ d, 0.86, s + 0.95 ], [ 0, - 1, 1 ], 0x7d5d3b );

}

// A stair down beside it to the street.
function stairs( parts, rails, it, [ d, side, go ], under ) {

	const edge = p => it.at( p ).half * side, W = 1.9, foot = under( d + go * 16, edge( d + go * 16 ) + side * 1.4 ), STEPS = Math.max( 8, Math.round( - foot / 0.172 ) ), rise = foot / STEPS, run = 17 / STEPS;
	const s = ( p, k ) => edge( p ) + side * ( 0.35 + k * W );
	// A landing at the top, beside the walk.
	const l0 = Math.min( d, d - go * 1.8 ), l1 = Math.max( d, d - go * 1.8 );
	parts.box( l0, l1, - 0.25, 0, Math.min( edge( d ), s( d, 1 ) ), Math.max( edge( d ), s( d, 1 ) ), GRATE );
	rails.steel.push( [ [ d, s( d, 1 ), 0 ], [ d - go * 1.8, s( d, 1 ), 0 ], [ d - go * 1.8, edge( d ) - side * 0.2, 0 ] ] );
	// (Its heights are from the walk over each spot: the walk's own slope is taken off.)
	const base = it.at( d ).h, y = ( p, high ) => high + base - it.at( p ).h, down = foot + it.at( d + go * 16 ).h - base;
	const each = down / STEPS;
	for ( let k = 0; k < STEPS; k ++ ) {

		const p = d + go * k * run, q = p + go * run, h = each * ( k + 1 );
		parts.quad( [ p, y( p, h - each ), s( p, 0 ) ], [ p, y( p, h - each ), s( p, 1 ) ], [ p, y( p, h ), s( p, 1 ) ], [ p, y( p, h ), s( p, 0 ) ], [ go, 0, 0 ], 0x6a706d );
		parts.quad( [ p, y( p, h ), s( p, 0 ) ], [ q, y( q, h ), s( q, 0 ) ], [ q, y( q, h ), s( q, 1 ) ], [ p, y( p, h ), s( p, 1 ) ], [ 0, 1, 0 ], GRATE );

	}
	for ( let k = 0; k < 6; k ++ ) {

		const p = d + go * k * 17 / 6, q = d + go * ( k + 1 ) * 17 / 6, h = down * k / 6, g = down * ( k + 1 ) / 6;
		for ( const [ w, out ] of [ [ 0, - 1 ], [ 1, 1 ] ] ) {

			for ( const face of [ 1, - 1 ] ) parts.quad( [ p, y( p, h - 0.42 ), s( p, w ) ], [ q, y( q, g - 0.42 ), s( q, w ) ], [ q, y( q, g + 0.06 ), s( q, w ) ], [ p, y( p, h + 0.06 ), s( p, w ) ], [ 0, 0, out * side * face ], STEEL );
			rails.steel.push( [ [ p, s( p, w ), y( p, h ) ], [ q, s( q, w ), y( q, g ) ] ] );

		}
		parts.quad( [ p, y( p, h - 0.3 ), s( p, 0 ) ], [ q, y( q, g - 0.3 ), s( q, 0 ) ], [ q, y( q, g - 0.3 ), s( q, 1 ) ], [ p, y( p, h - 0.3 ), s( p, 1 ) ], [ 0, - 1, 0 ], SHADE );

	}
	// A pair of posts half way.
	const m = d + go * 8.5;
	for ( const w of [ 0.06, 0.94 ] ) parts.box( m - 0.12, m + 0.12, under( m, s( m, w ) ), y( m, down / 2 ) - 0.2, s( m, w ) - 0.12, s( m, w ) + 0.12, STEEL, { under: false } );

}

// Where it stops: cut off square, its girders' ends to see and a railing across; or down on the street, and open.
function endOf( parts, rails, it, d, way, under ) {

	const p = it.at( d );
	if ( - under( d, 0 ) < 1.5 ) return;
	parts.quad( [ d, UNDER, - p.half ], [ d, UNDER, p.half ], [ d, 0, p.half ], [ d, 0, - p.half ], [ way, 0, 0 ], STEEL );
	const [ d0, d1 ] = way < 0 ? [ d, d + 0.3 ] : [ d - 0.3, d ];
	parts.box( d0, d1, - 0.05, TOP, - p.half, p.half, STEEL, { under: false } );
	for ( const share of [ - 0.66, - 0.33, 0, 0.33, 0.66 ] ) parts.box( Math.min( d, d + way * 0.16 ), Math.max( d, d + way * 0.16 ), UNDER, 0.1, share * p.half - 0.05, share * p.half + 0.05, DARK );
	const at = d - way * 0.15;
	rails.panel.push( [ [ at, - p.half + 0.2, TOP ], [ at, p.half - 0.2, TOP ] ] );

}

// The walk's planks: strips along it with the joints between them as a picture, and the points they end in.
class Planks {

	constructor( place ) { Object.assign( this, { place, position: [], uv: [], index: [] } ); }

	corner( d, y, s, across = PLANK * 4, along = 4.8 ) { const p = this.place( [ d, y, s ] ); this.position.push( p.x, p.y, p.z ); this.uv.push( s / across, d / along ); return this.position.length / 3 - 1; }

	// (The scene's x is west: turned so that they face up.)
	face( a, b, c ) {

		const P = this.position, x = ( i, k ) => P[ i * 3 + k ], up = ( x( b, 2 ) - x( a, 2 ) ) * ( x( c, 0 ) - x( a, 0 ) ) - ( x( b, 0 ) - x( a, 0 ) ) * ( x( c, 2 ) - x( a, 2 ) );
		this.index.push( a, ...up > 0 ? [ b, c ] : [ c, b ] );

	}

	strip( d0, d1, lo, hi, up ) {

		if ( hi[ 0 ] - lo[ 0 ] < 0.05 ) return;
		const a = this.corner( d0, up[ 0 ], lo[ 0 ] ), b = this.corner( d1, up[ 1 ], lo[ 1 ] ), c = this.corner( d1, up[ 1 ], hi[ 1 ] ), d = this.corner( d0, up[ 0 ], hi[ 0 ] );
		this.face( a, b, c );
		this.face( a, c, d );

	}

	// One that thins out to a point, along its inner side.
	finger( d, tip, s0, s1, far, t ) { this.face( this.corner( d, 0, s0 ), this.corner( d, 0, s1 ), this.corner( tip, - 0.015, s0 + ( far - s0 ) * t ) ); }

	mesh( name, material ) {

		if ( ! this.index.length ) return [];
		const geometry = new BufferGeometry(), n = this.position.length / 3;
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		const up = new Int8Array( n * 4 );
		for ( let i = 1; i < up.length; i += 4 ) up[ i ] = 127;
		geometry.setAttribute( 'normal', new BufferAttribute( up, 4, true ) );
		if ( this.color ) geometry.setAttribute( 'color', new BufferAttribute( new Uint8Array( this.color ), 4, true ) );
		geometry.setIndex( this.index );
		return [ Object.assign( new Mesh( geometry, material() ), { name } ) ];

	}

}

// The beds' ground, each corner of a colour of its own.
class Beds extends Planks {

	constructor( place ) { super( place ); this.color = []; }

	slab( ...corners ) {

		const [ a, b, c, d ] = corners.map( ( [ along, y, s, hex ] ) => { const [ red, green, blue ] = tint( hex ); this.color.push( red, green, blue, 255 ); return this.corner( along, y, s, 2.6, 2.6 ); } );
		this.face( a, b, c );
		this.face( a, c, d );

	}

}

const paints = new Map();
const tint = hex => { if ( ! paints.has( hex ) ) { const c = new Color( hex ); paints.set( hex, [ c.r, c.g, c.b ].map( v => Math.round( v * 255 ) ) ); } return paints.get( hex ); };

// Short grass, or stones: 2.6 m of it, light and dark in specks and patches, to be tinted.
let sod = null;
function turf() {

	if ( sod ) return sod;
	const N = 128, data = new Uint8Array( N * N * 4 ), blur = ( x, y, size, k ) => {

		const u = x / size, v = y / size, i = Math.floor( u ), j = Math.floor( v ), n = N / size, at = ( p, q ) => chance( ( p % n ) * 7.3 + k, ( q % n ) * 3.9 + k ), f = u - i, g = v - j;
		return ( at( i, j ) * ( 1 - f ) + at( i + 1, j ) * f ) * ( 1 - g ) + ( at( i, j + 1 ) * ( 1 - f ) + at( i + 1, j + 1 ) * f ) * g;

	};
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		const v = 150 + 62 * blur( x, y, 32, 1 ) + 58 * ( blur( x, y, 2, 2 ) - 0.5 ) + 42 * ( chance( x * 5.7, y * 2.3 ) - 0.5 );
		data.set( [ Math.min( 255, v * 1.02 ), Math.min( 255, v ), Math.min( 255, v * 0.94 ), 255 ], ( y * N + x ) * 4 );

	}
	const map = new DataTexture( data, N, N );
	Object.assign( map, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
	return sod = new MeshStandardMaterial( { map, vertexColors: true, roughness: 1, metalness: 0 } );

}

// Four planks across and 4.8 m along: pale concrete with stones in it, the joints between dark, their ends staggered.
let made = null;
function planked() {

	if ( made ) return made;
	const W = 128, H = 256, data = new Uint8Array( W * H * 4 );
	for ( let y = 0; y < H; y ++ ) for ( let x = 0; x < W; x ++ ) {

		const plank = x >> 5, end = ( y + [ 0, 118, 52, 190 ][ plank ] ) % 256, joint = x % 32 < 2 || end < 2;
		const grain = chance( x * 3.1, y * 1.7 ), shade = 178 + ( chance( plank, Math.floor( ( y + [ 0, 118, 52, 190 ][ plank ] ) / 256 ) + 9 ) - 0.5 ) * 14 + ( grain - 0.5 ) * 26 - ( grain > 0.965 ? 38 : 0 );
		data.set( joint ? [ 92, 88, 78, 255 ] : [ shade, shade * 0.98, shade * 0.93, 255 ], ( y * W + x ) * 4 );

	}
	const map = new DataTexture( data, W, H );
	Object.assign( map, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
	return made = new MeshStandardMaterial( { map, roughness: 0.85, metalness: 0 } );

}
