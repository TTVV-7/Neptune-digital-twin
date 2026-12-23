import { DoubleSide, MeshLambertMaterial, SRGBColorSpace, TextureLoader } from 'three';
import { NIGHT } from './lighting.js';

// The lit signs on Tokyo's buildings: blades, a floor each, stacked up a front's edge, and boards across it. fronts-tokyo.js
// hangs them; all of a square's are one mesh with one picture (scripts/tokyo/signs.py), which glows after dark.
//
// The picture: 16 across and 4 down of blades (1 wide to 3 tall), then 4 by 4 of boards (4 to 1).
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const EDGE = 0.0012;
export const BLADES = 64, BOARDS = 16;
export const blade = n => { const x = n % 16 / 16, y = 1 - ( Math.floor( n / 16 ) + 1 ) * 0.1875; return [ x + EDGE, y + EDGE, x + 1 / 16 - EDGE, y + 0.1875 - EDGE ]; };
export const board = n => { const x = n % 4 / 4, y = 0.25 - ( Math.floor( n / 4 ) + 1 ) / 16; return [ x + EDGE, y + EDGE, x + 0.25 - EDGE, y + 1 / 16 - EDGE ]; };
// (A white bit of it, for a sign's own box: a corner of the dentist's.)
const PALE = [ 6 / 16 + 0.004, 1 - 0.01 ];
export const BOX = [ PALE, PALE, PALE, PALE ];

let material = null;
export const signsMaterial = () => material ??= sheetMaterial( 'tokyo-signs', '0.3 + signDark * 1.05' );

// A material for a city's sheet of signs, /cities/kit/<name>.webp. `glow`: how much of its own colour it gives off, in GLSL.
// (In the worker that shapes a square there's nothing to draw: only the material's name goes to the page.)
export function sheetMaterial( name, glow ) {

	const made = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
	if ( typeof document === 'undefined' ) return made;
	const map = new TextureLoader().load( `/cities/kit/${ name }${ TOUCH ? '-small' : '' }.webp` );
	map.colorSpace = SRGBColorSpace;
	map.anisotropy = TOUCH ? 2 : 8;
	made.map = map;
	made.onBeforeCompile = shader => {

		shader.uniforms.signDark = NIGHT;
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nuniform float signDark;' )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ( ${ glow } );` );

	};
	made.customProgramCacheKey = () => name;
	return made;

}
