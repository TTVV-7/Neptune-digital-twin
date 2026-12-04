import { DoubleSide, Matrix4, PlaneGeometry } from 'three';
import { drawn, FT, GALVANISED, IN, mat, Parts, STEEL } from './parts.js';
import { RAIL_X } from './site-extras.js';

// Lineside rail pieces and site gear the library was missing, built in code at real North American
// sizes (no brands): an overhead line mast with its cantilever, a colour light signal and a bulkhead
// flatcar loaded with ties for a rail job; a retractable loading platform at a slab edge, a
// chain-lift builder's skip and stacked welded wire mesh for a building site. Like the other built-in
// pieces each stands on y = 0 with its front facing -Z (+X is its right). The rail pieces line up
// with a track panel placed at the same heading: the track runs along z, the mast and signal stand
// to its right, with the track's centre 3.0 and 2.4 m to their left.

const _m = new Matrix4();

export const RAIL_SITE_GEAR_ITEMS = [
	// Rail.
	{ id: 'ocs-mast-cantilever', name: 'Overhead line mast with cantilever (OCS, 8 m H-beam, 10 m of contact and messenger wire)', category: 'Rail',
		keywords: 'ocs ole overhead catenary contact system overhead line equipment electrification mast pole cantilever contact wire messenger wire dropper insulator steady arm light rail lrt streetcar tram 25 kv',
		build: ocsMast },
	{ id: 'rail-signal-3-light', name: 'Railway signal, 3-light colour light on mast with ladder (17 ft)', category: 'Rail',
		keywords: 'railway signal railroad signal colour light color light signal 3 aspect three aspect block signal lineside signal mast ladder target lamps red yellow green',
		build: railSignal },
	{ id: 'flatcar-bulkhead-ties', name: 'Bulkhead flatcar loaded with timber ties (66 ft deck, 2 tiers of tie bundles, ~750 ties)', category: 'Rail',
		keywords: 'flatcar flat car bulkhead flat railcar rail car freight car wagon tie car ties sleepers material train work train trucks bogies',
		build: bulkheadFlatcar },
	// Site gear.
	{ id: 'loading-platform-cantilever', name: 'Cantilever loading platform, retractable (10 × 15 ft deck, 2 t, mesh sides and gate, props to the slab above)', category: 'Access & scaffolding',
		keywords: 'loading platform cantilever platform loading bay retractable platform crane landing platform slab edge material platform crane loading deck props back propped',
		build: loadingPlatform },
	{ id: 'skip-chain-lift-8yd', name: 'Builder\'s skip, chain-lift (8 yd³ / 6 m³, 12 ft)', category: 'Waste',
		keywords: 'skip skip bin builders skip chain lift skip loader dumpster rubbish waste bin debris container mini skip',
		build: chainLiftSkip },
	{ id: 'wire-mesh-sheets-stack', name: 'Welded wire mesh sheets on dunnage (2 stacks of 20, 8 × 20 ft, 6 × 6 in W4.0)', category: 'Materials',
		keywords: 'welded wire mesh welded wire fabric wwf wwm reinforcing mesh slab mesh sheets rebar mat steel mesh concrete reinforcement dunnage',
		build: wireMeshStack },
];

const YELLOW = () => mat( 0xf2c200, { roughness: 0.5, metalness: 0.2 } );
const DARK = () => mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
const TIMBER = () => mat( 0x8a6a48, { roughness: 0.9 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );

// --- overhead line mast ----------------------------------------------------------------------

// A galvanised H-beam mast on a concrete foundation, 3.0 m from the centre of the track, with a
// hinged tube cantilever reaching over it: the inclined cantilever tube and the stay off two
// insulators, the messenger wire on a clamp at the tip (6.9 m above the rail), and a register tube
// and steady arm holding the contact wire at 5.5 m, staggered 0.2 m. Five metres of both wires
// either side, joined by droppers, show which way the line runs.
function ocsMast() {

	const parts = new Parts();
	const galv = GALVANISED();
	const tube = mat( 0xb9bdc0, { roughness: 0.4, metalness: 0.7 } );
	const copper = mat( 0x8a5a32, { roughness: 0.45, metalness: 0.7 } );
	const bronze = mat( 0x55483c, { roughness: 0.5, metalness: 0.6 } );
	const glaze = mat( 0x6b3320, { roughness: 0.25 } );

	// Foundation, base plate and the mast: flanges across x so the cantilever's pull is on the
	// strong axis.
	const foot = 0.3;
	const top = 8;
	parts.box( CONCRETE(), [ 0.9, foot, 0.9 ], [ 0, 0, 0 ] );
	parts.box( galv, [ 0.5, 0.03, 0.5 ], [ 0, foot, 0 ] );
	for ( const x of [ - 0.12, 0.12 ] ) parts.box( galv, [ 0.02, top - foot, 0.25 ], [ x, foot, 0 ] );
	parts.box( galv, [ 0.22, top - foot, 0.012 ], [ 0, foot, 0 ] );
	parts.box( galv, [ 0.28, 0.02, 0.28 ], [ 0, top, 0 ] );
	for ( const [ x, z ] of [ [ - 0.18, - 0.18 ], [ 0.18, - 0.18 ], [ 0.18, 0.18 ], [ - 0.18, 0.18 ] ] ) parts.cylinder( galv, 0.02, 0.1, [ x, foot, z ], 8 );

	// The mast's number on a plate facing the track.
	const plate = drawn( 'ocs mast number', [ 128, 192 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f4f0';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 64px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '214', w / 2, h * 0.32 );
		ctx.fillText( '18', w / 2, h * 0.7 );

	} );
	parts.add( plate, new PlaneGeometry( 0.2, 0.3 ), _m.makeRotationY( - Math.PI / 2 ).setPosition( - 0.132, 2.6, 0 ) );

	// An insulator along x from a to b at height y: a glazed core with sheds.
	const insulator = ( a, b, y ) => {

		parts.rod( glaze, [ a, y, 0 ], [ b, y, 0 ], 0.035, 10 );
		const sheds = 6;
		for ( let i = 0; i < sheds; i ++ ) {

			const x = a + ( b - a ) * ( i + 0.75 ) / ( sheds + 0.5 );
			parts.rod( glaze, [ x - 0.006, y, 0 ], [ x + 0.006, y, 0 ], 0.075, 14 );

		}

	};

	// Brackets on the mast's track face, the two insulators and the tubes.
	const face = - 0.13;
	const [ low, high ] = [ 5.75, 7.35 ];
	for ( const y of [ low, high ] ) parts.box( galv, [ 0.06, 0.16, 0.14 ], [ face - 0.03, y - 0.08, 0 ] );
	insulator( face - 0.06, - 0.6, low );
	insulator( face - 0.06, - 0.6, high );
	const tip = [ - 3.4, 7.0, 0 ];
	const at = x => low + ( tip[ 1 ] - low ) * ( - 0.6 - x ) / ( - 0.6 - tip[ 0 ] );
	parts.rod( tube, [ - 0.6, low, 0 ], tip, 0.03, 10 );
	parts.rod( tube, [ - 0.6, high, 0 ], [ - 3.0, at( - 3.0 ), 0 ], 0.022, 10 );
	parts.sphere( tube, 0.035, tip, [ 10, 6 ] );

	// Messenger clamp at the track's centre, then the drop tube, register tube and steady arm.
	const messenger = 6.9;
	parts.box( bronze, [ 0.08, messenger - at( - 3.0 ), 0.06 ], [ - 3.0, at( - 3.0 ), 0 ] );
	parts.rod( tube, [ - 2.2, at( - 2.2 ), 0 ], [ - 2.2, 5.85, 0 ], 0.02, 8 );
	parts.rod( tube, [ - 2.2, 5.85, 0 ], [ - 3.6, 5.85, 0 ], 0.02, 8 );
	const contact = [ - 3.2, 5.5 ];
	parts.rod( tube, [ - 3.55, 5.85, 0 ], [ contact[ 0 ] + 0.02, contact[ 1 ] + 0.03, 0 ], 0.014, 8 );
	parts.box( bronze, [ 0.05, 0.04, 0.08 ], [ contact[ 0 ], contact[ 1 ] + 0.005, 0 ] );

	// Five metres of wire each way: the messenger sagging slightly from the clamp, the contact
	// wire level, droppers between them.
	const reach = 5;
	const sag = z => messenger - 0.06 * ( z / reach ) ** 2;
	const steps = [ - 5, - 3.75, - 2.5, - 1.25, 0, 1.25, 2.5, 3.75, 5 ];
	parts.path( copper, steps.map( z => [ - 3.0, sag( z ), z ] ), 0.009, 6, false );
	parts.rod( copper, [ contact[ 0 ], contact[ 1 ], - reach ], [ contact[ 0 ], contact[ 1 ], reach ], 0.007, 6 );
	for ( const z of [ - 4.5, - 2.25, 2.25, 4.5 ] ) parts.rod( copper, [ - 3.0, sag( z ), z ], [ contact[ 0 ], contact[ 1 ] + 0.007, z ], 0.004, 4 );

	// Earth bond down the mast's back into the foundation.
	parts.rod( copper, [ 0.13, 6.0, 0.05 ], [ 0.13, foot + 0.02, 0.05 ], 0.008, 6 );

	return parts.build();

}

// --- colour light signal -----------------------------------------------------------------------

// A three-light block signal on a 5 in pipe mast, 2.4 m from the track's centre, facing trains
// coming toward it (-Z): green over yellow over red in a black head, each lens under a hood, on a
// black target with a white border; red lit. A ladder up the back to a platform behind the head, a
// junction box and the signal's number plate on the mast.
function railSignal() {

	const parts = new Parts();
	const galv = GALVANISED();
	const black = mat( 0x141516, { roughness: 0.7 } );
	const foot = 0.25;
	const mast = 0.065;
	const headY = 4.35;

	parts.box( CONCRETE(), [ 0.7, foot, 0.7 ], [ 0, 0, 0 ] );
	parts.box( galv, [ 0.4, 0.025, 0.4 ], [ 0, foot, 0 ] );
	parts.cylinder( galv, mast, headY - foot + 0.95, [ 0, foot, 0 ], 14 );
	parts.cylinder( galv, mast + 0.01, 0.02, [ 0, headY + 0.95, 0 ], 14 );

	// The target (border drawn on it), the head and three lenses with their hoods.
	const target = drawn( 'signal target', [ 128, 224 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f0f0ea';
		ctx.beginPath();
		ctx.roundRect( 0, 0, w, h, 52 );
		ctx.fill();
		ctx.fillStyle = '#121314';
		ctx.beginPath();
		ctx.roundRect( 6, 6, w - 12, h - 12, 48 );
		ctx.fill();

	}, { roughness: 0.7 } );
	const front = - mast - 0.3;
	parts.add( target, new PlaneGeometry( 0.62, 1.08 ), _m.makeRotationY( Math.PI ).setPosition( 0, headY + 0.47, front - 0.001 ) );
	parts.add( target, new PlaneGeometry( 0.62, 1.08 ), _m.makeTranslation( 0, headY + 0.47, front + 0.001 ) );
	parts.box( black, [ 0.3, 0.92, 0.26 ], [ 0, headY + 0.01, front + 0.13 ] );
	for ( const y of [ headY + 0.2, headY + 0.7 ] ) parts.box( galv, [ 0.12, 0.12, 0.1 ], [ 0, y, - mast - 0.03 ] );
	const lamps = [ [ 0x1fae4a, 0x062e14, 0 ], [ 0xf2b01e, 0x3a2a06, 0 ], [ 0xff2a1a, 0xff2a1a, 1.4 ] ];
	lamps.forEach( ( [ color, emissive, emissiveIntensity ], i ) => {

		const y = headY + 0.77 - i * 0.29;
		const lens = mat( color, { roughness: 0.2, emissive, emissiveIntensity } );
		parts.rod( lens, [ 0, y, front - 0.012 ], [ 0, y, front + 0.005 ], 0.105, 20 );
		parts.rod( black, [ 0, y, front - 0.004 ], [ 0, y, front + 0.01 ], 0.13, 20 );
		// The hood: a curved visor over the top of the lens, as an open half tube.
		for ( let k = 0; k < 7; k ++ ) {

			const a = Math.PI * ( 0.1 + 0.8 * k / 6 );
			parts.block( black, [ 0.05, 0.006, 0.2 ], [ Math.cos( a ) * 0.13, y + Math.sin( a ) * 0.13, front - 0.1 ], [ 0, 0, a - Math.PI / 2 ] );

		}

	} );

	// Ladder up the back, the platform behind the head with its rail, a junction box and the number.
	const back = mast + 0.12;
	const rungTop = headY - 0.15;
	for ( const x of [ - 0.2, 0.2 ] ) parts.box( galv, [ 0.05, rungTop - foot - 0.4, 0.012 ], [ x, foot + 0.4, back ] );
	for ( let y = foot + 0.6; y < rungTop; y += 0.3 ) parts.rod( galv, [ - 0.2, y, back ], [ 0.2, y, back ], 0.012, 6 );
	for ( const y of [ 1.5, 3.0 ] ) parts.box( galv, [ 0.06, 0.05, back - mast ], [ 0, y, ( back + mast ) / 2 ] );
	const deck = [ 0.75, 0.6 ];
	parts.box( mat( 0x7c8287, { roughness: 0.6, metalness: 0.5 } ), [ deck[ 0 ], 0.04, deck[ 1 ] ], [ 0, rungTop, mast + deck[ 1 ] / 2 ] );
	const railY = rungTop + 1.05;
	const corners = [ [ - deck[ 0 ] / 2, mast + 0.02 ], [ - deck[ 0 ] / 2, mast + deck[ 1 ] ], [ deck[ 0 ] / 2, mast + deck[ 1 ] ], [ deck[ 0 ] / 2, mast + 0.02 ] ];
	for ( const [ x, z ] of corners ) parts.rod( galv, [ x, rungTop + 0.04, z ], [ x, railY, z ], 0.018, 8 );
	for ( const y of [ railY, rungTop + 0.55 ] ) {

		parts.rod( galv, [ - deck[ 0 ] / 2, y, mast + 0.02 ], [ - deck[ 0 ] / 2, y, mast + deck[ 1 ] ], 0.018, 8 );
		parts.rod( galv, [ deck[ 0 ] / 2, y, mast + 0.02 ], [ deck[ 0 ] / 2, y, mast + deck[ 1 ] ], 0.018, 8 );
		parts.rod( galv, [ - deck[ 0 ] / 2, y, mast + deck[ 1 ] ], [ - 0.25, y, mast + deck[ 1 ] ], 0.018, 8 );
		parts.rod( galv, [ 0.25, y, mast + deck[ 1 ] ], [ deck[ 0 ] / 2, y, mast + deck[ 1 ] ], 0.018, 8 );

	}

	parts.box( mat( 0x9ea3a6, { roughness: 0.5, metalness: 0.4 } ), [ 0.3, 0.4, 0.18 ], [ mast + 0.15, 1.1, 0 ] );
	parts.rod( DARK(), [ mast + 0.15, 1.1, 0 ], [ mast + 0.15, foot, 0 ], 0.02, 8 );
	const number = drawn( 'signal number plate', [ 192, 96 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f4f0';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 60px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '1462', w / 2, h / 2 + 3 );

	} );
	parts.add( number, new PlaneGeometry( 0.3, 0.15 ), _m.makeRotationY( Math.PI ).setPosition( 0, 2.4, - mast - 0.004 ) );

	return parts.build();

}

// --- bulkhead flatcar ---------------------------------------------------------------------------

// A 66 ft bulkhead flatcar on two trucks (50 ft centres, 33 in wheels), the deck 42 in above the
// rails, a fish-belly centre sill, bulkheads at both ends, a hand brake wheel on the B end, and
// couplers at 34½ in. Loaded with timber ties in strapped bundles of 25 (5 × 5), two tiers on 4 × 4
// dunnage between the bulkheads. It stands with its wheels on y = 0: on a track panel, lift it by
// the rail's height.
function bulkheadFlatcar() {

	const parts = new Parts();
	const body = mat( 0x6a2a1f, { roughness: 0.7, metalness: 0.25 } );
	const dark = DARK();
	const wheel = mat( 0x4a4440, { roughness: 0.6, metalness: 0.5 } );
	const deckWood = mat( 0x6d5843, { roughness: 0.9 } );
	const tie = mat( 0x3d3129, { roughness: 0.95 } );
	const band = mat( 0x8a8f94, { roughness: 0.4, metalness: 0.7 } );

	const length = 66 * FT;
	const width = 10 * FT;
	const deckTop = 0.03 + 42 * IN;
	const deckDepth = 0.12;
	const half = length / 2;

	// Trucks: four wheelsets, side frames outside the wheels, a bolster across and springs.
	const radius = 16.5 * IN;
	// The flanges reach 1 in below the treads: they stand on y = 0, the treads just above it.
	const hub = radius + 0.03;
	for ( const zc of [ - 25 * FT, 25 * FT ] ) {

		for ( const dz of [ - 35 * IN, 35 * IN ] ) {

			const z = zc + dz;
			for ( const s of [ - 1, 1 ] ) {

				const x = s * RAIL_X;
				parts.rod( wheel, [ x - 0.07, hub, z ], [ x + 0.07, hub, z ], radius, 20 );
				parts.rod( wheel, [ x - s * 0.07, hub, z ], [ x - s * 0.1, hub, z ], radius + 0.03, 20 );

			}

			parts.rod( STEEL(), [ - RAIL_X - 0.2, hub, z ], [ RAIL_X + 0.2, hub, z ], 0.07, 10 );

		}

		for ( const s of [ - 1, 1 ] ) {

			const x = s * ( RAIL_X + 0.2 );
			parts.box( dark, [ 0.16, 0.3, 2.3 ], [ x, hub - 0.1, zc ] );
			parts.box( dark, [ 0.16, 0.12, 0.8 ], [ x, hub - 0.22, zc ] );
			for ( const dz of [ - 35 * IN, 35 * IN ] ) parts.box( dark, [ 0.22, 0.22, 0.26 ], [ x, hub - 0.11, zc + dz ] );
			for ( const dx of [ - 0.06, 0.06 ] ) parts.cylinder( mat( 0xb0a040, { roughness: 0.5, metalness: 0.4 } ), 0.045, 0.2, [ x + dx, hub + 0.2, zc ], 8 );

		}

		parts.box( dark, [ 2 * RAIL_X + 0.5, 0.26, 0.42 ], [ 0, hub + 0.2, zc ] );

	}

	// Fish-belly centre sill, side sills, cross bearers and the deck.
	const under = deckTop - deckDepth;
	parts.prism( body, [ [ - half, under ], [ half, under ], [ half, under - 0.3 ], [ 26 * FT, under - 0.35 ], [ 18 * FT, under - 0.75 ], [ - 18 * FT, under - 0.75 ], [ - 26 * FT, under - 0.35 ], [ - half, under - 0.3 ] ], 0.5 );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.08, 0.32, length ], [ s * ( width / 2 - 0.04 ), under - 0.3, 0 ] );
	for ( let i = 0; i <= 10; i ++ ) parts.box( body, [ width - 0.1, 0.2, 0.12 ], [ 0, under - 0.2, - half + 0.4 + i * ( length - 0.8 ) / 10 ] );
	parts.box( deckWood, [ width, deckDepth, length ], [ 0, under, 0 ] );
	for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 16; i ++ ) parts.box( body, [ 0.06, 0.06, 0.12 ], [ s * ( width / 2 + 0.02 ), under - 0.05, - half + 0.8 + i * ( length - 1.6 ) / 15 ] );

	// Couplers and the end sills, the bulkheads with their ribs, and the brake wheel.
	const coupler = 34.5 * IN;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ width, 0.3, 0.15 ], [ 0, under - 0.3, s * ( half - 0.075 ) ] );
		parts.box( dark, [ 0.22, 0.2, 0.55 ], [ 0, coupler - 0.1, s * ( half + 0.25 ) ] );
		parts.box( dark, [ 0.3, 0.28, 0.18 ], [ 0, coupler - 0.14, s * ( half + 0.55 ) ] );
		const bz = s * ( half - 0.12 );
		parts.box( body, [ width, 2.5, 0.08 ], [ 0, deckTop, bz ] );
		for ( let i = 0; i < 5; i ++ ) parts.box( body, [ 0.1, 2.5, 0.16 ], [ ( i - 2 ) * ( width - 0.12 ) / 4, deckTop, bz - s * 0.08 ] );
		parts.box( body, [ width + 0.04, 0.14, 0.22 ], [ 0, deckTop + 2.5, bz - s * 0.05 ] );
		parts.box( body, [ width, 0.12, 0.2 ], [ 0, deckTop + 1.2, bz - s * 0.1 ] );

	}

	const brake = [ 0.9, deckTop + 1.6, half + 0.1 ];
	parts.rod( dark, [ brake[ 0 ], brake[ 1 ] - 0.2, brake[ 2 ] - 0.06 ], [ brake[ 0 ], brake[ 1 ], brake[ 2 ] ], 0.025, 8 );
	for ( let k = 0; k < 10; k ++ ) {

		const a = k / 10 * Math.PI * 2;
		const b = ( k + 1 ) / 10 * Math.PI * 2;
		parts.rod( dark, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], [ brake[ 0 ] + Math.cos( b ) * 0.27, brake[ 1 ] + Math.sin( b ) * 0.27, brake[ 2 ] ], 0.015, 6 );
		if ( k % 2 === 0 ) parts.rod( dark, [ brake[ 0 ], brake[ 1 ], brake[ 2 ] ], [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], 0.01, 6 );

	}

	// The load: tie bundles across the deck (ties 8.5 ft along x), 15 to a tier, on 4 × 4s.
	const [ tl, th, tw ] = [ 8.5 * FT, 7 * IN, 9 * IN ];
	const bundle = 5 * tw;
	const gap = 0.1;
	const count = 15;
	const span = count * bundle + ( count - 1 ) * gap;
	const dunnage = 3.5 * IN;
	let y = deckTop;
	for ( let tier = 0; tier < 2; tier ++ ) {

		for ( let b = 0; b < count; b ++ ) {

			const zc = - span / 2 + bundle / 2 + b * ( bundle + gap );
			for ( const x of [ - 0.8, 0.8 ] ) parts.box( TIMBER(), [ 0.09, dunnage, bundle ], [ x, y, zc ] );
			for ( let row = 0; row < 5; row ++ ) {

				for ( let col = 0; col < 5; col ++ ) {

					const jitter = ( ( b * 7 + row * 3 + col * 5 + tier ) % 5 - 2 ) * 0.012;
					parts.box( tie, [ tl - 0.005, th - 0.004, tw - 0.006 ], [ jitter, y + dunnage + row * th, zc - bundle / 2 + tw / 2 + col * tw ] );

				}

			}

			for ( const x of [ - 0.9, 0.9 ] ) {

				const top = y + dunnage + 5 * th;
				parts.box( band, [ 0.032, 0.004, bundle + 0.01 ], [ x, top, zc ] );
				for ( const s of [ - 1, 1 ] ) parts.box( band, [ 0.032, 5 * th, 0.004 ], [ x, y + dunnage, zc + s * ( bundle / 2 + 0.003 ) ] );

			}

		}

		y += dunnage + 5 * th;

	}

	return parts.build();

}

// --- cantilever loading platform ---------------------------------------------------------------

// A retractable loading platform as it's rigged at a slab edge to take loads off a crane: a 10 ×
// 15 ft checker plate deck rolled out past the edge (to the front, -Z) on two runway beams that run
// 13 ft back into the floor, held down by four adjustable props to the slab above (3 m). Mesh side
// panels and an up-and-over mesh gate at the open end, all in yellow, with a toe board round it.
function loadingPlatform() {

	const parts = new Parts();
	const yellow = YELLOW();
	const plate = mat( 0x8c9196, { roughness: 0.55, metalness: 0.55 } );
	const mesh = meshMaterial( 'loading platform mesh', 20, 8, '#d6a800' );

	const [ width, out, back ] = [ 10 * FT, 15 * FT, 13 * FT ];
	const beamX = width / 2 - 0.15;
	const beam = 0.2;
	const deckY = beam + 0.04;
	const soffit = 3.0;

	// Runway beams and the cross members under the deck.
	for ( const s of [ - 1, 1 ] ) parts.box( yellow, [ 0.15, beam, out + back ], [ s * beamX, 0, ( back - out ) / 2 ] );
	for ( let i = 0; i < 4; i ++ ) parts.box( yellow, [ width, 0.1, 0.1 ], [ 0, beam - 0.1, - out + 0.2 + i * ( out - 0.4 ) / 3 ] );
	parts.box( plate, [ width, 0.04, out ], [ 0, beam, - out / 2 ] );

	// Props from the runway beams up to the slab above, with head and base plates and timber
	// packers against the soffit.
	for ( const s of [ - 1, 1 ] ) {

		for ( const z of [ 0.5, back - 0.3 ] ) {

			const x = s * beamX;
			parts.box( yellow, [ 0.2, 0.012, 0.2 ], [ x, beam, z ] );
			parts.rod( mat( 0x8a8f94, { roughness: 0.5, metalness: 0.6 } ), [ x, beam, z ], [ x, 1.7, z ], 0.03, 10 );
			parts.rod( GALVANISED(), [ x, 1.6, z ], [ x, soffit - 0.07, z ], 0.024, 10 );
			parts.box( yellow, [ 0.08, 0.12, 0.08 ], [ x, 1.55, z ] );
			parts.box( yellow, [ 0.2, 0.012, 0.2 ], [ x, soffit - 0.07, z ] );
			parts.box( TIMBER(), [ 0.22, 0.05, 0.3 ], [ x, soffit - 0.055, z ] );

		}

	}

	// Side panels: posts, rails and mesh, 1.2 m high along the deck; toe boards; the gate at the
	// end, 2 m high, in its frame.
	const sideH = 1.2;
	const top = deckY + sideH;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( width / 2 - 0.03 );
		for ( const z of [ 0, - out / 2, - out + 0.03 ] ) parts.box( yellow, [ 0.05, sideH, 0.05 ], [ x, deckY, z ] );
		parts.box( yellow, [ 0.05, 0.05, out ], [ x, top - 0.05, - out / 2 ] );
		parts.box( yellow, [ 0.03, 0.15, out ], [ x, deckY, - out / 2 ] );
		parts.add( mesh, new PlaneGeometry( out - 0.05, sideH - 0.2 ), _m.makeRotationY( Math.PI / 2 ).setPosition( x, deckY + 0.15 + ( sideH - 0.2 ) / 2, - out / 2 ) );

	}

	const gateH = 2.0;
	const gz = - out + 0.03;
	for ( const s of [ - 1, 1 ] ) parts.box( yellow, [ 0.06, gateH, 0.06 ], [ s * ( width / 2 - 0.03 ), deckY, gz ] );
	parts.box( yellow, [ width, 0.06, 0.06 ], [ 0, deckY + gateH - 0.06, gz ] );
	parts.box( yellow, [ width - 0.12, 0.05, 0.04 ], [ 0, deckY + 0.15, gz ] );
	parts.box( yellow, [ width - 0.12, 0.05, 0.04 ], [ 0, deckY + gateH - 0.2, gz ] );
	parts.add( mesh, new PlaneGeometry( width - 0.14, gateH - 0.4 ), _m.makeTranslation( 0, deckY + 0.2 + ( gateH - 0.4 ) / 2, gz ) );
	parts.box( yellow, [ width - 0.06, 0.15, 0.03 ], [ 0, deckY, gz + 0.03 ] );

	// A load-rating plate on the gate.
	const sign = drawn( 'loading platform rating', [ 256, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c8102e';
		ctx.fillRect( 0, 0, w, 34 );
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 26px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'SAFE WORKING LOAD', w / 2, 27 );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 64px sans-serif';
		ctx.fillText( '2000 kg', w / 2, 102 );

	} );
	parts.add( sign, new PlaneGeometry( 0.5, 0.25 ), _m.makeRotationY( Math.PI ).setPosition( 0, deckY + 1.2, gz - 0.025 ) );

	return parts.build();

}

// A square mesh on a drawn texture, `across` × `up` squares of 64 px, for panels.
function meshMaterial( key, across, up, colour ) {

	return drawn( key, [ 64 * across, 64 * up ], ( ctx, w, h ) => {

		ctx.strokeStyle = colour;
		ctx.lineWidth = 7;
		for ( let i = 0; i <= across; i ++ ) {

			ctx.beginPath();
			ctx.moveTo( i * 64, 0 );
			ctx.lineTo( i * 64, h );
			ctx.stroke();

		}

		for ( let j = 0; j <= up; j ++ ) {

			ctx.beginPath();
			ctx.moveTo( 0, j * 64 );
			ctx.lineTo( w, j * 64 );
			ctx.stroke();

		}

	}, { side: DoubleSide, metalness: 0.3 } );

}

// --- chain-lift skip ----------------------------------------------------------------------------

// An 8 yd³ builder's skip for a skip loader's chains: 12 ft long at the top, 8.5 ft at the floor,
// 5.5 ft wide and 4 ft deep, with sloped ends, ribbed sides, a rolled rim, a lifting lug at each top
// corner and a pin each side for the front chains, on two floor runners. Half full of broken block,
// boards and rubble.
function chainLiftSkip() {

	const parts = new Parts();
	const paint = mat( 0xe5a118, { roughness: 0.6, metalness: 0.25 } );
	const inside = mat( 0x6b5a45, { roughness: 0.9, metalness: 0.15 } );
	const runner = 0.12;
	const [ topHalf, floorHalf, width, depth ] = [ 6 * FT, 4.25 * FT, 5.5 * FT, 4 * FT ];
	const base = runner;
	const top = base + depth;
	const t = 0.01;

	for ( const x of [ - 0.5, 0.5 ] ) parts.box( DARK(), [ 0.12, runner, 2 * floorHalf - 0.1 ], [ x, 0, 0 ] );

	// Floor, the sides cut to the profile, and the two sloped ends.
	parts.box( paint, [ width, t, 2 * floorHalf ], [ 0, base, 0 ] );
	parts.box( inside, [ width - 0.02, 0.002, 2 * floorHalf - 0.02 ], [ 0, base + t, 0 ] );
	const profile = [ [ - floorHalf, base ], [ floorHalf, base ], [ topHalf, top ], [ - topHalf, top ] ];
	for ( const s of [ - 1, 1 ] ) {

		parts.prism( paint, profile, t, s * ( width / 2 - t / 2 ) );
		parts.prism( inside, profile.map( ( [ z, y ] ) => [ z * 0.98, base + ( y - base ) * 0.98 ] ), 0.002, s * ( width / 2 - t - 0.002 ) );
		// Vertical ribs and a top rail on each side.
		for ( const f of [ - 0.6, - 0.2, 0.2, 0.6 ] ) parts.box( paint, [ 0.05, depth - 0.05, 0.07 ], [ s * ( width / 2 + 0.025 ), base, f * floorHalf ] );
		parts.box( paint, [ 0.07, 0.1, 2 * topHalf - 0.1 ], [ s * ( width / 2 + 0.035 ), top - 0.1, 0 ] );
		// The pin for the front chains, a third of the way along.
		parts.rod( STEEL(), [ s * width / 2, base + 0.6, - 0.35 ], [ s * ( width / 2 + 0.16 ), base + 0.6, - 0.35 ], 0.05, 10 );
		parts.rod( STEEL(), [ s * ( width / 2 + 0.14 ), base + 0.6, - 0.35 ], [ s * ( width / 2 + 0.18 ), base + 0.6, - 0.35 ], 0.08, 12 );

	}

	const slope = Math.hypot( topHalf - floorHalf, depth );
	const angle = Math.atan2( depth, topHalf - floorHalf );
	for ( const s of [ - 1, 1 ] ) {

		const zc = s * ( topHalf + floorHalf ) / 2;
		parts.block( paint, [ width, t, slope ], [ 0, ( base + top ) / 2, zc ], [ - s * angle, 0, 0 ] );
		parts.block( inside, [ width - 0.03, 0.002, slope - 0.04 ], [ 0, ( base + top ) / 2, zc - s * 0.008 ], [ - s * angle, 0, 0 ] );
		// The rim across the end and the lugs at the corners.
		parts.rod( paint, [ - width / 2, top, s * topHalf ], [ width / 2, top, s * topHalf ], 0.035, 8 );
		for ( const sx of [ - 1, 1 ] ) {

			parts.box( paint, [ 0.03, 0.22, 0.16 ], [ sx * ( width / 2 + 0.03 ), top - 0.2, s * ( topHalf - 0.14 ) ] );
			parts.rod( DARK(), [ sx * ( width / 2 + 0.01 ), top - 0.1, s * ( topHalf - 0.14 ) ], [ sx * ( width / 2 + 0.06 ), top - 0.1, s * ( topHalf - 0.14 ) ], 0.04, 10 );

		}

	}

	for ( const s of [ - 1, 1 ] ) parts.rod( paint, [ s * width / 2, top, - topHalf ], [ s * width / 2, top, topHalf ], 0.035, 8 );

	// The load: a heap of rubble with broken block and some boards in it.
	const rubble = mat( 0x8d877c, { roughness: 1 } );
	const block = mat( 0xa29e95, { roughness: 0.95 } );
	const board = mat( 0xb48a5a, { roughness: 0.9 } );
	const fill = 0.55;
	const fillHalf = floorHalf + ( topHalf - floorHalf ) * fill / depth - 0.03;
	parts.prism( rubble, [ [ - floorHalf + 0.02, base + t ], [ floorHalf - 0.02, base + t ], [ fillHalf, base + fill ], [ - fillHalf, base + fill ] ], width - 0.04 );
	// Mounds kept inside the sides and ends.
	const heaps = [ [ - 0.3, 0.2, 0.5, 0.9 ], [ 0.35, - 0.5, 0.45, 0.7 ], [ 0, 0.8, 0.35, 0.6 ], [ - 0.4, - 0.9, 0.3, 0.55 ] ];
	for ( const [ x, z, h, r ] of heaps ) parts.sphere( rubble, r, [ x, base + fill, z ], [ 10, 6 ], [ Math.min( 1, ( width / 2 - Math.abs( x ) - 0.06 ) / r ), h / r, 1 ] );
	const blocks = [ [ - 0.5, 0.8, 0.3, 0.4 ], [ 0.4, 0.3, 1.1, 0.2 ], [ 0.1, - 0.7, 2.0, 0.6 ], [ - 0.2, - 0.2, 0.7, 0.3 ], [ 0.55, 1.1, 2.6, 0.2 ] ];
	for ( const [ x, z, a, dy ] of blocks ) parts.block( block, [ 0.4, 0.2, 0.2 ], [ x, base + fill + dy, z ], [ 0.2, a, 0.15 ] );
	const boards = [ [ 0.1, 0.1, 0.3, 0.4, 0.15 ], [ - 0.3, - 0.3, - 0.25, 0.35, - 0.2 ], [ 0.45, 0.4, 0.15, 0.3, 0.1 ] ];
	for ( const [ x, z, tilt, dy, a ] of boards ) parts.block( board, [ 0.09, 0.04, 2.0 ], [ x, base + fill + dy, z ], [ tilt, a, 0.1 ] );

	return parts.build();

}

// --- welded wire mesh --------------------------------------------------------------------------

// Two stacks of twenty 8 × 20 ft sheets of 6 × 6 in welded wire mesh (W4.0, 0.226 in wires) on
// three 4 × 4 timbers each, the sheets lying with their length along x and each a little off the
// one under it, as they come off a truck.
function wireMeshStack() {

	const parts = new Parts();
	const wire = mat( 0x6a5446, { roughness: 0.8, metalness: 0.35 } );
	const [ long, short, pitch ] = [ 20 * FT, 8 * FT, 6 * IN ];
	const d = 0.226 * IN;
	const sheets = 20;
	const timber = 3.5 * IN;
	const gap = 0.35;

	for ( const s of [ - 1, 1 ] ) {

		const zc = s * ( short + gap ) / 2;
		for ( const x of [ - 0.42, 0, 0.42 ] ) parts.box( TIMBER(), [ timber, timber, short + 0.3 ], [ x * long, 0, zc ] );
		for ( let k = 0; k < sheets; k ++ ) {

			const y = timber + k * 2 * d;
			const dx = ( ( k * 7 + ( s > 0 ? 3 : 0 ) ) % 5 - 2 ) * 0.018;
			const dz = ( ( k * 3 + ( s > 0 ? 1 : 0 ) ) % 5 - 2 ) * 0.012;
			// Longitudinal wires along x underneath, cross wires on top of them.
			for ( let i = 0; i <= short / pitch; i ++ ) parts.box( wire, [ long, d, d ], [ dx, y, zc + dz - short / 2 + i * pitch ] );
			for ( let i = 0; i <= long / pitch; i ++ ) parts.box( wire, [ d, d, short + 2 * IN ], [ dx - long / 2 + i * pitch, y + d, zc + dz ] );

		}

	}

	return parts.build();

}
