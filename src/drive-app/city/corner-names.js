import { BoxGeometry, CanvasTexture, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { NIGHT } from './lighting.js';
import { sendParts } from './part-send.js';
import { GROWS, PERCHES, crossingOf, nameWriter } from './corner-rules.js';

// The streets' own names on the signs at the corners (kerb-kit.js's posts) and, everywhere, on a big board on top of
// each traffic light: the name of the street you're coming to. (New York's corners, and the plates on the walls of
// London and the like, are new-york-kerb.js's.) Which names, and where on a light: corner-rules.js.
//
// A light's board is drawn bigger the further off it is, so it can be read from the car before the junction.
//
// A board is one copy of a flat box, all of a square's in one draw. The names are drawn into one small sheet that
// every square shares, only those near the camera, each sent to the graphics card by itself (part-send.js).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How far (m) a corner's names are drawn, and an arm's; how many boards a square shows at once.
const CORNER = TOUCH ? 55 : 90, ARM = TOUCH ? 110 : 180, MOST = TOUCH ? 48 : 110;
// The sheet: a name's place in it (px), and how many there are.
const WIDE = TOUCH ? 256 : 384, TALL = WIDE / 8, COLUMNS = 2, SLOTS = TOUCH ? 40 : 64;
// The boards (m): a post's blades stand 2.84 and 3.1 m up (kerb-kit.js), a light has its own on top (PERCHES).
const BLADE = { wide: 1.1, tall: 0.24, thick: 0.045 }, BOARD = { tall: 0.46, thick: 0.05, least: 1.3, most: 2.5 };
// (m between lights that would say the same name over each other, from as far as it's read.)
const TWICE = 16;
export const GREEN = 0x14603a, BLUE = 0x23508c;

let sheet = null;
function sheetOf() {

	if ( sheet ) return sheet;
	const canvas = document.createElement( 'canvas' );
	canvas.width = WIDE * COLUMNS;
	canvas.height = TALL * SLOTS / COLUMNS;
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#000';
	g.fillRect( 0, 0, canvas.width, canvas.height );
	g.font = `700 ${ TALL * 0.72 }px "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif`;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return sheet = { g, texture, held: new Map(), free: Array.from( { length: SLOTS }, ( _, i ) => i ), parts: [] };

}

// A name's place in the sheet, drawn there if it's new: { slot, wide (px) }, or null while there's no room.
function slotOf( name, now ) {

	const it = sheetOf();
	let found = it.held.get( name );
	if ( ! found ) {

		// (One nobody has shown for two seconds makes way.)
		if ( ! it.free.length ) for ( const [ old, { slot, seen } ] of it.held ) if ( now - seen > 2000 ) { it.held.delete( old ); it.free.push( slot ); break; }
		if ( ! it.free.length ) return null;
		const slot = it.free.pop(), x = slot % COLUMNS * WIDE, y = Math.floor( slot / COLUMNS ) * TALL, { g } = it;
		g.fillStyle = '#000';
		g.fillRect( x, y, WIDE, TALL );
		g.fillStyle = '#fff';
		const wide = Math.min( WIDE - 12, g.measureText( name ).width * 0.9 );
		g.fillText( name, x + WIDE / 2, y + TALL * 0.53, wide );
		it.parts.push( [ x, y, WIDE, TALL ] );
		it.held.set( name, found = { slot, wide } );

	}

	found.seen = now;
	return found;

}

let paint = null;
function paintOf() {

	if ( paint ) return paint;
	paint = new MeshLambertMaterial( { color: 0xffffff } );
	paint.name = 'street-names';
	paint.onBeforeCompile = shader => {

		shader.uniforms.nameSheet = { value: sheetOf().texture };
		shader.uniforms.nameDark = NIGHT;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 bit;\nattribute float side;\nvarying vec2 vName;\nvarying float vFace;' )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
				vName = bit.xy + uv * bit.zw;
				vFace = abs( normal.z );
				// (side: which end stays by the post as a light's board grows; 0 for a corner's, which doesn't.)
				if ( side != 0.0 ) {
					vec3 foot = vec3( - 0.5 * side, - 0.5, 0.0 );
					float far = distance( cameraPosition, ( modelMatrix * instanceMatrix * vec4( foot, 1.0 ) ).xyz );
					transformed.xy = foot.xy + ( transformed.xy - foot.xy ) * clamp( far / ${ GROWS.near.toFixed( 1 ) }, 1.0, ${ GROWS.most.toFixed( 1 ) } );
				}` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec2 vName;\nvarying float vFace;\nuniform sampler2D nameSheet;\nuniform float nameDark;' )
			.replace( '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9 ), texture2D( nameSheet, vName ).r * step( 0.5, vFace ) );' )
			// (They throw a car's lights back.)
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * nameDark * 0.4;' );

	};
	paint.customProgramCacheKey = () => 'street-names';
	return paint;

}

/**
 * @param city the city's file; its names are its own (place.js, make-street-names.py)
 * @param posts [ { e, n, y (its foot), heading, own, cross (the names along it and across it), hex } ]: the corners' signs
 * @param signals props.js's, for the boards on top of them ([] for none)
 * @param perch which of PERCHES this city's lights are; hex the boards' colour
 * @param written( road ) a road's name as the lights' boards have it
 * @param isDown( e, n ) whether a corner's sign has been knocked over
 */
export function buildCornerNames( city, { posts, signals = [], perch = 'arm', hex: painted = GREEN, written = nameWriter( city ), isDown = () => false } ) {

	const boards = [], turn = new Matrix4(), m = new Matrix4();
	const add = ( name, matrix, x, y, z, reach, rest ) => boards.push( { id: boards.length, name, matrix, x, y, z, reach, ...rest } );
	for ( const { e, n, y, heading, own, cross, hex } of posts ) for ( const [ name, up, way ] of [ [ cross, 2.96, 0 ], [ own, 3.22, Math.PI / 2 ] ] ) if ( name ) {

		// (The scene's x is west: a heading from north, clockwise, turns the other way.)
		const matrix = new Matrix4().makeRotationY( way - heading ).setPosition( - e, y + up, n );
		add( name, matrix, - e, y + up, n, CORNER, { hex, wide: BLADE.wide, tall: BLADE.tall, thick: BLADE.thick, down: () => isDown( e, n ) } );

	}

	const [ edge, foot ] = PERCHES[ perch ], said = new Map();
	for ( const { matrix, mesh, i, approach, left } of signals ) {

		const name = approach ? crossingOf( approach, written ) : '';
		if ( ! name ) continue;
		const at = new Matrix4().makeTranslation( left ? - edge : edge, foot, 0 ).premultiply( matrix ), { elements: o } = at;
		// (Two lights close together over one street, an avenue's halves or its two ways: the name's on one, not twice over each other. It reads from both sides.)
		const facing = said.get( name ) ?? said.set( name, [] ).get( name );
		if ( facing.some( ( [ p, by ] ) => by !== approach && Math.hypot( p[ 12 ] - o[ 12 ], p[ 14 ] - o[ 14 ] ) < TWICE && Math.abs( p[ 0 ] * o[ 0 ] + p[ 2 ] * o[ 2 ] ) > 0.8 ) ) continue;
		facing.push( [ o, approach ] );
		// (Knocked down, its copy's scaled to nothing: impacts.js.)
		add( name, at, o[ 12 ], o[ 13 ], o[ 14 ], ARM, { hex: painted, side: left ? - 1 : 1, wide: 0, tall: BOARD.tall, thick: BOARD.thick, down: () => { const now = mesh.instanceMatrix.array; return ! now[ i * 16 ] && ! now[ i * 16 + 2 ]; } } );

	}

	if ( ! boards.length ) return null;
	const most = Math.min( MOST, boards.length ), geometry = new BoxGeometry( 1, 1, 1 ), bits = new InstancedBufferAttribute( new Float32Array( most * 4 ), 4 ), sides = new InstancedBufferAttribute( new Float32Array( most ), 1 );
	geometry.setAttribute( 'bit', bits );
	geometry.setAttribute( 'side', sides );
	const mesh = new InstancedMesh( geometry, paintOf(), most ), colour = new Color();
	mesh.name = 'street-names';
	mesh.frustumCulled = false;
	mesh.receiveShadow = true;
	mesh.count = 0;
	mesh.visible = false;
	mesh.setColorAt( 0, colour );
	let last = - Infinity, shown = '';

	return {
		mesh, count: boards.length,
		update( camera, now = performance.now() ) {

			if ( now - last < 400 ) return;
			last = now;
			const near = [];
			for ( const board of boards ) {

				const d = Math.hypot( board.x - camera.x, board.y - camera.y, board.z - camera.z ) / board.reach;
				if ( d < 1 && ! board.down() ) near.push( [ d, board ] );

			}

			near.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
			near.length = Math.min( near.length, most );
			let count = 0, key = '';
			const list = [];
			for ( const [ , board ] of near ) {

				const slot = slotOf( board.name, now );
				if ( slot ) list.push( [ board, slot ] ), key += `${ board.id }:${ slot.slot } `;

			}

			if ( sheet?.parts.length ) sendParts( sheet.texture, sheet.parts.splice( 0 ) );
			if ( key === shown ) return;
			shown = key;
			for ( const [ board, { slot, wide: px } ] of list ) {

				// A light's board is as long as its name; a post's is always the one length, a long name squeezed on to it.
				const wide = board.wide || Math.min( BOARD.most, Math.max( BOARD.least, ( px + TALL * 0.6 ) / TALL * board.tall ) );
				const across = Math.min( WIDE, Math.max( wide / board.tall * TALL, px + TALL * 0.3 ) ), x = slot % COLUMNS * WIDE + ( WIDE - across ) / 2, y = Math.floor( slot / COLUMNS ) * TALL;
				bits.setXYZW( count, x / ( WIDE * COLUMNS ), 1 - ( y + TALL ) / ( TALL * SLOTS / COLUMNS ), across / ( WIDE * COLUMNS ), COLUMNS / SLOTS );
				mesh.setMatrixAt( count, m.multiplyMatrices( board.matrix, turn.makeScale( wide, board.tall, board.thick ).setPosition( ( board.side ?? 0 ) * wide / 2, board.side ? board.tall / 2 : 0, 0 ) ) );
				sides.setX( count, board.side ?? 0 );
				mesh.setColorAt( count ++, colour.setHex( board.hex ) );

			}

			mesh.count = count;
			mesh.visible = count > 0;
			bits.needsUpdate = sides.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;

		},
	};

}
