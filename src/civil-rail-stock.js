import { BackSide, DoubleSide, MathUtils, Matrix4, PlaneGeometry, RepeatWrapping, RingGeometry } from 'three';
import { drawn, FT, IN, mat, Parts } from './parts.js';
import { memberGeometry } from './plant-parts.js';
import { extruded, RAIL_PROFILE, RAIL_X } from './site-extras.js';

// Civil and rail stock, a street cabinet and a temporary works shore, built in code at real North
// American sizes (no brands): ductile iron water main and new rail as delivered to a laydown yard,
// concrete railroad ties, geotextile and geogrid rolls, nested plastic stormwater chambers, a
// traffic signal controller cabinet to work round, and raking shores holding up a wall. Like the
// other built-in pieces each stands on y = 0 with its front facing -Z (+X is its right).

const DEG = MathUtils.DEG2RAD;
const _m = new Matrix4();

export const CIVIL_RAIL_STOCK_ITEMS = [
	// Pipe and rail stock.
	{ id: 'ductile-iron-pipe-stack-12in', name: 'Ductile iron water main pipe stack (9 × 12 in × 18 ft, push-on bells, on dunnage, ~3.7 t)', category: 'Materials',
		keywords: 'ductile iron pipe di pipe water main watermain push on joint bell spigot cement lined pipe stack laydown dip 12 inch',
		build: ductileIronStack },
	{ id: 'rail-stack-136lb', name: 'New rail stacked on dunnage (12 sticks of 136 lb × 39 ft, 2 tiers, ~9.6 t)', category: 'Rail',
		keywords: 'rail stack new rail sticks 136 lb rail 136re steel rail laydown relay rail track material railroad railway delivery',
		build: railStack },
	{ id: 'concrete-tie-stack', name: 'Concrete railroad ties, stacked (50 ties, 8 ft 6 in, 5 layers on timber spacers, ~16 t)', category: 'Rail',
		keywords: 'concrete ties concrete sleepers railroad ties railway sleepers crossties prestressed tie stack track material shoulders laydown',
		build: concreteTieStack },

	// Earthworks and drainage materials.
	{ id: 'geotextile-rolls', name: 'Geotextile and geogrid rolls on dunnage (5 fabric rolls 12.5 ft × 20 in, 2 geogrid rolls 13 ft)', category: 'Materials',
		keywords: 'geotextile filter fabric nonwoven woven landscape fabric geogrid biaxial grid geosynthetic rolls separation fabric subgrade',
		build: geotextileRolls },
	{ id: 'stormwater-chambers-nested', name: 'Plastic stormwater chambers, nested on dunnage (2 stacks of 8, 51 × 30 in arch, 7.5 ft)', category: 'Materials',
		keywords: 'stormwater chambers storm chambers arch chamber underground detention infiltration retention stormtech cultec sc-740 nested stack',
		build: stormChambers },

	// Street context.
	{ id: 'signal-controller-cabinet', name: 'Traffic signal controller cabinet on concrete base (44 × 26 × 56 in)', category: 'Traffic control',
		keywords: 'traffic signal cabinet controller cabinet tsc nema signal box street cabinet intersection existing utility protect in place',
		build: signalCabinet },

	// Temporary works.
	{ id: 'raking-shores-steel', name: 'Raking shores, steel, pair of frames (6 m wall plates, 2 rakers each at 60°, concrete kentledge soles)', category: 'Shoring',
		keywords: 'raking shore raker shores wall support temporary works facade retention party wall propping buttress kentledge demolition underpinning',
		build: rakingShores },
];

// --- shared colours and pieces -------------------------------------------------------------------

const TIMBER = () => mat( 0x9c7a50, { roughness: 0.95 } );
const CONCRETE = () => mat( 0xb5b3ab, { roughness: 0.95 } );
const GALV = () => mat( 0xa9adb0, { roughness: 0.45, metalness: 0.65 } );
const DARK = () => mat( 0x2c2e31, { roughness: 0.7, metalness: 0.2 } );
const BAND = () => mat( 0x5d6166, { roughness: 0.4, metalness: 0.7 } );

// A flat ring in x-y at `centre`, facing +Z (side 1) or -Z (side -1).
function ringAt( parts, material, centre, inner, outer, side, segments = 24 ) {

	parts.add( material, new RingGeometry( inner, outer, segments ), _m.makeRotationY( side > 0 ? 0 : Math.PI ).setPosition( ...centre ) );

}

// A box of cross-section [ w, h ] from point a to point b.
function member( parts, material, section, a, b ) {

	parts.add( material, memberGeometry( section, a, b ) );

}

// --- ductile iron pipe ------------------------------------------------------------------------

// 12 in ductile iron water main (13.2 in outside, asphalt-coated black outside and cement-mortar
// lined inside), 18 ft laying length with a push-on bell at one end: three tiers of three on
// 4 × 4 timbers at the quarter points, the bells alternating so they clear each other, and
// wedges chocking the outside pipes. About 900 lb a length.
function ductileIronStack() {

	const parts = new Parts();
	const r = 13.2 * IN / 2;
	const bellR = 16.4 * IN / 2;
	const length = 18 * FT;
	const bell = 6 * IN;
	const sill = 4 * IN;
	const pitch = 2 * r + 2.5 * IN;
	const tier = 2 * r + sill;
	const coat = mat( 0x1f2022, { roughness: 0.55, metalness: 0.15 } );
	const lining = mat( 0x9d9b95, { roughness: 0.95, side: BackSide } );

	for ( let t = 0; t < 3; t ++ ) {

		const y0 = t * tier;
		for ( const z of [ - length / 4, length / 4 ] ) parts.box( TIMBER(), [ 3 * pitch + 0.25, sill, 4 * IN ], [ 0, y0, z ] );
		for ( let i = 0; i < 3; i ++ ) {

			const x = ( i - 1 ) * pitch;
			const y = y0 + sill + r;
			// Bells at -Z on the outside pipes of the first and last tiers, +Z otherwise, so
			// neighbours alternate along the tier and up the stack.
			const end = ( i + t ) % 2 ? 1 : - 1;
			diPipe( parts, coat, lining, [ x, y ], r, bellR, bell, length, end );

		}

		for ( const s of [ - 1, 1 ] ) for ( const z of [ - length / 4, length / 4 ] ) {

			const wedge = [ [ - 2 * IN, y0 + sill ], [ 2 * IN, y0 + sill ], [ 2 * IN, y0 + sill + 2.5 * IN ] ];
			parts.prism( TIMBER(), wedge, 3 * IN ).rotateY( s * Math.PI / 2 ).translate( s * ( pitch + r + 1.2 * IN ), 0, z );

		}

	}

	return parts.build();

}

// One length along z centred on z = 0, its bell at the -Z end (end -1) or the +Z end (end 1).
function diPipe( parts, coat, lining, [ x, y ], r, bellR, bell, length, end ) {

	const a = - length / 2;
	const b = length / 2;
	const wall = 0.6 * IN;
	const [ za, zb ] = end > 0 ? [ a, b - bell ] : [ a + bell, b ];
	parts.rod( coat, [ x, y, za ], [ x, y, zb ], r, 24, true );
	parts.rod( lining, [ x, y, a ], [ x, y, b ], r - wall, 24, true );

	// The bell: a short taper up from the barrel, then the socket itself.
	const bz = end > 0 ? zb : za;
	const ez = end > 0 ? b : a;
	const taper = 2.5 * IN * end;
	parts.rod( coat, [ x, y, bz ], [ x, y, bz + taper ], [ r, bellR ], 24, true );
	parts.rod( coat, [ x, y, bz + taper ], [ x, y, ez ], bellR, 24, true );
	parts.rod( mat( 0x1f2022, { roughness: 0.55, side: BackSide } ), [ x, y, bz + taper ], [ x, y, ez ], r + 0.15 * IN, 24, true );

	// The ends: the plain spigot's wall, and the bell's mouth round its gasket.
	const plain = end > 0 ? a : b;
	ringAt( parts, coat, [ x, y, plain ], r - wall, r, - end );
	ringAt( parts, coat, [ x, y, ez ], r + 0.15 * IN, bellR, end );
	ringAt( parts, mat( 0x101011, { roughness: 0.9 } ), [ x, y, bz + taper + 0.01 * end ], r - wall, r + 0.15 * IN, end );

}

// --- rail -------------------------------------------------------------------------------------

// Twelve 39 ft sticks of new 136 lb rail (7 5/16 in high, 6 in base), as a rail train or a truck
// leaves them: six across on three 6 × 6 timbers, 4 × 4 spacers, then six more. Mill-scale brown
// with a painted heat number on each end. 1,768 lb a stick.
function railStack() {

	const parts = new Parts();
	const length = 39 * FT;
	const pitch = 9 * IN;
	const rail = mat( 0x5c4335, { roughness: 0.8, metalness: 0.35 } );
	const profile = RAIL_PROFILE.map( ( [ x, y ] ) => [ x * IN, y * IN ] );
	const height = 7.31 * IN;
	const sill = 6 * IN;
	const spacer = 4 * IN;
	const width = 6 * pitch;
	const timbers = [ - 0.4, 0, 0.4 ].map( f => f * length );

	for ( const z of timbers ) parts.box( TIMBER(), [ width + 0.3, sill, 6 * IN ], [ 0, 0, z ] );
	for ( const z of timbers ) parts.box( TIMBER(), [ width + 0.2, spacer, 4 * IN ], [ 0, sill + height, z ] );

	const end = drawn( 'rail-end-paint', [ 32, 32 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f2f2ee';
		ctx.fillRect( 0, 0, w, h );

	}, { alphaTest: 0, roughness: 0.7 } );
	for ( let t = 0; t < 2; t ++ ) {

		const y = t ? sill + height + spacer : sill;
		for ( let i = 0; i < 6; i ++ ) {

			const x = ( i - 2.5 ) * pitch;
			parts.add( rail, extruded( profile, length ), _m.makeTranslation( x, y, 0 ) );
			// A dab of white paint on the web at the -Z end, where the yard marks each stick.
			parts.add( end, new PlaneGeometry( 1.5 * IN, 2.5 * IN ), _m.makeRotationY( Math.PI ).setPosition( x, y + 3.4 * IN, - length / 2 - 0.002 ) );

		}

	}

	return parts.build();

}

// Fifty prestressed concrete ties, 8 ft 6 in long, 11 in wide at the base and 9 in high at the
// rail seats (7.5 in at the middle), with the cast-in shoulders for the clips: five layers of ten,
// side by side, with 4 × 4 spacers across them over the rail seats. About 700 lb a tie.
function concreteTieStack() {

	const parts = new Parts();
	const concrete = mat( 0xa9a69d, { roughness: 0.95 } );
	const length = 8.5 * FT;
	const base = 11 * IN;
	const top = 8 * IN;
	const seat = 9 * IN;
	const middle = 7.5 * IN;
	const pitch = 12 * IN;
	const spacer = 4 * IN;
	const sill = 6 * IN;
	const count = 10;
	const run = count * pitch;
	const seatLength = 32 * IN;
	const middleLength = length - 2 * seatLength;
	const seatX = RAIL_X;

	// A tie's cross-section (z, y), as wide as `base` at the bottom and `top` at height h.
	const section = h => [ [ - base / 2, 0 ], [ base / 2, 0 ], [ top / 2, h ], [ - top / 2, h ] ];
	const tie = ( y, z ) => {

		for ( const s of [ - 1, 1 ] ) {

			// Each end at full height, and a short slope down to the thinner middle.
			parts.prism( concrete, section( seat ).map( ( [ zz, yy ] ) => [ zz + z, yy + y ] ), seatLength, s * ( length / 2 - seatLength / 2 ) );
			for ( const x of [ seatX - 2.8 * IN, seatX + 2.8 * IN ] ) parts.box( GALV(), [ 1.5 * IN, 2.2 * IN, 4 * IN ], [ s * x, y + seat, z ] );

		}

		parts.prism( concrete, section( middle ).map( ( [ zz, yy ] ) => [ zz + z, yy + y ] ), middleLength, 0 );

	};

	for ( const x of [ - seatX, seatX ] ) parts.box( TIMBER(), [ 6 * IN, sill, run + 0.3 ], [ x, 0, 0 ] );
	for ( let layer = 0; layer < 5; layer ++ ) {

		const y = sill + layer * ( seat + spacer );
		for ( let i = 0; i < count; i ++ ) tie( y, ( i - ( count - 1 ) / 2 ) * pitch );
		// Spacers sit on the ties just inside the shoulders, clear of them.
		if ( layer < 4 ) for ( const x of [ - seatX + 8 * IN, seatX - 8 * IN ] ) parts.box( TIMBER(), [ 4 * IN, spacer, run + 0.2 ], [ x, y + seat, 0 ] );

	}

	// Two steel bands round each layer's ends, as they're shipped.
	for ( let layer = 0; layer < 5; layer ++ ) {

		const y = sill + layer * ( seat + spacer );
		for ( const s of [ - 1, 1 ] ) {

			const x = s * ( length / 2 - 6 * IN );
			parts.box( BAND(), [ 1.25 * IN, 0.004, run ], [ x, y + seat, 0 ] );
			const outside = ( count - 1 ) / 2 * pitch + base / 2 + 0.002;
			for ( const z of [ - outside, outside ] ) parts.box( BAND(), [ 1.25 * IN, seat, 0.004 ], [ x, y, z ] );

		}

	}

	return parts.build();

}

// --- geotextile and geogrid -------------------------------------------------------------------

// Nonwoven geotextile as it comes from the mill: 12.5 ft wide rolls about 20 in across, wrapped
// in white poly with a label, the cardboard core showing at each end; three on two 6 × 6 timbers
// with two nested on top. Beside them, two black biaxial geogrid rolls (13 ft, 14 in across) on
// their own timbers, their open mesh showing on the outer wrap.
function geotextileRolls() {

	const parts = new Parts();
	const sill = 6 * IN;
	const width = 12.5 * FT;
	const r = 10 * IN;
	const wrap = mat( 0xe9eae6, { roughness: 0.55 } );
	const endFabric = mat( 0xcfcfca, { roughness: 1 } );
	const core = mat( 0x8a6a45, { roughness: 0.9 } );
	const coreHole = mat( 0x3a2d1f, { roughness: 1, side: BackSide } );
	const label = drawn( 'geotextile-label', [ 256, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#1d3f73';
		ctx.fillRect( 0, 0, w, 30 );
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 22px sans-serif';
		ctx.fillText( 'NONWOVEN 8 OZ', 10, 23 );
		ctx.fillStyle = '#222';
		ctx.font = '18px sans-serif';
		ctx.fillText( '12.5 FT × 360 FT', 10, 62 );
		ctx.fillText( 'LOT 2611-04', 10, 90 );
		ctx.fillRect( 150, 70, 90, 40 );

	}, { alphaTest: 0 } );

	// A roll lying across x at (z, y), `w` long, its label on the -Z side.
	const roll = ( z, y, w ) => {

		parts.rod( wrap, [ - w / 2, y, z ], [ w / 2, y, z ], r, 28, true );
		for ( const s of [ - 1, 1 ] ) {

			parts.add( endFabric, new RingGeometry( 2 * IN, r, 28 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * w / 2, y, z ) );
			parts.add( core, new RingGeometry( 1.6 * IN, 2 * IN, 16 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( w / 2 + 0.002 ), y, z ) );

		}

		parts.rod( coreHole, [ - w / 2, y, z ], [ w / 2, y, z ], 1.6 * IN, 12, true );
		parts.add( label, new PlaneGeometry( 0.36, 0.18 ), _m.makeRotationY( Math.PI ).setPosition( - w / 4, y, z - r - 0.003 ) );

	};

	// The fabric, on timbers 2.5 ft in from each end of the rolls.
	const pitch = 2 * r + 1 * IN;
	const fabricZ = - 0.45;
	for ( const x of [ - width / 2 + 2.5 * FT, width / 2 - 2.5 * FT ] ) parts.box( TIMBER(), [ 6 * IN, sill, 3 * pitch + 0.2 ], [ x, 0, fabricZ ] );
	const base = sill + r;
	const lift = Math.sqrt( ( 2 * r ) ** 2 - ( pitch / 2 ) ** 2 );
	for ( const i of [ - 1, 0, 1 ] ) roll( fabricZ + i * pitch, base, width );
	for ( const i of [ - 0.5, 0.5 ] ) roll( fabricZ + i * pitch, base + lift, width );

	// The geogrid behind them: a black roll with a grid of apertures drawn on its outer wrap.
	const gridWidth = 13.1 * FT;
	const gr = 7 * IN;
	const grid = drawn( 'geogrid-wrap', [ 128, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#2b2c2d';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#121212';
		for ( let i = 0; i < 4; i ++ ) for ( let j = 0; j < 4; j ++ ) ctx.fillRect( i * 32 + 5, j * 32 + 5, 22, 22 );

	}, { alphaTest: 0, roughness: 0.75 } );
	grid.map.wrapS = grid.map.wrapT = RepeatWrapping;
	grid.map.repeat.set( 18, 40 );
	const gridZ = fabricZ + 1.5 * pitch + 0.25 + gr;
	for ( const x of [ - gridWidth / 2 + 2 * FT, gridWidth / 2 - 2 * FT ] ) parts.box( TIMBER(), [ 6 * IN, sill, 2 * ( 2 * gr ) + 0.25 ], [ x, 0, gridZ + gr ] );
	for ( const i of [ 0, 1 ] ) {

		const z = gridZ + i * ( 2 * gr + 1 * IN );
		parts.rod( grid, [ - gridWidth / 2, sill + gr, z ], [ gridWidth / 2, sill + gr, z ], gr, 24, true );
		for ( const s of [ - 1, 1 ] ) parts.add( mat( 0x1b1b1c, { roughness: 0.9 } ), new RingGeometry( 2 * IN, gr, 24 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * gridWidth / 2, sill + gr, z ) );
		parts.rod( coreHole, [ - gridWidth / 2, sill + gr, z ], [ gridWidth / 2, sill + gr, z ], 2 * IN, 12, true );

	}

	return parts.build();

}

// --- stormwater chambers ------------------------------------------------------------------------

// Open-bottomed arch chambers for an underground detention bed (the SC-740 class: 51 in across the
// feet, 30 in high, 90 in long), black polypropylene with corrugations every 6 in, as delivered:
// nested eight high, two stacks side by side on 4 × 4 timbers, banded.
function stormChambers() {

	const parts = new Parts();
	const black = mat( 0x232526, { roughness: 0.6, side: DoubleSide } );
	const span = 51 * IN;
	const rise = 30 * IN;
	const length = 90 * IN;
	const flange = 3.5 * IN;
	const thick = 0.25 * IN;
	const nest = 2.75 * IN;
	const sill = 4 * IN;
	const corrugation = 6 * IN;

	// The arch's cross-section (x, y): a half-ellipse `grow` bigger than the shell, `thick` thick,
	// with the feet turned out flat along the bottom.
	const arch = grow => {

		const a = span / 2 - flange + grow;
		const b = rise + grow;
		const outer = [];
		const inner = [];
		const steps = 20;
		for ( let i = 0; i <= steps; i ++ ) {

			const t = Math.PI * i / steps;
			outer.push( [ a * Math.cos( t ), b * Math.sin( t ) ] );
			inner.push( [ ( a - thick ) * Math.cos( t ), ( b - thick ) * Math.sin( t ) ] );

		}

		return [ [ a + flange, 0 ], ...outer.slice( 1 ), [ - a - flange, 0 ], [ - a - flange, thick ], ...inner.slice( 1, - 1 ).reverse(), [ a - thick, thick ], [ a + flange, thick ] ];

	};

	for ( const sx of [ - 1, 1 ] ) {

		const x0 = sx * ( span / 2 + 2 * IN );
		for ( const z of [ - length / 3, length / 3 ] ) parts.box( TIMBER(), [ span + 0.1, sill, 4 * IN ], [ x0, 0, z ] );
		for ( let n = 0; n < 8; n ++ ) {

			const y = sill + n * nest;
			parts.add( black, extruded( arch( 0 ), length ), _m.makeTranslation( x0, y, 0 ) );
			// The corrugation crests on the top chamber only, the rest nest out of sight.
			if ( n === 7 ) for ( let k = 1; k < length / corrugation; k += 2 ) {

				const z = - length / 2 + k * corrugation;
				parts.add( black, extruded( arch( 0.6 * IN ), corrugation * 0.5 ), _m.makeTranslation( x0, y, z ) );

			}

		}

		// Two bands over each stack: round the top chamber's arch, then down past the nested
		// feet to the timbers.
		const y7 = sill + 7 * nest;
		const a = span / 2 - flange + 0.7 * IN;
		const b = rise + 0.7 * IN;
		for ( const z of [ - length / 4, length / 4 ] ) {

			const over = [];
			for ( let i = 0; i <= 16; i ++ ) over.push( [ x0 + a * Math.cos( Math.PI * i / 16 ), y7 + b * Math.sin( Math.PI * i / 16 ), z ] );
			for ( let i = 1; i < over.length; i ++ ) member( parts, BAND(), [ 1.25 * IN, 0.004 ], over[ i - 1 ], over[ i ] );
			for ( const s of [ - 1, 1 ] ) member( parts, BAND(), [ 0.004, 1.25 * IN ], [ x0 + s * a, y7, z ], [ x0 + s * ( span / 2 + 0.005 ), sill, z ] );

		}

	}

	return parts.build();

}

// --- signal controller cabinet ----------------------------------------------------------------

// A traffic signal controller cabinet (the NEMA P size, 44 in wide, 26 in deep and 56 in high) in
// natural aluminium on a concrete base 8 in above the sidewalk: the main door at the front with its
// handle and the small police panel door, louvred vents and a drip lip under the overhanging top.
function signalCabinet() {

	const parts = new Parts();
	const alu = mat( 0xbfc3c4, { roughness: 0.45, metalness: 0.6 } );
	const seam = mat( 0x6e7375, { roughness: 0.6, metalness: 0.4 } );
	const width = 44 * IN;
	const depth = 26 * IN;
	const height = 56 * IN;
	const pad = [ 56 * IN, 8 * IN, 38 * IN ];
	const y0 = pad[ 1 ];
	const front = - depth / 2;

	parts.box( CONCRETE(), pad, [ 0, 0, 0 ] );
	parts.box( alu, [ width, height, depth ], [ 0, y0, 0 ] );
	parts.box( alu, [ width + 1.5 * IN, 1 * IN, depth + 1.5 * IN ], [ 0, y0 + height, 0 ] );

	// The main door: an outline of seams, the handle and lock, and the police panel door on it.
	const door = [ width - 3 * IN, height - 4 * IN ];
	const dy = y0 + 2 * IN;
	const z = front - 0.003;
	parts.box( seam, [ door[ 0 ], 0.25 * IN, 0.004 ], [ 0, dy, z ] );
	parts.box( seam, [ door[ 0 ], 0.25 * IN, 0.004 ], [ 0, dy + door[ 1 ], z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( seam, [ 0.25 * IN, door[ 1 ], 0.004 ], [ s * door[ 0 ] / 2, dy, z ] );
	parts.box( DARK(), [ 1.2 * IN, 8 * IN, 1.2 * IN ], [ door[ 0 ] / 2 - 3 * IN, dy + door[ 1 ] * 0.45, front - 0.6 * IN ] );
	const police = [ 9 * IN, 12 * IN ];
	const px = - door[ 0 ] / 2 + 8 * IN;
	const py = dy + door[ 1 ] * 0.5;
	parts.box( seam, [ police[ 0 ], 0.25 * IN, 0.004 ], [ px, py, z - 0.001 ] );
	parts.box( seam, [ police[ 0 ], 0.25 * IN, 0.004 ], [ px, py + police[ 1 ], z - 0.001 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( seam, [ 0.25 * IN, police[ 1 ], 0.004 ], [ px + s * police[ 0 ] / 2, py, z - 0.001 ] );
	parts.cylinder( DARK(), 0.6 * IN, 0.5 * IN, [ px + police[ 0 ] / 2 - 1.5 * IN, py + police[ 1 ] / 2, front - 0.25 * IN ] );

	// Louvred vents high on each side, slats angled down.
	for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 6; i ++ ) {

		const y = y0 + height - 14 * IN + i * 1.6 * IN;
		member( parts, seam, [ 0.25 * IN, 1.2 * IN ], [ s * ( width / 2 + 0.2 * IN ), y, - 7 * IN ], [ s * ( width / 2 + 0.2 * IN ), y, 7 * IN ] );

	}

	// Anchor nuts at the corners of the base flange, and the ground rod clamp beside it.
	parts.box( alu, [ width + 2 * IN, 1 * IN, depth + 2 * IN ], [ 0, y0, 0 ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.cylinder( GALV(), 0.6 * IN, 1.8 * IN, [ sx * ( width / 2 - 0.5 * IN ), y0, sz * ( depth / 2 - 0.5 * IN ) ], 6 );
	parts.cylinder( mat( 0xb06a35, { roughness: 0.5, metalness: 0.6 } ), 0.32 * IN, 5 * IN, [ pad[ 0 ] / 2 - 3 * IN, y0, pad[ 2 ] / 2 - 3 * IN ], 8 );

	return parts.build();

}

// --- raking shores ------------------------------------------------------------------------------

// Two raking shore frames holding up a wall, 3 m apart: each a 6 m steel wall plate (a 254 UC
// standing against the wall face at +Z) with two rakers (168 mm tube) from it at 3.0 m and 5.4 m
// down to a steel shoe on a concrete kentledge sole, about 60° to the ground, a strut and a lacing
// tube between the rakers; the frames tied together with scaffold tube across.
function rakingShores() {

	const parts = new Parts();
	const paint = mat( 0xd96b1d, { roughness: 0.55, metalness: 0.3 } );
	const tube = 0.084;
	const plateZ = 1.1;
	const sole = [ 1.2, 0.8, 1.0 ];
	const run = 5.4 / Math.tan( 60 * DEG );
	const soleZ = plateZ - run;
	const footY = sole[ 1 ];
	const scaffold = mat( 0xa9adb0, { roughness: 0.45, metalness: 0.65 } );

	for ( const x of [ - 1.5, 1.5 ] ) {

		// The wall plate, its foot on a timber sole pad, the kentledge block out at the rakers' feet
		// with a steel shoe on it.
		parts.box( TIMBER(), [ 0.45, 0.075, 0.45 ], [ x, 0, plateZ ] );
		member( parts, paint, [ 0.26, 0.254 ], [ x, 0.075, plateZ ], [ x, 6.0, plateZ ] );
		parts.box( CONCRETE(), sole, [ x, 0, soleZ ] );
		parts.box( paint, [ 0.5, 0.25, 0.5 ], [ x, footY, soleZ ] );

		// Rakers from the shoe up to cleats on the plate's front flange.
		const foot = [ x, footY + 0.2, soleZ + 0.1 ];
		for ( const h of [ 3.0, 5.4 ] ) {

			const head = [ x, h, plateZ - 0.13 - tube ];
			parts.rod( paint, foot, head, tube, 14 );
			parts.box( paint, [ 0.3, 0.25, 0.12 ], [ x, h - 0.15, plateZ - 0.19 ] );

		}

		// A strut from the lower raker's head out to the upper raker, and a lacing tube between.
		const upper = t => [ x, footY + 0.2 + t * ( 5.4 - footY - 0.2 ), soleZ + 0.1 + t * ( plateZ - 0.13 - tube - soleZ - 0.1 ) ];
		const lower = t => [ x, footY + 0.2 + t * ( 3.0 - footY - 0.2 ), soleZ + 0.1 + t * ( plateZ - 0.13 - tube - soleZ - 0.1 ) ];
		parts.rod( paint, lower( 1 ), upper( 0.62 ), 0.06, 10 );
		parts.rod( scaffold, lower( 0.45 ), upper( 0.75 ), 0.024, 8 );

	}

	// Scaffold tube ties between the frames: across the upper rakers at two points with a diagonal
	// between them, and across the wall plates' front flanges at two heights.
	const upperAt = ( x, t ) => [ x, footY + 0.2 + t * ( 5.4 - footY - 0.2 ), soleZ + 0.1 + t * ( plateZ - 0.13 - tube - soleZ - 0.1 ) ];
	for ( const t of [ 0.35, 0.8 ] ) parts.rod( scaffold, upperAt( - 1.6, t ), upperAt( 1.6, t ), 0.024, 8 );
	parts.rod( scaffold, upperAt( - 1.5, 0.35 ), upperAt( 1.5, 0.8 ), 0.024, 8 );
	for ( const h of [ 2.0, 4.6 ] ) parts.rod( scaffold, [ - 1.6, h, plateZ - 0.127 - 0.024 ], [ 1.6, h, plateZ - 0.127 - 0.024 ], 0.024, 8 );

	return parts.build();

}
