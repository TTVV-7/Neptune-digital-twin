import { board, cleat, formPanel, kicker, pipeBrace, plyFace, spreader, stake, strongback, stud, tie, waler } from './concrete-models.js';

// A form plan's members (formwork-design.js) built into shoring-models.js's Parts, each by its
// builder in concrete-models.js, where the plan puts it: in the pour's frame, x = u, z = -v, y up from
// its bottom. Returns how many of each type were drawn, for the tests.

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
};

export function buildForms( parts, plan ) {

	const counts = {};
	for ( const m of plan?.members ?? [] ) {

		const build = BUILDERS[ m.type ];
		if ( ! build ) continue;
		build( parts, m );
		counts[ m.type ] = ( counts[ m.type ] ?? 0 ) + 1;

	}

	return counts;

}
