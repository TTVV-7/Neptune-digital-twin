import { BoxGeometry, ConeGeometry, Group, MeshLambertMaterial, OctahedronGeometry, ShapeUtils, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hedge, paintedMaterial } from './bushes.js';
import { Copies, Solid } from './district.js';
import { insideRing, zones } from './build.js';
import { box, bush, part } from './rooftops.js';

// Planting, shaped to where it is:
// - OpenStreetMap's gardens (make-extras.py's `gardens`, rings): a mulched bed the garden's own
//   shape where it's small, a clipped hedge round it with gaps to walk in by, rows of flowers and
//   shrubs across it along its longest side, a bench or two in the bigger ones;
// - round the bigger buildings (flats, offices, schools, not houses, which have their yards): beds
//   along the foot of each wall that faces open ground (no sidewalk, road, car park or other
//   building there), a kind per building: a clipped hedge, mixed shrubs, flowers, or grasses and
//   boulders. Most buildings have some; a few have none.
// All small models made here, instanced a square at a time and drawn only near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const PLANTS_TO = TOUCH ? 90 : 170;
const CELL = 100;
const MULCH = 0x4a3626;
const BLOOMS = [ 0xd9486a, 0xf0d040, 0x8a5fc0, 0xf4f0ea, 0xe8742c, 0xe06a9a, 0xc22f3a ];
const GREENS = [ 0x3f7a35, 0x55913f, 0x2f6a3a, 0x6ba14e, 0x4a8548 ];

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// (Each a 3 m run along x, 1.1 m deep, its back at z = 0 against the wall and its front at z = 1.1.)
// (Made once: the squares past a built place's first, dress.js, use the same shapes.)
let kitMade = null;
const kit = () => kitMade ??= makeKit();
function makeKit() {

	const stalk = ( r, h, lean, turn, hex, x, y, z ) => part( new ConeGeometry( r, h, 3, 1, true ).translate( 0, h / 2, 0 ).rotateZ( - lean ).rotateY( turn ), hex, x, y, z );
	const bed = box( 3, 0.07, 1.1, MULCH, 0, 0, 0.55 );
	const edge = box( 3, 0.11, 0.07, 0x8f8b84, 0, 0, 1.12 );
	const blade = ( x, z, h, lean ) => part( new ConeGeometry( 0.2, h, 5 ).rotateZ( lean ), 0xa9b36a, x, h / 2 + 0.05, z );
	const rock = ( r, x, z ) => part( new BoxGeometry( r * 1.5, r, r * 1.2 ).rotateY( x * 3 ), 0x8d8a84, x, r * 0.4, z );
	return {
		hedge: mergeGeometries( [ bed, hedge( 3, 0.88, 0.7, 0x4c6e40, 0, 0.05, 0.5, 'x' ) ] ),
		shrubs: mergeGeometries( [ bed, edge, bush( 0.52, GREENS[ 0 ], - 1.0, 0.42, 0.5 ), bush( 0.4, GREENS[ 3 ], - 0.2, 0.34, 0.62 ), bush( 0.6, GREENS[ 2 ], 0.6, 0.48, 0.48 ), bush( 0.36, GREENS[ 1 ], 1.25, 0.3, 0.64 ) ] ),
		flowers: mergeGeometries( [ bed, edge, ...Array.from( { length: 11 }, ( _, i ) => bush( 0.17 + ( i % 3 ) * 0.04, 0xffffff, - 1.35 + i * 0.27, 0.2 + ( i % 2 ) * 0.05, 0.3 + ( i * 7 % 5 ) * 0.14 ) ), bush( 0.34, GREENS[ 2 ], - 0.7, 0.3, 0.3 ), bush( 0.3, GREENS[ 0 ], 0.8, 0.28, 0.32 ) ] ),
		grasses: mergeGeometries( [ box( 3, 0.07, 1.1, 0x9a968c, 0, 0, 0.55 ), edge, blade( - 1.1, 0.5, 0.9, 0.12 ), blade( - 1.0, 0.62, 0.8, - 0.2 ), blade( - 0.2, 0.4, 1.0, 0.1 ), blade( - 0.1, 0.55, 0.85, - 0.15 ), blade( 0.9, 0.5, 0.95, 0.18 ), blade( 1.0, 0.64, 0.8, - 0.1 ), rock( 0.38, 0.35, 0.72 ), rock( 0.26, - 0.65, 0.8 ) ] ),
		// (A garden's own: a hedge run with no bed, a flower clump, a shrub, a bench.)
		wall: hedge( 3, 0.98, 0.6, 0x4c6e40, 0, 0, 0, 'x' ),
		clump: mergeGeometries( Array.from( { length: 7 }, ( _, i ) => bush( 0.2 + ( i % 3 ) * 0.05, 0xffffff, Math.cos( i * 2.4 ) * ( 0.15 + ( i % 4 ) * 0.16 ), 0.24, Math.sin( i * 2.4 ) * ( 0.15 + ( i % 4 ) * 0.16 ) ) ) ),
		// (A tuft of tall grass, its blades bending out; and flowers on thin stalks among leaves.)
		tuft: mergeGeometries( Array.from( { length: 26 }, ( _, i ) => { const a = i * 2.4, r = 0.02 + ( i % 5 ) * 0.035, h = 0.5 + ( i * 7 % 6 ) * 0.09; return stalk( 0.014, h, 0.05 + ( i % 5 ) * 0.13, a, i % 4 ? 0xffffff : 0xcfc59a, Math.cos( a ) * r, 0, - Math.sin( a ) * r ); } ) ),
		meadow: mergeGeometries( Array.from( { length: 18 }, ( _, i ) => {

			const a = i * 2.4, r = 0.04 + ( i % 4 ) * 0.09, h = 0.42 + ( i * 5 % 7 ) * 0.06, lean = 0.04 + ( i % 4 ) * 0.06, x = Math.cos( a ), z = - Math.sin( a ), e = r + Math.sin( lean ) * h;
			return [ stalk( 0.011, h, lean, a, 0xa9b58a, x * r, 0, z * r ), stalk( 0.03, h * 0.55, lean + 0.35, a + 0.8, 0xa3b07c, x * r, 0, z * r ), part( new OctahedronGeometry( 0.026 + ( i % 3 ) * 0.006 ).scale( 1, i % 2 ? 0.75 : 1.5, 1 ), i % 5 ? 0xffffff : 0xe2dcd8, x * e, Math.cos( lean ) * h, z * e ) ];

		} ).flat() ),
		shrub: mergeGeometries( [ bush( 0.6, 0xffffff, 0, 0.45, 0 ), bush( 0.4, 0xdfe8d8, 0.5, 0.32, 0.25 ) ] ),
		seat: mergeGeometries( [ box( 0.45, 0.06, 1.6, 0x8a6a45, 0, 0.42, 0 ), box( 0.06, 0.42, 1.6, 0x8a6a45, - 0.22, 0.5, 0 ), box( 0.4, 0.42, 0.06, 0x2b2e31, 0, 0, - 0.7 ), box( 0.4, 0.42, 0.06, 0x2b2e31, 0, 0, 0.7 ) ] ),
	};

}

/**
 * @param extras make-extras.py's file (its `gardens`, and its car parks to keep clear of)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; onWalk streets.js's walkTest
 * @param kindAt the ground's kind at a spot ('land', 'green', 'sea', ...)
 * @param skip (east, north) => true where nothing should be put
 */
export function buildGardens( extras, at, footprints, { built = () => false, roadsNear = () => false, onWalk = null, kindAt = () => 'land', skip = null, dusty = false, aloft = [] } = {} ) {

	const group = new Group();
	group.name = 'gardens';
	const material = paintedMaterial();
	const parts = kit();
	const copies = Object.fromEntries( Object.keys( parts ).map( name => [ name, new Copies( parts[ name ], material, CELL ) ] ) );
	// (What's hit and knocked over: smash.js.)
	for ( const name in copies ) copies[ name ].smash = name;
	const count = { gardens: 0, planted: 0 };
	const inLot = zones( ( extras?.lots ?? [] ).map( ring => [ ring, 'lot' ] ) );
	const free = ( e, n, but ) => ! skip?.( e, n ) && ! roadsNear( e, n ) && ! onWalk?.( e, n ) && ! built( e, n, but ) && ! inLot( e, n ) && ! [ 'sea', 'lake', 'sand' ].includes( kindAt( e, n ) );
	const put = ( name, e, n, heading, hex = 0xffffff, sx = 1, sy = 1, sz = 1 ) => {

		copies[ name ].add( e, at( e, n ), n, heading, 0, sx, sy, sz, hex );
		count[ name ] = ( count[ name ] ?? 0 ) + 1;

	};

	// --- the mapped gardens -------------------------------------------------------------------
	const beds = new Solid();
	for ( const [ g, ring ] of ( extras?.gardens ?? [] ).entries() ) {

		const p = [];
		for ( let i = 0; i < ring.length; i += 2 ) p.push( new Vector2( ring[ i ] / 10, ring[ i + 1 ] / 10 ) );
		if ( p.length < 3 ) continue;
		const area = Math.abs( ShapeUtils.area( p ) );
		const mid = p.reduce( ( s, v ) => s.add( v ), new Vector2() ).divideScalar( p.length );
		if ( skip?.( mid.x, mid.y ) ) continue;
		count.gardens ++;
		// Its longest side: the rows run along it.
		let long = new Vector2( 1, 0 ), most = 0, x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		p.forEach( ( a, i ) => {

			const b = p[ ( i + 1 ) % p.length ], d = a.distanceTo( b );
			if ( d > most ) { most = d; long = b.clone().sub( a ).normalize(); }
			x0 = Math.min( x0, a.x ); y0 = Math.min( y0, a.y ); x1 = Math.max( x1, a.x ); y1 = Math.max( y1, a.y );

		} );
		const turn = Math.atan2( long.x, long.y ) + Math.PI / 2;
		// The bed itself, where it's small enough to lie flat on the ground.
		if ( area < 900 ) for ( const [ a, b, c ] of ShapeUtils.triangulateShape( p, [] ) ) {

			const v = i => [ - p[ i ].x, at( p[ i ].x, p[ i ].y ) + 0.05, p[ i ].y ];
			beds.position.push( ...v( a ), ...v( c ), ...v( b ) );
			for ( let k = 0; k < 3; k ++ ) { beds.normal.push( 0, 1, 0 ); beds.color.push( 74, 54, 38 ); }

		}

		// The hedge round it, a gap every so often.
		let run = 0;
		p.forEach( ( a, i ) => {

			const b = p[ ( i + 1 ) % p.length ], d = a.distanceTo( b );
			const pieces = Math.floor( d / 3 );
			if ( ! pieces ) return;
			const heading = Math.atan2( b.x - a.x, b.y - a.y ) + Math.PI / 2;
			for ( let k = 0; k < pieces; k ++, run ++ ) {

				if ( run % 9 === 4 ) continue;
				const t = ( k + 0.5 ) / pieces, e = a.x + ( b.x - a.x ) * t, n = a.y + ( b.y - a.y ) * t;
				if ( roadsNear( e, n, 1 ) || built( e, n ) ) continue;
				put( 'wall', e, n, heading, 0xffffff, d / pieces / 3, 0.8 + hash( g, 2 ) * 0.5, 1 );

			}

		} );
		// Rows across it: flowers of a colour a row, shrubs between, the paths left clear.
		const across = new Vector2( long.y, - long.x ), step = area > 4000 ? 3.4 : 2.1;
		const reach = Math.hypot( x1 - x0, y1 - y0 ) / 2;
		let seats = 0;
		for ( let r = - Math.ceil( reach / step ); r <= reach / step; r ++ ) {

			if ( ( r % 4 + 4 ) % 4 === 3 ) continue;
			const tone = BLOOMS[ Math.floor( hash( g * 31 + r, 1 ) * BLOOMS.length ) ], woody = hash( g * 31 + r, 2 ) < 0.3;
			for ( let s = - Math.ceil( reach / 1.5 ); s <= reach / 1.5; s ++ ) {

				const e = mid.x + across.x * r * step + long.x * s * 1.5, n = mid.y + across.y * r * step + long.y * s * 1.5;
				if ( ! insideRing( p, e, n ) || ! insideRing( p, e + across.x, n + across.y ) || ! insideRing( p, e - across.x, n - across.y ) || built( e, n ) || roadsNear( e, n ) ) continue;
				const id = g * 7919 + r * 131 + s;
				if ( area > 2500 && hash( id, 3 ) < 0.45 ) continue;
				if ( woody ) { if ( s % 2 === 0 ) put( 'shrub', e, n, hash( id, 4 ) * 6.28, [ 0x3f7a35, 0x55913f, 0x2f6a3a, 0x6ba14e ][ Math.floor( hash( id, 5 ) * 4 ) ], 0.7 + hash( id, 6 ) * 0.6, 0.7 + hash( id, 7 ) * 0.7, 0.7 + hash( id, 6 ) * 0.6 ); }
				else put( 'clump', e, n, hash( id, 4 ) * 6.28, tone, 1, 0.8 + hash( id, 5 ) * 0.5, 1 );

			}

			// (A seat in a path now and then.)
			if ( ( r % 4 + 4 ) % 4 === 2 && seats < 3 && area > 150 ) {

				const e = mid.x + across.x * ( r + 1 ) * step, n = mid.y + across.y * ( r + 1 ) * step;
				if ( insideRing( p, e, n ) && ! built( e, n ) ) { put( 'seat', e, n, turn ); seats ++; }

			}

		}

	}

	if ( beds.position.length ) {

		const mesh = beds.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ), 'beds' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	// --- round the buildings ------------------------------------------------------------------
	const KINDS = [ 'hedge', 'shrubs', 'flowers', 'shrubs', 'grasses', 'flowers' ];
	// (`dusty`: India's streets, bare ground and paving up to the walls.)
	for ( const f of dusty ? [] : footprints ?? [] ) {

		if ( f.house || f.wet || f.parkade || f.area < 140 || f.p.length < 3 ) continue;
		const seed = f.index ?? 0;
		if ( hash( seed, 11 ) < 0.22 ) continue;
		const kind = KINDS[ Math.floor( hash( seed, 12 ) * KINDS.length ) ];
		const tone = kind === 'flowers' ? BLOOMS[ Math.floor( hash( seed, 13 ) * BLOOMS.length ) ] : 0xffffff;
		let any = false;
		f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			if ( d < 5 ) return;
			// Out from the wall: to the right of a → b where the ring runs anticlockwise.
			const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side;
			const pieces = Math.floor( ( d - 1 ) / 3 );
			// (The heading that turns the piece's front, +z, to face out.)
			const heading = Math.atan2( ox, oy );
			for ( let k = 0; k < pieces; k ++ ) {

				// (The door's somewhere: a gap in a long wall.)
				if ( pieces > 3 && k === Math.floor( pieces / 2 ) ) continue;
				const t = 0.5 + ( k + 0.5 - pieces / 2 ) * 3, e = a.x + ux * ( d / 2 + t - 0.5 ) + ox * 0.08, n = a.y + uy * ( d / 2 + t - 0.5 ) + oy * 0.08;
				if ( ! free( e + ox * 0.6, n + oy * 0.6, f ) || ! free( e + ox * 1.6, n + oy * 1.6, f ) || ! free( e + ox * 3, n + oy * 3, f ) ) continue;
				// (Not on a slope the bed would dig into or hang off.)
				if ( Math.abs( at( e + ux * 1.5, n + uy * 1.5 ) - at( e - ux * 1.5, n - uy * 1.5 ) ) > 0.35 ) continue;
				put( kind, e, n, heading, tone );
				any = true;

			}

		} );
		if ( any ) count.planted ++;

	}

	// --- up on an old railway's viaduct (sky-parks.js) --------------------------------------------
	for ( const [ kind, e, y, n, heading, hex, wide, tall ] of aloft ) copies[ { bloom: 'meadow' }[ kind ] ?? kind ].add( e, y, n, heading, 0, wide, tall, wide, hex );

	const squares = [];
	for ( const list of Object.values( copies ) ) list.build( group, squares, false, PLANTS_TO );
	return {
		group, count,
		update( camera ) {

			for ( const cell of squares ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < PLANTS_TO + cell.half;

		},
	};

}
