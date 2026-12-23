// Coney Island's two landmarks, in painted steel like the big bridges (bridge-parts.js): Deno's Wonder Wheel (1920: 150 feet high, 24
// cars, 16 of which slide along tracks inside it as it turns) and the Parachute Jump (1939: 262 feet). Each is built as icons.js's are,
// facing +x, its middle at 0, on y = 0. Measures and colours are from photos (docs/world-drive.md).
import { Group, InstancedMesh, Matrix4, Sphere, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';
import { round } from './fair.js';
import { turns } from './turning.js';

const TAU = Math.PI * 2, plain = ( [ x, y, z ] ) => new Vector3( x, y, z );

const PALE = 0xdfe3da, GREEN = 0x7fa596, RED = 0xc8302a, BLUE = 0x2f62ae, WHITE = 0xf1efe8, CREAM = 0xf0e3b8, YELLOW = 0xf0bc2e, DARK = 0x33353a;

// Letters five by seven, for a sign you can read from the beach.
const LETTERS = { W: '10001100011000110101101011101110001', O: '01110100011000110001100011000101110', N: '10001110011010110101100111000110001', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', R: '11110100011000111110101001001010001', H: '10001100011000111111100011000110001', L: '10000100001000010000100001000011111', ' ': '' };
function words( p, text, x, y, z, size, hex ) {

	const wide = text.length * 6 - 1;
	[ ...text ].forEach( ( letter, i ) => {

		const dots = LETTERS[ letter ] ?? '';
		for ( let row = 0; row < 7; row ++ ) for ( let k = 0; k < 5; k ++ ) {

			if ( dots[ row * 5 + k ] !== '1' ) continue;
			let to = k;
			while ( to < 4 && dots[ row * 5 + to + 1 ] === '1' ) to ++;
			// (Read from in front of it, at +x looking back: its left is at +z.)
			const a = z + ( wide / 2 - i * 6 - k ) * size, b = z + ( wide / 2 - i * 6 - to - 1 ) * size, top = y - row * size;
			p.box( x - 0.1, x + 0.1, top - size, top, Math.min( a, b ), Math.max( a, b ), hex );
			k = to;

		}

	} );

}

export function wonderWheel() {

	const group = new Group(), still = new Parts( plain ), wheel = new Parts( plain ), hub = 24.6, R = 20.4, SIDES = 32;
	group.name = 'wonder-wheel';
	// The frames it hangs between, one each side: two long legs, two short, tied across.
	for ( const side of [ - 1, 1 ] ) {

		const leg = ( z, y ) => [ side * ( 3 + 2.6 * ( 1 - y / hub ) ), y, z * ( 1 - y / hub * 0.94 ) ];
		for ( const z of [ - 11, 11 ] ) { still.beam( leg( z, 0 ), leg( z, hub ), 0.62, 0.62, GREEN ); still.beam( leg( z * 0.42, 0 ), leg( z * 0.42, hub ), 0.42, 0.42, GREEN ); }
		for ( const y of [ 5.5, 11, 16.5 ] ) still.beam( leg( - 11, y ), leg( 11, y ), 0.34, 0.34, GREEN );
		for ( const [ a, b ] of [ [ 0.2, 5.5 ], [ 5.5, 11 ], [ 11, 16.5 ] ] ) for ( const z of [ - 11, 11 ] ) still.beam( leg( z, a ), leg( z * 0.42, b ), 0.24, 0.24, GREEN );
		still.box( side * 3 - 0.7, side * 3 + 0.7, hub - 0.9, hub + 0.9, - 0.9, 0.9, GREEN );

	}

	still.beam( [ - 3.4, hub, 0 ], [ 3.4, hub, 0 ], 1.1, 1.1, DARK );
	// Its station: a deck, a roof in stripes and the sign over the way in.
	still.box( - 5.6, 5.6, 0, 1.1, - 8.5, 8.5, 0x9a9890 );
	for ( const x of [ - 5.2, 5.2 ] ) for ( const z of [ - 8, - 3, 3, 8 ] ) still.box( x - 0.12, x + 0.12, 1.1, 4, z - 0.12, z + 0.12, WHITE );
	for ( let k = 0; k < 12; k ++ ) for ( const x of [ - 1, 1 ] ) still.quad( [ x * 3.4, 4.5, - 9 + k * 1.5 ], [ x * 3.4, 4.5, - 7.5 + k * 1.5 ], [ x * 6.6, 3.7, - 7.5 + k * 1.5 ], [ x * 6.6, 3.7, - 9 + k * 1.5 ], [ x * 0.3, 1, 0 ], k % 2 ? WHITE : RED );
	for ( const x of [ - 1, 1 ] ) still.box( Math.min( x * 6.5, x * 6.7 ), Math.max( x * 6.5, x * 6.7 ), 3.6, 5.2, - 6, 6, x > 0 ? BLUE : RED );
	words( still, 'WONDER WHEEL', 6.75, 5, 0, 0.17, YELLOW );
	// The wheel: two rims and an inner ring, spokes, the curved tracks between them, ties across.
	const at = ( r, a, x ) => [ x, Math.sin( a ) * r, Math.cos( a ) * r ];
	for ( const x of [ - 1.7, 1.7 ] ) {

		for ( const [ r, w ] of [ [ R, 0.36 ], [ R - 2.6, 0.2 ], [ 11.5, 0.26 ], [ 3, 0.3 ] ] ) for ( let k = 0; k < SIDES; k ++ ) wheel.beam( at( r, k / SIDES * TAU, x ), at( r, ( k + 1 ) / SIDES * TAU, x ), w, w, PALE );
		for ( let k = 0; k < 16; k ++ ) {

			const a = k / 16 * TAU, b = ( k + 1 ) / 16 * TAU;
			wheel.beam( at( 1.2, a, x * 0.9 ), at( R, a, x ), 0.26, 0.26, PALE );
			wheel.beam( at( 11.5, a, x ), at( R, b, x ), 0.13, 0.13, PALE );
			wheel.beam( at( 11.5, b, x ), at( R, a, x ), 0.13, 0.13, PALE );
			// A track, bowed, from the inner ring out to the rim.
			let last = null;
			for ( let i = 0; i <= 5; i ++ ) { const t = i / 5, q = at( 11.8 + ( R - 12.6 ) * t, a + ( b - a ) * ( 0.25 + 0.5 * t + 0.2 * Math.sin( t * Math.PI ) ), x * 0.8 ); if ( last ) wheel.beam( last, q, 0.17, 0.17, k % 2 ? RED : BLUE ); last = q; }

		}

	}

	for ( let k = 0; k < SIDES; k ++ ) { const a = k / SIDES * TAU; wheel.beam( at( R, a, - 1.7 ), at( R, a, 1.7 ), 0.2, 0.2, PALE ); if ( k % 2 === 0 ) wheel.beam( at( 11.5, a, - 1.7 ), at( 11.5, a, 1.7 ), 0.16, 0.16, PALE ); }
	const turner = new Group();
	turner.position.y = hub;
	turner.add( ...wheel.meshes( steelPaint(), 'wonder-wheel-turning' ) );
	// (The sign across its middle, on both faces, which stays the right way up.)
	for ( const face of [ - 1, 1 ] ) { const own = still.within( ( [ x, y, z ] ) => [ x * face, y, z * face ] ); own.box( 3.5, 3.7, hub - 2.4, hub + 2.4, - 5.4, 5.4, DARK ); words( own, 'WONDER', 3.8, hub + 2.1, 0, 0.28, RED ); words( own, 'WHEEL', 3.8, hub - 0.15, 0, 0.28, RED ); }
	// The cars, hung level: eight white ones on the rim, sixteen red and blue ones on the tracks.
	const cars = [ WHITE, RED, BLUE ].map( hex => {

		const p = new Parts( plain ), sides = [ [ - 1.05, - 1.25 ], [ 1.05, - 1.25 ], [ 1.05, 1.25 ], [ - 1.05, 1.25 ] ];
		p.box( - 1.05, 1.05, - 2.5, - 1.4, - 1.25, 1.25, hex );
		p.box( - 1.15, 1.15, - 0.35, - 0.15, - 1.35, 1.35, hex );
		sides.forEach( ( [ x, z ], i ) => { const [ u, v ] = sides[ ( i + 1 ) % 4 ]; p.beam( [ x, - 1.4, z ], [ x, - 0.35, z ], 0.12, 0.12, hex ); p.beam( [ x, - 0.9, z ], [ u, - 0.9, v ], 0.06, 0.06, WHITE ); } );
		p.beam( [ 0, - 0.2, 0 ], [ 0, 0.1, 0 ], 0.3, 0.3, DARK );
		const [ mesh ] = p.meshes( steelPaint(), 'wonder-wheel-cars' ), many = new InstancedMesh( mesh.geometry, mesh.material, 8 );
		many.name = 'wonder-wheel-cars';
		many.position.y = hub;
		// (Up in the air: nothing to drive into, and never out of the picture before the wheel is.)
		many.raycast = () => {};
		many.boundingSphere = new Sphere( new Vector3(), R + 4 );
		return many;

	} );
	const matrix = new Matrix4(), hang = turn => {

		cars.forEach( ( many, kind ) => { for ( let k = 0; k < 8; k ++ ) {

			const a = ( k * 3 + kind ) / 24 * TAU - turn;
			// (A sliding car rolls to the low end of its track.)
			const r = kind ? 16.2 - 3.4 * Math.sin( a ) : R;
			many.setMatrixAt( k, matrix.makeTranslation( 0, Math.sin( a ) * r, Math.cos( a ) * r ) );

		} many.instanceMatrix.needsUpdate = true; } );

	};
	hang( 0 );
	turns( turner, 0.05, 'x', { after: hang } );
	group.add( ...still.meshes( steelPaint(), 'wonder-wheel' ), turner, ...cars );
	return group;

}

export function parachuteJump() {

	const group = new Group(), p = new Parts( plain ), top = 76;
	group.name = 'parachute-jump';
	// The pavilion under it, two floors, its roof cut like a star.
	round( p, 10.4, 0, 10.4, 0.6, 12, 0xa9a59c );
	round( p, 10.4, 0.6, 0, 0.6, 12, 0xa9a59c );
	round( p, 8.6, 0.6, 8.6, 4.4, 12, [ CREAM, YELLOW ] );
	round( p, 8.7, 2, 8.7, 2.5, 12, [ BLUE, RED ] );
	for ( let k = 0; k < 12; k ++ ) { const a = k / 12 * TAU, b = ( k + 1 ) / 12 * TAU, m = ( a + b ) / 2; p.quad( [ Math.cos( a ) * 9.2, 4.5, Math.sin( a ) * 9.2 ], [ Math.cos( m ) * 10.6, 5.3, Math.sin( m ) * 10.6 ], [ Math.cos( b ) * 9.2, 4.5, Math.sin( b ) * 9.2 ], [ 0, 5, 0 ], [ 0, 1, 0 ], k % 2 ? RED : BLUE ); }
	// The tower: six legs drawing in as they rise, tied and crossed on every face.
	const r = y => y < 8 ? 7.2 - 0.12 * y : 6.24 - 3.6 * ( 1 - ( 1 - Math.min( 1, ( y - 8 ) / 60 ) ) ** 1.8 ), spot = ( k, y, reach = r( y ) ) => [ Math.cos( ( k + 0.5 ) / 6 * TAU ) * reach, y, Math.sin( ( k + 0.5 ) / 6 * TAU ) * reach ];
	const levels = [ 0 ];
	while ( levels.at( - 1 ) < top - 2 ) levels.push( Math.min( top, levels.at( - 1 ) + Math.max( 3.4, r( levels.at( - 1 ) ) * 1.05 ) ) );
	levels[ levels.length - 1 ] = top;
	for ( let i = 1; i < levels.length; i ++ ) for ( let k = 0; k < 6; k ++ ) {

		const a = levels[ i - 1 ], b = levels[ i ];
		p.beam( spot( k, a ), spot( k, b ), 0.5, 0.5, RED );
		p.beam( spot( k, b ), spot( k + 1, b ), 0.24, 0.24, RED );
		p.beam( spot( k, a ), spot( k + 1, b ), 0.2, 0.2, RED );
		p.beam( spot( k + 1, a ), spot( k, b ), 0.2, 0.2, RED );

	}

	// Its head: twelve arms, each a truss, with the ring the canopies hung from at the end; the rim round them.
	for ( let k = 0; k < 12; k ++ ) {

		const a = k / 12 * TAU, next = ( k + 1 ) / 12 * TAU, on = ( reach, y, turn = a ) => [ Math.cos( turn ) * reach, y, Math.sin( turn ) * reach ];
		p.beam( on( 2.2, top + 1.6 ), on( 13.4, top - 0.4 ), 0.34, 0.34, RED );
		p.beam( on( 2.4, top - 5.4 ), on( 13.4, top - 0.9 ), 0.28, 0.28, RED );
		for ( const t of [ 0.22, 0.45, 0.68 ] ) { p.beam( on( 2.2 + 11.2 * t, top + 1.6 - 2 * t ), on( 2.4 + 11 * t, top - 5.4 + 4.5 * t ), 0.17, 0.17, RED ); p.beam( on( 2.2 + 11.2 * t, top + 1.6 - 2 * t ), on( 2.4 + 11 * ( t + 0.2 ), top - 5.4 + 4.5 * ( t + 0.2 ) ), 0.15, 0.15, RED ); }
		p.beam( on( 13.4, top - 0.6 ), on( 13.4, top - 0.6, next ), 0.26, 0.26, RED );
		p.beam( on( 7.6, top - 1.4 ), on( 7.6, top - 1.4, next ), 0.2, 0.2, RED );
		const [ x, , z ] = on( 11.4, 0 );
		for ( let i = 0; i < 8; i ++ ) { const u = i / 8 * TAU, v = ( i + 1 ) / 8 * TAU; p.beam( [ x + Math.cos( u ) * 2.7, top - 2.1, z + Math.sin( u ) * 2.7 ], [ x + Math.cos( v ) * 2.7, top - 2.1, z + Math.sin( v ) * 2.7 ], 0.16, 0.16, YELLOW ); }

	}

	p.beam( [ 0, top + 1.4, 0 ], [ 0, top + 5.2, 0 ], 0.22, 0.22, WHITE );
	group.add( ...p.meshes( steelPaint(), 'parachute-jump' ) );
	return group;

}
