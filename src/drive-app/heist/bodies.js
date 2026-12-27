// Cars knocking into each other, for Hometown Heist (game.js) and Highway Heist (highway/run.js). A car:
// { x, y, a (heading), vx, vy, w (turning), l, wide, m }.

const clamp = ( v, a, b ) => v < a ? a : v > b ? b : v;

export const circles = c => { const r = c.wide / 2 * 0.98, n = c.l > 8 ? Math.ceil( c.l / 2.75 ) : c.l > 5.4 ? 3 : 2, reach = c.l / 2 - r, ca = Math.cos( c.a ), sa = Math.sin( c.a ), out = []; for ( let i = 0; i < n; i ++ ) { const o = - reach + 2 * reach * i / ( n - 1 ); out.push( [ c.x + ca * o, c.y + sa * o ] ); } if ( n === 2 ) out.push( [ c.x, c.y ] ); return { r, at: out }; };

// A push at a point of a car: moves it and turns it.
function knock( c, px, py, ix, iy ) { c.vx += ix / c.m; c.vy += iy / c.m; c.w += clamp( ( ( px - c.x ) * iy - ( py - c.y ) * ix ) / ( c.m * c.l * c.l * 0.28 ), - 5, 5 ); }

// Two cars: how hard they met, or 0.
export function bump( a, b ) {

	const reach = ( a.l + b.l ) / 2;
	if ( Math.abs( a.x - b.x ) > reach || Math.abs( a.y - b.y ) > reach ) return null;
	const A = circles( a ), B = circles( b );
	let best = null;
	for ( const p of A.at ) for ( const q of B.at ) { const nx = q[ 0 ] - p[ 0 ], ny = q[ 1 ] - p[ 1 ], d = Math.hypot( nx, ny ) || 0.01, deep = A.r + B.r - d; if ( deep > 0 && ( ! best || deep > best.deep ) ) best = { deep, nx: nx / d, ny: ny / d, x: ( p[ 0 ] + q[ 0 ] ) / 2, y: ( p[ 1 ] + q[ 1 ] ) / 2 }; }
	if ( ! best ) return null;
	const { nx, ny, deep, x, y } = best, share = b.m / ( a.m + b.m );
	a.x -= nx * deep * share; a.y -= ny * deep * share; b.x += nx * deep * ( 1 - share ); b.y += ny * deep * ( 1 - share );
	const v = ( b.vx - a.vx ) * nx + ( b.vy - a.vy ) * ny;
	if ( v >= 0 ) return { hard: 0, x, y };
	const j = - 1.35 * v / ( 1 / a.m + 1 / b.m );
	knock( a, x, y, - nx * j, - ny * j ); knock( b, x, y, nx * j, ny * j );
	return { hard: - v, x, y };

}
