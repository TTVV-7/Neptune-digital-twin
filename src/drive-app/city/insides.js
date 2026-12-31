import { Box3, BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MathUtils, MeshBasicMaterial, Quaternion, Raycaster, ShapeUtils, Vector2, Vector3 } from 'three';
import { blocks } from '../../walk.js';
import { breakable, placesBehind } from './holes.js';
import { felled } from './impacts.js';
import { shapeOf, STRETCHED } from './inside-kit.js';
import { DECK, inDoorway, insideRing, KINDS, kindOf, MOST, planInside, storeyAt } from './inside-plan.js';
import { NIGHT } from './lighting.js';
import { startSmash, smashWith } from './smash.js';

// The insides of buildings the wrecking ram goes into: a floor, a ceiling with its lamps on, plastered walls with
// the windows in them, rooms, and what stands in them (inside-plan.js, inside-kit.js), all of it to be driven
// through. A building has none until the car's nearly at it: it's made then, a few milliseconds a frame, and let
// go of once it's far behind, so there's never more than a few of them.
//
// Over the ground floor each storey's one of its own, made when that's the one that's broken into. Its floor
// holds a car up (under()); on the ground floor the ground does, as ever. The walls and the furniture only hold
// somebody on foot (shells(), near()): a car goes through the lot. It's lit by its own lamps, day or
// night, with the light painted in, so it costs the graphics card next to nothing.

// How many are kept, and how far off (m) one's let go of.
const KEPT = { small: 3, large: 6 }, GONE = 220;
// How far ahead a building's looked for: this many seconds, and at least this many metres.
const SOON = 1.3, NEAR = 10;
// How near (m) a hole's come back to for what's behind it to be there again.
const BACK = 70;
// A street that comes no further (m) than this into a building only runs along it, its outline a little out.
const EDGE = 3;
// Work a frame (ms).
const SLICE = 3;
// How far in from the outer wall its plaster is, how far the floor is over the ground, and how thick the floor above is (m).
const IN = 0.16, LIFT = 0.06, SLAB = 0.6;
// What a wall or a floor's drawn as.
const STUFF = { planks: 1, tiles: 2, carpet: 3, concrete: 4, panels: 5, plaster: 6, wall: 7, house: 8, office: 9, slab: 10 };
const FLOORS = { planks: 0xa87b4f, tiles: 0xcfd0cb, carpet: 0x7f8a94, concrete: 0x9b9a95 };

// What a floor's laid over, where it's over the ground.
const WALKS = /^(sidewalks|paths|lots)$/, DOWN = new Vector3( 0, - 1, 0 );

const LIGHT = { value: 1 }, LAMPS = new Color( 0xfff4e4 );

function makeShell() {

	const material = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } );
	material.name = 'inside-shell';
	material.onBeforeCompile = shader => {

		shader.uniforms.insideLight = LIGHT;
		shader.uniforms.insideNight = NIGHT;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 stuff;\nvarying vec4 vStuff;' )
			// (Floors are never broken through, only what's over them.)
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvStuff = stuff;\nif ( stuff.z < 4.5 ) vBrokenAt.y += 1000.0;' );
		// (stuff: across and up, or along the building's own ways, in m; what it is; the ceiling's height over the floor.)
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec4 vStuff;
uniform float insideLight, insideNight;
float insideRoll( vec2 p ) { return fract( sin( dot( floor( p ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
// 1 on a line at every whole number, so wide, gone where it's too fine to be drawn.
float insideLine( float x, float wide ) { float w = fwidth( x ); return ( 1.0 - smoothstep( wide, wide + w, abs( fract( x + 0.5 ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.2, 0.6, w ) ); }
float insideBox( vec2 p, vec2 a, vec2 b ) { vec2 w = fwidth( p ) + 1e-4, on = smoothstep( a - w, a + w, p ) * ( 1.0 - smoothstep( b - w, b + w, p ) ); return on.x * on.y; }` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	vec2 at = vStuff.xy;
	float kind = floor( vStuff.z + 0.5 ), tall = vStuff.w, lamp = 0.0;
	vec3 base = diffuseColor.rgb;
	if ( kind < 1.5 ) {
		float row = floor( at.y / 0.18 ), shift = insideRoll( vec2( row, 3.0 ) ) * 1.7;
		base *= 0.82 + 0.3 * insideRoll( vec2( floor( ( at.x + shift ) / 1.7 ), row ) );
		base *= 1.0 - 0.4 * max( insideLine( at.y / 0.18, 0.03 ), insideLine( ( at.x + shift ) / 1.7, 0.004 ) );
	} else if ( kind < 2.5 ) {
		base *= 0.93 + 0.1 * insideRoll( at / 0.6 );
		base *= 1.0 - 0.3 * max( insideLine( at.x / 0.6, 0.012 ), insideLine( at.y / 0.6, 0.012 ) );
	} else if ( kind < 3.5 ) {
		base *= 0.9 + 0.14 * insideRoll( at / 0.5 ) + 0.1 * ( insideRoll( at / 0.03 ) - 0.5 ) * ( 1.0 - smoothstep( 0.01, 0.05, fwidth( at.x ) ) );
	} else if ( kind < 4.5 ) {
		base *= 0.92 + 0.08 * sin( at.x * 0.7 + sin( at.y * 0.9 ) * 2.0 );
		base *= 1.0 - 0.25 * max( insideLine( at.x / 5.0, 0.002 ), insideLine( at.y / 5.0, 0.002 ) );
	} else if ( kind < 5.5 ) {
		// Panels in a grid, a long lamp in some.
		base *= 1.0 - 0.22 * max( insideLine( at.x / 0.6, 0.02 ), insideLine( at.y / 0.6, 0.02 ) );
		vec2 cell = mod( at, vec2( 3.6, 3.0 ) );
		lamp = insideBox( cell, vec2( 0.03 ), vec2( 1.17, 0.57 ) );
		base *= 0.86 + 0.3 * exp( - 0.8 * length( cell - vec2( 0.6, 0.3 ) ) );
	} else if ( kind < 6.5 ) {
		float off = length( mod( at, vec2( 2.6 ) ) - 1.3 );
		lamp = 1.0 - smoothstep( 0.14, 0.14 + fwidth( at.x ) + 0.01, off );
		base *= 0.86 + 0.25 * exp( - 1.5 * off );
	} else if ( kind < 9.5 ) {
		// The outer wall from inside: a skirting board, darker into its corners, and its windows.
		base *= 0.8 + 0.2 * smoothstep( 0.0, 1.0, at.y ) - 0.12 * smoothstep( tall - 0.7, tall, at.y );
		base = mix( base, vec3( 0.75, 0.73, 0.68 ), 0.8 * insideBox( vec2( 0.5, at.y ), vec2( 0.0, - 9.0 ), vec2( 1.0, 0.12 ) ) );
		if ( kind > 7.5 ) {
			float wide = kind > 8.5 ? 1.42 : 0.72, low = kind > 8.5 ? 0.75 : 0.95, high = min( tall - 0.35, kind > 8.5 ? 3.1 : 2.4 );
			vec2 p = vec2( mod( at.x, 3.0 ) - 1.5, at.y );
			base = mix( base, vec3( 0.86 ), insideBox( p, vec2( - wide - 0.08, low - 0.1 ), vec2( wide + 0.08, high + 0.08 ) ) );
			float pane = insideBox( p, vec2( - wide, low ), vec2( wide, high ) ) * ( 1.0 - insideBox( p, vec2( - 0.03, 0.0 ), vec2( 0.03, 9.0 ) ) ) * ( kind > 8.5 ? 1.0 : 1.0 - insideBox( p, vec2( - 2.0, 0.6 * high + 0.4 * low - 0.025 ), vec2( 2.0, 0.6 * high + 0.4 * low + 0.025 ) ) );
			// (What's outside: the street's far side, then sky.)
			vec3 day = mix( vec3( 0.42, 0.46, 0.45 ), vec3( 0.78, 0.9, 1.05 ), smoothstep( 1.1, 1.9, at.y + 0.5 * insideRoll( vec2( at.x * 0.7, 2.0 ) ) ) );
			vec3 dark = vec3( 0.02, 0.03, 0.06 ) + vec3( 0.9, 0.6, 0.25 ) * 0.5 * step( 0.86, insideRoll( vec2( at.x * 2.5, at.y * 3.0 ) ) );
			base = mix( base, mix( day, dark, insideNight ), pane );
		}
	} else {
		base *= 0.9 + 0.1 * insideRoll( at * 6.0 );
	}
	diffuseColor.rgb = base * insideLight + vec3( 1.0, 0.95, 0.84 ) * lamp * 1.3;
}` );

	};
	material.customProgramCacheKey = () => 'inside-shell';
	breakable( material );
	return material;

}

let shell = null, thing = null;
function makeThing() {

	const material = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } );
	material.name = 'inside-thing';
	// (A copy for one that's knocked loose, smash.js.)
	material.loose = hex => { const copy = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } ); copy.color.set( hex ).multiplyScalar( LIGHT.value ); return copy; };
	return material;

}

// What of a ring of corners is in a box.
function within( ring, x0, y0, x1, y1 ) {

	for ( const [ axis, edge, sign ] of [ [ 'x', x0, 1 ], [ 'x', x1, - 1 ], [ 'y', y0, 1 ], [ 'y', y1, - 1 ] ] ) {

		const kept = [];
		for ( let i = 0; i < ring.length; i ++ ) {

			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], da = ( a[ axis ] - edge ) * sign, db = ( b[ axis ] - edge ) * sign;
			if ( da >= 0 ) kept.push( a );
			if ( da >= 0 !== db >= 0 ) kept.push( a.clone().lerp( b, da / ( da - db ) ) );

		}

		ring = kept;
		if ( ring.length < 3 ) return null;

	}

	return ring;

}

/** How high its ceiling is: under the floor above, where that leaves room to drive in, or so high that there is. */
export function ceilingOf( f, floor ) {

	const first = f.front ? f.front.base + f.front.first : f.foot + f.storey, most = ( f.eave ?? f.top ) - 0.15;
	return Math.min( most, first - DECK > floor + 2.5 ? first - DECK : Math.max( first, floor + 3.6 ) );

}

/** Whether there's anything to be found in it: not a bridge's pier, a part high up on another, or one over the water. */
export const hasInside = f => ! f.raised && ! f.wet && ! f.leans && ! f.finish && f.style !== 'plain' && f.area > 14 && ( f.eave ?? f.top ) - f.foot > 2.4;

// And over its ground floor.
const hasStoreys = f => ! f.wet && ! f.leans && ! f.finish && ! f.parkade && f.style !== 'plain' && f.area > 14;
// Not in anybody's way on foot.
const SLIGHT = new Set( [ 'in-chair', 'in-officechair', 'in-houseplant', 'in-floorlamp' ] );

/**
 * @param scene, small (a phone)
 * @param of ( east, north ) => { all: the footprints a spot's in, dx, dy: how far their square's own metres are off the city's }, or null
 * @param heightAt ( east, north ) => the ground's height
 * @param colliders () => what's driven on, the sidewalks in it (they're over the ground)
 * @param onStreet ( east, north ) => on a street (one that runs through a building)
 * @param trades ( a footprint, dx, dy ) => whether there are shopfronts along it
 * @param onHit ( name, points ) => void
 * @param ready ( meshes ) => void, has their shaders made before they're needed
 */
export function createInsides( { scene, small = false, of, heightAt, colliders = () => [], onStreet = () => false, trades = () => false, onHit, ready = () => {} } ) {

	const group = new Group(), flung = new Group();
	group.name = 'insides';
	group.add( flung );
	scene.add( group );
	let smash = null, work = null, looked = 0, readied = false;
	const made = new Map();
	shell ??= makeShell();
	thing ??= makeThing();
	smashWith( null, () => { smash = startSmash( flung, heightAt, onHit ); } );

	// One building's, a part at a time.
	function* build( place ) {

		const { f, dx, dy, k } = place;

		// (In the city's metres, whichever square it's of.)
		const p = f.p.map( v => new Vector2( v.x + dx, v.y + dy ) );
		if ( ShapeUtils.area( p ) < 0 ) p.reverse();
		const mine = { ...f, p }, own = new Group(), things = [];
		const inside = { place, f, p, own, things, storey: k, floor: place.floor, ceiling: place.ceiling, box: null, shell: null, solid: null };
		const free = k ? () => true : ( e, n ) => ! onStreet( e, n ) && ( of( e, n )?.all ?? [] ).every( other => other === f || other.raised || smaller( f, other ) < 0 );
		// (One in another's lies a little over it, floor and ceiling.)
		const over = k ? [] : study( f, { dx, dy } ).over, deep = over.filter( other => smaller( f, other ) < 0 ).length;
		// (Over whatever of a sidewalk or a yard runs in under the walls, too.)
		const felt = new Map(), walks = [], down = new Raycaster(), from = new Vector3();
		down.far = 3;
		const floorAt = k ? () => place.floor : ( e, n ) => {

			const key = Math.round( e * 10 ) * 1e7 + Math.round( n * 10 );
			if ( felt.has( key ) ) return felt.get( key );
			const ground = heightAt( e, n );
			down.set( from.set( - e, ground + 2, n ), DOWN );
			const top = walks.length ? down.intersectObjects( walks, false ).find( blocks )?.point.y ?? ground : ground;
			const y = Math.max( ground, top ) + LIFT + deep * 0.015;
			felt.set( key, y );
			return y;

		};
		let e0 = Infinity, n0 = Infinity, e1 = - Infinity, n1 = - Infinity;
		for ( const v of p ) { e0 = Math.min( e0, v.x ); n0 = Math.min( n0, v.y ); e1 = Math.max( e1, v.x ); n1 = Math.max( n1, v.y ); }
		const box = new Box3(), all = new Box3( new Vector3( - e1, - 1e4, n0 ), new Vector3( - e0, 1e4, n1 ) );
		if ( ! k ) for ( const one of colliders() ) one.traverse( o => {

			if ( ! o.isMesh || ! WALKS.test( o.name ) ) return;
			if ( ! o.geometry.boundingBox ) o.geometry.computeBoundingBox();
			if ( box.copy( o.geometry.boundingBox ).applyMatrix4( o.matrixWorld ).intersectsBox( all ) ) walks.push( o );

		} );
		yield;
		inside.box = [ e0, n0, e1, n1 ];
		const ceiling = inside.ceiling = k ? place.ceiling : Math.min( ...[ f, ...over ].map( one => ceilingOf( one, place.floor ) ) ) - deep * 0.03;
		// (The edge of the floor over it: no higher than the next one's floor.)
		const over1 = storeyAt( f, ceiling, ceiling + 0.5 ), slab = Math.min( SLAB, over1 && over1.floor > ceiling ? over1.floor - ceiling : SLAB );
		// (Behind a shopfront there's a shop.)
		const sort = ! k && ! f.house && [ 'home', 'office' ].includes( kindOf( f ) ) && trades( f, dx, dy ) ? 'shop' : null;
		const plan = planInside( mine, { free, most: MOST[ small ? 'small' : 'large' ], storey: k, sort, doors: k ? [] : place.doors } ), how = KINDS[ plan.kind ], [ ax, ay ] = plan.axis;
		inside.kind = plan.kind;
		yield;

		const position = [], colour = [], stuff = [], hue = new Color();
		const point = ( e, y, n, u, v, kind, hex, tall = 0 ) => { position.push( - e, y, n ); hue.setHex( hex ); colour.push( hue.r * 255, hue.g * 255, hue.b * 255 ); stuff.push( u, v, kind, tall ); };
		// Upstairs it's flat, and what holds the car up.
		if ( k ) {

			const flat = [];
			for ( const face of ShapeUtils.triangulateShape( p, [] ) ) for ( const i of face ) { const v = p[ i ]; point( v.x, place.floor, v.y, v.x * ax + v.y * ay, - v.x * ay + v.y * ax, STUFF[ plan.floor ], FLOORS[ plan.floor ] ); flat.push( - v.x, place.floor, v.y ); }
			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( flat ), 3 ) );
			inside.solid = new Mesh( geometry, shell );
			inside.solid.name = 'inside-floor';

		}

		// Downstairs, laid over the ground in squares.
		const step = Math.max( 2.5, Math.sqrt( ( e1 - e0 ) * ( n1 - n0 ) / ( small ? 300 : 700 ) ) );
		// (Cut smaller where a sidewalk's edge crosses one.)
		const lay = ( x, y, size ) => {

			const ring = within( p, x, y, x + size, y + size );
			if ( ! ring ) return;
			const over = ring.map( v => floorAt( v.x, v.y ) - heightAt( v.x, v.y ) ), most = Math.max( ...over ), stepped = most - Math.min( ...over ) > 0.09;
			if ( stepped && size > 0.7 ) {

				for ( const [ i, j ] of [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 1 ] ] ) lay( x + i * size / 2, y + j * size / 2, size / 2 );
				return;

			}

			for ( const face of ShapeUtils.triangulateShape( ring, [] ) ) for ( const i of face ) { const v = ring[ i ]; point( v.x, stepped ? heightAt( v.x, v.y ) + most : floorAt( v.x, v.y ), v.y, v.x * ax + v.y * ay, - v.x * ay + v.y * ax, STUFF[ plan.floor ], FLOORS[ plan.floor ] ); }

		};
		let laid = 0;
		if ( ! k ) for ( let x = e0; x < e1; x += step ) for ( let y = n0; y < n1; y += step ) {

			lay( x, y, step );
			if ( ++ laid % 6 === 0 ) yield;

		}

		// The ceiling.
		for ( const face of ShapeUtils.triangulateShape( p, [] ) ) for ( const i of face ) { const v = p[ i ]; point( v.x, ceiling, v.y, v.x * ax + v.y * ay, - v.x * ay + v.y * ax, STUFF[ how.ceiling ], 0xe9e8e3 ); }
		yield;
		// The outer walls' insides, and the edge of the floor above over them.
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ], long = a.distanceTo( b );
			if ( long < 0.1 ) continue;
			const x = - ( b.y - a.y ) / long * IN, y = ( b.x - a.x ) / long * IN;
			const c = [ a.x + x, a.y + y ], d = [ b.x + x, b.y + y ], fa = floorAt( a.x, a.y ) - 0.3, fb = floorAt( b.x, b.y ) - 0.3, wide = long > 2.2 ? Math.max( 1, Math.round( long / 3 ) ) * 3 : 0;
			const kind = ! how.windows || ! wide ? STUFF.wall : how.windows === 1 ? STUFF.house : STUFF.office;
			const face = ( y0, y1, y2, y3, sort, hex ) => { for ( const [ q, h, u, base ] of [ [ c, y0, 0, fa ], [ d, y1, 1, fb ], [ d, y2, 1, fb ], [ c, y0, 0, fa ], [ d, y2, 1, fb ], [ c, y3, 0, fa ] ] ) point( q[ 0 ], h, q[ 1 ], u * ( wide || long ), h - base - 0.3, sort, hex, ceiling - base - 0.3 ); };
			face( fa, fb, ceiling, ceiling, kind, plan.paint );
			face( ceiling, ceiling, ceiling + slab, ceiling + slab, STUFF.slab, 0x8f8c86 );

		}

		const room = new BufferGeometry();
		room.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		room.setAttribute( 'color', new BufferAttribute( new Uint8Array( colour ), 3, true ) );
		room.setAttribute( 'stuff', new BufferAttribute( new Float32Array( stuff ), 4 ) );
		const walls = new Mesh( room, shell );
		walls.name = 'inside-shell';
		inside.shell = walls;
		own.add( walls );
		yield;

		// What stands in it, a mesh a sort.
		const sorts = new Map(), put = ( name, item ) => sorts.get( name )?.push( item ) ?? sorts.set( name, [ item ] );
		for ( const [ e, n, heading, wide, paint ] of plan.walls ) put( 'panel', { e, n, heading, wide, hex: paint } );
		for ( const [ name, e, n, heading, hex ] of plan.things ) put( name, { e, n, heading, wide: 1, hex } );
		const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3(), euler = new Euler();
		for ( const [ name, list ] of sorts ) {

			const shape = shapeOf( name );
			if ( ! shape.boundingBox ) shape.computeBoundingBox();
			const { min, max } = shape.boundingBox;
			const mesh = new InstancedMesh( shape, thing, list.length ), source = { mesh, geometry: mesh.geometry, material: thing };
			mesh.name = `in-${ name }`;
			for ( const [ i, { e, n, heading, wide, hex } ] of list.entries() ) {

				const y = floorAt( e, n ), tall = STRETCHED.has( name ) ? ceiling - y : Math.min( 1, ( ceiling - y - 0.1 ) / 2.95 );
				mesh.setMatrixAt( i, m.compose( v.set( - e, y, n ), q.setFromEuler( euler.set( 0, - heading, 0 ) ), s.set( wide, tall, 1 ) ) );
				mesh.setColorAt( i, hue.setHex( hex ) );
				things.push( { e, n, y, name: `in-${ name }`, source, i, indoors: true, heading, wide: ( max.x - min.x ) * wide, deep: max.z - min.z, tall: max.y * tall } );

			}

			mesh.computeBoundingSphere();
			own.add( mesh );
			yield;

		}

		for ( const item of things ) smash.add( item );
		group.add( own );
		own.updateMatrixWorld( true );
		return inside;

	}

	function drop( inside ) {

		smash.forget( inside.things );
		inside.own.removeFromParent();
		inside.solid?.geometry.dispose();
		inside.own.traverse( o => { if ( o.isInstancedMesh ) o.dispose(); else if ( o.isMesh ) o.geometry.dispose(); } );
		made.delete( inside.place );

	}

	// What there is to know of a building before it's built: whether a street goes in under it (it's open there
	// already, with walls of its own), and the others standing in the same spot (a tower's outline and its podium's).
	const known = new WeakMap();
	function study( f, { dx, dy } ) {

		if ( known.has( f ) ) return known.get( f );
		const xs = f.p.map( v => v.x ), ys = f.p.map( v => v.y ), x0 = Math.min( ...xs ), y0 = Math.min( ...ys ), w = Math.max( ...xs ) - x0, h = Math.max( ...ys ) - y0;
		const step = Math.max( 2, Math.sqrt( w * h ) / 9 ), over = new Set();
		let on = 0, deep = 0, all = 0;
		for ( let x = x0 + step / 2; x < x0 + w; x += step ) for ( let y = y0 + step / 2; y < y0 + h; y += step ) {

			if ( ! insideRing( f.p, x, y ) ) continue;
			all ++;
			if ( onStreet( x + dx, y + dy ) ) {

				on ++;
				if ( insideRing( f.p, x - EDGE, y ) && insideRing( f.p, x + EDGE, y ) && insideRing( f.p, x, y - EDGE ) && insideRing( f.p, x, y + EDGE ) ) deep ++;

			}

			for ( const other of of( x + dx, y + dy )?.all ?? [] ) if ( other !== f && hasInside( other ) ) over.add( other );

		}

		const facts = { passage: deep > all * 0.06 || on > all * 0.35, over: [ ...over ] };
		known.set( f, facts );
		return facts;

	}

	// Each of a building's floors as it's known by here: { f, dx, dy, k (0 the ground's), floor, ceiling }, the same one each time.
	const places = new WeakMap();
	function placeOf( f, { dx, dy }, y = null ) {

		let all = places.get( f );
		if ( ! all ) {

			let floor = 0;
			for ( const v of f.p ) floor += ( heightAt( v.x + dx, v.y + dy ) + LIFT ) / f.p.length;
			places.set( f, all = new Map( [ [ 0, { f, dx, dy, k: 0, floor, ceiling: ceilingOf( f, floor ) } ] ] ) );

		}

		const ground = all.get( 0 );
		if ( y === null ) return ground;
		const on = storeyAt( f, f.raised ? f.low : ground.ceiling, y );
		if ( on && ! all.has( on.k ) ) all.set( on.k, { f, dx, dy, ...on } );
		return on && all.get( on.k );

	}

	// What there's an inside to at a spot, at a height (m) or, without one, on the ground: the smallest building first.
	// (Upstairs there's one: the widest of them that goes up that far, its floor there for all of them.)
	function found( e, n, y = null ) {

		const here = of( e, n );
		if ( ! here?.all?.length ) return [];
		const ground = here.all.filter( f => hasInside( f ) && ! study( f, here ).passage ).sort( smaller ).slice( 0, 2 ).map( f => placeOf( f, here ) );
		if ( y === null || y < heightAt( e, n ) + 1.5 || ground.length && y < Math.min( ...ground.map( one => one.ceiling ) ) - 0.8 ) return ground;
		for ( const f of here.all.filter( hasStoreys ).sort( ( a, b ) => smaller( b, a ) ) ) {

			if ( y < ( f.raised ? f.low : placeOf( f, here ).ceiling ) - 1 ) continue;
			const up = placeOf( f, here, y );
			if ( up ) return [ up ];

		}

		return ground.filter( one => y < one.ceiling );

	}

	const smaller = ( a, b ) => a.area - b.area || a.index - b.index;
	const away = ( { box: [ e0, n0, e1, n1 ], storey, floor, ceiling }, e, n, y ) => Math.hypot( Math.max( e0 - e, 0, e - e1 ), Math.max( n0 - n, 0, n - n1 ), storey ? Math.max( floor - y - 1, 0, y - ceiling ) : Math.max( 0, y - ceiling ) );
	function begin( place ) {

		if ( made.has( place ) || work?.place === place ) return;
		work = { place, parts: build( place ) };

	}

	function finish() {

		if ( ! work ) return null;
		const from = performance.now();
		let step;
		do step = work.parts.next(); while ( ! step.done );
		state.last = performance.now() - from;
		return settle( step.value );

	}

	function settle( inside ) {

		made.set( work.place, inside );
		work = null;
		return inside;

	}

	// (ms: the work it was, for measuring.)
	const state = { inside: null, eye: 0, ms: 0, last: 0 };
	return {
		group, smash, state, made,
		// Never drawn: for their shaders, made beforehand (arrivals.js).
		samples() {

			const one = new BufferGeometry();
			for ( const [ name, size ] of [ [ 'position', 3 ], [ 'color', 3 ], [ 'stuff', 4 ] ] ) one.setAttribute( name, new BufferAttribute( new Float32Array( size * 3 ), size ) );
			const copies = new InstancedMesh( shapeOf( 'chair' ), thing, 1 );
			copies.setColorAt( 0, new Color() );
			// (One knocked loose fades away at the end.)
			const fading = thing.loose( 0xffffff );
			fading.transparent = true;
			return [ new Mesh( one, shell ), copies, ...[ thing.loose( 0xffffff ), fading ].map( material => new Mesh( shapeOf( 'chair' ), material ) ) ];

		},
		// A wall's gone through at a spot of the scene, going ( ux, uz ): what's behind it is there now, if it wasn't ready.
		// Gives it (its floor's and ceiling's heights...), or null.
		open( { x, y, z }, ux, uz ) {

			for ( const on of [ 0.8, 2, - 0.8, - 2 ] ) {

				const here = found( - x - ux * on, z + uz * on, y );
				if ( ! here.length ) continue;
				for ( const one of here ) if ( ! made.has( one ) ) {

					if ( work?.place !== one ) begin( one );
					finish();

				}

				return made.get( here[ 0 ] );

			}

			return null;

		},
		placeOf, heightAt,
		// One of placeOf's, made ready a few milliseconds a frame.
		begin( place ) { if ( ! work ) begin( place ); },
		hasDoor: ( f, here ) => hasInside( f ) && ! f.parkade && ! study( f, here ).passage,
		// The floors that hold a car at this height up. (Not those over its head: the ground's looked for from up there.)
		under( y ) {

			const floors = [];
			for ( const { solid, floor } of made.values() ) if ( solid && floor < y + 1.2 ) floors.push( solid );
			return floors;

		},
		// Floors, walls and ceilings, for somebody on foot.
		shells: () => [ ...made.values() ].map( inside => inside.shell ),
		// The inside walls' panels: what the camera looks round on foot.
		panels: () => state.inside ? state.inside.own.children.filter( o => o.name === 'in-panel' ) : [],
		// What stands within `reach` m of a spot, as boxes: fn( { e, n, y, heading, wide, deep, tall } ).
		near( e, n, reach, fn ) {

			for ( const inside of made.values() ) {

				const [ e0, n0, e1, n1 ] = inside.box;
				if ( e < e0 || e > e1 || n < n0 || n > n1 ) continue;
				// (One from before the door was thought of is walked through.)
				for ( const one of inside.things ) if ( ! one.down && Math.abs( one.e - e ) < reach && Math.abs( one.n - n ) < reach && ! SLIGHT.has( one.name ) && ! inside.place.doors?.some( door => inDoorway( door, one.e, one.n, 0.3 ) ) ) fn( one );

			}

		},
		// Each frame. ram: whether what's driven goes right through walls; from: where it was the frame before;
		// walker: { east, north, y } of whoever's on foot, or null.
		update( dt, driver, from, { ram = false, walker = null } = {} ) {

			if ( ( driver.active || walker ) && ! readied ) {

				readied = true;
				ready( this.samples() );

			}

			LIGHT.value = 1 - 0.22 * NIGHT.value;
			thing.color.setScalar( LIGHT.value );
			const { speed } = driver, { east, north, y } = walker ?? driver, here = driver.active || !! walker;
			if ( made.size ) smash.update( driver, dt, from.east, from.north );
			state.inside = null;
			for ( const inside of made.values() ) if ( here && y < inside.ceiling && ( ! inside.storey || y > inside.floor - 1 ) && away( inside, east, north, y ) === 0 && ! ( state.inside?.f.area < inside.f.area ) && insideRing( inside.p, east, north ) ) state.inside = inside;
			state.eye = MathUtils.damp( state.eye, state.inside ? 1 : 0, 6, dt );
			for ( const tree of felled ) tree.visible = ! state.inside;
			if ( work ) {

				const from = performance.now(), until = from + SLICE;
				do { const step = work.parts.next(); if ( step.done ) { settle( step.value ); break; } } while ( performance.now() < until );
				state.ms += performance.now() - from;

			}

			looked += dt;
			if ( looked < 0.12 ) return;
			looked = 0;
			// (The furthest go first, once there are too many.)
			const all = [ ...made.values() ].sort( ( a, b ) => away( b, east, north, y ) - away( a, east, north, y ) );
			for ( const [ i, inside ] of all.entries() ) if ( away( inside, east, north, y ) > GONE || i < all.length - KEPT[ small ? 'small' : 'large' ] ) drop( inside );
			// (What was let go of is there again behind the holes left in walls, seen from the street.)
			const lost = work || driver.aircraft?.on ? null : placesBehind( - east, y, north, BACK ).slice( 0, KEPT[ small ? 'small' : 'large' ] - 1 ).find( place => ! made.has( place ) );
			if ( lost && ( ! all.length || made.size < KEPT[ small ? 'small' : 'large' ] || away( all[ 0 ], east, north, y ) > BACK ) ) begin( lost );
			// (Without the ram a wall has to be met fast to give at all.)
			if ( ! driver.active || work || ! ram && Math.abs( speed ) < 7 ) return;
			const angle = ( driver.course ?? driver.heading ) * Math.PI / 180, way = Math.sign( speed ) || 1, plane = !! driver.aircraft?.on, far = Math.min( 110, Math.max( NEAR, Math.abs( speed ) * ( ram ? SOON : 0.8 ) ) );
			// (In the air, how high it'll be by then.)
			const highAt = d => { if ( driver.grounded ) return y; const t = d / Math.max( 1, Math.abs( speed ) ); return y + ( driver.vy ?? 0 ) * t - ( plane ? 0 : 4.9 * t * t ); };
			for ( let d = 0; d <= far; d += 2.5 ) {

				const next = found( east + Math.sin( angle ) * way * d, north + Math.cos( angle ) * way * d, highAt( d ) ).find( one => ! made.has( one ) );
				if ( ! next ) continue;
				// (Not for one it'd be let go of again.)
				if ( made.size < KEPT[ small ? 'small' : 'large' ] || away( all[ 0 ], east, north, y ) > d + 5 ) begin( next );
				break;

			}

		},
		// The camera, following in: down under the ceiling, and on its way down as the wall nears.
		look( camera ) {

			const { inside } = state;
			if ( ! inside ) return;
			const { position } = camera, e = - position.x, n = position.z;
			const out = insideRing( inside.p, e, n ) ? 0 : Math.min( ...inside.p.map( ( a, i ) => { const b = inside.p[ ( i + 1 ) % inside.p.length ], x = b.x - a.x, y = b.y - a.y, t = Math.max( 0, Math.min( 1, ( ( e - a.x ) * x + ( n - a.y ) * y ) / ( x * x + y * y || 1 ) ) ); return Math.hypot( e - a.x - x * t, n - a.y - y * t ); } ) );
			position.y = Math.min( position.y, inside.ceiling - 0.5 + out * 0.4 );
			if ( inside.storey ) position.y = Math.max( position.y, inside.floor + 0.6 );

		},
		// After the clock's light for the frame: the ride's in the lamps' light too, not the night's (as in halls.js).
		light( { lights, scene: whole, night } ) {

			const { eye } = state;
			if ( eye < 0.01 ) return;
			lights.hemisphere.color.lerp( LAMPS, eye * 0.7 );
			lights.hemisphere.intensity = MathUtils.lerp( lights.hemisphere.intensity, 1.55, eye );
			lights.sun.intensity *= 1 - eye * ( 0.4 + 0.6 * night );
			whole.environmentIntensity = MathUtils.lerp( whole.environmentIntensity, 0.3, eye );

		},
		clear() {

			work = null;
			for ( const inside of [ ...made.values() ] ) drop( inside );
			state.inside = null;

		},
	};

}
