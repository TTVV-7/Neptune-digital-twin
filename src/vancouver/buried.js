import { Vector3 } from 'three';
import { TILE, tileOf } from './frame.js';
import { Crew } from './own-map.js';
import { NODES, STEP } from './tile-data.js';

// What's buried under Vancouver and Surrey (docs/vancouver.md, docs/surrey.md), for a map that isn't our own
// lidar one: the city model (city-map/city-map.js). It answers utilities.js and pavement.js as an
// OwnMap does, from the same tiles, and brings each pipe to its depth under the map's own ground: the
// two grounds are a metre or two apart in places, one from 1 m lidar, the other from an open map of the
// world's heights.

const SOFT = 25; // m a pipe's shift is evened out over, so it doesn't follow every bump of the other ground

export class Buried {

	// site: frame.js's frameOf; map: which city's; groundAt( x, z ): the ground's height in the scene, or null.
	constructor( { site, map, base = map.base, groundAt = null } ) {

		this.isOwnMap = true;
		this.site = site;
		this.map = map;
		this.reach = { finest: 1 };
		this.base = new URL( base, document.baseURI ).href;
		this.known = null;
		this.level = null;
		this.group = { position: new Vector3() };
		this.groundAt = groundAt;
		this.heights = new Map();

	}

	// Once there's ground to be under.
	// surfaceAt( x, z ): what's drawn there, the street or the sidewalk lying on that ground.
	async open( groundAt, surfaceAt = groundAt ) {

		this.groundAt = groundAt;
		this.surfaceAt = surfaceAt;
		this.crew = new Crew( 2 );
		const res = await fetch( `${ this.base }index.json` );
		if ( ! res.ok ) throw new Error( `the pipes' index answered ${ res.status }` );
		const index = await res.json();
		const [ i, j ] = tileOf( this.site.x, this.site.y );
		const { level } = await this.ask( { what: 'level', i, j, x: this.site.x - i * TILE, y: this.site.y - j * TILE } );
		this.level = level;
		this.group.position.set( this.site.x, - level, - this.site.y );
		this.known = new Map( index.tiles.map( ( [ i, j, low, high, buried ] ) => [ `${ i }_${ j }`, { i, j, low, high, buried: !! buried } ] ) );

	}

	ask( request, rank = 0 ) {

		return this.crew.ask( { ...request, base: this.base }, rank );

	}

	tileAt( x, z ) {

		const [ i, j ] = tileOf( this.site.x - x, this.site.y + z );
		return this.known?.get( `${ i }_${ j }` ) ?? null;

	}

	elevationOf( y ) {

		return this.level === null ? null : y + this.level;

	}

	// A tile's meshes ( tile ( i, j )'s metres: -x east, z north, y above the sea ) moved up or down to this
	// map's ground. on: lying on the ground (paint), rather than under it.
	async fit( geometries, i, j ) {

		const { heights } = await this.ask( { what: 'heights', i, j }, 400 );
		// (The country past the first square comes as the camera nears it.)
		const mx = - ( ( i + 0.5 ) * TILE - this.site.x ), mz = ( j + 0.5 ) * TILE - this.site.y;
		for ( let k = 0; k < 60 && this.groundAt( mx, mz ) === null; k ++ ) await new Promise( resolve => setTimeout( resolve, 500 ) );
		const own = ( x, y ) => {

			const c = Math.min( Math.max( x / STEP, 0 ), NODES - 1.001 ), r = Math.min( Math.max( NODES - 1 - y / STEP, 0 ), NODES - 1.001 );
			const a = Math.floor( c ), b = Math.floor( r ), u = c - a, v = r - b, k = b * NODES + a;
			return ( heights[ k ] * ( 1 - u ) + heights[ k + 1 ] * u ) * ( 1 - v ) + ( heights[ k + NODES ] * ( 1 - u ) + heights[ k + NODES + 1 ] * u ) * v;

		};
		const east = i * TILE - this.site.x, north = j * TILE - this.site.y;
		// How much higher this ground is here than the lidar's (past the tile's edge, as at its edge).
		const over = ( x, y ) => {

			const X = Math.min( TILE, Math.max( 0, x ) ), Y = Math.min( TILE, Math.max( 0, y ) );
			const here = this.groundAt( - ( X + east ), Y + north );
			return here === null ? 0 : here + this.level - own( X, Y );

		};
		// The same, evened out: the middle of nine places round about.
		const n = Math.round( TILE / SOFT ) + 1, soft = new Float32Array( n * n );
		for ( let b = 0; b < n; b ++ ) for ( let a = 0; a < n; a ++ ) {

			const all = [];
			for ( let v = - 1; v <= 1; v ++ ) for ( let u = - 1; u <= 1; u ++ ) all.push( over( ( a + u * 0.5 ) * SOFT, ( b + v * 0.5 ) * SOFT ) );
			soft[ b * n + a ] = all.sort( ( p, q ) => p - q )[ 4 ];

		}

		const evened = ( x, y ) => {

			const c = Math.min( Math.max( x / SOFT, 0 ), n - 1.001 ), r = Math.min( Math.max( y / SOFT, 0 ), n - 1.001 );
			const a = Math.floor( c ), b = Math.floor( r ), u = c - a, v = r - b, k = b * n + a;
			return ( soft[ k ] * ( 1 - u ) + soft[ k + 1 ] * u ) * ( 1 - v ) + ( soft[ k + n ] * ( 1 - u ) + soft[ k + n + 1 ] * u ) * v;

		};
		for ( const { geometry, on } of geometries ) {

			const { position } = geometry.attributes;
			let rise = 0, until = performance.now() + 6;
			for ( let k = 0; k < position.count; k ++ ) {

				const x = - position.getX( k ), y = position.getZ( k );
				// (A dash's four corners lie on the same thing.)
				if ( on && k % 4 === 0 ) {

					const X = - ( x + east ), Z = y + north, top = this.surfaceAt( X, Z ), under = this.groundAt( X, Z );
					rise = top === null || under === null ? 0.15 : Math.min( 0.6, Math.max( 0, top - under ) );
					if ( performance.now() > until ) {

						await new Promise( resolve => setTimeout( resolve, 0 ) );
						until = performance.now() + 6;

					}

				}

				position.setY( k, position.getY( k ) + ( on ? over( x, y ) + rise + PAINT : evened( x, y ) ) );

			}

			geometry.boundingBox = geometry.boundingSphere = null;

		}

	}

}

// How far (m) over what it's on paint is drawn.
const PAINT = 0.05;
