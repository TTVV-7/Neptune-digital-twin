// The fresh concrete's lateral pressure on wall and column forms, by [ACI347] ACI 347R-14 4.2.2
// (CSA S269.3 points to the same method: verify it matches), and the fastest pour a form rated for a
// pressure takes. No three.js and no DOM: the form designs (formwork-design.js), the MCP server and
// the tests read it. docs/concrete.md sets the formulas out.
//
// Pressures are kPa, rates m/h (the rise of the concrete in the form), temperatures °C (the
// concrete's as placed), densities kg/m³, heights m (the form's, the most the concrete stands in it).

import { DENSITY, G } from './concrete-sizes.js';

// Dropdown names -> values: the cement and its admixtures ([ACI347] Table 4.2.2.1c, in A23.1's
// cement names), and how it's placed.
export const CEMENTS = {
	'GU, HE, MS or HS, no retarder': 'gu',
	'with a retarder': 'gu-retarded',
	'blend under 70 % slag / 40 % fly ash': 'blend',
	'blend with a retarder': 'blend-retarded',
	'over 70 % slag or 40 % fly ash': 'high-scm',
};
export const PLACEMENTS = {
	'from the top, vibrated': 'top',
	'full liquid head (SCC, pumped from below, high slump)': 'full-head',
};

// Walls placed no faster than this (m/h) and no deeper than WALL_DEPTH take the first formula; up to
// TALL_RATE the second; faster, the full liquid head [ACI347] 4.2.2.1.
const SLOW_RATE = 2.1;
const WALL_DEPTH = 4.2;
const TALL_RATE = 4.5;
// The least design pressure is 30 Cw kPa [ACI347].
const LEAST = 30;

// Cw, for the concrete's unit weight [ACI347] Table 4.2.2.1b: under 2240 kg/m³ 0.5 ( 1 + ρ / 2320 ),
// at least 0.80; 2240 to 2400 1.0; over 2400 ρ / 2320.
export function unitWeightCoefficient( density = DENSITY ) {

	if ( density < 2240 ) return Math.max( 0.8, 0.5 * ( 1 + density / 2320 ) );
	if ( density <= 2400 ) return 1;
	return density / 2320;

}

// Cc, for its chemistry [ACI347] Table 4.2.2.1c: plain cements without a retarder 1.0; with a
// retarder, or a blend under 70 % slag or 40 % fly ash, 1.2; a blend with a retarder, or over 70 %
// slag or 40 % fly ash, 1.4.
export function chemistryCoefficient( cement = 'gu' ) {

	return { gu: 1, 'gu-retarded': 1.2, blend: 1.2, 'blend-retarded': 1.4, 'high-scm': 1.4 }[ cement ] ?? 1;

}

// The design pressure on a form: { design, head, formula, Cw, Cc }, kPa. `formula` is the one that
// set it: 'rate' (walls placed slowly and not deep, or any column: 'column'), 'tall' (deeper or
// faster walls), 'least' (30 Cw) or 'head' (the full liquid head ρ g h, which caps every formula and
// is the pressure outright for full-head placement and walls poured faster than 4.5 m/h).
export function formPressure( { element = 'wall', height, rate = 1.5, temp = 10, density = DENSITY, cement = 'gu', placement = 'top' } ) {

	const Cw = unitWeightCoefficient( density );
	const Cc = chemistryCoefficient( cement );
	const head = density * G * height / 1000;
	const T = temp + 17.8;
	const out = ( design, formula ) => ( { design, head, formula, Cw, Cc } );
	if ( placement === 'full-head' ) return out( head, 'head' );
	let formula, p;
	if ( element === 'column' ) {

		formula = 'column';
		p = 7.2 + 785 * rate / T;

	} else if ( rate > TALL_RATE ) return out( head, 'head' );
	else if ( rate <= SLOW_RATE && height <= WALL_DEPTH ) {

		formula = 'rate';
		p = 7.2 + 785 * rate / T;

	} else {

		formula = 'tall';
		p = 7.2 + 1156 / T + 244 * rate / T;

	}

	p *= Cw * Cc;
	if ( p < LEAST * Cw ) {

		p = LEAST * Cw;
		formula = 'least';

	}

	return p >= head ? out( head, 'head' ) : out( p, formula );

}

// The fastest rate (m/h, rounded down to 0.05) whose pressure is at or under `rating` (kPa), for a
// form of `height`: Infinity where even the full head is under it, 0 where even the least is over.
// The pressure only grows with the rate, so the steps are walked up from 0 to 10 m/h.
export function maxRate( rating, { element = 'wall', height, temp = 10, density = DENSITY, cement = 'gu' } ) {

	const at = rate => formPressure( { element, height, rate, temp, density, cement } ).design;
	if ( density * G * height / 1000 <= rating + 1e-9 ) return Infinity;
	let best = 0;
	for ( let k = 1; k <= 200; k ++ ) {

		const rate = k * 0.05;
		if ( at( rate ) > rating + 1e-9 ) break;
		best = Math.round( rate * 100 ) / 100;

	}

	return best;

}
