import { parseLength } from './units.js';

// Moving a pour up or down and pushing or pulling its top, as its params (the move and push/pull
// arrows over a selected item, handles.js). A kind that has them says so with `lift` (kinds.js):
//
//     lift: {
//       levels( entry ),            // { bottom, top }: its levels now, in metres above the site point
//       top( params, levels, top ), // the params that put its top there, its bottom kept; or null
//                                   // where its top can't be pulled (an extruded pour of steps)
//       bottom( params, levels, bottom ), // the params that put its bottom there, its height kept
//       el( level ),                // how a level is written (an EL with the project's datum)
//       byLevel: true,              // its level is where it stands (state.up), not a param (a solid):
//                                   // bottom() gives {} and the move sets state.up from levels.base
//     }
//
// Pure: no three.js, no DOM, for the tests (scripts/test-lift.mjs).

// What a pour's top is from: { key: the size its top sets ('depth', 'height' or 'thickness'), min,
// max } in metres; bottomKey: where a level bottom is kept ('bottom', or a slab's 'soffit').
// stepped( params ): its top can't be pulled (an extruded pour of steps); grounded( params ): it
// can't be moved up or down (a slab on grade).
export function pourLift( { key, min, max }, bottomKey = 'bottom', { stepped = () => false, grounded = () => false } = {} ) {

	return {
		top( params, levels, top ) {

			if ( stepped( params ) || ! Number.isFinite( top ) ) return null;
			return { [ key ]: round3( clamp( top - levels.bottom, min, max ) ) };

		},
		// A move up or down sets its bottom at a level: it no longer sits on the ground under it.
		// One standing on something (standsOn) isn't lifted off it here, which would leave its
		// dowels into it out without a word: its levels are set in P.
		bottom( params, levels, bottom ) {

			if ( grounded( params ) || standsOn( params ) || ! Number.isFinite( bottom ) ) return null;
			return { levelBy: 'level', [ bottomKey ]: round3( bottom ) };

		},
	};

}

// It stands on something: a footing, existing work or another pour (levelBy 'footing', on), its
// bottom that one's top.
export function standsOn( params ) {

	return params?.levelBy === 'footing' && !! params.on;

}

// The pours' own (concrete.js, extrude.js).
export const FOOTING_LIFT = { key: 'depth', min: 0.1, max: 3 };
export const WALL_LIFT = { key: 'height', min: 0.3, max: 12 };
export const COLUMN_LIFT = { key: 'height', min: 0.3, max: 15 };
export const SLAB_LIFT = { key: 'thickness', min: 0.075, max: 1.5 };
export const EXTRUDE_LIFT = { key: 'height', min: 0.05, max: 30 };
// An existing structure's (existing.js): moved up or down, or its top pulled, as a pour's.
export const EXISTING_LIFT = { key: 'height', min: 0.05, max: 100 };

// Metres moved along an arrow, from pixels the pointer went along it on screen. `axis`: the unit
// vector of a metre along the arrow on screen; perMetre: pixels a metre. Snapped to `step`.
export function alongArrow( dx, dy, { axis, perMetre }, step ) {

	return snapTo( ( dx * axis.x + dy * axis.y ) / perMetre, step );

}

// A typed length: "1.25", "-0.3", "1,25", "+2 m", "1250 mm", "1,250 mm"; NaN if it isn't one. A
// comma is the decimal point, but in whole millimetres written in thousands ("1,250 mm"), as on
// drawings, it isn't.
export function parseTyped( text ) {

	// In either system, a bare number in the units shown (units.js).
	return parseLength( text );

}

export function snapTo( value, step ) {

	return round3( Math.round( value / step ) * step );

}

function clamp( value, min, max ) {

	return Math.min( max, Math.max( min, value ) );

}

function round3( value ) {

	return Math.round( value * 1000 ) / 1000 + 0;

}
