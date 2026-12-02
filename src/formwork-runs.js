import { board, cleat, columnClamp, crossBrace, deck, edgeBracket, edgeForm, fibreTube, formPanel, frame, jack, kicker, pipeBrace, plyFace, postShore, roundForm, sill, slabBeam, spreader, stake, strongback, stud, tie, waler } from './concrete-models.js';

// A form or falsework plan's members (formwork-design.js, falsework-design.js) built into
// shoring-models.js's Parts, each by its builder in concrete-models.js, where the plan puts it: in the
// pour's frame, x = u, z = -v, y up from its bottom. `only` picks the types built (a slab's reshores
// go in their own group, shown once it's stripped); `skip` leaves types out. Returns how many of each
// type were drawn, for the tests.

const BUILDERS = {
	ply: plyFace,
	stud,
	waler,
	strongback,
	tie,
	kicker,
	stake,
	cleat,
	spreader,
	board,
	brace: pipeBrace,
	panel: formPanel,
	deck,
	joist: slabBeam,
	stringer: slabBeam,
	shore: postShore,
	// A reshore is a steel post shore standing where a shore stood.
	reshore: ( parts, m ) => postShore( parts, { ...m, kind: 'steel' } ),
	sill,
	frame,
	crossbrace: crossBrace,
	jack,
	edge: edgeForm,
	bracket: edgeBracket,
	clamp: columnClamp,
	tube: fibreTube,
	roundForm,
};

export function buildForms( parts, plan, { only = null, skip = [] } = {} ) {

	const counts = {};
	for ( const m of plan?.members ?? [] ) {

		const build = BUILDERS[ m.type ];
		if ( ! build || ( only && ! only.includes( m.type ) ) || skip.includes( m.type ) ) continue;
		build( parts, m );
		counts[ m.type ] = ( counts[ m.type ] ?? 0 ) + 1;

	}

	return counts;

}
