import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The city's streetcars and passenger trains, made here: a body lofted along its length (its nose
// drawn in and laid back), a band of windows with pillars and doors, bogies, and what's on the roof.
// Coloured on their points, as the street models are (models.js): pure white takes the line's own
// colour. Each stands with its rails on y = 0, its middle over the origin and its front along +z.

const GLASS = 0x1a2329, DARK = 0x24272a, ROOF = 0xb9bec1, STEEL = 0x8f969b, PAINT = 0xffffff, TRIM = 0xe9ebe8, DOOR = 0x3a4349;

export const coloured = ( geometry, hex ) => {

	const g = geometry.index ? geometry.toNonIndexed() : geometry, count = g.attributes.position.count, c = new Color( hex );
	const color = new Uint8Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) color.set( [ Math.round( c.r * 255 ), Math.round( c.g * 255 ), Math.round( c.b * 255 ) ], i * 3 );
	const out = new BufferGeometry();
	out.setAttribute( 'position', g.attributes.position );
	out.setAttribute( 'normal', g.attributes.normal );
	out.setAttribute( 'color', new BufferAttribute( color, 3, true ) );
	return out;

};

export const box = ( w, h, l, hex, x, y, z ) => coloured( new BoxGeometry( w, h, l ).translate( x, y + h / 2, z ), hex );

/**
 * One car's body.
 * @param noseFront, noseBack how long its nose is at each end (m), 0 for an end joined to the next car
 * @param doors where its doors are, along it (m), each side
 */
export function body( { length, width, height, floor, belt, sill, noseFront = 0, noseBack = 0, doors = [], pane = 1.7, trim = TRIM, roof = ROOF } ) {

	const half = length / 2, w = width / 2;
	// The outline, from the bottom of one side over the roof: [ out, up ], and what's between each
	// and the next.
	const side = [ [ w * 0.93, floor ], [ w, floor + 0.35 ], [ w, belt ], [ w, belt + 0.16 ], [ w * 0.965, sill ], [ w * 0.86, height - 0.22 ], [ w * 0.62, height ] ];
	const outline = [ ...side, ...side.map( ( [ x, y ] ) => [ - x, y ] ).reverse() ];
	const zones = [ 'skirt', 'panel', 'stripe', 'windows', 'eaves', 'roof', 'roof', 'roof', 'eaves', 'windows', 'stripe', 'panel', 'skirt' ];
	// Where its windows, pillars and doors start along it.
	const cuts = new Set( [ - half + noseBack, half - noseFront ] );
	for ( const d of doors ) cuts.add( d - 0.65 ).add( d + 0.65 );
	const stops = [ ...cuts ].sort( ( a, b ) => a - b ), rings = [];
	for ( let i = 0; i < stops.length - 1; i ++ ) {

		const a = stops[ i ], b = stops[ i + 1 ], door = doors.some( d => Math.abs( d - ( a + b ) / 2 ) < 0.1 );
		if ( door ) { rings.push( [ a, 'door' ] ); continue; }
		const count = Math.max( 1, Math.round( ( b - a ) / pane ) ), each = ( b - a ) / count;
		for ( let k = 0; k < count; k ++ ) rings.push( [ a + each * k, 'pillar' ], [ a + each * k + 0.11, 'pane' ], [ a + each * ( k + 1 ) - 0.11, 'pillar' ] );

	}

	// (A nose: drawn in towards its end, the windscreen laid back.)
	const nose = ( z0, long, sign ) => [ 0.35, 0.7, 0.9, 1 ].map( t => ( { z: z0 + sign * long * t, t, sign, long } ) );
	const all = [
		...( noseBack ? nose( - half + noseBack, noseBack, - 1 ).reverse().map( n => ( { ...n, what: 'cab' } ) ) : [] ),
		...rings.map( ( [ z, what ] ) => ( { z, what, t: 0, sign: 1, long: 0 } ) ),
		{ z: half - noseFront, what: 'cab', t: 0, sign: 1, long: 0 },
		...( noseFront ? nose( half - noseFront, noseFront, 1 ).map( n => ( { ...n, what: 'cab' } ) ) : [] ),
	];
	const ring = ( { z, t, sign, long } ) => outline.map( ( [ x, y ] ) => {

		const up = Math.max( 0, ( y - belt ) / ( height - belt ) );
		return [ x * ( 1 - 0.34 * t * t ), y - 0.16 * t * t * up, z - sign * long * t * 0.42 * up ];

	} );
	const position = [], color = [], c = new Color();
	const face = ( corners, hex ) => {

		c.setHex( hex );
		for ( const k of [ 0, 1, 2, 0, 2, 3 ] ) { position.push( ...corners[ k ] ); color.push( Math.round( c.r * 255 ), Math.round( c.g * 255 ), Math.round( c.b * 255 ) ); }

	};

	for ( let i = 0; i < all.length - 1; i ++ ) {

		const a = ring( all[ i ] ), b = ring( all[ i + 1 ] ), { what } = all[ i ];
		for ( let k = 0; k < zones.length; k ++ ) {

			const zone = zones[ k ];
			const hex = zone === 'skirt' ? DARK : zone === 'roof' ? roof : zone === 'eaves' ? trim : zone === 'windows' ? ( what === 'pillar' ? DARK : GLASS ) : zone === 'stripe' ? ( what === 'door' ? DOOR : trim ) : what === 'door' ? DOOR : PAINT;
			face( [ a[ k ], a[ k + 1 ], b[ k + 1 ], b[ k ] ], hex );

		}

	}

	// Its ends: the windscreen over the paint, or the dark of the way through to the next car.
	for ( const [ at, nosed, front ] of [ [ all[ all.length - 1 ], noseFront, true ], [ all[ 0 ], noseBack, false ] ] ) {

		const r = ring( at ), rows = side.length;
		for ( let k = 0; k < rows - 1; k ++ ) {

			const l = outline.length - 1 - k, corners = [ r[ k ], r[ k + 1 ], r[ l - 1 ], r[ l ] ];
			face( front ? corners : corners.reverse(), ! nosed ? DARK : k === 0 ? DARK : k < 2 ? PAINT : k === 2 ? trim : k === 3 ? GLASS : trim );

		}

	}

	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	g.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
	g.computeVertexNormals();
	return g;

}

export const bogie = ( z, gauge, hex = DARK ) => [
	box( gauge + 0.35, 0.34, 2.3, hex, 0, 0.32, z ),
	...[ - 0.85, 0.85 ].flatMap( dz => [ - 1, 1 ].map( s => coloured( new CylinderGeometry( 0.36, 0.36, 0.12, 12 ).rotateZ( Math.PI / 2 ).translate( s * gauge / 2, 0.36, z + dz ), STEEL ) ) ),
];

// (Its lamps: white in front; the red ones are at the other end's.)
const lamps = ( z, y, x, hex ) => [ - 1, 1 ].map( s => box( 0.26, 0.14, 0.1, hex, s * x, y, z ) );

export function railcars() {

	const tram = { width: 2.5, height: 3.35, floor: 0.32, belt: 1.35, sill: 2.65 };
	const train = { width: 2.85, height: 3.95, floor: 0.75, belt: 1.95, sill: 2.95 };
	// (An American subway's: a flat end, three or four doors a side, no wires over it.)
	const el = { width: 2.85, height: 3.7, floor: 0.85, belt: 1.75, sill: 2.75 };
	const gather = ( length, width, height, parts ) => ( { geometry: mergeGeometries( parts ), length, width, height } );
	const pantograph = ( y, z ) => [
		box( 1.2, 0.1, 0.9, STEEL, 0, y, z ), coloured( new BoxGeometry( 0.05, 1.05, 0.05 ).rotateX( 0.62 ).translate( 0, y + 0.47, z + 0.05 ), DARK ),
		coloured( new BoxGeometry( 0.05, 1.05, 0.05 ).rotateX( - 0.62 ).translate( 0, y + 1.32, z + 0.05 ), DARK ), box( 1.5, 0.05, 0.1, DARK, 0, y + 1.75, z - 0.255 ),
	];
	return {
		tramend: gather( 9.4, tram.width, tram.height, [
			body( { ...tram, length: 9.4, noseFront: 1.7, doors: [ 1.4, - 3 ] } ), ...bogie( - 1, 1.435 ), ...lamps( 4.62, 0.95, 0.62, 0xfff6da ),
			box( 1.5, 0.3, 2.6, TRIM, 0, 3.3, - 1 ), box( 1.3, 0.2, 0.04, 0xffb020, 0, 2.68, 3.98 ),
		] ),
		trammiddle: gather( 7.4, tram.width, tram.height, [
			body( { ...tram, length: 7.4, doors: [ 0 ] } ), box( 1.6, 0.34, 3, TRIM, 0, 3.3, - 1.6 ), ...pantograph( 3.32, 1.6 ), box( 1.7, 0.3, 3.4, DARK, 0, 0.12, 0 ),
		] ),
		trainend: gather( 21, train.width, train.height, [
			body( { ...train, length: 21, noseFront: 2.4, doors: [ 4.6, - 5.2 ], pane: 2 } ), ...bogie( 6.6, 1.435 ), ...bogie( - 7.2, 1.435 ), ...lamps( 10.38, 1.35, 0.7, 0xfff6da ),
			box( 1.7, 0.34, 3.4, TRIM, 0, 3.9, - 3 ), box( 1.7, 0.3, 2.4, TRIM, 0, 3.9, 2.6 ), box( 2.2, 0.5, 7, DARK, 0, 0.35, - 0.4 ),
		] ),
		trainmiddle: gather( 20, train.width, train.height, [
			body( { ...train, length: 20, doors: [ 5, - 5 ], pane: 2 } ), ...bogie( 7, 1.435 ), ...bogie( - 7, 1.435 ),
			box( 1.7, 0.34, 3.4, TRIM, 0, 3.9, - 5 ), ...pantograph( 3.92, 3.4 ), box( 2.2, 0.5, 7, DARK, 0, 0.35, 0 ),
		] ),
		subwayend: gather( 18.3, el.width, el.height, [
			body( { ...el, length: 18.3, noseFront: 0.3, doors: [ 5.4, 0, - 5.4 ], pane: 1.9 } ), ...bogie( 6.2, 1.435 ), ...bogie( - 6.2, 1.435 ), ...lamps( 9.14, 1.15, 0.85, 0xfff6da ),
			box( 0.9, 0.42, 0.06, 0x16171a, 0, 2.95, 9.15 ), box( 1.9, 0.22, 4.6, ROOF, 0, 3.66, 3 ), box( 1.9, 0.22, 4.6, ROOF, 0, 3.66, - 4 ), box( 2.2, 0.5, 6, DARK, 0, 0.35, 0 ),
		] ),
		subwaycar: gather( 18.3, el.width, el.height, [
			body( { ...el, length: 18.3, doors: [ 5.4, 0, - 5.4 ], pane: 1.9 } ), ...bogie( 6.2, 1.435 ), ...bogie( - 6.2, 1.435 ),
			box( 1.9, 0.22, 4.6, ROOF, 0, 3.66, 4 ), box( 1.9, 0.22, 4.6, ROOF, 0, 3.66, - 4 ), box( 2.2, 0.5, 6, DARK, 0, 0.35, 0 ),
		] ),
	};

}
