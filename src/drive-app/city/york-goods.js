import { BoxGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, part } from './rooftops.js';
import { hash } from './shop-fronts.js';

// What New York's small shops set out on the sidewalk under their awnings: fruit in crates on a stepped
// stand, flowers in buckets, a chest of ice by the door. Shapes for streetlife.js's copies ( so a car
// knocks them over: smash.js ), and which front gets what (street-things.js asks).

let kitMade = null;
export const goodsKit = () => kitMade ??= makeKit();
function makeKit() {

	const FRUIT = [ 0xc8301e, 0xe8862a, 0x7aa83a, 0xe8c838, 0xd8483a, 0x4f8f3f, 0xf0d060, 0x6a2a4a, 0xe06a2a ], BLOOM = [ 0xd9486a, 0xf0d040, 0xf4f0ea, 0xe8742c, 0xb24fc0, 0xe03a3a, 0xf49ac0, 0xf4f0ea, 0xffa8a0 ];
	const lump = ( r, hex, x, y, z ) => part( new IcosahedronGeometry( r, 0 ), hex, x, y, z );
	// ( Its front, to the street, toward +z. )
	const crate = ( x, y, z, k ) => [ part( new BoxGeometry( 0.54, 0.15, 0.36 ), [ 0xb08a58, 0xe9e4d6, 0x9a7446 ][ k % 3 ], x, y, z, 0.42 ), part( new BoxGeometry( 0.48, 0.06, 0.31 ), FRUIT[ k % 9 ], x, y + 0.085, z + 0.035, 0.42 ),
		...[ - 0.16, 0, 0.16 ].map( ( d, i ) => lump( 0.075, FRUIT[ k % 9 ], x + d, y + 0.115 + ( i % 2 ) * 0.03, z + 0.05 - ( i % 2 ) * 0.07 ) ) ];
	const bucket = ( x, y, z, k ) => [ part( new CylinderGeometry( 0.135, 0.1, 0.32, 7, 1, true ), [ 0x24282a, 0x2f5a40, 0x24282a ][ k % 3 ], x, y + 0.16, z ), lump( 0.17, 0x3f7a35, x, y + 0.42, z ), lump( 0.15, BLOOM[ k % 9 ], x - 0.03, y + 0.56, z + 0.03 ), lump( 0.1, BLOOM[ ( k + 4 ) % 9 ], x + 0.08, y + 0.52, z + 0.08 ) ];
	const letter = ( at, strokes ) => strokes.map( ( [ x, y, w, h ] ) => box( w, h, 0.012, 0x1f55a8, at + x, y, 0.372 ) );
	return {
		fruitstand: mergeGeometries( [
			box( 1.74, 0.34, 0.8, 0x2f6a3a, 0, 0, 0 ), box( 1.74, 0.62, 0.42, 0x2f6a3a, 0, 0, - 0.19 ), box( 1.74, 0.94, 0.08, 0x2f6a3a, 0, 0, - 0.37 ),
			...[ 0, 1, 2 ].flatMap( i => [ ...crate( - 0.58 + i * 0.58, 0.46, 0.24, i * 4 ), ...crate( - 0.58 + i * 0.58, 0.72, - 0.03, i * 5 + 2 ), ...crate( - 0.58 + i * 0.58, 0.99, - 0.29, i * 7 + 4 ) ] ),
		] ),
		flowerstand: mergeGeometries( [ box( 1.6, 0.3, 0.32, 0x4a3a2a, 0, 0, - 0.2 ), ...[ 0, 1, 2, 3, 4 ].flatMap( i => [ ...bucket( - 0.62 + i * 0.31, 0, 0.14, i * 2 + 1 ), ...bucket( - 0.62 + i * 0.31, 0.3, - 0.2, i * 5 + 3 ) ] ) ] ),
		icebox: mergeGeometries( [ box( 1.34, 1.72, 0.72, 0xeef1f2, 0, 0.1, 0 ), box( 1.24, 0.1, 0.62, 0x3a3d40, 0, 0, 0 ), box( 0.014, 1.5, 0.012, 0x8d9296, 0, 0.2, 0.362 ), box( 0.04, 0.34, 0.04, 0x55585a, - 0.08, 0.7, 0.375 ), box( 0.04, 0.34, 0.04, 0x55585a, 0.08, 0.7, 0.375 ),
			box( 1.34, 0.3, 0.012, 0xc4252a, 0, 0.22, 0.36 ),
			...letter( - 0.36, [ [ 0, 1.22, 0.09, 0.44 ] ] ), ...letter( - 0.02, [ [ - 0.1, 1.22, 0.09, 0.44 ], [ 0.03, 1.57, 0.2, 0.09 ], [ 0.03, 1.22, 0.2, 0.09 ] ] ), ...letter( 0.4, [ [ - 0.1, 1.22, 0.09, 0.44 ], [ 0.03, 1.57, 0.2, 0.09 ], [ 0.02, 1.4, 0.17, 0.08 ], [ 0.03, 1.22, 0.2, 0.09 ] ] ) ] ),
	};

}

/**
 * Sets out a front's goods, if it's a kind that has them: true if nothing else is to go before it.
 * @param front one of york-shops.js's list; i its number; deep how deep the sidewalk is (m)
 * @param place( name, along, out ) puts one there, looking at the street; false if there's no room
 */
export function setGoods( front, i, deep, place ) {

	const { type, width, door, off = 0 } = front;
	if ( ! /^(deli|market|florist|pizza|liquor)$/.test( type ) ) return false;
	// ( Room to walk past, and the way in kept clear. )
	if ( deep < 2.7 ) return true;
	const roll = k => hash( i * 13 + k ), clear = ( along, half ) => along - half > 0.1 && along + half < width - 0.1 && Math.abs( along - door ) > half + 0.68;
	// From the door's sides out to the ends, a stand's width at a time.
	const row = [];
	for ( let along = door + 0.7 + 0.9; along + 0.9 < width - 0.08; along += 1.86 ) row.push( along );
	for ( let along = door - 0.7 - 0.9; along - 0.9 > 0.08; along -= 1.86 ) row.push( along );
	const o = off + 0.26 + 0.44;
	if ( type === 'market' ) row.forEach( ( along, k ) => place( roll( k ) < 0.8 ? 'fruitstand' : 'flowerstand', along, o ) );
	else if ( type === 'florist' ) row.forEach( along => place( 'flowerstand', along, off + 0.26 + 0.38 ) );
	else if ( type === 'deli' ) {

		const kind = roll( 1 );
		row.forEach( ( along, k ) => { const name = k === 0 ? ( kind < 0.55 ? 'fruitstand' : kind < 0.85 ? 'flowerstand' : null ) : k === 1 ? ( kind < 0.5 ? 'flowerstand' : 'fruitstand' ) : roll( k + 4 ) < 0.5 ? 'fruitstand' : null; if ( name ) place( name, along, name === 'flowerstand' ? off + 0.64 : o ); } );
		if ( roll( 2 ) < 0.4 && ! row.length ) for ( const along of [ width - 0.85, 0.85 ] ) if ( clear( along, 0.67 ) ) { place( 'icebox', along, off + 0.26 + 0.4 ); break; }

	} else if ( type === 'liquor' && roll( 3 ) < 0.25 ) { const along = door > width / 2 ? 0.85 : width - 0.85; if ( clear( along, 0.67 ) ) place( 'icebox', along, off + 0.66 ); }
	return type !== 'pizza' && type !== 'liquor';

}
