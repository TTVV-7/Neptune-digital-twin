import { ExtrudeGeometry, Matrix4, PlaneGeometry, Shape } from 'three';
import { BLACK, drawn, FT, GALVANISED, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { RAIL_X } from './site-extras.js';

// Pieces the library was missing, built in code at real North American sizes (no brands): a
// wheelchair-accessible portable toilet, a forward-tipping site dumper, a precast septic tank, a
// guard rail round an open manhole and a diamond core drill on its stand for a building or civil
// site; a ballast hopper car and a signal instrument house for a rail job. Like the other built-in
// pieces each stands on y = 0 with its front facing -Z (+X is its right). The hopper car's wheels
// sit on the rails of a track panel placed at the same heading.

const _m = new Matrix4();

export const WELFARE_CIVIL_RAIL_ITEMS = [
	{ id: 'porta-potty-ada', name: 'Portable toilet, wheelchair accessible (ADA, 7.5 × 7.5 ft, ground-level floor)', category: 'Site services',
		keywords: 'portable toilet ada accessible wheelchair handicap porta potty porta-potty portaloo chemical toilet restroom washroom welfare ground level low threshold',
		build: accessibleToilet },
	{ id: 'site-dumper-6t', name: 'Site dumper, forward tipping (6 t, 3.3 m³ skip, 4WD articulated, ROPS)', category: 'Heavy equipment',
		keywords: 'site dumper forward tipping dumper front tip dumper 6 tonne 6t skip dumper articulated dumper wheeled dumper muck truck carrier 4wd rops',
		build: siteDumper },
	{ id: 'septic-tank-precast-1000', name: 'Precast concrete septic tank, 2-compartment (1,000 gal, 8.5 × 5 ft, ~4 t) with risers', category: 'Utilities',
		keywords: 'septic tank precast concrete tank 1000 gallon two compartment holding tank sewage onsite wastewater risers lids inlet outlet baffle effluent',
		build: septicTank },
	{ id: 'manhole-guard-rail', name: 'Manhole guard rail, 4-sided folding (42 in square, 42 in high) round an open 24 in manhole', category: 'Barriers & fencing',
		keywords: 'manhole guard rail manhole barrier open manhole guard confined space entry guard hole guard folding barrier utility access sewer manhole safety rail',
		build: manholeGuard },
	{ id: 'core-drill-rig', name: 'Diamond core drill on rig stand (6 in bit, 40 in column, water feed)', category: 'Concrete & batching',
		keywords: 'core drill coring rig diamond core drill concrete coring core bit drill stand anchor base water swivel penetration hole cutting',
		build: coreDrill },
	{ id: 'ballast-hopper-car', name: 'Ballast hopper car, 2-bay open top loaded with ballast (40 ft, side discharge doors, ~70 t of ballast)', category: 'Rail',
		keywords: 'ballast hopper car ballast car open top hopper railcar rail car wagon work train ballast train dump doors discharge gates trucks bogies',
		build: ballastHopper },
	{ id: 'signal-instrument-house', name: 'Signal instrument house / relay bungalow (8 × 12 ft, on piers, platform and steps)', category: 'Rail',
		keywords: 'signal bungalow relay house instrument house signal hut equipment shelter case wayside hut signals and communications crossing house rail',
		build: signalHouse },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const DARK = () => mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );

// A flat plate `width` across x and `thick` deep, from a to b in the z-y plane ([z, y] each), at x.
function plate( parts, material, a, b, width, thick, x = 0 ) {

	const dz = b[ 0 ] - a[ 0 ];
	const dy = b[ 1 ] - a[ 1 ];
	const length = Math.hypot( dz, dy );
	parts.block( material, [ width, thick, length ], [ x, ( a[ 1 ] + b[ 1 ] ) / 2, ( a[ 0 ] + b[ 0 ] ) / 2 ], [ Math.atan2( - dy, dz ), 0, 0 ] );

}

// A wheel of radius r and tyre width w turning about x, centred on [x, y, z], its rim on the `side` (±1) face.
function wheel( parts, [ x, y, z ], r, w, side ) {

	parts.rod( RUBBER(), [ x - w / 2, y, z ], [ x + w / 2, y, z ], r, 24 );
	for ( let i = 0; i < 16; i ++ ) {

		// Tread lugs across the tyre.
		const a = i / 16 * Math.PI * 2;
		parts.block( RUBBER(), [ w * 0.9, 0.035, 0.07 ], [ x, y + Math.cos( a ) * r, z + Math.sin( a ) * r ], [ a, 0, 0 ] );

	}

	parts.rod( YELLOW(), [ x + side * ( w / 2 - 0.02 ), y, z ], [ x + side * ( w / 2 + 0.005 ), y, z ], r * 0.55, 18 );
	parts.rod( DARK(), [ x + side * ( w / 2 ), y, z ], [ x + side * ( w / 2 + 0.03 ), y, z ], r * 0.18, 10 );

}

// --- wheelchair-accessible portable toilet --------------------------------------------------------

// A polyethylene accessible unit about 7.5 ft square and 7.6 ft high, its floor a few inches off the
// ground with a short ramp to a 36 in wide door in its front (-Z). Ribbed walls, a translucent
// white roof with a vent stack at the back corner, the wheelchair symbol on the door, a vacant /
// occupied latch and a pull handle, and grab bars seen through the vent screens.
function accessibleToilet() {

	const parts = new Parts();
	const shell = mat( 0x3f78b5, { roughness: 0.6 } );
	const base = mat( 0x2e3a46, { roughness: 0.7 } );
	const roof = mat( 0xe9ede8, { roughness: 0.45, transparent: true, opacity: 0.92 } );
	const screen = mat( 0x1d2730, { roughness: 0.8 } );

	const side = 7.5 * FT;
	const half = side / 2;
	const floor = 0.11;
	const wall = 2.1;
	const t = 0.035;

	// The base tray (skid feet under it) and the four walls with vertical ribs.
	for ( const x of [ - half + 0.25, half - 0.25 ] ) parts.box( base, [ 0.16, 0.05, side - 0.1 ], [ x, 0, 0 ] );
	parts.box( base, [ side, floor - 0.05, side ], [ 0, 0.05, 0 ] );
	const door = 38 * IN;
	const doorX = - 0.25;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( shell, [ t, wall, side ], [ s * ( half - t / 2 ), floor, 0 ] );
		parts.box( shell, [ side, wall, t ], [ 0, floor, s * ( half - t / 2 ) ] );

	}

	for ( let i = 0; i < 7; i ++ ) {

		const f = - half + 0.2 + i * ( side - 0.4 ) / 6;
		for ( const s of [ - 1, 1 ] ) parts.box( shell, [ 0.05, wall - 0.25, 0.06 ], [ s * ( half + 0.02 ), floor + 0.1, f ] );
		parts.box( shell, [ 0.06, wall - 0.25, 0.05 ], [ f, floor + 0.1, half + 0.02 ] );
		// Front ribs only either side of the door.
		if ( Math.abs( f - doorX ) > door / 2 + 0.08 ) parts.box( shell, [ 0.06, wall - 0.25, 0.05 ], [ f, floor + 0.1, - half - 0.02 ] );

	}

	// A band round the top, the roof (a low pyramid) and the vent stack.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( shell, [ 0.06, 0.12, side + 0.12 ], [ s * ( half + 0.03 ), floor + wall - 0.12, 0 ] );
		parts.box( shell, [ side + 0.12, 0.12, 0.06 ], [ 0, floor + wall - 0.12, s * ( half + 0.03 ) ] );

	}

	parts.box( roof, [ side + 0.1, 0.04, side + 0.1 ], [ 0, floor + wall, 0 ] );
	parts.add( roof, new ExtrudeGeometry( new Shape( [ [ - half - 0.05, 0 ], [ half + 0.05, 0 ], [ 0, 0.22 ] ].map( ( [ x, y ] ) => ( { x, y } ) ) ), { depth: side + 0.1, bevelEnabled: false } ),
		_m.makeTranslation( 0, floor + wall + 0.04, - half - 0.05 ) );
	parts.cylinder( BLACK(), 0.05, 0.75, [ half - 0.35, floor + wall - 0.2, half - 0.3 ], 12 );
	parts.cylinder( BLACK(), 0.075, 0.08, [ half - 0.35, floor + wall + 0.55, half - 0.3 ], 12 );

	// Vent screens high on the sides.
	for ( const s of [ - 1, 1 ] ) parts.box( screen, [ 0.01, 0.2, 0.9 ], [ s * ( half + 0.051 ), floor + wall - 0.5, 0 ] );

	// The door: a panel just proud of the front wall, its frame, hinges, handle and latch.
	const doorH = 1.98;
	const front = - half - 0.02;
	parts.box( shell, [ door + 0.12, doorH + 0.08, 0.04 ], [ doorX, floor - 0.01, front ] );
	parts.box( mat( 0x356aa3, { roughness: 0.55 } ), [ door, doorH, 0.05 ], [ doorX, floor, front - 0.02 ] );
	for ( const y of [ 0.3, 1.0, 1.7 ] ) parts.box( STEEL(), [ 0.04, 0.12, 0.03 ], [ doorX + door / 2 - 0.02, floor + y, front - 0.05 ] );
	parts.rod( STEEL(), [ doorX - door / 2 + 0.1, floor + 0.85, front - 0.08 ], [ doorX - door / 2 + 0.1, floor + 1.15, front - 0.08 ], 0.015, 8 );
	for ( const y of [ 0.85, 1.15 ] ) parts.rod( STEEL(), [ doorX - door / 2 + 0.1, floor + y, front - 0.045 ], [ doorX - door / 2 + 0.1, floor + y, front - 0.08 ], 0.012, 6 );
	const sign = drawn( 'accessible toilet door sign', [ 256, 384 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#1f4f9a';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#ffffff';
		ctx.strokeStyle = '#ffffff';
		ctx.lineCap = 'round';
		// The international symbol of access: head, seated body and wheel.
		ctx.beginPath(); ctx.arc( 118, 62, 20, 0, Math.PI * 2 ); ctx.fill();
		ctx.lineWidth = 22;
		ctx.beginPath(); ctx.moveTo( 112, 100 ); ctx.lineTo( 112, 175 ); ctx.lineTo( 170, 175 ); ctx.lineTo( 196, 236 ); ctx.stroke();
		ctx.beginPath(); ctx.moveTo( 112, 128 ); ctx.lineTo( 160, 128 ); ctx.stroke();
		ctx.lineWidth = 16;
		ctx.beginPath(); ctx.arc( 118, 196, 52, Math.PI * 0.55, Math.PI * 2.2 ); ctx.stroke();
		ctx.font = 'bold 40px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'ACCESSIBLE', w / 2, 310 );
		ctx.font = 'bold 30px sans-serif';
		ctx.fillText( 'RESTROOM', w / 2, 352 );

	} );
	parts.add( sign, new PlaneGeometry( 0.3, 0.45 ), _m.makeRotationY( Math.PI ).setPosition( doorX, floor + 1.45, front - 0.046 ) );
	const latch = drawn( 'toilet vacant latch', [ 128, 48 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#e8e8e2';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#1d8a32';
		ctx.fillRect( 4, 4, w - 8, h - 8 );
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 26px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'VACANT', w / 2, h / 2 + 1 );

	} );
	parts.add( latch, new PlaneGeometry( 0.12, 0.045 ), _m.makeRotationY( Math.PI ).setPosition( doorX - door / 2 + 0.24, floor + 1.05, front - 0.046 ) );

	// The threshold ramp in front of the door.
	parts.prism( base, [ [ front - 0.04, 0 ], [ front - 0.04, floor ], [ front - 0.4, 0 ] ], door + 0.1, doorX );

	return parts.build();

}

// --- forward-tipping site dumper -----------------------------------------------------------------

// A 6 t articulated site dumper about 4.3 m long: the skip (3.3 m³ struck) over the front axle,
// tipping forward (-Z) on rams, the operator's seat, steering wheel and a ROPS hoop behind it, and
// the engine under a bonnet over the rear axle. Four 405/70-20 tyres (1.07 m) on 1.9 m centres
// across, the axles 1.95 m apart; a pivot in the middle joins the two frames.
function siteDumper() {

	const parts = new Parts();
	const paint = YELLOW();
	const frame = DARK();
	const inside = mat( 0x6b5c48, { roughness: 0.9, metalness: 0.15 } );
	const seat = mat( 0x1b1c1d, { roughness: 0.8 } );

	const r = 0.535;
	const tyre = 0.4;
	const track = 1.9;
	const [ zFront, zRear ] = [ - 0.85, 1.1 ];
	for ( const z of [ zFront, zRear ] ) {

		for ( const s of [ - 1, 1 ] ) wheel( parts, [ s * track / 2, r, z ], r, tyre, s );
		parts.box( frame, [ track - tyre - 0.05, 0.18, 0.2 ], [ 0, r - 0.09, z ] );
		parts.cylinder( frame, 0.12, 0.25, [ 0, r - 0.12, z ], 12 );

	}

	// The two frames and the articulation joint.
	parts.box( frame, [ 0.9, 0.3, 1.9 ], [ 0, r - 0.05, - 0.95 ] );
	parts.box( frame, [ 0.9, 0.3, 1.6 ], [ 0, r - 0.05, 1.05 ] );
	parts.cylinder( STEEL(), 0.09, 0.42, [ 0, r - 0.1, 0.02 ], 12 );

	// The skip: floor, a sloped front, a back wall and sides cut to the profile, then a rim.
	const width = 2.1;
	const [ fz, fy, rim ] = [ - 1.55, 1.2, 2.0 ];
	const profile = [ [ - 0.55, fy + 0.1 ], [ - 0.55, rim ], [ - 2.35, rim ], [ fz, fy ], [ - 0.75, fy ] ];
	const t = 0.012;
	for ( const s of [ - 1, 1 ] ) parts.prism( paint, profile, t, s * ( width / 2 - t / 2 ) );
	plate( parts, paint, [ - 0.75, fy ], [ fz, fy ], width, t );
	plate( parts, paint, [ fz, fy ], [ - 2.35, rim ], width, t );
	plate( parts, paint, [ - 0.55, rim ], [ - 0.55, fy + 0.1 ], width, t );
	plate( parts, paint, [ - 0.55, fy + 0.1 ], [ - 0.75, fy ], width, t );
	plate( parts, inside, [ - 0.75, fy + 0.014 ], [ fz + 0.01, fy + 0.014 ], width - 0.04, 0.003 );
	plate( parts, inside, [ fz + 0.012, fy + 0.012 ], [ - 2.32, rim - 0.02 ], width - 0.04, 0.003 );
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( paint, [ s * width / 2, rim, - 2.35 ], [ s * width / 2, rim, - 0.55 ], 0.04, 8 );
		// Stiffening ribs on the sides, from the floor (or the sloped front) to the rim.
		for ( const z of [ - 1.0, - 1.45, - 1.9 ] ) {

			const foot = z < fz ? fy + ( fz - z ) * ( rim - fy ) / ( fz + 2.35 ) : fy;
			parts.box( paint, [ 0.05, rim - foot - 0.06, 0.06 ], [ s * ( width / 2 + 0.025 ), foot, z ] );

		}

	}

	parts.rod( paint, [ - width / 2, rim, - 2.35 ], [ width / 2, rim, - 2.35 ], 0.045, 8 );
	parts.rod( paint, [ - width / 2, rim, - 0.55 ], [ width / 2, rim, - 0.55 ], 0.04, 8 );
	// The skip's hinge brackets at the front of the frame and its two tipping rams.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.12, fy - r - 0.1, 0.2 ], [ s * 0.35, r + 0.1, - 1.65 ] );
		parts.rod( STEEL(), [ s * 0.3, r + 0.15, - 0.35 ], [ s * 0.3, fy + 0.02, - 1.0 ], 0.05, 10 );
		parts.rod( frame, [ s * 0.3, r + 0.15, - 0.35 ], [ s * 0.3, r + 0.33, - 0.55 ], 0.07, 10 );

	}

	// Mudguards over all four wheels.
	for ( const z of [ zFront, zRear ] ) for ( const s of [ - 1, 1 ] ) {

		const x = s * track / 2;
		const arc = [];
		for ( let i = 0; i <= 6; i ++ ) {

			const a = Math.PI * ( 0.15 + 0.7 * i / 6 );
			arc.push( [ x, r + Math.sin( a ) * ( r + 0.06 ), z + Math.cos( a ) * ( r + 0.06 ) ] );

		}

		if ( z === zFront ) continue; // The skip covers the front pair.
		for ( let i = 1; i < arc.length; i ++ ) {

			const [ a, b ] = [ arc[ i - 1 ], arc[ i ] ];
			parts.block( paint, [ tyre + 0.06, 0.012, Math.hypot( b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ) + 0.01 ], [ x, ( a[ 1 ] + b[ 1 ] ) / 2, ( a[ 2 ] + b[ 2 ] ) / 2 ], [ Math.atan2( - ( b[ 1 ] - a[ 1 ] ), b[ 2 ] - a[ 2 ] ), 0, 0 ] );

		}

	}

	// The operator's deck, seat and steering column, the ROPS hoop and the bonnet.
	parts.box( paint, [ 1.4, 0.06, 0.95 ], [ 0, 0.98, - 0.05 ] );
	parts.box( frame, [ 0.08, 0.38, 0.6 ], [ 0, 0.6, - 0.05 ] );
	parts.box( seat, [ 0.5, 0.1, 0.48 ], [ 0, 1.38, 0.18 ] );
	parts.block( seat, [ 0.5, 0.55, 0.1 ], [ 0, 1.72, 0.44 ], [ - 0.15, 0, 0 ] );
	parts.box( frame, [ 0.3, 0.34, 0.3 ], [ 0, 1.04, 0.18 ] );
	parts.rod( frame, [ 0, 1.04, - 0.42 ], [ 0, 1.62, - 0.26 ], 0.04, 8 );
	for ( let k = 0; k < 12; k ++ ) {

		const a = k / 12 * Math.PI * 2;
		const b = ( k + 1 ) / 12 * Math.PI * 2;
		const c = [ 0, 1.65, - 0.25 ];
		const ring = q => [ c[ 0 ] + Math.cos( q ) * 0.2, c[ 1 ] + Math.sin( q ) * 0.2 * 0.3, c[ 2 ] - Math.sin( q ) * 0.2 * 0.95 ];
		parts.rod( seat, ring( a ), ring( b ), 0.016, 6 );

	}

	parts.box( paint, [ 1.5, 0.75, 1.3 ], [ 0, 1.0, 1.3 ] );
	parts.box( BLACK(), [ 1.2, 0.3, 0.012 ], [ 0, 1.3, 1.955 ] );
	parts.cylinder( BLACK(), 0.045, 0.6, [ 0.55, 1.6, 1.6 ], 10 );
	const rops = 2.85;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( paint, [ 0.1, rops - 1.0, 0.1 ], [ s * 0.62, 1.0, 0.58 ] );
		parts.box( paint, [ 0.22, 0.05, 0.22 ], [ s * 0.62, 1.0, 0.58 ] );

	}

	parts.box( paint, [ 1.34, 0.1, 0.1 ], [ 0, rops - 0.1, 0.58 ] );
	parts.box( mat( 0xf07a12, { roughness: 0.4, emissive: 0x803000 } ), [ 0.12, 0.1, 0.12 ], [ 0.5, rops, 0.58 ] );
	// Steps up to the deck either side.
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.25, 0.04, 0.3 ], [ s * 0.55, 0.55, 0.3 ] );

	return parts.build();

}

// --- precast septic tank -------------------------------------------------------------------------

// A two-compartment 1,000 gal precast tank as delivered and set beside its hole: 8.5 × 5 ft
// outside and 5 ft high, the lid slab's joint round it, a 24 in plastic riser with a green lid over
// each compartment, lifting loops, and 4 in PVC stubs at the inlet (the -Z end, 3 in higher) and
// the outlet.
function septicTank() {

	const parts = new Parts();
	const concrete = CONCRETE();
	const joint = mat( 0x7e7a72, { roughness: 1 } );
	const riser = mat( 0x2f3235, { roughness: 0.7 } );
	const lid = mat( 0x2f6b34, { roughness: 0.6 } );
	const pvc = mat( 0xf2f2ee, { roughness: 0.5 } );

	const [ length, width, height ] = [ 8.5 * FT, 5 * FT, 5 * FT ];
	const top = 0.18;
	parts.box( concrete, [ width, height - top - 0.02, length ], [ 0, 0, 0 ] );
	parts.box( joint, [ width + 0.004, 0.02, length + 0.004 ], [ 0, height - top - 0.02, 0 ] );
	parts.box( concrete, [ width, top, length ], [ 0, height - top, 0 ] );
	// Chamfered bottom edge, a little proud: a plinth band.
	parts.box( concrete, [ width + 0.03, 0.08, length + 0.03 ], [ 0, 0, 0 ] );

	// The risers and lids, with the inspection port of the baffle wall between them.
	for ( const z of [ - length * 0.28, length * 0.3 ] ) {

		parts.cylinder( riser, 0.31, 0.2, [ 0, height, z ], 28 );
		for ( let i = 0; i < 6; i ++ ) parts.cylinder( riser, 0.325, 0.025, [ 0, height + 0.02 + i * 0.03, z ], 28 );
		parts.cylinder( lid, 0.33, 0.035, [ 0, height + 0.2, z ], 28 );
		for ( let i = 0; i < 4; i ++ ) parts.cylinder( STEEL(), 0.012, 0.012, [ Math.cos( i * Math.PI / 2 ) * 0.28, height + 0.235, z + Math.sin( i * Math.PI / 2 ) * 0.28 ], 6 );

	}

	parts.cylinder( pvc, 0.06, 0.12, [ 0, height, length * 0.02 ], 14 );
	parts.cylinder( mat( 0x333333, { roughness: 0.6 } ), 0.065, 0.02, [ 0, height + 0.12, length * 0.02 ], 14 );

	// Lifting loops at the corners of the lid.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

		const [ x, z ] = [ sx * ( width / 2 - 0.25 ), sz * ( length / 2 - 0.35 ) ];
		const pts = [];
		for ( let i = 0; i <= 8; i ++ ) pts.push( [ x + Math.cos( Math.PI * i / 8 ) * 0.07, height + Math.sin( Math.PI * i / 8 ) * 0.09, z ] );
		parts.path( STEEL(), pts, 0.01, 6, false );

	}

	// Inlet and outlet stubs with couplings.
	for ( const [ s, y ] of [ [ - 1, height - 0.42 ], [ 1, height - 0.5 ] ] ) {

		parts.rod( pvc, [ 0, y, s * ( length / 2 - 0.02 ) ], [ 0, y, s * ( length / 2 + 0.3 ) ], 0.057, 16 );
		parts.rod( pvc, [ 0, y, s * ( length / 2 + 0.2 ) ], [ 0, y, s * ( length / 2 + 0.32 ) ], 0.066, 16 );
		parts.rod( mat( 0x3a3a3a, { roughness: 0.8 } ), [ 0, y, s * ( length / 2 ) ], [ 0, y, s * ( length / 2 + 0.03 ) ], 0.085, 16 );

	}

	// Its capacity cast in on the side.
	const mark = drawn( 'septic tank mark', [ 256, 96 ], ( ctx, w, h ) => {

		ctx.clearRect( 0, 0, w, h );
		ctx.fillStyle = '#5d5a54';
		ctx.font = 'bold 40px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '1000 GAL', w / 2, h * 0.35 );
		ctx.font = 'bold 26px sans-serif';
		ctx.fillText( '2 COMP', w / 2, h * 0.78 );

	} );
	for ( const s of [ - 1, 1 ] ) parts.add( mark, new PlaneGeometry( 0.6, 0.225 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( width / 2 + 0.003 ), height * 0.6, 0 ) );

	return parts.build();

}

// --- manhole guard rail ---------------------------------------------------------------------------

// A yellow folding steel guard round an open 24 in manhole: four 42 in sides of top and mid rails
// on corner posts with foot plates, a red and white kick band low on each side, the front side's
// chain across its opening. The cast iron frame is in the middle with the hole dark, and the lid
// lies on the road beside it.
function manholeGuard() {

	const parts = new Parts();
	const paint = YELLOW();
	const iron = mat( 0x3b3632, { roughness: 0.7, metalness: 0.5 } );
	const hole = mat( 0x08090a, { roughness: 1 } );

	// The frame, the hole and the cover off to the right.
	parts.cylinder( iron, 0.42, 0.04, [ 0, 0, 0 ], 32 );
	parts.cylinder( hole, 0.31, 0.042, [ 0, 0, 0 ], 32 );
	parts.cylinder( iron, 0.31, 0.04, [ 0.95, 0, 0.25 ], 32 );
	for ( let i = - 3; i <= 3; i ++ ) parts.box( mat( 0x2c2824, { roughness: 0.8, metalness: 0.4 } ), [ 0.5 * Math.sqrt( 1 - ( i / 4 ) ** 2 ), 0.006, 0.025 ], [ 0.95, 0.04, 0.25 + i * 0.07 ] );

	const side = 42 * IN;
	const half = side / 2;
	const top = 42 * IN;
	const tube = 0.021;
	const band = drawn( 'manhole guard band', [ 512, 64 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#d42020';
		for ( let x = - h; x < w + h; x += 64 ) {

			ctx.beginPath(); ctx.moveTo( x, h ); ctx.lineTo( x + 32, h ); ctx.lineTo( x + 32 + h, 0 ); ctx.lineTo( x + h, 0 ); ctx.fill();

		}

	} );
	const corners = [ [ - half, - half ], [ half, - half ], [ half, half ], [ - half, half ] ];
	for ( const [ x, z ] of corners ) {

		parts.box( paint, [ 0.12, 0.008, 0.12 ], [ x, 0, z ] );
		parts.rod( paint, [ x, 0, z ], [ x, top, z ], tube + 0.004, 10 );
		parts.sphere( paint, tube + 0.006, [ x, top, z ], [ 10, 6 ] );

	}

	for ( let i = 0; i < 4; i ++ ) {

		const [ ax, az ] = corners[ i ];
		const [ bx, bz ] = corners[ ( i + 1 ) % 4 ];
		const front = i === 0;
		for ( const y of front ? [] : [ top - 0.02, top * 0.55 ] ) parts.rod( paint, [ ax, y, az ], [ bx, y, bz ], tube, 8 );
		if ( front ) {

			// The open side: a chain sagging between the posts at mid height and hooks at the top.
			const pts = [];
			for ( let k = 0; k <= 10; k ++ ) pts.push( [ ax + ( bx - ax ) * k / 10, top * 0.6 - 0.12 * Math.sin( Math.PI * k / 10 ), az ] );
			parts.path( mat( 0xd42020, { roughness: 0.5 } ), pts, 0.008, 6, false );
			continue;

		}

		// The kick band: a panel between the posts low down, facing out.
		const [ mx, mz ] = [ ( ax + bx ) / 2, ( az + bz ) / 2 ];
		const yaw = Math.atan2( mx, mz );
		parts.add( band, new PlaneGeometry( side - 0.06, 0.15 ), _m.makeRotationY( yaw ).setPosition( mx * 1.0 + Math.sign( mx ) * 0.003, 0.2, mz + Math.sign( mz ) * 0.003 ) );
		parts.add( band, new PlaneGeometry( side - 0.06, 0.15 ), _m.makeRotationY( yaw + Math.PI ).setPosition( mx - Math.sign( mx ) * 0.003, 0.2, mz - Math.sign( mz ) * 0.003 ) );

	}

	return parts.build();

}

// --- diamond core drill on its stand --------------------------------------------------------------

// A 6 in wet core drill on an anchored rig stand: a base plate with levelling screws and its anchor
// bolt, the 40 in square column braced to it, the carriage with its feed handle, the motor and
// gearbox, the barrel bit cutting into the slab, and a water feed hose to a pump-up tank beside it.
// The stand faces -Z (the operator stands behind it, at +Z).
function coreDrill() {

	const parts = new Parts();
	const red = mat( 0xb42a24, { roughness: 0.5, metalness: 0.3 } );
	const alu = mat( 0xb7bcc0, { roughness: 0.4, metalness: 0.6 } );
	const hose = mat( 0x24364a, { roughness: 0.7 } );

	// The bit is at the origin; the base plate is behind it (its front edge just clear of the bit),
	// with its slot and anchor and a levelling screw at each corner.
	const pz = 0.32;
	parts.box( red, [ 0.32, 0.03, 0.5 ], [ 0, 0.02, pz ] );
	parts.box( BLACK(), [ 0.04, 0.032, 0.18 ], [ 0, 0.02, pz + 0.04 ] );
	parts.cylinder( STEEL(), 0.025, 0.06, [ 0, 0.02, pz + 0.04 ], 10 );
	for ( const [ x, z ] of [ [ - 0.14, pz - 0.22 ], [ 0.14, pz - 0.22 ], [ - 0.14, pz + 0.22 ], [ 0.14, pz + 0.22 ] ] ) {

		parts.cylinder( STEEL(), 0.009, 0.1, [ x, 0, z ], 6 );
		parts.cylinder( BLACK(), 0.022, 0.02, [ x, 0.06, z ], 10 );

	}

	// The column at the back of the plate with its rack, braced forward to the plate.
	const column = 40 * IN;
	const cz = pz + 0.17;
	parts.box( alu, [ 0.07, column, 0.07 ], [ 0, 0.05, cz ] );
	parts.box( STEEL(), [ 0.02, column - 0.1, 0.012 ], [ 0, 0.1, cz - 0.04 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( alu, [ s * 0.03, 0.06, pz - 0.18 ], [ s * 0.03, 0.55, cz - 0.03 ], 0.013, 8 );
	parts.box( BLACK(), [ 0.09, 0.03, 0.09 ], [ 0, 0.05 + column, cz ] );

	// The carriage part way down the column, its three-spoke feed handle on the right, and the arm
	// forward to the motor over the bit.
	const cy = 0.55;
	parts.box( red, [ 0.14, 0.2, 0.12 ], [ 0, cy, cz - 0.05 ] );
	parts.rod( STEEL(), [ 0.07, cy + 0.1, cz - 0.04 ], [ 0.17, cy + 0.1, cz - 0.04 ], 0.012, 8 );
	for ( const a of [ 0.4, 2.5, 4.6 ] ) {

		const end = [ 0.16, cy + 0.1 + Math.sin( a ) * 0.3, cz - 0.04 + Math.cos( a ) * 0.3 ];
		parts.rod( STEEL(), [ 0.16, cy + 0.1, cz - 0.04 ], end, 0.01, 6 );
		parts.sphere( BLACK(), 0.025, end, [ 8, 6 ] );

	}

	parts.box( red, [ 0.1, 0.12, cz - 0.11 ], [ 0, cy + 0.04, ( cz - 0.11 ) / 2 ] );
	parts.cylinder( red, 0.065, 0.3, [ 0, cy + 0.04, 0 ], 16 );
	parts.cylinder( BLACK(), 0.07, 0.05, [ 0, cy + 0.3, 0 ], 16 );
	parts.cylinder( alu, 0.05, 0.12, [ 0, cy - 0.08, 0 ], 14 );
	parts.box( BLACK(), [ 0.06, 0.05, 0.1 ], [ 0.08, cy + 0.2, 0 ] );

	// The bit: a 6 in barrel from the spindle down into the slab, its kerf a dark ring round it.
	parts.cylinder( alu, 0.02, 0.06, [ 0, cy - 0.14, 0 ], 10 );
	parts.cylinder( mat( 0x8c9298, { roughness: 0.4, metalness: 0.7 } ), 3 * IN, cy - 0.16, [ 0, 0, 0 ], 24 );
	parts.cylinder( DARK(), 3.1 * IN, 0.02, [ 0, 0, 0 ], 24 );

	// The water swivel and hose round to the pump-up tank at the right.
	parts.rod( alu, [ 0, cy - 0.05, 0 ], [ 0.08, cy - 0.05, 0 ], 0.012, 6 );
	parts.path( hose, [ [ 0.08, cy - 0.05, 0 ], [ 0.2, cy - 0.15, - 0.05 ], [ 0.35, 0.1, - 0.02 ], [ 0.45, 0.02, 0.1 ], [ 0.55, 0.02, 0.22 ], [ 0.6, 0.35, 0.25 ] ], 0.008, 6 );
	parts.cylinder( mat( 0xe0e0da, { roughness: 0.5 } ), 0.12, 0.42, [ 0.62, 0, 0.3 ], 18 );
	parts.cylinder( BLACK(), 0.04, 0.05, [ 0.62, 0.42, 0.3 ], 12 );
	parts.rod( BLACK(), [ 0.62, 0.47, 0.3 ], [ 0.62, 0.6, 0.3 ], 0.008, 6 );
	parts.rod( BLACK(), [ 0.56, 0.6, 0.3 ], [ 0.68, 0.6, 0.3 ], 0.012, 6 );

	return parts.build();

}

// --- ballast hopper car ---------------------------------------------------------------------------

// A two-bay open-top ballast hopper, 40 ft over the strikers and 10 ft 8 in wide, heaped with
// ballast. The body's side sheets are stiffened by posts; under it two hopper bays slope down to
// air-worked discharge doors that drop ballast between and outside the rails. Trucks on 30 ft
// centres, couplers at both ends, a brake wheel on the B end (+Z) and end platforms with ladders.
function ballastHopper() {

	const parts = new Parts();
	const body = mat( 0x2d2f31, { roughness: 0.65, metalness: 0.3 } );
	const dark = DARK();
	const wheelMat = mat( 0x4a4440, { roughness: 0.6, metalness: 0.5 } );
	const stone = mat( 0x8a8781, { roughness: 1 } );
	const door = mat( 0x3d4044, { roughness: 0.6, metalness: 0.35 } );

	const length = 40 * FT;
	const width = 10 * FT + 8 * IN;
	const half = length / 2;
	const top = 11 * FT;
	const sill = 1.2;

	// Trucks: as the flatcar's, four wheelsets on 70 in wheelbases at ±15 ft.
	const radius = 18 * IN;
	const hub = radius + 0.03;
	for ( const zc of [ - 15 * FT, 15 * FT ] ) {

		for ( const dz of [ - 35 * IN, 35 * IN ] ) {

			const z = zc + dz;
			for ( const s of [ - 1, 1 ] ) {

				const x = s * RAIL_X;
				parts.rod( wheelMat, [ x - 0.07, hub, z ], [ x + 0.07, hub, z ], radius, 20 );
				parts.rod( wheelMat, [ x - s * 0.07, hub, z ], [ x - s * 0.1, hub, z ], radius + 0.03, 20 );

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

	// The centre sill through the car and the end sills over the trucks.
	parts.box( body, [ 0.5, 0.35, length ], [ 0, sill - 0.15, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ width, 0.3, 2.4 ], [ 0, sill - 0.1, s * ( half - 1.2 ) ] );

	// The body above: side sheets with posts and a top chord, and the slope sheets inside the ends.
	const bodyEnd = half - 0.55;
	const lower = 1.75;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.03, top - lower, 2 * bodyEnd ], [ s * ( width / 2 - 0.015 ), lower, 0 ] );
		parts.box( body, [ 0.12, 0.12, 2 * bodyEnd + 0.1 ], [ s * ( width / 2 + 0.03 ), top - 0.12, 0 ] );
		parts.box( body, [ 0.08, 0.1, 2 * bodyEnd ], [ s * ( width / 2 + 0.02 ), lower, 0 ] );
		for ( let i = 0; i <= 8; i ++ ) parts.box( body, [ 0.07, top - lower - 0.1, 0.12 ], [ s * ( width / 2 + 0.035 ), lower, - bodyEnd + i * bodyEnd / 4 ] );
		parts.box( body, [ width, top - lower, 0.03 ], [ 0, lower, s * bodyEnd ] );
		// End slope sheets down to the sills, seen from the ends.
		plate( parts, body, [ s * bodyEnd, lower ], [ s * ( half - 0.1 ), sill + 0.05 ], width - 0.1, 0.03 );

	}

	// Two hopper bays: each a pyramid-ish pocket under the body, its doors at the bottom.
	for ( const zc of [ - 1.9, 1.9 ] ) {

		const profile = [ [ zc - 1.75, lower ], [ zc + 1.75, lower ], [ zc + 0.45, 0.42 ], [ zc - 0.45, 0.42 ] ];
		parts.prism( body, profile, width - 0.5 );
		// The doors either side of the centre sill and their air cylinder and linkage.
		for ( const s of [ - 1, 1 ] ) {

			parts.block( door, [ 0.95, 0.04, 0.95 ], [ s * 0.75, 0.4, zc ], [ 0, 0, s * 0.25 ] );
			parts.rod( STEEL(), [ s * 0.3, 0.75, zc + 0.5 ], [ s * 1.15, 0.5, zc + 0.5 ], 0.03, 8 );

		}

		parts.cylinder( dark, 0.12, 0.45, [ 0, 0.85, zc + 0.75 ], 12 );

	}

	// The load: ballast heaped above the top chord.
	const heap = new Shape( [ [ - width / 2 + 0.06, 0 ], [ width / 2 - 0.06, 0 ], [ width / 2 - 0.5, 0.25 ], [ 0.3, 0.5 ], [ - 0.3, 0.5 ], [ - width / 2 + 0.5, 0.25 ] ].map( ( [ x, y ] ) => ( { x, y } ) ) );
	parts.add( stone, new ExtrudeGeometry( heap, { depth: 2 * bodyEnd - 0.1, bevelEnabled: false } ), _m.makeTranslation( 0, top - 0.05, - bodyEnd + 0.05 ) );
	for ( const [ x, z, r ] of [ [ 0.2, - 2.5, 0.9 ], [ - 0.3, 1.0, 1.0 ], [ 0.1, 3.8, 0.8 ], [ - 0.2, - 4.6, 0.6 ] ] ) parts.sphere( stone, r, [ x, top + 0.3, z ], [ 12, 6 ], [ 1.1, 0.3, 1.6 ] );

	// Couplers, end platforms, ladders and the brake wheel.
	const coupler = 34.5 * IN;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( dark, [ 0.22, 0.2, 0.55 ], [ 0, coupler - 0.1, s * ( half + 0.25 ) ] );
		parts.box( dark, [ 0.3, 0.28, 0.18 ], [ 0, coupler - 0.14, s * ( half + 0.55 ) ] );
		parts.box( mat( 0x5c5f62, { roughness: 0.6, metalness: 0.5 } ), [ width - 0.2, 0.04, 0.5 ], [ 0, sill + 0.08, s * ( half - 0.3 ) ] );
		for ( const sx of [ - 1, 1 ] ) {

			const x = sx * ( width / 2 - 0.2 );
			for ( const y of [ sill + 0.08, sill + 0.5 ] ) parts.rod( dark, [ x, y, s * ( half - 0.05 ) ], [ x, y + 0.4, s * ( half - 0.05 ) ], 0.012, 6 );
			// Ladder up the end to the top chord.
			for ( const dx of [ - 0.2, 0.2 ] ) parts.rod( dark, [ x + dx, sill + 0.1, s * ( bodyEnd + 0.08 ) ], [ x + dx, top, s * ( bodyEnd + 0.08 ) ], 0.012, 6 );
			for ( let k = 0; sill + 0.4 + k * 0.38 < top - 0.1; k ++ ) parts.rod( dark, [ x - 0.2, sill + 0.4 + k * 0.38, s * ( bodyEnd + 0.08 ) ], [ x + 0.2, sill + 0.4 + k * 0.38, s * ( bodyEnd + 0.08 ) ], 0.01, 6 );

		}

	}

	const brake = [ 0, 2.4, bodyEnd + 0.1 ];
	parts.rod( dark, [ brake[ 0 ], brake[ 1 ], brake[ 2 ] - 0.08 ], [ brake[ 0 ], brake[ 1 ], brake[ 2 ] ], 0.025, 8 );
	for ( let k = 0; k < 10; k ++ ) {

		const a = k / 10 * Math.PI * 2;
		const b = ( k + 1 ) / 10 * Math.PI * 2;
		parts.rod( dark, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], [ brake[ 0 ] + Math.cos( b ) * 0.27, brake[ 1 ] + Math.sin( b ) * 0.27, brake[ 2 ] ], 0.015, 6 );
		if ( k % 2 === 0 ) parts.rod( dark, [ brake[ 0 ], brake[ 1 ], brake[ 2 ] ], [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], 0.01, 6 );

	}

	// A reporting mark panel on each side (a made-up work-equipment number).
	const markings = drawn( 'ballast hopper marks', [ 512, 128 ], ( ctx, w, h ) => {

		ctx.clearRect( 0, 0, w, h );
		ctx.fillStyle = '#f0f0ea';
		ctx.font = 'bold 64px sans-serif';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'MW 70218', 16, h * 0.35 );
		ctx.font = 'bold 30px sans-serif';
		ctx.fillText( 'BALLAST ONLY', 18, h * 0.82 );

	} );
	for ( const s of [ - 1, 1 ] ) parts.add( markings, new PlaneGeometry( 1.6, 0.4 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( width / 2 + 0.072 ), top - 0.9, - s * 2.2 ) );

	return parts.build();

}

// --- signal instrument house ----------------------------------------------------------------------

// A galvanised steel relay bungalow 12 ft wide and 8 ft deep on four concrete piers, its floor
// 2 ft up: a door in the front (-Z) to a grated platform with handrails and steps down to the left,
// a wall-mounted air conditioner on the right end, a vent hood, a light over the door, and conduit
// and cable risers coming up from the ground at the back into its floor.
function signalHouse() {

	const parts = new Parts();
	const galv = GALVANISED();
	const panel = mat( 0xc9c6bb, { roughness: 0.6, metalness: 0.25 } );
	const grate = mat( 0x8d9296, { roughness: 0.5, metalness: 0.6 } );
	const conduit = mat( 0x5c5f5a, { roughness: 0.6 } );

	const [ w, d, h ] = [ 12 * FT, 8 * FT, 9 * FT ];
	const floor = 2 * FT;

	// Piers and the base frame.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.cylinder( CONCRETE(), 0.2, floor - 0.15, [ sx * ( w / 2 - 0.35 ), 0, sz * ( d / 2 - 0.3 ) ], 16 );
	for ( const sz of [ - 1, 1 ] ) parts.box( galv, [ w, 0.15, 0.1 ], [ 0, floor - 0.15, sz * ( d / 2 - 0.05 ) ] );
	for ( const sx of [ - 1, 1 ] ) parts.box( galv, [ 0.1, 0.15, d ], [ sx * ( w / 2 - 0.05 ), floor - 0.15, 0 ] );

	// The walls (ribbed panels), roof with a slight slope back and an overhang.
	parts.box( panel, [ w, h - 0.15, d ], [ 0, floor, 0 ] );
	for ( let i = 0; i <= 12; i ++ ) {

		const x = - w / 2 + i * w / 12;
		for ( const s of [ - 1, 1 ] ) parts.box( panel, [ 0.04, h - 0.25, 0.03 ], [ x, floor + 0.05, s * ( d / 2 + 0.015 ) ] );

	}

	for ( let i = 1; i < 8; i ++ ) for ( const s of [ - 1, 1 ] ) parts.box( panel, [ 0.03, h - 0.25, 0.04 ], [ s * ( w / 2 + 0.015 ), floor + 0.05, - d / 2 + i * d / 8 ] );
	parts.block( galv, [ w + 0.3, 0.06, d + 0.4 ], [ 0, floor + h - 0.08, 0 ], [ - 0.03, 0, 0 ] );

	// The door, its light and a sign.
	const doorX = - 0.9;
	parts.box( mat( 0xb9b6ab, { roughness: 0.55, metalness: 0.3 } ), [ 0.95, 2.1, 0.04 ], [ doorX, floor + 0.02, - d / 2 - 0.035 ] );
	parts.box( STEEL(), [ 0.04, 0.2, 0.06 ], [ doorX + 0.38, floor + 1.0, - d / 2 - 0.07 ] );
	for ( const y of [ 0.2, 1.0, 1.85 ] ) parts.box( STEEL(), [ 0.04, 0.12, 0.05 ], [ doorX - 0.47, floor + y, - d / 2 - 0.05 ] );
	parts.box( BLACK(), [ 0.2, 0.15, 0.15 ], [ doorX, floor + 2.3, - d / 2 - 0.08 ] );
	parts.box( mat( 0xfff3c0, { roughness: 0.3, emissive: 0x806020 } ), [ 0.16, 0.03, 0.12 ], [ doorX, floor + 2.27, - d / 2 - 0.08 ] );
	const sign = drawn( 'signal house sign', [ 256, 128 ], ( ctx, wd, ht ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, wd, ht );
		ctx.strokeStyle = '#111111';
		ctx.lineWidth = 6;
		ctx.strokeRect( 4, 4, wd - 8, ht - 8 );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 34px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'MP 42.7', wd / 2, ht * 0.32 );
		ctx.font = 'bold 26px sans-serif';
		ctx.fillText( 'SIGNAL HOUSE', wd / 2, ht * 0.7 );

	} );
	parts.add( sign, new PlaneGeometry( 0.6, 0.3 ), _m.makeRotationY( Math.PI ).setPosition( 0.6, floor + 1.7, - d / 2 - 0.035 ) );

	// The air conditioner on the right end and a vent hood on the left.
	parts.box( mat( 0xd8d6cf, { roughness: 0.5 } ), [ 0.45, 0.85, 0.7 ], [ w / 2 + 0.25, floor + 0.6, 0.3 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 0.01, 0.55, 0.55 ], [ w / 2 + 0.48, floor + 0.75, 0.3 ] );
	parts.box( galv, [ 0.2, 0.4, 0.5 ], [ - w / 2 - 0.1, floor + 1.9, 0 ] );

	// The platform in front of the door with handrails and steps down to the left.
	const pz = - d / 2 - 0.65;
	parts.box( grate, [ 1.6, 0.05, 1.2 ], [ doorX, floor - 0.06, pz + 0.05 ] );
	for ( const [ x, z ] of [ [ doorX + 0.78, pz - 0.53 ], [ doorX + 0.78, pz + 0.6 ], [ doorX - 0.78, pz + 0.6 ] ] ) parts.box( galv, [ 0.06, floor - 0.06, 0.06 ], [ x, 0, z ] );
	parts.box( galv, [ 0.06, floor - 0.06, 0.06 ], [ doorX - 0.78, 0, pz - 0.53 ] );
	const rail = floor + 1.05;
	parts.rod( galv, [ doorX + 0.78, floor, pz - 0.53 ], [ doorX + 0.78, rail, pz - 0.53 ], 0.02, 8 );
	parts.rod( galv, [ doorX + 0.78, floor, pz + 0.6 ], [ doorX + 0.78, rail, pz + 0.6 ], 0.02, 8 );
	parts.rod( galv, [ doorX - 0.78, floor, pz - 0.53 ], [ doorX - 0.78, rail, pz - 0.53 ], 0.02, 8 );
	parts.path( galv, [ [ doorX + 0.78, rail, pz + 0.6 ], [ doorX + 0.78, rail, pz - 0.53 ], [ doorX - 0.78, rail, pz - 0.53 ] ], 0.02, 8 );
	for ( const y of [ floor + 0.5 ] ) parts.path( galv, [ [ doorX + 0.78, y, pz + 0.6 ], [ doorX + 0.78, y, pz - 0.53 ], [ doorX - 0.78, y, pz - 0.53 ] ], 0.015, 8 );
	// Steps down to the left off the platform's open side, with stringers and a handrail.
	const steps = 3;
	const rise = floor / ( steps + 1 );
	const going = 0.27;
	const edge = doorX - 0.8;
	const foot = edge - ( steps + 1 ) * going;
	for ( let i = 0; i < steps; i ++ ) parts.box( grate, [ going + 0.02, 0.04, 0.9 ], [ edge - ( i + 0.5 ) * going, floor - rise * ( i + 1 ) - 0.04, pz + 0.05 ] );
	for ( const z of [ pz - 0.42, pz + 0.52 ] ) parts.rod( galv, [ edge, floor - 0.05, z ], [ foot, 0.02, z ], 0.03, 6 );
	parts.rod( galv, [ doorX - 0.78, rail, pz - 0.53 ], [ foot + going, rail - floor + 0.05, pz - 0.53 ], 0.02, 8 );
	parts.rod( galv, [ foot + going, 0, pz - 0.53 ], [ foot + going, rail - floor + 0.05, pz - 0.53 ], 0.02, 8 );

	// Conduits up from the ground into the floor at the back, and a ground rod lead.
	for ( let i = 0; i < 5; i ++ ) parts.path( conduit, [ [ - 1.2 + i * 0.25, 0, d / 2 + 0.5 ], [ - 1.2 + i * 0.25, 0.25, d / 2 + 0.5 ], [ - 1.2 + i * 0.25, 0.45, d / 2 - 0.3 ], [ - 1.2 + i * 0.25, floor - 0.15, d / 2 - 0.3 ] ], 0.04, 8 );
	parts.rod( mat( 0x8a5a32, { roughness: 0.45, metalness: 0.7 } ), [ w / 2 - 0.2, 0, d / 2 + 0.2 ], [ w / 2 - 0.2, floor + 0.2, d / 2 + 0.03 ], 0.006, 6 );

	return parts.build();

}
