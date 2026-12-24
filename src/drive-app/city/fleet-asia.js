import { BufferAttribute, BufferGeometry } from 'three';
import { Shape, britishKinds } from './fleet-british.js';

// Hong Kong's, Singapore's, Seoul's and Dubai's taxis: the fleet's own saloon (fleet.js) in the city's colour, with its roof in
// another where the city paints it so, and a sign on top. Hong Kong's and Singapore's buses are London's two decks, in their
// own colours. Nothing to fetch: made the first time a place asks.

// The body's colour, and a flat place in the fleet's picture (its spots are of 2048 by 3072) for the roof's.
const TAXIS = {
	hongkong: { hex: 0xb3121a, roof: [ 1028, 1708 ] },
	singapore: { hex: 0x1d5fae },
	seoul: { hex: 0xd9702a },
	dubai: { hex: 0xe4d6b6, roof: [ 1660, 1068 ] },
};
const BUSES = { hongkong: 0xb8141c, singapore: 0x5da23a };
const SIZES = { position: 3, normal: 3, uv: 2, part: 1, wheel: 4 };

// The saloon with the triangles of its roof painted from one spot of the picture, and the sign's box added.
function taxiOf( from, roof ) {

	const { position, part, normal } = from.attributes, index = from.index.array, top = from.boundingBox?.max.y ?? Math.max( ...Array.from( { length: position.count }, ( _, i ) => position.getY( i ) ) );
	const sign = new Shape();
	sign.box( - 0.34, 0.34, top - 0.03, top + 0.13, - 0.2, - 0.02, 'white' );
	sign.ahead( 0, top + 0.055, - 0.015, 0.34, 0.11, 'taxi' );
	const extra = sign.geometry(), order = Array.from( index ), copies = [], moved = new Map(), n = position.count;
	if ( roof ) for ( let i = 0; i < order.length; i += 3 ) {

		// (Its roof: painted, looking up, in the top fifth.)
		if ( [ 0, 1, 2 ].some( k => position.getY( order[ i + k ] ) < top * 0.84 || normal.getY( order[ i + k ] ) < 0.45 || Math.round( part.getX( order[ i + k ] ) ) !== 1 ) ) continue;
		for ( let k = 0; k < 3; k ++ ) {

			const old = order[ i + k ];
			if ( ! moved.has( old ) ) moved.set( old, n + copies.push( old ) - 1 );
			order[ i + k ] = moved.get( old );

		}

	}

	const made = new BufferGeometry(), all = n + copies.length + extra.attributes.position.count;
	for ( const [ name, size ] of Object.entries( SIZES ) ) {

		const values = new Float32Array( all * size ), a = from.attributes[ name ], b = extra.attributes[ name ], put = ( to, q, i ) => { for ( let k = 0; k < size; k ++ ) values[ to * size + k ] = q.getComponent( i, k ); };
		for ( let i = 0; i < n; i ++ ) put( i, a, i );
		copies.forEach( ( old, i ) => {

			if ( name === 'part' ) values[ n + i ] = 0;
			else if ( name === 'uv' ) values.set( [ roof[ 0 ] / 2048, roof[ 1 ] / 3072 ], ( n + i ) * 2 );
			else put( n + i, a, old );

		} );
		for ( let i = 0; i < b.count; i ++ ) put( n + copies.length + i, b, i );
		made.setAttribute( name, new BufferAttribute( values, size ) );

	}

	made.setIndex( [ ...order, ...Array.from( extra.index.array, i => i + n + copies.length ) ] );
	return made;

}

const made = new Map();
/** { taxi, doubledecker }, in place of the fleet's: each as fleet.js's own kinds are; {} for a part of the world that isn't here. */
export function asianKinds( kinds, region ) {

	const look = TAXIS[ region ];
	if ( ! look || ! kinds.sedan ) return {};
	if ( ! made.has( region ) ) {

		const { sedan } = kinds, taxi = { ...sedan, geometry: taxiOf( sedan.geometry, look.roof ), ...sedan.close && { close: taxiOf( sedan.close, look.roof ) }, painted: true, hex: look.hex };
		made.set( region, { taxi, ...BUSES[ region ] && { doubledecker: { ...britishKinds().doubledecker, hex: BUSES[ region ] } } } );

	}

	return made.get( region );

}
