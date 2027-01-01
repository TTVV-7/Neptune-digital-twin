import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial, MeshStandardMaterial } from 'three';
import { Copies } from './district.js';

// Ditches and drains (ditches-plan.js): a strip of dark still water held between two low banks of
// grass and wet earth, with clumps of reeds and bulrushes along them. Left out under a street (a
// culvert), a building, or already the sea or a lake. None of it is solid.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SEEN = TOUCH ? 120 : 240;
const STEP = 3, CELL = 160;
const BANK = 1.1, LIP = 0.28, WATER = 0.07;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const GRASS = [ 0.23, 0.31, 0.09 ], CREST = [ 0.33, 0.4, 0.13 ], MUD = [ 0.17, 0.14, 0.08 ];

// A clump of reeds, a metre high: thin blades leaning out, and two bulrush heads.
function clump() {

	const position = [], color = [];
	const blade = ( a, out, tall, wide, tone ) => {

		const cx = Math.cos( a ) * out * 0.4, cz = Math.sin( a ) * out * 0.4, tx = Math.cos( a ) * out, tz = Math.sin( a ) * out, sx = - Math.sin( a ) * wide, sz = Math.cos( a ) * wide;
		position.push( cx - sx, 0, cz - sz, cx + sx, 0, cz + sz, tx, tall, tz );
		color.push( ...tone.map( v => v * 0.6 ), ...tone.map( v => v * 0.6 ), ...tone );

	};

	for ( let i = 0; i < 11; i ++ ) blade( i * 2.4, 0.08 + hash( i, 1 ) * 0.34, 0.55 + hash( i, 2 ) * 0.5, 0.022, i % 3 ? [ 0.28, 0.4, 0.11 ] : [ 0.5, 0.45, 0.2 ] );
	for ( const [ x, z, h ] of [ [ 0.05, 0.03, 1.05 ], [ - 0.09, - 0.04, 0.9 ] ] ) for ( const [ dx, dz ] of [ [ 0.028, 0 ], [ 0, 0.028 ] ] ) {

		position.push( x - dx, h - 0.2, z - dz, x + dx, h - 0.2, z + dz, x + dx, h, z + dz, x - dx, h - 0.2, z - dz, x + dx, h, z + dz, x - dx, h, z - dz );
		for ( let v = 0; v < 6; v ++ ) color.push( 0.12, 0.065, 0.03 );
		position.push( x - dx * 0.25, 0, z - dz * 0.25, x + dx * 0.25, 0, z + dz * 0.25, x, h - 0.2, z );
		for ( let v = 0; v < 3; v ++ ) color.push( 0.25, 0.3, 0.1 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( color ), 3 ) );
	geometry.computeVertexNormals();
	// (Lit from above whichever side is seen: a blade is no wall.)
	const normal = geometry.attributes.normal;
	for ( let i = 0; i < normal.count; i ++ ) normal.setXYZ( i, 0, 1, 0 );
	return geometry;

}

// (Each stretch of a ditch as grass.js has what's paved, so no blades stand in the water: middle, turn, how wide and long.)
export function ditchSpots( ditches ) {

	const spots = [];
	for ( const [ flat, width ] of ditches ?? [] ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, dx = flat[ i + 2 ] / 10 - ax, dy = flat[ i + 3 ] / 10 - ay;
		spots.push( [ ax + dx / 2, ay + dy / 2, Math.atan2( dx, dy ), width + BANK, Math.hypot( dx, dy ) + 0.5 ] );

	}

	return spots;

}

/**
 * @param ditches ditches-plan.js's: [ line (tenths of a metre), width ]
 * @param at the ground's height at (east, north)
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; kindAt the ground's kind
 */
export function buildDitches( ditches, at, { built = () => false, roadsNear = () => false, kindAt = () => 'land', skip = null, walk = null } = {} ) {

	const group = new Group();
	group.name = 'ditches';
	const count = { ditches: 0, metres: 0, reeds: 0 }, cells = new Map();
	const cellOf = ( e, n ) => {

		const key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
		let cell = cells.get( key );
		if ( ! cell ) cells.set( key, cell = { x: - ( Math.floor( e / CELL ) + 0.5 ) * CELL, z: ( Math.floor( n / CELL ) + 0.5 ) * CELL, water: [], position: [], color: [] } );
		return cell;

	};

	const reeds = new Copies( clump(), new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } ), 80 );

	for ( const [ index, [ flat, width ] ] of ( ditches ?? [] ).entries() ) {

		// Its line every STEP m, with which way it runs.
		const line = [];
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10, d = Math.hypot( bx - ax, by - ay );
			if ( d < 0.05 ) continue;
			const steps = Math.max( 1, Math.round( d / STEP ) );
			for ( let s = 0; s < steps + ( i + 4 >= flat.length ? 1 : 0 ); s ++ ) line.push( [ ax + ( bx - ax ) * s / steps, ay + ( by - ay ) * s / steps, ( bx - ax ) / d, ( by - ay ) / d ] );

		}

		let last = null, drawn = 0;
		for ( const [ k, [ e, n, ux, uy ] ] of line.entries() ) {

			const kind = kindAt( e, n ), half = width / 2;
			if ( skip?.( e, n ) || kind === 'sea' || kind === 'lake' || built( e, n ) || roadsNear( e, n, half + BANK * 0.8 ) ) { last = null; continue; }
			// (Nor under a sidewalk or its verge, which lie higher than the water would.)
			if ( walk && [ - 1, 0, 1 ].some( side => walk( e + uy * side * ( half + 0.3 ), n - ux * side * ( half + 0.3 ) ) ) ) { last = null; continue; }
			// (The water lies at the highest of its middle and edges, so a slope across it doesn't bury it.)
			const level = Math.max( at( e, n ), at( e + uy * half, n - ux * half ), at( e - uy * half, n + ux * half ) );
			// Across it, from one bank's foot to the other's: ground, crest, the water's edge, and back again.
			const out = [ half + BANK, half + BANK * 0.55, half ].flatMap( ( far, i ) => [ [ far, i ] ] );
			const ring = [ ...out, ...[ ...out ].reverse().map( ( [ far, i ] ) => [ - far, i ] ) ].map( ( [ across, i ] ) => {

				const x = e + uy * across, z = n - ux * across;
				// (The water's level with itself across; the banks follow the ground under them.)
				return [ - x, ( i === 2 ? level + 0.02 : i === 1 ? Math.max( at( x, z ), level ) + LIP : at( x, z ) + 0.02 ), z ];

			} );
			const here = { ring, e, n, y: level + WATER, edge: [ [ - ( e + uy * half ), n - ux * half ], [ - ( e - uy * half ), n + ux * half ] ] };
			if ( last ) {

				const cell = cellOf( e, n );
				const quad = ( a, b, c, d, ca, cb ) => {

					cell.position.push( ...a, ...b, ...c, ...a, ...c, ...d );
					cell.color.push( ...ca, ...cb, ...cb, ...ca, ...cb, ...ca );

				};

				const tones = [ GRASS, CREST, MUD, MUD, CREST, GRASS ];
				// (Not the middle strip: that's the water.)
				for ( const j of [ 0, 1, 3, 4 ] ) quad( last.ring[ j ], last.ring[ j + 1 ], ring[ j + 1 ], ring[ j ], tones[ j ], tones[ j + 1 ] );
				const [ a, b ] = last.edge, [ c, d ] = here.edge;
				cell.water.push( a[ 0 ], last.y, a[ 1 ], b[ 0 ], last.y, b[ 1 ], d[ 0 ], here.y, d[ 1 ], a[ 0 ], last.y, a[ 1 ], d[ 0 ], here.y, d[ 1 ], c[ 0 ], here.y, c[ 1 ] );
				drawn += Math.hypot( e - last.e, n - last.n );

			}

			last = here;
			const seed = index * 977 + k * 13;
			for ( const side of [ 1, - 1 ] ) {

				// (In beds along it, not one every pace.)
				if ( hash( index * 31 + side, Math.floor( k / 7 ) ) < 0.4 || hash( seed, side + 3 ) < ( TOUCH ? 0.5 : 0.1 ) ) continue;
				const across = side * ( half + 0.05 + hash( seed, side + 5 ) * 0.4 ), along = ( hash( seed, side + 9 ) - 0.5 ) * 2.6;
				const x = e + uy * across + ux * along, z = n - ux * across + uy * along;
				if ( built( x, z ) || roadsNear( x, z, 2.2 ) || walk?.( x, z ) ) continue;
				const size = 0.85 + hash( seed, side + 11 ) * 0.65;
				reeds.add( x, at( x, z ) + 0.04, z, hash( seed, side + 13 ) * 6.28, 0, size, size, size, 0xffffff );
				count.reeds ++;

			}

		}

		if ( drawn > 0 ) { count.ditches ++; count.metres += drawn; }

	}

	const banks = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 1, polygonOffsetUnits: - 1 } );
	const still = new MeshStandardMaterial( { color: 0x22301f, roughness: 0.22, metalness: 0.1, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
	const shown = [];
	const mesh = ( position, color, material, name, cell ) => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		if ( color ) geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( color ), 3 ) );
		geometry.computeVertexNormals();
		// (The two sides of a strip wind opposite ways: every face is lit as it lies, from above.)
		const normal = geometry.attributes.normal;
		for ( let i = 0; i < normal.count; i ++ ) if ( normal.getY( i ) < 0 ) normal.setXYZ( i, - normal.getX( i ), - normal.getY( i ), - normal.getZ( i ) );
		geometry.computeBoundingSphere();
		const made = new Mesh( geometry, material );
		made.name = name;
		made.receiveShadow = true;
		group.add( made );
		shown.push( { mesh: made, x: cell.x, z: cell.z } );

	};

	for ( const cell of cells.values() ) {

		mesh( cell.position, cell.color, banks, 'ditch-banks', cell );
		mesh( cell.water, null, still, 'ditch-water', cell );

	}

	const clumps = [];
	reeds.build( group, clumps, false, SEEN );
	group.updateMatrixWorld = () => {};
	return {
		group, count,
		update( camera ) {

			// (The banks are seen further than their reeds.)
			for ( const s of shown ) s.mesh.visible = Math.hypot( s.x - camera.x, s.z - camera.z ) < SEEN * 3 + CELL;
			for ( const cell of clumps ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;

		},
	};

}
