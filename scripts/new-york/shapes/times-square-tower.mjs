import { shrink } from '../shape.mjs';

// Times Square Tower: a five-sided shaft of blue-green glass, folded so that its grey metal top comes down
// to a low point at two of its corners and slants up to the others.
const foot = [ [ - 23.9, 17.2 ], [ 37.2, 17.2 ], [ 41.6, 2.5 ], [ 44.4, - 8.1 ], [ - 12.1, - 23.2 ] ], plan = [ [ - 22.4, 16.1 ], [ 36.3, 16.1 ], [ 40.5, 2.2 ], [ 43, - 7.3 ], [ - 11.3, - 21.8 ] ], glass = { style: 'glass_fins', wall: '#9dbfc8', glass: 'teal', floor: 4.1, bay: 3 };
const metal = { finish: 'metal', wall: '#a3a9ac' };
// Glass over the metal between a low corner and a high one: a thin three-cornered slab standing on the wall between them.
const slant = ( low, high ) => { const l = Math.hypot( high[ 0 ] - low[ 0 ], high[ 1 ] - low[ 1 ] ), n = [ ( high[ 1 ] - low[ 1 ] ) / l, - ( high[ 0 ] - low[ 0 ] ) / l ], s = n[ 0 ] * ( low[ 0 ] - 12 ) + n[ 1 ] * ( low[ 1 ] ) < 0 ? - 1 : 1, off = ( [ x, z ], d ) => [ x + n[ 0 ] * s * d, z + n[ 1 ] * s * d ]; return { ring: [ off( low, - 1.5 ), off( high, - 1.5 ), off( high, 0.3 ), off( low, 0.3 ) ], top: [ off( high, - 1.5 ), off( high, - 1.5 ), off( high, 0.3 ), off( high, 0.3 ) ], y: [ 187.4, 212 ], ...glass }; };
export default {
	id: 'times-square-tower', at: [ 40.75543, - 73.986915 ], heading: 13.4, pieces: [
		{ ring: foot, y: [ 0, 187.4 ], ...glass },
		{ ring: plan, y: [ 187.4, 221 ], ...metal },
		slant( plan[ 0 ], plan[ 4 ] ), slant( plan[ 0 ], plan[ 1 ] ), slant( plan[ 3 ], plan[ 4 ] ), slant( plan[ 3 ], plan[ 1 ] ),
		{ ring: shrink( plan, 0.55 ), y: [ 221, 223 ], ...metal, wall: '#7c8285' },
	],
};
