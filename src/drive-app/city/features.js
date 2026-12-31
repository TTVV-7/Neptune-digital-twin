import { poolMaterial } from './water.js';
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial, RepeatWrapping, ShapeUtils, SRGBColorSpace, TorusGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hedge, paintedMaterial } from './bushes.js';
import { RV, TENT } from './camps-plan.js';
import { Copies, Solid } from './district.js';
import { box, bush, drum, part } from './rooftops.js';

// The small things the map has that nothing else draws (scripts/make-features.py), and courtyards
// for the bare ground among big buildings:
// - squares and pedestrian areas: paving their own shape, with planters, trees, seats and lamps;
// - courtyards (made up, where make-features.py found open level ground among big buildings): a
//   round paved court with a darker band, a fountain in the big ones, a tree in a round planter in
//   the middling, seats facing in, planters and lamps round the edge;
// - fountains (a basin, water, a jet), swimming pools (water, a coping round it);
// - gas stations: a canopy on columns over pump islands, a price sign;
// - golf: greens and tees mown paler, a flag in each hole;
// - power poles, fences, walls and hedges along their lines, flights of steps with handrails,
//   rows of trees;
// - bollards, public art, flagpoles, post boxes, bike racks, bins, bike share docks, memorials,
//   billboards.
// Small models made here, instanced a square at a time and drawn only near; the flat things two meshes.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 100 : 180, FAR = TOUCH ? 190 : 340;
const CELL = 100;
const PAVING = [ 0xcfc8ba, 0xbfb9ae, 0xd6c7ad, 0xc4b7a6 ];
const BLOOMS = [ 0xd9486a, 0xf0d040, 0x8a5fc0, 0xf4f0ea, 0xe8742c ];
const SIGNS = [ 0xd8343a, 0x2f6fb5, 0xf0b429, 0x2f8f5b, 0x202428, 0xe9e6df ];
const TENTS = [ 0xd9672b, 0x3f7f5a, 0x2f6f9f, 0xc9a93a, 0xb5493c, 0x7d8a5a, 0xd8d2c2 ];
const tone = new Color();
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// Paving stones: a pale tile to tint, 3 m of it a side.
function pavers() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const c = canvas.getContext( '2d' );
	c.fillStyle = '#b9b9b9';
	c.fillRect( 0, 0, 128, 128 );
	for ( let row = 0; row < 8; row ++ ) for ( let col = 0; col < 4; col ++ ) {

		const tone = 222 + Math.floor( hash( row, col ) * 30 );
		c.fillStyle = `rgb(${ tone },${ tone },${ tone })`;
		c.fillRect( ( col * 32 + ( row % 2 ) * 16 ) % 128 + 1, row * 16 + 1, 30, 14 );
		if ( ( col * 32 + ( row % 2 ) * 16 ) + 32 > 128 ) c.fillRect( 0, row * 16 + 1, 15, 14 );

	}

	const texture = new CanvasTexture( canvas );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;

}

// Flat things laid on the ground: triangles with a colour each, split small enough to follow it.
export class Flats {

	constructor( at ) {

		this.at = at;
		this.position = []; this.color = []; this.uv = [];

	}

	// A triangle of (east, north) corners, `lift` above the ground.
	triangle( a, b, c, hex, lift ) {

		const ab = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), bc = Math.hypot( c[ 0 ] - b[ 0 ], c[ 1 ] - b[ 1 ] ), ca = Math.hypot( a[ 0 ] - c[ 0 ], a[ 1 ] - c[ 1 ] );
		const most = Math.max( ab, bc, ca );
		if ( most > 9 ) {

			// Halve its longest side.
			const [ p, q, r ] = most === ab ? [ a, b, c ] : most === bc ? [ b, c, a ] : [ c, a, b ];
			const m = [ ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2 ];
			this.triangle( p, m, r, hex, lift );
			this.triangle( m, q, r, hex, lift );
			return;

		}

		tone.setHex( hex );
		// (Facing up, whichever way round it came.)
		const up = ( b[ 0 ] - a[ 0 ] ) * ( c[ 1 ] - a[ 1 ] ) - ( b[ 1 ] - a[ 1 ] ) * ( c[ 0 ] - a[ 0 ] ) > 0;
		for ( const v of up ? [ a, b, c ] : [ a, c, b ] ) {

			this.position.push( - v[ 0 ], this.at( v[ 0 ], v[ 1 ] ) + lift, v[ 1 ] );
			this.color.push( tone.r * 255, tone.g * 255, tone.b * 255 );
			this.uv.push( v[ 0 ] / 3, v[ 1 ] / 3 );

		}

	}

	ring( p, hex, lift ) {

		for ( const [ a, b, c ] of ShapeUtils.triangulateShape( p, [] ) ) this.triangle( [ p[ a ].x, p[ a ].y ], [ p[ b ].x, p[ b ].y ], [ p[ c ].x, p[ c ].y ], hex, lift );

	}

	disc( e, n, r, hex, lift, sides = 16 ) {

		for ( let i = 0; i < sides; i ++ ) {

			const a0 = i / sides * Math.PI * 2, a1 = ( i + 1 ) / sides * Math.PI * 2;
			this.triangle( [ e, n ], [ e + Math.cos( a0 ) * r, n + Math.sin( a0 ) * r ], [ e + Math.cos( a1 ) * r, n + Math.sin( a1 ) * r ], hex, lift );

		}

	}

	mesh( material, name ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'color', new BufferAttribute( new Uint8Array( this.color ), 3, true ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		geometry.computeVertexNormals();
		const mesh = new Mesh( geometry, material );
		mesh.name = name;
		mesh.receiveShadow = true;
		return mesh;

	}

}

// The models: each stands on y = 0 over the origin, its length (or its front) along z.
function kit() {

	const tube = ( r, h, hex, x, y, z, sides = 6 ) => drum( r, h, hex, x, y, z, sides );
	const hoop = x => part( new TorusGeometry( 0.38, 0.03, 4, 10, Math.PI ).rotateY( Math.PI / 2 ), 0x9aa0a6, x, 0.42, 0 );
	return {
		// --- a court's or a square's furniture ---
		seat: mergeGeometries( [ box( 0.45, 0.06, 1.7, 0x8a6a45, 0, 0.42, 0 ), box( 0.06, 0.42, 1.7, 0x8a6a45, - 0.22, 0.5, 0 ), box( 0.4, 0.42, 0.06, 0x2b2e31, 0, 0, - 0.75 ), box( 0.4, 0.42, 0.06, 0x2b2e31, 0, 0, 0.75 ) ] ),
		// (A square planter and what flowers in it, a round one with a small tree's trunk and its crown:
		// the instance's colour is the flowers' or the crown's.)
		planter: mergeGeometries( [ box( 1.5, 0.55, 1.5, 0x8f8b84, 0, 0, 0 ), box( 1.34, 0.05, 1.34, 0x4a3626, 0, 0.53, 0 ), bush( 0.42, 0x3f7a35, 0.3, 0.8, 0.3 ) ] ),
		blooms: mergeGeometries( [ bush( 0.5, 0xffffff, - 0.2, 0.85, 0.1 ), bush( 0.38, 0xdfe8d8, 0.35, 0.78, - 0.25 ), bush( 0.3, 0xf4f4f4, - 0.3, 0.76, - 0.4 ) ] ),
		tub: mergeGeometries( [ drum( 1.25, 0.5, 0x9a968c, 0, 0, 0, 10 ), drum( 1.1, 0.06, 0x4a3626, 0, 0.47, 0, 10 ), tube( 0.11, 2.6, 0x5b4632, 0, 0.5, 0 ) ] ),
		crown: mergeGeometries( [ bush( 1.6, 0xffffff, 0, 4.0, 0 ), bush( 1.2, 0xe6efe0, 0.7, 3.5, 0.4 ), bush( 1.1, 0xf0f5ea, - 0.6, 3.4, - 0.5 ) ] ),
		// (A tree of a row, in the ground.)
		rowTree: mergeGeometries( [ tube( 0.16, 3.4, 0x5b4632, 0, 0, 0 ), bush( 2.3, 0xffffff, 0, 5.2, 0 ), bush( 1.7, 0xe6efe0, 0.9, 4.4, 0.5 ), bush( 1.6, 0xf0f5ea, - 0.8, 4.3, - 0.6 ) ] ),
		lamp: mergeGeometries( [ tube( 0.06, 3.6, 0x2b2e31, 0, 0, 0 ), drum( 0.2, 0.08, 0x2b2e31, 0, 3.6, 0, 8 ), part( new CylinderGeometry( 0.16, 0.2, 0.3, 8 ), 0xfff3cf, 0, 3.82, 0 ), drum( 0.24, 0.05, 0x2b2e31, 0, 3.97, 0, 8 ) ] ),
		// (A fountain a metre in radius: scaled to the one it is.)
		fountain: mergeGeometries( [ part( new CylinderGeometry( 1, 1.04, 0.42, 16, 1, true ), 0xb9b5ac, 0, 0.21, 0 ), part( new TorusGeometry( 0.98, 0.07, 5, 16 ).rotateX( Math.PI / 2 ), 0xc9c5bc, 0, 0.42, 0 ), drum( 0.95, 0.04, 0x4fa9c8, 0, 0.28, 0, 16 ), drum( 0.16, 0.7, 0xb9b5ac, 0, 0, 0, 8 ), drum( 0.4, 0.06, 0xc9c5bc, 0, 0.7, 0, 12 ), drum( 0.36, 0.03, 0x6fbfd8, 0, 0.75, 0, 12 ), part( new ConeGeometry( 0.09, 0.9, 6 ), 0xdff3fa, 0, 1.2, 0 ) ] ),
		// (Its other kinds: a wide low bowl with a ring of small jets; jets straight out of a dark
		// paved disc, with no basin; a basin with a stone ball the water runs over; a square pool with a
		// slab standing in it that the water sheets down.)
		fountainBowl: mergeGeometries( [ part( new CylinderGeometry( 1, 1.04, 0.42, 16, 1, true ), 0xb9b5ac, 0, 0.21, 0 ), part( new TorusGeometry( 0.98, 0.07, 5, 16 ).rotateX( Math.PI / 2 ), 0xc9c5bc, 0, 0.42, 0 ), drum( 0.95, 0.04, 0x4fa9c8, 0, 0.28, 0, 16 ), part( new CylinderGeometry( 0.62, 0.2, 0.36, 14 ), 0xa9a59c, 0, 0.5, 0 ), drum( 0.58, 0.03, 0x6fbfd8, 0, 0.67, 0, 14 ), ...[ 0, 1, 2, 3, 4, 5 ].map( k => part( new ConeGeometry( 0.045, 0.5, 5 ), 0xdff3fa, Math.cos( k * Math.PI / 3 ) * 0.42, 0.93, Math.sin( k * Math.PI / 3 ) * 0.42 ) ), part( new ConeGeometry( 0.07, 0.95, 6 ), 0xdff3fa, 0, 1.15, 0 ) ] ),
		fountainJets: mergeGeometries( [ drum( 1, 0.05, 0x4b4d50, 0, 0, 0, 20 ), drum( 0.82, 0.02, 0x3d5560, 0, 0.05, 0, 20 ), ...[ 0, 1, 2, 3, 4, 5, 6, 7 ].map( k => part( new ConeGeometry( 0.04, 0.7 + ( k % 3 ) * 0.35, 5 ), 0xdff3fa, Math.cos( k * Math.PI / 4 ) * 0.6, 0.4 + ( k % 3 ) * 0.17, Math.sin( k * Math.PI / 4 ) * 0.6 ) ), part( new ConeGeometry( 0.06, 1.7, 6 ), 0xeaf7fb, 0, 0.9, 0 ) ] ),
		fountainBall: mergeGeometries( [ part( new CylinderGeometry( 1, 1.04, 0.42, 16, 1, true ), 0xb9b5ac, 0, 0.21, 0 ), part( new TorusGeometry( 0.98, 0.07, 5, 16 ).rotateX( Math.PI / 2 ), 0xc9c5bc, 0, 0.42, 0 ), drum( 0.95, 0.04, 0x4fa9c8, 0, 0.28, 0, 16 ), drum( 0.3, 0.5, 0x8f8b84, 0, 0, 0, 8 ), bush( 0.42, 0x6a6e73, 0, 0.86, 0 ), drum( 0.34, 0.02, 0x8fd0e4, 0, 0.5, 0, 10 ) ] ),
		fountainSlab: mergeGeometries( [ box( 2, 0.4, 2, 0xb9b5ac, 0, 0, 0 ), box( 1.8, 0.03, 1.8, 0x4fa9c8, 0, 0.39, 0 ), box( 0.22, 1.5, 1.1, 0x5f6266, 0, 0.3, 0 ), box( 0.03, 1.36, 1.0, 0x9fd6e8, 0.125, 0.36, 0 ), box( 0.03, 1.36, 1.0, 0x9fd6e8, - 0.125, 0.36, 0 ) ] ),
		// --- what the map has ---
		pole: mergeGeometries( [ tube( 0.14, 9.5, 0x6b5642, 0, 0, 0 ), box( 2.2, 0.12, 0.12, 0x6b5642, 0, 8.6, 0 ), box( 1.5, 0.1, 0.1, 0x6b5642, 0, 7.7, 0 ), ...[ - 1, - 0.5, 0.5, 1 ].map( x => drum( 0.05, 0.16, 0xd9dde0, x, 8.72, 0, 5 ) ), drum( 0.2, 0.6, 0x8d9298, 0.3, 6.6, 0, 8 ) ] ),
		// (3 m runs along z.)
		fence: mergeGeometries( [ tube( 0.04, 1.7, 0x4a4f55, 0, 0, - 1.5, 5 ), box( 0.04, 0.04, 3, 0x4a4f55, 0, 1.55, 0 ), box( 0.04, 0.04, 3, 0x4a4f55, 0, 0.12, 0 ), ...[ - 1.25, - 0.75, - 0.25, 0.25, 0.75, 1.25 ].map( z => box( 0.02, 1.4, 0.02, 0x5a5f65, 0, 0.14, z ) ) ] ),
		wall: mergeGeometries( [ box( 0.3, 1.3, 3, 0xa9a59c, 0, 0, 0 ), box( 0.38, 0.08, 3, 0xbdb9b0, 0, 1.3, 0 ) ] ),
		hedge: hedge( 3, 1.1, 0.7, 0x4c6e40, 0, 0, 0 ),
		bollard: mergeGeometries( [ drum( 0.09, 0.95, 0x2b2e31, 0, 0, 0, 8 ), drum( 0.1, 0.06, 0xd9dde0, 0, 0.78, 0, 8 ) ] ),
		// (Public art: a plinth and a piece on it, three kinds, the instance's colour the piece's.)
		art0: mergeGeometries( [ box( 1.2, 0.4, 1.2, 0x8f8b84, 0, 0, 0 ), part( new BoxGeometry( 0.5, 2.6, 0.5 ).rotateY( 0.5 ).rotateZ( 0.16 ), 0xffffff, 0, 1.7, 0 ), part( new BoxGeometry( 0.4, 1.6, 0.4 ).rotateY( 1.1 ).rotateZ( - 0.4 ), 0xffffff, 0.3, 1.5, 0.2 ) ] ),
		art1: mergeGeometries( [ drum( 0.7, 0.3, 0x8f8b84, 0, 0, 0, 10 ), part( new TorusGeometry( 1.0, 0.14, 6, 14 ), 0xffffff, 0, 1.5, 0 ), part( new TorusGeometry( 0.6, 0.1, 6, 12 ).rotateY( 1.2 ), 0xffffff, 0, 1.5, 0 ) ] ),
		art2: mergeGeometries( [ box( 1.0, 0.9, 1.0, 0x8f8b84, 0, 0, 0 ), bush( 0.7, 0xffffff, 0, 1.55, 0 ), part( new ConeGeometry( 0.35, 1.2, 5 ), 0xffffff, 0.1, 2.6, 0 ) ] ),
		flagpole: mergeGeometries( [ tube( 0.06, 9, 0xd9dde0, 0, 0, 0 ), drum( 0.1, 0.1, 0xe3c14a, 0, 9, 0, 6 ) ] ),
		flag: box( 0.02, 0.9, 1.6, 0xffffff, 0, 7.9, 0.86 ),
		postbox: mergeGeometries( [ box( 0.55, 1.1, 0.5, 0xc22f3a, 0, 0.12, 0 ), box( 0.06, 0.12, 0.06, 0x2b2e31, - 0.2, 0, - 0.18 ), box( 0.06, 0.12, 0.06, 0x2b2e31, 0.2, 0, 0.18 ), box( 0.4, 0.05, 0.02, 0x2b2e31, 0, 0.95, 0.26 ) ] ),
		bikes: mergeGeometries( [ hoop( - 0.8 ), hoop( 0 ), hoop( 0.8 ) ] ),
		bin: mergeGeometries( [ drum( 0.28, 0.85, 0x3a4046, 0, 0, 0, 10 ), drum( 0.31, 0.07, 0x23272b, 0, 0.85, 0, 10 ) ] ),
		// (A bike share dock: a rail, posts, four bikes' worth of frames.)
		bikeshare: mergeGeometries( [ box( 0.12, 0.1, 5, 0x3a4046, 0, 0, 0 ), ...[ - 2, - 1, 0, 1, 2 ].map( z => box( 0.1, 0.8, 0.1, 0x3a4046, 0, 0, z ) ), ...[ - 1.5, - 0.5, 0.5, 1.5 ].flatMap( z => [ box( 1.3, 0.08, 0.06, 0x2f8fc8, 0.75, 0.55, z ), drum( 0.03, 0.5, 0x23272b, 0.25, 0.1, z, 5 ), part( new TorusGeometry( 0.3, 0.035, 4, 10 ), 0x23272b, 0.3, 0.33, z ), part( new TorusGeometry( 0.3, 0.035, 4, 10 ), 0x23272b, 1.25, 0.33, z ), box( 0.3, 0.06, 0.12, 0x23272b, 1.0, 0.85, z ) ] ), box( 0.5, 1.9, 0.3, 0x2f8fc8, 0, 0, - 2.9 ) ] ),
		memorial: mergeGeometries( [ box( 1.6, 0.25, 1.0, 0x8f8b84, 0, 0, 0 ), box( 1.1, 1.5, 0.35, 0x6f6d68, 0, 0.25, 0 ), box( 0.7, 0.45, 0.02, 0xb08d57, 0, 1.0, 0.19 ) ] ),
		// (A billboard: its face toward +z, the instance's colour the poster's.)
		billboard: mergeGeometries( [ tube( 0.16, 5, 0x4a4f55, - 2, 0, 0 ), tube( 0.16, 5, 0x4a4f55, 2, 0, 0 ), box( 6.4, 3.3, 0.25, 0x2b2e31, 0, 4.6, 0 ), box( 6, 2.9, 0.04, 0xffffff, 0, 4.8, 0.14 ), box( 2.2, 0.5, 0.04, 0xf4f0ea, - 1.5, 6.7, 0.17 ) ] ),
		pin: mergeGeometries( pinParts() ),
		// --- a gas station (its length along z) ---
		canopy: mergeGeometries( [ box( 1, 0.55, 1, 0xf4f0ea, 0, 4.8, 0 ), box( 1.01, 0.18, 1.01, 0xffffff, 0, 4.98, 0 ) ] ),
		column: tube( 0.16, 4.8, 0xd9dde0, 0, 0, 0, 8 ),
		// (Two machines on an island: a screen, keys and a hose to each side. The caps and skirts, `pumpBand`, take the station's colour.)
		pump: mergeGeometries( [ box( 1.1, 0.16, 3.2, 0xb9b5ac, 0, 0, 0 ), ...[ - 0.75, 0.75 ].flatMap( z => [ box( 0.5, 1.55, 0.8, 0xf0eee8, 0, 0.16, z ), ...[ - 1, 1 ].flatMap( x => [
			box( 0.02, 0.3, 0.46, 0x1c2024, x * 0.255, 1.22, z - 0.08 ), box( 0.02, 0.2, 0.3, 0x3a4046, x * 0.255, 0.95, z - 0.08 ), box( 0.1, 0.34, 0.12, 0x202428, x * 0.29, 0.85, z + 0.28 ), box( 0.04, 0.05, 0.05, 0x202428, x * 0.33, 0.45, z + 0.34 ), box( 0.035, 0.75, 0.035, 0x202428, x * 0.36, 0.42, z + 0.36 ),
		] ) ] ), drum( 0.08, 0.9, 0xf0b429, 0, 0.16, - 1.5, 6 ), drum( 0.08, 0.9, 0xf0b429, 0, 0.16, 1.5, 6 ) ] ),
		pumpBand: mergeGeometries( [ - 0.75, 0.75 ].flatMap( z => [ box( 0.56, 0.3, 0.86, 0xffffff, 0, 1.71, z ), box( 0.52, 0.26, 0.82, 0xffffff, 0, 0.17, z ) ] ) ),
		// (The canopy's coloured band, the kiosk's and the price sign's take the station's colour.)
		canopyBand: mergeGeometries( [ box( 1.012, 0.3, 1.012, 0xffffff, 0, 4.92, 0 ) ] ),
		priceSign: mergeGeometries( [ box( 0.3, 6.4, 0.3, 0xd9dde0, 0, 0, 0 ), box( 0.4, 3, 2, 0xf4f2ec, 0, 3.6, 0 ), box( 0.42, 0.5, 1.7, 0x202428, 0, 3.8, 0 ), box( 0.42, 0.5, 1.7, 0x202428, 0, 4.5, 0 ), box( 0.42, 0.5, 1.7, 0x202428, 0, 5.2, 0 ) ] ),
		priceBand: mergeGeometries( [ box( 0.44, 0.7, 2.04, 0xffffff, 0, 5.9, 0 ) ] ),
		// (A gas station's shop: its glass front and door toward +z.)
		kiosk: mergeGeometries( [ box( 9, 3.3, 6, 0xe9e6df, 0, 0, 0 ), box( 9.3, 0.25, 6.3, 0xd3d0c8, 0, 3.3, 0 ), box( 7.6, 1.9, 0.08, 0x3b4a55, 0, 0.5, 3.0 ), box( 1.1, 2.2, 0.1, 0x27323a, 2.2, 0, 3.02 ), box( 1.2, 0.9, 0.9, 0x6f7479, - 3.2, 3.55, - 1.4 ), box( 0.9, 1.1, 0.5, 0xd8343a, - 3.9, 0, 3.3 ), box( 0.9, 1.1, 0.5, 0x2f6fb5, - 2.9, 0, 3.3 ) ] ),
		kioskBand: mergeGeometries( [ box( 9.32, 0.5, 6.32, 0xffffff, 0, 2.75, 0 ) ] ),
		// --- an RV park's: front toward +z ---
		motorhome: mergeGeometries( [ box( 2.4, 2.45, 6.0, 0xf2f0ea, 0, 0.55, - 0.9 ), box( 2.25, 1.55, 1.7, 0xe9e7e1, 0, 0.55, 2.95 ), box( 2.4, 0.95, 1.5, 0xf2f0ea, 0, 2.05, 2.75 ), box( 2.0, 0.65, 0.06, 0x27323a, 0, 1.35, 3.8 ), box( 2.42, 0.6, 1.0, 0x27323a, 0, 1.4, 2.9 ),
			box( 2.42, 0.7, 1.5, 0x3b4a55, 0, 1.7, 0.4 ), box( 2.42, 0.7, 1.2, 0x3b4a55, 0, 1.7, - 2.6 ), box( 2.5, 0.8, 0.8, 0x1c1e20, 0, 0, 2.6 ), box( 2.5, 0.8, 0.8, 0x1c1e20, 0, 0, - 2.3 ), box( 0.9, 0.3, 1.2, 0xd9dde0, 0, 3.0, - 1.5 ),
			box( 2.3, 0.06, 3.6, 0xd9d2bd, 2.3, 2.55, - 1.0 ), box( 0.05, 2.55, 0.05, 0x9aa0a6, 3.4, 0, 0.7 ), box( 0.05, 2.55, 0.05, 0x9aa0a6, 3.4, 0, - 2.7 ), box( 0.08, 1.95, 0.75, 0xd9dde0, 1.21, 0.6, - 1.2 ) ] ),
		motorhomeStripe: mergeGeometries( [ box( 2.43, 0.26, 6.0, 0xffffff, 0, 1.15, - 0.9 ), box( 2.28, 0.26, 1.7, 0xffffff, 0, 1.15, 2.95 ) ] ),
		trailer: mergeGeometries( [ box( 2.4, 2.3, 5.8, 0xf0eee8, 0, 0.6, - 0.6 ), box( 2.2, 1.7, 0.5, 0xe6e4de, 0, 0.9, 2.5 ), box( 0.12, 0.12, 1.5, 0x4a4d52, - 0.4, 0.55, 3.2 ), box( 0.12, 0.12, 1.5, 0x4a4d52, 0.4, 0.55, 3.2 ), box( 0.1, 0.6, 0.1, 0x4a4d52, 0, 0, 3.8 ), box( 0.5, 0.6, 0.35, 0xd9dde0, 0, 0.65, 2.95 ),
			box( 2.5, 0.7, 0.7, 0x1c1e20, 0, 0, - 1.0 ), box( 2.42, 0.65, 1.4, 0x3b4a55, 0, 1.75, 0.8 ), box( 2.42, 0.65, 1.0, 0x3b4a55, 0, 1.75, - 2.4 ), box( 1.6, 0.6, 0.06, 0x3b4a55, 0, 1.75, - 3.5 ), box( 0.8, 0.28, 1.0, 0xd9dde0, 0, 2.9, - 0.6 ),
			box( 2.2, 0.06, 3.2, 0xcfd6c4, 2.25, 2.45, - 0.6 ), box( 0.05, 2.45, 0.05, 0x9aa0a6, 3.3, 0, 0.9 ), box( 0.05, 2.45, 0.05, 0x9aa0a6, 3.3, 0, - 2.1 ), box( 0.08, 1.85, 0.7, 0xd9dde0, 1.21, 0.65, - 0.2 ) ] ),
		trailerStripe: mergeGeometries( [ box( 2.43, 0.2, 5.8, 0xffffff, 0, 1.2, - 0.6 ), box( 2.43, 0.1, 5.8, 0xffffff, 0, 1.5, - 0.6 ) ] ),
		camper: mergeGeometries( [ box( 2.0, 1.7, 5.2, 0xeeece6, 0, 0.5, 0 ), box( 1.9, 0.5, 2.6, 0xeeece6, 0, 2.2, - 0.8 ), box( 1.8, 0.6, 0.06, 0x27323a, 0, 1.45, 2.61 ), box( 2.02, 0.55, 3.4, 0x3b4a55, 0, 1.5, - 0.2 ), box( 2.1, 0.7, 0.7, 0x1c1e20, 0, 0, 1.6 ), box( 2.1, 0.7, 0.7, 0x1c1e20, 0, 0, - 1.6 ) ] ),
		camperStripe: mergeGeometries( [ box( 2.03, 0.22, 5.2, 0xffffff, 0, 1.0, 0 ) ] ),
		// --- a campground's: their doors toward +z ---
		domeTent: domeTent(), cabinTent: cabinTent(),
		fireRing: mergeGeometries( [ drum( 0.5, 0.05, 0x3a3530, 0, 0, 0, 9 ), ...Array.from( { length: 9 }, ( _, k ) => box( 0.3, 0.2, 0.2, k % 2 ? 0x8b8780 : 0x767169, Math.cos( k / 9 * Math.PI * 2 ) * 0.52, 0, Math.sin( k / 9 * Math.PI * 2 ) * 0.52 ) ), box( 0.6, 0.09, 0.1, 0x5d4632, 0, 0.05, 0.05 ), box( 0.1, 0.09, 0.55, 0x4b3828, 0.05, 0.12, 0 ) ] ),
		campTable: mergeGeometries( [ box( 0.8, 0.06, 1.8, 0x9a7a52, 0, 0.74, 0 ), box( 0.28, 0.05, 1.8, 0x9a7a52, - 0.62, 0.44, 0 ), box( 0.28, 0.05, 1.8, 0x9a7a52, 0.62, 0.44, 0 ), box( 1.5, 0.74, 0.08, 0x7a5f3f, 0, 0, - 0.65 ), box( 1.5, 0.74, 0.08, 0x7a5f3f, 0, 0, 0.65 ) ] ),
	};

}

// Faces of one tone, each given as its corners, for a tent: [ [ corners ], hex ].
function cloth( faces ) {

	const position = [], normal = [], color = [];
	for ( const [ corners, hex ] of faces ) for ( let i = 1; i + 1 < corners.length; i ++ ) {

		const [ a, b, c ] = [ corners[ 0 ], corners[ i ], corners[ i + 1 ] ], u = b.map( ( v, k ) => v - a[ k ] ), w = c.map( ( v, k ) => v - a[ k ] );
		let n = [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ];
		const mid = [ 0, 1, 2 ].map( k => ( a[ k ] + b[ k ] + c[ k ] ) / 3 - ( k === 1 ? 0.3 : 0 ) ), turned = n[ 0 ] * mid[ 0 ] + n[ 1 ] * mid[ 1 ] + n[ 2 ] * mid[ 2 ] < 0, long = Math.hypot( ...n ) * ( turned ? - 1 : 1 );
		n = n.map( v => v / long ); tone.set( hex );
		for ( const p of turned ? [ a, c, b ] : [ a, b, c ] ) { position.push( ...p ); normal.push( ...n ); color.push( tone.r * 255, tone.g * 255, tone.b * 255 ); }

	}

	const g = new BufferGeometry();
	for ( const [ name, list ] of Object.entries( { position, normal } ) ) g.setAttribute( name, new BufferAttribute( new Float32Array( list ), 3 ) );
	g.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
	g.setAttribute( 'leaf', new BufferAttribute( new Uint8Array( position.length / 3 * 4 ), 4, true ) );
	return g;

}

// A dome over crossed poles: its fly, a pale band at the foot, a dark door.
function domeTent() {

	const N = 8, ring = ( r, y ) => Array.from( { length: N }, ( _, k ) => [ Math.cos( ( k + 0.5 ) / N * Math.PI * 2 ) * r * 1.35, y, Math.sin( ( k + 0.5 ) / N * Math.PI * 2 ) * r * 1.25 ] ), rings = [ ring( 1, 0 ), ring( 0.94, 0.5 ), ring( 0.7, 1.0 ), ring( 0.32, 1.32 ) ], faces = [ [ ring( 0.32, 1.32 ), 0xffffff ] ];
	for ( let r = 0; r < 3; r ++ ) for ( let k = 0; k < N; k ++ ) { const j = ( k + 1 ) % N; faces.push( [ [ rings[ r ][ k ], rings[ r ][ j ], rings[ r + 1 ][ j ], rings[ r + 1 ][ k ] ], k % 2 ? 0xe4e4e4 : 0xffffff ] ); }
	faces.push( [ [ [ - 0.42, 0.04, 1.2 ], [ 0.42, 0.04, 1.2 ], [ 0.3, 0.66, 1.12 ], [ 0, 0.98, 0.93 ], [ - 0.3, 0.66, 1.12 ] ], 0x33363a ] );
	return cloth( faces );

}

// A family's, with upright sides: a ridge roof, an awning on two poles over the door.
function cabinTent() {

	const w = 1.7, d = 1.6, h = 1.45, top = 2.05, a = [ [ - w, 0, - d ], [ w, 0, - d ], [ w, 0, d ], [ - w, 0, d ] ], b = a.map( ( [ x, , z ] ) => [ x * 0.92, h, z * 0.94 ] ), e = [ [ - w * 0.8, top, 0 ], [ w * 0.8, top, 0 ] ];
	const tent = cloth( [
		...a.map( ( p, k ) => [ [ p, a[ ( k + 1 ) % 4 ], b[ ( k + 1 ) % 4 ], b[ k ] ], 0xe6e2d8 ] ),
		[ [ b[ 0 ], b[ 1 ], e[ 1 ], e[ 0 ] ], 0xffffff ], [ [ b[ 3 ], b[ 2 ], e[ 1 ], e[ 0 ] ], 0xffffff ], [ [ b[ 1 ], b[ 2 ], e[ 1 ] ], 0xf0f0f0 ], [ [ b[ 0 ], b[ 3 ], e[ 0 ] ], 0xf0f0f0 ],
		[ [ [ - 0.5, 0.03, d + 0.02 ], [ 0.5, 0.03, d + 0.02 ], [ 0.46, 1.3, d * 0.95 + 0.03 ], [ - 0.46, 1.3, d * 0.95 + 0.03 ] ], 0x33363a ],
	] );
	return mergeGeometries( [ tent, ...[ box( 2.9, 0.03, 1.5, 0xffffff, 0, h + 0.02, d + 0.65 ), box( 0.04, h, 0.04, 0x9aa0a6, - 1.4, 0, d + 1.36 ), box( 0.04, h, 0.04, 0x9aa0a6, 1.4, 0, d + 1.36 ) ] ] );

}

const pinParts = () => [ drum( 0.02, 2.1, 0xf4f0ea, 0, 0, 0, 5 ), box( 0.02, 0.32, 0.5, 0xd8343a, 0, 1.76, 0.26 ) ];

// A golf course's flags by themselves, out past the first square: [ [ e, n ] ] (dm).
export function buildPins( pins, at ) {

	const group = new Group(), squares = [], flags = new Copies( mergeGeometries( pinParts() ), paintedMaterial(), 96 );
	group.name = 'pins';
	flags.smash = 'pin';
	for ( const [ e10, n10 ] of pins ) flags.add( e10 / 10, at( e10 / 10, n10 / 10 ), n10 / 10, hash( e10, n10 ) * 6, 0, 1, 1, 1, 0xffffff );
	flags.build( group, squares, false, NEAR );
	return { group, count: pins.length, update( camera ) { for ( const cell of squares ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}

// Whether a spot is on something of the map's that nothing loose (a park's tree, a picnic table, a
// flower bed) should stand on: a golf green or tee, a pool, a fountain, a courtyard.
export function featureTest( features ) {

	const rings = [ ...features?.greens ?? [], ...features?.tees ?? [], ...features?.pools ?? [] ].map( flat => {

		const p = [];
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i + 1 < flat.length; i += 2 ) {

			const x = flat[ i ] / 10, y = flat[ i + 1 ] / 10;
			p.push( { x, y } );
			x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y );

		}

		return { p, x0, y0, x1, y1 };

	} );
	const grid = new Map();
	const add = ( key, item ) => { if ( ! grid.has( key ) ) grid.set( key, [] ); grid.get( key ).push( item ); };
	for ( const r of rings ) for ( let x = Math.floor( ( r.x0 - 2 ) / 60 ); x <= Math.floor( ( r.x1 + 2 ) / 60 ); x ++ ) for ( let y = Math.floor( ( r.y0 - 2 ) / 60 ); y <= Math.floor( ( r.y1 + 2 ) / 60 ); y ++ ) add( `${ x },${ y }`, r );
	// (A gas station's pad, as rounds along its canopy; an RV park's pitches.)
	const pads = [];
	for ( const [ e, n, h100, halfL, halfS, laid ] of features?.fuel ?? [] ) if ( laid ) for ( let along = - halfL; along <= halfL + 0.01; along += Math.max( 2, halfS ) ) pads.push( [ e + Math.sin( h100 / 100 ) * along * 10, n + Math.cos( h100 / 100 ) * along * 10, halfS + 1 ] );
	for ( const [ , pitches ] of features?.rv ?? [] ) for ( let i = 0; i + 2 < pitches.length; i += 3 ) for ( const along of [ - 2.6, 2.6 ] ) pads.push( [ pitches[ i ] + Math.sin( pitches[ i + 2 ] / 100 ) * along * 10, pitches[ i + 1 ] + Math.cos( pitches[ i + 2 ] / 100 ) * along * 10, 2.2 ] );
	for ( const [ e, n, h100 ] of features?.camps ?? [] ) for ( const along of [ - 2.6, 1, 4 ] ) pads.push( [ e + Math.sin( h100 / 100 ) * along * 10, n + Math.cos( h100 / 100 ) * along * 10, 3 ] );
	for ( const [ e10, n10, r ] of [ ...features?.courts ?? [], ...( features?.fountains ?? [] ).map( ( [ e, n, r ] ) => [ e, n, r + 1.6 ] ), ...pads ] ) {

		const e = e10 / 10, n = n10 / 10;
		for ( let x = Math.floor( ( e - r ) / 60 ); x <= Math.floor( ( e + r ) / 60 ); x ++ ) for ( let y = Math.floor( ( n - r ) / 60 ); y <= Math.floor( ( n + r ) / 60 ); y ++ ) add( `${ x },${ y }`, { e, n, r } );

	}

	return ( e, n ) => {

		for ( const item of grid.get( `${ Math.floor( e / 60 ) },${ Math.floor( n / 60 ) }` ) ?? [] ) {

			if ( item.r ) { if ( Math.hypot( e - item.e, n - item.n ) < item.r + 1 ) return true; continue; }
			if ( e < item.x0 - 2 || e > item.x1 + 2 || n < item.y0 - 2 || n > item.y1 + 2 ) continue;
			const p = item.p;
			let hit = false;
			for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) if ( ( p[ i ].y > n ) !== ( p[ j ].y > n ) && e < ( p[ j ].x - p[ i ].x ) * ( n - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;
			if ( hit ) return true;

		}

		return false;

	};

}

/**
 * @param features make-features.py's file
 * @param at the ground's height at (east, north)
 * @param built district.js's buildingTest (walled: the same, of buildings that stand on the ground); roadsNear build.js's roadGrid; nearestRoad its roadIndex
 * @param kindAt the ground's kind at a spot; skip (east, north) => true where nothing should be put
 */
export function buildFeatures( features, at, { built = () => false, walled = built, roadsNear = () => false, nearestRoad = () => null, anyRoad = nearestRoad, kindAt = () => 'land', skip = null, hard = null, poleTurn = null, morePoles = null } = {} ) {

	const group = new Group();
	group.name = 'features';
	const material = paintedMaterial();
	const parts = kit();
	const far = new Set( [ 'pole', 'billboard', 'flagpole', 'flag', 'rowTree', 'tub', 'crown', 'canopy', 'canopyBand', 'column', 'priceSign', 'priceBand', 'kiosk', 'kioskBand', 'motorhome', 'motorhomeStripe', 'trailer', 'trailerStripe', 'lamp' ] );
	const copies = Object.fromEntries( Object.keys( parts ).map( name => [ name, new Copies( parts[ name ], material, CELL ) ] ) );
	// (What's hit and knocked over: smash.js.)
	for ( const name in copies ) copies[ name ].smash = name;
	const count = {}, spots = [];
	const tally = ( name, by = 1 ) => { count[ name ] = ( count[ name ] ?? 0 ) + by; };
	const put = ( name, e, n, heading = 0, hex = 0xffffff, sx = 1, sy = 1, sz = 1, pitch = 0, lift = 0 ) => {

		// (Never inside a building's walls, whatever put it there.)
		if ( ( walled ?? built )( e, n ) ) return;
		copies[ name ].add( e, at( e, n ) + lift, n, heading, pitch, sx, sy, sz, hex );
		tally( name );

	};
	const tree = ( e, n, turn, hex, sx = 1, sy = 1, sz = 1, lift = 0 ) => { put( 'tub', e, n, turn, 0xffffff, sx, sy, sz, 0, lift ); put( 'crown', e, n, turn, hex, sx, sy, sz, 0, lift ); };
	const planter = ( e, n, turn, hex, sx = 1, sy = 1, sz = 1, lift = 0 ) => { put( 'planter', e, n, turn, 0xffffff, sx, sy, sz, 0, lift ); put( 'blooms', e, n, turn, hex, sx, sy, sz, 0, lift ); };
	const paved = new Flats( at ), plain = new Flats( at ), solid = new Solid();
	const pairs = flat => { const p = []; for ( let i = 0; i + 1 < flat.length; i += 2 ) p.push( new Vector2( flat[ i ] / 10, flat[ i + 1 ] / 10 ) ); return p; };
	const open = ( e, n, margin = 0.6 ) => ! skip?.( e, n ) && ! built( e, n ) && ! roadsNear( e, n, margin ) && kindAt( e, n ) !== 'sea' && kindAt( e, n ) !== 'lake';
	// Facing the nearest street (a compass heading), or a made-up way where there's none near.
	const facing = ( e, n, seed ) => {

		const road = nearestRoad( e, n, 30 );
		return road ? Math.atan2( road[ 0 ] - e, road[ 1 ] - n ) : hash( seed, 3 ) * Math.PI * 2;

	};
	// Something wide by a street, its bikes away from it: [ east, north, heading to the street ] where all of
	// it's off the road and out of the buildings, moved back from the street a little if need be; or null.
	// half: its half length along the street; front, back: how far it reaches to the street and away.
	const offRoad = ( e, n, turn, half, front, back ) => {

		const fx = Math.sin( turn ), fy = Math.cos( turn );
		for ( let move = 0; move < 3; move += 0.5 ) {

			const x = e - fx * move, y = n - fy * move;
			if ( [ front, - back ].every( f => [ - half, - half / 2, 0, half / 2, half ].every( s => { const a = x + fx * f + fy * s, b = y + fy * f - fx * s; return ! roadsNear( a, b, 0.1 ) && ! built( a, b ); } ) ) ) return [ x, y, turn ];

		}

		return null;

	};
	const inside = ( p, x, y ) => {

		let hit = false;
		for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;
		return hit;

	};
	// A fountain of one of the kinds, by where it is.
	const FOUNTAINS = [ 'fountain', 'fountainBowl', 'fountainJets', 'fountainBall', 'fountainSlab', 'fountain', 'fountainBowl' ];
	const fountain = ( e, n, r ) => { put( FOUNTAINS[ Math.floor( hash( e * 0.37, n * 0.61 ) * FOUNTAINS.length ) ], e, n, hash( e, n ) * 6.28, 0xffffff, r, Math.min( 1.6, 0.7 + r * 0.25 ), r ); };
	// Whether a round thing of radius r at (e, n) is clear of every building: its middle, and
	// points round its edge and half way in.
	const clear = ( e, n, r ) => {

		if ( built( e, n ) ) return false;
		for ( let k = 0; k < 12; k ++ ) for ( const share of [ 1, 0.5 ] ) if ( built( e + Math.cos( k * Math.PI / 6 ) * r * share, n + Math.sin( k * Math.PI / 6 ) * r * share ) ) return false;
		return true;

	};

	// --- squares and pedestrian areas -------------------------------------------------------
	for ( const [ index, ring ] of ( features?.plazas ?? [] ).entries() ) {

		const p = pairs( ring );
		if ( p.length < 3 ) continue;
		const area = Math.abs( ShapeUtils.area( p ) );
		const mid = p.reduce( ( s, v ) => s.add( v ), new Vector2() ).divideScalar( p.length );
		if ( skip?.( mid.x, mid.y ) ) continue;
		paved.ring( p, PAVING[ index % PAVING.length ], 0.07 );
		tally( 'plazas' );
		if ( area < 120 ) continue;
		// Its furniture, a spot every 8 m or so: what's there by chance, most left clear to walk on.
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) { x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y ); }
		const crown = [ 0x4f8a3f, 0x5f9a47, 0x3f7a45, 0x7aa84f ][ index % 4 ];
		for ( let x = x0 + 4; x < x1; x += 8 ) for ( let y = y0 + 4; y < y1; y += 8 ) {

			const e = x + ( hash( x, y ) - 0.5 ) * 3, n = y + ( hash( y, x ) - 0.5 ) * 3;
			if ( ! inside( p, e, n ) || ! inside( p, e + 1.6, n ) || ! inside( p, e - 1.6, n ) || ! inside( p, e, n + 1.6 ) || ! inside( p, e, n - 1.6 ) || ! open( e, n, 2.2 ) ) continue;
			const pick = hash( e, n * 1.7 );
			if ( pick < 0.2 ) tree( e, n, pick * 30, crown, 1, 0.9 + hash( e, 5 ) * 0.4, 1 );
			else if ( pick < 0.34 ) put( 'seat', e, n, facing( e, n, index ) + Math.PI / 2 );
			else if ( pick < 0.44 ) planter( e, n, 0, BLOOMS[ Math.floor( hash( e, 9 ) * BLOOMS.length ) ] );
			else if ( pick < 0.5 ) put( 'lamp', e, n );
			else if ( pick < 0.53 ) put( 'bin', e, n );

		}

	}

	// --- courtyards among big buildings -----------------------------------------------------
	for ( const [ index, [ e10, n10, r0 ] ] of ( features?.courts ?? [] ).entries() ) {

		const e = e10 / 10, n = n10 / 10;
		// (Drawn smaller where a building's in the way, as a house made up since it was sized; left
		// out if there isn't room for a small one.)
		const r = [ r0, r0 * 0.8, r0 * 0.62 ].find( r => r >= 3.5 && clear( e, n, r + 0.4 ) );
		if ( ! r ) continue;
		if ( skip?.( e, n ) || roadsNear( e, n, r * 0.7 ) || kindAt( e, n ) !== 'land' ) continue;
		// (Level enough to lie flat on.)
		if ( Math.abs( at( e + r, n ) - at( e - r, n ) ) > 0.9 || Math.abs( at( e, n + r ) - at( e, n - r ) ) > 0.9 ) continue;
		tally( 'courts' );
		const tone = PAVING[ index % PAVING.length ];
		paved.disc( e, n, r, 0x8f8a80, 0.06 );
		paved.disc( e, n, r - 0.7, tone, 0.09 );
		const crown = [ 0x4f8a3f, 0x5f9a47, 0x3f7a45, 0x6f9a3f, 0x4f8a3f, 0x5f9a47, 0xd59ab0 ][ index % 7 ];
		const turn = hash( index, 1 ) * Math.PI * 2;
		if ( r >= 9 ) {

			paved.disc( e, n, r * 0.42, 0x8f8a80, 0.11 );
			fountain( e, n, r * 0.3 );

		} else if ( r >= 6.5 ) tree( e, n, turn, crown, 1.15, 1.15, 1.15, 0.09 );
		else planter( e, n, turn, BLOOMS[ index % BLOOMS.length ], 1.2, 1, 1.2, 0.09 );
		// Seats facing in, planters or trees between them, a lamp or two at the edge.
		const seats = Math.max( 3, Math.min( 7, Math.round( r * 0.55 ) ) );
		for ( let i = 0; i < seats; i ++ ) {

			const a = turn + i / seats * Math.PI * 2, b = a + Math.PI / seats;
			const se = e + Math.sin( a ) * r * 0.66, sn = n + Math.cos( a ) * r * 0.66;
			// (A seat's back is at -x, its length along z: turned to look at the middle.)
			put( 'seat', se, sn, a - Math.PI / 2, 0xffffff, 1, 1, 1, 0, 0.09 );
			const pe = e + Math.sin( b ) * r * 0.8, pn = n + Math.cos( b ) * r * 0.8;
			if ( r >= 8 && i % 2 === 0 ) tree( pe, pn, b, crown, 0.8, 0.9, 0.8, 0.09 );
			else planter( pe, pn, b, BLOOMS[ ( index + i ) % BLOOMS.length ], 1, 1, 1, 0.09 );

		}

		for ( let i = 0; i < ( r >= 8 ? 3 : 2 ); i ++ ) {

			const a = turn + 0.5 + i / ( r >= 8 ? 3 : 2 ) * Math.PI * 2;
			put( 'lamp', e + Math.sin( a ) * ( r - 0.6 ), n + Math.cos( a ) * ( r - 0.6 ), 0, 0xffffff, 1, 1, 1, 0, 0.06 );

		}

		put( 'bin', e + Math.sin( turn + 2.2 ) * ( r - 0.9 ), n + Math.cos( turn + 2.2 ) * ( r - 0.9 ) );
		spots.push( [ 'court', e, n, r ] );

	}

	// --- fountains, pools -------------------------------------------------------------------
	for ( const [ e10, n10, r ] of features?.fountains ?? [] ) {

		const e = e10 / 10, n = n10 / 10;
		if ( skip?.( e, n ) || ! clear( e, n, r + 0.3 ) ) continue;
		paved.disc( e, n, clear( e, n, r + 1.6 ) ? r + 1.6 : r + 0.3, 0xbfb9ae, 0.08 );
		fountain( e, n, r );
		spots.push( [ 'fountain', e, n, r ] );

	}

	const pooled = [];
	for ( const ring of features?.pools ?? [] ) {

		const p = pairs( ring );
		if ( p.length < 3 || p.some( v => built( v.x, v.y ) ) || built( p.reduce( ( s, v ) => s + v.x, 0 ) / p.length, p.reduce( ( s, v ) => s + v.y, 0 ) / p.length ) ) continue;
		const y = Math.max( ...p.map( v => at( v.x, v.y ) ) ) + 0.12;
		// The water level, a pale coping round it standing just proud of the ground.
		for ( const [ a, b, c ] of ShapeUtils.triangulateShape( p, [] ) ) pooled.push( - p[ a ].x, y, p[ a ].y, - p[ b ].x, y, p[ b ].y, - p[ c ].x, y, p[ c ].y );
		p.forEach( ( a, i ) => {

			const b = p[ ( i + 1 ) % p.length ], d = a.distanceTo( b );
			if ( d < 0.3 ) return;
			const ox = ( b.y - a.y ) / d * 0.3, oy = - ( b.x - a.x ) / d * 0.3;
			solid.quad( [ - ( a.x - ox ), y + 0.06, a.y - oy ], [ - ( b.x - ox ), y + 0.06, b.y - oy ], [ - ( b.x + ox ), y + 0.06, b.y + oy ], [ - ( a.x + ox ), y + 0.06, a.y + oy ], [ 0, 1, 0 ], 0xe6e2d8 );

		} );
		tally( 'pools' );
		spots.push( [ 'pool', p[ 0 ].x, p[ 0 ].y, 6 ] );

	}

	// --- gas stations -----------------------------------------------------------------------
	// A canopy where the map has one (or on the clear piece of its lot found for it): a coloured
	// band round its edge, columns, pump islands beneath on a concrete pad, a kiosk, a price sign.
	for ( const [ index, [ e10, n10, h100, halfL, halfS, laid = 0 ] ] of ( features?.fuel ?? [] ).entries() ) {

		let e = e10 / 10, n = n10 / 10;
		// (A gas station's lanes are often mapped as covered ways: its canopy stands over them all the same.)
		if ( ( hard ?? skip )?.( e, n ) || kindAt( e, n ) !== 'land' ) continue;
		const road = nearestRoad( e, n, 60 );
		// (Only a point on its shop is known: the pumps stand out front, toward the street.)
		if ( ! laid && road && walled( e, n ) ) {

			const d = Math.hypot( road[ 0 ] - e, road[ 1 ] - n ) || 1, ux = ( road[ 0 ] - e ) / d, uy = ( road[ 1 ] - n ) / d;
			for ( let out = 2; out < d - 8; out += 2 ) if ( ! walled( e + ux * out, n + uy * out ) ) { e += ux * ( out + 5 ); n += uy * ( out + 5 ); break; }

		}

		if ( walled( e, n ) ) continue;
		const heading = halfL ? h100 / 100 : road ? Math.atan2( road[ 3 ], road[ 4 ] ) : 0;
		const length = laid ? Math.min( 36, Math.max( 8, halfL * 2 ) ) : 12, width = laid ? Math.min( 14, Math.max( 5.5, halfS * 2 ) ) : 7;
		const sn = Math.sin( heading ), cs = Math.cos( heading );
		const spot = ( along, across ) => [ e + sn * along + cs * across, n + cs * along - sn * across ];
		const colour = SIGNS[ index % 4 ];
		put( 'canopy', e, n, heading, 0xffffff, width, 1, length );
		put( 'canopyBand', e, n, heading, colour, width, 1, length );
		const rows = width > 8.5 ? [ - width / 4, width / 4 ] : [ 0 ];
		const bays = Math.max( 1, Math.round( length / 8 ) );
		for ( const across of rows ) {

			for ( let i = 0; i <= bays; i ++ ) put( 'column', ...spot( ( i / bays - 0.5 ) * ( length - 1.6 ), across ), heading );
			for ( let i = 0; i < bays; i ++ ) {

				const [ pe, pn ] = spot( ( ( i + 0.5 ) / bays - 0.5 ) * ( length - 1.6 ), across );
				if ( ! roadsNear( pe, pn, - 1.2 ) ) { put( 'pump', pe, pn, heading ); put( 'pumpBand', pe, pn, heading, colour ); continue; }
				// (On a lane that runs under the canopy: the island's to one side of it.)
				for ( const shift of [ 1.4, - 1.4, 2.8, - 2.8 ] ) {

					const [ qe, qn ] = spot( ( ( i + 0.5 ) / bays - 0.5 ) * ( length - 1.6 ), across + shift );
					if ( Math.abs( across + shift ) < width / 2 - 0.6 && ! roadsNear( qe, qn, - 1.2 ) ) { put( 'pump', qe, qn, heading ); put( 'pumpBand', qe, qn, heading, colour ); break; }

				}


			}

		}

		// The pad it all stands on.
		const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, c ] ) => new Vector2( ...spot( a * ( length / 2 + 1.5 ), c * ( width / 2 + 1.5 ) ) ) );
		if ( ! corners.some( v => roadsNear( v.x, v.y, - 0.5 ) ) ) plain.ring( corners, 0xb9b6ae, 0.05 );
		// A kiosk at whichever end or side is clear, if no shop stands by already.
		let shop = false;
		for ( let k = 0; k < 16 && ! shop; k ++ ) shop = built( e + Math.cos( k * Math.PI / 8 ) * ( Math.max( length, width ) / 2 + 9 ), n + Math.sin( k * Math.PI / 8 ) * ( Math.max( length, width ) / 2 + 9 ) );
		if ( ! shop ) for ( const [ along, across, turn ] of [ [ 0, width / 2 + 7.5, Math.PI / 2 ], [ 0, - width / 2 - 7.5, - Math.PI / 2 ], [ length / 2 + 7.5, 0, 0 ], [ - length / 2 - 7.5, 0, Math.PI ] ] ) {

			const [ ke, kn ] = spot( along, across );
			if ( ! clear( ke, kn, 5.5 ) || roadsNear( ke, kn, 5 ) || kindAt( ke, kn ) !== 'land' || skip?.( ke, kn ) ) continue;
			// (Its door toward the pumps.)
			put( 'kiosk', ke, kn, heading + turn + Math.PI, 0xffffff );
			put( 'kioskBand', ke, kn, heading + turn + Math.PI, colour );
			break;

		}

		// The price sign: toward the street, at the lot's edge.
		if ( road ) {

			const d = Math.hypot( road[ 0 ] - e, road[ 1 ] - n ) || 1, reach = Math.max( 0, d - 10.5 );
			let se = e + ( road[ 0 ] - e ) / d * reach, sn2 = n + ( road[ 1 ] - n ) / d * reach;
			// (Never up through the canopy: past whichever end of it is nearer the street.)
			if ( Math.abs( ( se - e ) * sn + ( sn2 - n ) * cs ) < length / 2 + 1.2 && Math.abs( ( se - e ) * cs - ( sn2 - n ) * sn ) < width / 2 + 1.2 ) {

				const ends = [ 1, - 1 ].flatMap( end => [ 0, 1, - 1 ].map( side => spot( end * ( length / 2 + 2 ), side * width / 2 ) ) ).filter( ( [ x, y ] ) => ! roadsNear( x, y, 0.4 ) && ! built( x, y ) );
				const by = ends.sort( ( p, q ) => Math.hypot( p[ 0 ] - road[ 0 ], p[ 1 ] - road[ 1 ] ) - Math.hypot( q[ 0 ] - road[ 0 ], q[ 1 ] - road[ 1 ] ) )[ 0 ];
				if ( by ) [ se, sn2 ] = by;
				else se = NaN;

			}
			if ( ! Number.isNaN( se ) &&  ! built( se, sn2 ) && ! roadsNear( se, sn2, 0.2 ) ) { put( 'priceSign', se, sn2, Math.atan2( road[ 3 ], road[ 4 ] ), 0xffffff ); put( 'priceBand', se, sn2, Math.atan2( road[ 3 ], road[ 4 ] ), colour ); }

		}

		tally( 'fuel' );
		spots.push( [ 'fuel', e, n, Math.max( length, 14 ) ] );

	}

	// --- RV parks ---------------------------------------------------------------------------
	// A gravel pitch each, most with a motorhome or a trailer nose-in to its lane, an awning out
	// the side, a picnic table by it.
	for ( const [ , pitches, camps ] of [ ...features?.rv ?? [], ...features?.camps?.length ? [ [ null, features.camps.flatMap( c => c.slice( 0, 3 ) ), features.camps ] ] : [] ] ) {

		for ( let i = 0; i + 2 < pitches.length; i += 3 ) {

			const e = pitches[ i ] / 10, n = pitches[ i + 1 ] / 10, heading = pitches[ i + 2 ] / 100;
			if ( skip?.( e, n ) || built( e, n ) || ( camps ? /^(sea|lake)$/.test( kindAt( e, n ) ) : kindAt( e, n ) !== 'land' ) ) continue;
			const sn = Math.sin( heading ), cs = Math.cos( heading );
			const spot = ( along, across ) => [ e + sn * along + cs * across, n + cs * along - sn * across ];
			plain.ring( [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, c ] ) => new Vector2( ...spot( a * 4.8, c * 2.4 ) ) ), camps ? 0x948870 : 0xa9a498, camps ? 0.13 : 0.05 );
			// (A campground's own: a table and a ring of stones for the fire on every pitch, and on some a tent.)
			const stands = camps?.[ i / 3 ][ 3 ] ?? RV;
			if ( camps ) {

				put( 'fireRing', ...spot( 2.4, - 1.7 ), hash( e, n ) * 6 );
				if ( stands !== RV ) put( 'campTable', ...spot( 1.4, 1.5 ), heading + hash( e, n ) * 0.8 );
				if ( stands === TENT ) { const big = hash( n, e * 3 ); put( big < 0.35 ? 'cabinTent' : 'domeTent', ...spot( - 2.4, 0.2 ), heading + ( hash( e * 5, n ) - 0.5 ) * 0.9, TENTS[ Math.floor( hash( e, n * 2.3 ) * TENTS.length ) ], 1, 1, 0.9 + big * 0.3 ); tally( 'tents' ); }
				if ( stands !== RV ) { tally( 'pitches' ); if ( ( i / 3 ) % 12 === 0 ) spots.push( [ 'camp', e, n, 12 ] ); continue; }

			}

			const pick = hash( e * 0.71, n * 0.43 ), tint = SIGNS[ Math.floor( hash( e, n * 1.7 ) * 4 ) ];
			if ( pick < 0.14 && ! camps ) { tally( 'pitches' ); continue; }
			const kind = pick < 0.6 ? 'motorhome' : pick < 0.9 ? 'trailer' : 'camper';
			const size = 0.92 + hash( n, e ) * 0.16;
			put( kind, ...spot( kind === 'camper' ? 0.6 : - 0.2, - 0.5 ), heading, 0xffffff, 1, 1, size );
			put( kind + 'Stripe', ...spot( kind === 'camper' ? 0.6 : - 0.2, - 0.5 ), heading, tint, 1, 1, size );
			if ( hash( e * 1.3, n ) < 0.6 ) put( 'campTable', ...spot( - 2.6, 1.7 ), heading + hash( e, n ) * 0.6 );
			tally( 'rvs' );
			if ( ( i / 3 ) % 12 === 0 ) spots.push( [ 'rv', e, n, 12 ] );

		}

	}

	// --- golf -------------------------------------------------------------------------------
	for ( const ring of features?.greens ?? [] ) { const p = pairs( ring ); if ( p.length > 2 ) { plain.ring( p, 0x86c96a, 0.06 ); tally( 'greens' ); spots.push( [ 'green', p[ 0 ].x, p[ 0 ].y, 10 ] ); } }
	for ( const ring of features?.tees ?? [] ) { const p = pairs( ring ); if ( p.length > 2 ) plain.ring( p, 0x6fb35a, 0.06 ); }
	for ( const ring of [ ...features?.bunkers ?? [] ] ) { const p = pairs( ring ); if ( p.length > 2 ) plain.ring( p, 0xe6d9a8, 0.06 ); }
	for ( const [ e10, n10 ] of features?.pins ?? [] ) put( 'pin', e10 / 10, n10 / 10, hash( e10, n10 ) * 6 );

	// --- poles, fences, walls, hedges, steps, rows of trees ---------------------------------
	for ( const [ e10, n10 ] of [ ...features?.poles ?? [], ...morePoles ?? [] ] ) {

		const e = e10 / 10, n = n10 / 10;
		// (One that wires hang from stands where the map has it, at a lane's edge too: the wires
		// would hang from nothing otherwise.)
		const wired = poleTurn?.( e10, n10 ) !== undefined;
		if ( wired ? built( e, n ) || kindAt( e, n ) === 'sea' : ! open( e, n, 0.15 ) ) continue;
		// (Its arms across the street it stands along.)
		const road = nearestRoad( e, n, 25 );
		// (...or, where wires hang from it, across them: wires.js.)
		put( 'pole', e, n, poleTurn?.( e10, n10 ) ?? ( road ? Math.atan2( road[ 3 ], road[ 4 ] ) : hash( e, n ) * 3 ) );

	}

	for ( const [ flat, kind ] of features?.barriers ?? [] ) {

		const p = pairs( flat ), name = [ 'fence', 'wall', 'hedge' ][ kind ];
		for ( let i = 0; i + 1 < p.length; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ], d = a.distanceTo( b );
			if ( d < 0.8 ) continue;
			const pieces = Math.max( 1, Math.round( d / 3 ) ), each = d / pieces, heading = Math.atan2( b.x - a.x, b.y - a.y );
			for ( let k = 0; k < pieces; k ++ ) {

				const t0 = k / pieces, t1 = ( k + 1 ) / pieces, e = a.x + ( b.x - a.x ) * ( t0 + t1 ) / 2, n = a.y + ( b.y - a.y ) * ( t0 + t1 ) / 2;
				// (A gap where a street or a building is: a gate, a wall of its own.)
				if ( skip?.( e, n ) || built( e, n ) || roadsNear( e, n, 0.1 ) ) continue;
				const y0 = at( a.x + ( b.x - a.x ) * t0, a.y + ( b.y - a.y ) * t0 ), y1 = at( a.x + ( b.x - a.x ) * t1, a.y + ( b.y - a.y ) * t1 );
				copies[ name ].add( e, ( y0 + y1 ) / 2 - 0.05, n, heading, Math.atan2( y1 - y0, each ), 1, 1, each / 3 + 0.01, 0xffffff );
				tally( name );

			}

		}

	}

	for ( const [ flat, width ] of features?.steps ?? [] ) {

		const p = pairs( flat );
		if ( built( p[ 0 ].x, p[ 0 ].y ) && built( p[ p.length - 1 ].x, p[ p.length - 1 ].y ) ) continue;
		let flights = 0;
		for ( let i = 0; i + 1 < p.length; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ], d = a.distanceTo( b );
			if ( d < 0.5 ) continue;
			const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, w = width / 2;
			const treads = Math.max( 1, Math.round( d / 0.42 ) ), run = d / treads;
			const side = ( t, s, y ) => [ - ( a.x + ux * t - uy * s ), y, a.y + uy * t + ux * s ];
			const rise = at( b.x, b.y ) - at( a.x, a.y ), up = rise >= 0 ? 1 : - 1;
			for ( let k = 0; k < treads; k ++ ) {

				// Each tread level, at the height of its upper edge's ground; a riser down its lower edge.
				const t0 = k * run, t1 = t0 + run, y = Math.max( at( a.x + ux * t0, a.y + uy * t0 ), at( a.x + ux * t1, a.y + uy * t1 ) ) + 0.05;
				solid.quad( side( t0, - w, y ), side( t1, - w, y ), side( t1, w, y ), side( t0, w, y ), [ 0, 1, 0 ], 0xbdb9b0 );
				const low = up > 0 ? t0 : t1;
				solid.quad( side( low, - w, y - 0.3 ), side( low, w, y - 0.3 ), side( low, w, y ), side( low, - w, y ), [ ux * - up, 0, uy * up ], 0x9d998f );

			}

			// A handrail down each side.
			for ( const s of [ - w, w ] ) {

				const y0 = at( a.x, a.y ) + 0.95, y1 = at( b.x, b.y ) + 0.95;
				solid.quad( side( 0, s, y0 - 0.05 ), side( d, s, y1 - 0.05 ), side( d, s, y1 ), side( 0, s, y0 ), [ - uy * Math.sign( s ), 0, - ux * Math.sign( s ) ], 0x4a4f55 );
				solid.quad( side( 0, s, y0 - 0.05 ), side( d, s, y1 - 0.05 ), side( d, s, y1 ), side( 0, s, y0 ), [ uy * Math.sign( s ), 0, ux * Math.sign( s ) ], 0x4a4f55 );
				for ( const t of [ 0.05, d - 0.05 ] ) solid.box( a.x + ux * t - uy * s, a.y + uy * t + ux * s, at( a.x + ux * t, a.y + uy * t ), ( t < 1 ? y0 : y1 ), new Vector2( ux, uy ), 0.03, 0.03, 0x4a4f55 );

			}

			flights ++;

		}

		if ( flights ) { tally( 'steps' ); spots.push( [ 'steps', p[ 0 ].x, p[ 0 ].y, 6 ] ); }

	}

	for ( const [ index, flat ] of ( features?.rows ?? [] ).entries() ) {

		const p = pairs( flat ), crown = [ 0x4f8a3f, 0x5f9a47, 0x3f7a45, 0x6f9a3f ][ index % 4 ];
		let carried = 3;
		for ( let i = 0; i + 1 < p.length; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ], d = a.distanceTo( b );
			for ( let t = carried; t < d; t += 8 ) {

				const e = a.x + ( b.x - a.x ) * t / d, n = a.y + ( b.y - a.y ) * t / d, size = 0.8 + hash( e, n ) * 0.5;
				if ( open( e, n, 0.8 ) ) put( 'rowTree', e, n, hash( n, e ) * 6, crown, size, size, size );

			}

			carried = ( carried - d ) % 8;
			if ( carried < 0 ) carried += 8;

		}

	}

	// --- the small things -------------------------------------------------------------------
	const each = ( name, fn ) => { const list = features?.points?.[ name ] ?? []; for ( let i = 0; i + 1 < list.length; i += 2 ) fn( list[ i ] / 10, list[ i + 1 ] / 10, i / 2 ); };
	// (A bollard's mapped on the way it closes: here one stands at each edge of it, the way left open.)
	each( 'bollard', ( e, n ) => {

		if ( skip?.( e, n ) || built( e, n ) ) return;
		if ( ! roadsNear( e, n, 0.25 ) ) return put( 'bollard', e, n );
		const road = anyRoad( e, n, 12 );
		if ( ! road ) return;
		for ( const side of [ - 1, 1 ] ) {

			const out = road[ 2 ] / 2 + 0.45, be = road[ 0 ] + road[ 4 ] * side * out, bn = road[ 1 ] - road[ 3 ] * side * out;
			if ( ! built( be, bn ) && ! roadsNear( be, bn, 0.25 ) ) put( 'bollard', be, bn );

		}

	} );
	each( 'artwork', ( e, n, i ) => { if ( open( e, n, 0.8 ) ) { put( `art${ i % 3 }`, e, n, hash( e, n ) * 6, [ 0xb08d57, 0x8d9298, 0xc2452f, 0x2f6fb5, 0xe9e6df, 0x3f6f5b ][ i % 6 ], 1, 0.8 + hash( n, e ) * 0.6, 1 ); spots.push( [ 'art', e, n, 3 ] ); } } );
	each( 'flagpole', ( e, n, i ) => { if ( open( e, n, 0.3 ) ) { const turn = hash( e, n ) * 6; put( 'flagpole', e, n, turn ); put( 'flag', e, n, turn, [ 0xd8343a, 0xf4f0ea, 0x2f6fb5 ][ i % 3 ] ); } } );
	each( 'postbox', ( e, n, i ) => { if ( open( e, n, 0.2 ) ) put( 'postbox', e, n, facing( e, n, i ) ); } );
	each( 'bikes', ( e, n, i ) => { if ( open( e, n, 0.3 ) ) { const spot = offRoad( e, n, facing( e, n, i ), 0.85, 0.42, 0.42 ); if ( spot ) put( 'bikes', ...spot ); } } );
	each( 'bin', ( e, n ) => { if ( open( e, n, 0.2 ) ) put( 'bin', e, n ); } );
	each( 'bikeshare', ( e, n, i ) => { if ( open( e, n, 0.3 ) ) { const spot = offRoad( e, n, facing( e, n, i ), 3.1, 0.25, 1.65 ); if ( spot ) put( 'bikeshare', spot[ 0 ], spot[ 1 ], spot[ 2 ] - Math.PI / 2 ); } } );
	each( 'memorial', ( e, n, i ) => { if ( open( e, n, 0.8 ) ) put( 'memorial', e, n, facing( e, n, i ) ); } );
	each( 'billboard', ( e, n, i ) => { if ( open( e, n, 0.4 ) ) put( 'billboard', e, n, facing( e, n, i ), SIGNS[ i % SIGNS.length ] ); } );

	if ( pooled.length ) {

		const water = new BufferGeometry(), up = new Float32Array( pooled.length ).fill( 0 ).map( ( _, i ) => i % 3 === 1 ? 1 : 0 );
		water.setAttribute( 'position', new BufferAttribute( new Float32Array( pooled ), 3 ) );
		water.setAttribute( 'normal', new BufferAttribute( up, 3 ) );
		group.add( Object.assign( new Mesh( water, poolMaterial() ), { name: 'pools' } ) );

	}

	if ( paved.position.length ) group.add( paved.mesh( new MeshLambertMaterial( { map: pavers(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 3 } ), 'paving' ) );
	if ( plain.position.length ) group.add( plain.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 3 } ), 'greens' ) );
	if ( solid.size ) {

		const mesh = solid.mesh( material, 'steps-pools' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	const squares = [];
	for ( const [ name, list ] of Object.entries( copies ) ) list.build( group, squares, far.has( name ), far.has( name ) ? FAR : NEAR );
	return {
		group, count, spots,
		update( camera ) {

			for ( const cell of squares ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;

		},
	};

}
