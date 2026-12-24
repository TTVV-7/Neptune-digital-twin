// What stands on an airport's pavement (airfields.js reads it from the map, airfield-shapes.js lays it): planes at the gates and
// in rows, the bridges to their doors and the carts beside them, helicopters on their pads, a control tower, a windsock, the
// runways' signs, and their lights: edges, thresholds and the lights leading in, after dark, and by day and night the four
// beside each end that show red and white by how steeply they're come down to. The planes are plane-art.js's, in colours
// of no airline's.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, ShaderMaterial, SRGBColorSpace, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadPlaneArt, planeArt } from '../plane-art.js';
import { runwayLights } from './airfield-shapes.js';
import { PLANES, TYPES } from './airfields.js';
import { Copies, Solid } from './district.js';
import { NIGHT } from './lighting.js';
import { box, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How far off each kind is still drawn (m).
const RANGE = { heavy: 5000, jet: 4000, regional: 3000, small: 1800, light: 900, heli: 900 }, SHARE = TOUCH ? 0.5 : 1;
// How each stands: its middle this far off the ground (m), its nose wheels and its main ones along it and out to each side
// (shares of its length, m), their size (m), and the sill of its door. (The model's are up; the last two kinds have their own legs.)
const STANDS = {
	heavy: { up: 5.2, nose: 0.4, main: - 0.05, out: 5, wheel: 0.62, pairs: 2, door: 4.7 }, jet: { up: 3.2, nose: 0.37, main: - 0.05, out: 3.2, wheel: 0.52, pairs: 1, door: 2.9 },
	regional: { up: 2.7, nose: 0.38, main: - 0.08, out: 2, wheel: 0.42, pairs: 1, door: 2.4 }, small: { up: 2.3, nose: 0.36, main: - 0.04, out: 2.4, wheel: 0.38, pairs: 1 }, light: { up: 1.14 }, heli: { up: 1.61 },
};
// Made-up colours.
const LIVERIES = [
	{ body: 0xf4f4f2, tail: 0x1b6f78, stripe: 0x1b6f78, belly: 0xc9ced2 }, { body: 0xf2efe6, tail: 0xd9822b, stripe: 0xd9822b }, { body: 0xf5f5f5, tail: 0x5a3d8a, stripe: 0xf5f5f5, engines: 0x5a3d8a },
	{ body: 0xe4e8ea, tail: 0x2c8a57, stripe: 0x2c8a57, belly: 0xe4e8ea }, { body: 0xf6f3ea, tail: 0x23406e, stripe: 0xe0b13c },
];
const SMALL = [ { body: 0xf4f4f2, tail: 0x1f4e8c, stripe: 0x1f4e8c }, { body: 0xf2c230, tail: 0x23272c, stripe: 0x23272c }, { body: 0xf4f4f2, tail: 0xb3261e, stripe: 0xb3261e } ];

// (Made once, however many squares an airport lies over.)
let made = null, plain = null;
const matt = () => plain ??= new MeshLambertMaterial( { vertexColors: true } );
function shapes() {

	if ( made ) return made;
	made = {};
	for ( const type of TYPES ) {

		const [ length, span ] = PLANES[ type ], from = type === 'light' || type === 'heli' ? SMALL : TOUCH ? LIVERIES.slice( 0, 3 ) : LIVERIES;
		made[ type ] = from.map( livery => { const g = planeArt( { kind: type, length, span }, livery )?.geometry; return g ? standing( g, STANDS[ type ], length ) : null; } );

	}

	// Beside a plane at a gate: a tug with its carts, a lorry with its lift up to the hold, cones.
	const wheel = ( x, z ) => part( box( 0.3, 0.6, 0.6, 0x1b1c1e, 0, 0, 0 ), 0x1b1c1e, x, 0, z );
	const cart = z => [ box( 1.5, 0.25, 2.6, 0x4a4f55, 0, 0.45, z ), box( 1.4, 0.75, 2.3, [ 0x7a5140, 0x3c5a78, 0x5d5f63 ][ Math.abs( Math.round( z ) ) % 3 ], 0, 0.7, z ), box( 1.5, 0.08, 2.6, 0xd8dadc, 0, 1.95, z ), ...[ - 0.7, 0.7 ].flatMap( x => [ box( 0.06, 1.3, 0.06, 0xb8babc, x, 0.7, z - 1.25 ), box( 0.06, 1.3, 0.06, 0xb8babc, x, 0.7, z + 1.25 ), wheel( x, z - 0.8 ), wheel( x, z + 0.8 ) ] ) ];
	made.carts = mergeGeometries( [ box( 1.5, 0.7, 2.7, 0xe8b52a, 0, 0.35, 0 ), box( 1.3, 0.95, 0.9, 0x22282e, 0, 1.05, - 0.4 ), box( 1.4, 0.08, 1.1, 0xe8b52a, 0, 2, - 0.4 ), wheel( - 0.7, 0.9 ), wheel( 0.7, 0.9 ), wheel( - 0.7, - 0.9 ), wheel( 0.7, - 0.9 ), ...[ - 3.6, - 6.9, - 10.2 ].flatMap( cart ) ].map( bare ) );
	made.lorry = mergeGeometries( [ box( 2.4, 0.4, 7.4, 0x3a3f45, 0, 0.7, 0 ), box( 2.4, 1.9, 1.7, 0xeceef0, 0, 0.9, 2.9 ), box( 2.42, 0.7, 1.2, 0x1d242b, 0, 1.75, 3.1 ), box( 2.4, 2.3, 5, 0xf2f3f4, 0, 2.6, - 1 ), box( 0.2, 1.7, 0.2, 0x8a8f95, - 0.9, 1, - 1 ), box( 0.2, 1.7, 0.2, 0x8a8f95, 0.9, 1, - 1 ), wheel( - 1.1, 2.6 ), wheel( 1.1, 2.6 ), wheel( - 1.1, - 2.4 ), wheel( 1.1, - 2.4 ) ].map( bare ) );
	return made;

}
// A plane with its wheels down, on the ground.
function standing( geometry, { up, nose, main, out, wheel, pairs = 0 }, length ) {

	geometry.translate( 0, up, 0 );
	if ( ! pairs ) return geometry;
	const parts = [ geometry ], tyre = ( x, z ) => parts.push( part( new CylinderGeometry( wheel, wheel, wheel * 0.7, TOUCH ? 8 : 12 ).rotateZ( Math.PI / 2 ), 0x202124, x, wheel, z ) );
	const leg = ( x, z, rows ) => {

		parts.push( box( wheel * 0.4, up * 0.76 - wheel, wheel * 0.4, 0xa9aeb3, x, wheel, z ) );
		for ( let k = 0; k < rows; k ++ ) for ( const s of [ - 1, 1 ] ) tyre( x + s * wheel * 0.75, z + ( k - ( rows - 1 ) / 2 ) * wheel * 2.3 );

	};
	leg( 0, nose * length, 1 );
	for ( const s of [ - 1, 1 ] ) leg( s * out, main * length, pairs );
	// (All of one kind of numbers, as the model's: colours at full width, and an index.)
	return mergeGeometries( parts.map( g => {

		if ( g === geometry ) return g;
		const own = new BufferGeometry(), count = g.attributes.position.count, colour = new Float32Array( count * 3 );
		for ( let i = 0; i < count; i ++ ) colour.set( [ g.attributes.color.getX( i ), g.attributes.color.getY( i ), g.attributes.color.getZ( i ) ], i * 3 );
		own.setAttribute( 'position', g.attributes.position );
		own.setAttribute( 'normal', g.attributes.normal );
		own.setAttribute( 'color', new BufferAttribute( colour, 3 ) );
		if ( geometry.index ) own.setIndex( [ ...Array( count ).keys() ] );
		return own;

	} ) );

}
const bare = g => { if ( g.attributes.uv ) g.deleteAttribute( 'uv' ); return g; };

/**
 * @param airport the city's record; at( e, n ) the ground's height; half the square's half side (m)
 * @returns { group, solid, lamps, count, update( camera ), dispose() }, or null where there's none. `solid` is for the colliders.
 */
export async function buildAirport( airport, at, { half } ) {

	if ( ! airport ) return null;
	const group = new Group(), cells = [], count = { planes: 0, bridges: 0 }, lamps = [], own = [], hard = new Solid(), works = new Solid();
	group.name = 'airport';
	const inside = ( e, n ) => Math.abs( e ) < half && Math.abs( n ) < half;

	if ( airport.planes.length && await loadPlaneArt().catch( () => false ) ) {

		const kit = shapes(), copies = new Map();
		const put = ( key, geometry, range, e, n, heading ) => { if ( ! geometry ) return; if ( ! copies.has( key ) ) copies.set( key, { range, list: new Copies( geometry, matt(), 600 ) } ); copies.get( key ).list.add( e, at( e, n ) + 0.09, n, heading, 0, 1, 1, 1, 0xffffff ); };
		for ( const [ e, n, heading, kind, seed, we, wn ] of airport.planes ) {

			const type = TYPES[ kind ], [ long, span, door ] = PLANES[ type ], which = Math.floor( seed * 977 ) % kit[ type ].length;
			put( `${ type }${ which }`, kit[ type ][ which ], RANGE[ type ] * SHARE, e, n, heading );
			count.planes ++;
			const ux = Math.sin( heading ), uy = Math.cos( heading ), y = at( e, n ), spot = ( ahead, right ) => [ e + ux * ahead + uy * right, n + uy * ahead - ux * right ];
			// (Solid enough to run into: its body and, for a low one, its wings.)
			const hull = type === 'heavy' ? 3.1 : type === 'jet' ? 2 : type === 'regional' ? 1.5 : type === 'small' ? 1.3 : 0.6;
			hard.box( e, n, y, y + STANDS[ type ].up + hull, { x: ux, y: uy }, long * 0.46, hull * 0.9, 0 );
			if ( we === undefined ) continue;
			lamps.push( { e: we + ( e - we ) * 0.1, n: wn + ( n - wn ) * 0.1, y: at( we, wn ), top: at( we, wn ) + 12, heading, flood: true } );
			// Its bridge: from the wall, a way to its left, out alongside and across to the door.
			const [ de, dn ] = spot( long / 2 - door, - hull - 0.2 ), high = STANDS[ type ].door;
			const [ ke, kn ] = spot( long / 2 - door + ( type === 'heavy' ? 5 : 3 ), - hull - 11 ), ground = at( de, dn );
			// (Where it leaves the wall, a little inside it.)
			const re = we + ux * 1.5, rn = wn + uy * 1.5;
			corridor( [ re, rn ], [ ke, kn ], ground + high, 1.5 );
			corridor( [ ke, kn ], [ de, dn ], ground + high, 1.3 );
			works.shell( ke, kn, ground + high - 0.15, ground + high + 3.1, 2.3, 2.3, 0xd5d8da, 12 );
			works.shell( ke, kn, ground + high + 3.1, ground + high + 3.5, 2.4, 0.1, 0xb9bdc1, 12 );
			for ( const [ px, py ] of [ [ ( ke * 2 + de ) / 3, ( kn * 2 + dn ) / 3 ], [ re * 0.7 + ke * 0.3, rn * 0.7 + kn * 0.3 ] ] ) { works.box( px, py, ground, ground + high, { x: ux, y: uy }, 0.35, 0.35, 0x8b9094 ); works.box( px, py, ground, ground + 0.9, { x: ux, y: uy }, 0.9, 0.7, 0x35393d ); }
			count.bridges ++;
			// Beside the hold, on its right.
			if ( seed * 53 % 1 < 0.75 ) put( 'carts', kit.carts, 500 * SHARE, ...spot( long * 0.16, hull + 4.5 ), heading + 0.15 );
			if ( seed * 71 % 1 < 0.6 ) put( 'lorry', kit.lorry, 700 * SHARE, ...spot( - long * 0.24, hull + 5.6 ), heading - Math.PI / 2 );

		}

		for ( const { range, list } of copies.values() ) list.build( group, cells, true, range );

	}

	function corridor( [ ax, ay ], [ bx, by ], y, wide ) {

		const long = Math.hypot( bx - ax, by - ay );
		if ( long < 1 ) return;
		const dir = { x: ( bx - ax ) / long, y: ( by - ay ) / long }, mx = ( ax + bx ) / 2, my = ( ay + by ) / 2;
		works.box( mx, my, y, y + 1, dir, long / 2, wide, 0xdadcde );
		works.box( mx, my, y + 1, y + 2.2, dir, long / 2, wide - 0.06, 0x3a4a56 );
		works.box( mx, my, y + 2.2, y + 2.9, dir, long / 2, wide, 0xdadcde, 0xc2c6c9 );
		// (Its uprights, every three metres or so.)
		for ( let d = 1.5; d < long; d += 3 ) works.box( ax + dir.x * d, ay + dir.y * d, y + 0.9, y + 2.3, dir, 0.12, wide + 0.01, 0xdadcde );

	}

	const { lights, slopes, signs } = runwayLights( airport, half ), glow = [];
	const colours = { white: [ 1, 0.93, 0.78 ], green: [ 0.15, 1, 0.45 ], red: [ 1, 0.12, 0.08 ], blue: [ 0.2, 0.35, 1 ] };
	for ( const [ e, n, colour ] of lights ) glow.push( [ - e, at( e, n ) + 0.45, n, ...colours[ colour ], 0, 0, 0 ] );
	for ( const [ flat, width ] of airport.strips ) for ( let i = 2, left = 0; i < flat.length; i += 2 ) {

		const ax = flat[ i - 2 ] / 10, ay = flat[ i - 1 ] / 10, bx = flat[ i ] / 10, by = flat[ i + 1 ] / 10, long = Math.hypot( bx - ax, by - ay );
		if ( ! long || airport.runways.length === 0 || width < 14 ) continue;
		const ux = ( bx - ax ) / long, uy = ( by - ay ) / long;
		for ( ; left < long; left += 45 ) for ( const s of [ - 1, 1 ] ) { const e = ax + ux * left + uy * s * ( width / 2 + 0.6 ), n = ay + uy * left - ux * s * ( width / 2 + 0.6 ); if ( inside( e, n ) && ! nearRunway( e, n ) ) glow.push( [ - e, at( e, n ) + 0.4, n, ...colours.blue, 0, 0, 0 ] ); }
		left -= long;

	}
	function nearRunway( e, n ) { return airport.runways.some( ( { a, b, width } ) => { const ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( e - a[ 0 ] ) * ex + ( n - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey ) ) ); return Math.hypot( a[ 0 ] + ex * t - e, a[ 1 ] + ey * t - n ) < width / 2 + 3; } ); }

	// The four slope lights: too high, all white; too low, all red.
	for ( const [ e, n, heading ] of slopes ) for ( let k = 0; k < 4; k ++ ) {

		const h = heading * Math.PI / 180, x = e - Math.cos( h ) * k * 7, z = n + Math.sin( h ) * k * 7, y = at( x, z );
		glow.push( [ - x, y + 0.8, z, 1, 1, 1, Math.sin( h ), Math.cos( h ), [ 5.6, 4.6, 3.7, 2.8 ][ k ] ] );
		works.box( x, z, y, y + 0.75, { x: Math.sin( h ), y: Math.cos( h ) }, 0.5, 0.7, 0xd9672b );

	}

	if ( airport.tower ) {

		const [ e, n, high ] = airport.tower, y = at( e, n );
		works.box( e, n, y, y + 5, { x: 0.8, y: 0.6 }, 11, 8, 0xc9c6bf, 0x9b9a96 );
		works.shell( e, n, y, y + high - 10, 4.2, 3.3, 0xd6d3cb, 16 );
		works.shell( e, n, y + high - 10, y + high - 6.5, 3.3, 6.2, 0xc4c1b9, 16 );
		works.shell( e, n, y + high - 6.5, y + high - 5.4, 6.4, 6.4, 0xe2e0da, 16 );
		works.shell( e, n, y + high - 5.4, y + high - 1.6, 5.2, 6.1, 0x26414d, 16 );
		works.shell( e, n, y + high - 1.6, y + high - 0.7, 6.7, 6.7, 0xe2e0da, 16 );
		works.shell( e, n, y + high - 0.7, y + high, 6.7, 0.1, 0x8f9295, 16 );
		for ( let k = 0; k < 16; k ++ ) { const a = k / 8 * Math.PI; works.box( e + Math.cos( a ) * 5.75, n + Math.sin( a ) * 5.75, y + high - 5.4, y + high - 1.6, { x: Math.cos( a ), y: Math.sin( a ) }, 0.12, 0.09, 0xdfe1e2 ); }
		for ( const [ dx, dy, tall ] of [ [ 1.5, 0, 7 ], [ - 2, 1.4, 4.5 ], [ 0.4, - 2.2, 3.4 ] ] ) works.box( e + dx, n + dy, y + high - 0.5, y + high + tall, { x: 1, y: 0 }, 0.09, 0.09, 0xb9bdc0 );
		hard.box( e, n, y, y + high, { x: 1, y: 0 }, 3.4, 3.4, 0 );
		glow.push( [ - e - 1.5, y + high + 7.2, n, ...colours.red, 0, 0, 0 ] );

	}

	// A windsock by the longest runway, a quarter of the way along.
	let sock = null;
	const main = airport.runways.reduce( ( best, r ) => ! best || length( r ) > length( best ) ? r : best, null );
	if ( main ) {

		const l = length( main ), ux = ( main.b[ 0 ] - main.a[ 0 ] ) / l, uy = ( main.b[ 1 ] - main.a[ 1 ] ) / l, off = main.width / 2 + 34, e = main.a[ 0 ] + ux * l * 0.22 + uy * off, n = main.a[ 1 ] + uy * l * 0.22 - ux * off;
		if ( inside( e, n ) ) {

			const y = at( e, n );
			works.box( e, n, y, y + 6.6, { x: 1, y: 0 }, 0.07, 0.07, 0xe6e6e6 );
			const cloth = new Solid();
			for ( let k = 0; k < 5; k ++ ) { const from = 0.2 + k * 0.72, r = 0.45 - k * 0.055; for ( let i = 0; i < 8; i ++ ) { const spot = ( a, r, z ) => [ Math.cos( a ) * r, Math.sin( a ) * r - z * 0.12, z ], a0 = i / 4 * Math.PI, a1 = ( i + 1 ) / 4 * Math.PI, am = ( a0 + a1 ) / 2; cloth.quad( spot( a0, r, from ), spot( a1, r, from ), spot( a1, r - 0.055, from + 0.72 ), spot( a0, r - 0.055, from + 0.72 ), [ Math.cos( am ), Math.sin( am ), 0 ], k % 2 ? 0xf4f1ea : 0xf0641e ); } }
			sock = cloth.mesh( matt(), 'windsock' );
			sock.position.set( - e, y + 6.4, n );
			sock.rotation.y = 0.9;
			group.add( sock );
			own.push( sock.geometry );
			cells.push( { mesh: sock, range: 700, half: 0, x: - e, z: n } );

		}

	}

	// The runways' numbers on red boards beside each end.
	if ( signs.length ) {

		const canvas = document.createElement( 'canvas' ), g = canvas.getContext( '2d' ), position = [], uv = [], index = [];
		canvas.width = 256; canvas.height = 64 * signs.length;
		signs.forEach( ( [ e, n, heading, words ], i ) => {

			g.fillStyle = '#a5160f'; g.fillRect( 0, i * 64, 256, 64 );
			g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect( 4, i * 64 + 4, 248, 56 );
			g.fillStyle = '#ffffff'; g.font = 'bold 50px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText( words, 128, i * 64 + 35 );
			// (Read from either way.)
			const h = heading * Math.PI / 180, y = at( e, n ) + 0.5;
			for ( const face of [ 1, - 1 ] ) {

				const rx = Math.cos( h ) * 2.4 * face, ry = - Math.sin( h ) * 2.4 * face, fx = - Math.sin( h ) * 0.16 * face, fy = - Math.cos( h ) * 0.16 * face, from = position.length / 3, v0 = 1 - ( i + 1 ) / signs.length, v1 = 1 - i / signs.length;
				for ( const [ s, up, u, v ] of [ [ - 1, 0, 0, v0 ], [ 1, 0, 1, v0 ], [ 1, 1.2, 1, v1 ], [ - 1, 1.2, 0, v1 ] ] ) { position.push( - ( e + rx * s + fx ), y + up, n + ry * s + fy ); uv.push( u, v ); }
				index.push( from, from + 1, from + 2, from, from + 2, from + 3 );

			}

			works.box( e, n, y - 0.5, y + 1.25, { x: Math.cos( h ), y: - Math.sin( h ) }, 2.45, 0.14, 0x33363a );

		} );
		const geometry = new BufferGeometry(), texture = new CanvasTexture( canvas );
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		geometry.setIndex( index );
		texture.colorSpace = SRGBColorSpace;
		const material = new MeshBasicMaterial( { map: texture, side: 2, color: 0xcfcfcf } );
		group.add( Object.assign( new Mesh( geometry, material ), { name: 'runway signs' } ) );
		own.push( geometry, texture, material );

	}

	if ( works.size ) { const mesh = works.mesh( matt(), 'airport works' ); mesh.receiveShadow = true; group.add( mesh ); own.push( mesh.geometry ); }
	if ( glow.length ) { const points = lightsOf( glow ); group.add( points ); own.push( points.geometry ); }
	let solid = null;
	if ( hard.size ) { solid = hard.mesh( matt(), 'parked planes' ); solid.visible = false; solid.userData.clear = true; own.push( solid.geometry ); }
	count.lights = glow.length;
	group.traverse( o => o.updateMatrix() );

	return {
		group, solid, lamps, count,
		// (`camera`, its position in the group's own metres; the wind as the weather has it.)
		update( camera, wind = null ) {

			for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;
			if ( sock && wind && Math.hypot( wind.east, wind.north ) > 0.5 ) { sock.rotation.y = Math.atan2( - wind.east, wind.north ); sock.updateMatrixWorld( true ); }

		},
		dispose() { solid?.removeFromParent(); group.traverse( o => o.isInstancedMesh && o.dispose() ); for ( const one of own ) one.dispose(); },
	};

}

const length = ( { a, b } ) => Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

// Lights as points: [ x, y, z, r, g, b, the way a plane coming to it flies (east, north), and the slope (°) it turns from
// red to white at ( 0: neither, one that shines all round) ].
let lightMaterial = null;
function lightsOf( list ) {

	const geometry = new BufferGeometry(), position = new Float32Array( list.length * 3 ), tint = new Uint8Array( list.length * 3 ), slope = new Float32Array( list.length * 3 );
	list.forEach( ( l, i ) => { position.set( l.slice( 0, 3 ), i * 3 ); tint.set( l.slice( 3, 6 ).map( v => Math.round( v * 255 ) ), i * 3 ); slope.set( l.slice( 6, 9 ), i * 3 ); } );
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'tint', new BufferAttribute( tint, 3, true ) );
	geometry.setAttribute( 'slope', new BufferAttribute( slope, 3 ) );
	lightMaterial ??= new ShaderMaterial( {
		uniforms: { night: NIGHT, tall: { value: 900 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
		vertexShader: /* glsl */`
			attribute vec3 tint, slope;
			uniform float night, tall;
			varying vec4 vLight;
			void main() {
				vec4 at = modelMatrix * vec4( position, 1.0 );
				vec3 from = cameraPosition - at.xyz;
				float off = length( from );
				gl_Position = projectionMatrix * viewMatrix * at;
				vec3 c = tint;
				float strong = night;
				float size = 0.7;
				if ( slope.z > 0.0 ) {
					float up = degrees( atan( from.y, length( from.xz ) ) );
					c = up > slope.z ? vec3( 1.0, 0.97, 0.9 ) : vec3( 1.0, 0.06, 0.03 );
					// (Seen from where a plane comes in, not from beside or behind.)
					strong = smoothstep( 0.3, 0.6, dot( from.xz / max( length( from.xz ), 0.1 ), - vec2( - slope.x, slope.y ) ) );
					size = 1.7;
				}
				float across = size * projectionMatrix[ 1 ][ 1 ] * tall * 0.5 / max( gl_Position.w, 0.1 );
				float least = slope.z > 0.0 ? tall / 170.0 : tall / 330.0;
				vLight = vec4( c, strong * ( 1.0 - smoothstep( 6000.0, 12000.0, off ) ) * min( 1.0, across / least + 0.55 ) );
				gl_PointSize = strong < 0.01 ? 0.0 : clamp( across * 2.0, least, 40.0 );
				if ( strong < 0.01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
			}`,
		fragmentShader: /* glsl */`
			varying vec4 vLight;
			void main() {
				float r = length( gl_PointCoord - 0.5 ) * 2.0;
				float glow = max( 0.0, 1.0 - r );
				glow = glow * glow * 0.9 + smoothstep( 0.42, 0.2, r );
				gl_FragColor = vec4( vLight.rgb * glow * vLight.a * 1.6, 1.0 );
			}`,
	} );
	const points = new Points( geometry, lightMaterial );
	points.name = 'airport lights';
	points.onBeforeRender = renderer => { lightMaterial.uniforms.tall.value = renderer.getDrawingBufferSize( size ).y; };
	return points;

}
const size = new Vector2();
