import { Box3, Color, Float32BufferAttribute } from 'three';
import { waterTime } from './water.js';
import { NIGHT } from './lighting.js';
import { towerLights } from './tower-lights.js';
import { hallPaint, isHall, isIndoor } from './halls.js';

// What a landmark's Blender model (scripts/blender/icons.py, city-landmarks.py) wears in the city: its
// stone laid in courses, each block a little lighter or darker, and weather streaked down it, worked
// out in the shader from where on the landmark it is (no textures to load). After dark its walls are lit
// from lamps at their foot, and there's light in some of its windows.

// By the material's name in Blender: a block's height and length (m), how dark its joints are, how much
// one block differs from the next, and how weathered it is.
const STONE = {
	stone: [ 0.9, 2.0, 0.13, 0.04, 0.16 ],
	carved: [ 9, 90, 0, 0, 0.16 ],
	travertine: [ 1.1, 2.4, 0.3, 0.13, 0.3 ],
	oldbrick: [ 0.5, 1.3, 0.28, 0.16, 0.34 ],
	marble: [ 0.6, 1.5, 0.08, 0.05, 0.14 ],
	granite: [ 0.75, 1.9, 0.26, 0.1, 0.18 ],
	fortstone: [ 0.7, 1.5, 0.28, 0.1, 0.24 ],
	cloister: [ 0.44, 0.95, 0.2, 0.11, 0.2 ],
	rampart: [ 0.5, 0.85, 0.3, 0.16, 0.26 ],
	rubble: [ 0.31, 0.56, 0.34, 0.18, 0.28 ],
	pantile: [ 0.42, 0.24, 0.24, 0.17, 0.16 ],
	soapstone: [ 0.55, 0.8, 0.03, 0.025, 0.14 ],
	copper: [ 3.2, 4.2, 0.04, 0.02, 0.24 ],
	cast: [ 3, 60, 0.1, 0.02, 0.2 ],
	hc_concrete: [ 3.6, 3.2, 0.14, 0.03, 0.14 ],
	pier: [ 1.5, 60, 0.12, 0.02, 0.24 ],
	ashlar: [ 0.62, 1.5, 0.12, 0.045, 0.22 ],
	brickwork: [ 0.085, 0.24, 0.3, 0.14, 0.24 ],
	weathered: [ 9, 90, 0, 0, 0.24 ],
	tiles: [ 0.34, 0.24, 0.2, 0.12, 0.26 ],
	// (A port's sheds: ribbed steel in long sheets, and asphalt shingles.)
	cladding: [ 60, 0.9, 0.12, 0.03, 0.18 ],
	np_shingle: [ 0.9, 1.0, 0.12, 0.06, 0.2 ],
	np_shingleb: [ 0.9, 1.0, 0.12, 0.06, 0.2 ],
	mesh: [ 0.11, 0.2, 0.34, 0.03, 0.07 ],
};
// The European ones' materials are named by building and part ("hs_stone"): what each part's made of.
// The materials of flights of steps a car drives up (the Metropolitan Museum's front steps and grand staircase).
export const STAIRS = /^(granite_tread|me_tread_indoor)$/;

const PARTS = [
	[ /^(stone\d?|pale|wall|base|front|old|quoin|inner)$/, 'ashlar' ],
	[ /^(rubble\d?)$/, 'rubble' ],
	[ /^(brick\d?)$/, 'brickwork' ],
	[ /^(trim|shade|carved|white|cream|relief|frieze|rose|plaster|wash\d?|buff|sand|pink|lead|slate|roof|copper|louvre|mansard|rock)$/, 'weathered' ],
	[ /^(tile\d?)$/, 'tiles' ],
	[ /^marble$/, 'marble' ],
	[ /^granite(_tread)?$/, 'granite' ],
	[ /^clad\w?$/, 'cladding' ],
	[ /^lattice$/, 'mesh' ],
];
const made = name => name in STONE ? name : PARTS.find( ( [ part ] ) => part.test( name.replace( /^[a-z]+_/, '' ) ) )?.[ 1 ];
// (Their windows: the sky in old glass, uneven, not a black hole.)
const isPane = ( { name, metalness } ) => /^[a-z]+_(pane|dark)$/.test( name ) && metalness >= 0.2;

// (A fountain's water, thrown up or falling: "ny_spray", "lv_foam".)
const isSpray = ( { name } ) => /^[a-z]+_(spray|foam|jet|mist|fall)$/.test( name );

// (Every kind of window glass, those of the skyscrapers too: what has rooms with lights on behind it.)
const isWindow = ( { name, metalness } ) => /(^|_)[a-z]*(pane|dark|glass|glazing)\d*(_[0-9a-f]{6})?$/.test( name ) && metalness >= 0.2;
// (Windows that are a picture, many to a model: "he_sash", "brk_panes". A lobby's or a shop's has what's inside it in the picture, and stays lit.)
const isPictured = ( { name, map } ) => !! map && /_(panes?|pairs|sash|windows?|glass|glazing(_[a-z]+)?|lights|rooms?|offices?|homes|curtain|ribbon)$/.test( name );
const isOpen = ( { name, map } ) => !! map && /_(lobby|shops?|store)$/.test( name );
// (Walls under floodlights of their own colour, "es_beam_a" to "_d" by the day of the year (tower-lights.js); "_w" are lamps, white.)
const beamOf = ( { name } ) => /_beam_([a-dw])$/.exec( name )?.[ 1 ];
// (Under floodlights that are the same colour every night: "eg_steel_flood_blue"; or thin stone with its lights behind it: "sn_dome_glow_gold".)
const FLOODS = { blue: 0x4a50ff, gold: 0xffb14a };
export const floodOf = ( { name } ) => FLOODS[ /_(?:flood|glow)_([a-z]+)$/.exec( name )?.[ 1 ] ];
// (What nobody shines a lamp at: the ground, water, plants, and what gives its own light.)
const unlit = ( { name, emissive, transparent, isMeshStandardMaterial } ) => ! isMeshStandardMaterial || transparent || emissive?.getHex() > 0
	|| /(^|_)(water|pool|pond|lawn|grass|leaf|leaves|hedge|tree|needles|pave|paving|walk|floor|deck|road|lane|asphalt|line|earth|soil|sand|snow|rock|cliff|car|boat|hull|coal)\d*(_[0-9a-f]{6})?$/.test( name );

const VERTEX = `
varying vec3 vStonePlace;
varying vec3 vStoneFace;
`;
const FRAGMENT = `
varying vec3 vStonePlace;
varying vec3 vStoneFace;
uniform vec2 stoneBlock;
uniform vec3 stoneLook;
float stoneChance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float stoneNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( stoneChance( i ), stoneChance( i + vec2( 1, 0 ) ), f.x ), mix( stoneChance( i + vec2( 0, 1 ) ), stoneChance( i + vec2( 1, 1 ) ), f.x ), f.y );
}
`;
const LAID = `
{
	vec3 face = abs( vStoneFace );
	bool flatOn = face.y > 0.75;
	vec2 at = flatOn ? vStonePlace.xz : vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y );
	float row = floor( at.y / stoneBlock.x );
	vec2 cell = vec2( at.x / stoneBlock.y + fract( row * 0.5 ) + stoneChance( vec2( row, 3.0 ) ) * 0.2, at.y / stoneBlock.x );
	// The joints 3 cm wide, never finer than a pixel, and gone before they'd shimmer.
	vec2 fine = max( fwidth( at ), vec2( 1e-4 ) );
	vec2 edge = min( fract( cell ), 1.0 - fract( cell ) ) * stoneBlock.yx;
	vec2 joint = ( 1.0 - smoothstep( vec2( 0.012 ), vec2( 0.02 ) + fine * 1.2, edge ) ) * ( 1.0 - smoothstep( 0.12, 0.45, fine / stoneBlock.yx ) );
	float shade = 1.0 - stoneLook.x * max( joint.x, joint.y );
	shade *= 1.0 + stoneLook.y * ( stoneChance( floor( cell ) ) - 0.5 ) * 2.0 * ( 1.0 - smoothstep( 0.2, 0.7, max( fine.x / stoneBlock.y, fine.y / stoneBlock.x ) ) );
	// Broad stains, and streaks that run down a wall.
	float stain = stoneNoise( at * 0.13 ) * 0.6 + stoneNoise( at * 0.53 + 7.0 ) * 0.4;
	float streak = flatOn ? 0.5 : stoneNoise( vec2( at.x * 1.7, at.y * 0.09 ) );
	shade *= 1.0 - stoneLook.z * ( stain * 0.6 + streak * 0.4 );
	diffuseColor.rgb *= shade * ( 1.0 + stoneLook.z * 0.4 );
}
`;

// The lamps at its foot, each lighting the wall over it, the light thinner higher up; and a tall one's top lit too.
const FLOOD = `
if ( cityDark > 0.01 ) {
	vec3 face = abs( vStoneFace );
	float along = face.x > face.z ? vStonePlace.z : vStonePlace.x, high = max( vStonePlace.y - 0.5, 0.0 );
	float cones = mix( 0.62 + 0.38 * cos( along * 1.15 ), 0.85, smoothstep( 1.0, 9.0, high ) );
	float foot = exp( - high / 17.0 ) * smoothstep( - 0.6, 2.2, high ) * cones;
	float crown = floodTop > 45.0 ? smoothstep( floodTop * 0.74, floodTop * 0.92, vStonePlace.y ) * 0.62 : 0.0;
	// (What faces the sky gets none of it, the underside of a ledge the most.)
	float up = vStoneFace.y > 0.0 ? 1.0 - smoothstep( 0.25, 0.8, vStoneFace.y ) : 1.0 - 0.45 * vStoneFace.y;
	totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.80, 0.56 ) * ( 0.035 + 0.62 * max( foot, crown ) * up ) * cityDark;
}
`;
// A floodlit wall: brightest over the lamps at its foot (`floodTop` here: how high those are), all of it lit.
const BEAM = `
if ( cityDark > 0.01 ) {
	float high = max( vStonePlace.y - floodTop, 0.0 );
	float cones = 0.86 + 0.14 * cos( ( abs( vStoneFace.x ) > abs( vStoneFace.z ) ? vStonePlace.z : vStonePlace.x ) * 1.95 );
	// (The stone's own joints and stains show in it, and what turns away round a column gets less.)
	float stone = 0.35 + 0.95 * dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), out_ = max( abs( vStoneFace.x ), abs( vStoneFace.z ) );
	float lit = ( 0.18 + 0.72 * exp( - high / 21.0 ) ) * cones * stone * mix( 0.5, 1.0, smoothstep( 0.68, 0.98, out_ ) ) * ( 1.0 - smoothstep( 0.4, 0.9, vStoneFace.y ) );
	totalEmissiveRadiance += beamColour * ( beamLamp > 0.0 ? beamLamp : beamLamp < 0.0 ? - beamLamp * stone * stone : lit ) * cityDark;
}
`;
// The lights on behind its windows: this room's and not that one's, warmer here than there; a glass tower's floor by floor.
const ROOMS = `
if ( cityDark > 0.01 ) {
	vec3 face = abs( vStoneFace );
	vec2 at = vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y );
	vec2 room = at / vec2( 4.6, 3.9 ), cell = floor( room ), in_ = fract( room ), fine = fwidth( room );
	float far = smoothstep( 0.35, 1.1, max( fine.x, fine.y ) );
	float own = stoneChance( cell * 1.37 + vec2( 17.0, 5.0 ) ), floorOn = stoneChance( vec2( cell.y * 2.11 + 3.0, 41.0 ) );
	float on = mix( step( 0.56, own * 0.72 + floorOn * 0.28 ), 0.42, far );
	float bay = mix( smoothstep( 0.0, 0.05 + fine.x, in_.x ) * smoothstep( 1.0, 0.95 - fine.x, in_.x ) * mix( 0.45, 1.0, smoothstep( 0.05, 0.75, in_.y ) ) * smoothstep( 1.0, 0.93 - fine.y, in_.y ), 0.62, far );
	vec3 lamp = mix( vec3( 1.0, 0.66, 0.34 ), vec3( 0.95, 0.88, 0.76 ), stoneChance( cell + 71.0 ) );
	totalEmissiveRadiance += lamp * on * bay * ( 0.34 + 0.5 * own ) * cityDark * smoothstep( 0.55, 0.25, face.y );
}
`;

// The same for pictured windows: each has a chance of its own (`litOne`, chanceOf below), or its room's where one picture is a whole wall of glass.
const PICTURED = `
if ( cityDark > 0.01 ) {
	vec3 face = abs( vStoneFace );
	vec2 cell = floor( vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y ) / vec2( 3.1, 3.7 ) );
	float own = vLitOne < 0.0 ? stoneChance( cell * 1.37 + vec2( 17.0, 5.0 ) ) : vLitOne, seen = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	vec3 lamp = mix( vec3( 1.0, 0.64, 0.32 ), vec3( 0.95, 0.86, 0.72 ), fract( own * 37.0 ) );
	totalEmissiveRadiance += lamp * step( 0.52, own ) * ( 0.16 + 0.9 * min( seen, 0.6 ) ) * ( 0.7 + 0.6 * fract( own * 91.0 ) ) * cityDark * smoothstep( 0.55, 0.25, face.y );
}
`;
const OPEN = `
totalEmissiveRadiance += ( diffuseColor.rgb * vec3( 1.0, 0.82, 0.58 ) * 1.25 + vec3( 0.05, 0.034, 0.018 ) ) * cityDark;
`;

const PANE = `
{
	vec3 face = abs( vStoneFace );
	vec2 at = vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y );
	float sheen = stoneNoise( at * vec2( 0.55, 0.3 ) + 5.0 ) * 0.65 + stoneNoise( at * vec2( 1.9, 0.8 ) ) * 0.35;
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.165, 0.2 ), 0.6 ) * ( 0.55 + 1.1 * sheen );
}
`;

// Water in the air: see-through, thin at its edges, breaking into drops that run down it.
const SPRAY = `
{
	vec3 at = vStonePlace;
	float across = at.x * 1.7 + at.z * 2.3;
	float drops = stoneNoise( vec2( across * 4.2, at.y * 2.6 + waterTime * 7.0 ) ) * 0.6 + stoneNoise( vec2( across * 11.0 + 9.0, at.y * 6.5 + waterTime * 15.0 ) ) * 0.4;
	float facing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );
	diffuseColor.a *= clamp( smoothstep( 0.2, 0.75, drops ) * 0.8 + 0.14, 0.0, 1.0 ) * mix( 0.25, 1.0, smoothstep( 0.05, 0.75, facing ) );
}
`;

// A lamp's light: a warm white, tinted by what it's painted (a red one on a bridge is red); what's lit from behind (doors, a
// window's half moon) is a room with its lights on, not a lamp; and a rink's ice shines back the lights over it, softly.
const INSIDE = /_(door|moon)_beam_w$/, ICE = /(^|_)ice_beam_w$/, GLOW = /_glow_[a-z]+$/;
export const lampColour = ( { color } ) => { const c = new Color( color ?? 0xffffff ), top = Math.max( c.r, c.g, c.b, 1e-3 ); return c.setRGB( Math.sqrt( c.r / top ), Math.sqrt( c.g / top ), Math.sqrt( c.b / top ) ).multiply( new Color( 0xffefcf ) ); };

// What it's drawn with put into three.js's own shader: `day` once its colour's known, `night` with what glows.
function wear( material, key, { look = [ 1, 1, 0, 0, 0 ], day = '', night = '', water = false, beam = null, one = false } ) {

	material.userData.laid = true;
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { stoneBlock: { value: [ look[ 0 ], look[ 1 ] ] }, stoneLook: { value: [ look[ 2 ], look[ 3 ], look[ 4 ] ] }, cityDark: NIGHT, floodTop: { value: material.userData.top ?? 0 } } );
		if ( water ) shader.uniforms.waterTime = waterTime;
		if ( beam ) Object.assign( shader.uniforms, { beamColour: { value: beam === 'w' ? lampColour( material ) : new Color( towerLights()[ beam ] ?? beam ) }, beamLamp: { value: beam === 'w' || beam === 'd' ? ( ICE.test( material.name ) ? 0.2 : INSIDE.test( material.name ) ? 0.55 : 1.5 ) : GLOW.test( material.name ) ? - 0.62 : 0 }, floodTop: { value: material.userData.foot ?? 0 } } );
		shader.vertexShader = ( one ? 'attribute float litOne;\nvarying float vLitOne;\n' : '' ) + VERTEX + shader.vertexShader.replace( '#include <begin_vertex>', `#include <begin_vertex>\nvStonePlace = position; vStoneFace = normal;${ one ? ' vLitOne = litOne;' : '' }` );
		shader.fragmentShader = `${ one ? 'varying float vLitOne;\n' : '' }${ water ? 'uniform float waterTime;\n' : '' }uniform float cityDark, floodTop;\n${ beam ? 'uniform vec3 beamColour; uniform float beamLamp;\n' : '' }${ FRAGMENT }` + shader.fragmentShader
			.replace( '#include <color_fragment>', `#include <color_fragment>\n${ day }` ).replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${ night }` );

	};
	material.customProgramCacheKey = () => key;
	return material;

}

export function lay( material ) {

	if ( material.userData.laid ) return material;
	if ( isSpray( material ) ) return wear( Object.assign( material, { transparent: true, depthWrite: false } ), 'landmark-spray', { day: SPRAY, water: true } );
	const beam = beamOf( material );
	if ( beam ) return wear( material, 'landmark-beam', { look: STONE.weathered, day: LAID, night: BEAM, beam } );
	const flood = floodOf( material );
	if ( flood ) return wear( material, 'landmark-flood', { night: BEAM, beam: flood } );
	if ( isPane( material ) ) return wear( Object.assign( material, { roughness: 0.14 } ), 'landmark-pane', { day: PANE, night: ROOMS } );
	if ( isWindow( material ) ) return material.isMeshStandardMaterial && ! material.transparent ? wear( material, 'landmark-window', { night: ROOMS } ) : material;
	if ( material.isMeshStandardMaterial && ! material.transparent && isOpen( material ) ) return wear( material, 'landmark-open', { night: OPEN } );
	if ( material.isMeshStandardMaterial && ! material.transparent && isPictured( material ) ) return wear( material, 'landmark-pictured', { night: PICTURED, one: true } );
	const look = STONE[ made( material.name ) ], night = unlit( material ) ? '' : FLOOD;
	if ( look ) return wear( material, night ? 'landmark-stone' : 'landmark-ground', { look, day: LAID, night } );
	return night ? wear( material, 'landmark-other', { night } ) : material;

}

/** For each corner of a model's pictured windows, its window's own chance (0 to 1) of having a light on; -1 where what's drawn in one piece is more than a window. */
export function chanceOf( geometry ) {

	const { position } = geometry.attributes, index = geometry.index?.array, n = position.count, root = Int32Array.from( { length: n }, ( _, i ) => i );
	const top = i => { while ( root[ i ] !== i ) i = root[ i ] = root[ root[ i ] ]; return i; };
	for ( let k = 0, all = index?.length ?? n; k + 2 < all; k += 3 ) { const a = top( index ? index[ k ] : k ); for ( const j of [ 1, 2 ] ) root[ top( index ? index[ k + j ] : k + j ) ] = a; }
	// (A window bent round a corner is a few flat pieces that meet.)
	const met = new Map();
	for ( let i = 0; i < n; i ++ ) { const key = `${ Math.round( position.getX( i ) * 50 ) },${ Math.round( position.getY( i ) * 50 ) },${ Math.round( position.getZ( i ) * 50 ) }`, j = met.get( key ); if ( j === undefined ) met.set( key, i ); else root[ top( i ) ] = top( j ); }
	const boxes = new Map(), out = new Float32Array( n );
	for ( let i = 0; i < n; i ++ ) {

		const r = top( i ), x = position.getX( i ), y = position.getY( i ), z = position.getZ( i ), b = boxes.get( r );
		if ( ! b ) boxes.set( r, [ x, x, y, y, z, z ] );
		else { b[ 0 ] = Math.min( b[ 0 ], x ); b[ 1 ] = Math.max( b[ 1 ], x ); b[ 2 ] = Math.min( b[ 2 ], y ); b[ 3 ] = Math.max( b[ 3 ], y ); b[ 4 ] = Math.min( b[ 4 ], z ); b[ 5 ] = Math.max( b[ 5 ], z ); }

	}

	for ( const [ r, b ] of boxes ) { const s = Math.sin( ( b[ 0 ] + b[ 1 ] ) * 12.9898 + ( b[ 2 ] + b[ 3 ] ) * 78.233 + ( b[ 4 ] + b[ 5 ] ) * 37.719 ) * 43758.5453; boxes.set( r, Math.hypot( b[ 1 ] - b[ 0 ], b[ 5 ] - b[ 4 ] ) > 6.5 || b[ 3 ] - b[ 2 ] > 5 ? - 1 : s - Math.floor( s ) ); }
	for ( let i = 0; i < n; i ++ ) out[ i ] = boxes.get( top( i ) );
	return out;

}

// A loaded landmark made ready: its packed corners unpacked to metres (the stone is laid by them, and
// what's solid is tested against them), its stone laid, its shade cast.
export function dress( node ) {

	node.updateMatrixWorld( true );
	const back = node.matrixWorld.clone().invert();
	const top = new Box3().setFromObject( node ).applyMatrix4( back ).max.y;
	node.traverse( mesh => {

		if ( ! mesh.isMesh ) return;
		mesh.material.userData.top = top;
		const { geometry } = mesh;
		for ( const name of [ 'position', 'normal' ] ) {

			const from = geometry.attributes[ name ], array = new Float32Array( from.count * 3 );
			for ( let i = 0; i < from.count; i ++ ) array.set( [ from.getX( i ), from.getY( i ), from.getZ( i ) ], i * 3 );
			geometry.setAttribute( name, new Float32BufferAttribute( array, 3 ) );

		}

		geometry.applyMatrix4( back.clone().multiply( mesh.matrixWorld ) );
		if ( isPictured( mesh.material ) ) geometry.setAttribute( 'litOne', new Float32BufferAttribute( chanceOf( geometry ), 1 ) );
		geometry.computeBoundingBox();
		mesh.material.userData.foot = geometry.boundingBox.min.y;
		geometry.computeBoundingSphere();
		mesh.castShadow = mesh.receiveShadow = true;
		// (Water in the air throws no shadow to speak of, and is drawn after the pool it stands in.)
		if ( isSpray( mesh.material ) ) Object.assign( mesh, { castShadow: false, receiveShadow: false, renderOrder: 3 } );
		// (A hall's inside has a light of its own, halls.js, and is in the shade of the building round it.)
		if ( isHall( node.name ) && isIndoor( mesh.material ) ) Object.assign( mesh, { castShadow: false, receiveShadow: false, material: hallPaint( mesh.material, node.name ) } );
		// (The people in the arena's seats are drawn on strips: nothing to run into, or to keep the camera off.)
		if ( /_(crowd|pool)_indoor$/.test( mesh.material.name ) ) mesh.userData.unfelt = true;
		// (Steps to drive up: main.js doesn't take their risers for walls.)
		if ( STAIRS.test( mesh.material.name ) ) mesh.userData.stair = true;
		lay( mesh.material );

	} );
	node.traverse( child => {

		if ( child === node ) return;
		child.position.set( 0, 0, 0 );
		child.quaternion.identity();
		child.scale.set( 1, 1, 1 );
		child.updateMatrix();

	} );
	return node;

}
