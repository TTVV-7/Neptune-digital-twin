import { Group, MeshLambertMaterial, Vector2 } from 'three';
import { deckGrid } from './deck-joints.js';
import { Solid } from './district.js';
import { riverPiers } from './river-bridges.js';
import { whole } from './slices.js';

// What holds the bridges and overpasses up (build.js draws only their decks), a kind per bridge
// from its size and what it crosses:
// - piers under most: a single column with a hammerhead cap, a pair of columns under a cap beam
//   (the wider ones), or a wall pier, a set every 20-30 m, none standing in a street passing under;
// - an arch under a high one over a valley or the water: two ribs from bank to bank, columns up
//   from them to the deck;
// - a steel truss over a long water crossing: two Warren trusses above the deck, braced across;
// - a footbridge: slim steel columns, handrails on posts;
// - where each comes down: an abutment wall across under the deck's end, wing walls back from it;
// - street lamps along the bigger ones.
// The named bridges with their own models (the city's `bridges`) are left alone. One mesh.

const CONCRETE = 0xa9a8a3, STEEL = 0x4f6f6a, RAIL = 0x5a5e63;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * @param city the city's file (its roads: [ line (dm), width, kind, deck heights (dm) ])
 * @param at the ground's height at (east, north)
 * @param under (east, north) => true on or by a street that isn't a bridge (build.js's roadGrid of those)
 * @param built whether a spot is in a building
 */
export const buildBridges = ( ...args ) => whole( bridgeParts( ...args ) );

// The same, a part at a time (slices.js).
export function* bridgeParts( city, at, { under = () => false, built = () => false } = {} ) {

	const group = new Group();
	group.name = 'bridgeworks';
	const solid = new Solid();
	const count = { piers: 0, arch: 0, truss: 0, foot: 0, abutments: 0, lamps: 0 }, spots = [], lamps = [];
	const others = deckGrid( city.roads );
	const own = ( city.bridges ?? [] ).map( b => b.line ).filter( Boolean );
	const nearOwn = ( e, n ) => own.some( ( [ x0, y0, x1, y1 ] ) => {

		const dx = x1 - x0, dy = y1 - y0, t = Math.min( 1, Math.max( 0, ( ( e - x0 ) * dx + ( n - y0 ) * dy ) / ( dx * dx + dy * dy ) ) );
		return Math.hypot( e - x0 - dx * t, n - y0 - dy * t ) < 60;

	} );

	// A beam between two points ([ east, height, north ]), `wide` across and `deep` up.
	const beam = ( a, b, wide, deep, hex ) => {

		const dx = b[ 0 ] - a[ 0 ], dz = b[ 2 ] - a[ 2 ], flat = Math.hypot( dx, dz ) || 1e-6;
		const sx = - dz / flat * wide / 2, sz = dx / flat * wide / 2;
		const P = ( p, s, h ) => [ - ( p[ 0 ] + sx * s ), p[ 1 ] + h * deep / 2, p[ 2 ] + sz * s ];
		solid.quad( P( a, - 1, 1 ), P( b, - 1, 1 ), P( b, 1, 1 ), P( a, 1, 1 ), [ 0, 1, 0 ], hex );
		solid.quad( P( a, - 1, - 1 ), P( b, - 1, - 1 ), P( b, 1, - 1 ), P( a, 1, - 1 ), [ 0, - 1, 0 ], hex, 0.7 );
		solid.quad( P( a, 1, - 1 ), P( b, 1, - 1 ), P( b, 1, 1 ), P( a, 1, 1 ), [ - sx, 0, sz ], hex, 0.9 );
		solid.quad( P( a, - 1, - 1 ), P( b, - 1, - 1 ), P( b, - 1, 1 ), P( a, - 1, 1 ), [ sx, 0, - sz ], hex, 0.8 );

	};

	for ( const [ index, [ line, width, kind, heights, walks, ramp, bored ] ] of city.roads.entries() ) {

		// (A ramp up to a bridge stands on its own walls: build.js's. A tunnel: tunnels.js's.)
		// (2: one with a model, or a shape, of its own; a pier too, whose piles are its model's: whiterock.py.)
		if ( ! heights || line.length < 4 || ramp || bored || walks === 2 || city.piers?.includes( index ) ) continue;
		// Its line, the length along it to each point, its deck's height there.
		const pts = [], along = [ 0 ];
		for ( let i = 0; i < line.length; i += 2 ) pts.push( new Vector2( line[ i ] / 10, line[ i + 1 ] / 10 ) );
		for ( let i = 1; i < pts.length; i ++ ) along.push( along[ i - 1 ] + pts[ i ].distanceTo( pts[ i - 1 ] ) );
		const length = along[ along.length - 1 ];
		yield;
		if ( length < 12 || nearOwn( pts[ pts.length >> 1 ].x, pts[ pts.length >> 1 ].y ) ) continue;
		const where = s => {

			let i = 1;
			while ( i < along.length - 1 && along[ i ] < s ) i ++;
			const t = Math.min( 1, Math.max( 0, ( s - along[ i - 1 ] ) / Math.max( 0.01, along[ i ] - along[ i - 1 ] ) ) );
			const a = pts[ i - 1 ], b = pts[ i ], dir = b.clone().sub( a ).normalize();
			const e = a.x + ( b.x - a.x ) * t, n = a.y + ( b.y - a.y ) * t;
			const raw = at( e, n ), wet = raw < 0.1;
			return { e, n, dir, y: ( heights[ i - 1 ] + ( heights[ i ] - heights[ i - 1 ] ) * t ) / 10, ground: wet ? - 1.5 : raw, wet };

		};

		// The stretches of it that stand clear of the ground.
		const STEP = 2, stretches = [];
		let open = null;
		for ( let s = 0; s <= length; s += STEP ) {

			const w = where( s ), clear = w.y - w.ground > 2.4;
			if ( clear && ! open ) open = { s0: s, s1: s, wet: 0, steps: 0, high: 0, w0: null, w1: null };
			if ( clear ) { open.s1 = s; open.steps ++; open.wet += w.wet ? 1 : 0; if ( w.wet ) { open.w0 ??= s; open.w1 = s; } open.high = Math.max( open.high, w.y - Math.max( 0, w.ground ) ); }
			if ( ( ! clear || s + STEP > length ) && open ) { stretches.push( open ); open = null; }

		}

		const foot = kind === 'path';
		const half = width / 2;
		const side = ( w, s ) => [ w.e + w.dir.y * s, w.n - w.dir.x * s ];
		for ( const [ k, st ] of stretches.entries() ) {

			const span = st.s1 - st.s0, seed = index * 13 + k, wetRun = st.wet * STEP;
			if ( span < 8 ) continue;
			let type = foot ? 'foot' : wetRun > 60 && width >= 7 ? ( hash( seed, 1 ) < 0.5 ? 'truss' : st.high > 7 ? 'arch' : 'piers' ) : st.high > 6 && st.high < 24 && span > 30 && span < 150 && hash( seed, 1 ) < 0.3 ? 'arch' : 'piers';
			// (Over a wide water, the truss or arch spans the water; piers carry the rest.)
			const m0 = wetRun > 60 ? Math.max( st.s0, st.w0 - 10 ) : st.s0, m1 = wetRun > 60 ? Math.min( st.s1, st.w1 + 10 ) : st.s1, main = m1 - m0;
			// An arch's rib a part of the way along it: a parabola from end to end, its crown just under the deck.
			const rib = t => {

				const w = where( m0 + main * t ), a = where( m0 ), b = where( m1 ), crown = where( ( m0 + m1 ) / 2 );
				const spring0 = Math.max( a.ground, a.y - st.high ), spring1 = Math.max( b.ground, b.y - st.high );
				const base = spring0 + ( spring1 - spring0 ) * t, rise = crown.y - 1.6 - ( spring0 + spring1 ) / 2;
				return { w, y: Math.min( w.y - 1.5, base + rise * 4 * t * ( 1 - t ) ) };

			};

			const pieces = Math.max( 8, Math.round( main / 6 ) );
			// (No arch whose ribs come down in a street, or low over one: columns, which keep out of it.)
			if ( type === 'arch' ) for ( let i = 0; i <= pieces; i ++ ) {

				const { w, y } = rib( i / pieces );
				if ( ! w.wet && y - w.ground < 5.5 && [ - 0.7, 0.7 ].some( s => under( ...side( w, s * half ), 0.8 ) ) ) type = 'piers';

			}

			if ( span > 50 && spots.length < 40 ) { const w = where( ( m0 + m1 ) / 2 ); spots.push( [ type, Math.round( w.e + w.dir.y * 70 ), Math.round( w.n - w.dir.x * 70 ), Math.round( Math.atan2( - w.dir.y, w.dir.x ) * 100 ) / 100, Math.round( w.y ) ] ); }
			count[ type ] ++;

			// Abutments: a wall across under each end, wing walls back along the bank.
			if ( ! foot ) for ( const [ s, back ] of [ [ st.s0, - 1 ], [ st.s1, 1 ] ] ) {

				const w = where( s );
				// (Not where it only goes on into the next piece of the same deck: `s` counts in steps.)
				if ( w.wet || s < 1 || s > length - STEP || ( city.drive || w.y - w.ground > 4 ) && under( w.e, w.n, half ) ) continue;
				solid.box( w.e, w.n, w.ground - 0.5, w.y - 0.9, w.dir, 0.5, half + 0.3, CONCRETE );
				for ( const sgn of [ - 1, 1 ] ) {

					const [ e, n ] = side( w, sgn * ( half + 0.3 ) );
					solid.box( e + w.dir.x * back * 2.5, n + w.dir.y * back * 2.5, w.ground - 0.5, w.y - 0.2, w.dir, 2.5, 0.3, CONCRETE );

				}

				count.abutments ++;

			}

			{

				// (A truss carries a long span: its piers are few and heavy.)
				const gap = foot ? 14 : 20 + hash( seed, 2 ) * 10;
				const sets = Math.max( 0, Math.round( span / gap ) - 1 );
				const usual = foot ? 3 : width >= 12 ? 1 : Math.floor( hash( seed, 3 ) * 3 );
				// Where one's feet are across the deck, and how much room each takes: a single column, two or three, a wall, a foot bridge's post.
				const columns = width >= 16 ? 3 : 2;
				const FEET = [ [ [ 0, 1.5 ] ], Array.from( { length: columns }, ( _, c ) => [ ( c / ( columns - 1 ) - 0.5 ) * width * 0.66, 1 ] ), [ - 0.8, 0, 0.8 ].map( s => [ s * half, 0.8 ] ), [ [ 0, 1.5 ] ] ];
				const free = ( w, feet ) => ! feet.some( ( [ s, room ] ) => { const [ e, n ] = side( w, s ); return under( e, n, room ) || built( e, n ) || others.below( e, n, w.y, index ); } );
				for ( let i = 1; i <= sets; i ++ ) {

					const s = st.s0 + span * i / ( sets + 1 );
					let w = where( s ), form = usual;
					if ( type === 'arch' && s > m0 - 4 && s < m1 + 4 ) continue;
					// (Not in a street under it: along a little either way, or one column where there's no room for more.)
					search: for ( form of usual === 0 || foot ? [ usual ] : [ usual, 0 ] ) for ( const shift of [ 0, 5, - 5, 9, - 9 ] ) {

						w = where( s + shift );
						if ( free( w, FEET[ form ] ) ) break search;
						w = null;

					}

					if ( ! w || w.y - w.ground < 2.4 ) continue;
					const top = w.y - 1, base = w.ground - 0.6;
					if ( form === 3 ) solid.box( w.e, w.n, base, top, w.dir, 0.16, 0.16, STEEL );
					else if ( form === 0 ) {

						// A single column, its cap spreading under the deck.
						solid.box( w.e, w.n, base, top - 1.1, w.dir, 0.75, Math.min( 1.1, half * 0.35 ), CONCRETE );
						solid.box( w.e, w.n, top - 1.1, top - 0.55, w.dir, 0.85, half * 0.6, CONCRETE );
						solid.box( w.e, w.n, top - 0.55, top, w.dir, 0.9, half * 0.92, CONCRETE );

					} else if ( form === 1 ) {

						// Columns under a cap beam.
						for ( let c = 0; c < columns; c ++ ) {

							const [ e, n ] = side( w, ( c / ( columns - 1 ) - 0.5 ) * width * 0.66 );
							solid.box( e, n, base, top - 0.9, w.dir, 0.55, 0.55, CONCRETE );

						}

						solid.box( w.e, w.n, top - 0.9, top, w.dir, 0.75, half * 0.95, CONCRETE );

					} else solid.box( w.e, w.n, base, top, w.dir, 0.45, half * 0.8, CONCRETE );
					// (In the water: a footing round it.)
					if ( w.wet && ! foot ) solid.box( w.e, w.n, - 1.5, 0.7, w.dir, 2, half * 0.95 + 0.6, 0x8f8e89 );

				}

			}

			if ( type === 'arch' ) {

				// Two ribs, a parabola from end to end, its crown just under the deck; columns up from them.
				for ( const sgn of [ - 1, 1 ] ) for ( let i = 0; i < pieces; i ++ ) {

					const p = rib( i / pieces ), q = rib( ( i + 1 ) / pieces );
					const [ pe, pn ] = side( p.w, sgn * half * 0.7 ), [ qe, qn ] = side( q.w, sgn * half * 0.7 );
					beam( [ pe, p.y, pn ], [ qe, q.y, qn ], 1, 1.3, CONCRETE );
					if ( i && i % 2 === 0 && p.w.y - 1 - p.y > 0.8 ) solid.box( pe, pn, p.y, p.w.y - 1, p.w.dir, 0.3, 0.3, CONCRETE );

				}

			}

			if ( type === 'truss' ) {

				// A Warren truss each side over the water: chords, diagonals, bracing across the top.
				const bays = Math.max( 4, Math.round( main / 9 ) ), tall = 6.5;
				const node = ( i, sgn, up ) => {

					const w = where( m0 + main * i / bays ), [ e, n ] = side( w, sgn * ( half + 0.35 ) );
					return [ e, w.y + ( up ? tall : 0.4 ), n ];

				};

				for ( let i = 0; i < bays; i ++ ) {

					for ( const sgn of [ - 1, 1 ] ) {

						beam( node( i, sgn, false ), node( i + 1, sgn, false ), 0.4, 0.5, STEEL );
						if ( i > 0 && i < bays - 1 ) beam( node( i, sgn, true ), node( i + 1, sgn, true ), 0.4, 0.45, STEEL );
						// (The end posts lean in; between them the diagonals zigzag.)
						const lowFirst = i % 2 === 0;
						const from = node( i, sgn, i === 0 ? false : ! lowFirst ), to = node( i + 1, sgn, i === bays - 1 ? false : lowFirst );
						if ( i === 0 ) beam( node( 0, sgn, false ), node( 1, sgn, true ), 0.35, 0.4, STEEL );
						else if ( i === bays - 1 ) beam( node( i, sgn, true ), node( i + 1, sgn, false ), 0.35, 0.4, STEEL );
						else beam( from, to, 0.28, 0.32, STEEL );
						if ( i > 0 ) beam( node( i, sgn, false ), node( i, sgn, true ), 0.22, 0.26, STEEL );

					}

					if ( i > 0 ) beam( node( i, - 1, true ), node( i, 1, true ), 0.25, 0.3, STEEL );

				}

			}

			if ( foot ) {

				// Handrails: posts and a rail each side.
				for ( const sgn of [ - 1, 1 ] ) for ( let s = st.s0; s < st.s1; s += 2.5 ) {

					const p = where( s ), q = where( Math.min( st.s1, s + 2.5 ) );
					const [ pe, pn ] = side( p, sgn * ( half - 0.05 ) ), [ qe, qn ] = side( q, sgn * ( half - 0.05 ) );
					solid.box( pe, pn, p.y, p.y + 1.1, p.dir, 0.03, 0.03, RAIL );
					beam( [ pe, p.y + 1.1, pn ], [ qe, q.y + 1.1, qn ], 0.06, 0.06, RAIL );
					beam( [ pe, p.y + 0.55, pn ], [ qe, q.y + 0.55, qn ], 0.03, 0.03, RAIL );

				}

			} else if ( width >= 9 && span > 40 ) {

				// Street lamps, a side then the other.
				let n = 0;
				for ( let s = st.s0 + 12; s < st.s1 - 8; s += 34, n ++ ) {

					const w = where( s ), sgn = n % 2 ? 1 : - 1, [ e, nn ] = side( w, sgn * ( half + 0.1 ) ), [ ae, an ] = side( w, sgn * ( half - 1.9 ) );
					// (Not in the lanes of the carriageway beside it.)
					if ( others.on( e, nn, w.y, index ) ) continue;
					solid.box( e, nn, w.y + 0.9, w.y + 9, w.dir, 0.09, 0.09, RAIL );
					beam( [ e, w.y + 9, nn ], [ ae, w.y + 9.3, an ], 0.1, 0.1, RAIL );
					solid.box( ae, an, w.y + 9.15, w.y + 9.3, w.dir, 0.35, 0.18, 0xe9e6d8 );
					lamps.push( { e: ae, n: an, y: w.y + 1 } );
					count.lamps ++;

				}

			}

		}

	}

	// A river city's own (river-bridges.js, drawn with the landmarks): an iron lamp over each end of each pier.
	for ( const span of city.spans ?? [] ) {

		yield;
		const dir = new Vector2( ...span.dir ), iron = 0x22282a, glow = 0xf4ecd2;
		for ( const [ e, n, y ] of riverPiers( span, city.region ).lamps ) {

			solid.box( e, n, y, y + 0.5, dir, 0.26, 0.26, iron );
			solid.shell( e, n, y + 0.5, y + 3.6, 0.09, 0.06, iron, 6 );
			solid.box( e, n, y + 3.55, y + 3.65, dir, 0.75, 0.05, iron );
			for ( const d of [ - 0.72, 0, 0.72 ] ) {

				const up = y + ( d ? 3.65 : 3.95 );
				solid.shell( e + dir.x * d, n + dir.y * d, up, up + 0.42, 0.11, 0.2, glow, 6 );
				solid.shell( e + dir.x * d, n + dir.y * d, up + 0.42, up + 0.62, 0.23, 0.02, iron, 6 );

			}

			lamps.push( { e, n, y: y + 3 } );
			count.lamps ++;

		}

		count.river = ( count.river ?? 0 ) + 1;

	}

	if ( solid.position.length ) {

		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'bridgeworks' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	return { group, count, spots, lamps };

}
