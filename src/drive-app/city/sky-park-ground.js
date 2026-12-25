// What's underfoot in the parks up on something (sky-park-parts.js, terrace-parts.js): the strips of their walks, and their beds' ground.
import { BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { PLANK, chance } from './sky-parks.js';

// The walk's planks: strips along it with the joints between them as a picture, and the points they end in.
export class Planks {

	constructor( place ) { Object.assign( this, { place, position: [], uv: [], index: [] } ); }

	corner( d, y, s, across = PLANK * 4, along = 4.8 ) { const p = this.place( [ d, y, s ] ); this.position.push( p.x, p.y, p.z ); this.uv.push( s / across, d / along ); return this.position.length / 3 - 1; }

	// (The scene's x is west: turned so that they face up.)
	face( a, b, c ) {

		const P = this.position, x = ( i, k ) => P[ i * 3 + k ], up = ( x( b, 2 ) - x( a, 2 ) ) * ( x( c, 0 ) - x( a, 0 ) ) - ( x( b, 0 ) - x( a, 0 ) ) * ( x( c, 2 ) - x( a, 2 ) );
		this.index.push( a, ...up > 0 ? [ b, c ] : [ c, b ] );

	}

	strip( d0, d1, lo, hi, up ) {

		if ( hi[ 0 ] - lo[ 0 ] < 0.05 ) return;
		const a = this.corner( d0, up[ 0 ], lo[ 0 ] ), b = this.corner( d1, up[ 1 ], lo[ 1 ] ), c = this.corner( d1, up[ 1 ], hi[ 1 ] ), d = this.corner( d0, up[ 0 ], hi[ 0 ] );
		this.face( a, b, c );
		this.face( a, c, d );

	}

	// One that thins out to a point, along its inner side.
	finger( d, tip, s0, s1, far, t ) { this.face( this.corner( d, 0, s0 ), this.corner( d, 0, s1 ), this.corner( tip, - 0.015, s0 + ( far - s0 ) * t ) ); }

	mesh( name, material ) {

		if ( ! this.index.length ) return [];
		const geometry = new BufferGeometry(), n = this.position.length / 3;
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		const up = new Int8Array( n * 4 );
		for ( let i = 1; i < up.length; i += 4 ) up[ i ] = 127;
		geometry.setAttribute( 'normal', new BufferAttribute( up, 4, true ) );
		if ( this.color ) geometry.setAttribute( 'color', new BufferAttribute( new Uint8Array( this.color ), 4, true ) );
		geometry.setIndex( this.index );
		return [ Object.assign( new Mesh( geometry, material() ), { name } ) ];

	}

}

// The beds' ground, each corner of a colour of its own.
export class Beds extends Planks {

	constructor( place ) { super( place ); this.color = []; }

	slab( ...corners ) {

		const [ a, b, c, d ] = corners.map( ( [ along, y, s, hex ] ) => { const [ red, green, blue ] = tint( hex ); this.color.push( red, green, blue, 255 ); return this.corner( along, y, s, 2.6, 2.6 ); } );
		this.face( a, b, c );
		this.face( a, c, d );

	}

}

const paints = new Map();
const tint = hex => { if ( ! paints.has( hex ) ) { const c = new Color( hex ); paints.set( hex, [ c.r, c.g, c.b ].map( v => Math.round( v * 255 ) ) ); } return paints.get( hex ); };

// Short grass, or stones: 2.6 m of it, light and dark in specks and patches, to be tinted.
let sod = null;
export function turf() {

	if ( sod ) return sod;
	const N = 128, data = new Uint8Array( N * N * 4 ), blur = ( x, y, size, k ) => {

		const u = x / size, v = y / size, i = Math.floor( u ), j = Math.floor( v ), n = N / size, at = ( p, q ) => chance( ( p % n ) * 7.3 + k, ( q % n ) * 3.9 + k ), f = u - i, g = v - j;
		return ( at( i, j ) * ( 1 - f ) + at( i + 1, j ) * f ) * ( 1 - g ) + ( at( i, j + 1 ) * ( 1 - f ) + at( i + 1, j + 1 ) * f ) * g;

	};
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		const v = 150 + 62 * blur( x, y, 32, 1 ) + 58 * ( blur( x, y, 2, 2 ) - 0.5 ) + 42 * ( chance( x * 5.7, y * 2.3 ) - 0.5 );
		data.set( [ Math.min( 255, v * 1.02 ), Math.min( 255, v ), Math.min( 255, v * 0.94 ), 255 ], ( y * N + x ) * 4 );

	}
	const map = new DataTexture( data, N, N );
	Object.assign( map, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
	return sod = new MeshStandardMaterial( { map, vertexColors: true, roughness: 1, metalness: 0 } );

}
