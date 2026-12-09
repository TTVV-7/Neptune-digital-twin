// Embeds: anchor rods cast into a pour (or drilled and epoxied into existing concrete), with their
// base plate, the non-shrink grout under it, sleeves round the rods' tops and a template to set them
// by. In a bolt circle (its diameter and how many) or a grid (rows × columns at a spacing), turned to
// a heading. Its rods stand `projection` m clear above the concrete's top (through the grout and the
// plate) and go `embed` m into it, a heavy hex nut and plate washer on their embedded ends (cast in);
// each rod is embed + projection + a nut and washer's allowance long. Checked for embedment, edge
// distance and spacing against typical figures (to verify: ACI 318-19 Chapter 17, CSA A23.3-19 Annex
// D), the anchors' design (breakout, pullout, side-face blowout) the engineer's.
//
// Saved as a kind of its own (EMBED), into a pour (on: its id) at the pour's top, or at a level (top).
// Frames: its own (plan [ u, v ], y up from the concrete's top).
//
// Or in a side face of what it's set in (face: its number, as embed-face.js numbers them, December
// 2026): an embed plate on a wall's or a block's side, its rods level, straight into it. Its middle
// `along` m to the right of the face's middle (seen from outside) and `below` m under the concrete's
// top, its pattern turned `turn` degrees (clockwise, seen from outside) in the face; the frame then
// [ u (across, to the right), v (up) ] on the face, y out of it. And bars at each rod: `barsPerRod`
// straight `barSize` bars `barLength` long beside each rod, within 50 mm of it (anchor
// reinforcement, as ST231 Detail 1 has two 20M at each anchor bolt).
//
// No scene, no DOM and no three.js: the editor (embed.js), the MCP server and the tests use it.

import { adhesiveFor } from './dowel-design.js';
import { ADHESIVES, GROUTS } from './concrete-design.js';
import { insidePolygon } from './polygon.js';
import { BARS, barOf, sizeText } from './rebar-sizes.js';

export const EMBED = 'embed';
const INCH = 0.0254;
// Anchor rod sizes and their diameters (m): ASTM F1554 in inches, metric property class rods in mm.
export const ROD_SIZES = {
	'1/2"': 0.5 * INCH, '5/8"': 0.625 * INCH, '3/4"': 0.75 * INCH, '7/8"': 0.875 * INCH, '1"': INCH, '1-1/4"': 1.25 * INCH, '1-1/2"': 1.5 * INCH, '1-3/4"': 1.75 * INCH, '2"': 2 * INCH,
	M12: 0.012, M16: 0.016, M20: 0.02, M24: 0.024, M30: 0.03, M36: 0.036,
};
export const PATTERNS = [ 'circle', 'grid' ];
// How they're installed: cast in (set in the forms before the pour) or post-installed (drilled and
// bonded with an adhesive once the concrete is hard). '' (as saved, the default): cast into new
// concrete, post-installed into existing.
export const INSTALLS = [ 'cast-in', 'post-installed' ];
// Adhesives' cure before the rods are loaded, at 20 °C (the makers' data: longer in the cold).
export const CURE = {
	'HIT-RE500': 'about 7 h at 20 °C for HIT-RE 500 V3 (longer below that: Hilti\'s data)',
	'HIT-HY200': 'about 1 h at 20 °C for HIT-HY 200-A, 3 h for -R (longer below that: Hilti\'s data)',
	epoxy: 'typically about 24 h at 20 °C for an epoxy (longer below that: the maker\'s data)',
};
// Adhesive anchors go into concrete at least this many days old unless the maker's approval says
// otherwise (ACI 318-19 17.2.2).
export const ADHESIVE_AGE = 21;
// Typical least figures for headed cast-in anchor rods, in rod diameters: embedment 12 (common
// practice), edge distance 6 (ACI 318-19 17.9.2 for torqued anchors), spacing 4 (17.9.2).
export const LEAST = { embed: 12, edge: 6, spacing: 4 };
const SOURCE = 'ACI 318-19 Chapter 17 (17.9.2) / CSA A23.3-19 Annex D (verify); typical values';

export function embedDefaults() {

	return { label: '', size: '3/4"', pattern: 'circle', diameter: 0.3, count: 4, rows: 2, cols: 2, spacingX: 0.3, spacingY: 0.3, projection: 0.15, embed: 0.3, sleeveDia: 0, sleeveLength: 0, template: true, plateWidth: 0, plateLength: 0, plateThickness: 0.025, grout: 0, on: '', top: null, install: '', adhesive: 'epoxy', face: 0, along: 0, below: 0.3, turn: 0, barsPerRod: 0, barSize: '20M', barLength: 1 };

}

const clamp = ( value, min, max, fallback ) => {

	if ( value === null || value === undefined || value === '' ) return fallback;
	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

};
const r3 = v => Math.round( v * 1000 ) / 1000;

// Its params with defaults filled in and clamped. Cheap, and never throws.
export function normaliseEmbed( p = {} ) {

	const d = embedDefaults();
	return {
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 12 ) : '',
		size: Object.hasOwn( ROD_SIZES, p.size ) ? p.size : d.size,
		pattern: PATTERNS.includes( p.pattern ) ? p.pattern : d.pattern,
		diameter: r3( clamp( p.diameter, 0.05, 5, d.diameter ) ),
		count: Math.round( clamp( p.count, 1, 64, d.count ) ),
		rows: Math.round( clamp( p.rows, 1, 20, d.rows ) ),
		cols: Math.round( clamp( p.cols, 1, 20, d.cols ) ),
		spacingX: r3( clamp( p.spacingX, 0.02, 5, d.spacingX ) ),
		spacingY: r3( clamp( p.spacingY, 0.02, 5, d.spacingY ) ),
		projection: r3( clamp( p.projection, 0.01, 2, d.projection ) ),
		embed: r3( clamp( p.embed, 0.03, 3, d.embed ) ),
		sleeveDia: r3( clamp( p.sleeveDia, 0, 0.3, 0 ) ),
		sleeveLength: r3( clamp( p.sleeveLength, 0, 2, 0 ) ),
		template: p.template !== false,
		plateWidth: r3( clamp( p.plateWidth, 0, 3, 0 ) ),
		plateLength: r3( clamp( p.plateLength, 0, 3, 0 ) ),
		plateThickness: r3( clamp( p.plateThickness, 0.005, 0.15, d.plateThickness ) ),
		grout: r3( clamp( p.grout, 0, 0.2, 0 ) ),
		on: typeof p.on === 'string' && /^[a-z0-9]{1,20}$/i.test( p.on ) ? p.on : '',
		top: p.top === null || p.top === undefined || p.top === '' || ! Number.isFinite( Number( p.top ) ) ? null : r3( Math.min( 9000, Math.max( - 1000, Number( p.top ) ) ) ),
		install: INSTALLS.includes( p.install ) ? p.install : '',
		adhesive: Object.hasOwn( ADHESIVES, p.adhesive ) ? p.adhesive : d.adhesive,
		face: Math.round( clamp( p.face, 0, 999, 0 ) ),
		along: r3( clamp( p.along, - 100, 100, 0 ) ),
		below: r3( clamp( p.below, 0, 100, d.below ) ),
		turn: Math.round( clamp( p.turn, - 180, 180, 0 ) * 10 ) / 10,
		barsPerRod: Math.round( clamp( p.barsPerRod, 0, 4, 0 ) ),
		barSize: Object.hasOwn( BARS, p.barSize ) ? p.barSize : d.barSize,
		barLength: r3( clamp( p.barLength, 0.2, 6, d.barLength ) ),
	};

}

// As saved: every key only where it differs from its default.
export function saveEmbed( params ) {

	const d = embedDefaults();
	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) if ( d[ key ] !== value ) out[ key ] = value;
	return out;

}

export function nextEmbedLabel( labels ) {

	const taken = labels.map( label => /^AR(\d+)$/i.exec( String( label ?? '' ).trim() ) ).filter( Boolean ).map( m => Number( m[ 1 ] ) );
	return `AR${ taken.length ? Math.max( ...taken ) + 1 : 1 }`;

}

export const rodDiameter = params => ROD_SIZES[ params.size ];

// Whether they're drilled and bonded: post-installed, or into existing concrete (which can't be cast
// into) unless cast-in is asked for.
export const postInstalled = ( params, existing = false ) => params.install === 'post-installed' || ( existing && params.install !== 'cast-in' );

// The rods' positions in its frame: [ [ u, v ], ... ].
export function rodSpots( params ) {

	if ( params.pattern === 'circle' ) {

		const r = params.diameter / 2;
		if ( params.count === 1 ) return [ [ 0, 0 ] ];
		// The first on its front (+v), clockwise from above, as faces are numbered.
		return Array.from( { length: params.count }, ( _, k ) => {

			const a = 2 * Math.PI * k / params.count;
			return [ r3( r * Math.sin( a ) ) + 0, r3( r * Math.cos( a ) ) + 0 ];

		} );

	}

	const out = [];
	for ( let i = 0; i < params.rows; i ++ ) for ( let j = 0; j < params.cols; j ++ ) out.push( [ r3( ( j - ( params.cols - 1 ) / 2 ) * params.spacingX ), r3( ( ( params.rows - 1 ) / 2 - i ) * params.spacingY ) ] );
	return out;

}

// A nut and washer's allowance past the projection (m): about two rod diameters (a heavy hex nut, a
// washer and a few threads past it), to 5 mm.
export const nutAllowance = d => Math.ceil( 2 * d / 0.005 - 1e-9 ) * 0.005;

// Its base plate (where it has one): its size, or the rods' pattern plus 2 × 1.5 d edge each way.
export function plateOf( params ) {

	if ( ! ( params.plateWidth > 0 ) || ! ( params.plateLength > 0 ) ) return null;
	return { width: params.plateWidth, length: params.plateLength, thickness: params.plateThickness };

}

// Whether it has grout under a base plate: then that grout is the grout on the pour's top (the
// pour's own isn't drawn or counted: pour-works.js groutOf).
export const plateGrouted = params => onTop( params ) && !! plateOf( params ) && params.grout > 0;

// Whether they stand out of the concrete's top (not a side face).
export const onTop = params => ! ( Number( params?.face ) > 0 );

// Bars beside each rod: their spots (in its frame, as rodSpots), `per` of them round each rod within
// 50 mm of it (its side to the bar's): across it, then above and below it.
export const BAR_GAP = 0.05;
export function barSpots( params ) {

	const per = params.barsPerRod;
	if ( ! ( per > 0 ) ) return [];
	const off = rodDiameter( params ) / 2 + BAR_GAP / 2 + barOf( params.barSize ).db / 2;
	const round = [ [ - off, 0 ], [ off, 0 ], [ 0, off ], [ 0, - off ] ].slice( 0, per );
	return rodSpots( params ).flatMap( ( [ u, v ] ) => round.map( ( [ du, dv ] ) => [ r3( u + du ), r3( v + dv ) ] ) );

}

// What it takes, and its checks: { rods: [ { mark, size, diameter, length, count } ], nuts, washers,
// sleeves, template, grout (under its plate: { volume, bags }), plate, flags }. `concrete`: what it's
// set in, { label, rings (its outline in the embed's frame), depth (m below its top), existing } or
// null.
export function embedTakeoff( params, concrete = null ) {

	const d = rodDiameter( params );
	const spots = rodSpots( params );
	const count = spots.length;
	const length = r3( params.embed + params.projection + nutAllowance( d ) );
	const label = params.label || 'AR';
	const rods = [ { mark: `${ label }-1`, size: params.size, diameter: d, length, count, embed: params.embed, projection: params.projection } ];
	const existing = concrete?.existing === true;
	// Drilled and bonded (post-installed, or into existing work): no embedded nut, no template.
	const drilled = postInstalled( params, existing );
	const plate = plateOf( params );
	const flags = [];
	const add = ( id, level, text, source = SOURCE ) => flags.push( { id, level, text, source } );
	// Sizes as the pour it's set in writes them: mm by CSA, inches by ACI.
	const code = concrete?.code === 'aci' ? 'aci' : 'csa';
	const mm = m => sizeText( m, code );
	// Hardware: a nut and washer on top, a levelling nut and washer under a plate on grout, and a heavy
	// hex nut with a plate washer on a cast-in rod's embedded end.
	// Grout only under a plate on the concrete's top (plateGrouted): one on a side face takes none.
	const grouted = plateGrouted( params );
	const perRod = { nuts: 1 + ( grouted ? 1 : 0 ) + ( drilled ? 0 : 1 ), washers: 1 + ( grouted ? 1 : 0 ) + ( drilled ? 0 : 1 ) };
	const grout = grouted ? groutUnder( plate, params.grout ) : null;
	const bars = params.barsPerRod > 0 ? { mark: `${ label }-B`, size: params.barSize, length: params.barLength, count: params.barsPerRod * count, kg: Math.round( params.barsPerRod * count * params.barLength * barOf( params.barSize ).kg * 10 ) / 10 } : null;
	const out = { code, rods, bars, nuts: perRod.nuts * count, washers: perRod.washers * count, sleeves: params.sleeveDia > 0 && params.sleeveLength > 0 ? { count, diameter: params.sleeveDia, length: params.sleeveLength } : null, template: params.template && ! drilled ? 1 : 0, plate, grout, existing, install: drilled ? 'post-installed' : 'cast-in', flags };
	if ( drilled ) {

		// Drilled and bonded: a hole about 4 mm over the rod, as deep as the embedment.
		const hole = { mm: Math.round( d * 1000 + 4 ), words: sizeText( Math.round( d * 1000 + 4 ) / 1000, code ) };
		out.adhesive = adhesiveFor( { hole, size: null, embed: params.embed, count, rod: d }, params.adhesive );
		out.hole = { ...hole, depth: params.embed, count };

	}

	const how = existing && drilled && params.install === '' ? ', drilled and epoxied, threaded full length' : drilled ? `, post-installed (drilled and bonded with ${ out.adhesive.name }), threaded full length` : ', cast in with a heavy hex nut and plate washer on each embedded end';
	add( 'rods', 'note', `${ count } ${ params.size } anchor rod${ count > 1 ? 's' : '' } ${ mm( length ) } long (${ mm( params.embed ) } embedded, ${ mm( params.projection ) } out, ${ mm( nutAllowance( d ) ) } for the nut and washer)${ how }; ${ out.nuts } nuts, ${ out.washers } washers${ out.sleeves ? `, ${ count } sleeves ${ mm( params.sleeveDia ) } × ${ mm( params.sleeveLength ) }` : '' }${ out.template ? ', a template to set them by (checked against the steel drawings before the pour)' : '' }.`, 'tool default' );
	if ( bars ) add( 'embed-bars', 'note', `${ bars.count } ${ bars.size } bar${ bars.count > 1 ? 's' : '' } ${ mm( bars.length ) } long, ${ params.barsPerRod } at each rod within ${ mm( BAR_GAP ) } of it (${ bars.mark }, ${ bars.kg } kg): tie them to the cage before the pour.`, 'tool default; the engineer\'s anchor reinforcement' );
	if ( params.embed < LEAST.embed * d - 1e-6 ) add( 'embed-short', 'warn', `${ mm( params.embed ) } embedded is under the ${ mm( LEAST.embed * d ) } (12 rod diameters) anchor rods are typically given: deeper, or the engineer's design (concrete breakout, pullout).` );
	const spacing = leastApart( spots );
	if ( count > 1 && spacing < LEAST.spacing * d - 1e-6 ) add( 'embed-spacing', 'warn', `The rods are ${ mm( spacing ) } apart, under the ${ mm( LEAST.spacing * d ) } (4 rod diameters) least for ${ drilled ? 'anchors (the adhesive\'s ESR / CCMC data gives its own)' : 'cast-in anchors' }: spread them, or the engineer's to check.` );
	if ( concrete?.missing ) add( 'embed-face', 'stop', `${ concrete.label } has no face ${ concrete.face }: pick one of its faces (or its top).`, 'tool default' );
	if ( concrete?.rings?.length ) {

		const edges = spots.map( p => inside( concrete.rings, p ) ? edgeDistance( concrete.rings, p ) : - 1 );
		if ( edges.some( e => e < 0 ) ) add( 'embed-outside', 'stop', concrete.face ? `Some rods are off ${ concrete.label }'s face ${ concrete.face }: move them (along, below), or the pattern, onto it.` : `Some rods are outside ${ concrete.label } on plan: move them, or the pattern, into it.`, 'tool default' );
		else {

			const edge = Math.min( ...edges );
			out.edge = edge;
			if ( edge < LEAST.edge * d - 1e-6 ) add( 'embed-edge', 'warn', `The nearest rod is ${ mm( edge ) } from ${ concrete.label }'s edge, under the ${ mm( LEAST.edge * d ) } (6 rod diameters) for anchors that are torqued: move them in, add hairpins or ties round them, or the engineer's to check side-face blowout and breakout.` );

		}

	}

	if ( concrete && Number.isFinite( concrete.depth ) && params.embed > concrete.depth - 0.075 + 1e-6 ) add( 'embed-deep', 'warn', `${ mm( params.embed ) } embedded, and ${ concrete.label } is ${ mm( concrete.depth ) } deep: leave ${ mm( 0.075 ) } under the rods' ends (shorter rods, or a deeper pour).`, 'CSA A23.1-19 Table 17 (cover); tool default' );
	if ( existing && ! drilled ) add( 'embed-cast-existing', 'stop', `Cast in, but ${ concrete.label } is existing concrete: they can only be drilled and bonded into it (post-installed).`, 'tool default' );
	if ( drilled && ! existing ) {

		const a = out.adhesive;
		add( 'embed-post', 'note', `Post-installed into new concrete${ concrete ? ` (${ concrete.label })` : '' }: ${ count } holes ${ out.hole.words } across, ${ mm( params.embed ) } deep; about ${ Math.round( a.perHole ) } mL of adhesive a hole, ${ Math.round( a.total ) } mL in all: ${ a.cartridges } × ${ a.cartridge } mL cartridge${ a.cartridges > 1 ? 's' : '' } of ${ a.name } (verify with the maker's calculator). Rods threaded full length.`, 'the adhesive maker\'s ESR / CCMC data' );
		add( 'embed-age', 'note', `Adhesive anchors go into concrete at least ${ ADHESIVE_AGE } days old: drilling sooner needs the adhesive maker's approval for early-age concrete (verify).`, 'ACI 318-19 17.2.2 (verify)' );

	}

	if ( drilled ) add( 'embed-cure', 'note', `Cure before loading or torquing the nuts: ${ CURE[ out.adhesive.key ] ?? CURE.epoxy }; verify with the maker's data for the concrete's temperature.`, 'the adhesive maker\'s data (verify)' );
	if ( drilled && existing ) add( 'embed-existing', 'note', `Into existing concrete (${ concrete.label }): ${ out.hole.words } holes ${ mm( params.embed ) } deep, about ${ Math.round( out.adhesive.perHole ) } mL of adhesive a hole (${ out.adhesive.cartridges } × ${ out.adhesive.cartridge } mL cartridge${ out.adhesive.cartridges > 1 ? 's' : '' } of ${ out.adhesive.name }, verify with the maker's calculator). GPR scan the existing concrete for bars before drilling.`, 'the adhesive maker\'s ESR / CCMC data' );
	// The plate's grout wins over the grout on the pour's top: that isn't drawn or counted while it's here.
	if ( grout && concrete?.grout > 0 ) add( 'grout-plate', 'note', `${ concrete.label }'s own ${ mm( concrete.grout ) } of grout on its top isn't drawn or counted: the plate's grout (${ mm( params.grout ) }) is the grout there. Set ${ concrete.label }'s grout to 0 to say so.`, 'tool default' );
	if ( grout ) add( 'embed-grout', 'note', `Non-shrink grout under the plate, ${ mm( params.grout ) }: ${ grout.volume.toFixed( 3 ) } m³, ${ grout.bags } × ${ GROUTS[ 'non-shrink' ].bag } kg bag${ grout.bags > 1 ? 's' : '' } (about ${ GROUTS[ 'non-shrink' ].yield } m³ a bag, 10 % over and a ${ mm( 0.05 ) } skirt round the plate: verify the yield on the bag).`, 'the grout maker\'s data' );
	add( 'embed-design', 'note', 'Typical figures only: the anchors\' design (steel, concrete breakout, pullout, side-face blowout) is the engineer\'s, to ACI 318-19 Chapter 17 / CSA A23.3-19 Annex D; check the rods\' layout against the steel erector\'s drawings.', SOURCE );
	return out;

}

// Grout under a plate: its area plus a 50 mm skirt round it, its thickness; bags 10 % over.
export function groutUnder( plate, thickness ) {

	const volume = ( plate.width + 0.1 ) * ( plate.length + 0.1 ) * thickness;
	return { volume, bags: Math.ceil( volume * 1.1 / GROUTS[ 'non-shrink' ].yield - 1e-9 ) };

}

const edgesOf = rings => rings.flatMap( ring => ring.map( ( p, i ) => [ p, ring[ ( i + 1 ) % ring.length ] ] ) );
const inside = ( rings, [ x, y ] ) => rings.reduce( ( odd, ring ) => insidePolygon( ring, x, y ) ? ! odd : odd, false );
function edgeDistance( rings, [ x, y ] ) {

	let best = Infinity;
	for ( const [ p, q ] of edgesOf( rings ) ) {

		const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
		const l2 = ex * ex + ey * ey;
		const t = l2 > 0 ? Math.max( 0, Math.min( 1, ( ( x - p[ 0 ] ) * ex + ( y - p[ 1 ] ) * ey ) / l2 ) ) : 0;
		best = Math.min( best, Math.hypot( x - p[ 0 ] - ex * t, y - p[ 1 ] - ey * t ) );

	}

	return best;

}

function leastApart( points ) {

	let best = Infinity;
	for ( let i = 0; i < points.length; i ++ ) for ( let j = i + 1; j < points.length; j ++ ) best = Math.min( best, Math.hypot( points[ i ][ 0 ] - points[ j ][ 0 ], points[ i ][ 1 ] - points[ j ][ 1 ] ) );
	return best;

}
