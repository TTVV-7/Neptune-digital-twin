// Dowels drilled and epoxied into existing concrete: where a new pour stands on existing work (its
// `on`) or is cast against it (its `against` faces lying on it), its dowels are post-installed: holes
// drilled into the existing concrete, cleaned and filled with adhesive, the bars set in them and
// lapped into the new pour. Each group's hole diameter and embedment are typical adhesive-anchor
// figures for the bar (marked to verify against the adhesive maker's ESR / CCMC data), and each is
// checked for its edge distance and spacing against the existing element's edges and for the room
// to embed it. The bars join the pour's bar list as straight bars, drilled and epoxied.
//
// No scene, no DOM and no three.js: the editor (concrete.js), the MCP server and the tests use it.
// Frames: the pour's (plan [ u, v ], y up from its bottom); runs come out as rebar-design.js's,
// [ x = u, y, z = -v ].
//
// A planning aid: the dowels' size, spacing and embedment are the structural engineer's, the
// adhesive and its installation the maker's (its evaluation report: ICC-ES ESR, CCMC).

import { BARS, barOf, compressionDevelopment, lapLength, sizeText } from './rebar-sizes.js';
import { ADHESIVES, COLUMN, PREFIX, SLAB, WALL } from './concrete-design.js';
import { insidePolygon } from './polygon.js';

const INCH = 0.0254;
// Typical hole diameters for adhesive-anchored (post-installed) reinforcing bars (mm), bar for bar:
// CSA metric bars, and ACI # bars in inches (verify against the adhesive maker's ESR / CCMC data).
export const HOLES = {
	'10M': 14, '15M': 20, '20M': 25, '25M': 32, '30M': 38, '35M': 44, '45M': 57, '55M': 70,
	'#3': 12.7, '#4': 15.9, '#5': 19.1, '#6': 22.2, '#7': 25.4, '#8': 28.6, '#9': 34.9, '#10': 38.1, '#11': 44.5, '#14': 54.0, '#18': 69.9,
};
// The # bars' holes in inches, as their makers give them.
const HOLE_INCHES = { '#3': '1/2', '#4': '5/8', '#5': '3/4', '#6': '7/8', '#7': '1', '#8': '1-1/8', '#9': '1-3/8', '#10': '1-1/2', '#11': '1-3/4', '#14': '2-1/8', '#18': '2-3/4' };
// Typical embedment: 15 bar diameters (rounded up to 25 mm, or an inch), a common adhesive-anchored
// dowel's for shear and a nominal tie; developing the bar in tension takes its development length,
// to the maker's data. The least edge distance and spacing: 6 bar diameters, and 75 mm ([ACI318]
// 17.9 for adhesive anchors, verify; the maker's data governs).
export const DOWEL = { embed: 15, edge: 6, spacing: 6, least: 0.075, back: 0.05, inset: 0.15 };
const VERIFY = 'typical adhesive-anchor values: verify against the adhesive maker\'s ESR / CCMC data';
const SOURCE = 'ACI 318-19 17.9 (adhesive anchors, verify); the adhesive maker\'s ESR / CCMC data';

const db = size => barOf( size ).db;
const round3 = m => Math.round( m * 1000 ) / 1000;
const up = ( m, step ) => Math.ceil( m / step - 1e-9 ) * step;

// A bar's hole: { mm, words }: "20 mm" or "3/4 in (19 mm)".
export function holeOf( size ) {

	const mm = HOLES[ size ] ?? Math.round( db( size ) * 1000 + 6 );
	return { mm, words: HOLE_INCHES[ size ] ? `${ HOLE_INCHES[ size ] } in (${ Math.round( mm ) } mm)` : `${ Math.round( mm ) } mm` };

}

// A bar's typical embedment (m): 15 bars, up to 25 mm (CSA) or an inch (ACI).
export function embedmentOf( size ) {

	return Math.round( up( DOWEL.embed * db( size ), BARS[ size ]?.code === 'aci' ? INCH : 0.025 ) * 1000 ) / 1000;

}

// The least edge distance and spacing (m): 6 bars, at least 75 mm.
export const leastEdge = size => Math.max( DOWEL.least, DOWEL.edge * db( size ) );
export const leastSpacing = size => Math.max( DOWEL.least, DOWEL.spacing * db( size ) );

// --- geometry ------------------------------------------------------------------------------------

const edgesOf = rings => rings.flatMap( ring => ring.map( ( p, i ) => [ p, ring[ ( i + 1 ) % ring.length ] ] ) );
const inside = ( rings, [ x, y ] ) => rings.reduce( ( odd, ring ) => insidePolygon( ring, x, y ) ? ! odd : odd, false );

function toSegment( [ x, y ], [ p, q ] ) {

	const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
	const l2 = ex * ex + ey * ey;
	const t = l2 > 0 ? Math.max( 0, Math.min( 1, ( ( x - p[ 0 ] ) * ex + ( y - p[ 1 ] ) * ey ) / l2 ) ) : 0;
	return Math.hypot( x - p[ 0 ] - ex * t, y - p[ 1 ] - ey * t );

}

// The nearest edge of the rings to a point, leaving out those it's on (within skip).
function edgeDistance( rings, p, skip = - 1 ) {

	return edgesOf( rings ).map( edge => toSegment( p, edge ) ).filter( d => d > skip ).reduce( ( a, b ) => Math.min( a, b ), Infinity );

}

// How far from p along way the rings' inside runs before it leaves them (m).
function runInside( rings, p, way ) {

	let best = Infinity;
	for ( const [ a, b ] of edgesOf( rings ) ) {

		const [ ex, ey ] = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
		const denom = way[ 0 ] * ey - way[ 1 ] * ex;
		if ( Math.abs( denom ) < 1e-12 ) continue;
		const [ wx, wy ] = [ a[ 0 ] - p[ 0 ], a[ 1 ] - p[ 1 ] ];
		const s = ( wx * ey - wy * ex ) / denom;
		const t = ( wx * way[ 1 ] - wy * way[ 0 ] ) / denom;
		if ( s > 0.002 && t >= 0 && t <= 1 ) best = Math.min( best, s );

	}

	return best;

}

// Positions from a to b no more than `at` apart, both ends: one in the middle where there's no room.
function spread( a, b, at ) {

	if ( b - a < 1e-6 ) return [ ( a + b ) / 2 ];
	const n = Math.max( 1, Math.ceil( ( b - a ) / at - 1e-9 ) );
	return Array.from( { length: n + 1 }, ( _, k ) => a + ( b - a ) * k / n );

}

// The least distance between any two points: swept in order along x, each only against those
// within the best yet of it that way (a grid's neighbours, not every pair).
function leastApart( points ) {

	const sorted = points.slice().sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
	let best = Infinity;
	for ( let i = 0; i < sorted.length; i ++ ) {

		for ( let j = i + 1; j < sorted.length && sorted[ j ][ 0 ] - sorted[ i ][ 0 ] < best; j ++ ) best = Math.min( best, Math.hypot( ...sorted[ i ].map( ( x, k ) => x - sorted[ j ][ k ] ) ) );

	}

	return best;

}

// --- the dowels ----------------------------------------------------------------------------------

// A pour's dowels into existing work: { groups: [ { into, where, size, count, hole, embed, projection,
// length, edge (the least, m), spacing (the least, m), room (m it can embed) } ], bars: [ { size,
// length, where, run } ], flags }. on: the existing work it stands on, { label, rings (its outline in
// the pour's frame), depth (m, its top to its bottom) }; faces: those cast against existing work,
// [ { face (against-design.js pourFaces'), label, rings (in the pour's frame), y0, y1 (where the
// existing work is, up from the pour's bottom) } ]; rebar: the pour's bars (rebar-design.js), whose
// verticals a wall's or column's dowels stand beside. params as normalised (dowelSize, dowelAt, a footing's dowelGrid).
export function epoxyDowels( kind, params, shape, { on = null, faces = [], rebar = null, cast = null } = {} ) {

	const out = { groups: [], bars: [], flags: [] };
	const code = params.code === 'aci' ? 'aci' : 'csa';
	const lap = size => lapLength( size, { code, fc: params.fc } );
	const add = ( group, points, run ) => {

		const length = group.embed + group.projection;
		const where = `drilled & epoxied into ${ group.into }, ${ group.where }`;
		for ( const p of points ) out.bars.push( { size: group.size, length, where, run: run( p ) } );

	};

	// Into the top of what it stands on: beside each of a wall's or column's verticals, or round a
	// footing's edge (a grid over its plan where its dowelGrid asks for one).
	// Dowels given (add_concrete's dowels, the P panel): where they go (its top, or faces by number),
	// how many, how deep and how far out; else as worked out.
	const given = params.dowelFace === 'top' || Array.isArray( params.dowelFace );
	const count = given ? params.dowelCount ?? 0 : 0;
	const embedOf = size => params.dowelEmbed > 0 ? params.dowelEmbed : embedmentOf( size );
	if ( on && kind !== SLAB && ! ( kind === WALL && params.dowels === false && ! given ) && ( ! given || params.dowelFace === 'top' ) ) {

		const vertical = ( kind === WALL || kind === COLUMN ) && rebar && ! given;
		const size = vertical ? ( kind === WALL ? params.vertSize : params.barSize ) : params.dowelSize;
		let spots = [];
		if ( vertical ) {

			for ( const bar of rebar.bars.filter( b => b.where.startsWith( 'verticals' ) ) ) for ( const run of bar.runs ) spots.push( [ run[ 0 ][ 0 ] + db( size ), - run[ 0 ][ 2 ] ] );

		} else if ( count > 0 ) {

			// So many, evenly round its edge (inset), or one in the middle.
			// on.clip (an extrude's, over only part of what's under it): taken from where it's over it.
			const round = roundEdge( shape.outline, 0.01, DOWEL.inset );
			const over = on.clip ? round.filter( p => inside( on.rings, p ) ) : round;
			spots = count === 1 ? [ on.clip ? over[ Math.floor( over.length / 2 ) ] ?? middleOf( shape.outline ) : middleOf( shape.outline ) ] : evenly( over, count );

		} else if ( params.dowelAt > 0 ) {

			// A footing's: round its edge, or a grid over its plan where one's asked for.
			spots = params.dowelGrid ? gridIn( shape.outline, params.dowelAt, DOWEL.inset ) : roundEdge( shape.outline, params.dowelAt, DOWEL.inset );

		}
		spots = spots.filter( p => inside( on.rings, p ) );
		if ( spots.length ) {

			const embed = embedOf( size );
			const projection = params.dowelProjection > 0 ? params.dowelProjection : round3( Math.min( lap( size ), Math.max( 0.1, shape.height - 0.075 ) ) );
			const group = { into: on.label, where: 'its top', size, count: spots.length, hole: holeOf( size ), embed, projection, length: round3( embed + projection ), edge: Math.min( ...spots.map( p => edgeDistance( on.rings, p ) ) ), spacing: leastApart( spots ), room: on.depth - DOWEL.back };
			out.groups.push( group );
			add( group, spots, ( [ u, v ] ) => [ [ u, - embed, - v ], [ u, projection, - v ] ] );

		}

	}

	// Into the faces it's cast against: along each at dowelAt, in rows up the height they share.
	const span = f => [ Math.max( 0, f.y0 ), Math.min( shape.height, f.y1 ) ];
	const asked = ( given ? faces.filter( f => Array.isArray( params.dowelFace ) && params.dowelFace.includes( f.face.n ) ) : faces ).filter( f => {

		const [ lo, hi ] = span( f );
		return hi - lo >= 0.1 && f.face.length >= 0.1;

	} );
	for ( const [ k, { face, label, rings, y0, y1, cast: castFace = false } ] of asked.entries() ) {

		const size = params.dowelSize;
		const at = params.dowelAt;
		if ( ! ( at > 0 ) && ! ( count > 0 ) ) continue;
		const [ lo, hi ] = span( { y0, y1 } );
		const inset = Math.min( DOWEL.inset, face.length / 2, ( hi - lo ) / 2 );
		// So many shared between the faces (the first faces one more each till they're all placed), in
		// a row half way up what they share; else at dowelAt.
		const each = count > 0 ? Math.floor( count / asked.length ) + ( k < count % asked.length ? 1 : 0 ) : 0;
		if ( count > 0 && ! each ) continue;
		const alongs = each ? ( each === 1 ? [ face.length / 2 ] : spread( inset, face.length - inset, ( face.length - 2 * inset ) / ( each - 1 ) ) ) : spread( inset, face.length - inset, at );
		const ys = each || hi - lo <= 2 * at ? [ ( lo + hi ) / 2 ] : spread( lo + inset, hi - inset, at );
		const holes = alongs.flatMap( t => ys.map( y => [ t, y ] ) );
		const plan = t => [ face.a[ 0 ] + face.dir[ 0 ] * t, face.a[ 1 ] + face.dir[ 1 ] * t ];
		// Into the new pour: a lap, or as far as it goes less its cover.
		const across = runInside( shape.outline, plan( face.length / 2 ), face.out.map( x => - x ) );
		const projection = params.dowelProjection > 0 ? params.dowelProjection : round3( Math.min( lap( size ), Math.max( 0.1, ( Number.isFinite( across ) ? across : 1 ) - 0.075 ) ) );
		// Edge distances: to the existing work's other edges on plan, and its top and bottom.
		const edge = Math.min( ...holes.map( ( [ t, y ] ) => Math.min( edgeDistance( rings, plan( t ), 0.01 ), y - y0, y1 - y ) ) );
		const spacing = leastApart( holes );
		const room = Math.min( ...alongs.map( t => runInside( rings, plan( t ), face.out ) ) ) - DOWEL.back;
		// Into new concrete beside it (an extrude's face on a new pour, castFace): cast in, set before
		// that's poured, as deep as it develops in compression or it goes.
		const develop = castFace ? compressionDevelopment( size, { code, fc: params.fc } ) : 0;
		const embed = castFace ? ( params.dowelEmbed > 0 ? params.dowelEmbed : round3( Math.max( 0.1, Math.min( room, develop ) ) ) ) : embedOf( size );
		const group = castFace
			? { cast: true, into: label, where: `face ${ face.n }`, size, count: holes.length, embed, projection, length: round3( embed + projection ), spacing, room, develop, lap: lap( size ) }
			: { into: label, where: `face ${ face.n }`, size, count: holes.length, hole: holeOf( size ), embed, projection, length: round3( embed + projection ), edge, spacing, room };
		out.groups.push( group );
		const runOf = ( [ t, y ] ) => {

			const p = plan( t );
			return [ [ p[ 0 ] + face.out[ 0 ] * embed, y, - ( p[ 1 ] + face.out[ 1 ] * embed ) ], [ p[ 0 ] - face.out[ 0 ] * projection, y, - ( p[ 1 ] - face.out[ 1 ] * projection ) ] ];

		};
		if ( castFace ) for ( const h of holes ) out.bars.push( { size, length: group.length, where: `cast into ${ label }`, run: runOf( h ) } );
		else add( group, holes, runOf );

	}

	// Faces asked for with nothing existing behind them: said.
	if ( given && Array.isArray( params.dowelFace ) && ! cast ) {

		const missing = params.dowelFace.filter( n => ! faces.some( f => f.face.n === n ) );
		if ( missing.length ) out.flags.push( { id: 'dowel-face', level: 'warn', text: `Dowels asked for on face${ missing.length > 1 ? 's' : '' } ${ missing.join( ', ' ) }, which ${ missing.length > 1 ? 'don\'t' : 'doesn\'t' } lie on existing work: none drilled there.`, source: 'tool default' } );

	}

	// Cast into new concrete it stands on (cast: { label, depth (m, its top to its bottom) }), given:
	// straight bars set in it before it's poured, lapped into this pour; embedment and lap checked.
	if ( cast && given && params.dowelFace === 'top' && kind !== SLAB ) {

		const size = params.dowelSize;
		// cast.rings (an extrude's, over only part of it): where it's over it.
		const over = list => cast.rings ? list.filter( p => inside( cast.rings, p ) ) : list;
		const round = over( roundEdge( shape.outline, 0.01, DOWEL.inset ) );
		const spots = count > 0 ? ( count === 1 ? [ cast.rings ? round[ Math.floor( round.length / 2 ) ] ?? middleOf( shape.outline ) : middleOf( shape.outline ) ] : evenly( round, count ) ) : params.dowelAt > 0 ? over( roundEdge( shape.outline, params.dowelAt, DOWEL.inset ) ) : [];
		if ( spots.length ) {

			const room = cast.depth - CAST_COVER;
			const develop = compressionDevelopment( size, { code, fc: params.fc } );
			const embed = params.dowelEmbed > 0 ? params.dowelEmbed : round3( Math.max( 0.1, Math.min( room, develop ) ) );
			const projection = params.dowelProjection > 0 ? params.dowelProjection : round3( lap( size ) );
			const group = { cast: true, into: cast.label, where: 'cast in', size, count: spots.length, embed, projection, length: round3( embed + projection ), spacing: leastApart( spots ), room, develop, lap: lap( size ) };
			out.groups.push( group );
			for ( const p of spots ) out.bars.push( { size, length: group.length, where: `cast into ${ cast.label }`, run: [ [ p[ 0 ], - embed, - p[ 1 ] ], [ p[ 0 ], projection, - p[ 1 ] ] ] } );

		}

	}

	// What they need, and the checks.
	// Sizes as the pour's code writes them: mm by CSA, inches by ACI.
	const mm = m => sizeText( m, code );
	for ( const g of out.groups.filter( g => g.cast ) ) {

		const count = `${ g.count } ${ g.size } dowel${ g.count > 1 ? 's' : '' }`;
		out.flags.push( { id: 'cast-dowels', level: 'note', text: `${ count } cast into ${ g.into }: set before it's poured, ${ mm( g.embed ) } into it and ${ mm( g.projection ) } out (${ mm( g.length ) } long), tied in place (a template keeps them true).`, source: 'CSA A23.3-19 12; ACI 318-19 25.4, 25.5 (verify)' } );
		if ( g.embed > g.room + 1e-6 ) out.flags.push( { id: 'dowel-embed', level: 'warn', text: `${ count } go ${ mm( g.embed ) } into ${ g.into }, deeper than it gives (${ mm( Math.max( 0, g.room ) ) } less its cover): shorter, or hooked on its bottom bars.`, source: 'CSA A23.1-19 Table 17 (cover)' } );
		else if ( g.embed < g.develop - 1e-6 ) out.flags.push( { id: 'dowel-develop', level: 'warn', text: `${ count } go ${ mm( g.embed ) } into ${ g.into }, under the ${ mm( g.develop ) } a ${ g.size } needs to develop in compression: hook them on its bottom bars, or the engineer's to say.`, source: 'CSA A23.3-19 12.3; ACI 318-19 25.4.9 (verify)' } );
		if ( g.projection < g.lap - 1e-6 ) out.flags.push( { id: 'dowel-lap', level: 'warn', text: `${ count } stand ${ mm( g.projection ) } out, under a ${ mm( g.lap ) } lap for a ${ g.size }: longer, or the engineer's to say.`, source: 'CSA A23.3-19 12.15; ACI 318-19 25.5 (verify)' } );

	}

	for ( const g of out.groups.filter( g => ! g.cast ) ) {

		const count = `${ g.count } ${ g.size } dowel${ g.count > 1 ? 's' : '' }`;
		g.adhesive = adhesiveFor( g, params.adhesive );
		out.flags.push( { id: 'epoxy-dowels', level: 'note', text: `${ count } drilled and epoxied into ${ g.into } (${ g.where }): ${ g.hole.words } holes ${ mm( g.embed ) } deep (${ VERIFY }), each lapped ${ mm( g.projection ) } into the pour (${ mm( g.length ) } long). ${ adhesiveWords( g.adhesive ) } Scan the existing concrete (GPR) for bars first; blow, brush and blow the holes clean, and install to the maker's instructions.`, source: SOURCE } );
		if ( g.edge < leastEdge( g.size ) - 1e-6 ) out.flags.push( { id: 'dowel-edge', level: 'warn', text: `${ count } into ${ g.into } (${ g.where }) come ${ mm( g.edge ) } from its edge, under the ${ mm( leastEdge( g.size ) ) } (6 bars) an adhesive anchor wants: move them in, or the engineer's to check the edge's breakout.`, source: SOURCE } );
		if ( g.count > 1 && g.spacing < leastSpacing( g.size ) - 1e-6 ) out.flags.push( { id: 'dowel-spacing', level: 'warn', text: `${ count } into ${ g.into } (${ g.where }) are ${ mm( g.spacing ) } apart, under the ${ mm( leastSpacing( g.size ) ) } (6 bars) adhesive anchors want: space them out, or the engineer's to check.`, source: SOURCE } );
		if ( g.embed > g.room + 1e-6 ) out.flags.push( { id: 'dowel-embed', level: 'warn', text: `${ count }' ${ mm( g.embed ) } holes need more than ${ g.into } gives there (${ mm( Math.max( 0, g.room ) ) }, less ${ mm( DOWEL.back ) } short of its far side): shorter, to the maker's data, or the engineer's to say.`, source: SOURCE } );

	}

	return out;

}

// Adhesive for a group's holes: each hole's annulus (the hole's area less the bar's) times its depth,
// 15 % over for waste, in the adhesive's cartridges: { key, name, cartridge (mL), perHole (mL),
// total (mL), cartridges }. Typical: verify with the maker's calculator.
export const ADHESIVE_WASTE = 1.15;
export function adhesiveFor( group, key = 'epoxy' ) {

	const adhesive = ADHESIVES[ key ] ?? ADHESIVES.epoxy;
	const dh = group.hole.mm / 1000;
	const bar = group.rod ?? db( group.size );
	const perHole = Math.PI / 4 * Math.max( 0, dh * dh - bar * bar ) * group.embed * ADHESIVE_WASTE * 1e6;
	const total = perHole * group.count;
	return { key: ADHESIVES[ key ] ? key : 'epoxy', name: adhesive.name, cartridge: adhesive.cartridge, perHole, total, cartridges: Math.ceil( total / adhesive.cartridge - 1e-9 ) };

}

// "Adhesive: about 33 mL a hole, 590 mL in all (...): 1 × 600 mL cartridge of epoxy anchoring
// adhesive (verify with the maker's calculator)."
export function adhesiveWords( a ) {

	return `Adhesive: about ${ Math.round( a.perHole ) } mL a hole, ${ Math.round( a.total ) } mL in all (hole less bar × depth, ${ Math.round( ( ADHESIVE_WASTE - 1 ) * 100 ) } % over): ${ a.cartridges } × ${ a.cartridge } mL cartridge${ a.cartridges === 1 ? '' : 's' } of ${ a.name } (verify with the maker's calculator).`;

}

// Cover under cast-in dowels' ends in the concrete they're set in (m): cast against the earth.
const CAST_COVER = 0.075;

// n points taken evenly from a list (in order round an edge).
function evenly( points, n ) {

	if ( points.length <= n ) return points;
	return Array.from( { length: n }, ( _, k ) => points[ Math.floor( k * points.length / n ) ] );

}

// The middle of an outline's box.
function middleOf( rings ) {

	const xs = rings.flat().map( p => p[ 0 ] );
	const ys = rings.flat().map( p => p[ 1 ] );
	return [ ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2 ];

}

// A grid of points `at` apart both ways inside an outline (rings, even-odd), `inset` in from its box.
function gridIn( rings, at, inset ) {

	const xs = rings.flat().map( p => p[ 0 ] );
	const ys = rings.flat().map( p => p[ 1 ] );
	const [ x0, x1, y0, y1 ] = [ Math.min( ...xs ) + inset, Math.max( ...xs ) - inset, Math.min( ...ys ) + inset, Math.max( ...ys ) - inset ];
	const out = [];
	for ( const x of spread( x0, x1, at ) ) for ( const y of spread( y0, y1, at ) ) if ( inside( rings, [ x, y ] ) && edgeDistance( rings, [ x, y ] ) >= inset - 1e-6 ) out.push( [ x, y ] );
	return out;

}

// Points `at` apart at most round an outline's edges (rings, even-odd), `inset` in from them, each
// edge's from `inset` past its ends (a corner's one point), none nearer another edge than `inset`.
function roundEdge( rings, at, inset ) {

	const out = [];
	const seen = new Set();
	for ( const ring of rings ) for ( let i = 0; i < ring.length; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( length < 2 * inset + 1e-6 ) continue;
		const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
		const mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
		// The side the concrete's on.
		const left = [ - dir[ 1 ], dir[ 0 ] ];
		const into = inside( rings, [ mid[ 0 ] + left[ 0 ] * 0.005, mid[ 1 ] + left[ 1 ] * 0.005 ] ) ? left : left.map( x => - x );
		for ( const t of spread( inset, length - inset, at ) ) {

			const p = [ a[ 0 ] + dir[ 0 ] * t + into[ 0 ] * inset, a[ 1 ] + dir[ 1 ] * t + into[ 1 ] * inset ];
			const key = `${ Math.round( p[ 0 ] / 0.005 ) },${ Math.round( p[ 1 ] / 0.005 ) }`;
			if ( seen.has( key ) || ! inside( rings, p ) || edgeDistance( rings, p ) < inset - 1e-6 ) continue;
			seen.add( key );
			out.push( p );

		}

	}

	return out;

}

// The pour's bars with its dowels added to them: a mark each (size and length to 5 mm), straight, the
// mass and count with them, their flags after its own. Unchanged with none.
export function withDowels( rebar, dowels, params, kind ) {

	if ( ! dowels.bars.length ) return { ...rebar, flags: [ ...rebar.flags, ...dowels.flags ] };
	const label = rebar.bars[ 0 ]?.mark.replace( /-\d+$/, '' ) || params.label || PREFIX[ kind ] || 'B';
	const groups = new Map();
	for ( const bar of dowels.bars ) {

		const key = `${ bar.size }|${ Math.round( bar.length / 0.005 ) }`;
		if ( ! groups.has( key ) ) groups.set( key, { size: bar.size, length: Math.round( bar.length * 1000 ) / 1000, wheres: {}, runs: [] } );
		const g = groups.get( key );
		g.wheres[ bar.where ] = ( g.wheres[ bar.where ] ?? 0 ) + 1;
		g.runs.push( bar.run.map( p => p.map( x => Math.round( x * 10000 ) / 10000 ) ) );

	}

	const bars = [ ...rebar.bars ];
	const mass = { ...rebar.mass };
	let count = rebar.count;
	for ( const g of groups.values() ) {

		bars.push( { mark: `${ label }-${ bars.length + 1 }`, size: g.size, shape: 'straight', legs: { A: g.length }, length: g.length, count: g.runs.length, where: Object.keys( g.wheres ).join( '; ' ), wheres: g.wheres, runs: g.runs, epoxied: true } );
		mass[ g.size ] = Math.round( ( ( mass[ g.size ] ?? 0 ) + g.runs.length * g.length * barOf( g.size ).kg ) * 10 ) / 10;
		count += g.runs.length;

	}

	const total = Math.round( Object.values( mass ).reduce( ( s, kg ) => s + kg, 0 ) * 10 ) / 10;
	return { ...rebar, bars, mass, total, count, flags: [ ...rebar.flags, ...dowels.flags ], dowels: dowels.groups };

}
