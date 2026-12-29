// The highway's exit signs, drawn (exits-plan.js says where and what): a steel post on the verge, an arm out over the near lanes and
// a green or blue board on it. A square's boards are one picture, painted once, and one draw; its steel another.
import { BoxGeometry, CanvasTexture, CylinderGeometry, Float32BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NIGHT } from './lighting.js';
import { box, drum, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = TOUCH ? 450 : 900;
// A board (m): how wide and tall, and how high its foot is over the road.
export const BOARD = { wide: 5.4, tall: 2.7, foot: 5.2 };
const SLOT = TOUCH ? 256 : 384, COLUMNS = 4;
const STEEL = 0x9aa0a4, BACK = 0x70777b;

/** Which colour the boards are, and what's written by the exit's number, by where it is. */
export function signStyle( [ lat, lon ] ) {

	const within = ( south, north, west, east ) => lat > south && lat < north && lon > west && lon < east;
	const america = lon < - 30, britain = within( 49.8, 61, - 11, 1.78 );
	const green = america || within( - 48, - 10, 112, 180 ) || within( 18, 46, 73, 146 ) || within( 36.6, 46.4, 7.6, 18.5 ) || within( 45.9, 47.65, 6.1, 9.6 ) || within( 55.3, 69, 11, 31.6 );
	const english = within( 24, 72, - 170, - 52 ) || within( - 48, - 10, 112, 180 );
	return { colour: green ? '#0d6b45' : '#14569e', word: english ? 'EXIT ' : britain ? 'J' : '' };

}

function paintBoard( g, x, y, wide, { colour, word }, hand, ref, names, routes ) {

	const tall = wide / 2, u = wide / 384, font = size => `700 ${ size * u }px "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif`;
	g.save();
	g.translate( x, y );
	g.beginPath(); g.rect( 0, 0, wide, tall ); g.clip();
	g.fillStyle = colour; g.fillRect( 0, 0, wide, tall );
	g.strokeStyle = '#f4f4ef'; g.lineWidth = 4 * u; g.strokeRect( 7 * u, 7 * u, wide - 14 * u, tall - 14 * u );
	g.textBaseline = 'middle';
	let top = 18 * u;
	// (The roads it joins, each in its own white box, then the exit's number at the other end.)
	g.textAlign = 'center';
	g.font = font( 30 );
	let left = 18 * u;
	for ( const route of routes ) {

		const w = Math.min( 110 * u, g.measureText( route ).width + 18 * u );
		if ( left + w > wide - ( ref ? 130 : 18 ) * u ) break;
		g.fillStyle = '#f4f4ef'; g.fillRect( left, top, w, 40 * u );
		g.fillStyle = '#111'; g.fillText( route, left + w / 2, top + 22 * u, w - 8 * u );
		left += w + 8 * u;

	}

	if ( ref ) {

		const say = word + ref, w = Math.min( 118 * u, g.measureText( say ).width + 20 * u );
		g.fillStyle = '#f4f4ef'; g.fillRect( wide - 18 * u - w, top, w, 40 * u );
		g.fillStyle = colour; g.fillRect( wide - 18 * u - w + 3 * u, top + 3 * u, w - 6 * u, 34 * u );
		g.fillStyle = '#f4f4ef'; g.fillText( say, wide - 18 * u - w / 2, top + 22 * u, w - 12 * u );

	}

	if ( ref || routes.length ) top += 46 * u;
	// (The places, as big as they'll fit over the arrow.)
	const room = tall - top - 16 * u, each = Math.min( 46 * u, room / Math.max( 1, names.length ) );
	g.fillStyle = '#f4f4ef';
	g.textAlign = 'left';
	g.font = font( Math.min( 40, each / u * 0.86 ) );
	names.forEach( ( name, i ) => g.fillText( name, 22 * u, top + ( room - each * names.length ) / 2 + each * ( i + 0.52 ), wide - 92 * u ) );
	// (Down and out, to the side the exit's on.)
	g.translate( wide - 40 * u, tall - 40 * u );
	if ( hand < 0 ) g.scale( - 1, 1 );
	g.strokeStyle = '#f4f4ef'; g.lineWidth = 9 * u; g.lineCap = 'round'; g.lineJoin = 'round';
	g.beginPath(); g.moveTo( - 16 * u, - 16 * u ); g.lineTo( 14 * u, 14 * u ); g.moveTo( - 8 * u, 16 * u ); g.lineTo( 16 * u, 16 * u ); g.lineTo( 16 * u, - 8 * u ); g.stroke();
	g.restore();

}

/** @param exits exits-plan.js's; at( e, n ) the ground's height; origin [ lat, lon ]; hand as planned */
export function buildExitSigns( exits, at, { origin, hand = 1 } ) {

	const group = new Group(), solid = new Group();
	group.name = 'exit signs'; solid.name = 'exit signs to run into';
	const style = signStyle( origin ), rows = Math.ceil( exits.length / COLUMNS ), canvas = document.createElement( 'canvas' );
	canvas.width = SLOT * COLUMNS; canvas.height = SLOT / 2 * rows;
	const g = canvas.getContext( '2d' ), steel = [], points = [], uvs = [], index = [], middle = [ 0, 0 ];
	const hard = new MeshBasicMaterial();
	exits.forEach( ( [ e10, n10, turn, foot, reach10, ref, names, routes ], i ) => {

		const e = e10 / 10, n = n10 / 10, heading = turn / 100, reach = reach10 / 10, ground = foot === null ? at( e, n ) : foot / 10;
		const dx = Math.sin( heading ), dn = Math.cos( heading );
		// (`in` is from the post toward the road: the driver's left where they drive on the right.)
		const inE = - dn * hand, inN = dx * hand;
		const spot = ( along, up, ahead = 0 ) => [ - ( e + inE * along + dx * ahead ), ground + up, n + inN * along + dn * ahead ];
		const centre = Math.max( reach - 0.2, BOARD.wide / 2 + 0.35 ), top = BOARD.foot + BOARD.tall, long = centre + BOARD.wide / 2 - 0.2;
		// The post, the two tubes of the arm and the struts between them, all behind the board.
		const post = drum( 0.2, top + 0.3, STEEL, 0, 0, 0, 10 );
		post.translate( - e, ground - 0.1, n );
		steel.push( post, drum( 0.34, 0.25, 0x8c8a84, 0, 0, 0, 10 ).translate( - e, ground, n ) );
		for ( const up of [ BOARD.foot + 0.35, top - 0.35 ] ) steel.push( box( long, 0.14, 0.14, STEEL, 0, - 0.07, 0 ).rotateY( Math.atan2( inN, inE ) ).translate( ...spot( long / 2, up, 0.22 ) ) );
		for ( let k = 1.2; k < long; k += 1.2 ) steel.push( box( 0.07, BOARD.tall - 0.7, 0.07, STEEL, 0, 0, 0 ).translate( ...spot( k, BOARD.foot + 0.35, 0.22 ) ) );
		steel.push( box( BOARD.wide, BOARD.tall, 0.06, BACK, 0, 0, 0 ).rotateY( Math.atan2( inN, inE ) ).translate( ...spot( centre, BOARD.foot, 0.07 ) ) );
		// The board's face, to the traffic coming: its left edge to the driver's left.
		const x = i % COLUMNS * SLOT, y = Math.floor( i / COLUMNS ) * SLOT / 2;
		paintBoard( g, x, y, SLOT, style, hand, ref, names, routes );
		const first = points.length / 3, lefty = centre + hand * BOARD.wide / 2, righty = centre - hand * BOARD.wide / 2;
		const u0 = x / canvas.width, u1 = ( x + SLOT ) / canvas.width, v1 = 1 - y / canvas.height, v0 = 1 - ( y + SLOT / 2 ) / canvas.height;
		for ( const [ along, up, u, v ] of [ [ lefty, BOARD.foot, u0, v0 ], [ righty, BOARD.foot, u1, v0 ], [ righty, top, u1, v1 ], [ lefty, top, u0, v1 ] ] ) points.push( ...spot( along, up, 0.02 ) ), uvs.push( u, v );
		index.push( first, first + 1, first + 2, first, first + 2, first + 3 );
		const stop = new Mesh( new CylinderGeometry( 0.24, 0.24, BOARD.foot, 8 ).translate( - e, ground + BOARD.foot / 2, n ), hard );
		stop.name = 'exit-post'; stop.visible = false;
		solid.add( stop );
		middle[ 0 ] += - e / exits.length; middle[ 1 ] += n / exits.length;

	} );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	const face = new BufferGeometry();
	face.setAttribute( 'position', new Float32BufferAttribute( points, 3 ) );
	face.setAttribute( 'uv', new Float32BufferAttribute( uvs, 2 ) );
	face.setIndex( index );
	face.computeVertexNormals();
	// (They throw a car's lights back.)
	const paint = new MeshLambertMaterial( { map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0 } );
	paint.name = 'exit-signs';
	const boards = new Mesh( face, paint );
	const iron = new Mesh( mergeGeometries( steel ), new MeshLambertMaterial( { vertexColors: true } ) );
	iron.castShadow = iron.receiveShadow = true;
	group.add( boards, iron );
	const reach = Math.max( ...exits.map( ( [ e, n ] ) => Math.hypot( - e / 10 - middle[ 0 ], n / 10 - middle[ 1 ] ) ) );
	return {
		group, solid, count: exits.length,
		update( camera ) {

			paint.emissiveIntensity = NIGHT.value * 0.45;
			boards.visible = iron.visible = Math.hypot( middle[ 0 ] - camera.x, middle[ 1 ] - camera.z ) < FAR + reach;

		},
	};

}
