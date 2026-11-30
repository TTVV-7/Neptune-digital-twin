// The profile along a trench, or along a run of trenches from manhole to manhole: the ground, the
// trench's floor, the pipe (its invert and crown), the least cover wanted over it, and the manholes
// between, with the inverts, grades, cover and chainage labelled. Worked out from the trench's design
// (trench-design.js) as plain data, no scene, no DOM: trench-profile-card.js draws it as an SVG, and
// the tests check it against the design's own levels.
//
// The run's frame: s along it on plan from the first trench's start (through the middle of each
// manhole, as trench lengths are measured where an end is linked), y the level (metres above the
// project's site point). The card draws y stretched (`exaggeration`, 5 : 1 unless that's too flat or
// too tall to read) and says so.

import { GROUND_STEP, chainage, crownAt, floorAt, groundAlong, invertAt } from './trench-design.js';

// The usual vertical exaggeration of a pipe profile, and the others the card may use instead.
export const EXAGGERATION = 5;
const EXAGGERATIONS = [ 1, 2, 5, 10, 20, 50, 100 ];
// Chainage ticks this far apart, the first of these that gives at most a dozen.
const TICKS = [ 5, 10, 20, 50, 100, 200 ];

// One trench as a run reads it, first to last or (reversed) last to first: its length, and the
// ground, invert, floor and crown s along the run's way.
function reader( { geom, params, reversed = false } ) {

	const { length } = geom.path;
	const at = s => reversed ? length - s : s;
	return {
		length,
		ground: s => groundAlong( geom, at( s ) ),
		invert: s => invertAt( geom.levels, at( s ) ),
		floor: s => floorAt( geom.levels, params, at( s ) ),
		crown: s => crownAt( geom.levels, params, at( s ) ),
		// The bends' distances along the run's way, with its ends.
		breaks: [ 0, ...geom.path.legs.slice( 0, - 1 ).map( leg => reversed ? length - leg.s1 : leg.s1 ), length ].sort( ( a, b ) => a - b ),
		// Falling the run's way, %.
		grade: reversed ? - geom.levels.grade : geom.levels.grade,
	};

}

// The drawing of runs end to end: [ { geom, params, reversed, start, end, name } ], `start` and
// `end` the structures at its ends ({ label, rim, invert, bottom, width }) or null. Returns { ground,
// floor, invert, crown, cover, cut, structures, labels, ticks, box, exaggeration, length }: lines as
// lists of polylines ([ [ s, y ], ... ]), one per trench (the ground one along the whole run), and
// each label { id, kind, s, y, text, align, value }.
export function profileDrawing( runs, { exaggeration = EXAGGERATION } = {} ) {

	const out = { ground: [], floor: [], invert: [], crown: [], cover: [], cut: [], structures: [], labels: [], ticks: [], exaggeration };
	const ground = [];
	const label = ( id, kind, s, y, text, align = 'middle', value ) => out.labels.push( { id, kind, s, y, text, align, value } );
	const level = y => y.toFixed( 2 );
	let offset = 0;
	const structures = new Map();
	for ( const [ i, run ] of runs.entries() ) {

		const r = reader( run );
		const { params } = run;
		const S = s => offset + s;
		// The ground every GROUND_STEP, and at the run's end.
		const n = Math.max( 1, Math.ceil( r.length / GROUND_STEP - 1e-9 ) );
		for ( let k = i === 0 ? 0 : 1; k <= n; k ++ ) {

			const s = Math.min( r.length, k * r.length / n );
			ground.push( [ S( s ), r.ground( s ) ] );

		}

		// The floor, the pipe's invert and crown, and the least cover above it: straight between the
		// bends (the levels run straight by plan length, so the bends are only where the drawing
		// may say so).
		const line = read => r.breaks.map( s => [ S( s ), read( s ) ] );
		out.floor.push( line( r.floor ) );
		out.invert.push( line( r.invert ) );
		out.crown.push( line( r.crown ) );
		out.cover.push( line( s => r.crown( s ) + params.minCover ) );
		// What's dug: down from the ground to the floor.
		const top = [];
		for ( let k = 0; k <= n; k ++ ) {

			const s = Math.min( r.length, k * r.length / n );
			top.push( [ S( s ), r.ground( s ) ] );

		}

		out.cut.push( [ ...top, ...line( r.floor ).reverse() ] );
		// The inverts at its ends, and its length and grade over its middle.
		label( `inv-start-${ i }`, 'invert', S( 0 ), r.invert( 0 ), `INV ${ level( r.invert( 0 ) ) }`, 'start', r.invert( 0 ) );
		label( `inv-end-${ i }`, 'invert', S( r.length ), r.invert( r.length ), `INV ${ level( r.invert( r.length ) ) }`, 'end', r.invert( r.length ) );
		const middle = r.length / 2;
		label( `grade-${ i }`, 'grade', S( middle ), r.crown( middle ), `${ r.length.toFixed( 1 ) } m @ ${ r.grade.toFixed( 2 ) } %${ run.name ? ` · ${ run.name }` : '' }`, 'middle', r.grade );
		// The least cover over the pipe, sampled as the ground is; red under the minimum.
		let least = Infinity, at = 0;
		for ( let k = 0; k <= n; k ++ ) {

			const s = Math.min( r.length, k * r.length / n );
			const cover = r.ground( s ) - r.crown( s );
			if ( cover < least - 1e-9 ) {

				least = cover;
				at = s;

			}

		}

		label( `cover-${ i }`, least < params.minCover ? 'cover-low' : 'cover', S( at ), ( r.ground( at ) + r.crown( at ) ) / 2, `cover ${ least.toFixed( 2 ) } m${ least < params.minCover ? ` (under ${ params.minCover } m)` : '' }`, at < r.length / 2 ? 'start' : 'end', least );
		// The structures at its ends, once each; where the pipe comes in above the structure's
		// invert, that's said too.
		for ( const [ end, s ] of [ [ run.start, 0 ], [ run.end, r.length ] ] ) {

			if ( ! end ) continue;
			if ( ! structures.has( end ) ) {

				const structure = { ...end, s: S( s ) };
				structures.set( end, structure );
				out.structures.push( structure );
				label( `structure-${ end.label }`, 'structure', S( s ), end.rim, `${ end.label } RIM ${ level( end.rim ) } / INV ${ level( end.invert ) }`, 'middle', end.rim );

			}

			const drop = r.invert( s ) - end.invert;
			if ( drop > 0.005 ) label( `drop-${ i }-${ s === 0 ? 'start' : 'end' }`, 'drop', S( s ) + ( s === 0 ? 1 : - 1 ) * end.width / 2, r.crown( s ), `IN ${ level( r.invert( s ) ) } (drop ${ drop.toFixed( 2 ) })`, s === 0 ? 'start' : 'end', drop );

		}

		offset += r.length;

	}

	out.ground.push( ground );
	out.length = offset;
	// A structure at either end of the run is labelled inward from it, so the label stays on the
	// drawing.
	for ( const l of out.labels ) if ( l.kind === 'structure' ) l.align = l.s <= 0 ? 'start' : l.s >= offset ? 'end' : 'middle';
	// Each trench's ends where nothing stands there: the ground's level.
	if ( runs.length ) {

		const first = reader( runs[ 0 ] ), last = reader( runs[ runs.length - 1 ] );
		if ( ! runs[ 0 ].start ) label( 'ground-start', 'ground', 0, first.ground( 0 ), `GRD ${ level( first.ground( 0 ) ) }`, 'start', first.ground( 0 ) );
		if ( ! runs[ runs.length - 1 ].end ) label( 'ground-end', 'ground', offset, last.ground( last.length ), `GRD ${ level( last.ground( last.length ) ) }`, 'end', last.ground( last.length ) );

	}

	// Chainage along the bottom.
	const every = TICKS.find( t => offset / t <= 12 ) ?? TICKS[ TICKS.length - 1 ];
	for ( let s = 0; s <= offset + 1e-6; s += every ) out.ticks.push( { s, text: chainage( s ) } );
	// The box round it all: the ground and the rims over the floors and the structures' bottoms.
	const ys = [ ...ground.map( p => p[ 1 ] ), ...out.floor.flat().map( p => p[ 1 ] ), ...out.cover.flat().map( p => p[ 1 ] ), ...out.structures.flatMap( st => [ st.rim, st.bottom ] ) ];
	const margin = Math.max( ...out.structures.map( st => st.width / 2 ), 0 );
	out.box = { s0: - margin, s1: offset + margin, y0: Math.min( ...ys ), y1: Math.max( ...ys ) };
	return out;

}

// The exaggeration that keeps a drawing `width` px wide between minHeight and maxHeight px tall:
// 5 : 1 where it can, else the nearest of the usual ones that does.
export function fitExaggeration( box, width, { minHeight = 120, maxHeight = 300 } = {} ) {

	const k = width / Math.max( 1, box.s1 - box.s0 );
	const tall = ex => ( box.y1 - box.y0 ) * k * ex;
	if ( tall( EXAGGERATION ) >= minHeight && tall( EXAGGERATION ) <= maxHeight ) return EXAGGERATION;
	const fits = EXAGGERATIONS.filter( ex => tall( ex ) <= maxHeight );
	if ( fits.length === 0 ) return EXAGGERATIONS[ 0 ];
	return fits.find( ex => tall( ex ) >= minHeight ) ?? fits[ fits.length - 1 ];

}


// The run a trench is in, from manhole to manhole: [ { key, reversed, start, end } ] in order, each
// trench turned to run the run's way (reversed where it was drawn the other way), start and end the
// structures at its ends ({ label, rim, invert, bottom, width }) or null. From the trench given, it
// goes back through the manhole at its start, and on through the one at its end, while that manhole
// joins exactly two trenches (one in, one out); it stops at a junction of three or more, at an end
// not linked to a manhole there, or where it comes round to a trench it has already taken.
// first: { key, params }; trenches: [ { key, params } ] (with it); structures: Map of id ->
// structure.
export function profileRun( first, { trenches, structures } ) {

	const ids = ( t, reversed ) => reversed ? [ t.params.endManhole, t.params.startManhole ] : [ t.params.startManhole, t.params.endManhole ];
	const joined = id => trenches.filter( t => t.params.startManhole === id || t.params.endManhole === id );
	const run = [ { t: first, reversed: false } ];
	const taken = new Set( [ first.key ] );
	// On from the run's last trench (forward) or back from its first.
	for ( const forward of [ true, false ] ) {

		for ( ;; ) {

			const at = forward ? run[ run.length - 1 ] : run[ 0 ];
			const id = ids( at.t, at.reversed )[ forward ? 1 : 0 ];
			if ( ! id || ! structures.has( id ) ) break;
			const there = joined( id );
			if ( there.length !== 2 ) break;
			const next = there.find( t => t.key !== at.t.key );
			if ( ! next || taken.has( next.key ) ) break;
			taken.add( next.key );
			// Going on, the next starts at this manhole; going back, the one before ends at it.
			const reversed = forward ? next.params.startManhole !== id : next.params.endManhole !== id;
			if ( forward ) run.push( { t: next, reversed } );
			else run.unshift( { t: next, reversed } );

		}

	}

	return run.map( ( { t, reversed } ) => {

		const [ a, b ] = ids( t, reversed );
		return { key: t.key, reversed, start: structures.get( a ) ?? null, end: structures.get( b ) ?? null };

	} );

}
