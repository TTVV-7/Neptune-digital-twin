import { BufferAttribute } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Shape } from './fleet-british.js';
import { indianKinds } from './fleet-indian.js';

// What's driven in Shanghai, Beijing, Bangkok and Cairo: the fleet's own cars in each city's taxi colours, with a sign on the
// roof (and in Beijing a band of yellow down the sides, in Bangkok a yellow roof on the green ones, in Cairo a chequer), Cairo's
// old black and white ones (fleet-indian.js's small square saloon) and Bangkok's tuk-tuks (its auto-rickshaw's shape, in blue).

const PICTURE = [ 2048, 3072 ], YELLOW = [ 12 / PICTURE[ 0 ], 1728 / PICTURE[ 1 ] ];

// A car with the painted triangles that `test`( x, y, z of its middle ) picks in yellow, and what `add` draws on it.
function dressed( from, test, add, spot = YELLOW ) {

	if ( ! from ) return from;
	const extra = new Shape();
	add?.( extra );
	const more = extra.geometry(), { attributes: { position: p, part, uv }, index } = from, names = Object.keys( more.attributes );
	const plain = from.toNonIndexed(), a = plain.attributes;
	if ( test ) for ( let i = 0; i < a.position.count; i += 3 ) {

		if ( Math.round( a.part.getX( i ) ) !== 1 ) continue;
		const mid = [ 0, 1, 2 ].map( k => ( a.position.array[ i * 3 + k ] + a.position.array[ i * 3 + 3 + k ] + a.position.array[ i * 3 + 6 + k ] ) / 3 );
		if ( test( ...mid ) ) for ( let j = i; j < i + 3; j ++ ) { a.part.setX( j, 0 ); a.uv.setXY( j, ...spot ); }

	}

	const tidy = g => { const out = g.index ? g.toNonIndexed() : g; for ( const name of Object.keys( out.attributes ) ) { const at = out.attributes[ name ]; if ( ! names.includes( name ) ) { out.deleteAttribute( name ); continue; } const array = new Float32Array( at.count * at.itemSize ); for ( let i = 0; i < at.count; i ++ ) for ( let k = 0; k < at.itemSize; k ++ ) array[ i * at.itemSize + k ] = at.getComponent( i, k ); out.setAttribute( name, new BufferAttribute( array, at.itemSize ) ); } return out; };
	const both = mergeGeometries( [ tidy( plain ), tidy( more ) ] );
	both.setIndex( Array.from( { length: both.attributes.position.count }, ( _, i ) => i ) );
	return both;

}

export const kind = ( from, hex, test, add, spot ) => from?.geometry ? { ...from, geometry: dressed( from.geometry, test, add, spot ), close: dressed( from.close, test, add, spot ), painted: true, hex } : from;
export const sign = ( { height }, z = - 0.1 ) => s => { s.box( - 0.3, 0.3, height - 0.02, height + 0.13, z - 0.09, z + 0.09, 'white' ); s.ahead( 0, height + 0.055, z + 0.093, 0.42, 0.1, 'taxi' ); s.ahead( 0, height + 0.055, z - 0.093, 0.42, 0.1, 'taxi', - 1 ); };
// (Black and white squares along its doors, two rows of them.)
const chequer = car => s => { sign( car )( s ); for ( const side of [ 1, - 1 ] ) for ( let i = 0; i < 16; i ++ ) s.beside( side * ( car.width / 2 - 0.035 ), 0.66 + ( i % 2 ) * 0.09, 0.98 - i * 0.13, 0.13, 0.09, 'black', side ); };

const known = new Map();
/** The kinds a place of these has beside the fleet's own: { taxia, taxib, ... }. */
export function easternKinds( kinds, region ) {

	if ( known.get( region )?.from === kinds ) return known.get( region ).made;
	const car = kinds.sedan, small = kinds.compact ?? car, plain = hex => kind( car, hex, null, car?.height && sign( car ) );
	const made = ! car?.geometry ? {} : region === 'shanghai' ? { taxia: plain( 0x2fa89c ), taxib: plain( 0xc9a24a ), taxic: plain( 0xe6e4dc ) }
		: region === 'beijing' ? { taxia: kind( car, 0x27406e, ( x, y ) => y > 0.52 && y < 0.86, sign( car ) ), taxib: kind( car, 0x2f6a4a, ( x, y ) => y > 0.52 && y < 0.86, sign( car ) ) }
			: region === 'bangkok' ? { taxia: kind( car, 0x1f8a45, ( x, y ) => y > 0.95, sign( car ) ), taxib: plain( 0xe2488f ), taxic: plain( 0x2f7fc9 ), tuktuk: { ...indianKinds( region ).auto, hex: 0x1d4f9e } }
				: { taxia: kind( car, 0xeeeeea, null, chequer( car ) ), taxib: kind( small, 0xeeeeea, null, chequer( small ) ), oldtaxi: { ...indianKinds( region ).oldtaxi, hex: 0x141517 } };
	known.set( region, { from: kinds, made } );
	return made;

}

/** What drives there, of every twenty. */
export const EAST_TRAFFIC = {
	shanghai: [ 'sedan', 'taxia', 'suv', 'hatchback', 'citybus', 'sedan', 'minivan', 'taxib', 'suv', 'sedan', 'taxia', 'compact', 'sedan', 'suv', 'taxic', 'wagon', 'sedan', 'suv', 'compact', 'minivan' ],
	beijing: [ 'sedan', 'suv', 'taxia', 'sedan', 'citybus', 'hatchback', 'suv', 'taxib', 'sedan', 'minivan', 'suv', 'taxia', 'sedan', 'compact', 'suv', 'sedan', 'citybus', 'wagon', 'suv', 'sedan' ],
	bangkok: [ 'taxia', 'sedan', 'pickup', 'tuktuk', 'taxib', 'suv', 'compact', 'pickup', 'citybus', 'taxia', 'sedan', 'tuktuk', 'pickup', 'minivan', 'taxic', 'hatchback', 'suv', 'taxib', 'tuktuk', 'compact' ],
	cairo: [ 'sedan', 'taxia', 'compact', 'minivan', 'taxib', 'hatchback', 'sedan', 'oldtaxi', 'suv', 'taxia', 'minivan', 'compact', 'sedan', 'taxib', 'citybus', 'hatchback', 'pickup', 'taxia', 'sedan', 'minivan' ],
};
/** And how much of what's parked is its own: [ name, up to this share ]. */
export const EAST_PARKED = { shanghai: [ [ 'taxia', 0.04 ] ], beijing: [ [ 'taxia', 0.03 ], [ 'taxib', 0.05 ] ], bangkok: [ [ 'tuktuk', 0.1 ], [ 'taxia', 0.15 ], [ 'pickup', 0.28 ] ], cairo: [ [ 'taxia', 0.07 ], [ 'oldtaxi', 0.12 ] ] };
