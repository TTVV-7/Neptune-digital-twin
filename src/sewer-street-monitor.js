import { BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, PlaneGeometry } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';

// More pieces the library was missing, built in code at real North American sizes (no brands): a
// sewer CCTV inspection van at an open manhole, a CIPP lining inversion tower and a hot tapping
// machine on a live main for a utility job; an automated monitoring total station on its pillar
// and a cluster of inclinometer and piezometer stick-ups for watching an excavation; a concrete
// curb ramp, a pedestrian signal pole and a parking pay station for the street round the site;
// and an abrasive blast pot with its hose and a pallet of abrasive. Like the other built-in pieces
// each stands on y = 0 with its front facing -Z (+X is its right).

const _m = new Matrix4();

export const SEWER_STREET_MONITOR_ITEMS = [
	{ id: 'sewer-cctv-van', name: 'Sewer CCTV inspection van at manhole (22 ft, cable reel, tripod)', category: 'Utilities',
		keywords: 'sewer cctv inspection van camera truck pipe inspection crawler camera tractor sewer camera mainline inspection video manhole tripod cable reel nassco pacp storm drain',
		build: cctvVan },
	{ id: 'cipp-inversion-tower', name: 'CIPP lining inversion tower over manhole (8 × 8 ft, 20 ft)', category: 'Utilities',
		keywords: 'cipp cured in place pipe lining relining inversion tower water inversion standpipe scaffold liner felt tube sewer rehabilitation trenchless manhole',
		build: inversionTower },
	{ id: 'hot-tap-machine-12in', name: 'Hot tapping machine on 12 in main (sleeve, valve, power pack)', category: 'Utilities',
		keywords: 'hot tap hot tapping machine wet tap tapping sleeve tapping valve live main connection pressure tap water main gas main line stop ductile iron cutter',
		build: hotTap },
	{ id: 'monitoring-total-station', name: 'Automated monitoring total station on pillar (solar, 8 ft)', category: 'Site services',
		keywords: 'automated total station ats amts robotic total station monitoring pillar deformation monitoring movement monitoring prism survey instrument solar settlement rail monitoring',
		build: monitoringStation },
	{ id: 'geotech-instrument-cluster', name: 'Inclinometer and piezometer stick-ups (bollards, logger)', category: 'Shoring',
		keywords: 'inclinometer piezometer geotechnical instrumentation stick-up protective casing monitoring well vibrating wire datalogger excavation monitoring bollards ground movement groundwater',
		build: instrumentCluster },
	{ id: 'curb-ramp-perpendicular', name: 'Concrete curb ramp with detectable warning (5 ft, flared)', category: 'Landscaping & site context',
		keywords: 'curb ramp kerb ramp ada ramp pedestrian ramp sidewalk ramp detectable warning truncated domes tactile paving flared sides curb cut crosswalk accessible',
		build: curbRamp },
	{ id: 'pedestrian-signal-pole', name: 'Pedestrian signal pole (10 ft, countdown head, push button)', category: 'Traffic control',
		keywords: 'pedestrian signal walk signal crosswalk signal countdown pedestrian head push button pedestal pole aps accessible pedestrian signal intersection walk dont walk',
		build: pedSignalPole },
	{ id: 'parking-pay-station', name: 'Parking pay station, multi-space (solar, 6 ft)', category: 'Landscaping & site context',
		keywords: 'parking pay station pay and display parking kiosk parking machine ticket machine multi-space meter pay by plate solar street parking curbside',
		build: payStation },
	{ id: 'abrasive-blast-pot', name: 'Abrasive blast pot (6 ft³, hose, pallet of abrasive)', category: 'Power & air',
		keywords: 'abrasive blast pot sandblaster sand blasting pot blast machine pressure pot media blasting surface preparation coating removal deadman hose garnet abrasive bags',
		build: blastPot },
];

const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const ORANGE = () => mat( 0xe8601c, { roughness: 0.6 } );
const CAST = () => mat( 0x3b3d3f, { roughness: 0.75, metalness: 0.4 } );
const HOLE = () => mat( 0x0b0b0b, { roughness: 1 } );

// A sign of [ w, h ] m drawn by draw( ctx, w, h ) on a [ pw, ph ] px canvas, facing -Z with its
// middle at [ x, y, z ] (or turned by `turn` radians about y).
function sign( parts, key, px, draw, [ w, h ], [ x, y, z ], turn = Math.PI ) {

	parts.add( drawn( key, px, draw ), new PlaneGeometry( w, h ), _m.makeRotationY( turn ).setPosition( x, y, z ) );

}

// Lines of text centred on a coloured board, for the simple signs.
function lettering( lines, { bg = '#ffffff', fg = '#111111', border = null } = {} ) {

	return ( ctx, w, h ) => {

		ctx.fillStyle = bg;
		ctx.fillRect( 0, 0, w, h );
		if ( border ) {

			ctx.strokeStyle = border;
			ctx.lineWidth = Math.max( 4, h * 0.05 );
			ctx.strokeRect( ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth );

		}

		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		lines.forEach( ( [ text, size ], i ) => {

			ctx.font = `bold ${ size }px sans-serif`;
			ctx.fillText( text, w / 2, h * ( i + 0.5 ) / lines.length );

		} );

	};

}

// A road wheel of radius r and tyre width w turning about x at [ x, r, z ]; `dual` adds a second tyre inboard.
function roadWheel( parts, x, z, r, w, side, dual = false ) {

	const rim = mat( 0xb9bcbf, { roughness: 0.35, metalness: 0.7 } );
	const tyres = dual ? [ x, x - side * ( w + 0.02 ) ] : [ x ];
	for ( const tx of tyres ) parts.rod( RUBBER(), [ tx - w / 2, r, z ], [ tx + w / 2, r, z ], r, 24 );
	parts.rod( rim, [ x + side * ( w / 2 - 0.01 ), r, z ], [ x + side * ( w / 2 + 0.005 ), r, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), r, z ], [ x + side * ( w / 2 + 0.03 ), r, z ], r * 0.2, 10 );

}

// An open 24 in manhole at [ x, z ]: the cast frame flush with the ground, the dark shaft, and its
// lid lifted off and laid beside it at `lid` [ x, z ].
function openManhole( parts, [ x, z ], lid ) {

	parts.cylinder( CAST(), 0.38, 0.03, [ x, 0, z ], 28 );
	parts.cylinder( HOLE(), 0.3, 0.032, [ x, 0, z ], 28 );
	parts.cylinder( CAST(), 0.31, 0.04, [ lid[ 0 ], 0, lid[ 1 ] ], 28 );
	for ( let i = - 2; i <= 2; i ++ ) parts.box( mat( 0x2c2e30, { roughness: 0.8, metalness: 0.4 } ), [ 0.5 - Math.abs( i ) * 0.08, 0.008, 0.025 ], [ lid[ 0 ], 0.04, lid[ 1 ] + i * 0.1 ] );

}

// A traffic cone 28 in high with its reflective collars, standing at [ x, z ].
function cone( parts, x, z ) {

	parts.box( ORANGE(), [ 0.36, 0.03, 0.36 ], [ x, 0, z ] );
	parts.cylinder( ORANGE(), 0.15, 0.68, [ x, 0.03, z ], 14, 0.025 );
	for ( const [ y, r ] of [ [ 0.38, 0.085 ], [ 0.52, 0.06 ] ] ) parts.cylinder( mat( 0xf2f2ee, { roughness: 0.3 } ), r + 0.004, 0.06, [ x, y, z ], 14, r - 0.008 );

}

// A plastic bollard 4 ft high (yellow with a reflective band) at [ x, z ].
function bollard( parts, x, z ) {

	parts.cylinder( YELLOW(), 0.1, 1.2, [ x, 0, z ], 16 );
	parts.sphere( YELLOW(), 0.1, [ x, 1.2, z ], [ 16, 8 ], [ 1, 0.5, 1 ] );
	parts.cylinder( mat( 0xf2f2ee, { roughness: 0.3 } ), 0.102, 0.08, [ x, 1.0, z ], 16 );

}

// --- sewer CCTV inspection van ---------------------------------------------------------------------

// A cutaway van 22 ft long with a 14 ft box body, 7.5 ft wide and 9.5 ft high, cab and nose at the
// front (-Z): a white body with an orange band and SEWER INSPECTION on the sides; the back doors
// swung open on the cable reel and the operator's console inside; behind it an open manhole with
// the lid laid aside, the guide tripod and pulley over it, the camera cable from the reel over the
// pulley and down the hole, and four cones round the work.
function cctvVan() {

	const parts = new Parts();
	const body = mat( 0xf2f1ec, { roughness: 0.5, metalness: 0.15 } );
	const band = mat( 0xe0661e, { roughness: 0.45, metalness: 0.15 } );
	const trim = mat( 0x2b2d2f, { roughness: 0.6 } );
	const cable = mat( 0xe0a020, { roughness: 0.6 } );

	const [ length, width, height ] = [ 22 * FT, 7.5 * FT, 9.5 * FT ];
	const half = length / 2;
	const r = 0.38;
	const floor = 0.78;
	const boxFront = - half + 2.1;

	// Wheels and chassis.
	const [ zf, zr ] = [ - half + 0.95, half - 1.75 ];
	for ( const s of [ - 1, 1 ] ) {

		roadWheel( parts, s * ( width / 2 - 0.22 ), zf, r, 0.23, s );
		roadWheel( parts, s * ( width / 2 - 0.16 ), zr, r, 0.21, s, true );
		parts.box( trim, [ 0.14, 0.2, length - 0.6 ], [ s * 0.48, r - 0.05, 0.1 ] );

	}

	for ( const z of [ zf, zr ] ) parts.rod( trim, [ - width / 2 + 0.3, r, z ], [ width / 2 - 0.3, r, z ], 0.06, 10 );

	// The cab and its nose, as a side profile across the cab's width.
	const cabW = width - 0.2;
	parts.prism( body, [ [ - half + 0.05, 0.45 ], [ - half + 0.05, 1.05 ], [ - half + 0.25, 1.18 ], [ - half + 1.0, 1.3 ], [ - half + 1.55, 2.25 ], [ - half + 1.75, 2.4 ], [ boxFront + 0.05, 2.4 ], [ boxFront + 0.05, 0.45 ] ], cabW );
	const screen = Math.atan2( 0.55, 0.95 );
	parts.block( GLASS(), [ cabW - 0.2, 1.0, 0.02 ], [ 0, 1.775 + 0.006, - half + 1.275 - 0.011 ], [ screen, 0, 0 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } ), [ 0.95, 0.35, 0.03 ], [ 0, 0.68, - half + 0.04 ] );
	parts.box( trim, [ cabW + 0.05, 0.22, 0.2 ], [ 0, 0.38, - half + 0.02 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } ), [ 0.28, 0.16, 0.03 ], [ s * 0.78, 0.95, - half + 0.06 ] );
		parts.box( GLASS(), [ 0.02, 0.62, 0.75 ], [ s * ( cabW / 2 + 0.005 ), 1.55, boxFront - 0.5 ] );
		parts.box( trim, [ 0.02, 1.35, 0.02 ], [ s * ( cabW / 2 + 0.005 ), 0.6, boxFront - 1.0 ] );
		parts.rod( trim, [ s * cabW / 2, 1.75, boxFront - 0.95 ], [ s * ( cabW / 2 + 0.25 ), 1.75, boxFront - 1.0 ], 0.015, 6 );
		parts.box( trim, [ 0.05, 0.28, 0.15 ], [ s * ( cabW / 2 + 0.28 ), 1.6, boxFront - 1.0 ] );

	}

	// The box body: skin, the band and lettering on both sides, an amber beacon bar on the cab roof.
	const boxLen = half - boxFront;
	parts.box( body, [ width, height - floor, boxLen ], [ 0, floor, ( boxFront + half ) / 2 ] );
	parts.box( trim, [ width + 0.02, 0.08, boxLen ], [ 0, floor - 0.02, ( boxFront + half ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( band, [ 0.012, 0.22, boxLen - 0.1 ], [ s * ( width / 2 + 0.006 ), floor + 0.35, ( boxFront + half ) / 2 ] );
		for ( const z of [ zr ] ) parts.box( trim, [ 0.02, 0.36, 1.2 ], [ s * ( width / 2 + 0.005 ), floor - 0.02, z ] );

	}

	const words = lettering( [ [ 'SEWER INSPECTION', 64 ], [ 'CCTV · PIPE CLEANING · 24 HR', 34 ] ], { bg: '#f2f1ec', fg: '#2b2d2f' } );
	sign( parts, 'cctv van words', [ 1024, 192 ], words, [ 3.2, 0.6 ], [ width / 2 + 0.013, 1.75, ( boxFront + half ) / 2 ], Math.PI / 2 );
	sign( parts, 'cctv van words', [ 1024, 192 ], words, [ 3.2, 0.6 ], [ - width / 2 - 0.013, 1.75, ( boxFront + half ) / 2 ], - Math.PI / 2 );
	parts.box( trim, [ 1.2, 0.06, 0.25 ], [ 0, 2.4, - half + 2.0 ] );
	parts.box( mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } ), [ 1.1, 0.1, 0.2 ], [ 0, 2.46, - half + 2.0 ] );
	// Roof: an AC unit and a light bar at the back.
	parts.box( mat( 0xe4e4de, { roughness: 0.45 } ), [ 0.8, 0.25, 0.9 ], [ 0, height, - 0.3 ] );
	parts.box( mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } ), [ 1.4, 0.1, 0.15 ], [ 0, height, half - 0.15 ] );

	// The back: dark interior seen through the open doorway, the console, the reel, the doors.
	const opening = width - 0.25;
	parts.box( mat( 0x1e2022, { roughness: 0.9 } ), [ opening, height - floor - 0.25, 0.02 ], [ 0, floor + 0.05, half + 0.005 ] );
	parts.box( mat( 0x7d8184, { roughness: 0.6, metalness: 0.4 } ), [ opening, 0.04, 0.6 ], [ 0, floor, half - 0.28 ] );
	// The console on the left: a desk with two monitors and a keyboard.
	parts.box( mat( 0x5a5e62, { roughness: 0.6 } ), [ 0.7, 0.75, 0.5 ], [ - opening / 2 + 0.4, floor + 0.04, half - 0.27 ] );
	for ( const x of [ - opening / 2 + 0.25, - opening / 2 + 0.58 ] ) {

		parts.box( BLACK(), [ 0.3, 0.22, 0.03 ], [ x, floor + 1.0, half - 0.45 ] );
		parts.box( mat( 0x3a6a8a, { roughness: 0.2, emissive: 0x0a1a28 } ), [ 0.27, 0.18, 0.005 ], [ x, floor + 1.02, half - 0.43 ] );

	}

	// The cable reel on the right, its drum across x, with the yellow camera cable wound on.
	const reelX = opening / 2 - 0.45;
	const reelY = floor + 0.55;
	const reelZ = half - 0.32;
	for ( const dx of [ - 0.28, 0.28 ] ) parts.rod( mat( 0x2f5aa0, { roughness: 0.5, metalness: 0.3 } ), [ reelX + dx - 0.015, reelY, reelZ ], [ reelX + dx + 0.015, reelY, reelZ ], 0.45, 28 );
	parts.rod( cable, [ reelX - 0.26, reelY, reelZ ], [ reelX + 0.26, reelY, reelZ ], 0.33, 28 );
	for ( const dx of [ - 0.33, 0.33 ] ) parts.box( STEEL(), [ 0.04, 0.55, 0.3 ], [ reelX + dx, floor + 0.04, reelZ ] );

	// The doors, swung right round and laid along the sides of the body.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.04, height - floor - 0.25, opening / 2 ], [ s * ( width / 2 + 0.04 ), floor + 0.05, half - opening / 4 - 0.02 ] );
		parts.box( GLASS(), [ 0.01, 0.5, opening / 2 - 0.2 ], [ s * ( width / 2 + 0.065 ), floor + 1.15, half - opening / 4 - 0.02 ] );
		parts.box( mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } ), [ 0.03, 0.25, 0.12 ], [ s * ( width / 2 - 0.04 ), floor + 0.25, half + 0.01 ] );

	}

	parts.box( trim, [ width, 0.18, 0.25 ], [ 0, 0.4, half + 0.1 ] );

	// The manhole behind the van, the tripod and pulley over it, the cable down the hole.
	const mz = half + 2.4;
	openManhole( parts, [ 0, mz ], [ 0.9, mz + 0.3 ] );
	const top = 1.65;
	for ( let i = 0; i < 3; i ++ ) {

		const a = Math.PI / 2 + i * Math.PI * 2 / 3;
		const foot = [ Math.cos( a ) * 0.75, 0, mz - Math.sin( a ) * 0.75 ];
		parts.rod( mat( 0xd8d9d6, { roughness: 0.4, metalness: 0.6 } ), foot, [ 0, top, mz ], 0.022, 8 );
		parts.box( RUBBER(), [ 0.08, 0.03, 0.08 ], foot );

	}

	parts.cylinder( mat( 0x2f5aa0, { roughness: 0.5, metalness: 0.3 } ), 0.06, 0.1, [ 0, top - 0.05, mz ], 12 );
	parts.rod( STEEL(), [ - 0.02, top - 0.18, mz ], [ 0.02, top - 0.18, mz ], 0.1, 18 );
	parts.path( cable, [ [ reelX, reelY + 0.33, reelZ ], [ reelX * 0.6, 1.6, half + 0.6 ], [ 0, top - 0.08, mz - 0.1 ] ], 0.008, 6 );
	parts.rod( cable, [ 0, top - 0.28, mz + 0.08 ], [ 0, 0.035, mz + 0.08 ], 0.008, 6 );

	// The crawler camera on the ground waiting to go in, and cones round the work.
	parts.box( mat( 0x5d6266, { roughness: 0.45, metalness: 0.5 } ), [ 0.18, 0.12, 0.42 ], [ - 0.8, 0.05, mz - 0.4 ] );
	for ( const s of [ - 1, 1 ] ) for ( const dz of [ - 0.14, 0.14 ] ) parts.rod( RUBBER(), [ - 0.8 + s * 0.09, 0.06, mz - 0.4 + dz ], [ - 0.8 + s * 0.13, 0.06, mz - 0.4 + dz ], 0.06, 12 );
	parts.cylinder( GLASS(), 0.04, 0.06, [ - 0.8, 0.14, mz - 0.63 ], 12 );
	for ( const [ x, z ] of [ [ - 1.4, mz - 1.0 ], [ 1.4, mz - 1.0 ], [ - 1.4, mz + 1.1 ], [ 1.4, mz + 1.1 ] ] ) cone( parts, x, z );

	return parts.build();

}

// --- CIPP inversion tower --------------------------------------------------------------------------

// A scaffold tower 8 × 8 ft standing over a manhole for a water inversion: four galvanised
// standards 20 ft high with ledgers every 2 m, diagonals on each face, a boarded working deck at
// 15 ft with guardrails and toe boards and a ladder up the inside; the inversion standpipe from
// the deck down into the manhole, the felt liner coming over a roller at the top of the tower from
// its crate on the ground behind (+Z) and into the standpipe, and the fill hose.
function inversionTower() {

	const parts = new Parts();
	const board = mat( 0xb5884e, { roughness: 0.85 } );
	const toe = mat( 0xd8b030, { roughness: 0.7 } );
	const liner = mat( 0x3a6fb0, { roughness: 0.85, side: DoubleSide } );
	const pipe = mat( 0xd8d9d6, { roughness: 0.5, metalness: 0.4 } );
	const hose = mat( 0x1f3a6a, { roughness: 0.7 } );

	const w = 8 * FT;
	const h = 20 * FT;
	const deck = 15 * FT;
	const hw = w / 2;
	const tube = 0.024;

	openManhole( parts, [ 0, 0 ], [ - 1.6, - 0.6 ] );

	// The base plates and sole boards, the standards and ledgers.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

		parts.box( board, [ 0.25, 0.05, 0.5 ], [ sx * hw, 0, sz * hw ] );
		parts.box( STEEL(), [ 0.15, 0.01, 0.15 ], [ sx * hw, 0.05, sz * hw ] );
		parts.rod( GALVANISED(), [ sx * hw, 0.06, sz * hw ], [ sx * hw, h, sz * hw ], tube, 8 );

	}

	for ( let y = 0.3; y <= h + 0.01; y += 2.0 ) {

		const yy = Math.min( y, h - 0.05 );
		for ( const s of [ - 1, 1 ] ) {

			parts.rod( GALVANISED(), [ - hw, yy, s * hw ], [ hw, yy, s * hw ], tube, 8 );
			parts.rod( GALVANISED(), [ s * hw, yy, - hw ], [ s * hw, yy, hw ], tube, 8 );

		}

	}

	// Diagonals, alternating direction up each face.
	for ( let i = 0; i < 2; i ++ ) {

		const [ y0, y1 ] = [ 0.3 + i * 2.0, 2.3 + i * 2.0 ];
		const f = i % 2 ? 1 : - 1;
		for ( const s of [ - 1, 1 ] ) {

			parts.rod( GALVANISED(), [ - f * hw, y0, s * hw ], [ f * hw, y1, s * hw ], tube, 8 );
			parts.rod( GALVANISED(), [ s * hw, y0, - f * hw ], [ s * hw, y1, f * hw ], tube, 8 );

		}

	}

	// The deck, its hatch at the back left for the ladder, guardrails and toe boards.
	for ( let i = 0; i < 8; i ++ ) {

		const x = - hw + 0.15 + i * ( w - 0.3 ) / 7;
		if ( x < - hw + 0.8 ) parts.box( board, [ 0.24, 0.05, w - 0.85 ], [ x, deck, - 0.4 ] );
		else if ( Math.abs( x ) > 0.3 ) parts.box( board, [ 0.24, 0.05, w ], [ x, deck, 0 ] );
		else for ( const s of [ - 1, 1 ] ) parts.box( board, [ 0.24, 0.05, hw - 0.25 ], [ x, deck, s * ( hw + 0.25 ) / 2 ] );

	}

	for ( const y of [ deck + 0.5, deck + 1.05 ] ) for ( const s of [ - 1, 1 ] ) {

		parts.rod( GALVANISED(), [ - hw, y, s * hw ], [ hw, y, s * hw ], tube, 8 );
		parts.rod( GALVANISED(), [ s * hw, y, - hw ], [ s * hw, y, hw ], tube, 8 );

	}

	for ( const s of [ - 1, 1 ] ) {

		parts.box( toe, [ w, 0.15, 0.025 ], [ 0, deck + 0.05, s * ( hw - 0.02 ) ] );
		parts.box( toe, [ 0.025, 0.15, w ], [ s * ( hw - 0.02 ), deck + 0.05, 0 ] );

	}

	// The ladder up the inside at the back left.
	const lx = - hw + 0.4;
	const lz = hw - 0.12;
	for ( const dx of [ - 0.2, 0.2 ] ) parts.rod( mat( 0xc9ccce, { roughness: 0.4, metalness: 0.7 } ), [ lx + dx, 0.05, lz - 0.25 ], [ lx + dx, deck + 1.0, lz ], 0.02, 6 );
	for ( let y = 0.3; y < deck; y += 0.3 ) {

		const t = y / ( deck + 1.0 );
		parts.rod( mat( 0xc9ccce, { roughness: 0.4, metalness: 0.7 } ), [ lx - 0.2, y, lz - 0.25 + t * 0.25 ], [ lx + 0.2, y, lz - 0.25 + t * 0.25 ], 0.014, 6 );

	}

	// The standpipe down the middle into the manhole, with a flared mouth at the deck, and the hose.
	const sp = 12 * IN / 2;
	parts.rod( pipe, [ 0, 0.035, 0 ], [ 0, deck + 0.9, 0 ], sp, 24 );
	parts.cylinder( pipe, sp + 0.04, 0.2, [ 0, deck + 0.9, 0 ], 24, sp + 0.12 );
	parts.path( hose, [ [ sp, deck + 0.6, 0 ], [ 0.6, deck + 0.4, - 0.3 ], [ hw - 0.1, deck + 0.2, - hw + 0.3 ], [ hw + 0.3, 1.0, - hw - 0.2 ], [ hw + 1.2, 0.04, - hw - 0.8 ] ], 0.03, 8 );

	// The roller across the top and the liner: from its crate behind the tower, up over the roller
	// and down into the mouth of the standpipe (a flattened tube, as a strip).
	const rollerY = h + 0.2;
	for ( const s of [ - 1, 1 ] ) parts.rod( STEEL(), [ s * 0.45, h - 0.05, 0.35 ], [ s * 0.45, rollerY, 0.35 ], 0.02, 6 );
	parts.rod( mat( 0x2b2d2f, { roughness: 0.5, metalness: 0.4 } ), [ - 0.45, rollerY, 0.35 ], [ 0.45, rollerY, 0.35 ], 0.08, 16 );
	const crateZ = hw + 1.6;
	parts.box( board, [ 1.3, 1.0, 1.2 ], [ 0, 0, crateZ ] );
	parts.box( liner, [ 1.15, 0.12, 1.05 ], [ 0, 0.95, crateZ ] );
	const strip = ( a, b ) => {

		const dz = b[ 1 ] - a[ 1 ];
		const dy = b[ 2 ] - a[ 2 ];
		parts.block( liner, [ 0.6, 0.012, Math.hypot( dz, dy ) ], [ 0, ( a[ 2 ] + b[ 2 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], [ Math.atan2( - dy, dz ), 0, 0 ] );

	};

	strip( [ 0, crateZ - 0.2, 1.08 ], [ 0, 0.43, rollerY + 0.08 ] );
	strip( [ 0, 0.27, rollerY + 0.04 ], [ 0, 0.05, deck + 1.0 ] );

	return parts.build();

}

// --- hot tapping machine ---------------------------------------------------------------------------

// A wet tap on a live 12 in ductile iron main, as set up in its pit (the main runs across x on
// timber blocks): a stainless tapping sleeve round the main with its flanged outlet up, a resilient
// seated tapping valve with its operating nut, the tapping machine bolted on with its boring bar
// housing, feed handwheel to the front (-Z), gauge and bleed valve, and the hydraulic drive motor
// on top; a hydraulic power pack on the ground beside it with its two hoses.
function hotTap() {

	const parts = new Parts();
	const ductile = mat( 0x2c2e30, { roughness: 0.7, metalness: 0.4 } );
	const stainless = mat( 0xc9ccce, { roughness: 0.3, metalness: 0.8 } );
	const valveBlue = mat( 0x2f5aa0, { roughness: 0.5, metalness: 0.3 } );
	const machine = mat( 0xc8322b, { roughness: 0.5, metalness: 0.3 } );
	const timber = mat( 0x8c6a42, { roughness: 0.9 } );
	const hose = mat( 0x161718, { roughness: 0.7 } );

	const pr = 13.2 * IN / 2;
	const py = 0.25 + pr;
	const len = 8 * FT;
	for ( const x of [ - len / 2 + 0.35, len / 2 - 0.35 ] ) parts.box( timber, [ 0.3, 0.25, 0.5 ], [ x, 0, 0 ] );
	parts.rod( ductile, [ - len / 2, py, 0 ], [ len / 2, py, 0 ], pr, 28 );

	// The sleeve: a wider band with its bolt lugs, and the flanged outlet neck on top.
	parts.rod( stainless, [ - 0.3, py, 0 ], [ 0.3, py, 0 ], pr + 0.02, 28 );
	for ( const x of [ - 0.22, - 0.08, 0.08, 0.22 ] ) parts.box( stainless, [ 0.05, 0.08, 0.06 ], [ x, py - 0.04, - pr - 0.04 ] );
	const neckY = py + pr;
	parts.cylinder( stainless, 0.13, 0.12, [ 0, neckY - 0.02, 0 ], 20 );
	parts.cylinder( stainless, 0.2, 0.03, [ 0, neckY + 0.1, 0 ], 24 );

	// The tapping valve: flange, body and bonnet, its operating nut to the front.
	const vy = neckY + 0.13;
	parts.cylinder( valveBlue, 0.2, 0.03, [ 0, vy, 0 ], 24 );
	parts.box( valveBlue, [ 0.34, 0.36, 0.3 ], [ 0, vy + 0.03, 0 ] );
	parts.rod( valveBlue, [ 0, vy + 0.21, - 0.15 ], [ 0, vy + 0.21, - 0.42 ], 0.07, 16 );
	parts.box( valveBlue, [ 0.05, 0.05, 0.05 ], [ 0, vy + 0.185, - 0.45 ] );
	parts.cylinder( valveBlue, 0.2, 0.03, [ 0, vy + 0.39, 0 ], 24 );

	// The machine: adapter, body with gauge and bleed, the long boring bar housing, the feed handwheel
	// out front and the drive motor on top.
	const my = vy + 0.42;
	parts.cylinder( machine, 0.15, 0.18, [ 0, my, 0 ], 20 );
	parts.cylinder( machine, 0.19, 0.03, [ 0, my + 0.18, 0 ], 24 );
	parts.cylinder( machine, 0.13, 0.42, [ 0, my + 0.21, 0 ], 20 );
	parts.cylinder( STEEL(), 0.075, 0.55, [ 0, my + 0.63, 0 ], 16 );
	parts.box( machine, [ 0.22, 0.2, 0.22 ], [ 0, my + 1.18, 0 ] );
	parts.cylinder( mat( 0x2b2d2f, { roughness: 0.5, metalness: 0.5 } ), 0.08, 0.22, [ 0.05, my + 1.38, 0 ], 14 );
	// The feed handwheel on a shaft to the front.
	parts.rod( STEEL(), [ 0, my + 1.25, - 0.11 ], [ 0, my + 1.25, - 0.3 ], 0.015, 8 );
	for ( let i = 0; i < 16; i ++ ) {

		const a0 = i / 16 * Math.PI * 2;
		const a1 = ( i + 1 ) / 16 * Math.PI * 2;
		parts.rod( STEEL(), [ Math.cos( a0 ) * 0.15, my + 1.25 + Math.sin( a0 ) * 0.15, - 0.3 ], [ Math.cos( a1 ) * 0.15, my + 1.25 + Math.sin( a1 ) * 0.15, - 0.3 ], 0.012, 6 );

	}

	for ( let i = 0; i < 3; i ++ ) {

		const a = i / 3 * Math.PI * 2;
		parts.rod( STEEL(), [ 0, my + 1.25, - 0.3 ], [ Math.cos( a ) * 0.15, my + 1.25 + Math.sin( a ) * 0.15, - 0.3 ], 0.008, 6 );

	}

	// The gauge and bleed valve on the body.
	parts.rod( stainless, [ 0.13, my + 0.35, 0 ], [ 0.24, my + 0.35, 0 ], 0.012, 8 );
	parts.rod( mat( 0xf2f2ee, { roughness: 0.3 } ), [ 0.24, my + 0.35, - 0.02 ], [ 0.24, my + 0.35, - 0.06 ], 0.05, 18 );
	parts.rod( stainless, [ - 0.13, my + 0.1, 0 ], [ - 0.22, my + 0.1, 0 ], 0.012, 8 );
	parts.box( YELLOW(), [ 0.06, 0.02, 0.02 ], [ - 0.24, my + 0.1, 0 ] );

	// The power pack on the ground in front-left, and its two hoses up to the motor.
	const [ ppx, ppz ] = [ - 1.3, - 0.9 ];
	parts.box( mat( 0xe1b81e, { roughness: 0.5, metalness: 0.2 } ), [ 0.6, 0.55, 0.45 ], [ ppx, 0, ppz ] );
	parts.box( BLACK(), [ 0.5, 0.06, 0.4 ], [ ppx, 0.55, ppz ] );
	parts.rod( STEEL(), [ ppx - 0.3, 0.75, ppz ], [ ppx + 0.3, 0.75, ppz ], 0.012, 6 );
	for ( const s of [ - 1, 1 ] ) parts.rod( STEEL(), [ ppx + s * 0.3, 0.55, ppz ], [ ppx + s * 0.3, 0.75, ppz ], 0.012, 6 );
	for ( const dz of [ - 0.03, 0.03 ] ) parts.path( hose, [ [ ppx + 0.3, 0.4, ppz + dz ], [ - 0.6, 0.15, - 0.5 + dz ], [ - 0.4, my + 0.6, - 0.2 + dz ], [ - 0.04, my + 1.45, dz ] ], 0.013, 6, false );

	return parts.build();

}

// --- automated monitoring total station ------------------------------------------------------------

// A robotic total station left running to watch prisms on a wall, a track or a building next to an
// excavation: a 10 in steel pillar on a concrete pad, a forced-centring plate and the instrument
// under a hood open to the front (-Z); beside it a pole with the solar panel, the battery and modem
// cabinet and an antenna, and a cable along the ground between them.
function monitoringStation() {

	const parts = new Parts();
	const hood = mat( 0xeceeea, { roughness: 0.45, side: DoubleSide } );
	const body = mat( 0xd9a521, { roughness: 0.5 } );
	const grey = mat( 0x55595c, { roughness: 0.6, metalness: 0.3 } );
	const cell = mat( 0x1a2a4a, { roughness: 0.25, metalness: 0.5 } );
	const cable = mat( 0x1c1c1c, { roughness: 0.8 } );

	// The pad and the pillar.
	parts.box( CONCRETE(), [ 0.8, 0.15, 0.8 ], [ 0, 0, 0 ] );
	const top = 1.45;
	parts.cylinder( mat( 0x8a8f94, { roughness: 0.5, metalness: 0.5 } ), 0.13, top - 0.15, [ 0, 0.15, 0 ], 20 );
	parts.cylinder( STEEL(), 0.16, 0.02, [ 0, 0.15, 0 ], 20 );
	parts.cylinder( STEEL(), 0.15, 0.025, [ 0, top, 0 ], 20 );
	sign( parts, 'monitoring pillar label', [ 256, 128 ], lettering( [ [ 'MONITORING', 40 ], [ 'DO NOT DISTURB', 32 ] ], { bg: '#ffffff', fg: '#b3201a', border: '#b3201a' } ),
		[ 0.2, 0.1 ], [ 0, 0.95, - 0.132 ] );

	// The instrument: tribrach, base, two standards with the telescope between, a handle on top.
	const iy = top + 0.025;
	parts.cylinder( grey, 0.08, 0.05, [ 0, iy, 0 ], 16 );
	parts.cylinder( body, 0.1, 0.06, [ 0, iy + 0.05, 0 ], 20 );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.05, 0.2, 0.12 ], [ s * 0.08, iy + 0.11, 0 ] );
	parts.box( grey, [ 0.12, 0.08, 0.06 ], [ 0, iy + 0.11, 0.05 ] );
	parts.rod( grey, [ 0, iy + 0.22, 0.08 ], [ 0, iy + 0.22, - 0.1 ], 0.04, 14 );
	parts.rod( GLASS(), [ 0, iy + 0.22, - 0.1 ], [ 0, iy + 0.22, - 0.105 ], 0.035, 14 );
	parts.box( grey, [ 0.12, 0.02, 0.03 ], [ 0, iy + 0.31, 0 ] );

	// The hood: a box with a sloped roof, open at the front, bolted to the pillar head.
	const [ hw, hd ] = [ 0.5, 0.45 ];
	const [ hb, ht ] = [ top - 0.12, top + 0.55 ];
	for ( const s of [ - 1, 1 ] ) parts.box( hood, [ 0.012, ht - hb, hd ], [ s * hw / 2, hb, 0.02 ] );
	parts.box( hood, [ hw, ht - hb, 0.012 ], [ 0, hb, 0.02 + hd / 2 ] );
	parts.block( hood, [ hw + 0.08, 0.015, hd + 0.12 ], [ 0, ht + 0.03, 0.0 ], [ - 0.12, 0, 0 ] );
	parts.box( hood, [ hw, 0.012, hd ], [ 0, hb, 0.02 ] );

	// The solar pole to the right: panel tilted to the front, the cabinet and the antenna.
	const px = 1.3;
	const ph = 8 * FT;
	parts.box( CONCRETE(), [ 0.4, 0.1, 0.4 ], [ px, 0, 0.2 ] );
	parts.cylinder( GALVANISED(), 0.04, ph, [ px, 0.1, 0.2 ], 12 );
	parts.rod( GALVANISED(), [ px, ph - 0.15, 0.2 ], [ px, ph - 0.15, 0.05 ], 0.02, 8 );
	parts.block( grey, [ 0.8, 0.55, 0.035 ], [ px, ph - 0.1, 0.0 ], [ 0.75, 0, 0 ] );
	parts.block( cell, [ 0.76, 0.51, 0.005 ], [ px, ph - 0.1 + 0.0136, - 0.0146 ], [ 0.75, 0, 0 ] );
	parts.box( mat( 0xeceeea, { roughness: 0.5 } ), [ 0.45, 0.55, 0.22 ], [ px, 0.9, 0.2 - 0.15 ] );
	parts.box( grey, [ 0.03, 0.08, 0.02 ], [ px + 0.15, 1.15, 0.2 - 0.27 ] );
	parts.rod( BLACK(), [ px, ph, 0.2 ], [ px, ph + 0.4, 0.2 ], 0.012, 8 );
	parts.path( cable, [ [ px - 0.1, 0.9, 0.12 ], [ px - 0.3, 0.02, 0.15 ], [ 0.3, 0.02, 0.1 ], [ 0.13, 0.3, 0.05 ], [ 0.1, top - 0.1, 0.1 ] ], 0.008, 6, false );

	return parts.build();

}

// --- inclinometer and piezometer stick-ups ---------------------------------------------------------

// Two boreholes finished above ground as they are next to a deep excavation: an inclinometer in a
// 6 in steel protective casing and a vibrating wire piezometer in a 4 in one, each with a locking
// lid on a small concrete pad and three yellow bollards round it; the piezometer's cable runs to a
// datalogger box on a post with its own small solar panel, between the two.
function instrumentCluster() {

	const parts = new Parts();
	const casing = mat( 0x3f6f3a, { roughness: 0.55, metalness: 0.4 } );
	const lid = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	const grey = mat( 0x55595c, { roughness: 0.6, metalness: 0.3 } );
	const cell = mat( 0x1a2a4a, { roughness: 0.25, metalness: 0.5 } );
	const cable = mat( 0x1c1c1c, { roughness: 0.8 } );

	const wells = [ [ - 1.2, 6 * IN / 2, 0.9 ], [ 1.2, 4.5 * IN / 2, 0.75 ] ];
	for ( const [ x, r, h ] of wells ) {

		parts.cylinder( CONCRETE(), 0.35, 0.1, [ x, 0, 0 ], 20 );
		parts.cylinder( casing, r, h, [ x, 0.1, 0 ], 16 );
		parts.cylinder( lid, r + 0.012, 0.06, [ x, 0.1 + h, 0 ], 16 );
		parts.box( mat( 0xc9a227, { roughness: 0.4, metalness: 0.7 } ), [ 0.04, 0.06, 0.03 ], [ x, 0.1 + h - 0.03, - r - 0.02 ] );
		for ( let i = 0; i < 3; i ++ ) {

			const a = - Math.PI / 2 + i * Math.PI * 2 / 3;
			bollard( parts, x + Math.cos( a ) * 0.65, Math.sin( a ) * 0.65 );

		}

	}

	sign( parts, 'inclinometer tag', [ 256, 96 ], lettering( [ [ 'INC-04', 40 ], [ 'DO NOT DAMAGE', 26 ] ], { bg: '#ffffff', fg: '#111111' } ), [ 0.18, 0.07 ], [ - 1.2, 0.7, - 6 * IN / 2 - 0.004 ] );
	sign( parts, 'piezometer tag', [ 256, 96 ], lettering( [ [ 'VWP-02', 40 ], [ 'DO NOT DAMAGE', 26 ] ], { bg: '#ffffff', fg: '#111111' } ), [ 0.16, 0.06 ], [ 1.2, 0.6, - 4.5 * IN / 2 - 0.004 ] );

	// The logger post in the middle: a box, a little panel on top, and the cable from the piezometer.
	const lx = 0;
	parts.cylinder( GALVANISED(), 0.03, 1.5, [ lx, 0, 0.2 ], 10 );
	parts.box( mat( 0xd8dad6, { roughness: 0.5 } ), [ 0.3, 0.35, 0.16 ], [ lx, 0.85, 0.2 - 0.11 ] );
	parts.box( grey, [ 0.2, 0.04, 0.01 ], [ lx, 1.1, 0.2 - 0.195 ] );
	parts.block( grey, [ 0.35, 0.25, 0.025 ], [ lx, 1.55, 0.15 ], [ 0.7, 0, 0 ] );
	parts.block( cell, [ 0.32, 0.22, 0.005 ], [ lx, 1.55 + 0.0097, 0.15 - 0.0115 ], [ 0.7, 0, 0 ] );
	parts.path( cable, [ [ 1.2, 0.8, 0.06 ], [ 1.0, 0.03, 0.2 ], [ 0.15, 0.03, 0.25 ], [ 0.05, 0.85, 0.2 ] ], 0.008, 6, false );

	return parts.build();

}

// --- concrete curb ramp ----------------------------------------------------------------------------

// A perpendicular curb ramp cut through a 6 in curb into a sidewalk, as seen from the street (-Z):
// a 5 ft wide ramp at 1:12 running up 6 ft to a 5 ft landing, flared sides at 1:10 to full curb
// height, a 2 ft gutter pan along the front and a yellow detectable warning panel of truncated
// domes across the bottom of the ramp. The sidewalk round it is 15 ft wide and stands 6 in high.
function curbRamp() {

	const parts = new Parts();
	const concrete = mat( 0xb9b6ae, { roughness: 0.95 } );
	const gutter = mat( 0xa9a59c, { roughness: 0.95 } );
	const domes = mat( 0xe8b818, { roughness: 0.6 } );

	const H = 6 * IN;
	const rampHalf = 5 * FT / 2;
	const rampLen = 6 * FT;
	const flare = 10 * H;
	const W = 15 * FT;
	const gutterW = 2 * FT;
	const zc = - 13 * FT / 2 + gutterW;
	const zb = 13 * FT / 2;

	// The walking surface as heights over a grid: the ramp rising from the gutter, the flares falling
	// to it at 1:10, the sidewalk at curb height everywhere else.
	const height = ( x, z ) => Math.min( H, H * Math.min( 1, Math.max( 0, ( z - zc ) / rampLen ) ) + Math.max( 0, Math.abs( x ) - rampHalf ) / 10 );
	const nx = 46;
	const nz = 40;
	const xs = Array.from( { length: nx + 1 }, ( _, i ) => - W / 2 + i * W / nx );
	const zs = Array.from( { length: nz + 1 }, ( _, i ) => zc + i * ( zb - zc ) / nz );
	const position = [];
	for ( let i = 0; i < nx; i ++ ) for ( let j = 0; j < nz; j ++ ) {

		const [ x0, x1, z0, z1 ] = [ xs[ i ], xs[ i + 1 ], zs[ j ], zs[ j + 1 ] ];
		const p = ( x, z ) => [ x, height( x, z ), z ];
		position.push( ...p( x0, z0 ), ...p( x0, z1 ), ...p( x1, z0 ), ...p( x1, z0 ), ...p( x0, z1 ), ...p( x1, z1 ) );

	}

	// The curb face along the front, down to the gutter, and the sides and back of the slab.
	for ( let i = 0; i < nx; i ++ ) {

		const [ x0, x1 ] = [ xs[ i ], xs[ i + 1 ] ];
		const [ h0, h1 ] = [ height( x0, zc ), height( x1, zc ) ];
		position.push( x0, 0, zc, x0, h0, zc, x1, 0, zc, x1, 0, zc, x0, h0, zc, x1, h1, zc );
		position.push( x0, 0, zb, x1, 0, zb, x0, H, zb, x0, H, zb, x1, 0, zb, x1, H, zb );

	}

	for ( const s of [ - 1, 1 ] ) {

		const x = s * W / 2;
		const [ a, b ] = s < 0 ? [ zb, zc ] : [ zc, zb ];
		position.push( x, 0, a, x, H, a, x, 0, b, x, 0, b, x, H, a, x, H, b );

	}

	const surface = new BufferGeometry();
	surface.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	surface.computeVertexNormals();
	parts.add( concrete, surface );

	// Scored joints across the sidewalk either side, and the gutter pan in front.
	for ( const s of [ - 1, 1 ] ) for ( const x of [ rampHalf + flare + 0.01, W / 2 - 0.9 ] ) parts.box( mat( 0x8f8b84, { roughness: 1 } ), [ 0.012, 0.004, zb - zc ], [ s * x, H, ( zb + zc ) / 2 ] );
	parts.box( gutter, [ W, 0.02, gutterW ], [ 0, 0, zc - gutterW / 2 ] );

	// The detectable warning: a 2 ft deep panel across the ramp's foot, laid on its slope, with
	// truncated domes at 2.35 in centres.
	const slope = Math.atan( H / rampLen );
	const depth = 2 * FT;
	const panel = new Matrix4().makeRotationX( - slope ).setPosition( 0, ( 0.05 + depth / 2 ) * Math.sin( slope ), zc + ( 0.05 + depth / 2 ) * Math.cos( slope ) );
	const pitch = 2.35 * IN;
	const cols = Math.floor( ( 2 * rampHalf - 0.1 ) / pitch );
	const rows = Math.floor( ( depth - 0.03 ) / pitch );
	const plateGeo = new PlaneGeometry( 2 * rampHalf - 0.06, depth ).rotateX( - Math.PI / 2 ).translate( 0, 0.004, 0 );
	parts.add( domes, plateGeo, panel );
	for ( let i = 0; i < cols; i ++ ) for ( let j = 0; j < rows; j ++ ) {

		const x = ( i - ( cols - 1 ) / 2 ) * pitch;
		const z = ( j - ( rows - 1 ) / 2 ) * pitch;
		const dome = parts.cylinder( domes, 0.0115, 0.005, [ 0, 0, 0 ], 8, 0.0055 );
		dome.translate( x, 0.004, z );
		dome.applyMatrix4( panel );

	}

	return parts.build();

}

// --- pedestrian signal pole ------------------------------------------------------------------------

// A 4 in aluminium pedestal pole 10 ft high on a breakaway base and a round concrete footing, with
// a 16 in pedestrian signal head on top facing the crossing (-Z): the hand and walking person on
// the left and the countdown on the right, under a visor; below it at 42 in a push button with its
// arrow sign and a locator tone speaker, turned to face along the crosswalk too.
function pedSignalPole() {

	const parts = new Parts();
	const alu = mat( 0xb9bcbf, { roughness: 0.45, metalness: 0.65 } );
	const housing = mat( 0x1f2a1f, { roughness: 0.6, metalness: 0.2 } );

	const h = 10 * FT;
	parts.cylinder( CONCRETE(), 0.3, 0.1, [ 0, 0, 0 ], 20 );
	parts.box( alu, [ 0.3, 0.25, 0.3 ], [ 0, 0.1, 0 ] );
	parts.cylinder( alu, 0.065, 0.12, [ 0, 0.35, 0 ], 16, 0.051 );
	parts.cylinder( alu, 0.051, h - 0.47, [ 0, 0.47, 0 ], 16 );
	parts.cylinder( alu, 0.06, 0.03, [ 0, h, 0 ], 16 );

	// The head: housing on a bracket at the top of the pole, the face and visor.
	const [ hw, hh, hd ] = [ 18 * IN, 16 * IN, 0.22 ];
	const hy = h - hh - 0.05;
	const hz = - 0.06 - hd / 2;
	parts.box( alu, [ 0.1, 0.12, 0.1 ], [ 0, hy + hh / 2 - 0.06, - 0.06 ] );
	parts.box( housing, [ hw, hh, hd ], [ 0, hy, hz ] );
	parts.box( housing, [ hw + 0.02, 0.012, 0.18 ], [ 0, hy + hh, hz - hd / 2 - 0.09 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( housing, [ 0.012, hh, 0.18 ], [ s * ( hw / 2 + 0.004 ), hy, hz - hd / 2 - 0.09 ] );
	sign( parts, 'pedestrian signal face', [ 384, 320 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#0c0c0c';
		ctx.fillRect( 0, 0, w, h );
		// The raised hand, lit orange, on the left.
		ctx.fillStyle = '#ff7a1a';
		const cx = w * 0.27;
		const cy = h * 0.55;
		ctx.fillRect( cx - 34, cy - 20, 68, 80 );
		for ( let i = 0; i < 4; i ++ ) ctx.fillRect( cx - 34 + i * 18, cy - 82, 14, 70 );
		ctx.save();
		ctx.translate( cx - 34, cy + 10 );
		ctx.rotate( - 0.7 );
		ctx.fillRect( - 40, - 8, 44, 16 );
		ctx.restore();
		// The walking person, unlit, faint.
		ctx.strokeStyle = '#3a3a36';
		ctx.lineWidth = 5;
		ctx.strokeRect( cx - 50, cy - 100, 100, 190 );
		// The countdown on the right.
		ctx.fillStyle = '#ff7a1a';
		ctx.font = 'bold 150px monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '12', w * 0.72, h * 0.52 );

	}, [ hw - 0.04, hh - 0.04 ], [ 0, hy + hh / 2, hz - hd / 2 - 0.004 ] );

	// The push button at 42 in, on the -X side of the pole, with its sign above and the speaker.
	const by = 42 * IN;
	parts.box( mat( 0xd8b030, { roughness: 0.5, metalness: 0.3 } ), [ 0.1, 0.16, 0.06 ], [ 0, by, - 0.08 ] );
	parts.cylinder( mat( 0x2b2d2f, { roughness: 0.4, metalness: 0.5 } ), 0.03, 0.02, [ 0, by + 0.08, - 0.11 ], 16 );
	parts.rod( mat( 0x2b2d2f, { roughness: 0.4, metalness: 0.5 } ), [ 0, by + 0.08, - 0.11 ], [ 0, by + 0.08, - 0.13 ], 0.025, 16 );
	sign( parts, 'push button sign', [ 192, 288 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.strokeStyle = '#111111';
		ctx.lineWidth = 8;
		ctx.strokeRect( 4, 4, w - 8, h - 8 );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 34px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'PUSH', w / 2, 52 );
		ctx.fillText( 'BUTTON', w / 2, 92 );
		ctx.fillText( 'FOR', w / 2, 132 );
		// A walking figure and an arrow.
		ctx.beginPath();
		ctx.arc( w * 0.35, 162, 12, 0, Math.PI * 2 );
		ctx.fill();
		ctx.fillRect( w * 0.35 - 7, 176, 14, 50 );
		ctx.fillRect( w * 0.35 - 20, 226, 10, 34 );
		ctx.fillRect( w * 0.35 + 8, 226, 10, 34 );
		ctx.beginPath();
		ctx.moveTo( w * 0.55, 200 );
		ctx.lineTo( w * 0.8, 200 );
		ctx.lineTo( w * 0.8, 186 );
		ctx.lineTo( w * 0.92, 210 );
		ctx.lineTo( w * 0.8, 234 );
		ctx.lineTo( w * 0.8, 220 );
		ctx.lineTo( w * 0.55, 220 );
		ctx.fill();

	}, [ 0.23, 0.3 ], [ 0, by + 0.38, - 0.06 ] );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.08, 0.1, 0.05 ], [ 0, by + 0.6, - 0.075 ] );

	return parts.build();

}

// --- parking pay station ---------------------------------------------------------------------------

// A multi-space pay station on the sidewalk, 6 ft high with its solar panel: a grey steel cabinet on
// a plinth bolted to a concrete pad, facing -Z with a colour screen, keypad, card reader and coin
// slot, a receipt slot and a PAY HERE sign; the solar panel on top tilted back, and a P sign on a
// post beside it.
function payStation() {

	const parts = new Parts();
	const cabinet = mat( 0x4c5258, { roughness: 0.45, metalness: 0.5 } );
	const face = mat( 0x30353a, { roughness: 0.5, metalness: 0.4 } );
	const grey = mat( 0x55595c, { roughness: 0.6, metalness: 0.3 } );
	const cell = mat( 0x1a2a4a, { roughness: 0.25, metalness: 0.5 } );

	parts.box( CONCRETE(), [ 0.8, 0.1, 0.7 ], [ 0, 0, 0 ] );
	parts.box( cabinet, [ 0.36, 0.55, 0.28 ], [ 0, 0.1, 0 ] );
	const [ w, d ] = [ 0.48, 0.38 ];
	const y0 = 0.65;
	const y1 = 1.68;
	parts.box( cabinet, [ w, y1 - y0, d ], [ 0, y0, 0 ] );
	parts.block( cabinet, [ w + 0.02, 0.03, d + 0.06 ], [ 0, y1 + 0.01, - 0.01 ], [ - 0.1, 0, 0 ] );
	const fz = - d / 2 - 0.006;
	parts.box( face, [ w - 0.06, 0.8, 0.012 ], [ 0, y0 + 0.15, fz ] );
	// Screen, keypad, card reader, coin slot, receipt slot.
	parts.box( mat( 0x3a6a8a, { roughness: 0.2, emissive: 0x0a1a28 } ), [ 0.24, 0.16, 0.006 ], [ 0, y0 + 0.7, fz - 0.008 ] );
	for ( let i = 0; i < 4; i ++ ) for ( let j = 0; j < 3; j ++ ) parts.box( mat( 0xd8dad6, { roughness: 0.4 } ), [ 0.03, 0.025, 0.012 ], [ - 0.12 + j * 0.04, y0 + 0.58 - i * 0.035, fz - 0.01 ] );
	parts.box( BLACK(), [ 0.09, 0.05, 0.03 ], [ 0.12, y0 + 0.5, fz - 0.015 ] );
	parts.box( mat( 0xc9ccce, { roughness: 0.3, metalness: 0.8 } ), [ 0.05, 0.012, 0.01 ], [ 0.12, y0 + 0.6, fz - 0.01 ] );
	parts.box( BLACK(), [ 0.12, 0.012, 0.01 ], [ 0, y0 + 0.3, fz - 0.01 ] );
	sign( parts, 'pay station sign', [ 256, 96 ], lettering( [ [ 'PAY HERE', 52 ], [ 'CARD · COIN · APP', 24 ] ], { bg: '#1d4f91', fg: '#ffffff' } ),
		[ 0.4, 0.15 ], [ 0, y1 - 0.17, fz - 0.002 ] );

	// The solar panel on a short frame, tilted back.
	parts.box( grey, [ 0.04, 0.12, 0.04 ], [ 0, y1 + 0.02, 0.08 ] );
	parts.block( grey, [ 0.55, 0.025, 0.42 ], [ 0, y1 + 0.18, 0.02 ], [ - 0.4, 0, 0 ] );
	parts.block( cell, [ 0.51, 0.005, 0.38 ], [ 0, y1 + 0.195, 0.02 ], [ - 0.4, 0, 0 ] );

	// The P sign on its post to the right.
	const px = 0.75;
	parts.cylinder( GALVANISED(), 0.025, 2.4, [ px, 0, 0.1 ], 10 );
	sign( parts, 'pay station p sign', [ 192, 288 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#1d4f91';
		ctx.fillRect( 8, 8, w - 16, h - 16 );
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 170px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'P', w / 2, h * 0.42 );
		ctx.font = 'bold 30px sans-serif';
		ctx.fillText( 'PAY AT', w / 2, h * 0.78 );
		ctx.fillText( 'STATION', w / 2, h * 0.9 );

	}, [ 0.3, 0.45 ], [ px, 2.15, 0.07 ] );

	return parts.build();

}

// --- abrasive blast pot ----------------------------------------------------------------------------

// A portable 6 ft³ blast machine (about 600 lb of abrasive): a red pressure vessel 24 in across
// with a dished top, the screen and pop-up valve on top and a conical bottom down to the metering
// valve, on two wheels with a push handle; the air inlet, moisture separator and the deadman's
// remote valves, the blast hose coiled on the ground in front (-Z) with its nozzle, and a pallet of
// 50 lb abrasive bags beside it.
function blastPot() {

	const parts = new Parts();
	const red = mat( 0xb8261e, { roughness: 0.5, metalness: 0.25 } );
	const hose = mat( 0x1a1a1a, { roughness: 0.8 } );
	const bag = mat( 0xd8cfb4, { roughness: 0.9 } );
	const timber = mat( 0x9c7a4c, { roughness: 0.9 } );
	const brass = mat( 0xc9a227, { roughness: 0.4, metalness: 0.7 } );

	const r = 12 * IN;
	const cone = 0.32;
	const base = 0.25;
	const shell = 0.75;
	// The vessel: conical bottom, shell, dished head; the wheels and axle, and the handle.
	parts.cylinder( red, 0.06, cone, [ 0, base, 0 ], 24, r );
	parts.cylinder( red, r, shell, [ 0, base + cone, 0 ], 24 );
	parts.sphere( red, r, [ 0, base + cone + shell, 0 ], [ 24, 8 ], [ 1, 0.35, 1 ] );
	parts.cylinder( STEEL(), 0.12, 0.06, [ 0, base + cone + shell + r * 0.33, 0 ], 18 );
	parts.box( STEEL(), [ 0.28, 0.01, 0.28 ], [ 0, base + cone + shell + r * 0.33 + 0.06, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( RUBBER(), [ s * ( r + 0.04 ), 0.2, 0.18 ], [ s * ( r + 0.12 ), 0.2, 0.18 ], 0.2, 20 );
		parts.rod( mat( 0x9a9ea2, { roughness: 0.4, metalness: 0.6 } ), [ s * ( r + 0.12 ), 0.2, 0.18 ], [ s * ( r + 0.125 ), 0.2, 0.18 ], 0.1, 14 );
		parts.rod( red, [ s * r * 0.8, 0.2, 0.18 ], [ s * r * 0.8, base + cone + 0.1, 0.05 ], 0.02, 8 );
		parts.rod( red, [ s * r * 0.8, base + cone + shell * 0.7, r * 0.6 ], [ s * r * 0.8, base + cone + shell + 0.35, r + 0.25 ], 0.018, 8 );
		parts.rod( red, [ s * r * 0.6, 0.05, - 0.2 ], [ s * r * 0.4, base + 0.1, - 0.05 ], 0.02, 8 );

	}

	parts.rod( STEEL(), [ - r - 0.05, 0.2, 0.18 ], [ r + 0.05, 0.2, 0.18 ], 0.02, 8 );
	parts.rod( RUBBER(), [ - r * 0.8, base + cone + shell + 0.35, r + 0.25 ], [ r * 0.8, base + cone + shell + 0.35, r + 0.25 ], 0.025, 8 );
	parts.box( red, [ 0.35, 0.03, 0.15 ], [ 0, 0, - 0.2 ] );

	// The metering valve and piping at the foot, the air inlet and moisture separator, the gauge.
	parts.box( brass, [ 0.12, 0.12, 0.12 ], [ 0, base - 0.12, 0 ] );
	parts.rod( STEEL(), [ 0.3, base - 0.06, 0 ], [ - 0.2, base - 0.06, 0 ], 0.025, 10 );
	parts.rod( STEEL(), [ 0.3, base - 0.06, 0 ], [ 0.3, base + cone + shell + 0.05, 0 ], 0.025, 10 );
	parts.cylinder( mat( 0x5d6266, { roughness: 0.45, metalness: 0.5 } ), 0.06, 0.22, [ 0.3, base + cone + 0.15, 0 ], 14 );
	parts.rod( mat( 0xf2f2ee, { roughness: 0.3 } ), [ 0.3, base + cone + 0.55, - 0.03 ], [ 0.3, base + cone + 0.55, - 0.06 ], 0.04, 16 );
	parts.box( BLACK(), [ 0.08, 0.06, 0.06 ], [ 0.3, base + cone + shell + 0.05, 0 ] );

	// The blast hose from the metering valve coiled on the ground in front, the nozzle and the
	// deadman's handle; the air supply hose off to the right.
	parts.rod( hose, [ - 0.2, base - 0.06, 0 ], [ - 0.35, 0.03, - 0.35 ], 0.025, 8 );
	const coil = [];
	for ( let i = 0; i <= 48; i ++ ) {

		const a = i / 16 * Math.PI * 2;
		const rr = 0.42 + 0.04 * Math.floor( i / 16 );
		coil.push( [ Math.cos( a ) * rr - 0.35 + 0.42, 0.03 + 0.05 * Math.floor( i / 16 ), - 0.9 + Math.sin( a ) * rr ] );

	}

	parts.path( hose, coil, 0.025, 8, false );
	parts.rod( mat( 0x2b2d2f, { roughness: 0.5, metalness: 0.5 } ), [ 0.6, 0.18, - 0.9 ], [ 0.95, 0.18, - 0.9 ], 0.03, 12 );
	parts.box( mat( 0xd02a1e, { roughness: 0.5 } ), [ 0.1, 0.04, 0.05 ], [ 0.66, 0.21, - 0.9 ] );
	parts.path( mat( 0x2f3a5a, { roughness: 0.7 } ), [ [ 0.3, base - 0.06, 0.03 ], [ 0.6, 0.03, 0.2 ], [ 1.0, 0.03, 0.6 ], [ 1.5, 0.03, 0.7 ] ], 0.022, 8, false );

	// A pallet of 50 lb abrasive bags to the left, 4 layers of 5.
	const [ bx, bz ] = [ - 1.35, 0.1 ];
	parts.box( timber, [ 1.2, 0.14, 1.0 ], [ bx, 0, bz ] );
	for ( let layer = 0; layer < 4; layer ++ ) for ( let i = 0; i < 5; i ++ ) {

		const turn = layer % 2;
		const [ sx, sz ] = turn ? [ 1.12, 0.19 ] : [ 0.22, 0.92 ];
		const x = turn ? bx : bx - 0.46 + i * 0.23;
		const z = turn ? bz - 0.4 + i * 0.2 : bz;
		parts.box( bag, [ sx, 0.11, sz ], [ x, 0.14 + layer * 0.115, z ] );

	}

	return parts.build();

}
