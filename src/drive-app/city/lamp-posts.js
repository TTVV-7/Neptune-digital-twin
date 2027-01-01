import { CatmullRomCurve3, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bush, paintedMaterial } from './bushes.js';
import { box, drum, part } from './rooftops.js';

// Lamp posts of their own for the cities that have them, by name (street-character.js says where):
//   lamp_banner   a tall dark post with an arm over the road, banners and baskets of flowers (downtown Vancouver)
//   lamp_globes   a low iron post with five milky globes (Gastown)
//   lamp_dragon   a red post with gold bands, two lanterns and a dragon on top (Chinatown)
//   lamp_acorn    a low green post with one glass acorn (the West End)
//   lamp_cobra    a plain grey steel one, its arm out over the road (New York, and most of North America)
//   lamp_crook    an old black iron one with a curl at the top, the lamp hung from it (New York's bishop's crook)
//   lamp_dome     a black post, a dome hung from its arm and a banner (Deep Cove); lamp_dome_red a lower red one (Edgemont Village)
//   lamp_lantern  a blue-green post with an amber lantern on top (the Village at Park Royal)
//   lamp_gold     San Francisco's Path of Gold: a tall bronze post with three golden globes (Market Street)
//   lamp_pride    the steel one with a rainbow flag (Castro)
//   lamp_tricolore  a green, white and red band round a steel post (North Beach)
//   lamp_paris    a dark green iron column with a four-sided lantern on top (most of Paris)
//   lamp_paris_grand  a taller one with three lanterns on scrolled arms (its avenues, squares and quays)
//   lamp_london   a black column with a ladder rest and a four-sided glass lantern (most of London's middle)
//   lamp_suzuran  a red post with three round white lanterns hung from its arms (Liberdade, São Paulo)
//   lamp_lot      a car park's: a square bronze post on a concrete foot, two flat heads back to back (car-parks.js)
//   lamp_dolphin  a big opal globe on an iron column with two fish wound round its foot (the Thames embankments)
// To add one: its parts in KIT, and in TOPS how high its light is if that's over the post itself.
// Each stands on y = 0, +x the way to the road (props.js's lamps). Drawn as the rest of the street's
// painted things are; made once.

// A bent pipe through [ x, y ] (or [ x, y, z ]) points.
const pipe = ( r, hex, points, pieces = 10, sides = 6 ) => part( new TubeGeometry( new CatmullRomCurve3( points.map( ( [ x, y, z = 0 ] ) => new Vector3( x, y, z ) ) ), pieces, r, sides ), hex, 0, 0, 0 );
const taper = ( r0, r1, h, hex, y, sides = 10 ) => part( new CylinderGeometry( r1, r0, h, sides ), hex, 0, y + h / 2, 0 );
const ball = ( r, hex, x, y, z = 0, detail = 2 ) => part( new IcosahedronGeometry( r, detail ), hex, x, y, z );
const ring = ( r, thick, hex, y ) => part( new TorusGeometry( r, thick, 5, 12 ).rotateX( Math.PI / 2 ), hex, 0, y, 0 );
const MILK = 0xf7f1e2, IRON = 0x1d2422;

// A basket of flowers hung at the post, and a banner on two arms.
const basket = ( x, y, flower ) => [
	// (Blossom in small clusters all over the leaves, and trailing ends below.)
	bush( 0.3, 0x3f6b33, x, y + 0.02, 0 ), bush( 0.21, 0x4a7538, x + 0.05, y - 0.24, 0.05 ), bush( 0.13, flower, x + 0.2, y + 0.14, 0.12 ), bush( 0.12, flower, x - 0.17, y + 0.18, - 0.12 ), bush( 0.12, flower, x - 0.06, y + 0.06, 0.25 ), bush( 0.11, flower, x + 0.08, y - 0.04, - 0.26 ), bush( 0.09, flower, x + 0.17, y - 0.24, - 0.06 ),
	box( Math.abs( x ), 0.035, 0.035, IRON, x / 2, y + 0.42, 0 ), box( 0.02, 0.34, 0.02, IRON, x, y + 0.1, 0 ),
];
const banner = ( side, y, cloth, mark ) => [
	box( 0.8, 0.03, 0.03, IRON, side * 0.46, y + 1.72, 0 ), box( 0.8, 0.03, 0.03, IRON, side * 0.46, y - 0.04, 0 ),
	box( 0.62, 1.68, 0.018, cloth, side * 0.5, y, 0 ), box( 0.62, 0.34, 0.024, mark, side * 0.5, y + 0.12, 0 ), box( 0.2, 0.62, 0.026, mark, side * 0.5, y + 0.8, 0 ),
];
const tall = ( cloth, mark, flower ) => () => [
	drum( 0.24, 0.12, IRON, 0, 0, 0, 10 ), taper( 0.2, 0.15, 0.85, IRON, 0.1 ), ring( 0.16, 0.035, IRON, 0.98 ), taper( 0.105, 0.07, 6.9, IRON, 0.95 ),
	pipe( 0.05, IRON, [ [ 0, 7.75 ], [ 0.25, 8.2 ], [ 0.95, 8.42 ], [ 1.85, 8.42 ] ] ), box( 0.8, 0.13, 0.3, IRON, 2.12, 8.33, 0 ), box( 0.6, 0.03, 0.22, MILK, 2.14, 8.31, 0 ),
	...banner( - 1, 4.55, cloth, mark ), ...banner( 1, 4.55, cloth, mark ), ...basket( - 0.62, 3.3, flower ), ...basket( 0.62, 3.3, flower ),
];

// A post with a dome hung from its curved arm, h m up; cloth: its banner's colour, if it has one.
const domed = ( hex, h, cloth, mark ) => () => [
	drum( 0.22, 0.12, hex, 0, 0, 0, 8 ), taper( 0.18, 0.11, 0.7, hex, 0.1, 8 ), ring( 0.12, 0.03, hex, 0.84 ), taper( 0.085, 0.055, h - 0.8, hex, 0.8, 8 ), ball( 0.07, hex, 0, h + 0.04, 0, 1 ),
	pipe( 0.04, hex, [ [ 0, h - 0.75 ], [ 0.2, h - 0.2 ], [ 0.7, h + 0.06 ], [ 1.2, h - 0.08 ], [ 1.3, h - 0.3 ] ], 12 ), pipe( 0.022, hex, [ [ 0, h - 1.3 ], [ 0.34, h - 0.9 ], [ 0.6, h - 0.04 ] ], 8, 5 ),
	part( new CylinderGeometry( 0.07, 0.34, 0.3, 12 ), hex, 1.3, h - 0.45, 0 ), part( new SphereGeometry( 0.28, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2 ).scale( 1, 0.55, 1 ), MILK, 1.3, h - 0.6, 0 ),
	...cloth ? banner( - 1, h - 3.4, cloth, mark ) : [], ...basket( cloth ? 0.55 : - 0.55, 2.9, 0xd8447a ),
];

// Paris's: a fluted column on a leafy foot, dark green, and a lantern of four panes under a little crown.
const VERT = 0x1c3029;
const column = ( high, wide = 1 ) => [
	drum( 0.24 * wide, 0.16, VERT, 0, 0, 0, 8 ), taper( 0.2 * wide, 0.12 * wide, 0.62, VERT, 0.14, 8 ), ring( 0.15 * wide, 0.04, VERT, 0.3 ), ring( 0.125 * wide, 0.035, VERT, 0.8 ), taper( 0.075 * wide, 0.052 * wide, high - 0.78, VERT, 0.78, 8 ),
	ring( 0.08 * wide, 0.025, VERT, 1.5 ), ring( 0.075 * wide, 0.028, VERT, high - 0.1 ), box( 0.05, 0.05, 0.62 * wide, VERT, 0, high - 0.42, 0 ),
];
const lantern = ( x, y, z, k = 1 ) => [
	part( new CylinderGeometry( 0.07 * k, 0.035 * k, 0.16 * k, 6 ), VERT, x, y - 0.06 * k, z ), part( new CylinderGeometry( 0.27 * k, 0.15 * k, 0.5 * k, 4, 1, true ).rotateY( Math.PI / 4 ), MILK, x, y + 0.27 * k, z ),
	...[ [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ].map( ( [ a, b ] ) => pipe( 0.014 * k, VERT, [ [ x + a * 0.108 * k, y + 0.02 * k, z + b * 0.108 * k ], [ x + a * 0.194 * k, y + 0.52 * k, z + b * 0.194 * k ] ], 1, 4 ) ),
	part( new CylinderGeometry( 0.08 * k, 0.31 * k, 0.17 * k, 4 ).rotateY( Math.PI / 4 ), VERT, x, y + 0.6 * k, z ), part( new CylinderGeometry( 0.085 * k, 0.07 * k, 0.1 * k, 6 ), VERT, x, y + 0.73 * k, z ), ball( 0.045 * k, VERT, x, y + 0.82 * k, z, 1 ),
];

const twin = ( hex, high, head ) => [
	drum( 0.36, 0.2, hex, 0, 0, 0, 8 ), taper( 0.28, 0.17, 1.0, hex, 0.18, 8 ), ring( 0.19, 0.045, hex, 1.2 ), taper( 0.12, 0.085, high - 1.2, hex, 1.15, 10 ), ring( 0.12, 0.035, hex, high * 0.62 ), ring( 0.11, 0.035, hex, high - 0.1 ), ball( 0.09, hex, 0, high + 0.06, 0, 1 ),
	...[ - 1, 1 ].flatMap( s => [ pipe( 0.04, hex, [ [ 0, high - 0.55 ], [ s * 0.4, high - 0.3 ], [ s * 0.78, high - 0.34 ], [ s * 0.86, high - 0.06 ] ], 9, 6 ), pipe( 0.02, hex, [ [ s * 0.05, high - 1.0 ], [ s * 0.34, high - 0.86 ], [ s * 0.44, high - 0.6 ], [ s * 0.3, high - 0.5 ] ], 8, 5 ), ...head( s * 0.86, high, hex ) ] ),
];

const KIT = {
	lamp_dome: domed( IRON, 7.6, 0x1f5f8a, 0xf2efe4 ),
	lamp_dome_red: domed( 0x8a2a24, 6, 0x2f5a3a, 0xf0e2b8 ),
	lamp_lantern: () => {

		const TEAL = 0x2c5560, AMBER = 0xf3cf86;
		return [
			drum( 0.27, 0.14, TEAL, 0, 0, 0, 8 ), taper( 0.22, 0.12, 0.9, TEAL, 0.12, 8 ), ring( 0.13, 0.035, TEAL, 1.05 ), taper( 0.085, 0.06, 3.3, TEAL, 1.0, 8 ), ring( 0.09, 0.03, TEAL, 4.2 ),
			part( new CylinderGeometry( 0.2, 0.08, 0.16, 8 ), TEAL, 0, 4.38, 0 ), part( new CylinderGeometry( 0.27, 0.17, 0.5, 8 ), AMBER, 0, 4.71, 0 ), part( new CylinderGeometry( 0.05, 0.31, 0.24, 8 ), TEAL, 0, 5.07, 0 ), ball( 0.055, TEAL, 0, 5.24, 0, 1 ),
		];

	},
	lamp_banner: tall( 0x0f6f78, 0xf2efe4, 0xb83a68 ),
	lamp_banner_1: tall( 0xc8452e, 0xf6e3b4, 0xc85a86 ),
	lamp_banner_2: tall( 0x24508c, 0xe9b93c, 0xb84ac0 ),
	lamp_globes: () => [
		drum( 0.26, 0.1, IRON, 0, 0, 0, 8 ), taper( 0.22, 0.13, 0.55, IRON, 0.1, 8 ), ring( 0.13, 0.03, IRON, 0.68 ), taper( 0.075, 0.055, 2.45, IRON, 0.65, 8 ), ring( 0.08, 0.025, IRON, 1.5 ), ring( 0.09, 0.03, IRON, 3.02 ),
		...[ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].flatMap( ( [ x, z ] ) => [
			pipe( 0.026, IRON, [ [ x * 0.04, 2.8, z * 0.04 ], [ x * 0.26, 2.74, z * 0.26 ], [ x * 0.44, 2.86, z * 0.44 ], [ x * 0.45, 3.0, z * 0.45 ] ], 6, 5 ),
			part( new CylinderGeometry( 0.1, 0.05, 0.08, 8 ), IRON, x * 0.45, 3.02, z * 0.45 ), ball( 0.185, MILK, x * 0.45, 3.22, z * 0.45 ),
		] ),
		taper( 0.05, 0.05, 0.42, IRON, 3.05, 6 ), part( new CylinderGeometry( 0.12, 0.05, 0.09, 8 ), IRON, 0, 3.5, 0 ), ball( 0.225, MILK, 0, 3.75, 0 ), ball( 0.045, IRON, 0, 4.0, 0, 1 ),
	],
	lamp_dragon: () => {

		const RED = 0xb0201e, GOLD = 0xe0a32c;
		return [
			drum( 0.25, 0.14, GOLD, 0, 0, 0, 8 ), taper( 0.2, 0.15, 0.75, RED, 0.12, 8 ), ring( 0.16, 0.035, GOLD, 0.9 ), taper( 0.1, 0.075, 4.1, RED, 0.85, 8 ), ring( 0.1, 0.03, GOLD, 2.2 ), ring( 0.09, 0.03, GOLD, 3.7 ),
			// The crossbar, turned up at its ends as a temple's roof is, a lantern under each.
			pipe( 0.045, RED, [ [ - 0.95, 4.72 ], [ - 0.6, 4.5 ], [ 0, 4.46 ], [ 0.6, 4.5 ], [ 0.95, 4.72 ] ], 12 ), ball( 0.06, GOLD, - 0.97, 4.75, 0, 1 ), ball( 0.06, GOLD, 0.97, 4.75, 0, 1 ),
			...[ - 0.68, 0.68 ].flatMap( x => [
				box( 0.02, 0.16, 0.02, GOLD, x, 4.36, 0 ), part( new CylinderGeometry( 0.06, 0.24, 0.1, 6 ), GOLD, x, 4.32, 0 ), part( new SphereGeometry( 0.2, 8, 6 ).scale( 1, 1.15, 1 ), MILK, x, 4.08, 0 ),
				part( new CylinderGeometry( 0.13, 0.08, 0.07, 6 ), GOLD, x, 3.83, 0 ), box( 0.03, 0.2, 0.03, RED, x, 3.6, 0 ),
			] ),
			// The dragon: a gold coil round the top of the post, its head over the road.
			pipe( 0.07, GOLD, [ [ 0.12, 4.5, 0.02 ], [ 0, 4.62, 0.17 ], [ - 0.17, 4.75, 0 ], [ 0, 4.88, - 0.17 ], [ 0.17, 5.0, 0 ], [ 0, 5.12, 0.15 ], [ - 0.13, 5.26, 0 ], [ 0.04, 5.44, 0 ], [ 0.3, 5.46, 0 ] ], 24, 6 ),
			part( new IcosahedronGeometry( 0.13, 0 ).scale( 1.5, 0.8, 0.9 ), GOLD, 0.4, 5.45, 0 ), box( 0.03, 0.16, 0.03, GOLD, 0.3, 5.52, 0.07 ), box( 0.03, 0.16, 0.03, GOLD, 0.3, 5.52, - 0.07 ),
		];

	},
	lamp_acorn: () => {

		const GREEN = 0x1f3a30;
		return [
			drum( 0.22, 0.1, GREEN, 0, 0, 0, 8 ), taper( 0.18, 0.11, 0.6, GREEN, 0.1, 8 ), ring( 0.11, 0.03, GREEN, 0.74 ), taper( 0.07, 0.05, 2.75, GREEN, 0.7, 8 ), ring( 0.08, 0.025, GREEN, 3.35 ),
			part( new CylinderGeometry( 0.17, 0.07, 0.16, 8 ), GREEN, 0, 3.52, 0 ), part( new SphereGeometry( 0.24, 10, 8 ).scale( 1, 1.25, 1 ), MILK, 0, 3.86, 0 ), part( new CylinderGeometry( 0.03, 0.2, 0.15, 8 ), GREEN, 0, 4.16, 0 ), ball( 0.05, GREEN, 0, 4.27, 0, 1 ),
		];

	},
	lamp_lot: () => {

		const BRONZE = 0x3b3733;
		return [
			drum( 0.3, 0.78, 0xb9b4a8, 0, 0, 0, 10 ), box( 0.3, 0.05, 0.3, BRONZE, 0, 0.78, 0 ), box( 0.15, 8.6, 0.15, BRONZE, 0, 0.8, 0 ), box( 1.3, 0.09, 0.09, BRONZE, 0, 9.28, 0 ),
			...[ - 1, 1 ].flatMap( s => [ box( 0.72, 0.2, 0.42, BRONZE, s * 0.98, 9.24, 0 ), box( 0.58, 0.03, 0.32, MILK, s * 0.98, 9.215, 0 ) ] ),
		];

	},
	lamp_cobra: () => {

		const STEEL = 0x8f9598;
		return [
			drum( 0.2, 0.32, STEEL, 0, 0, 0, 8 ), taper( 0.125, 0.075, 8.0, STEEL, 0.1, 8 ), pipe( 0.04, STEEL, [ [ 0, 7.7 ], [ 0.35, 8.15 ], [ 1.0, 8.36 ], [ 1.75, 8.42 ] ], 8 ),
			part( new SphereGeometry( 0.2, 8, 6 ).scale( 2.1, 0.5, 0.85 ), STEEL, 2.1, 8.4, 0 ), part( new SphereGeometry( 0.14, 8, 5 ).scale( 1.5, 0.6, 0.9 ), MILK, 2.2, 8.31, 0 ),
		];

	},
	lamp_gold: () => {

		const BRONZE = 0x35505a, GOLD = 0xc99a3c, GLOW = 0xf6c667;
		return [
			drum( 0.42, 0.22, BRONZE, 0, 0, 0, 8 ), taper( 0.34, 0.2, 1.25, BRONZE, 0.2, 8 ), ring( 0.27, 0.06, GOLD, 0.52 ), ring( 0.21, 0.05, GOLD, 1.45 ), taper( 0.14, 0.1, 6.0, BRONZE, 1.4, 10 ), ring( 0.14, 0.045, GOLD, 4.2 ), ring( 0.12, 0.05, GOLD, 7.3 ),
			taper( 0.1, 0.06, 0.85, BRONZE, 7.35, 8 ), pipe( 0.055, BRONZE, [ [ 0, 7.25, - 0.05 ], [ 0, 7.12, - 0.4 ], [ 0, 7.3, - 0.72 ], [ 0, 7.62, - 0.78 ] ], 8 ), pipe( 0.055, BRONZE, [ [ 0, 7.25, 0.05 ], [ 0, 7.12, 0.4 ], [ 0, 7.3, 0.72 ], [ 0, 7.62, 0.78 ] ], 8 ),
			// (Each a tulip of glass, wider at the shoulder, with a gold cup and tip.)
			...[ [ 0, 8.25 ], [ - 0.78, 7.68 ], [ 0.78, 7.68 ] ].flatMap( ( [ z, y ] ) => [ part( new CylinderGeometry( 0.17, 0.07, 0.12, 10 ), GOLD, 0, y, z ), part( new SphereGeometry( 0.27, 10, 8 ).scale( 1, 1.28, 1 ), GLOW, 0, y + 0.36, z ), ball( 0.06, GOLD, 0, y + 0.74, z, 1 ) ] ),
		];

	},
	lamp_pride: () => [
		...KIT.lamp_cobra(), box( 0.03, 0.03, 1.15, IRON, 0, 5.62, 0.62 ), box( 0.03, 0.03, 1.15, IRON, 0, 4.04, 0.62 ),
		...[ 0xd92b2b, 0xf08a24, 0xf5d93a, 0x2f8f46, 0x2a52a8, 0x74308f ].map( ( hex, i ) => box( 0.018, 0.255, 1.02, hex, 0, 5.35 - i * 0.255, 0.66 ) ),
	],
	lamp_tricolore: () => [ ...KIT.lamp_cobra(), ...[ 0x1f7a45, 0xf1efe8, 0xc22f2f ].map( ( hex, i ) => drum( 0.15, 0.42, hex, 0, 2.96 - i * 0.42, 0, 10 ) ) ],
	lamp_paris: () => [ ...column( 3.25 ), ...lantern( 0, 3.42, 0 ) ],
	lamp_paris_grand: () => [
		...column( 4.6, 1.25 ), ...lantern( 0, 5.3, 0, 1.1 ), taper( 0.05, 0.04, 0.55, VERT, 4.75, 8 ),
		...[ - 1, 1 ].flatMap( s => [ pipe( 0.036, VERT, [ [ 0, 4.3, 0 ], [ 0, 4.12, s * 0.34 ], [ 0, 4.3, s * 0.68 ], [ 0, 4.58, s * 0.74 ] ], 10, 6 ), pipe( 0.02, VERT, [ [ 0, 4.66, s * 0.05 ], [ 0, 4.62, s * 0.32 ], [ 0, 4.42, s * 0.4 ], [ 0, 4.36, s * 0.26 ] ], 8, 5 ), ...lantern( 0, 4.62, s * 0.74 ) ] ),
	],
	lamp_london: () => {

		const BLACK = 0x15181a, GOLD = 0xb08d3e;
		return [
			drum( 0.21, 0.14, BLACK, 0, 0, 0, 8 ), taper( 0.17, 0.13, 0.8, BLACK, 0.12, 8 ), ring( 0.14, 0.035, BLACK, 0.95 ), ring( 0.125, 0.018, GOLD, 1.02 ), taper( 0.075, 0.05, 3.3, BLACK, 0.95, 8 ),
			ring( 0.075, 0.025, BLACK, 1.7 ), ring( 0.07, 0.025, BLACK, 3.75 ), box( 0.045, 0.045, 0.84, BLACK, 0, 3.86, 0 ), ball( 0.04, BLACK, 0, 3.88, 0.42, 1 ), ball( 0.04, BLACK, 0, 3.88, - 0.42, 1 ),
			// The lantern: wider at the top, its corners black, a vented cap and a finial over it.
			part( new CylinderGeometry( 0.09, 0.04, 0.14, 6 ), BLACK, 0, 4.3, 0 ), part( new CylinderGeometry( 0.31, 0.17, 0.52, 4, 1, true ).rotateY( Math.PI / 4 ), MILK, 0, 4.62, 0 ),
			...[ [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ].map( ( [ a, b ] ) => pipe( 0.017, BLACK, [ [ a * 0.122, 4.36, b * 0.122 ], [ a * 0.222, 4.88, b * 0.222 ] ], 1, 4 ) ),
			part( new CylinderGeometry( 0.13, 0.36, 0.2, 4 ).rotateY( Math.PI / 4 ), BLACK, 0, 4.97, 0 ), part( new CylinderGeometry( 0.12, 0.1, 0.13, 8 ), BLACK, 0, 5.13, 0 ), part( new CylinderGeometry( 0.02, 0.13, 0.1, 8 ), BLACK, 0, 5.24, 0 ), ball( 0.04, GOLD, 0, 5.32, 0, 1 ),
		];

	},
	// Amsterdam's: a plain dark post, a six-sided lantern wider at the top, and a crown on it.
	lamp_crown: () => {

		const DARK = 0x1c2b26, GOLD = 0xb8923e;
		return [
			drum( 0.2, 0.12, DARK, 0, 0, 0, 8 ), taper( 0.16, 0.1, 0.8, DARK, 0.1, 8 ), ring( 0.115, 0.03, DARK, 0.92 ), taper( 0.066, 0.045, 2.75, DARK, 0.9, 8 ), ring( 0.07, 0.022, DARK, 3.05 ), box( 0.04, 0.04, 0.5, DARK, 0, 3.2, 0 ),
			part( new CylinderGeometry( 0.12, 0.05, 0.14, 6 ), DARK, 0, 3.7, 0 ), part( new CylinderGeometry( 0.27, 0.16, 0.5, 6, 1, true ), MILK, 0, 4.02, 0 ),
			...Array.from( { length: 6 }, ( _, i ) => { const a = i / 6 * Math.PI * 2, x = Math.sin( a ), z = Math.cos( a ); return pipe( 0.014, DARK, [ [ x * 0.163, 3.77, z * 0.163 ], [ x * 0.274, 4.27, z * 0.274 ] ], 1, 4 ); } ),
			part( new CylinderGeometry( 0.1, 0.31, 0.14, 6 ), DARK, 0, 4.34, 0 ),
			// (The crown: eight points on a band, a ball in the middle.)
			part( new CylinderGeometry( 0.12, 0.1, 0.09, 8 ), GOLD, 0, 4.45, 0 ), ...Array.from( { length: 5 }, ( _, i ) => { const a = i / 5 * Math.PI * 2; return part( new CylinderGeometry( 0.005, 0.034, 0.13, 4 ), GOLD, Math.sin( a ) * 0.105, 4.55, Math.cos( a ) * 0.105 ); } ), ball( 0.055, DARK, 0, 4.55, 0, 1 ),
		];

	},
	// Barcelona's Passeig de Gracia: a curved bench of white broken tiles, and out of it an iron whiplash of a post with its lamp over the road.
	lamp_gracia: () => {

		const TILE = 0xe9e6dc, BLACK = 0x1b1f22;
		return [
			drum( 0.95, 0.42, TILE, 0, 0, 0, 14 ), drum( 1.02, 0.09, 0xd8d3c4, 0, 0.42, 0, 14 ), drum( 0.42, 0.85, TILE, 0, 0.5, 0, 10 ), part( new SphereGeometry( 0.42, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 0.7, 1 ), TILE, 0, 1.35, 0 ),
			taper( 0.1, 0.06, 5.2, BLACK, 1.5, 8 ), ring( 0.12, 0.04, BLACK, 1.72 ), ring( 0.095, 0.03, BLACK, 4.0 ),
			pipe( 0.045, BLACK, [ [ 0, 6.6 ], [ 0.12, 7.25 ], [ 0.6, 7.62 ], [ 1.25, 7.62 ], [ 1.72, 7.3 ], [ 1.76, 6.98 ] ], 16 ), pipe( 0.03, BLACK, [ [ 0.02, 5.2 ], [ 0.5, 5.7 ], [ 0.95, 6.5 ], [ 0.85, 7.1 ], [ 0.45, 7.05 ], [ 0.42, 6.7 ], [ 0.62, 6.66 ] ], 20, 5 ),
			pipe( 0.028, BLACK, [ [ 0, 5.9 ], [ - 0.4, 6.3 ], [ - 0.5, 6.9 ], [ - 0.2, 7.2 ], [ - 0.02, 6.95 ], [ - 0.16, 6.78 ] ], 16, 5 ),
			part( new CylinderGeometry( 0.08, 0.27, 0.2, 10 ), BLACK, 1.76, 6.88, 0 ), part( new SphereGeometry( 0.24, 10, 7 ).scale( 1, 1.15, 1 ), MILK, 1.76, 6.64, 0 ),
		];

	},
	// Venice's: three lanterns of pink glass.
	lamp_venice: () => {

		const PINK = 0xf0a9b4, DARK = 0x243330, one = ( x, y, z, k ) => [
			part( new CylinderGeometry( 0.07 * k, 0.03 * k, 0.12 * k, 6 ), DARK, x, y - 0.05 * k, z ), part( new CylinderGeometry( 0.24 * k, 0.15 * k, 0.46 * k, 6 ), PINK, x, y + 0.24 * k, z ), part( new CylinderGeometry( 0.04 * k, 0.28 * k, 0.17 * k, 6 ), DARK, x, y + 0.55 * k, z ), ball( 0.045 * k, DARK, x, y + 0.67 * k, z, 1 ),
		];
		return [
			drum( 0.42, 0.18, 0xe4dfd2, 0, 0, 0, 8 ), drum( 0.32, 0.16, 0xe4dfd2, 0, 0.18, 0, 8 ), taper( 0.17, 0.1, 0.7, DARK, 0.34, 8 ), ring( 0.12, 0.035, DARK, 1.06 ), taper( 0.075, 0.05, 2.35, DARK, 1.04, 8 ), ring( 0.08, 0.025, DARK, 3.3 ),
			...[ - 1, 1 ].flatMap( s => [ pipe( 0.03, DARK, [ [ 0, 2.95, 0 ], [ 0, 2.84, s * 0.32 ], [ 0, 2.98, s * 0.6 ], [ 0, 3.2, s * 0.62 ] ], 10, 5 ), ...one( 0, 3.28, s * 0.62, 0.9 ) ] ), ...one( 0, 3.55, 0, 1.05 ),
		];

	},
	// Berlin's: a slim grey-green post and a round lantern under a flat enamelled hat, as when they burned gas.
	lamp_berlin: () => {

		const GREEN = 0x4b574f;
		return [
			drum( 0.17, 0.1, GREEN, 0, 0, 0, 8 ), taper( 0.13, 0.1, 0.95, GREEN, 0.08, 8 ), ring( 0.1, 0.025, GREEN, 1.04 ), taper( 0.06, 0.042, 2.65, GREEN, 1.0, 8 ), ring( 0.062, 0.02, GREEN, 2.9 ), box( 0.035, 0.035, 0.56, GREEN, 0, 3.3, 0 ),
			part( new CylinderGeometry( 0.12, 0.05, 0.12, 10 ), GREEN, 0, 3.7, 0 ), part( new CylinderGeometry( 0.17, 0.11, 0.36, 10 ), MILK, 0, 3.94, 0 ), part( new CylinderGeometry( 0.2, 0.4, 0.09, 14 ), GREEN, 0, 4.16, 0 ), part( new CylinderGeometry( 0.07, 0.19, 0.16, 10 ), GREEN, 0, 4.28, 0 ), ball( 0.05, GREEN, 0, 4.38, 0, 1 ),
		];

	},
	// Along the sea at Nice and Monaco, and in Budapest: three milk-white globes on an iron post.
	lamp_three: () => [
		...column( 3.7, 1.1 ), ...[ - 1, 1 ].flatMap( s => [ pipe( 0.032, VERT, [ [ 0, 3.45, 0 ], [ 0, 3.28, s * 0.3 ], [ 0, 3.42, s * 0.56 ], [ 0, 3.62, s * 0.6 ] ], 10, 6 ), part( new CylinderGeometry( 0.11, 0.05, 0.09, 8 ), VERT, 0, 3.66, s * 0.6 ), ball( 0.215, MILK, 0, 3.9, s * 0.6 ), ball( 0.035, VERT, 0, 4.12, s * 0.6, 1 ) ] ),
		taper( 0.05, 0.04, 0.45, VERT, 3.65, 6 ), part( new CylinderGeometry( 0.13, 0.05, 0.1, 8 ), VERT, 0, 4.13, 0 ), ball( 0.255, MILK, 0, 4.41, 0 ), ball( 0.045, VERT, 0, 4.68, 0, 1 ),
	],
	lamp_dolphin: () => {

		const BLACK = 0x14181a, wind = turn => Array.from( { length: 9 }, ( _, i ) => { const a = turn + i * 0.72, r = 0.3 - i * 0.02; return [ Math.cos( a ) * r, 0.62 + i * 0.13, Math.sin( a ) * r ]; } );
		return [
			box( 0.86, 0.5, 0.86, 0xb7b2a4, 0, 0, 0 ), drum( 0.36, 0.14, BLACK, 0, 0.5, 0, 10 ),
			// (Each fish head down on the plinth, its tail up the column.)
			...[ 0, Math.PI ].flatMap( turn => { const [ x, , z ] = wind( turn )[ 0 ]; return [ pipe( 0.085, BLACK, wind( turn ), 18, 6 ), part( new IcosahedronGeometry( 0.15, 1 ).scale( 1.25, 0.8, 1 ), BLACK, x * 1.05, 0.68, z * 1.05 ), part( new CylinderGeometry( 0.14, 0.03, 0.2, 5 ), BLACK, ...( ( [ a, b, c ] ) => [ a, b + 0.1, c ] )( wind( turn )[ 8 ] ) ) ]; } ),
			taper( 0.15, 0.075, 2.5, BLACK, 0.6, 10 ), ring( 0.12, 0.035, BLACK, 1.95 ), ring( 0.095, 0.03, BLACK, 3.05 ), part( new CylinderGeometry( 0.2, 0.08, 0.16, 10 ), BLACK, 0, 3.18, 0 ),
			ball( 0.37, MILK, 0, 3.58, 0, 2 ), ring( 0.375, 0.016, BLACK, 3.58 ), part( new CylinderGeometry( 0.05, 0.17, 0.11, 8 ), BLACK, 0, 3.96, 0 ), ball( 0.06, BLACK, 0, 4.07, 0, 1 ),
		];

	},
	lamp_suzuran: () => {

		const RED = 0xc4281e, PAPER = 0xfbf6e6;
		return [
			drum( 0.24, 0.3, RED, 0, 0, 0, 8 ), taper( 0.13, 0.08, 5.9, RED, 0.3, 8 ), ring( 0.12, 0.03, RED, 1.1 ),
			pipe( 0.055, RED, [ [ 0, 5.15, - 1.1 ], [ 0, 5.85, - 0.85 ], [ 0, 6.15, 0 ], [ 0, 5.85, 0.85 ], [ 0, 5.15, 1.1 ] ], 14 ), pipe( 0.05, RED, [ [ 0, 6.0 ], [ 0.45, 6.1 ], [ 0.62, 5.7 ] ], 8 ),
			...[ [ 0, 4.72, - 1.1 ], [ 0, 4.72, 1.1 ], [ 0.62, 5.28, 0 ] ].flatMap( ( [ x, y, z ] ) => [ part( new SphereGeometry( 0.36, 12, 8 ).scale( 1, 1.12, 1 ), PAPER, x, y, z ), drum( 0.13, 0.08, RED, x, y + 0.37, z, 8 ), drum( 0.12, 0.07, RED, x, y - 0.45, z, 8 ) ] ),
		];

	},
	// Two on arms from a tall fluted post, for the wide streets of an American downtown of the 1920s: green lanterns (Chicago), white globes (Los Angeles).
	lamp_state: () => twin( 0x27463a, 6.6, ( x, y, hex ) => [
		part( new CylinderGeometry( 0.13, 0.07, 0.12, 8 ), hex, x, y, 0 ), part( new CylinderGeometry( 0.27, 0.15, 0.56, 8, 1, true ), MILK, x, y + 0.34, 0 ), ring( 0.27, 0.025, hex, y + 0.62 ).translate( x, 0, 0 ),
		part( new CylinderGeometry( 0.07, 0.31, 0.24, 8 ), hex, x, y + 0.74, 0 ), ball( 0.05, 0xc99a3c, x, y + 0.92, 0, 1 ),
	] ),
	lamp_twin: () => twin( 0x4a5a50, 5.4, ( x, y, hex ) => [ part( new CylinderGeometry( 0.14, 0.06, 0.12, 8 ), hex, x, y, 0 ), ball( 0.29, MILK, x, y + 0.32, 0, 2 ), ball( 0.05, hex, x, y + 0.64, 0, 1 ) ] ),
	lamp_crook: () => [
		drum( 0.25, 0.14, IRON, 0, 0, 0, 8 ), taper( 0.21, 0.13, 0.95, IRON, 0.12, 8 ), ring( 0.14, 0.035, IRON, 1.08 ), taper( 0.08, 0.055, 5.1, IRON, 1.05, 8 ), ring( 0.08, 0.025, IRON, 4.3 ),
		// Up and over and back under itself, a scroll in the bend.
		pipe( 0.042, IRON, [ [ 0, 6.0 ], [ 0.04, 6.6 ], [ 0.34, 7.08 ], [ 0.86, 7.16 ], [ 1.24, 6.84 ], [ 1.26, 6.46 ] ], 16 ),
		pipe( 0.022, IRON, [ [ 0.03, 5.9 ], [ 0.42, 6.12 ], [ 0.66, 6.5 ], [ 0.5, 6.82 ], [ 0.27, 6.66 ], [ 0.36, 6.44 ] ], 14, 5 ),
		part( new CylinderGeometry( 0.06, 0.26, 0.24, 10 ), IRON, 1.26, 6.36, 0 ), part( new SphereGeometry( 0.22, 10, 7 ).scale( 1, 1.1, 1 ), MILK, 1.26, 6.12, 0 ),
	],
};

// Where the light is (m up) for those whose light is over the post, not out along an arm 8.25 m up.
export const TOPS = { lamp_globes: 3.5, lamp_dragon: 4.1, lamp_acorn: 3.85, lamp_crook: 6.1, lamp_dome: 6.9, lamp_dome_red: 5.3, lamp_lantern: 4.7, lamp_gold: 8.1, lamp_paris: 3.7, lamp_paris_grand: 5.1, lamp_london: 4.6, lamp_dolphin: 3.6, lamp_crown: 4.0, lamp_gracia: 6.6, lamp_venice: 3.8, lamp_berlin: 3.95, lamp_three: 4.4, lamp_state: 6.9, lamp_twin: 5.7, lamp_suzuran: 4.8, lamp_lot: 9.35 };
// Those that light more than a stretch of street: how far (m), in what colour, and how strongly (lighting.js).
export const WIDE = { lamp_lot: { reach: 28, tint: [ 1, 0.93, 0.8 ], strength: 0.9 } };
// Ones there are a few of, by turns.
const BY_TURNS = { lamp_banner: [ 'lamp_banner', 'lamp_banner_1', 'lamp_banner_2' ] };

export const isLamp = kind => kind.startsWith( 'lamp' );
// The one of a name for a spot: a street's stretch of 160 m or so has the same banners.
export function lampFor( name, e, n ) {

	const turns = BY_TURNS[ name ];
	return turns ? turns[ Math.abs( Math.floor( e / 160 ) * 7 + Math.floor( n / 160 ) * 3 ) % turns.length ] : name;

}

// [ { geometry, material } ] for a name, as props.glb's own are (props.js), or null.
const made = new Map();
export function lampParts( name ) {

	if ( ! KIT[ name ] ) return null;
	if ( ! made.has( name ) ) made.set( name, [ { geometry: mergeGeometries( KIT[ name ]() ), material: paintedMaterial() } ] );
	return made.get( name );

}
