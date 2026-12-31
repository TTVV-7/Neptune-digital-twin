// Weirs, drawn (weirs-plan.js): a low stone sill across the river, and the white water going over it and boiling below,
// running downstream. Two meshes a square, neither solid: a boat rides over it.
import { BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RepeatWrapping, ShapeUtils, Vector2 } from 'three';
import { inside, pairs } from './weirs-plan.js';

// The sill's top and half widths (m, over the river's middle height: the tide comes to 0.15), and the white water's: how high it
// runs over the crest and lies below, how far it reaches upstream and down.
const CREST = 0.26, TOP = 0.35, FOOT = 1, BED = - 0.5, OVER = 0.34, LIES = 0.18, ABOVE = 0.9, FALL = 1.8, BOIL = 8;
// Across the flow and along it (m), how much water one of the foam's pictures covers; and how fast it runs, m/s.
const WIDE = 9, LONG = 7, SPEED = 2.2;
// Ground this high (m) is a bank, not the river's bed.
const DRY = 0.3;
// An apron's height, over the tide's top.
const APRON = 0.19;

let stone = null, foam = null;

// Streaks of foam along the flow, made the same every time: bright threads and clots over thin water.
function streaks() {

	const size = 64, data = new Uint8Array( size * size * 4 );
	const rand = ( x, y ) => { const v = Math.sin( x * 127.1 + y * 311.7 ) * 43758.5453; return v - Math.floor( v ); };
	const noise = ( u, v, across, along ) => {

		const x = u * across, y = v * along, i = Math.floor( x ), j = Math.floor( y ), a = x - i, b = y - j;
		const at = ( p, q ) => rand( p % across, q % along ), mix = ( p, q, t ) => p + ( q - p ) * t * t * ( 3 - 2 * t );
		return mix( mix( at( i, j ), at( i + 1, j ), a ), mix( at( i, j + 1 ), at( i + 1, j + 1 ), a ), b );

	};

	for ( let r = 0; r < size; r ++ ) for ( let c = 0; c < size; c ++ ) {

		const u = c / size, v = r / size;
		const white = Math.max( 0, Math.min( 1, ( 0.65 * noise( u, v, 24, 5 ) + 0.35 * noise( u, v, 16, 16 ) - 0.3 ) * 2.2 ) );
		const k = ( r * size + c ) * 4;
		data[ k ] = 190 + 65 * white;
		data[ k + 1 ] = 208 + 47 * white;
		data[ k + 2 ] = 210 + 45 * white;
		data[ k + 3 ] = 40 + 190 * white;

	}

	const texture = new DataTexture( data, size, size );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;

}

/** The white water's own material, which runs along its picture ( flowWeirs ): for whatever else has water falling. */
export const whiteWater = () => materials().foam;

function materials() {

	stone ??= new MeshLambertMaterial( { color: 0x8d877a, side: DoubleSide } );
	foam ??= new MeshLambertMaterial( { map: streaks(), color: 0xffffff, emissive: 0x141a1c, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide } );
	return { stone, foam };

}

// Every square's foam runs from the one picture. (t: the water's clock, s.)
export function flowWeirs( t ) {

	if ( foam ) foam.map.offset.y = - ( t * SPEED / LONG ) % 1;

}

// The stretches of a weir's line that have the river under them: the map's water is read 10 m at a time (place.js), and a
// weir's ends can stand up a bank.
function overWater( line, ground ) {

	const runs = [[]];
	for ( const p of line ) if ( ground( ...p ) < DRY ) runs[ runs.length - 1 ].push( p ); else runs.push( [] );
	return runs.filter( run => run.length > 1 );

}

export function buildWeirs( { lines, areas }, { ground = () => - 3 } = {} ) {

	const sill = { at: [], index: [] }, water = { at: [], uv: [], colour: [], index: [] };
	// (The city's own frame: x is west, z north.)
	const spot = ( e, n, y ) => [ - e, y, n ];
	// A point of the white water: where, how thick (0 to 1), and its place in the picture, by the way the river runs.
	const white = ( e, n, y, thick, [ we, wn ], along = e * we + n * wn ) => {

		water.at.push( ...spot( e, n, y ) );
		water.uv.push( ( e * wn - n * we ) / WIDE, along / LONG );
		water.colour.push( 1, 1, 1, thick );
		return water.at.length / 3 - 1;

	};
	const band = ( into, rows ) => {

		for ( let i = 1; i < rows.length; i ++ ) for ( let k = 1; k < rows[ i ].length; k ++ ) into.push( rows[ i - 1 ][ k - 1 ], rows[ i ][ k - 1 ], rows[ i - 1 ][ k ], rows[ i - 1 ][ k ], rows[ i ][ k - 1 ], rows[ i ][ k ] );

	};

	const across = ( points, way ) => {

		// Each point's own way down the river: square to the weir there, on the side the river goes.
		const square = points.map( ( p, i ) => {

			const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			return [ ( b[ 1 ] - a[ 1 ] ) / long, - ( b[ 0 ] - a[ 0 ] ) / long ];

		} );
		// (One side for the whole line: a weir that runs nearly along the river would otherwise change sides at every bend.)
		const turned = square.reduce( ( sum, [ e, n ] ) => sum + e * way[ 0 ] + n * way[ 1 ], 0 ) < 0 ? - 1 : 1;
		const down = square.map( ( [ e, n ] ) => [ e * turned, n * turned ] );
		const off = ( i, d, y ) => [ points[ i ][ 0 ] + down[ i ][ 0 ] * d, points[ i ][ 1 ] + down[ i ][ 1 ] * d, y ];
		const stones = points.map( ( _, i ) => [ [ - FOOT, BED ], [ - TOP, CREST ], [ TOP, CREST ], [ FOOT, BED ] ].map( ( [ d, y ] ) => {

			sill.at.push( ...spot( ...off( i, d, y ) ) );
			return sill.at.length / 3 - 1;

		} ) );
		band( sill.index, stones );
		for ( const end of [ stones[ 0 ], stones[ stones.length - 1 ] ] ) sill.index.push( end[ 0 ], end[ 1 ], end[ 2 ], end[ 0 ], end[ 2 ], end[ 3 ] );
		// (The picture's run is measured down from the crest, so that it goes the same way all along a bent weir.)
		let gone = 0;
		const rows = points.map( ( p, i ) => {

			if ( i ) gone += Math.hypot( p[ 0 ] - points[ i - 1 ][ 0 ], p[ 1 ] - points[ i - 1 ][ 1 ] );
			const clot = 0.75 + 0.25 * Math.sin( gone * 0.9 ) * Math.sin( gone * 0.37 + 1 );
			return [ [ - ABOVE, LIES, 0 ], [ 0, OVER, 0.75 ], [ FALL, LIES + 0.03, 1 ], [ BOIL * 0.5, LIES, 0.6 * clot ], [ BOIL * clot, LIES, 0 ] ].map( ( [ d, y, thick ] ) => {

				const at = white( ...off( i, d, y ), thick, way, 0 ), v = water.uv.length - 2;
				water.uv[ v ] = gone / WIDE;
				water.uv[ v + 1 ] = d / LONG;
				return at;

			} );

		} );
		band( water.index, rows );

	};

	for ( const { line, way } of lines ) for ( const points of overWater( pairs( line ), ground ) ) across( points, way );

	// An apron: a slope of stone with a skin of water running over it, and white water boiling along the foot of it.
	for ( const { ring, way } of areas ) {

		const points = pairs( ring ), faces = ShapeUtils.triangulateShape( points.map( p => new Vector2( ...p ) ), [] );
		const stones = points.map( ( [ e, n ] ) => ( sill.at.push( ...spot( e, n, APRON ) ), sill.at.length / 3 - 1 ) );
		const skin = points.map( ( [ e, n ] ) => white( e, n, APRON + 0.02, 0.3, way ) );
		for ( const face of faces ) {

			sill.index.push( ...face.map( i => stones[ i ] ) );
			water.index.push( ...face.map( i => skin[ i ] ) );

		}

		// (Its lower edges: the ones that face the way the river goes.)
		const turn = Math.sign( points.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = points[ ( i + 1 ) % points.length ]; return sum + x * v - u * y; }, 0 ) ) || 1;
		let run = [];
		const done = () => {

			for ( const piece of overWater( run, ground ) ) across( piece, way );
			run = [];

		};

		points.forEach( ( [ x, y ], i ) => {

			const [ u, v ] = points[ ( i + 1 ) % points.length ], long = Math.hypot( u - x, v - y );
			// (And not one it shares with more of the same apron, as where the map's tiles cut it in two.)
			const out = [ ( v - y ) * turn / ( long || 1 ), - ( u - x ) * turn / ( long || 1 ) ], beyond = [ ( x + u ) / 2 + out[ 0 ], ( y + v ) / 2 + out[ 1 ] ];
			if ( long < 0.1 || out[ 0 ] * way[ 0 ] + out[ 1 ] * way[ 1 ] < 0.5 || areas.some( other => other.ring !== ring && inside( pairs( other.ring ), ...beyond ) ) ) { done(); return; }
			const steps = Math.ceil( long / 2 );
			for ( let k = run.length ? 1 : 0; k <= steps; k ++ ) run.push( [ x + ( u - x ) * k / steps, y + ( v - y ) * k / steps ] );

		} );
		done();

	}

	const group = new Group();
	group.name = 'weirs';
	const { stone: rock, foam: froth } = materials();
	const mesh = ( { at, index, uv, colour }, material ) => {

		if ( ! index.length ) return;
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( at, 3 ) );
		if ( uv ) geometry.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
		if ( colour ) geometry.setAttribute( 'color', new Float32BufferAttribute( colour, 4 ) );
		geometry.setIndex( index );
		// (The water lies flat to the sky whichever way its triangles wind: lit from above.)
		if ( uv ) geometry.setAttribute( 'normal', new Float32BufferAttribute( new Float32Array( at.length ).map( ( _, i ) => i % 3 === 1 ? 1 : 0 ), 3 ) );
		else geometry.computeVertexNormals();
		geometry.computeBoundingSphere();
		const drawn = new Mesh( geometry, material );
		drawn.name = 'weir';
		// (The water casts no shadow.)
		drawn.userData.flat = !! uv;
		group.add( drawn );

	};
	mesh( sill, rock );
	mesh( water, froth );
	// (Nothing of it changes by how near the camera is: update() is for the list it's looked through with.)
	return { group, update() {}, count: { lines: lines.length, areas: areas.length } };

}
