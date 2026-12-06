import { CircleGeometry, PlaneGeometry, Matrix4 } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { RAIL_X } from './site-extras.js';

// More pieces the library was missing, built in code at real North American sizes (no brands):
// a smoking shelter, a two-person boot wash and an AED cabinet on a post for the site's welfare
// area; a packaged sewage lift station and a precast L-shaped retaining wall unit for a civil job;
// a general service tank car and a hand-pushed track trolley for a rail job; and a food truck, a
// cluster mailbox and a slatted street litter bin for the street round the site. Like the other
// built-in pieces each stands on y = 0 with its front facing -Z (+X is its right). The tank car's
// and the trolley's wheels sit on the rails of a track panel placed at the same heading.

const _m = new Matrix4();

export const SERVICES_STREET_RAIL_ITEMS = [
	{ id: 'smoking-shelter', name: 'Smoking shelter, steel and polycarbonate (10 × 5 ft, bench and butt bin)', category: 'Site services',
		keywords: 'smoking shelter smoking area designated smoking hut smoke shack cigarette shelter butt bin ash receptacle bench welfare polycarbonate canopy',
		build: smokingShelter },
	{ id: 'boot-wash-station', name: 'Boot wash station, 2-person (brushes, spray lance, 50 gal tank)', category: 'Site services',
		keywords: 'boot wash boot cleaner boot scrubber boot brush wash station mud wellington biosecurity wheel wash pedestrian cleaning grate tank',
		build: bootWash },
	{ id: 'aed-cabinet-post', name: 'AED defibrillator cabinet on post (6 ft, alarmed, with strobe)', category: 'Site services',
		keywords: 'aed defibrillator automated external defibrillator cabinet first aid heart cpr emergency post station strobe medical',
		build: aedPost },
	{ id: 'lift-station-duplex', name: 'Sewage lift station, duplex (6 ft wet well, valve vault, control panel)', category: 'Utilities',
		keywords: 'lift station pump station sewage pumping station wet well valve vault duplex submersible pumps control panel alarm beacon force main hatch wastewater',
		build: liftStation },
	{ id: 'l-wall-precast-2m', name: 'Precast L-shaped retaining wall unit (2 m high, 1 m wide, ~1.5 t)', category: 'Materials',
		keywords: 'l wall l-shaped retaining wall precast l unit cantilever wall unit storage bay wall bunker wall push wall stockpile bay precast concrete',
		build: lWall },
	{ id: 'tank-car-30k', name: 'Tank car, general service (30,000 gal, 59 ft, non-insulated)', category: 'Rail',
		keywords: 'tank car tanker railcar rail tank car wagon dot-111 general service tank liquid fuel chemical oil train bogies trucks manway',
		build: tankCar },
	{ id: 'track-trolley', name: 'Track trolley, hand-pushed (8 × 5 ft deck, 1 t)', category: 'Rail',
		keywords: 'track trolley rail trolley push trolley rail cart pump trolley lorry track maintenance flat trolley materials cart rail dolly',
		build: trackTrolley },
	{ id: 'food-truck', name: 'Food truck (21 ft step van, serving window and awning)', category: 'Vehicles',
		keywords: 'food truck catering truck lunch truck roach coach canteen van mobile kitchen food trailer coffee truck serving window awning street vendor',
		build: foodTruck },
	{ id: 'cluster-mailbox', name: 'Cluster mailbox unit (16 doors, 2 parcel lockers, on pedestal)', category: 'Landscaping & site context',
		keywords: 'cluster mailbox cbu cluster box unit mailboxes community mailbox postal parcel locker pedestal streetscape subdivision',
		build: clusterMailbox },
	{ id: 'litter-bin-slatted', name: 'Street litter bin, slatted steel (32 gal, domed lid)', category: 'Waste',
		keywords: 'litter bin trash can garbage can waste receptacle street furniture public bin slatted steel park bin sidewalk streetscape',
		build: litterBin },
];

const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );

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

// --- smoking shelter -------------------------------------------------------------------------------

// A galvanised and green powder-coated shelter 10 ft wide and 5 ft deep, open at the front (-Z):
// four posts on base plates, clear polycarbonate back and side panels in frames, a monopitch roof
// falling to the back with a fascia board reading SMOKING AREA, a slatted bench along the back
// and a post-mounted butt bin by the opening.
function smokingShelter() {

	const parts = new Parts();
	const frame = mat( 0x2f5a3c, { roughness: 0.5, metalness: 0.35 } );
	const poly = mat( 0xd9e6ea, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.35 } );
	const roof = mat( 0xc8d2d4, { roughness: 0.25, transparent: true, opacity: 0.7 } );
	const slat = mat( 0x9a6a3e, { roughness: 0.8 } );

	const [ w, d ] = [ 10 * FT, 5 * FT ];
	const [ hFront, hBack ] = [ 2.35, 2.15 ];
	const post = 0.08;
	const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ];
	for ( const [ sx, sz ] of corners ) {

		const [ x, z ] = [ sx * ( w / 2 - post / 2 ), sz * ( d / 2 - post / 2 ) ];
		const h = sz < 0 ? hFront : hBack;
		parts.box( frame, [ post, h, post ], [ x, 0, z ] );
		parts.box( GALVANISED(), [ 0.2, 0.012, 0.2 ], [ x, 0, z ] );

	}

	// A middle post at the back, rails top and bottom of the panels and the panels themselves.
	parts.box( frame, [ post, hBack, post ], [ 0, 0, d / 2 - post / 2 ] );
	const bottom = 0.15;
	for ( const y of [ bottom, hBack - 0.1 ] ) {

		parts.box( frame, [ w, 0.05, 0.05 ], [ 0, y, d / 2 - post / 2 ] );
		for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.05, 0.05, d ], [ s * ( w / 2 - post / 2 ), y, 0 ] );

	}

	parts.box( poly, [ w - 0.1, hBack - 0.1 - bottom - 0.05, 0.008 ], [ 0, bottom + 0.05, d / 2 - post / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( poly, [ 0.008, hBack - 0.1 - bottom - 0.05, d - 0.12 ], [ s * ( w / 2 - post / 2 ), bottom + 0.05, 0 ] );
		// The side panels' middle rail.
		parts.box( frame, [ 0.04, 0.04, d ], [ s * ( w / 2 - post / 2 ), 1.1, 0 ] );

	}

	parts.box( frame, [ w, 0.04, 0.04 ], [ 0, 1.1, d / 2 - post / 2 ] );

	// The roof: a sloped sheet with rafters, and a fascia board along the front.
	const slope = Math.atan2( hFront - hBack, d );
	const roofLength = Math.hypot( d + 0.3, hFront - hBack );
	const mid = ( hFront + hBack ) / 2;
	parts.block( roof, [ w + 0.2, 0.012, roofLength ], [ 0, mid + 0.07, - 0.05 ], [ slope, 0, 0 ] );
	for ( let i = 0; i <= 4; i ++ ) parts.block( frame, [ 0.05, 0.08, roofLength ], [ - w / 2 + 0.04 + i * ( w - 0.08 ) / 4, mid + 0.02, - 0.05 ], [ slope, 0, 0 ] );
	parts.box( frame, [ w + 0.1, 0.25, 0.04 ], [ 0, hFront - 0.15, - d / 2 - 0.02 ] );
	sign( parts, 'smoking shelter fascia', [ 1024, 96 ], lettering( [ [ 'DESIGNATED SMOKING AREA', 62 ] ], { bg: '#2f5a3c', fg: '#ffffff' } ),
		[ 2.4, 0.2 ], [ 0, hFront - 0.025, - d / 2 - 0.042 ] );

	// The bench along the back: two brackets off the posts and three slats.
	for ( const x of [ - 1.1, 0, 1.1 ] ) {

		parts.box( frame, [ 0.05, 0.42, 0.05 ], [ x, 0, d / 2 - 0.4 ] );
		parts.box( frame, [ 0.05, 0.04, 0.38 ], [ x, 0.42, d / 2 - 0.27 ] );

	}

	for ( let i = 0; i < 3; i ++ ) parts.box( slat, [ w - 0.6, 0.03, 0.1 ], [ 0, 0.46, d / 2 - 0.42 + i * 0.12 ] );

	// A butt bin on a short post by the front left corner, and a no-litter plate on it.
	const binX = - w / 2 + 0.35;
	const binZ = - d / 2 - 0.35;
	parts.cylinder( frame, 0.03, 0.85, [ binX, 0, binZ ], 10 );
	parts.box( GALVANISED(), [ 0.18, 0.012, 0.18 ], [ binX, 0, binZ ] );
	parts.cylinder( mat( 0x23272a, { roughness: 0.5, metalness: 0.4 } ), 0.11, 0.42, [ binX, 0.75, binZ ], 16 );
	parts.cylinder( GALVANISED(), 0.12, 0.08, [ binX, 1.17, binZ ], 16, 0.06 );
	parts.cylinder( BLACK(), 0.035, 0.02, [ binX, 1.25, binZ ], 10 );

	return parts.build();

}

// --- boot wash station -----------------------------------------------------------------------------

// A two-person boot wash on a steel tray 5 ft wide: two bays with a sole brush in the floor and
// side brushes either side, a grated tread, a handrail frame round the back and sides with the
// BOOT WASH sign, a 50 gal poly water tank behind, a small pump box and a spray lance on a hook.
function bootWash() {

	const parts = new Parts();
	const blue = mat( 0x2a5ea8, { roughness: 0.5, metalness: 0.3 } );
	const bristle = mat( 0x1e2224, { roughness: 1 } );
	const grate = mat( 0x8d9296, { roughness: 0.5, metalness: 0.6 } );
	const tank = mat( 0xe8e6dc, { roughness: 0.6 } );
	const hose = mat( 0xd4a017, { roughness: 0.6 } );

	const [ w, d ] = [ 1.5, 0.75 ];
	// The tray with a drain lip, and the grated tread over it.
	parts.box( blue, [ w, 0.14, d ], [ 0, 0, 0 ] );
	parts.box( grate, [ w - 0.08, 0.02, d - 0.08 ], [ 0, 0.14, 0 ] );
	for ( let i = 1; i < 14; i ++ ) parts.box( mat( 0x3a3e41, { roughness: 0.7 } ), [ 0.008, 0.021, d - 0.1 ], [ - w / 2 + 0.04 + i * ( w - 0.08 ) / 14, 0.14, 0 ] );
	parts.cylinder( BLACK(), 0.03, 0.06, [ w / 2 + 0.03, 0.02, 0.2 ], 10 );

	// Two bays: a sole brush lying across under the boots, and an upright side brush either side.
	for ( const bx of [ - w / 4, w / 4 ] ) {

		parts.box( blue, [ 0.5, 0.04, 0.32 ], [ bx, 0.16, 0.05 ] );
		parts.box( bristle, [ 0.44, 0.08, 0.26 ], [ bx, 0.2, 0.05 ] );
		for ( const s of [ - 1, 1 ] ) {

			parts.box( blue, [ 0.04, 0.3, 0.34 ], [ bx + s * 0.25, 0.16, 0.05 ] );
			parts.box( bristle, [ 0.06, 0.24, 0.3 ], [ bx + s * 0.2, 0.19, 0.05 ] );

		}

	}

	// The rail frame round the back and sides, its top rail at 1.05 m, and the sign on the back.
	const rail = 1.05;
	const back = d / 2 - 0.05;
	for ( const x of [ - w / 2 + 0.03, w / 2 - 0.03 ] ) {

		parts.rod( GALVANISED(), [ x, 0.14, back ], [ x, rail, back ], 0.022, 10 );
		parts.rod( GALVANISED(), [ x, 0.14, - d / 2 + 0.05 ], [ x, rail - 0.1, - d / 2 + 0.05 ], 0.022, 10 );
		parts.path( GALVANISED(), [ [ x, rail - 0.1, - d / 2 + 0.05 ], [ x, rail, - d / 2 + 0.2 ], [ x, rail, back ] ], 0.022, 10 );

	}

	parts.rod( GALVANISED(), [ - w / 2 + 0.03, rail, back ], [ w / 2 - 0.03, rail, back ], 0.022, 10 );
	parts.rod( GALVANISED(), [ - w / 2 + 0.03, 0.62, back ], [ w / 2 - 0.03, 0.62, back ], 0.018, 10 );
	parts.box( mat( 0xf4f4f0, { roughness: 0.6 } ), [ 0.8, 0.28, 0.01 ], [ 0, 0.68, back + 0.03 ] );
	sign( parts, 'boot wash sign', [ 512, 180 ], lettering( [ [ 'BOOT WASH', 64 ], [ 'CLEAN BOOTS BEFORE LEAVING SITE', 26 ] ], { bg: '#ffffff', fg: '#1d4f91', border: '#1d4f91' } ),
		[ 0.78, 0.26 ], [ 0, 0.82, back + 0.022 ] );

	// The tank behind on its own stand, a pump box, and the lance hung on the right post.
	const tz = d / 2 + 0.42;
	parts.box( GALVANISED(), [ 0.7, 0.3, 0.6 ], [ 0, 0, tz ] );
	parts.cylinder( tank, 0.3, 0.78, [ 0, 0.3, tz ], 20 );
	parts.cylinder( tank, 0.3, 0.06, [ 0, 1.08, tz ], 20, 0.24 );
	parts.cylinder( BLACK(), 0.1, 0.04, [ 0, 1.14, tz ], 14 );
	parts.box( mat( 0x30343a, { roughness: 0.6, metalness: 0.3 } ), [ 0.25, 0.22, 0.2 ], [ 0.5, 0.14, tz - 0.05 ] );
	parts.path( hose, [ [ 0.5, 0.3, tz - 0.15 ], [ 0.6, 0.5, d / 2 ], [ w / 2 - 0.03, 0.85, back - 0.05 ] ], 0.012, 6 );
	parts.rod( mat( 0x23272a, { roughness: 0.5, metalness: 0.4 } ), [ w / 2 + 0.03, 0.4, back - 0.05 ], [ w / 2 + 0.03, 0.85, back - 0.05 ], 0.015, 8 );
	parts.rod( hose, [ w / 2 + 0.03, 0.4, back - 0.05 ], [ w / 2 - 0.03, 0.85, back - 0.05 ], 0.01, 6 );

	return parts.build();

}

// --- AED cabinet on a post -------------------------------------------------------------------------

// A galvanised 4 in square post 6 ft high on a base plate, a green alarmed AED cabinet with a
// window at chest height facing -Z, the AED heart sign above it and a strobe on top.
function aedPost() {

	const parts = new Parts();
	const green = mat( 0x1f8a4c, { roughness: 0.45, metalness: 0.2 } );
	const height = 6 * FT;
	const post = 4 * IN;

	parts.box( GALVANISED(), [ 0.3, 0.015, 0.3 ], [ 0, 0, 0 ] );
	for ( const [ x, z ] of [ [ - 0.11, - 0.11 ], [ 0.11, - 0.11 ], [ - 0.11, 0.11 ], [ 0.11, 0.11 ] ] ) parts.cylinder( STEEL(), 0.01, 0.03, [ x, 0.015, z ], 6 );
	parts.box( GALVANISED(), [ post, height, post ], [ 0, 0, 0 ] );

	// The cabinet, its door frame, window and the AED inside.
	const [ cw, ch, cd ] = [ 0.42, 0.46, 0.2 ];
	const cz = - post / 2 - cd / 2;
	const cy = 1.05;
	parts.box( green, [ cw, ch, cd ], [ 0, cy, cz ] );
	parts.box( mat( 0x18733f, { roughness: 0.45, metalness: 0.2 } ), [ cw - 0.03, ch - 0.03, 0.02 ], [ 0, cy + 0.015, cz - cd / 2 - 0.01 ] );
	parts.box( GLASS(), [ cw - 0.12, ch - 0.2, 0.005 ], [ 0, cy + 0.12, cz - cd / 2 - 0.022 ] );
	parts.box( mat( 0xf2c230, { roughness: 0.5 } ), [ 0.22, 0.2, 0.06 ], [ 0, cy + 0.12, cz - 0.03 ] );
	parts.box( STEEL(), [ 0.03, 0.1, 0.03 ], [ cw / 2 - 0.05, cy + 0.15, cz - cd / 2 - 0.035 ] );
	sign( parts, 'aed cabinet label', [ 256, 64 ], lettering( [ [ 'AED · OPEN IN EMERGENCY', 24 ] ], { bg: '#ffffff', fg: '#1f8a4c' } ),
		[ cw - 0.1, 0.06 ], [ 0, cy + 0.05, cz - cd / 2 - 0.023 ] );

	// The AED sign above: a white heart with a lightning bolt on green.
	const signY = 1.68;
	parts.box( GALVANISED(), [ 0.32, 0.32, 0.01 ], [ 0, signY - 0.16, - post / 2 - 0.005 ] );
	sign( parts, 'aed sign heart', [ 256, 256 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#1f8a4c';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#ffffff';
		ctx.beginPath();
		ctx.moveTo( w * 0.5, h * 0.78 );
		ctx.bezierCurveTo( w * 0.1, h * 0.5, w * 0.12, h * 0.18, w * 0.32, h * 0.2 );
		ctx.bezierCurveTo( w * 0.42, h * 0.21, w * 0.48, h * 0.28, w * 0.5, h * 0.33 );
		ctx.bezierCurveTo( w * 0.52, h * 0.28, w * 0.58, h * 0.21, w * 0.68, h * 0.2 );
		ctx.bezierCurveTo( w * 0.88, h * 0.18, w * 0.9, h * 0.5, w * 0.5, h * 0.78 );
		ctx.fill();
		ctx.fillStyle = '#1f8a4c';
		ctx.beginPath();
		[ [ 0.54, 0.26 ], [ 0.4, 0.5 ], [ 0.5, 0.5 ], [ 0.44, 0.7 ], [ 0.62, 0.43 ], [ 0.52, 0.43 ], [ 0.58, 0.26 ] ].forEach( ( [ x, y ], i ) => i ? ctx.lineTo( x * w, y * h ) : ctx.moveTo( x * w, y * h ) );
		ctx.fill();
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 40px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'AED', w / 2, h * 0.94 );

	}, [ 0.3, 0.3 ], [ 0, signY, - post / 2 - 0.011 ] );

	// A strobe on top.
	parts.box( GALVANISED(), [ 0.12, 0.02, 0.12 ], [ 0, height, 0 ] );
	parts.cylinder( mat( 0xe23b2e, { roughness: 0.3, transparent: true, opacity: 0.85, emissive: 0x501010 } ), 0.045, 0.1, [ 0, height + 0.02, 0 ], 14 );

	return parts.build();

}

// --- packaged sewage lift station ------------------------------------------------------------------

// What shows above grade of a duplex lift station: the 6 ft wet well's top slab (8 ft square) with
// an aluminium access hatch over the pumps and a vent gooseneck, the valve vault's slab (6 × 4 ft)
// in front with its own hatch and a bypass connection, and the control panel on a galvanised strut
// rack facing -Z, with a disconnect, an alarm beacon and a light, conduit going down into the well.
function liftStation() {

	const parts = new Parts();
	const concrete = CONCRETE();
	const alu = mat( 0xb8bcbf, { roughness: 0.35, metalness: 0.7 } );
	const panel = mat( 0xd8dad6, { roughness: 0.45, metalness: 0.35 } );
	const ductile = mat( 0x2b3a5c, { roughness: 0.6, metalness: 0.3 } );

	const slab = 0.2;
	// The wet well: its top slab over a short ring of the riser showing above the ground.
	const well = 8 * FT;
	const wz = 0.9;
	parts.cylinder( concrete, 2.24 / 2, 0.08, [ 0, 0, wz ], 32 );
	parts.box( concrete, [ well, slab, well ], [ 0, 0.08, wz ] );
	// A 36 × 48 in hatch, its hinges at the back and a lifting handle, and a recessed lock.
	parts.box( alu, [ 36 * IN + 0.1, 0.03, 48 * IN + 0.1 ], [ 0, 0.08 + slab, wz ] );
	for ( let i = 0; i < 12; i ++ ) parts.box( mat( 0xa3a7aa, { roughness: 0.5, metalness: 0.7 } ), [ 36 * IN - 0.05, 0.004, 0.02 ], [ 0, 0.11 + slab, wz - 0.55 + i * 0.1 ] );
	for ( const x of [ - 0.3, 0.3 ] ) parts.box( STEEL(), [ 0.12, 0.04, 0.05 ], [ x, 0.08 + slab, wz + 0.66 ] );
	parts.box( STEEL(), [ 0.18, 0.02, 0.04 ], [ 0, 0.11 + slab, wz - 0.5 ] );
	// The vent gooseneck at the back corner with its screen.
	const vx = well / 2 - 0.3;
	const vz = wz + well / 2 - 0.3;
	parts.cylinder( ductile, 0.08, 1.0, [ vx, 0.28, vz ], 14 );
	parts.path( ductile, [ [ vx, 1.25, vz ], [ vx, 1.42, vz ], [ vx, 1.42, vz - 0.22 ], [ vx, 1.25, vz - 0.22 ] ], 0.08, 14 );
	parts.cylinder( mat( 0x5a5e60, { roughness: 0.8, metalness: 0.4 } ), 0.085, 0.03, [ vx, 1.22, vz - 0.22 ], 14 );

	// The valve vault in front: its slab, a 30 × 36 in hatch and the bypass pump connection.
	const vaultZ = wz - well / 2 - 0.65;
	parts.box( concrete, [ 6 * FT, slab + 0.08, 4 * FT ], [ - 0.4, 0, vaultZ ] );
	parts.box( alu, [ 30 * IN + 0.08, 0.03, 36 * IN + 0.08 ], [ - 0.6, slab + 0.08, vaultZ ] );
	for ( let i = 0; i < 9; i ++ ) parts.box( mat( 0xa3a7aa, { roughness: 0.5, metalness: 0.7 } ), [ 30 * IN - 0.05, 0.004, 0.02 ], [ - 0.6, slab + 0.11, vaultZ - 0.4 + i * 0.1 ] );
	parts.path( ductile, [ [ 0.6, slab + 0.08, vaultZ ], [ 0.6, 0.55, vaultZ ], [ 0.6, 0.55, vaultZ - 0.25 ] ], 0.06, 12 );
	parts.rod( mat( 0x7a6a2a, { roughness: 0.4, metalness: 0.7 } ), [ 0.6, 0.55, vaultZ - 0.25 ], [ 0.6, 0.55, vaultZ - 0.35 ], 0.07, 12 );
	parts.rod( BLACK(), [ 0.6, 0.55, vaultZ - 0.35 ], [ 0.6, 0.55, vaultZ - 0.38 ], 0.075, 12 );

	// The control panel rack beside the well, on the right, facing -Z.
	const px = well / 2 + 0.75;
	const pz = wz - 0.2;
	for ( const x of [ px - 0.55, px + 0.55 ] ) {

		parts.cylinder( concrete, 0.15, 0.1, [ x, 0, pz ], 14 );
		parts.box( GALVANISED(), [ 0.042, 2.1, 0.042 ], [ x, 0.1, pz ] );

	}

	for ( const y of [ 0.6, 1.9 ] ) parts.box( GALVANISED(), [ 1.3, 0.042, 0.042 ], [ px, y, pz ] );
	// The main enclosure (36 × 30 × 12 in), its door seam, handle and a pilot light row.
	const ez = pz - 0.021 - 0.15;
	parts.box( panel, [ 0.9, 0.76, 0.3 ], [ px - 0.1, 0.95, ez ] );
	parts.box( mat( 0xc9ccc8, { roughness: 0.45, metalness: 0.35 } ), [ 0.86, 0.72, 0.012 ], [ px - 0.1, 0.97, ez - 0.156 ] );
	parts.box( STEEL(), [ 0.03, 0.14, 0.03 ], [ px + 0.28, 1.25, ez - 0.17 ] );
	for ( let i = 0; i < 4; i ++ ) parts.cylinder( mat( [ 0x2fa44a, 0x2fa44a, 0xe2a32b, 0xd03a2c ][ i ], { roughness: 0.3, emissive: [ 0x103010, 0x103010, 0x302010, 0x301010 ][ i ] } ), 0.018, 0.02, [ px - 0.38 + i * 0.1, 1.55, ez - 0.17 ], 10 );
	sign( parts, 'lift station panel label', [ 512, 96 ], lettering( [ [ 'LIFT STATION No. 3 · PUMP CONTROL', 30 ] ], { bg: '#ffffff', fg: '#111111', border: '#111111' } ),
		[ 0.6, 0.11 ], [ px - 0.15, 1.4, ez - 0.163 ] );
	// The disconnect beside it, the alarm beacon and horn on top, and a light.
	parts.box( mat( 0x6c7275, { roughness: 0.5, metalness: 0.4 } ), [ 0.25, 0.4, 0.18 ], [ px + 0.5, 1.0, pz - 0.111 ] );
	parts.box( mat( 0xc23a2a, { roughness: 0.4 } ), [ 0.04, 0.12, 0.05 ], [ px + 0.6, 1.2, pz - 0.22 ] );
	parts.box( GALVANISED(), [ 0.1, 0.25, 0.04 ], [ px - 0.3, 1.9, pz ] );
	parts.cylinder( mat( 0xd13a2a, { roughness: 0.3, transparent: true, opacity: 0.85, emissive: 0x501010 } ), 0.07, 0.18, [ px - 0.3, 2.15, pz ], 16 );
	parts.box( BLACK(), [ 0.14, 0.12, 0.14 ], [ px + 0.15, 1.95, pz ] );
	parts.box( mat( 0xfff3c0, { roughness: 0.3, emissive: 0x806020 } ), [ 0.12, 0.02, 0.12 ], [ px + 0.15, 1.94, pz - 0.01 ] );
	// Conduits from the bottom of the enclosure down and across into the well slab.
	for ( let i = 0; i < 3; i ++ ) {

		const x = px - 0.4 + i * 0.12;
		parts.path( mat( 0x5c5f5a, { roughness: 0.6 } ), [ [ x, 0.57, ez ], [ x, 0.12, ez ], [ well / 2 - 0.2, 0.12, ez ] ], 0.022, 8 );

	}

	return parts.build();

}

// --- precast L-shaped retaining wall unit ----------------------------------------------------------

// A cantilever L unit 1 m wide: the stem 2 m high, 160 mm thick at the top and 220 mm at the foot,
// facing -Z, on a 1.4 m base (toe 100 mm in front, the heel behind), with a small fillet and two
// lifting anchors cast into the top of the stem. About 0.64 m³, so ~1.5 t.
function lWall() {

	const parts = new Parts();
	const concrete = CONCRETE();
	const width = 1.0;
	const [ base, foot, top, height, toe, heel ] = [ 0.2, 0.22, 0.16, 2.0, 0.1, 1.4 ];
	const front = - 0.7;
	parts.prism( concrete, [
		[ front, 0 ], [ front + heel, 0 ], [ front + heel, base ], [ front + toe + foot + 0.08, base ], [ front + toe + foot, base + 0.08 ],
		[ front + toe + top, height ], [ front + toe, height ], [ front + toe, base ], [ front, base ],
	], width );
	// A faint chamfer line at each end, where units butt together, and the lifting anchors.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0x8f8b84, { roughness: 1 } ), [ 0.006, height - base, 0.006 ], [ s * ( width / 2 - 0.003 ), base, front + toe - 0.002 ] );
		parts.cylinder( mat( 0x6b6f72, { roughness: 0.5, metalness: 0.6 } ), 0.03, 0.02, [ s * 0.25, height, front + toe + top / 2 ], 10 );

	}

	return parts.build();

}

// --- rail running gear -----------------------------------------------------------------------------

// Two three-piece freight trucks at ±zc, 36 in wheels on 70 in wheelbases, sitting on y = 0 at
// the rails (RAIL_X either side), as the ballast hopper's.
export function freightTrucks( parts, zc ) {

	const dark = mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
	const wheelMat = mat( 0x4a4440, { roughness: 0.6, metalness: 0.5 } );
	const radius = 18 * IN;
	const hub = radius + 0.03;
	for ( const c of [ - zc, zc ] ) {

		for ( const dz of [ - 35 * IN, 35 * IN ] ) {

			const z = c + dz;
			for ( const s of [ - 1, 1 ] ) {

				const x = s * RAIL_X;
				parts.rod( wheelMat, [ x - 0.07, hub, z ], [ x + 0.07, hub, z ], radius, 20 );
				parts.rod( wheelMat, [ x - s * 0.07, hub, z ], [ x - s * 0.1, hub, z ], radius + 0.03, 20 );

			}

			parts.rod( STEEL(), [ - RAIL_X - 0.2, hub, z ], [ RAIL_X + 0.2, hub, z ], 0.07, 10 );

		}

		for ( const s of [ - 1, 1 ] ) {

			const x = s * ( RAIL_X + 0.2 );
			parts.box( dark, [ 0.16, 0.3, 2.3 ], [ x, hub - 0.1, c ] );
			parts.box( dark, [ 0.16, 0.12, 0.8 ], [ x, hub - 0.22, c ] );
			for ( const dz of [ - 35 * IN, 35 * IN ] ) parts.box( dark, [ 0.22, 0.22, 0.26 ], [ x, hub - 0.11, c + dz ] );
			for ( const dx of [ - 0.06, 0.06 ] ) parts.cylinder( mat( 0xb0a040, { roughness: 0.5, metalness: 0.4 } ), 0.045, 0.2, [ x + dx, hub + 0.2, c ], 8 );

		}

		parts.box( dark, [ 2 * RAIL_X + 0.5, 0.26, 0.42 ], [ 0, hub + 0.2, c ] );

	}

}

// --- general service tank car ----------------------------------------------------------------------

// A non-insulated 30,000 gal tank car, 59 ft over the couplers and about 15 ft high over the top
// platform's rails: a black tank 119 in across and about 51 ft long with rounded heads, on stub
// sills over the trucks (46 ft 3 in centres), a manway with its valves, a walkway platform and
// handrails on top with ladders up each side, a bottom outlet valve, end platforms, the brake
// wheel, made-up reporting marks and a placard.
function tankCar() {

	const parts = new Parts();
	const black = mat( 0x1c1e20, { roughness: 0.55, metalness: 0.3 } );
	const dark = mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
	const grate = mat( 0x5c5f62, { roughness: 0.6, metalness: 0.5 } );

	const zc = 46.25 * FT / 2;
	freightTrucks( parts, zc );

	const r = 119 * IN / 2;
	const shell = 15.0;
	const cy = 1.15 + r;
	// The shell and its heads (flattened spheres), and a slight belly band at the middle.
	parts.rod( black, [ 0, cy, - shell / 2 ], [ 0, cy, shell / 2 ], r, 32, true );
	for ( const s of [ - 1, 1 ] ) parts.sphere( black, r, [ 0, cy, s * shell / 2 ], [ 32, 16 ], [ 1, 1, 0.42 ] );
	for ( const z of [ - 4.5, 0, 4.5 ] ) parts.rod( black, [ 0, cy, z - 0.04 ], [ 0, cy, z + 0.04 ], r + 0.012, 32 );

	// Stub sills from the heads over the trucks to the couplers, and the bolsters under the tank.
	const half = 55 * FT / 2;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( dark, [ 0.5, 0.4, 3.2 ], [ 0, 0.95, s * ( half - 1.6 ) ] );
		parts.box( dark, [ 2.9, 0.25, 0.5 ], [ 0, 1.0, s * zc ] );
		for ( const sx of [ - 1, 1 ] ) parts.block( dark, [ 0.12, 0.6, 0.4 ], [ sx * 1.1, 1.35, s * zc ], [ 0, 0, sx * 0.35 ] );
		// The coupler and end platform with its handrail and grab irons.
		const coupler = 34.5 * IN;
		parts.box( dark, [ 0.22, 0.2, 0.55 ], [ 0, coupler - 0.1, s * ( half + 0.25 ) ] );
		parts.box( dark, [ 0.3, 0.28, 0.18 ], [ 0, coupler - 0.14, s * ( half + 0.55 ) ] );
		parts.box( grate, [ 3.0, 0.04, 0.9 ], [ 0, 1.2, s * ( half - 0.45 ) ] );
		for ( const sx of [ - 1, 1 ] ) {

			parts.rod( dark, [ sx * 1.45, 1.24, s * ( half - 0.05 ) ], [ sx * 1.45, 2.2, s * ( half - 0.05 ) ], 0.018, 6 );
			parts.rod( dark, [ sx * 1.45, 2.2, s * ( half - 0.05 ) ], [ sx * 1.45, 2.2, s * ( half - 0.85 ) ], 0.018, 6 );
			// Steps down from the platform at the corners.
			parts.box( dark, [ 0.35, 0.03, 0.2 ], [ sx * 1.35, 0.55, s * ( half - 0.15 ) ] );
			parts.rod( dark, [ sx * 1.5, 0.55, s * ( half - 0.15 ) ], [ sx * 1.5, 1.2, s * ( half - 0.15 ) ], 0.015, 6 );

		}

		parts.rod( dark, [ - 1.45, 2.2, s * ( half - 0.05 ) ], [ 1.45, 2.2, s * ( half - 0.05 ) ], 0.018, 6 );

	}

	// The brake wheel on the +Z end's handrail.
	const brake = [ 0.8, 1.9, half - 0.02 ];
	for ( let k = 0; k < 10; k ++ ) {

		const a = k / 10 * Math.PI * 2;
		const b = ( k + 1 ) / 10 * Math.PI * 2;
		parts.rod( dark, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], [ brake[ 0 ] + Math.cos( b ) * 0.27, brake[ 1 ] + Math.sin( b ) * 0.27, brake[ 2 ] ], 0.015, 6 );
		if ( k % 2 === 0 ) parts.rod( dark, brake, [ brake[ 0 ] + Math.cos( a ) * 0.27, brake[ 1 ] + Math.sin( a ) * 0.27, brake[ 2 ] ], 0.01, 6 );

	}

	// On top: the manway nozzle with its cover and valves, a walkway grate round it with handrails,
	// and ladders up both sides.
	const top = cy + r;
	parts.cylinder( black, 0.36, 0.3, [ 0, top - 0.05, 0 ], 20 );
	parts.cylinder( dark, 0.4, 0.06, [ 0, top + 0.25, 0 ], 20 );
	parts.cylinder( dark, 0.28, 0.12, [ 0, top + 0.31, 0 ], 16 );
	for ( const [ x, z ] of [ [ 0.25, 0.25 ], [ - 0.25, 0.25 ], [ 0.25, - 0.25 ] ] ) parts.cylinder( mat( 0x8a8f94, { roughness: 0.5, metalness: 0.6 } ), 0.05, 0.18, [ x, top + 0.31, z ], 10 );
	parts.box( grate, [ 1.8, 0.04, 1.6 ], [ 0, top + 0.02, 0 ] );
	const rail = top + 0.45;
	for ( const [ sx, sz ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ] ) parts.rod( dark, [ sx * 0.88, top + 0.04, sz * 0.78 ], [ sx * 0.88, rail, sz * 0.78 ], 0.02, 6 );
	for ( const sz of [ - 1, 1 ] ) parts.rod( dark, [ - 0.88, rail, sz * 0.78 ], [ 0.88, rail, sz * 0.78 ], 0.02, 6 );
	for ( const sx of [ - 1, 1 ] ) {

		// Side rails, open in the middle for the ladders.
		parts.rod( dark, [ sx * 0.88, rail, - 0.78 ], [ sx * 0.88, rail, - 0.3 ], 0.02, 6 );
		parts.rod( dark, [ sx * 0.88, rail, 0.3 ], [ sx * 0.88, rail, 0.78 ], 0.02, 6 );
		// The ladder down the side of the tank from the platform's edge.
		const steps = [];
		for ( let k = 0; k <= 10; k ++ ) {

			const a = Math.PI / 2 - k / 10 * ( Math.PI / 2 + 0.25 );
			steps.push( [ sx * ( Math.cos( a ) * ( r + 0.12 ) ), cy + Math.sin( a ) * ( r + 0.12 ), 0 ] );

		}

		for ( const dz of [ - 0.22, 0.22 ] ) parts.path( dark, steps.map( ( [ x, y ] ) => [ x, y, dz ] ), 0.015, 6, false );
		for ( let k = 2; k < steps.length; k ++ ) parts.rod( dark, [ steps[ k ][ 0 ], steps[ k ][ 1 ], - 0.22 ], [ steps[ k ][ 0 ], steps[ k ][ 1 ], 0.22 ], 0.012, 6 );
		const last = steps[ steps.length - 1 ];
		for ( const dz of [ - 0.22, 0.22 ] ) parts.rod( dark, [ last[ 0 ], last[ 1 ], dz ], [ sx * ( r - 0.1 ), 0.6, dz ], 0.015, 6 );
		for ( let y = 0.65; y < last[ 1 ] - 0.1; y += 0.38 ) {

			const t = ( y - 0.6 ) / ( last[ 1 ] - 0.6 );
			const x = sx * ( ( r - 0.1 ) + t * ( Math.abs( last[ 0 ] ) - ( r - 0.1 ) ) );
			parts.rod( dark, [ x, y, - 0.22 ], [ x, y, 0.22 ], 0.012, 6 );

		}

	}

	// The bottom outlet valve and its skid under the middle.
	parts.cylinder( dark, 0.12, 0.35, [ 0, cy - r - 0.33, 0 ], 14 );
	parts.box( dark, [ 0.6, 0.06, 0.5 ], [ 0, cy - r - 0.4, 0 ] );

	// Reporting marks and capacity stencil on each side, and a placard on each side and end.
	const marks = drawn( 'tank car marks', [ 1024, 256 ], ( ctx, w, h ) => {

		ctx.clearRect( 0, 0, w, h );
		ctx.fillStyle = '#f0f0ea';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 120px sans-serif';
		ctx.fillText( 'WDTX 30412', 20, h * 0.35 );
		ctx.font = 'bold 48px sans-serif';
		ctx.fillText( 'CAPY 30000 GAL   DOT-117J100W', 24, h * 0.82 );

	} );
	for ( const s of [ - 1, 1 ] ) parts.add( marks, new PlaneGeometry( 3.2, 0.8 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( r + 0.005 ), cy - 0.25, - s * 4.5 ) );
	const placard = drawn( 'tank car placard', [ 256, 256 ], ( ctx, w, h ) => {

		ctx.clearRect( 0, 0, w, h );
		ctx.save();
		ctx.translate( w / 2, h / 2 );
		ctx.rotate( Math.PI / 4 );
		ctx.fillStyle = '#d8382a';
		ctx.fillRect( - w * 0.34, - h * 0.34, w * 0.68, h * 0.68 );
		ctx.strokeStyle = '#ffffff';
		ctx.lineWidth = 6;
		ctx.strokeRect( - w * 0.31, - h * 0.31, w * 0.62, h * 0.62 );
		ctx.restore();
		ctx.fillStyle = '#ffffff';
		ctx.fillRect( w * 0.28, h * 0.43, w * 0.44, h * 0.14 );
		ctx.fillStyle = '#111111';
		ctx.font = 'bold 34px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '1202', w / 2, h * 0.505 );
		ctx.fillStyle = '#ffffff';
		ctx.fillText( '3', w / 2, h * 0.82 );

	} );
	for ( const s of [ - 1, 1 ] ) parts.add( placard, new PlaneGeometry( 0.5, 0.5 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( s * ( r + 0.006 ), cy - 0.6, s * 5.8 ) );

	return parts.build();

}

// --- hand-pushed track trolley ---------------------------------------------------------------------

// A track maintenance trolley for carrying tools and small materials: a steel deck 8 ft long and
// 5 ft wide with checker plate, side and end rails with stake pockets, four flanged 12 in wheels
// on the rails, a push handle that folds up at the back (+Z) and a brake lever, with a few
// bags of rail fastenings on board.
function trackTrolley() {

	const parts = new Parts();
	const yellow = mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
	const checker = mat( 0x8d9296, { roughness: 0.45, metalness: 0.65 } );
	const wheelMat = mat( 0x4a4440, { roughness: 0.6, metalness: 0.5 } );
	const bag = mat( 0xe6e1d0, { roughness: 0.9 } );

	const [ length, width ] = [ 8 * FT, 5 * FT ];
	const r = 6 * IN;
	const hub = r + 0.02;
	const deck = hub + 0.12;

	// Wheels, axles and bearing blocks under the frame.
	for ( const z of [ - length / 2 + 0.4, length / 2 - 0.4 ] ) {

		for ( const s of [ - 1, 1 ] ) {

			const x = s * RAIL_X;
			parts.rod( wheelMat, [ x - 0.05, hub, z ], [ x + 0.05, hub, z ], r, 18 );
			parts.rod( wheelMat, [ x - s * 0.05, hub, z ], [ x - s * 0.07, hub, z ], r + 0.02, 18 );
			parts.box( yellow, [ 0.12, 0.12, 0.16 ], [ s * ( RAIL_X + 0.13 ), hub - 0.06, z ] );

		}

		parts.rod( STEEL(), [ - RAIL_X - 0.15, hub, z ], [ RAIL_X + 0.15, hub, z ], 0.03, 10 );

	}

	// The frame: two side members and cross members, and the checker plate deck on top.
	for ( const s of [ - 1, 1 ] ) parts.box( yellow, [ 0.08, 0.12, length ], [ s * ( RAIL_X + 0.13 ), hub, 0 ] );
	for ( const z of [ - length / 2 + 0.04, 0, length / 2 - 0.04 ] ) parts.box( yellow, [ width, 0.12, 0.08 ], [ 0, hub, z ] );
	parts.box( checker, [ width, 0.01, length ], [ 0, deck, 0 ] );
	for ( let i = 0; i < 18; i ++ ) for ( let j = 0; j < 10; j ++ ) parts.block( mat( 0x9ba0a4, { roughness: 0.4, metalness: 0.7 } ), [ 0.05, 0.004, 0.012 ], [ - width / 2 + 0.12 + j * ( width - 0.24 ) / 9, deck + 0.012, - length / 2 + 0.12 + i * ( length - 0.24 ) / 17 ], [ 0, ( i + j ) % 2 ? 0.8 : - 0.8, 0 ] );

	// Low side rails with stake pockets, and an end rail at the front.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( yellow, [ 0.04, 0.1, length ], [ s * ( width / 2 - 0.02 ), deck + 0.01, 0 ] );
		for ( const z of [ - 0.9, 0, 0.9 ] ) parts.box( yellow, [ 0.08, 0.1, 0.08 ], [ s * ( width / 2 + 0.02 ), deck - 0.06, z ] );

	}

	parts.box( yellow, [ width, 0.1, 0.04 ], [ 0, deck + 0.01, - length / 2 + 0.02 ] );

	// The push handle: two arms from hinges at the back corners up to a bar at hip height.
	const hz = length / 2;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( STEEL(), [ 0.08, 0.08, 0.08 ], [ s * 0.55, deck, hz - 0.04 ] );
		parts.rod( yellow, [ s * 0.55, deck + 0.05, hz ], [ s * 0.45, 1.0, hz + 0.45 ], 0.022, 10 );

	}

	parts.rod( yellow, [ - 0.5, 1.0, hz + 0.45 ], [ 0.5, 1.0, hz + 0.45 ], 0.025, 10 );
	for ( const s of [ - 1, 1 ] ) parts.rod( BLACK(), [ s * 0.15, 1.0, hz + 0.45 ], [ s * 0.42, 1.0, hz + 0.45 ], 0.032, 10 );
	// The brake lever on the right side and its shoe at the wheel.
	parts.rod( mat( 0xc23a2a, { roughness: 0.5 } ), [ width / 2 + 0.06, deck - 0.05, hz - 0.5 ], [ width / 2 + 0.06, deck + 0.55, hz - 0.3 ], 0.018, 8 );
	parts.box( BLACK(), [ 0.06, 0.12, 0.06 ], [ RAIL_X + 0.02, hub + r * 0.7, hz - 0.4 - r - 0.03 ] );

	// A few bags of clips and a box of tools on board.
	for ( const [ x, z ] of [ [ - 0.4, - 0.6 ], [ - 0.4, - 0.15 ], [ 0.05, - 0.4 ] ] ) {

		parts.box( bag, [ 0.4, 0.18, 0.32 ], [ x, deck + 0.01, z ] );
		parts.sphere( bag, 0.18, [ x, deck + 0.19, z ], [ 10, 5 ], [ 1.05, 0.25, 0.85 ] );

	}

	parts.box( mat( 0xc23a2a, { roughness: 0.5, metalness: 0.3 } ), [ 0.6, 0.28, 0.3 ], [ 0.35, deck + 0.01, 0.6 ] );
	parts.box( BLACK(), [ 0.25, 0.03, 0.04 ], [ 0.35, deck + 0.32, 0.6 ] );

	return parts.build();

}

// --- food truck ------------------------------------------------------------------------------------

// A road wheel of radius r and tyre width w turning about x at [ x, r, z ]; `dual` adds a second tyre inboard.
function roadWheel( parts, x, z, r, w, side, dual = false ) {

	const rim = mat( 0xb9bcbf, { roughness: 0.35, metalness: 0.7 } );
	const tyres = dual ? [ x, x - side * ( w + 0.02 ) ] : [ x ];
	for ( const tx of tyres ) parts.rod( RUBBER(), [ tx - w / 2, r, z ], [ tx + w / 2, r, z ], r, 24 );
	parts.rod( rim, [ x + side * ( w / 2 - 0.01 ), r, z ], [ x + side * ( w / 2 + 0.005 ), r, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), r, z ], [ x + side * ( w / 2 + 0.03 ), r, z ], r * 0.2, 10 );

}

// A step van 21 ft long, 8 ft wide and 10.5 ft high, cab at the front (-Z): a white box body with
// a red band, the windscreen and side doors, headlights and bumper; on the right (+X, the kerb
// side) a long serving window with its awning propped open, a stainless counter and a menu board;
// an exhaust hood and roof vents, a generator box and propane cylinders at the back.
function foodTruck() {

	const parts = new Parts();
	const body = mat( 0xf2f1ec, { roughness: 0.5, metalness: 0.15 } );
	const red = mat( 0xc8322b, { roughness: 0.45, metalness: 0.15 } );
	const steel = mat( 0xc9ccce, { roughness: 0.3, metalness: 0.8 } );
	const trim = mat( 0x2b2d2f, { roughness: 0.6 } );

	const [ length, width, height ] = [ 21 * FT, 8 * FT, 10.5 * FT ];
	const half = length / 2;
	const r = 0.42;
	const floor = 0.8;

	// Wheels: singles at the front, duals at the back, and the chassis between.
	const [ zf, zr ] = [ - half + 1.15, half - 1.9 ];
	for ( const s of [ - 1, 1 ] ) {

		roadWheel( parts, s * ( width / 2 - 0.2 ), zf, r, 0.24, s );
		roadWheel( parts, s * ( width / 2 - 0.16 ), zr, r, 0.22, s, true );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( trim, [ 0.15, 0.22, length - 0.6 ], [ s * 0.5, r - 0.05, 0.1 ] );
	for ( const z of [ zf, zr ] ) parts.rod( trim, [ - width / 2 + 0.3, r, z ], [ width / 2 - 0.3, r, z ], 0.06, 10 );

	// The body: a box from just behind the bumper to the back, with wheel arches cut by dark skirts.
	const front = - half + 0.25;
	parts.box( body, [ width, height - floor, length - 0.25 ], [ 0, floor, 0.125 ] );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ zf, zr ] ) parts.box( trim, [ 0.02, 0.35, 1.25 ], [ s * ( width / 2 + 0.005 ), floor, z ] );
	// Roof rounding along the top edges and the red band round the sides and back.
	for ( const s of [ - 1, 1 ] ) parts.rod( body, [ s * ( width / 2 - 0.08 ), height - 0.08, front ], [ s * ( width / 2 - 0.08 ), height - 0.08, half ], 0.08, 10 );
	for ( const s of [ - 1, 1 ] ) parts.box( red, [ 0.012, 0.3, length - 0.3 ], [ s * ( width / 2 + 0.006 ), floor + 0.25, 0.15 ] );
	parts.box( red, [ width, 0.3, 0.012 ], [ 0, floor + 0.25, half + 0.006 ] );

	// The cab front: windscreen, a lower grille panel, headlights, bumper and mirrors.
	parts.box( GLASS(), [ width - 0.3, 0.95, 0.02 ], [ 0, 1.75, front - 0.01 ] );
	parts.box( trim, [ 0.06, 0.95, 0.03 ], [ 0, 1.75, front - 0.02 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } ), [ 1.0, 0.45, 0.03 ], [ 0, floor + 0.15, front - 0.015 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } ), [ 0.25, 0.18, 0.03 ], [ s * 0.85, floor + 0.3, front - 0.02 ] );
		parts.box( mat( 0xe08a20, { roughness: 0.3 } ), [ 0.12, 0.08, 0.03 ], [ s * 1.08, floor + 0.32, front - 0.02 ] );
		parts.rod( trim, [ s * ( width / 2 ), 2.1, front + 0.1 ], [ s * ( width / 2 + 0.3 ), 2.1, front + 0.05 ], 0.015, 6 );
		parts.box( trim, [ 0.06, 0.3, 0.16 ], [ s * ( width / 2 + 0.33 ), 1.92, front + 0.05 ] );

	}

	parts.box( trim, [ width + 0.05, 0.22, 0.2 ], [ 0, 0.42, front - 0.1 ] );
	// Cab side windows (sliding doors) either side.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( GLASS(), [ 0.02, 0.75, 0.7 ], [ s * ( width / 2 + 0.008 ), 1.6, front + 0.55 ] );
		parts.box( trim, [ 0.02, 1.9, 0.02 ], [ s * ( width / 2 + 0.008 ), 0.55, front + 1.0 ] );

	}

	// The serving window on the right: an opening with a stainless counter, the awning propped up.
	const winZ = 0.4;
	const [ winW, winB, winT ] = [ 2.8, 1.5, 2.45 ];
	const xs = width / 2;
	parts.box( mat( 0x30302c, { roughness: 0.8 } ), [ 0.02, winT - winB, winW ], [ xs + 0.002, winB, winZ ] );
	parts.box( steel, [ 0.015, winT - winB - 0.1, winW - 0.1 ], [ xs - 0.15, winB + 0.05, winZ ] );
	parts.box( steel, [ 0.35, 0.04, winW + 0.1 ], [ xs + 0.12, winB - 0.04, winZ ] );
	for ( const z of [ winZ - winW / 2 + 0.2, winZ + winW / 2 - 0.2 ] ) parts.rod( steel, [ xs + 0.01, winB - 0.3, z ], [ xs + 0.27, winB - 0.04, z ], 0.012, 6 );
	// Things on the counter and the awning hinged at the top of the window, propped out.
	for ( const [ z, c ] of [ [ winZ - 0.9, 0xd0342c ], [ winZ - 0.75, 0xe8c32a ], [ winZ + 0.8, 0x7a5a3a ] ] ) parts.cylinder( mat( c, { roughness: 0.5 } ), 0.04, 0.16, [ xs + 0.15, winB, z ], 10 );
	const awn = 1.0;
	const tilt = 0.45;
	parts.block( red, [ awn, 0.025, winW + 0.2 ], [ xs + Math.cos( tilt ) * awn / 2, winT + 0.05 - Math.sin( tilt ) * awn / 2 + 0.25, winZ ], [ 0, 0, - tilt ] );
	parts.block( body, [ awn, 0.01, winW + 0.2 ], [ xs + Math.cos( tilt ) * awn / 2, winT + 0.035 - Math.sin( tilt ) * awn / 2 + 0.25, winZ ], [ 0, 0, - tilt ] );
	for ( const z of [ winZ - winW / 2, winZ + winW / 2 ] ) parts.rod( steel, [ xs + 0.01, winT - 0.15, z ], [ xs + Math.cos( tilt ) * awn - 0.05, winT + 0.32 - Math.sin( tilt ) * awn, z ], 0.012, 6 );
	// The menu board beside the window, and the name over it.
	sign( parts, 'food truck menu', [ 256, 384 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#20231f';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#f2d24b';
		ctx.font = 'bold 34px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'MENU', w / 2, 44 );
		ctx.fillStyle = '#f4f4ee';
		ctx.font = '24px sans-serif';
		ctx.textAlign = 'left';
		[ 'Breakfast burrito', 'Egg sandwich', 'Tacos (3)', 'Burger & fries', 'Hot dog', 'Coffee', 'Cold drinks' ].forEach( ( item, i ) => ctx.fillText( item, 18, 92 + i * 40 ) );

	}, [ 0.5, 0.75 ], [ xs + 0.012, 1.85, winZ + winW / 2 + 0.45 ], Math.PI / 2 );
	const name = lettering( [ [ 'SITE LUNCH · HOT FOOD · COFFEE', 54 ] ], { bg: '#f2f1ec', fg: '#c8322b' } );
	sign( parts, 'food truck name', [ 1024, 96 ], name, [ 3.6, 0.34 ], [ xs + 0.012, winT + 0.5, winZ + 0.2 ], Math.PI / 2 );
	sign( parts, 'food truck name', [ 1024, 96 ], name, [ 3.6, 0.34 ], [ - xs - 0.012, 2.3, 0.4 ], - Math.PI / 2 );

	// On the roof: the exhaust hood, two vents and an AC unit.
	parts.box( steel, [ 0.7, 0.35, 0.7 ], [ 0.4, height, 0.3 ] );
	parts.box( steel, [ 0.8, 0.05, 0.8 ], [ 0.4, height + 0.35, 0.3 ] );
	for ( const z of [ - 1.4, 2.0 ] ) parts.box( mat( 0xdadad4, { roughness: 0.5 } ), [ 0.45, 0.12, 0.45 ], [ - 0.5, height, z ] );
	parts.box( mat( 0xe4e4de, { roughness: 0.45 } ), [ 0.9, 0.3, 1.0 ], [ - 0.2, height, 1.4 ] );

	// At the back: a rear door, tail lights, the generator box on a hitch rack and two propane bottles.
	parts.box( mat( 0xe6e5df, { roughness: 0.5, metalness: 0.15 } ), [ 0.85, 1.95, 0.02 ], [ - 0.4, floor + 0.1, half + 0.01 ] );
	parts.box( STEEL(), [ 0.03, 0.15, 0.04 ], [ - 0.05, floor + 1.0, half + 0.03 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } ), [ 0.12, 0.25, 0.03 ], [ s * ( width / 2 - 0.12 ), floor + 0.3, half + 0.01 ] );
	parts.box( trim, [ 1.6, 0.06, 0.6 ], [ 0.3, 0.55, half + 0.35 ] );
	parts.box( mat( 0x2d3a34, { roughness: 0.6, metalness: 0.3 } ), [ 1.1, 0.6, 0.55 ], [ 0.35, 0.61, half + 0.35 ] );
	for ( const x of [ 0.95, 1.15 ] ) {

		parts.cylinder( mat( 0xeeeeea, { roughness: 0.45, metalness: 0.2 } ), 0.15, 0.6, [ x, 0.61, half + 0.42 ], 14 );
		parts.sphere( mat( 0xeeeeea, { roughness: 0.45, metalness: 0.2 } ), 0.15, [ x, 1.21, half + 0.42 ], [ 14, 7 ], [ 1, 0.5, 1 ] );

	}

	return parts.build();

}

// --- cluster mailbox -------------------------------------------------------------------------------

// A bronze cluster box unit 30 in wide, 17 in deep and 57 in high on its pedestal: 16 customer
// doors in a 4 × 4 grid over two parcel lockers and an outgoing slot, facing -Z, under a domed top.
function clusterMailbox() {

	const parts = new Parts();
	const bronze = mat( 0x5a4632, { roughness: 0.45, metalness: 0.45 } );
	const door = mat( 0x6a543c, { roughness: 0.4, metalness: 0.45 } );
	const [ w, d ] = [ 30 * IN, 17 * IN ];
	const ped = 0.5;
	const top = 57 * IN;

	parts.box( CONCRETE(), [ 0.7, 0.1, 0.55 ], [ 0, 0, 0 ] );
	parts.box( bronze, [ 0.4, 0.04, 0.3 ], [ 0, 0.1, 0 ] );
	parts.box( bronze, [ 0.3, ped - 0.14, 0.2 ], [ 0, 0.14, 0 ] );
	parts.box( bronze, [ w, top - ped, d ], [ 0, ped, 0 ] );
	parts.rod( bronze, [ - w / 2, top, 0 ], [ w / 2, top, 0 ], [ d / 2, d / 2 ], 20 );
	parts.box( bronze, [ w, 0.02, d ], [ 0, top - 0.01, 0 ] );

	// The doors: 4 columns, 4 rows of customer doors, the parcel lockers and the outgoing slot below.
	const face = - d / 2 - 0.006;
	const cols = 4;
	const cellW = ( w - 0.06 ) / cols;
	const rowsTop = top - 0.04;
	const cellH = 0.13;
	for ( let row = 0; row < 4; row ++ ) for ( let c = 0; c < cols; c ++ ) {

		const x = - w / 2 + 0.03 + ( c + 0.5 ) * cellW;
		const y = rowsTop - ( row + 1 ) * cellH;
		parts.box( door, [ cellW - 0.012, cellH - 0.012, 0.012 ], [ x, y + 0.006, face ] );
		parts.cylinder( mat( 0xc9b27a, { roughness: 0.3, metalness: 0.8 } ), 0.008, 0.01, [ x + cellW * 0.32, y + cellH / 2, face - 0.006 ], 8 );
		parts.box( mat( 0xe8e4d8, { roughness: 0.5 } ), [ 0.04, 0.014, 0.004 ], [ x - cellW * 0.25, y + cellH * 0.75, face - 0.007 ] );

	}

	const lockerTop = rowsTop - 4 * cellH;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( w / 4 - 0.008 );
		parts.box( door, [ w / 2 - 0.04, 0.18, 0.012 ], [ x, lockerTop - 0.2, face ] );
		parts.box( mat( 0xc9b27a, { roughness: 0.3, metalness: 0.8 } ), [ 0.015, 0.05, 0.012 ], [ x + s * 0.12, lockerTop - 0.135, face - 0.01 ] );

	}

	parts.box( door, [ w - 0.06, 0.11, 0.012 ], [ 0, ped + 0.02, face ] );
	parts.box( BLACK(), [ 0.22, 0.025, 0.01 ], [ 0, ped + 0.08, face - 0.004 ] );
	sign( parts, 'cluster mailbox outgoing', [ 256, 48 ], lettering( [ [ 'OUTGOING MAIL', 30 ] ], { bg: '#6a543c', fg: '#e8e0c8' } ), [ 0.2, 0.035 ], [ 0, ped + 0.05, face - 0.0075 ] );

	return parts.build();

}

// --- slatted street litter bin ---------------------------------------------------------------------

// A black powder-coated steel litter bin 24 in across and 38 in high: vertical flat-bar slats round
// two hoops on a ring base, a black liner inside, a domed lid with a side opening (to the front,
// -Z) and a no-litter plate.
function litterBin() {

	const parts = new Parts();
	const coat = mat( 0x22262a, { roughness: 0.5, metalness: 0.4 } );
	const r = 12 * IN;
	const h = 0.7;

	parts.cylinder( coat, r - 0.02, 0.04, [ 0, 0, 0 ], 24 );
	for ( const y of [ 0.12, h - 0.06 ] ) parts.rod( coat, [ 0, y, 0 ], [ 0, y + 0.04, 0 ], r + 0.01, 32, true );
	const slats = 28;
	for ( let i = 0; i < slats; i ++ ) {

		const a = i / slats * Math.PI * 2;
		parts.block( coat, [ 0.045, h - 0.04, 0.008 ], [ Math.sin( a ) * r, 0.04 + ( h - 0.04 ) / 2, Math.cos( a ) * r ], [ 0, a, 0 ] );

	}

	parts.cylinder( mat( 0x111213, { roughness: 0.7 } ), r - 0.03, h - 0.1, [ 0, 0.06, 0 ], 20 );

	// The lid: a short band with an opening facing -Z, and a dome on top.
	const band = 0.15;
	for ( let i = 0; i < 24; i ++ ) {

		const a = ( i + 0.5 ) / 24 * Math.PI * 2;
		// Leave a gap about 90 degrees wide at the front (-Z is a = PI).
		if ( Math.abs( a - Math.PI ) < Math.PI / 4 ) continue;
		parts.block( coat, [ 2 * Math.PI * ( r + 0.02 ) / 24 + 0.01, band, 0.01 ], [ Math.sin( a ) * ( r + 0.02 ), h + band / 2, Math.cos( a ) * ( r + 0.02 ) ], [ 0, a, 0 ] );

	}

	parts.add( coat, new CircleGeometry( r + 0.02, 32 ), _m.makeRotationX( Math.PI / 2 ).setPosition( 0, h + 0.002, 0 ) );
	parts.sphere( coat, r + 0.03, [ 0, h + band, 0 ], [ 32, 10 ], [ 1, 0.3, 1 ] );
	parts.box( coat, [ 0.04, 0.04, 0.04 ], [ 0, h + band + ( r + 0.03 ) * 0.3 - 0.01, 0 ] );

	return parts.build();

}
