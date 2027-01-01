// The bridges that open, drawn (drawbridges-plan.js says which and where): the Dutch kind, a cream portal at the hinge with the
// balance beams rocking on it, a weight at their back and chains down to the leaf; and a bridge tender's houses by a wide one, with
// its barriers up. Over the deck that's there already. In one mesh a square of the city.
import { Group, MeshLambertMaterial, Vector3 } from 'three';
import { Parts } from './bridge-parts.js';
import { CORNERS, houseAt } from './drawbridges-plan.js';

const CREAM = 0xeae2c8, IVORY = 0xdcd3b6, IRON = 0x2f363c, STONE = 0x9f9a8e, RED = 0xc4241f, WHITE = 0xf2f1ec, LAMP = 0xf3e6b8, GLASS = 0x46586a;
// (How high over the deck a portal's beam and the balance beams' pivot are.)
const PORTAL = 6.2, PIVOT = 7.1;

// A barrier, up: its post, its arm in red and white, the red lights for whoever's waiting.
function barrier( p, x, z, face ) {

	p.box( x - 0.3, x + 0.3, 0, 1.15, z - 0.3, z + 0.3, IRON );
	for ( let i = 0; i < 8; i ++ ) p.box( x - 0.07, x + 0.07, 1.15 + i * 0.6, 1.75 + i * 0.6, z - 0.09, z + 0.09, i % 2 ? WHITE : RED );
	p.box( x - 0.12 - face * 0.2, x + 0.12 - face * 0.2, 2.3, 2.75, z - 0.5, z + 0.5, 0x15181a );
	for ( const s of [ - 0.24, 0.24 ] ) p.box( x + face * 0.01 - face * 0.33 - 0.02, x + face * 0.01 - face * 0.33 + 0.02, 2.42, 2.64, z + s - 0.11, z + s + 0.11, 0x7e1a18 );

}

// One leaf: its hinge at `x0`, `long` out towards `s`; `w` half the deck's width.
function leaf( p, x0, s, long, w ) {

	const box = ( a, b, ...rest ) => p.box( Math.min( x0 + s * a, x0 + s * b ), Math.max( x0 + s * a, x0 + s * b ), ...rest );
	const beam = ( [ u, y, z ], [ u1, y1, z1 ], ...rest ) => p.beam( [ x0 + s * u, y, z ], [ x0 + s * u1, y1, z1 ], ...rest );
	const post = w - 0.05, inner = post - 0.3, rise = Math.min( 1.7, inner * 0.62 ), spring = PORTAL - 0.35 - rise;
	for ( const z of [ - 1, 1 ] ) {

		box( - 0.42, 0.42, - 0.5, 0.45, z * post - 0.42, z * post + 0.42, STONE );
		box( - 0.27, 0.27, 0.45, PORTAL, z * post - 0.3, z * post + 0.3, CREAM );
		box( - 0.33, 0.33, spring - 0.12, spring + 0.06, z * post - 0.36, z * post + 0.36, IVORY );
		// (What props it from behind, and the lantern under its arch.)
		for ( const y of [ 3.4, 5.1 ] ) beam( [ - 0.27, y, z * ( post + 0.32 ) ], [ - y * 0.52, 0, z * ( post + 0.62 ) ], 0.1, 0.1, IRON );
		box( 0.3, 0.52, 3.55, 3.95, z * ( inner - 0.1 ) - 0.12, z * ( inner - 0.1 ) + 0.12, LAMP );
		box( 0.26, 0.56, 3.95, 4.08, z * ( inner - 0.1 ) - 0.16, z * ( inner - 0.1 ) + 0.16, IRON );

	}
	// The panel over the way through, arched below.
	const n = 12, at = i => { const z = - inner + 2 * inner * i / n; return [ z, spring + rise * Math.sqrt( Math.max( 0, 1 - ( z / inner ) ** 2 ) ) ]; };
	for ( let i = 0; i < n; i ++ ) {

		const [ z, y ] = at( i ), [ z1, y1 ] = at( i + 1 );
		for ( const f of [ - 0.14, 0.14 ] ) p.quad( [ x0 + f, y, z ], [ x0 + f, y1, z1 ], [ x0 + f, PORTAL, z1 ], [ x0 + f, PORTAL, z ], [ f, 0, 0 ], CREAM );
		p.quad( [ x0 - 0.2, y, z ], [ x0 - 0.2, y1, z1 ], [ x0 + 0.2, y1, z1 ], [ x0 + 0.2, y, z ], [ 0, - 1, 0 ], IVORY );

	}
	box( - 0.36, 0.36, PORTAL, PORTAL + 0.42, - post - 0.5, post + 0.5, CREAM );
	box( - 0.44, 0.44, PORTAL + 0.42, PORTAL + 0.52, - post - 0.58, post + 0.58, IVORY );
	// The balance beams, from the weight at their back to over the leaf's end, braced across.
	const back = - Math.min( 5.6, Math.max( 2.6, long * 0.62 ) ), tip = long - 0.4, z0 = post - 0.35, ties = 3;
	for ( const z of [ - z0, z0 ] ) {

		box( - 0.2, 0.2, PORTAL + 0.52, PIVOT, z - 0.24, z + 0.24, IRON );
		box( back, tip * 0.5, PIVOT - 0.05, PIVOT + 0.5, z - 0.17, z + 0.17, CREAM );
		box( tip * 0.5, tip + 0.25, PIVOT + 0.02, PIVOT + 0.4, z - 0.13, z + 0.13, CREAM );
		box( tip - 0.05, tip + 0.05, 0.1, PIVOT + 0.1, z - 0.05, z + 0.05, IRON );
		box( back + 0.45, back + 0.53, 2.6, PIVOT, z - 0.04, z + 0.04, IRON );

	}
	box( back - 0.3, back + 0.75, PIVOT - 0.15, PIVOT + 0.72, - z0 - 0.45, z0 + 0.45, CREAM );
	box( back - 0.36, back + 0.81, PIVOT + 0.72, PIVOT + 0.8, - z0 - 0.52, z0 + 0.52, IVORY );
	box( tip - 0.14, tip + 0.14, PIVOT + 0.04, PIVOT + 0.36, - z0, z0, CREAM );
	for ( let i = 0; i < ties; i ++ ) { const a = tip * i / ties, b = tip * ( i + 1 ) / ties, d = i % 2 ? - 1 : 1; beam( [ a, PIVOT + 0.2, - z0 * d ], [ b, PIVOT + 0.2, z0 * d ], 0.12, 0.14, CREAM ); }
	// The joint in the road at its hinge, and the barriers on the way to it.
	box( - 0.09, 0.09, 0, 0.04, - w + 0.4, w - 0.4, IRON );
	for ( const z of [ - 1, 1 ] ) barrier( p, x0 - s * 3.6, z * ( w + 0.25 ), s );

}

// A bridge tender's house, on a pier of its own out of the water: `u`, `v` which corner it's at.
function house( p, x, z, u, v, pick ) {

	const [ wall, trim, roof ] = [ [ 0xc9c0aa, 0xded7c4, 0x4d6a5d ], [ 0x9c5a44, 0xd9d0bb, 0x3a3f44 ], [ 0xb9b4a6, 0xe4dfd2, 0x56514b ] ][ pick % 3 ], r = 2.1;
	const block = ( half, y0, y1, hex ) => p.box( x - half, x + half, y0, y1, z - half, z + half, hex );
	block( r + 0.35, - 14, - 0.15, STONE );
	block( r + 0.5, - 0.15, 0.12, trim );
	block( r, 0.12, 6.1, wall );
	block( r + 0.14, 2.95, 3.2, trim );
	block( r + 0.3, 6.1, 6.45, trim );
	for ( const [ dx, dz ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) for ( const [ y0, y1, half ] of [ [ 1, 2.5, 0.5 ], [ 3.75, 5.6, 1.5 ] ] ) {

		// (Its door, onto the deck.)
		const door = dz === - v && y0 < 2, low = door ? 0.15 : y0, hex = door ? 0x39443c : GLASS, a = r + 0.03, side = ( g, w0, w1, y, yy, c ) => dx
			? p.box( x + dx * a - 0.04 - g, x + dx * a + 0.04 + g, y, yy, z + w0, z + w1, c ) : p.box( x + w0, x + w1, y, yy, z + dz * a - 0.04 - g, z + dz * a + 0.04 + g, c );
		side( 0, - half - 0.12, half + 0.12, low - 0.1, y1 + 0.14, trim );
		side( 0.02, - half, half, low, y1, hex );
		if ( half > 1 ) for ( const m of [ - 0.5, 0.5 ] ) side( 0.04, m - 0.05, m + 0.05, low, y1, trim );

	}
	// A hipped roof, flat on top.
	const e = r + 0.42, t = r * 0.42, y0 = 6.45, y1 = 8;
	for ( const [ a, b ] of [ [ [ - 1, - 1 ], [ 1, - 1 ] ], [ [ 1, - 1 ], [ 1, 1 ] ], [ [ 1, 1 ], [ - 1, 1 ] ], [ [ - 1, 1 ], [ - 1, - 1 ] ] ] ) p.quad( [ x + a[ 0 ] * e, y0, z + a[ 1 ] * e ], [ x + b[ 0 ] * e, y0, z + b[ 1 ] * e ], [ x + b[ 0 ] * t, y1, z + b[ 1 ] * t ], [ x + a[ 0 ] * t, y1, z + a[ 1 ] * t ], [ a[ 0 ] + b[ 0 ], 1.6, a[ 1 ] + b[ 1 ] ], roof );
	p.quad( [ x - t, y1, z - t ], [ x + t, y1, z - t ], [ x + t, y1, z + t ], [ x - t, y1, z + t ], [ 0, 1, 0 ], roof );
	p.box( x - 0.05, x + 0.05, y1, y1 + 1.7, z - 0.05, z + 0.05, IRON );
	// (A step across from the deck's edge.)
	p.box( x - 0.8, x + 0.8, - 0.25, 0.08, Math.min( z - v * r, z - v * ( r + 1.3 ) ), Math.max( z - v * r, z - v * ( r + 1.3 ) ), STONE );

}

/** @param rows drawbridges-plan.js's */
export function buildDrawbridges( rows ) {

	const group = new Group(), all = new Parts( spot => spot, 500 ), material = new MeshLambertMaterial( { vertexColors: true } );
	group.name = 'drawbridges';
	for ( const [ kind, e10, n10, y10, turn, long10, wide10, pick, corners = 0, apart10 = long10 ] of rows ) {

		const s = Math.sin( turn / 100 ), c = Math.cos( turn / 100 ), long = long10 / 10, wide = wide10 / 10, w = wide / 2;
		const p = all.within( ( [ x, y, z ] ) => new Vector3( - ( e10 / 10 + s * x - c * z ), y10 / 10 + y, n10 / 10 + c * x + s * z ) );
		if ( kind === 'beam' ) {

			// (A long one opens in the middle.)
			if ( long > 13 ) for ( const d of [ - 1, 1 ] ) leaf( p, d * long / 2, - d, long / 2, w + 0.35 );
			else { const d = pick % 2 ? 1 : - 1; leaf( p, d * long / 2, - d, long, w + 0.35 ); }

		} else {

			for ( const x of [ - long / 2, 0, long / 2 ] ) p.box( x - 0.12, x + 0.12, 0, 0.04, - w + 0.3, w - 0.3, IRON );
			// (Two of them, across from each other, or as many as there's water for.)
			const open = CORNERS.map( ( _, i ) => i ).filter( i => corners >> i & 1 ), pairs = [ [ 0, 1 ], [ 2, 3 ] ].find( pair => pair.every( i => open.includes( i ) ) ) ?? open.slice( 0, 1 );
			for ( const i of pairs ) { const [ u, v ] = CORNERS[ i ], [ x, z ] = houseAt( u, v, apart10 / 10, wide ); house( p, x, z, u, v, pick ); }
			for ( const d of [ - 1, 1 ] ) barrier( p, d * ( long / 2 + 5 ), d * ( w + 0.25 ), - d );

		}

	}
	for ( const mesh of all.meshes( material, 'drawbridges' ) ) { mesh.castShadow = mesh.receiveShadow = true; group.add( mesh ); }
	return group;

}
