// How many of the drawing's pixels a screen point is: the page's renderer's pixel ratio, which
// main.js sets (a phone's capped at 1.5, a computer's at 2) and quality.js lowers while it's slow,
// so main.js gives a function reading it each frame. Points drawn a set number of screen
// points across (plane, ship and satellite lights, stars, dust, sparks) scale by this rather than
// by the screen's own devicePixelRatio, which on a phone is 2 or 3 and drew them up to twice too big.
let ratio = null;

export function setDrawRatio( value ) {

	ratio = value;

}

export function drawRatio() {

	return ( typeof ratio === 'function' ? ratio() : ratio ) ?? Math.min( 2, globalThis.devicePixelRatio || 1 );

}
