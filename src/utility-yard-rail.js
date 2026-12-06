import { BackSide, BufferGeometry, DoubleSide, Float32BufferAttribute, LatheGeometry, Matrix4, PlaneGeometry, Vector2 } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { freightTrucks } from './services-street-rail.js';

// More pieces the library was missing, built in code at real North American sizes (no brands): a
// covered hopper car for a rail job; a goalpost under overhead power lines; an HDPE butt fusion
// machine, a gas pressure regulating station and a roadside telecom cabinet for a utility job; a
// stack of corrugated steel culvert pipe; and a noise, dust and vibration monitor and a drinking
// water station for the site's welfare and environmental set-up. Like the other built-in pieces
// each stands on y = 0 with its front facing -Z (+X is its right). The hopper car's wheels sit on
// the rails of a track panel placed at the same heading.

const _m = new Matrix4();

export const UTILITY_YARD_RAIL_ITEMS = [
	{ id: 'covered-hopper-car-3bay', name: 'Covered hopper car, 3-bay (4,750 ft³, 59 ft)', category: 'Rail',
		keywords: 'covered hopper car hopper railcar grain car cement car sand car dry bulk rail car wagon trough hatch gravity outlet gates bogies trucks freight car',
		build: coveredHopper },
	{ id: 'power-line-goalpost', name: 'Overhead power line goalpost (20 ft wide, 16 ft clear)', category: 'Barriers & fencing',
		keywords: 'goalpost goal post overhead power line protection height barrier height gauge crossing point bunting overhead lines danger electrical clearance max height',
		build: goalpost },
	{ id: 'butt-fusion-machine', name: 'HDPE butt fusion machine, tracked (4–12 in pipe)', category: 'Utilities',
		keywords: 'butt fusion machine hdpe fusion welder polyethylene pipe fusion heater plate facer jaws tracked fusion machine pipe joining gas water main',
		build: buttFusion },
	{ id: 'gas-regulator-station', name: 'Gas pressure regulator station, fenced (13 × 10 ft)', category: 'Utilities',
		keywords: 'gas regulator station district regulator pressure reducing station gate station natural gas valves relief vent above ground utility fenced',
		build: regulatorStation },
	{ id: 'telecom-cabinet', name: 'Telecom cabinet on plinth (fibre, 4 × 1.5 ft, 5 ft high)', category: 'Utilities',
		keywords: 'telecom cabinet fibre cabinet fiber cabinet street cabinet utility cabinet broadband cabinet pedestal telephone communications roadside box plinth',
		build: telecomCabinet },
	{ id: 'csp-pipe-stack-36in', name: 'Corrugated steel pipe stack (3 × 36 in × 20 ft)', category: 'Materials',
		keywords: 'corrugated steel pipe csp cmp corrugated metal pipe culvert galvanised galvanized storm pipe stack dunnage drainage',
		build: cspStack },
	{ id: 'noise-dust-monitor', name: 'Noise, dust and vibration monitor (10 ft mast, solar)', category: 'Site services',
		keywords: 'noise monitor dust monitor vibration monitor environmental monitoring station sound level meter particulate pm10 seismograph geophone air quality solar mast',
		build: noiseDustMonitor },
	{ id: 'drinking-water-station', name: 'Drinking water station (two 5 gal coolers, table, umbrella)', category: 'Site services',
		keywords: 'drinking water station water cooler hydration station heat stress cups dispenser welfare table umbrella shade jug',
		build: drinkingWater },
];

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

// A flat triangle (both sides drawn by its material) through three points.
function triangle( parts, material, a, b, c ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( [ ...a, ...b, ...c ], 3 ) );
	geometry.computeVertexNormals();
	parts.add( material, geometry );

}

// --- covered hopper car ----------------------------------------------------------------------------

// A 4,750 ft³ three-bay covered hopper of the kind that carries cement, sand or grain: about 59 ft
// over the couplers, 10 ft 8 in wide and 15 ft 5 in high, on trucks at 46 ft centres. Straight
// side sheets with outside posts and a top chord, a rounded roof with a continuous trough hatch
// along the middle, three pockets under the body ending in gravity outlet gates, slope sheets at
// the ends down to the stub sills, end platforms with ladders and the brake wheel, and made-up
// reporting marks.
function coveredHopper() {

	const parts = new Parts();
	const body = mat( 0xb9bcbd, { roughness: 0.55, metalness: 0.35 } );
	const shade = mat( 0xa3a6a7, { roughness: 0.6, metalness: 0.35 } );
	const dark = mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
	const grate = mat( 0x5c5f62, { roughness: 0.6, metalness: 0.5 } );

	const zc = 46 * FT / 2;
	freightTrucks( parts, zc );

	const half = 59 * FT / 2;
	const width = 10 * FT + 8 * IN;
	const top = 15 * FT + 5 * IN;
	const lower = 1.9;
	const eaves = top - 0.35;
	const bodyEnd = half - 1.05;

	// The side sheets with posts and a top chord, and the bulkheads at the ends.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.03, eaves - lower, 2 * bodyEnd ], [ s * ( width / 2 - 0.05 ), lower, 0 ] );
		parts.box( shade, [ 0.1, 0.12, 2 * bodyEnd + 0.06 ], [ s * ( width / 2 - 0.02 ), eaves - 0.12, 0 ] );
		parts.box( shade, [ 0.08, 0.12, 2 * bodyEnd ], [ s * ( width / 2 - 0.02 ), lower, 0 ] );
		for ( let i = 0; i <= 14; i ++ ) parts.box( shade, [ 0.06, eaves - lower - 0.12, 0.1 ], [ s * ( width / 2 - 0.01 ), lower + 0.12, - bodyEnd + i * bodyEnd / 7 ] );
		parts.box( body, [ width - 0.1, eaves - lower, 0.03 ], [ 0, lower, s * bodyEnd ] );

	}

	// The roof: a shallow arch along the car, and the trough hatch with its covers along the top.
	const roofSteps = 8;
	for ( let i = 0; i < roofSteps; i ++ ) {

		const a0 = - Math.PI / 2 + i / roofSteps * Math.PI;
		const a1 = - Math.PI / 2 + ( i + 1 ) / roofSteps * Math.PI;
		const p0 = [ Math.sin( a0 ) * ( width / 2 - 0.05 ), eaves + Math.cos( a0 ) * 0.3 ];
		const p1 = [ Math.sin( a1 ) * ( width / 2 - 0.05 ), eaves + Math.cos( a1 ) * 0.3 ];
		const mid = [ ( p0[ 0 ] + p1[ 0 ] ) / 2, ( p0[ 1 ] + p1[ 1 ] ) / 2 ];
		const span = Math.hypot( p1[ 0 ] - p0[ 0 ], p1[ 1 ] - p0[ 1 ] );
		parts.block( body, [ span + 0.01, 0.03, 2 * bodyEnd + 0.03 ], [ mid[ 0 ], mid[ 1 ], 0 ], [ 0, 0, Math.atan2( p1[ 1 ] - p0[ 1 ], p1[ 0 ] - p0[ 0 ] ) ] );

	}

	parts.box( shade, [ 0.75, 0.1, 2 * bodyEnd - 0.6 ], [ 0, eaves + 0.28, 0 ] );
	for ( let i = 0; i < 6; i ++ ) {

		const z = - bodyEnd + 0.45 + ( i + 0.5 ) * ( 2 * bodyEnd - 0.9 ) / 6;
		parts.box( body, [ 0.68, 0.06, ( 2 * bodyEnd - 0.9 ) / 6 - 0.08 ], [ 0, eaves + 0.38, z ] );
		for ( const x of [ - 0.3, 0.3 ] ) parts.box( dark, [ 0.05, 0.04, 0.08 ], [ x, eaves + 0.38, z ] );

	}

	// Running boards along the roof either side of the hatch.
	for ( const s of [ - 1, 1 ] ) parts.box( grate, [ 0.45, 0.03, 2 * bodyEnd - 0.4 ], [ s * 0.75, eaves + 0.27, 0 ] );

	// Three pockets under the body, each ending in an outlet gate with its capstan.
	for ( const z of [ - 4.3, 0, 4.3 ] ) {

		parts.prism( body, [ [ z - 2.1, lower ], [ z + 2.1, lower ], [ z + 0.4, 0.62 ], [ z - 0.4, 0.62 ] ], width - 0.6 );
		parts.prism( shade, [ [ z - 2.1, lower ], [ z - 0.4, 0.62 ], [ z - 0.36, 0.62 ], [ z - 2.06, lower ] ], width - 0.58 );
		parts.box( dark, [ 0.9, 0.18, 0.8 ], [ 0, 0.44, z ] );
		for ( const s of [ - 1, 1 ] ) parts.rod( dark, [ s * 0.45, 0.53, z ], [ s * 0.75, 0.53, z ], 0.06, 8 );

	}

	// The slope sheets at the ends down to the stub sills, and the centre sill through the car.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ width - 0.6, lower - 1.15, bodyEnd - 6.4 ], [ 0, 1.15, s * ( bodyEnd + 6.4 ) / 2 ] );
		parts.box( dark, [ 0.5, 0.4, 3.0 ], [ 0, 0.95, s * ( half - 1.5 ) ] );
		parts.box( dark, [ 2.9, 0.25, 0.5 ], [ 0, 1.0, s * zc ] );

		// Coupler, end platform with handrail, corner ladders up the body and steps.
		const coupler = 34.5 * IN;
		parts.box( dark, [ 0.22, 0.2, 0.55 ], [ 0, coupler - 0.1, s * ( half + 0.0 ) ] );
		parts.box( dark, [ 0.3, 0.28, 0.18 ], [ 0, coupler - 0.14, s * ( half + 0.3 ) ] );
		parts.box( grate, [ 3.0, 0.04, 0.85 ], [ 0, 1.2, s * ( half - 0.55 ) ] );
		for ( const sx of [ - 1, 1 ] ) {

			parts.rod( dark, [ sx * 1.45, 1.24, s * ( half - 0.15 ) ], [ sx * 1.45, 2.2, s * ( half - 0.15 ) ], 0.018, 6 );
			parts.rod( dark, [ sx * 1.45, 2.2, s * ( half - 0.15 ) ], [ sx * 1.45, 2.2, s * ( bodyEnd + 0.05 ) ], 0.018, 6 );
			parts.box( dark, [ 0.35, 0.03, 0.2 ], [ sx * 1.35, 0.55, s * ( half - 0.2 ) ] );
			parts.rod( dark, [ sx * 1.5, 0.55, s * ( half - 0.2 ) ], [ sx * 1.5, 1.2, s * ( half - 0.2 ) ], 0.015, 6 );
			// The ladder up the end bulkhead to the roof.
			const lx = sx * 1.2;
			const lz = s * ( bodyEnd + 0.12 );
			for ( const dx of [ - 0.2, 0.2 ] ) parts.rod( dark, [ lx + dx, 1.24, lz ], [ lx + dx, eaves + 0.3, lz ], 0.015, 6 );
			for ( let y = 1.55; y < eaves + 0.2; y += 0.4 ) parts.rod( dark, [ lx - 0.2, y, lz ], [ lx + 0.2, y, lz ], 0.012, 6 );

		}

		parts.rod( dark, [ - 1.45, 2.2, s * ( half - 0.15 ) ], [ 1.45, 2.2, s * ( half - 0.15 ) ], 0.018, 6 );

	}

	// The brake wheel on the +Z end's bulkhead.
	const brake = [ 0, 2.6, bodyEnd + 0.06 ];
	for ( let k = 0; k < 10; k ++ ) {

		const a = k / 10 * Math.PI * 2;
		const b = ( k + 1 ) / 10 * Math.PI * 2;
		parts.rod( dark, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], [ brake[ 0 ] + Math.cos( b ) * 0.27, brake[ 1 ] + Math.sin( b ) * 0.27, brake[ 2 ] ], 0.015, 6 );
		if ( k % 2 === 0 ) parts.rod( dark, brake, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], 0.01, 6 );

	}

	// Made-up reporting marks and capacity on each side.
	const marks = drawn( 'covered hopper marks', [ 1024, 256 ], ( ctx, w, h ) => {

		ctx.clearRect( 0, 0, w, h );
		ctx.fillStyle = '#1b1d1f';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 120px sans-serif';
		ctx.fillText( 'WDCX 48213', 20, h * 0.35 );
		ctx.font = 'bold 48px sans-serif';
		ctx.fillText( 'CAPY 4750 CU FT   LD LMT 228500', 24, h * 0.82 );

	} );
	for ( const s of [ - 1, 1 ] ) parts.add( marks, new PlaneGeometry( 3.2, 0.8 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( width / 2 + 0.035 ), 3.2, - s * 5.2 ) );

	return parts.build();

}

// --- overhead power line goalpost ------------------------------------------------------------------

// The crossing point under live overhead lines: two red-and-white posts 20 ft apart in precast
// blocks, a non-conductive crossbar with its underside 16 ft above the ground, a DANGER sign on it,
// red and white bunting hung below the bar, and a MAX HEIGHT sign on each post facing the traffic.
function goalpost() {

	const parts = new Parts();
	const concrete = mat( 0xa8a49c, { roughness: 0.95 } );
	const red = mat( 0xc8302a, { roughness: 0.6 } );
	const white = mat( 0xf2f2ee, { roughness: 0.6 } );
	const rope = mat( 0x3a3a3a, { roughness: 0.9 } );
	const flagRed = mat( 0xd8352c, { roughness: 0.8, side: DoubleSide } );
	const flagWhite = mat( 0xf4f4f0, { roughness: 0.8, side: DoubleSide } );

	const span = 20 * FT;
	const clear = 16 * FT;
	const post = 0.15;
	const bar = 0.15;
	const blockH = 0.6;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( span / 2 + post / 2 );
		parts.box( concrete, [ 0.9, blockH, 0.9 ], [ x, 0, 0 ] );
		// The post in 500 mm red and white bands, above the block to the top of the bar.
		const top = clear + bar + 0.15;
		let y = blockH;
		for ( let i = 0; y < top - 1e-6; i ++ ) {

			const h = Math.min( 0.5, top - y );
			parts.box( i % 2 ? white : red, [ post, h, post ], [ x, y, 0 ] );
			y += h;

		}

		// A MAX HEIGHT sign on the post, facing -Z.
		sign( parts, 'goalpost max height', [ 256, 320 ], ( ctx, w, h ) => {

			ctx.fillStyle = '#ffffff';
			ctx.fillRect( 0, 0, w, h );
			ctx.strokeStyle = '#c8302a';
			ctx.lineWidth = 22;
			ctx.beginPath();
			ctx.arc( w / 2, h * 0.4, w * 0.38, 0, Math.PI * 2 );
			ctx.stroke();
			ctx.fillStyle = '#111111';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.font = 'bold 64px sans-serif';
			ctx.fillText( "15'-6\"", w / 2, h * 0.4 );
			ctx.font = 'bold 34px sans-serif';
			ctx.fillText( 'MAX HEIGHT', w / 2, h * 0.88 );

		}, [ 0.45, 0.56 ], [ x, 1.9, - post / 2 - 0.006 ] );

	}

	// The crossbar in bands, and the DANGER sign hung on its front.
	const barY = clear;
	const bands = 12;
	for ( let i = 0; i < bands; i ++ ) {

		const w = ( span + 2 * post ) / bands;
		parts.box( i % 2 ? white : red, [ w, bar, bar ], [ - span / 2 - post + ( i + 0.5 ) * w, barY, 0 ] );

	}

	sign( parts, 'goalpost danger', [ 512, 192 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c8302a';
		ctx.fillRect( 0, 0, w, h * 0.38 );
		ctx.fillStyle = '#ffffff';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 60px sans-serif';
		ctx.fillText( 'DANGER', w / 2, h * 0.2 );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 40px sans-serif';
		ctx.fillText( 'OVERHEAD POWER LINES', w / 2, h * 0.58 );
		ctx.font = 'bold 30px sans-serif';
		ctx.fillText( 'LOWER BOOMS AND BEDS', w / 2, h * 0.84 );

	}, [ 1.5, 0.56 ], [ 0, barY + bar / 2 - 0.05, - bar / 2 - 0.006 ] );

	// Bunting on a line hung just below the bar, sagging a little between the posts.
	const n = 28;
	const pts = [];
	for ( let i = 0; i <= n; i ++ ) {

		const t = i / n;
		pts.push( [ - span / 2 + t * span, barY - 0.15 - Math.sin( t * Math.PI ) * 0.12, 0 ] );

	}

	parts.path( rope, pts, 0.006, 4, false );
	for ( let i = 0; i < n; i ++ ) {

		const [ x0, y0 ] = pts[ i ];
		const [ x1, y1 ] = pts[ i + 1 ];
		const a = [ x0 + 0.03, y0, 0 ];
		const b = [ x1 - 0.03, y1, 0 ];
		const c = [ ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 - 0.3, 0 ];
		triangle( parts, i % 2 ? flagWhite : flagRed, a, b, c );

	}

	return parts.build();

}

// --- HDPE butt fusion machine ----------------------------------------------------------------------

// A self-propelled fusion machine for 4 to 12 in polyethylene pipe on rubber tracks: a chassis
// with the hydraulic power unit and a small generator at the back, the fusion carriage on top
// with four jaws on two guide rods (the outer pair fixed, the inner pair moved by two cylinders),
// the rotating facer and the heater plate parked on their swing arms beside it, the operator's
// control box, and a length of black pipe clamped in each pair of jaws. The pipe runs along Z.
function buttFusion() {

	const parts = new Parts();
	const yellow = mat( 0xe0a526, { roughness: 0.5, metalness: 0.3 } );
	const frame = mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } );
	const chrome = mat( 0xd8dadc, { roughness: 0.2, metalness: 0.9 } );
	const pipe = mat( 0x18191a, { roughness: 0.55 } );
	const heater = mat( 0x6c7073, { roughness: 0.35, metalness: 0.7 } );

	// The tracks and chassis.
	const trackL = 2.4;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * 0.55;
		parts.box( RUBBER(), [ 0.3, 0.32, trackL - 0.3 ], [ x, 0, 0 ] );
		for ( const z of [ - trackL / 2 + 0.16, trackL / 2 - 0.16 ] ) parts.rod( RUBBER(), [ x - 0.15, 0.16, z ], [ x + 0.15, 0.16, z ], 0.16, 16 );
		for ( const z of [ - trackL / 2 + 0.16, trackL / 2 - 0.16 ] ) parts.rod( frame, [ x - 0.16, 0.16, z ], [ x + 0.16, 0.16, z ], 0.1, 12 );

	}

	parts.box( frame, [ 1.3, 0.16, trackL - 0.2 ], [ 0, 0.32, 0 ] );

	// The power unit and generator under a hood at the back (+Z), with a fuel cap and exhaust.
	parts.box( yellow, [ 1.2, 0.62, 0.8 ], [ 0, 0.48, 0.65 ] );
	parts.box( frame, [ 1.0, 0.3, 0.02 ], [ 0, 0.62, 1.055 ] );
	for ( let i = 0; i < 6; i ++ ) parts.box( BLACK(), [ 0.9, 0.012, 0.01 ], [ 0, 0.66 + i * 0.04, 1.066 ] );
	parts.cylinder( BLACK(), 0.035, 0.05, [ - 0.4, 1.1, 0.75 ], 10 );
	parts.rod( frame, [ 0.45, 1.1, 0.9 ], [ 0.45, 1.35, 0.9 ], 0.025, 8 );
	parts.box( RUBBER(), [ 0.04, 0.04, 0.04 ], [ 0.45, 1.35, 0.9 ] );

	// The carriage base at the front, with the guide rods at pipe height.
	const pipeY = 1.05;
	const r = 8.625 * IN / 2;
	parts.box( frame, [ 0.9, 0.4, 1.2 ], [ 0, 0.48, - 0.45 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( chrome, [ s * 0.36, pipeY - 0.08, - 1.1 ], [ s * 0.36, pipeY - 0.08, 0.2 ], 0.03, 12 );

	// Four jaws: each a lower half on the rods and an upper half bolted over the pipe.
	const jaws = [ - 1.0, - 0.75, - 0.2, 0.05 ];
	for ( const z of jaws ) {

		parts.box( yellow, [ 0.85, 0.22, 0.12 ], [ 0, pipeY - r - 0.18, z ] );
		parts.box( yellow, [ 0.85, 0.2, 0.12 ], [ 0, pipeY + r - 0.02, z ] );
		for ( const s of [ - 1, 1 ] ) {

			parts.box( yellow, [ 0.16, 2 * r + 0.06, 0.12 ], [ s * ( r + 0.12 ), pipeY - r - 0.02, z ] );
			parts.rod( frame, [ s * ( r + 0.12 ), pipeY + r + 0.18, z ], [ s * ( r + 0.12 ), pipeY + r + 0.3, z ], 0.02, 8 );

		}

	}

	// The two cylinders that close the inner jaws on the outer ones.
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( frame, [ s * 0.36, pipeY - 0.24, - 0.75 ], [ s * 0.36, pipeY - 0.24, - 0.35 ], 0.045, 12 );
		parts.rod( chrome, [ s * 0.36, pipeY - 0.24, - 0.35 ], [ s * 0.36, pipeY - 0.24, - 0.2 ], 0.02, 10 );

	}

	// The pipe: one length through each pair of jaws, the joint gap between them.
	parts.rod( pipe, [ 0, pipeY, - 3.0 ], [ 0, pipeY, - 0.5 ], r, 24 );
	parts.rod( pipe, [ 0, pipeY, - 0.45 ], [ 0, pipeY, 2.2 ], r, 24 );

	// The facer and the heater plate parked on their arms on the -X side.
	const ax = - 0.75;
	parts.rod( frame, [ ax, 0.4, - 0.5 ], [ ax, 1.0, - 0.5 ], 0.035, 10 );
	parts.block( yellow, [ 0.12, 0.42, 0.42 ], [ ax - 0.08, 1.15, - 0.5 ] );
	parts.rod( frame, [ ax - 0.2, 1.15, - 0.5 ], [ ax - 0.14, 1.15, - 0.5 ], 0.06, 12 );
	parts.rod( frame, [ ax, 0.4, - 1.05 ], [ ax, 1.0, - 1.05 ], 0.035, 10 );
	parts.rod( heater, [ ax - 0.04, 1.2, - 1.05 ], [ ax - 0.1, 1.2, - 1.05 ], 0.17, 24 );
	parts.box( BLACK(), [ 0.06, 0.25, 0.06 ], [ ax - 0.07, 1.37, - 1.05 ] );

	// The operator's control box on a stalk on the +X side, with gauges and a joystick.
	const cx = 0.75;
	parts.rod( frame, [ cx, 0.4, - 0.2 ], [ cx, 1.15, - 0.2 ], 0.03, 8 );
	parts.box( frame, [ 0.3, 0.26, 0.2 ], [ cx, 1.15, - 0.2 ] );
	for ( const dz of [ - 0.05, 0.05 ] ) parts.rod( GLASS(), [ cx - 0.155, 1.3, - 0.2 + dz ], [ cx - 0.16, 1.3, - 0.2 + dz ], 0.035, 12 );
	parts.rod( BLACK(), [ cx, 1.41, - 0.2 ], [ cx, 1.5, - 0.2 ], 0.01, 6 );
	parts.sphere( mat( 0xc23a2a, { roughness: 0.5 } ), 0.02, [ cx, 1.51, - 0.2 ] );

	return parts.build();

}

// --- gas pressure regulator station ----------------------------------------------------------------

// An above-ground district regulator station on a concrete pad 13 × 10 ft inside a chain-link
// fence with a double gate at the front: the inlet riser out of the ground at the left, a filter,
// two regulator runs side by side (each with its inlet and outlet plug valves and a domed
// regulator), the relief vent stack, and the outlet going back down at the right, all painted
// yellow; a DANGER HIGH PRESSURE GAS sign on the gate and bollards at the front corners.
function regulatorStation() {

	const parts = new Parts();
	const concrete = mat( 0xa8a49c, { roughness: 0.95 } );
	const yellow = mat( 0xe6c229, { roughness: 0.5, metalness: 0.2 } );
	const valve = mat( 0x2f5aa0, { roughness: 0.5, metalness: 0.3 } );
	const reg = mat( 0x5d6266, { roughness: 0.45, metalness: 0.5 } );
	const mesh = mat( 0xb7bbbd, { roughness: 0.5, metalness: 0.6, transparent: true, opacity: 0.35, side: DoubleSide } );

	const [ w, d ] = [ 13 * FT, 10 * FT ];
	parts.box( concrete, [ w, 0.15, d ], [ 0, 0, 0 ] );

	// The fence: posts, top rail and mesh on four sides, the gate leaves at the front.
	const fh = 6 * FT;
	const fx = w / 2 - 0.08;
	const fz = d / 2 - 0.08;
	const postsAt = [ [ - fx, - fz ], [ fx, - fz ], [ - fx, fz ], [ fx, fz ], [ - fx, 0 ], [ fx, 0 ], [ 0, fz ], [ - 0.9, - fz ], [ 0.9, - fz ] ];
	for ( const [ x, z ] of postsAt ) parts.cylinder( GALVANISED(), 0.03, fh, [ x, 0.15, z ], 10 );
	for ( const z of [ - fz, fz ] ) parts.rod( GALVANISED(), [ - fx, 0.15 + fh, z ], [ fx, 0.15 + fh, z ], 0.02, 8 );
	for ( const x of [ - fx, fx ] ) parts.rod( GALVANISED(), [ x, 0.15 + fh, - fz ], [ x, 0.15 + fh, fz ], 0.02, 8 );
	parts.box( mesh, [ 2 * fx, fh - 0.05, 0.005 ], [ 0, 0.2, fz ] );
	for ( const x of [ - fx, fx ] ) parts.box( mesh, [ 0.005, fh - 0.05, 2 * fz ], [ x, 0.2, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mesh, [ fx - 0.9, fh - 0.05, 0.005 ], [ s * ( 0.9 + fx ) / 2, 0.2, - fz ] );
	// The double gate between the middle posts: frames and mesh.
	for ( const s of [ - 1, 1 ] ) {

		const x0 = s * 0.04;
		const x1 = s * 0.86;
		for ( const y of [ 0.22, 0.15 + fh - 0.05 ] ) parts.rod( GALVANISED(), [ x0, y, - fz ], [ x1, y, - fz ], 0.018, 8 );
		for ( const x of [ x0, x1 ] ) parts.rod( GALVANISED(), [ x, 0.22, - fz ], [ x, 0.15 + fh - 0.05, - fz ], 0.018, 8 );
		parts.box( mesh, [ 0.8, fh - 0.15, 0.005 ], [ ( x0 + x1 ) / 2, 0.25, - fz ] );

	}

	sign( parts, 'regulator station danger', [ 384, 256 ], lettering( [ [ 'DANGER', 64 ], [ 'HIGH PRESSURE GAS', 36 ], [ 'NO SMOKING · NO OPEN FLAME', 24 ], [ 'EMERGENCY 1-800-555-0142', 24 ] ], { bg: '#ffffff', fg: '#b3201a', border: '#b3201a' } ),
		[ 0.6, 0.4 ], [ 0.45, 1.25, - fz - 0.02 ] );

	// The piping: riser up at the left, header across, two runs, header, and down at the right.
	const pr = 4.5 * IN / 2;
	const yLow = 0.55;
	const yHigh = 1.05;
	const [ xIn, xOut ] = [ - 1.55, 1.55 ];
	const zRuns = [ - 0.35, 0.55 ];
	parts.path( yellow, [ [ xIn, 0, 0.1 ], [ xIn, yLow, 0.1 ] ], pr, 14 );
	parts.path( yellow, [ [ xOut, yLow, 0.1 ], [ xOut, 0, 0.1 ] ], pr, 14 );
	for ( const x of [ xIn, xOut ] ) {

		parts.path( yellow, [ [ x, yLow, zRuns[ 0 ] ], [ x, yLow, zRuns[ 1 ] ] ], pr, 14 );
		parts.sphere( yellow, pr * 1.05, [ x, yLow, 0.1 ], [ 12, 8 ] );
		// Pipe supports under the headers.
		for ( const z of zRuns ) {

			parts.box( GALVANISED(), [ 0.1, yLow - pr - 0.15, 0.1 ], [ x, 0.15, z ] );
			parts.box( GALVANISED(), [ 0.25, 0.02, 0.12 ], [ x, yLow - pr - 0.02, z ] );

		}

	}

	// The filter on the inlet riser.
	parts.cylinder( yellow, 0.16, 0.5, [ xIn + 0.4, 0.3, 0.1 ], 18 );
	parts.cylinder( reg, 0.18, 0.06, [ xIn + 0.4, 0.8, 0.1 ], 18 );
	parts.rod( yellow, [ xIn, yLow, 0.1 ], [ xIn + 0.4, yLow, 0.1 ], pr, 14 );

	for ( const z of zRuns ) {

		parts.rod( yellow, [ xIn, yLow, z ], [ xOut, yLow, z ], pr, 14 );
		for ( const x of [ xIn, xOut ] ) parts.sphere( yellow, pr * 1.05, [ x, yLow, z ], [ 12, 8 ] );
		// Inlet and outlet plug valves with their wrench heads, and flanges.
		for ( const x of [ - 0.95, 0.95 ] ) {

			parts.box( valve, [ 0.24, 0.24, 0.2 ], [ x, yLow - 0.12, z ] );
			parts.rod( valve, [ x, yLow + 0.12, z ], [ x, yLow + 0.22, z ], 0.03, 8 );
			parts.box( BLACK(), [ 0.04, 0.04, 0.04 ], [ x, yLow + 0.22, z ] );
			for ( const dx of [ - 0.15, 0.15 ] ) parts.rod( yellow, [ x + dx - 0.015, yLow, z ], [ x + dx + 0.015, yLow, z ], pr + 0.035, 16 );

		}

		// The regulator: body in the line and its diaphragm dome above, a pilot and sensing line.
		parts.box( reg, [ 0.36, 0.3, 0.28 ], [ 0, yLow - 0.15, z ] );
		parts.cylinder( reg, 0.06, 0.2, [ 0, yLow + 0.15, z ], 10 );
		parts.cylinder( reg, 0.26, 0.12, [ 0, yLow + 0.35, z ], 24, 0.2 );
		parts.cylinder( reg, 0.2, 0.08, [ 0, yLow + 0.47, z ], 24, 0.05 );
		parts.box( reg, [ 0.12, 0.16, 0.1 ], [ 0.3, yLow + 0.18, z ] );
		parts.path( STEEL(), [ [ 0.3, yLow + 0.26, z ], [ 0.3, yHigh, z ], [ 0.75, yHigh, z ], [ 0.75, yLow + pr, z ] ], 0.008, 6 );

	}

	// The relief valve and vent stack at the back right, with a rain cap.
	const vx = 1.0;
	const vz = 1.15;
	parts.rod( yellow, [ xOut, yLow, zRuns[ 1 ] ], [ xOut, yLow, vz ], pr * 0.8, 12 );
	parts.rod( yellow, [ xOut, yLow, vz ], [ vx, yLow, vz ], pr * 0.8, 12 );
	parts.box( reg, [ 0.22, 0.3, 0.22 ], [ vx, yLow - 0.15, vz ] );
	parts.rod( yellow, [ vx, yLow + 0.15, vz ], [ vx, 3.0, vz ], 0.04, 12 );
	parts.cylinder( reg, 0.07, 0.06, [ vx, 3.0, vz ], 12, 0.02 );

	// Bollards at the front corners.
	for ( const s of [ - 1, 1 ] ) {

		parts.cylinder( yellow, 0.11, 1.2, [ s * ( w / 2 + 0.35 ), 0, - d / 2 - 0.35 ], 16 );
		parts.sphere( yellow, 0.11, [ s * ( w / 2 + 0.35 ), 1.2, - d / 2 - 0.35 ], [ 16, 8 ], [ 1, 0.5, 1 ] );

	}

	return parts.build();

}

// --- telecom cabinet --------------------------------------------------------------------------------

// A roadside fibre cabinet, 4 ft wide, 18 in deep and 5 ft high, on a precast plinth: two doors at
// the front with a lock and handles, louvres on the sides, a sloped lid with a drip edge, a label
// strip and a small handhole lid set in the ground in front.
function telecomCabinet() {

	const parts = new Parts();
	const concrete = mat( 0xa8a49c, { roughness: 0.95 } );
	const paint = mat( 0x6f7d6c, { roughness: 0.55, metalness: 0.25 } );
	const seam = mat( 0x56624f, { roughness: 0.6, metalness: 0.25 } );

	const [ w, d, h ] = [ 4 * FT, 18 * IN, 5 * FT ];
	const plinth = 0.25;
	parts.box( concrete, [ w + 0.2, plinth, d + 0.2 ], [ 0, 0, 0 ] );
	parts.box( paint, [ w, h - 0.05, d ], [ 0, plinth, 0 ] );
	parts.block( paint, [ w + 0.06, 0.04, d + 0.08 ], [ 0, plinth + h - 0.02, - 0.01 ], [ - 0.06, 0, 0 ] );

	// Two doors: seams, handles and the lock.
	parts.box( seam, [ 0.01, h - 0.2, 0.012 ], [ 0, plinth + 0.1, - d / 2 - 0.004 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( seam, [ w / 2 - 0.08, 0.01, 0.012 ], [ s * w / 4, plinth + 0.08, - d / 2 - 0.004 ] );
		parts.box( seam, [ w / 2 - 0.08, 0.01, 0.012 ], [ s * w / 4, plinth + h - 0.13, - d / 2 - 0.004 ] );
		parts.box( STEEL(), [ 0.03, 0.18, 0.04 ], [ s * 0.08, plinth + h * 0.5, - d / 2 - 0.02 ] );
		// Louvres on the side.
		for ( let i = 0; i < 6; i ++ ) parts.block( seam, [ 0.012, 0.025, d - 0.12 ], [ s * ( w / 2 + 0.006 ), plinth + h - 0.45 - i * 0.06, 0 ], [ 0.6, 0, 0 ] );

	}

	parts.cylinder( mat( 0xc9a227, { roughness: 0.4, metalness: 0.7 } ), 0.015, 0.02, [ 0.08, plinth + h * 0.5 + 0.15, - d / 2 - 0.03 ], 10 );
	sign( parts, 'telecom cabinet label', [ 384, 128 ], lettering( [ [ 'FIBRE OPTIC · CAB 27', 36 ], [ 'CALL BEFORE YOU DIG', 28 ] ], { bg: '#f2f0e6', fg: '#1d2a1c' } ),
		[ 0.42, 0.14 ], [ - w / 4 - 0.02, plinth + h - 0.35, - d / 2 - 0.012 ] );

	// The handhole lid in front, flush with the ground.
	parts.box( concrete, [ 0.75, 0.04, 0.5 ], [ 0, 0, - d / 2 - 0.6 ] );
	parts.box( mat( 0x55585a, { roughness: 0.7, metalness: 0.3 } ), [ 0.6, 0.045, 0.38 ], [ 0, 0, - d / 2 - 0.6 ] );

	return parts.build();

}

// --- corrugated steel pipe stack -------------------------------------------------------------------

// Three 36 in galvanised corrugated steel culvert pipes 20 ft long, 2⅔ × ½ in corrugations, two on
// the bottom and one nested on top, on timber dunnage with chocks. The pipes run along Z.
function cspStack() {

	const parts = new Parts();
	const galv = mat( 0xb4b8ba, { roughness: 0.4, metalness: 0.7 } );
	const inside = mat( 0x4a4d4f, { roughness: 0.7, metalness: 0.4, side: BackSide } );
	const timber = mat( 0x8c6a42, { roughness: 0.9 } );

	const length = 20 * FT;
	const r = 36 * IN / 2;
	const depth = 0.5 * IN;
	const pitch = 2.667 * IN;

	// One pipe as a lathe of the corrugation profile, turned to lie along Z.
	const profile = [];
	const waves = Math.round( length / pitch );
	for ( let i = 0; i <= waves * 4; i ++ ) {

		const t = i / ( waves * 4 );
		profile.push( new Vector2( r + depth / 2 * Math.sin( i * Math.PI / 2 ), - length / 2 + t * length ) );

	}

	const pipeAt = ( x, y ) => {

		const geometry = new LatheGeometry( profile, 32 );
		parts.add( galv, geometry, _m.makeRotationX( Math.PI / 2 ).setPosition( x, y, 0 ) );
		// The inside, darker, seen down the bore.
		parts.rod( inside, [ x, y, - length / 2 ], [ x, y, length / 2 ], r - depth / 2 - 0.004, 32, true );

	};

	const dunnage = 0.1;
	const outer = r + depth / 2;
	const gap = 0.05;
	for ( const s of [ - 1, 1 ] ) pipeAt( s * ( outer + gap / 2 ), dunnage + outer );
	pipeAt( 0, dunnage + outer + Math.sqrt( ( 2 * outer ) ** 2 - ( outer + gap / 2 ) ** 2 ) );

	// Dunnage under the pipes and chocks nailed at the outside.
	for ( const z of [ - length / 2 + 0.9, 0, length / 2 - 0.9 ] ) {

		parts.box( timber, [ 4 * outer + 0.6, dunnage, 0.1 ], [ 0, 0, z ] );
		for ( const s of [ - 1, 1 ] ) parts.block( timber, [ 0.12, 0.12, 0.1 ], [ s * ( 2 * outer + gap / 2 + 0.02 ), dunnage + 0.05, z ], [ 0, 0, s * 0.6 ] );

	}

	return parts.build();

}

// --- noise, dust and vibration monitor -------------------------------------------------------------

// A boundary monitoring station: a galvanised tripod with a 10 ft mast carrying the sound level
// meter's microphone in its windscreen on an arm, a white dust monitor enclosure with its sample
// inlet head on top, a small solar panel facing -Z and a cellular antenna; a battery box chained
// to the tripod, and a seismograph on the ground beside it with its geophone and cable.
function noiseDustMonitor() {

	const parts = new Parts();
	const white = mat( 0xeef0ee, { roughness: 0.45 } );
	const grey = mat( 0x55595c, { roughness: 0.6, metalness: 0.3 } );
	const foam = mat( 0x2a2c2e, { roughness: 1 } );
	const cable = mat( 0x1c1c1c, { roughness: 0.8 } );
	const cell = mat( 0x1a2a4a, { roughness: 0.25, metalness: 0.5 } );

	const mast = 10 * FT;
	const head = 1.3;
	// The tripod legs, spread to a 1.6 m triangle, and the mast.
	for ( let i = 0; i < 3; i ++ ) {

		const a = Math.PI / 2 + i * Math.PI * 2 / 3;
		const foot = [ Math.cos( a ) * 0.8, 0, - Math.sin( a ) * 0.8 ];
		parts.rod( GALVANISED(), foot, [ 0, head, 0 ], 0.02, 8 );
		parts.cylinder( RUBBER(), 0.04, 0.03, foot, 10 );
		parts.rod( GALVANISED(), [ foot[ 0 ] * 0.5, 0.65, foot[ 2 ] * 0.5 ], [ 0, 0.55, 0 ], 0.012, 6 );

	}

	parts.cylinder( GALVANISED(), 0.03, mast - head + 0.2, [ 0, head - 0.2, 0 ], 12 );

	// The dust monitor enclosure on the mast at chest height, facing -Z, and its inlet up the mast.
	const ey = 1.35;
	parts.box( white, [ 0.4, 0.5, 0.25 ], [ 0, ey, - 0.16 ] );
	parts.box( grey, [ 0.36, 0.08, 0.005 ], [ 0, ey + 0.35, - 0.288 ] );
	parts.box( GLASS(), [ 0.16, 0.08, 0.005 ], [ 0, ey + 0.22, - 0.288 ] );
	parts.rod( grey, [ 0.12, ey + 0.5, - 0.16 ], [ 0.12, 2.1, - 0.16 ], 0.015, 8 );
	parts.cylinder( grey, 0.06, 0.04, [ 0.12, 2.1, - 0.16 ], 14 );
	parts.cylinder( white, 0.08, 0.06, [ 0.12, 2.14, - 0.16 ], 16, 0.07 );
	parts.cylinder( grey, 0.085, 0.02, [ 0.12, 2.2, - 0.16 ], 16 );

	// The microphone on an arm off the top of the mast, in a windscreen ball, and the antenna.
	parts.rod( GALVANISED(), [ 0, mast - 0.1, 0 ], [ 0.45, mast - 0.1, 0 ], 0.012, 8 );
	parts.rod( grey, [ 0.45, mast - 0.1, 0 ], [ 0.45, mast + 0.05, 0 ], 0.01, 8 );
	parts.sphere( foam, 0.05, [ 0.45, mast + 0.1, 0 ], [ 14, 10 ] );
	parts.rod( BLACK(), [ 0, mast + 0.2, 0 ], [ 0, mast + 0.55, 0 ], 0.012, 8 );
	parts.box( grey, [ 0.12, 0.12, 0.08 ], [ - 0.08, mast - 0.6, - 0.06 ] );

	// A solar panel on a bracket below the top, tilted to face -Z.
	const sy = mast - 0.85;
	parts.rod( GALVANISED(), [ 0, sy, 0 ], [ 0, sy, - 0.18 ], 0.015, 8 );
	parts.block( grey, [ 0.6, 0.45, 0.03 ], [ 0, sy, - 0.22 ], [ - 0.6, 0, 0 ] );
	parts.block( cell, [ 0.56, 0.41, 0.005 ], [ 0, sy - 0.009, - 0.238 ], [ - 0.6, 0, 0 ] );

	// The battery box at the foot, a cable up the mast, and its chain.
	parts.box( mat( 0x2b2d2f, { roughness: 0.7 } ), [ 0.45, 0.32, 0.3 ], [ 0.25, 0, 0.25 ] );
	parts.path( cable, [ [ 0.25, 0.32, 0.12 ], [ 0.05, 0.6, 0.03 ], [ 0.03, ey, 0.03 ] ], 0.008, 6 );

	// The seismograph on the ground to the left, its geophone and cable.
	parts.box( mat( 0xd9a521, { roughness: 0.5 } ), [ 0.38, 0.18, 0.3 ], [ - 0.9, 0, - 0.3 ] );
	parts.box( BLACK(), [ 0.3, 0.01, 0.2 ], [ - 0.9, 0.18, - 0.3 ] );
	parts.cylinder( mat( 0x8a3a2a, { roughness: 0.5, metalness: 0.3 } ), 0.045, 0.09, [ - 1.4, 0, - 0.7 ], 14 );
	parts.path( cable, [ [ - 1.08, 0.05, - 0.4 ], [ - 1.25, 0.02, - 0.55 ], [ - 1.37, 0.06, - 0.68 ] ], 0.006, 6, false );

	return parts.build();

}

// --- drinking water station ------------------------------------------------------------------------

// A hydration point for hot weather: a 6 ft folding table with two orange 5 gal insulated coolers
// on it, each with its tap at the front (-Z), a cup dispenser, a sleeve of cups and a bin beside
// it, a STAY HYDRATED sign, and a market umbrella through a weighted base for shade.
function drinkingWater() {

	const parts = new Parts();
	const top = mat( 0xe8e6e0, { roughness: 0.6 } );
	const orange = mat( 0xe46a1e, { roughness: 0.5 } );
	const lid = mat( 0xf2f2ee, { roughness: 0.5 } );
	const canopy = mat( 0x2f6aa8, { roughness: 0.7, side: DoubleSide } );

	const [ w, d, h ] = [ 6 * FT, 30 * IN, 29 * IN ];
	parts.box( top, [ w, 0.04, d ], [ 0, h - 0.04, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		// Folding legs, splayed a little, and their cross brace.
		for ( const sz of [ - 1, 1 ] ) parts.rod( STEEL(), [ s * ( w / 2 - 0.2 ), 0, sz * ( d / 2 - 0.08 ) ], [ s * ( w / 2 - 0.25 ), h - 0.04, sz * ( d / 2 - 0.1 ) ], 0.012, 8 );
		parts.rod( STEEL(), [ s * ( w / 2 - 0.2 ), 0.08, - d / 2 + 0.08 ], [ s * ( w / 2 - 0.2 ), 0.08, d / 2 - 0.08 ], 0.01, 6 );

	}

	// Two coolers with lids, handles and taps.
	for ( const x of [ - 0.45, 0.15 ] ) {

		const r = 0.17;
		parts.cylinder( orange, r, 0.42, [ x, h, 0.02 ], 24 );
		parts.cylinder( lid, r + 0.005, 0.07, [ x, h + 0.42, 0.02 ], 24 );
		parts.cylinder( lid, 0.07, 0.04, [ x, h + 0.49, 0.02 ], 16 );
		for ( const s of [ - 1, 1 ] ) parts.box( BLACK(), [ 0.03, 0.12, 0.05 ], [ x + s * ( r + 0.01 ), h + 0.28, 0.02 ] );
		parts.box( lid, [ 0.05, 0.05, 0.06 ], [ x, h + 0.05, 0.02 - r - 0.02 ] );
		parts.box( BLACK(), [ 0.02, 0.03, 0.03 ], [ x, h + 0.09, 0.02 - r - 0.045 ] );

	}

	// A cup dispenser on a post at the right end, a sleeve of cups and a small bin under the table.
	parts.cylinder( mat( 0xcfd2d4, { roughness: 0.4, metalness: 0.5 } ), 0.045, 0.38, [ 0.6, h, - 0.05 ], 16 );
	parts.cylinder( mat( 0xf6f2e4, { roughness: 0.7 } ), 0.04, 0.05, [ 0.6, h - 0.05, - 0.05 ], 16, 0.035 );
	parts.cylinder( mat( 0xf6f2e4, { roughness: 0.7 } ), 0.04, 0.2, [ 0.75, h, 0.15 ], 14, 0.045 );
	parts.cylinder( mat( 0x2a5ea8, { roughness: 0.6 } ), 0.18, 0.55, [ w / 2 + 0.3, 0, 0 ], 18, 0.2 );

	// The sign on a board on the front edge.
	sign( parts, 'drinking water sign', [ 512, 160 ], lettering( [ [ 'DRINKING WATER', 54 ], [ 'STAY HYDRATED · A CUP EVERY 15 MIN', 22 ] ], { bg: '#ffffff', fg: '#1d4f91', border: '#1d4f91' } ),
		[ 0.7, 0.22 ], [ - 0.15, h - 0.16, - d / 2 - 0.01 ] );
	parts.box( top, [ 0.72, 0.24, 0.01 ], [ - 0.15, h - 0.28, - d / 2 + 0.0 ] );

	// The umbrella behind the table: a weighted base, a pole and an eight-panel canopy.
	const [ ux, uz ] = [ 0, d / 2 + 0.25 ];
	const uy = 2.3;
	const ur = 1.35;
	parts.cylinder( BLACK(), 0.28, 0.08, [ ux, 0, uz ], 20 );
	parts.rod( lid, [ ux, 0.08, uz ], [ ux, uy + 0.3, uz ], 0.02, 10 );
	for ( let i = 0; i < 8; i ++ ) {

		const a0 = i / 8 * Math.PI * 2;
		const a1 = ( i + 1 ) / 8 * Math.PI * 2;
		const tip = [ ux, uy + 0.3, uz ];
		const p0 = [ ux + Math.cos( a0 ) * ur, uy, uz + Math.sin( a0 ) * ur ];
		const p1 = [ ux + Math.cos( a1 ) * ur, uy, uz + Math.sin( a1 ) * ur ];
		triangle( parts, canopy, tip, p0, p1 );
		parts.rod( lid, [ ux, uy + 0.29, uz ], p0, 0.006, 4 );

	}

	return parts.build();

}
