import { bar, chair } from './concrete-models.js';
import { barOf } from './rebar-sizes.js';

// A rebar plan's bars and chairs (rebar-design.js) built into shoring-models.js's Parts, each bar
// along its runs at its real diameter and each chair under the bars it carries, in the pour's frame
// as the forms are (x = u, z = -v, y up from its bottom). A footing's chairs are concrete blocks on
// the ground; the rest wire chairs. Over rebar-design.js's DRAWN_MOST bars, each is drawn three-sided,
// the mats reading as hatched sheets. Returns how many of each mark were drawn, for the tests.

export function buildRebar( parts, plan, { blocks = false } = {} ) {

	const counts = {};
	const segments = plan?.sheet ? 3 : 6;
	for ( const b of plan?.bars ?? [] ) {

		const { db } = barOf( b.size );
		for ( const run of b.runs ) bar( parts, run, db, segments );
		counts[ b.mark ] = b.runs.length;

	}

	for ( const spot of plan?.chairs ?? [] ) chair( parts, spot, { block: blocks } );
	return counts;

}
