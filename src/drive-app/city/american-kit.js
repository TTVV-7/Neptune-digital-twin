import { bike, KIT } from './new-york-kit.js';
import { Making } from './new-york-paint.js';
import { chair, umbrella } from './miami-kit.js';

// What stands on the sidewalks of Washington, Boston, Seattle and New Orleans, made in code as miami-kit.js's are and drawn
// with them (new-york-kerb.js; american-plan.js says where): iron café tables under one plain umbrella, a dock of bikes to hire,
// a café's chalkboard. Each stands on y = 0, its front to +z. Names no brand.

const IRON = 0x1f2422, STEEL = 0x9aa0a3;
const made = fn => { const m = new Making(); fn( m ); return m; };

// A round iron table, two chairs drawn up, an umbrella of one cloth.
const bistro = ( cloth, far ) => made( m => {

	umbrella( m, 0, 0, 1.2, 2.2, cloth, cloth, far );
	m.turned( 0, 0, [ [ 0, 0.24 ], [ 0.04, 0.22 ], [ 0.05, 0.03 ] ], IRON, far ? 5 : 8, { cap: false } );
	m.turned( 0, 0, [ [ 0.71, 0.38 ], [ 0.74, 0.38 ] ], IRON, far ? 6 : 12 );
	if ( far ) { for ( const x of [ - 0.72, 0.72 ] ) m.box( x, 0.45, 0, 0.4, 0.06, 0.4, IRON, 'xXYzZ' ); return; }
	for ( const a of [ 0.3, 0.3 + Math.PI ] ) chair( m, Math.cos( a ) * 0.74, - Math.sin( a ) * 0.74, a - Math.PI / 2, IRON );
	for ( const [ x, z ] of [ [ 0.14, 0.1 ], [ - 0.15, - 0.06 ] ] ) { m.turned( x, z, [ [ 0.74, 0.07 ], [ 0.75, 0.075 ] ], 0xf1efe8, 8 ); m.turned( x, z, [ [ 0.75, 0.03 ], [ 0.82, 0.042 ] ], 0xf1efe8, 8 ); }

} );

// Bikes to hire: four docks, a bike in three of them, and the post with the map. (Along x; the front wheels toward the road.)
const dockbikes = ( hex, far ) => made( m => {

	m.box( 0, 0.04, 0.62, 3.5, 0.08, 0.5, STEEL, 'xXYzZ' );
	for ( let i = 0; i < 4; i ++ ) {

		const x = ( i - 1.2 ) * 0.76;
		m.box( x, 0.46, 0.66, 0.2, 0.76, 0.16, 0xd9dcdd, 'xXYzZ' );
		if ( ! far ) m.box( x, 0.74, 0.572, 0.12, 0.1, 0.012, hex, 'z' );
		if ( i === 2 ) continue;
		const one = new Making();
		if ( far ) { one.box( 0, 0.5, 0, 0.8, 0.42, 0.05, hex, 'yYzZ' ); for ( const s of [ - 0.52, 0.52 ] ) one.box( s, 0.33, 0, 0.5, 0.6, 0.03, 0x1b1c1e, 'zZ' ); }
		else { bike( one, 0, hex, 0 ); one.box( - 0.55, 0.72, 0, 0.44, 0.03, 0.12, hex, 'xXYyzZ' ); one.box( 0.6, 0.84, 0, 0.24, 0.2, 0.28, 0x2b2e31, 'xXyzZ' ); }
		m.place( one, x, 0, 0, - Math.PI / 2 );

	}

	m.box( - 1.62, 1.05, 0.62, 0.3, 2.1, 0.12, hex, 'xXYzZ' );
	if ( ! far ) for ( const z of [ 0.553, 0.687 ] ) m.box( - 1.62, 1.25, z, 0.22, 0.9, 0.012, 0xe9efe6, z < 0.6 ? 'z' : 'Z' );

} );

// A chalkboard, two leaves hinged at the top, a drawing of a cup and some lines on each.
const chalkboard = far => made( m => {

	for ( const s of [ 1, - 1 ] ) {

		const at = ( x, y, out = 0 ) => [ x * s, y, s * ( 0.3 * ( 1 - y / 1.05 ) + 0.02 + out ) ];
		const leaf = ( x0, y0, x1, y1, hex, out ) => m.quad( at( x0, y0, out ), at( x1, y0, out ), at( x1, y1, out ), at( x0, y1, out ), hex );
		leaf( - 0.32, 0.02, 0.32, 1.05, 0x7a5232, 0 );
		m.quad( at( 0.32, 0.02 ), at( - 0.32, 0.02 ), at( - 0.32, 1.05 ), at( 0.32, 1.05 ), 0x5c3d26 );
		leaf( - 0.27, 0.16, 0.27, 0.99, 0x23282a, 0.006 );
		if ( far ) continue;
		for ( const [ x0, y0, x1, y1 ] of [ [ - 0.12, 0.66, 0.08, 0.82 ], [ 0.08, 0.7, 0.14, 0.78 ], [ - 0.16, 0.62, 0.12, 0.64 ], [ - 0.2, 0.5, 0.18, 0.53 ], [ - 0.2, 0.41, 0.1, 0.44 ], [ - 0.2, 0.32, 0.15, 0.35 ], [ - 0.17, 0.88, 0.17, 0.92 ] ] ) leaf( x0, y0, x1, y1, 0xe8e6dc, 0.011 );

	}

} );

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
[ 0x24523c, 0x1f3350, 0xede4cf, 0x7d1f2a ].forEach( ( cloth, k ) => both( `bistro${ k }`, far => bistro( cloth, far ) ) );
[ 0xc4282d, 0x2470b8 ].forEach( ( hex, k ) => both( `dockbikes${ k }`, far => dockbikes( hex, far ) ) );
both( 'chalkboard', chalkboard );
