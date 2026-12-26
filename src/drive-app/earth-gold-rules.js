// The gold streets of the real 3D Earth, without the page or the drawing (earth-gold.js): which were
// driven before, where the strip lies, and what the chip says. No three here, so node's tests can take it.

import { gridOf, kmText, percent } from './city/uncover-rules.js';

// City Drive's streets come from another map, cut up its own way, so the same street's pieces lie a cell
// aside: whether one in the cells round this one, running much the same way, is in `lit` (createLit's).
export function besideLit( lit, piece ) {

	const { y, x, way } = gridOf( piece );
	for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( let w = 3; w <= 5; w ++ ) if ( lit.hasAt( y + i, x + j, ( way + w ) % 4 ) ) return true;
	return false;

}

// A square's own way from its metres back to where on Earth that is, near enough (0.3 m over a tile):
// whereIs is slow, and it's asked for every few metres of street.
export function flatMap( whereIs, dx, dy, reach = 800 ) {

	const o = whereIs( dx, dy ), e = whereIs( dx + reach, dy ), n = whereIs( dx, dy + reach );
	const turn = v => ( v + 540 ) % 360 - 180;
	const le = ( e.lat - o.lat ) / reach, ln = ( n.lat - o.lat ) / reach, oe = turn( e.lon - o.lon ) / reach, on = turn( n.lon - o.lon ) / reach;
	return ( east, north ) => ( { lat: o.lat + le * east + ln * north, lon: turn( o.lon + oe * east + on * north ) } );

}

// Half as wide as this share of its street, and no wider (m): Google's own road shows either side, and
// the cars parked in its picture are left alone.
const SHARE = 0.3, WIDEST = 2.4, SOFT = 0.7;

// The strip over some pieces: { position, alpha, index }, four points across at each end, soft at the
// edges. ends( piece, dx, dy ) -> their heights [ a, b ], or null (not found yet: left out). The scene's x is west.
export function goldStrip( squares, ends, most = 4000 ) {

	const position = [], alpha = [], index = [];
	let made = 0;
	for ( const { pieces, dx, dy } of squares ) for ( const piece of pieces ) {

		if ( made >= most ) break;
		const heights = ends( piece, dx, dy );
		if ( ! heights ) continue;
		const { ax, ay, bx, by, length, width } = piece, ue = ( bx - ax ) / length, un = ( by - ay ) / length;
		const half = Math.min( WIDEST, width * SHARE ), at = made * 8;
		for ( const [ x, y, h ] of [ [ ax, ay, heights[ 0 ] ], [ bx, by, heights[ 1 ] ] ] ) for ( const across of [ - half - SOFT, - half, half, half + SOFT ] ) {

			position.push( - ( x + dx + un * across ), h, y + dy - ue * across );
			alpha.push( Math.abs( across ) > half ? 0 : 1 );

		}

		for ( let k = 0; k < 3; k ++ ) index.push( at + k, at + k + 1, at + k + 4, at + k + 1, at + k + 5, at + k + 4 );
		made ++;

	}

	return { position, alpha, index };

}

// What the chip says: { figure, words, fresh }. area: { name } or null; share: 0 to 1, or null while it
// isn't known (then how much of it's driven, m); fresh: new street just now (m).
export function chipText( { area, share, lit, fresh } ) {

	if ( fresh >= 10 ) return { figure: `+${ fresh < 1000 ? `${ Math.floor( fresh / 10 ) * 10 } m` : kmText( fresh ) }`, words: 'new street', fresh: true };
	if ( ! area ) return null;
	if ( share === null ) return { figure: kmText( lit ), words: `driven in ${ area.name }`, fresh: false };
	return { figure: percent( share ), words: `of ${ area.name } driven`, fresh: false };

}
