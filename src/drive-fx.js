import {
	AdditiveBlending,
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	ConeGeometry,
	DoubleSide,
	DynamicDrawUsage,
	Euler,
	Group,
	InstancedBufferAttribute,
	InstancedMesh,
	MathUtils,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	NormalBlending,
	PlaneGeometry,
	Quaternion,
	SRGBColorSpace,
	Sphere,
	Sprite,
	SpriteMaterial,
	Vector3,
} from 'three';
import { createAirTrails } from './drive-air-trails.js';
import { dressFlame, dressPuff, fxArt } from './drive-fx-art.js';
import { createBoostStyle, createSupersonic, styleEmber, styleFlame, styleTint } from './drive-boosts.js';
import { createBursts } from './drive-bursts.js';
import { createCrashes } from './drive-crash.js';
import { createGrains } from './drive-grains.js';

// What driving shows besides the vehicle: the booster's flame and glow, tyre smoke while drifting
// and the sparks that say how big the drift boost will be; and with stunts, sparks, bits and a
// flash where it hits something, sparks while it scrapes along a wall and dust where it comes down
// hard. An app can colour the flame or swap it for a boost style of drive-boosts.js (plasma,
// lightning, bubbles, a comet's tail...), and add a trail behind the vehicle while it boosts or
// flies (World Drive's Garage): smoke, sparkles, fire, stars, a rainbow or neon. In a jump, two thin
// streams of light come off its back corners (drive-air-trails.js). Going supersonic
// (drive.js; overdrive, World Drive calls it) adds a sonic boom in the ride's colour with a collar
// of vapour, two short streaks off its rear tyres, and its flame burning longer and white-hot with shock diamonds
// down it. The moments in between have bursts of their own (drive-bursts.js): the booster lighting
// with a pop of its flame, let go (the flame dying down) or running dry (coughing out) and cooling,
// a boost pad driven over (and the vehicle flashing), a drift's charge levels and its
// mini-turbo; and flooring it from a standstill smokes its tyres. With water (World Drive's),
// coming down in it throws up a splash: spray and droplets, rings of foam spreading over the
// surface and a patch of foam where it went in, then foam bubbling round it as it sinks; a
// hovercraft on water throws a little spray behind it. Kept cheap: a few cones, sprites and little boxes, reused from small
// pools, and ribbons and batches of quads whose buffers are written in place, nothing made each
// frame and nothing that casts or catches rays.

const SMOKE_POOL = 64;
const SPARK_POOL = 120;
const DEBRIS_POOL = 32;
const SMOKE_LIFE = 0.9;
const SPARK_LIFE = 0.28;
// A hit's bits (debris) tumble, bounce twice on the ground (keeping DEBRIS_BOUNCE of their speed up)
// and lie there till they shrink away over the last DEBRIS_FADE of their life: DEBRIS_LIFE s on the
// Earth, longer in low gravity (they fly longer), up to DEBRIS_LONGEST. Bodywork, dark trim and
// glass, in DEBRIS_MIX's shares (glass catching the light as it flies: see drive-crash.js).
const DEBRIS_LIFE = 1.4;
const DEBRIS_LONGEST = 2.2;
const DEBRIS_BOUNCE = 0.35;
const DEBRIS_FADE = 0.3;
const DEBRIS_MIX = [ [ 0.5, new Color( 0xd9dde2 ) ], [ 0.8, new Color( 0x2a2d31 ) ], [ 1, new Color( 0xcfe8ff ) ] ];
// A hit hard enough to say WHAM! holds the crash's sparks and bits nearly still for a moment (s),
// so they're seen in one bright frame before they fly: their time alone, never the drive's.
const HITCH_SLOW = 0.15;
const GRAVITY = 9.81;
// Spark colours for drift levels 1, 2 and 3.
export const SPARK_COLOURS = [ 0xffc83d, 0x3dffd8, 0xff3df0 ];
// The booster's flame by name: its outer cone, white-hot core and glow. 'rainbow' runs through the
// hues instead, a turn every RAINBOW_TURN s.
export const FLAMES = {
	orange: [ 0xff6a1a, 0xfff2b0, 0xffa040 ],
	blue: [ 0x2b6dff, 0xd6efff, 0x4fa0ff ],
	green: [ 0x22d04a, 0xe6ffd6, 0x5cff78 ],
	purple: [ 0x8f3dff, 0xf0e0ff, 0xae6cff ],
	pink: [ 0xff3d98, 0xffe2f1, 0xff72b6 ],
	// Its core red-hot rather than white-hot, so the whole flame reads red.
	red: [ 0xe0140a, 0xff4a1a, 0xff2a10 ],
	gold: [ 0xffb01a, 0xfff6c8, 0xffcf4a ],
	teal: [ 0x10d6bc, 0xdcfff8, 0x3df0d6 ],
	ice: [ 0x8ee6ff, 0xffffff, 0xbaf0ff ],
	// A white-hot flame: barely warm at its edge, white through and through.
	white: [ 0xfff0dc, 0xffffff, 0xfff6e8 ],
};
// Flames whose outer cone and glow are drawn over what's behind them rather than added to it (their
// core is still added, over the cone), as a deep colour has to be: added to a bright sky or a grey
// road, a red only ever comes out salmon, between the orange and the pink. A boost style's flame can
// be too (its `deep`, in drive-boosts.js).
const DEEP = new Set( [ 'red' ] );
const RAINBOW_TURN = 1.6;
const AIR_TINT = 0x4fb4ff;
// Trails. Smoke: a puff every SMOKE_TRAIL_STEP s that lasts SMOKE_TRAIL_LIFE s. Sparkles: one every
// SPARKLE_STEP s, twinkling, in these colours. Fire: a tongue every FIRE_STEP s, cooling through
// FIRE_COLOURS over FIRE_LIFE s. Shooting stars: one every STAR_STEP s, tossed up, spinning and
// falling away for STAR_LIFE s, in these colours. A ribbon (the rainbow, and the neon streak):
// RIBBON_POINTS points across the back, one every RIBBON_STEP s, each fading over RIBBON_LIFE s, in
// bands side by side ([ from, to: shares of the way across from its left, colour, how bright ])
// across `half` of its width either side of its middle, glowing (additive) or not: the rainbow's
// in bands of these hues, the neon streak's two lines of light off its back corners, as its tail
// lights would draw them in a long exposure, each a bright core in a wider glow. On the Garage's
// turntable (update's `preview`), which turns the vehicle but never moves it, a ribbon is drawn out
// as if it drove on at RIBBON_SHOW of its length a second; anywhere else it's only ever laid where
// the vehicle goes, so stopped (pinned against a wall, hovering, a ghost standing still) it folds
// up behind it.
const SMOKE_TRAIL_POOL = 56;
const SMOKE_TRAIL_STEP = 0.03;
const SMOKE_TRAIL_LIFE = 1.5;
const SPARKLE_POOL = 90;
const SPARKLE_STEP = 0.012;
const SPARKLE_LIFE = 0.9;
const SPARKLE_COLOURS = [ 0xffffff, 0xfff0a0, 0xffb6ef, 0xa6f3ff ];
const FIRE_POOL = 48;
const FIRE_STEP = 0.016;
const FIRE_LIFE = 0.5;
const FIRE_COLOURS = [ 0xffe08a, 0xff8a1a, 0xe0240a ].map( hex => new Color( hex ) );
const STAR_POOL = 30;
const STAR_STEP = 0.05;
const STAR_LIFE = 1.1;
const STAR_COLOURS = [ 0xffd23f, 0xfff0a0, 0xffffff, 0xffb02e ];
const RIBBON_POINTS = 48;
const RIBBON_STEP = 1 / 40;
const RIBBON_LIFE = 0.9;
const RIBBON_SHOW = 2.5;
const RIBBON_HUES = [ 0, 0.08, 0.15, 0.33, 0.58, 0.77 ];
const RAINBOW = {
	bands: RIBBON_HUES.map( ( hue, i ) => [ i / RIBBON_HUES.length, ( i + 1 ) / RIBBON_HUES.length, new Color().setHSL( hue, 1, 0.55 ), 0.85 ] ),
	half: 0.28,
	additive: false,
};
const NEON = {
	bands: [ [ 0, 0.12, 0x18c8ff, 0.45 ], [ 0.04, 0.08, 0xd2f8ff, 1 ], [ 0.88, 1, 0xff2dc8, 0.45 ], [ 0.92, 0.96, 0xffd6f4, 1 ] ].map( ( [ from, to, hex, bright ] ) => [ from, to, new Color( hex ), bright ] ),
	half: 0.44,
	additive: true,
};
// Water. A splash's droplets (falling back, gone in DROP_LIFE s) and spray (billows of mist,
// MIST_LIFE s); a ring of foam spreading out from it for RING_LIFE s, to RING_REACH m (and more for
// a harder splash) past the vehicle's side, over a patch of foam where it went in, for FOAM_LIFE s.
// Sinking, it bobs, sending out a ripple of foam every RIPPLE_STEP s (RIPPLE_REACH m), and foam
// bubbles round it, a puff every BUBBLE_STEP s; a hovercraft's spray, a puff every SPRAY_STEP s at
// full speed.
const DROP_POOL = 150;
const MIST_POOL = 48;
const DROP_LIFE = 1.3;
const MIST_LIFE = 1.5;
const RINGS = 6;
const RING_LIFE = 2;
const RING_REACH = 5;
const RIPPLE_STEP = 0.45;
const RIPPLE_REACH = 3;
const FOAM_LIFE = 2.6;
const BUBBLE_STEP = 0.07;
const SPRAY_STEP = 0.02;
const WATER_COLOURS = [ 0xffffff, 0xe6f6ff, 0xc9ecff ];
// The booster lighting makes its flame pop: SURGE times longer for a moment, dying away at
// SURGE_FADE (1/s); a mini-turbo less. Burning, it flickers harder the harder it burns. A boost pad
// driven over lights the vehicle up for PAD_FLASH s.
const SURGE = 1.4;
const SURGE_FADE = 7;
const PAD_FLASH = 0.26;
// Let go, the flame dies back into the nozzle at FLAME_FALL (1/s) rather than going out at once;
// run dry, it coughs out first: misfires over COUGH_TIME s, the flame cutting out and coming back
// smaller, its size at each step in COUGH (a module constant, so nothing is made as it coughs).
const FLAME_FALL = 16;
const COUGH_TIME = 0.35;
const COUGH = [ 1, 0, 0.85, 0, 0.5, 0 ];
// In overdrive the flame burns hotter, easing in and out at OVERDRIVE_EASE (1/s, as drive.js's
// SUPERSONIC eases the view): longer and steadier, its core near WHITE_HOT.
const WHITE_HOT = new Color( 0xf6f9ff );
const OVERDRIVE_EASE = 4;
// Tyre smoke off the rear tyres floored from a standstill (`burnout`): a puff every BURNOUT_STEP s
// from each at full spin.
const BURNOUT_STEP = 0.045;
// Dust off the rear tyres on a far world's loose ground (`dusty`): a puff from each every DUST_STEP s
// at DUST_FULL m/s and over, sliding hard; less often slower, and a third as often rolling straight.
// Fewer on a phone (effects' detail) and half as many for those asking for less motion (calm).
const DUST_STEP = 0.07;
const DUST_FULL = 20;
// And with them, grains (drive-grains.js) flung up and back off each rear tyre in arcs at the world's
// gravity, GRAINS of them a tyre each dust step (fewer on a phone, half for less motion; at least
// one). Where there's no air (the Moon, Vesta, Ceres) they're all of it: nothing floats.
const GRAINS = 7;
const GRAIN_POOL = 480;
// On its wheels, within FLOOR.reach m of it (a kart's; times the vehicle's scale), the batches of
// quads (a style's, the bursts' and the sonic boom's) fade out over the last FLOOR.soft m down to
// the ground under it, rather than being cut off along a hard line where a flash or a ring at a
// low exhaust goes into it.
const FLOOR = { soft: 0.22, reach: 4 };
// How an app asks for its effects: `detail` (0 to 1) of their usual number of particles in a burst
// (fewer on a phone); `calm`, fewer flashes (the visitor asked for less motion); and, if it has
// worlds of its own, `air` (false where there's none, World Drive's Moon: overdrive with no vapour)
// and `gravity` (a share of the Earth's, which the bursts' sparks and embers fall by; this fx's own
// `gravity` if not given).
const EFFECTS = { detail: 1, calm: false };

const _v = new Vector3();
const _p = new Vector3();
const _across = new Vector3();
const _q = new Quaternion();
const _turn = new Quaternion();
const _tyres = [ new Vector3(), new Vector3() ];
const _scale = new Vector3();
const _euler = new Euler();
const _matrix = new Matrix4();
const _slide = new Vector3();
const UP = new Vector3( 0, 1, 0 );

let textures = null;
function getTextures() {

	textures ??= { soft: radial( [ [ 0, 'rgba(255,255,255,1)' ], [ 0.4, 'rgba(255,255,255,0.55)' ], [ 1, 'rgba(255,255,255,0)' ] ] ),
		glow: radial( [ [ 0, 'rgba(255,255,255,1)' ], [ 0.25, 'rgba(255,220,160,0.8)' ], [ 0.6, 'rgba(255,120,40,0.25)' ], [ 1, 'rgba(255,80,0,0)' ] ] ),
		star: star(), shooting: shootingStar() };
	return textures;

}

// A five-pointed star, plump as a cartoon draws one, with a grey edge so it reads against the sky,
// for the shooting stars. The edge is a thick stroke under the fill, so only its outer half shows.
function shootingStar() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	ctx.beginPath();
	for ( let i = 0; i < 10; i ++ ) {

		const angle = i / 10 * Math.PI * 2 - Math.PI / 2;
		const reach = i % 2 ? 12.5 : 28;
		ctx.lineTo( 32 + Math.cos( angle ) * reach, 34 + Math.sin( angle ) * reach );

	}

	ctx.closePath();
	ctx.lineJoin = 'round';
	ctx.lineWidth = 6;
	ctx.strokeStyle = 'rgb(130,130,130)';
	ctx.stroke();
	ctx.fillStyle = '#fff';
	ctx.fill();
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// A four-pointed twinkle with a soft middle, for sparkles.
function star() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	const gradient = ctx.createRadialGradient( 32, 32, 0, 32, 32, 14 );
	gradient.addColorStop( 0, 'rgba(255,255,255,1)' );
	gradient.addColorStop( 1, 'rgba(255,255,255,0)' );
	ctx.fillStyle = gradient;
	ctx.fillRect( 0, 0, 64, 64 );
	ctx.fillStyle = '#fff';
	ctx.beginPath();
	for ( let i = 0; i < 8; i ++ ) {

		const angle = i / 8 * Math.PI * 2;
		const reach = i % 2 ? 5 : 31;
		ctx.lineTo( 32 + Math.cos( angle ) * reach, 32 + Math.sin( angle ) * reach );

	}

	ctx.fill();
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

function radial( stops ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	const gradient = ctx.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	for ( const [ at, colour ] of stops ) gradient.addColorStop( at, colour );
	ctx.fillStyle = gradient;
	ctx.fillRect( 0, 0, 64, 64 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// Water's pictures, drawn once: a ring of foam (a soft band, broken up by flecks so it reads as
// foam rather than a drawn circle), and a patch of foam (a soft blob, flecked the same way).
let waterTextures = null;
function getWaterTextures() {

	waterTextures ??= { ring: foam( 0.82, 0.09, 220 ), patch: foam( 0, 0.9, 60 ) };
	return waterTextures;

}

// Foam round a circle `at` (a share of the radius) `wide` either side of it, with `flecks`.
function foam( at, wide, flecks ) {

	const size = 128;
	const m = size / 2;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext( '2d' );
	const gradient = ctx.createRadialGradient( m, m, 0, m, m, m );
	for ( const stop of [ 0, 0.25, 0.5, 0.75, 1 ] ) {

		const off = Math.abs( stop - 0.5 ) * 2;
		const radius = MathUtils.clamp( at + ( stop - 0.5 ) * 2 * wide, 0, 1 );
		gradient.addColorStop( radius, `rgba(255,255,255,${ ( ( 1 - off * off ) * 0.85 ).toFixed( 3 ) })` );

	}

	ctx.fillStyle = gradient;
	ctx.fillRect( 0, 0, size, size );
	// Flecks over the band: bright where there's foam, cut out a little between.
	for ( let i = 0; i < flecks; i ++ ) {

		const angle = Math.random() * Math.PI * 2;
		const r = ( at + ( Math.random() - 0.5 ) * 2 * wide ) * m;
		ctx.globalCompositeOperation = i % 3 ? 'source-atop' : 'destination-out';
		ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.5)';
		ctx.beginPath();
		ctx.arc( m + Math.cos( angle ) * r, m + Math.sin( angle ) * r, 1 + Math.random() * 1.8, 0, Math.PI * 2 );
		ctx.fill();

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// world: the group effects that stay behind (smoke, sparks) are added to. The flame follows the
// vehicle's pivot each frame but isn't part of it, so it never counts as the vehicle's own shape.
// look: { boost: 'classic' (the flame, if not given) or a style in drive-boosts.js, flame: the
// classic flame's colour, a name in FLAMES or 'rainbow' (orange if not given), trail: null or {
// kind: 'smoke', 'sparkle', 'ribbon', 'fire', 'stars' or 'neon', colour (smoke's) } }. water: whether there's water to
// splash in (its pools are only made then). effects: as EFFECTS, read as they're needed, so an app
// can change `calm` while it drives.
// The colour of the dust a landing throws up: the Earth's and the Moon's grey-beige (another world's
// its own, as main.js hands it to the Driver: body.js's LOOKS, Mars's red-brown).
const DUST = 0xcfc8bc;

export function createDriveFx( world, { boost = 'classic', flame: flameName = 'orange', trail = null } = {}, { water = false, effects = EFFECTS, gravity = 1, dust: dustColour = DUST } = {} ) {

	const { soft, glow, star: twinkle, shooting } = getTextures();
	// On a world of coloured dust (Mars's), the tyres throw that up rather than white smoke.
	const tyres = dustColour === DUST ? null : dustColour;
	const root = new Group();
	root.name = 'drive-fx';
	world.add( root );

	// Booster flame: an outer orange cone, an inner white-hot one and a glow, pointing back (+Z).
	const flame = new Group();
	const additive = color => new MeshBasicMaterial( { color, transparent: true, blending: AdditiveBlending, depthWrite: false } );
	const outer = new Mesh( new ConeGeometry( 0.5, 1, 14, 1, true ).rotateX( Math.PI / 2 ).translate( 0, 0, 0.5 ), additive( 0xff6a1a ) );
	const inner = new Mesh( new ConeGeometry( 0.28, 0.6, 12, 1, true ).rotateX( Math.PI / 2 ).translate( 0, 0, 0.3 ), additive( 0xfff2b0 ) );
	const halo = new Sprite( new SpriteMaterial( { map: glow, color: 0xffa040, transparent: true, blending: AdditiveBlending, depthWrite: false } ) );
	// three.js draws see-through things farthest first, a mesh by the middle of its bounds and a
	// sprite by where it is. Each cone's bounds are a ball round the exhaust, where the glow is (still
	// round all of the cone, however it's stretched, so it's never wrongly left out of view): all
	// three are as far from the camera from any side, and three.js draws things as far in the order
	// they were made.
	outer.geometry.boundingSphere = new Sphere( new Vector3(), 1 );
	inner.geometry.boundingSphere = new Sphere( new Vector3(), 0.6 );
	// (Named, as Blender's flame takes their places, drive-fx-art.js, and the tests look for them.)
	outer.name = 'boost-flame';
	inner.name = 'boost-core';
	flame.add( outer, inner, halo );
	for ( const part of flame.children ) part.raycast = () => {};
	flame.visible = false;
	root.add( flame );
	const rainbow = flameName === 'rainbow';
	const [ outerColour, innerColour, haloColour ] = FLAMES[ flameName ] ?? FLAMES.orange;
	outer.material.color.set( outerColour );
	inner.material.color.set( rainbow ? 0xffffff : innerColour );
	halo.material.color.set( haloColour );
	// The glow's own picture is orange at its edge: any other colour glows from a white one.
	if ( flameName !== 'orange' ) halo.material.map = soft;

	// A boost style instead (drive-boosts.js): its particles, and the flame in its colours, its glow
	// alone, or nothing at all. Then the supersonic effects, which every style has.
	const style = createBoostStyle( root, boost );
	const styled = style ? styleFlame( boost ) : null;
	if ( style ) {

		outer.visible = inner.visible = !! styled?.outer;
		if ( styled?.outer ) outer.material.color.set( styled.outer );
		if ( styled?.inner ) inner.material.color.set( styled.inner );
		if ( styled ) halo.material.color.set( styled.halo );
		halo.material.map = soft;

	}

	// A deep colour's cone and glow drawn over what's behind them (see DEEP). All three sort as one
	// spot (see their bounds above), so they're drawn in the order they were made, from behind as
	// from the side or on the Garage's turntable: the cone, the core added over it, and the glow, a
	// soft haze round the exhaust, over both. (With bounds of their own, three.js would sort the cone
	// by its middle, half its length back, and from behind draw it last, over the core.)
	const deep = style ? !! styled?.deep : DEEP.has( flameName );
	if ( deep ) outer.material.blending = halo.material.blending = NormalBlending;
	// The core's own colour, which overdrive heats towards white.
	const core = inner.material.color.clone();

	// The colour the bursts flash in (drive-bursts.js) and the supersonic effects take on: the
	// style's, or the classic flame's glow's; a rainbow flame's runs through the hues instead.
	const tint = new Color( style ? styleTint( boost ) ?? 0xffffff : ( FLAMES[ flameName ] ?? FLAMES.orange )[ 2 ] );
	const hued = rainbow && ! style;
	// A style that draws its own overdrive in its flame (the afterburner's diamonds, the galaxy's warp,
	// the dragon's breath) has none of these diamonds; one may burn them in a colour of its own.
	const sonic = createSupersonic( root, { tint: hued ? null : tint, rainbow: hued, deep, diamonds: ( ! style || !! styled?.outer ) && styled?.diamonds !== false, diamondTint: styled?.diamondTint ?? null, effects } );
	// The colours a style's exhaust cools through once it's let go (see drive-bursts.js), or the
	// classic ember and ash.
	const ember = styleEmber( boost );
	const bursts = createBursts( root, { detail: effects.detail ?? 1 } );
	// What's to go off at the next update, which knows where the vehicle is: the booster lit, let go
	// or run dry, the sonic boom, a drift's charge level reached or its mini-turbo let go (each 1 to
	// 3).
	const due = { ignite: false, cool: false, dry: false, boom: false, tier: 0, turbo: 0 };
	let surge = 0;
	// How big the flame burns (0 to 1): as the booster asks at once as it lights, dying down after
	// it's let go (see FLAME_FALL); how long it has left to cough (see COUGH); and how far into
	// overdrive it is (0 to 1).
	let lit = 0;
	let cough = 0;
	let hot = 0;
	// A boost pad driven over lights the vehicle up: a glow over all of it, drawn over it.
	const padFlash = new Sprite( new SpriteMaterial( { map: soft, color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false } ) );
	padFlash.name = 'pad-flash';
	padFlash.visible = false;
	padFlash.renderOrder = 10;
	padFlash.raycast = () => {};
	root.add( padFlash );
	let padFlashLeft = 0;
	// Every batch of quads made above, to be told where the ground is.
	const batches = [];
	root.traverse( o => o.userData.batch && batches.push( o.userData.batch ) );
	// What falls in them falls with the world's gravity (m/s², the batches' unit), as the pools'
	// sparks do: set again each frame from the effects' (see update), for a ghost's fx made once.
	for ( const batch of batches ) batch.gravity = GRAVITY * ( effects.gravity ?? gravity );
	// What the style and the supersonic effects are told each frame (see drive-boosts.js): one
	// object, filled in again each time.
	const frame = {
		pivot: null, size: null, velocity: new Vector3(), power: 0, grounded: true, dt: 0, clock: 0, scale: 1, hot: 0, lit: 0, dry: false,
		calm: false, detail: 1, air: true, gravity: 1,
		nozzle: new Vector3(), lastNozzle: new Vector3(), back: new Vector3(), up: new Vector3(), right: new Vector3(), middle: new Vector3(),
		// On its wheels, a point a little over the ground under it, for the batches' floor (see FLOOR).
		ground: new Vector3(),
	};
	let framed = false;

	const smoke = pool( SMOKE_POOL, () => new SpriteMaterial( { map: soft, color: 0xdedede, transparent: true, depthWrite: false } ) );
	// The tyres' dust grains, made only on a world of loose dust (another world's colour; the Earth's
	// dust is the landing's, drive-crash.js, not the tyres').
	let grains = null;
	const sparks = pool( SPARK_POOL, () => new SpriteMaterial( { map: glow, color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false } ) );
	// What crashing looks like (drive-crash.js): its sparks, rings and dust (another world's colour).
	const crashes = createCrashes( root, effects, { dust: tyres } );
	// Bits knocked off: little boxes in one draw, each its own size and colour, written in place.
	const debrisMesh = new InstancedMesh( new BoxGeometry( 1, 1, 1 ), new MeshStandardMaterial( { roughness: 0.5, metalness: 0.3 } ), DEBRIS_POOL );
	debrisMesh.name = 'drive-debris';
	debrisMesh.instanceMatrix.setUsage( DynamicDrawUsage );
	debrisMesh.instanceColor = new InstancedBufferAttribute( new Float32Array( DEBRIS_POOL * 3 ), 3 );
	debrisMesh.count = 0;
	debrisMesh.visible = false;
	// Its bits are all over the place; it's never far from the vehicle.
	debrisMesh.frustumCulled = false;
	debrisMesh.raycast = () => {};
	root.add( debrisMesh );
	const debris = Array.from( { length: DEBRIS_POOL }, () => ( { age: Infinity, life: DEBRIS_LIFE, position: new Vector3(), velocity: new Vector3(), turn: new Vector3(), spin: new Vector3(), size: new Vector3(), floor: 0, bounces: 0 } ) );
	debrisMesh.userData.items = debris;
	let nextDebris = 0;
	// Where the ground is for the bits (and the crash's sparks) to bounce on: under its wheels the
	// last time it was on them (null till then). And how much is left of a hard hit's hitch (s).
	let groundY = null;
	let hitchLeft = 0;

	// The trail, made only if there is one: its own pool, or a ribbon.
	const trailKind = trail?.kind;
	const trailSmoke = trailKind === 'smoke' ? pool( SMOKE_TRAIL_POOL, () => new SpriteMaterial( { map: soft, color: 0xffffff, transparent: true, depthWrite: false } ) ) : null;
	const sparkles = trailKind === 'sparkle' ? pool( SPARKLE_POOL, () => new SpriteMaterial( { map: twinkle, color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false } ) ) : null;
	const fire = trailKind === 'fire' ? pool( FIRE_POOL, () => new SpriteMaterial( { map: glow, color: 0xffffff, transparent: true, blending: AdditiveBlending, depthWrite: false } ) ) : null;
	const shootingStars = trailKind === 'stars' ? pool( STAR_POOL, () => new SpriteMaterial( { map: shooting, color: 0xffffff, transparent: true, depthWrite: false } ) ) : null;
	const ribbon = trailKind === 'ribbon' ? makeRibbon( root, RAINBOW ) : trailKind === 'neon' ? makeRibbon( root, NEON ) : null;
	const smokeColour = new Color( trail?.colour ?? 0xffffff );
	// A jump's two streams of light: in its boost's colour if it has one of its own, or an ice blue (the
	// plain flame's orange looks like tail lights).
	const airTint = new Color().copy( tint );
	if ( ! style && flameName === 'orange' ) airTint.set( AIR_TINT );
	const airTrails = createAirTrails( root, airTint );

	// Blender's flame, smoke and fire (drive-fx-art.js), on in place of these as soon as they've
	// loaded: what runs the flame's licks down it (outer, core), and whether the puffs are dressed.
	const art = fxArt();
	let licks = null;
	const puffed = { smoke: false, fire: false };
	function dress() {

		if ( ! licks && art.flame ) {

			licks = [
				dressFlame( outer, art.flame.outer, art.flame.map, { licks: 1, speed: 2.2, turn: 0.15 } ),
				dressFlame( inner, art.flame.core, art.flame.map, { licks: 0.4, speed: 3.1, turn: - 0.25, repeat: 1 } ),
			];

		}

		for ( const [ kind, pools ] of [ [ 'smoke', [ smoke, trailSmoke ] ], [ 'fire', [ fire ] ] ] ) {

			if ( puffed[ kind ] || ! art[ kind ] ) continue;
			puffed[ kind ] = true;
			for ( const from of pools ) from?.items.forEach( ( item, i ) => dressPuff( item.sprite, art[ kind ], i ) );

		}

	}

	dress();

	// Water, made only if there is any: droplets and spray (sprites, drawn as they are rather than
	// added, so they're white in daylight rather than glowing), and the foam on the surface.
	const drops = water ? pool( DROP_POOL, () => new SpriteMaterial( { map: soft, color: 0xffffff, transparent: true, depthWrite: false } ) ) : null;
	const mist = water ? pool( MIST_POOL, () => new SpriteMaterial( { map: soft, color: 0xffffff, transparent: true, depthWrite: false } ) ) : null;
	const surface = water ? makeFoam( root ) : null;
	let bubbleDue = 0;
	let rippleDue = 0;
	let sprayDue = 0;

	function pool( size, material ) {

		const items = [];
		for ( let i = 0; i < size; i ++ ) {

			const sprite = new Sprite( material() );
			sprite.visible = false;
			sprite.raycast = () => {};
			root.add( sprite );
			items.push( { sprite, age: Infinity, life: 1, velocity: new Vector3(), size: 1, grow: 0, fall: 0, twinkle: 0, spin: 0 } );

		}

		return { items, next: 0 };

	}

	// `fall`: the share of gravity it falls with (a hit's sparks), 0 for what floats or rises.
	// `twinkle`: a sparkle's twinkle, by a phase of its own (0 for none). Returns the item, which
	// turns at its `spin` (rad/s; none unless it's given one).
	function emit( from, at, velocity, life, size, grow, colour, fall = 0, twinkle = 0 ) {

		const item = from.items[ from.next ];
		from.next = ( from.next + 1 ) % from.items.length;
		item.sprite.position.copy( at );
		item.velocity.copy( velocity );
		item.age = 0;
		item.life = life;
		item.size = size;
		item.grow = grow;
		item.fall = fall;
		item.twinkle = twinkle;
		item.spin = 0;
		item.sprite.material.color.set( colour );
		item.sprite.visible = true;
		return item;

	}

	function age( from, dt, fade ) {

		for ( const item of from.items ) {

			if ( item.age >= item.life ) continue;
			item.age += dt;
			if ( item.age >= item.life ) {

				item.sprite.visible = false;
				continue;

			}

			const t = item.age / item.life;
			item.velocity.y -= GRAVITY * gravity * item.fall * dt;
			item.sprite.position.addScaledVector( item.velocity, dt );
			const twinkle = item.twinkle ? 0.55 + 0.45 * Math.sin( item.age * 38 + item.twinkle ) : 1;
			item.sprite.scale.setScalar( ( item.size + item.grow * t ) * twinkle );
			item.sprite.material.opacity = fade * ( 1 - t );
			if ( item.spin ) item.sprite.material.rotation += item.spin * dt;

		}

	}

	// Bits fly, tumble, bounce twice off the ground under them (at the world's gravity, read each
	// frame: a ghost's fx is made once, wherever it was) and lie there, shrinking away at the end.
	// Only the live ones are written, up to the last of them.
	function ageDebris( dt ) {

		const g = GRAVITY * ( effects.gravity ?? gravity );
		let last = - 1;
		for ( let i = 0; i < debris.length; i ++ ) {

			const item = debris[ i ];
			if ( item.age >= item.life ) continue;
			item.age += dt;
			if ( item.age >= item.life ) continue;
			last = i;
			const { position, velocity, spin, turn } = item;
			velocity.y -= g * dt;
			position.addScaledVector( velocity, dt );
			if ( position.y < item.floor ) {

				position.y = item.floor;
				if ( item.bounces < 2 ) {

					item.bounces ++;
					velocity.set( velocity.x * 0.5, Math.abs( velocity.y ) * DEBRIS_BOUNCE, velocity.z * 0.5 );
					spin.multiplyScalar( 0.5 );

				} else {

					// Down for good: it skids to a stop and lies still.
					velocity.set( velocity.x * Math.max( 0, 1 - 6 * dt ), 0, velocity.z * Math.max( 0, 1 - 6 * dt ) );
					spin.multiplyScalar( Math.max( 0, 1 - 8 * dt ) );

				}

			}

			turn.addScaledVector( spin, dt );

		}

		for ( let i = 0; i <= last; i ++ ) {

			const item = debris[ i ];
			const left = item.age < item.life ? ( item.life - item.age ) / ( item.life * DEBRIS_FADE ) : 0;
			_scale.copy( item.size ).multiplyScalar( Math.min( 1, left ) );
			_q.setFromEuler( _euler.set( item.turn.x, item.turn.y, item.turn.z ) );
			debrisMesh.setMatrixAt( i, _matrix.compose( item.position, _q, _scale ) );

		}

		debrisMesh.count = last + 1;
		debrisMesh.visible = last >= 0;
		if ( last >= 0 ) debrisMesh.instanceMatrix.needsUpdate = true;

	}

	// As many of `n` as `detail` asks for (fewer on a phone), at least one.
	function count( n ) {

		return Math.max( 1, Math.round( n * ( effects.detail ?? 1 ) ) );

	}

	// `bits` bits knocked off `at` (world) out from `normal` at about `speed` (m/s), up at most
	// `rise` m/s, onto the ground at `floor` (a height, world). The glass among them glints as it
	// flies (drive-crash.js).
	function knock( at, normal, bits, speed, rise, floor ) {

		const g = Math.max( 0.05, effects.gravity ?? gravity );
		for ( let i = 0; i < bits; i ++ ) {

			const index = nextDebris;
			const item = debris[ index ];
			nextDebris = ( nextDebris + 1 ) % debris.length;
			item.position.copy( at );
			spray( normal, speed, 1, item.velocity );
			item.velocity.y = Math.min( item.velocity.y, rise );
			item.spin.set( Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 ).multiplyScalar( 24 );
			item.turn.set( Math.random(), Math.random(), Math.random() ).multiplyScalar( Math.PI );
			const pick = Math.random();
			let kind = 0;
			while ( pick >= DEBRIS_MIX[ kind ][ 0 ] && kind < DEBRIS_MIX.length - 1 ) kind ++;
			// Bodywork's panels flat and wide, trim chunky, glass in little chips.
			const big = kind === 2 ? 0.5 : 1;
			item.size.set( ( 0.06 + Math.random() * 0.12 ) * big, ( kind === 0 ? 0.02 : 0.04 ) + Math.random() * 0.04, ( 0.06 + Math.random() * 0.14 ) * big );
			item.floor = floor + item.size.y / 2;
			item.bounces = 0;
			item.age = 0;
			// In low gravity they fly in long slow arcs, so they last longer to come down.
			item.life = Math.min( DEBRIS_LONGEST, DEBRIS_LIFE / Math.sqrt( Math.min( 1, g ) ) );
			debrisMesh.setColorAt( index, DEBRIS_MIX[ kind ][ 1 ] );
			if ( kind === 2 ) crashes.glint( at, item.velocity );

		}

		debrisMesh.instanceColor.needsUpdate = true;

	}

	// A random way off a surface facing `normal`, tipped up a little, at about `speed` (m/s).
	function spray( normal, speed, spread, target ) {

		target.set( Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 ).multiplyScalar( 2 * spread ).add( normal ).normalize();
		target.y = Math.abs( target.y ) * 0.8 + 0.3;
		return target.normalize().multiplyScalar( speed * ( 0.5 + Math.random() ) );

	}

	let smokeDue = 0;
	let burnoutDue = 0;
	let dustDue = 0;
	let sparkDue = 0;
	let wiping = false;
	const wipeAt = new Vector3();
	let trailDue = 0;
	let sparkleCount = 0;
	let starCount = 0;
	let flicker = 0;
	const colour = new Color();

	// Where the exhaust is, which ways are back, up and right, and the rest of `frame`.
	function setFrame( pivot, size, velocity, power, grounded, dt ) {

		frame.pivot = pivot;
		frame.size = size;
		frame.velocity.copy( velocity );
		frame.power = power;
		frame.grounded = grounded;
		frame.dt = dt;
		frame.clock = flicker;
		frame.scale = Math.max( 0.35, Math.min( size.width, size.height ) * 0.45 ) / 0.45;
		// What the visitor asked for and where it is (see EFFECTS), read each frame, as a ghost's fx is
		// made once: less motion, how many particles, whether there's air, and the world's gravity.
		frame.calm = !! effects.calm;
		frame.detail = effects.detail ?? 1;
		frame.air = effects.air !== false;
		frame.gravity = effects.gravity ?? gravity;
		frame.lastNozzle.copy( frame.nozzle );
		pivot.localToWorld( frame.nozzle.set( 0, size.height * 0.33 / size.scale, ( size.rear + 0.02 ) / size.scale ) );
		pivot.localToWorld( frame.middle.set( 0, size.height * 0.5 / size.scale, ( size.rear - ( size.length ?? size.rear * 2 ) / 2 ) / size.scale ) );
		// Its own axes, turned as it is: it faces -Z.
		pivot.getWorldQuaternion( _q );
		frame.back.set( 0, 0, 1 ).applyQuaternion( _q );
		frame.up.set( 0, 1, 0 ).applyQuaternion( _q );
		frame.right.set( 1, 0, 0 ).applyQuaternion( _q );
		// The first frame has no frame before it.
		if ( ! framed ) frame.lastNozzle.copy( frame.nozzle );
		framed = true;

	}

	// What's due to go off (see `due`), now that `frame` says where the vehicle is: the bursts, and
	// its style's own as the booster lights. `wheels`: its rear tyres, in its own frame.
	function goOff( wheels ) {

		if ( due.ignite ) {

			// The rainbow flame flashes in whatever colour it's burning in now.
			if ( hued ) tint.setHSL( flicker / RAINBOW_TURN % 1, 1, 0.65 );
			bursts.ignite( frame, tint, !! effects.calm );
			style?.ignite( frame, effects.detail ?? 1, !! effects.calm );
			surge = 1;
			cough = 0;

		}

		if ( due.cool ) {

			// The rainbow flame cools from whatever colour it was burning in when it was cut.
			if ( hued ) tint.setHSL( flicker / RAINBOW_TURN % 1, 1, 0.65 );
			bursts.cool( frame, tint, ember?.ember, ember?.ash );
			// Run dry, it coughs out (not for a visitor asking for less motion: that's flashing).
			if ( due.dry && ! effects.calm ) cough = COUGH_TIME;
			// And the style lets go its own way (or sputters out, run dry).
			style?.cool( frame, due.dry, effects.detail ?? 1, !! effects.calm );

		}

		// The boom, round it where it is now, and the flame giving a fat surge with it.
		if ( due.boom ) {

			sonic.boom( frame, Math.max( frame.size.width, frame.size.height ), !! effects.calm );
			surge = Math.max( surge, 0.8 );

		}

		if ( due.tier && wheels.length >= 2 ) {

			for ( let i = 0; i < 2; i ++ ) frame.pivot.localToWorld( _tyres[ i ].copy( wheels[ i ] ) );
			bursts.tier( frame, due.tier, _tyres );

		}

		if ( due.turbo ) {

			bursts.turbo( frame, due.turbo );
			surge = Math.max( surge, 0.4 + 0.15 * due.turbo );

		}

		due.ignite = due.cool = due.dry = due.boom = false;
		due.tier = due.turbo = 0;

	}

	// The trail, while it boosts or flies (`power` over 0): puffs, sparkles, tongues of fire or stars
	// left behind the back of it, drifting a little after it, or a ribbon drawn out from across its
	// back. `preview`: on the Garage's turntable.
	function updateTrail( pivot, size, velocity, power, dt, preview ) {

		if ( ribbon ) {

			// On the turntable, which never moves it, every point would be laid in the same spot and
			// the ribbon folded up into a short arc behind it: they're carried back out of its back
			// instead, as if it drove on (see RIBBON_SHOW), so it's shown drawn out as it is on the
			// road. Nowhere else: stopped on the road, against a wall or hovering, it isn't going
			// anywhere, and folds up as a ribbon laid in one spot does.
			ribbon.update( pivot, size, power, dt, preview ? _v.copy( frame.back ).multiplyScalar( RIBBON_SHOW * ( size.length ?? size.rear * 2 ) ) : null );
			return;

		}

		const from = trailSmoke ?? sparkles ?? fire ?? shootingStars;
		if ( ! from ) return;
		if ( power > 0 ) {

			trailDue -= dt;
			const step = trailSmoke ? SMOKE_TRAIL_STEP : sparkles ? SPARKLE_STEP : fire ? FIRE_STEP : STAR_STEP;
			while ( trailDue <= 0 ) {

				trailDue += step;
				// Somewhere across the back of it, a little behind.
				const across = ( Math.random() - 0.5 ) * size.width * 0.7;
				const up = size.height * ( sparkles ? 0.2 + Math.random() * 0.5 : 0.35 );
				pivot.localToWorld( _p.set( across / size.scale, up / size.scale, ( size.rear + 0.15 ) / size.scale ) );
				if ( trailSmoke ) {

					_v.set( ( Math.random() - 0.5 ) * 0.6, 0.3 + Math.random() * 0.4, ( Math.random() - 0.5 ) * 0.6 ).addScaledVector( velocity, 0.2 );
					emit( trailSmoke, _p, _v, SMOKE_TRAIL_LIFE, 0.55 + size.width * 0.2, 1.6 + size.width * 0.5, smokeColour );

				} else if ( sparkles ) {

					_v.set( ( Math.random() - 0.5 ) * 1.2, ( Math.random() - 0.3 ) * 1.2, ( Math.random() - 0.5 ) * 1.2 ).addScaledVector( velocity, 0.15 );
					emit( sparkles, _p, _v, SPARKLE_LIFE * ( 0.6 + Math.random() * 0.6 ), 0.16 + Math.random() * 0.18, 0, SPARKLE_COLOURS[ sparkleCount ++ % SPARKLE_COLOURS.length ], 0.12, 1 + Math.random() * 6 );

				} else if ( fire ) {

					// Licking up off it and left behind, a little after it.
					_v.set( ( Math.random() - 0.5 ) * 0.8, 0.8 + Math.random() * 0.8, ( Math.random() - 0.5 ) * 0.8 ).addScaledVector( velocity, 0.3 );
					emit( fire, _p, _v, FIRE_LIFE * ( 0.7 + Math.random() * 0.5 ), 0.35 + size.width * 0.12, 0.25 + size.width * 0.15, FIRE_COLOURS[ 0 ] );

				} else {

					// Tossed up off it, spinning one way or the other, and falling away behind.
					_v.set( ( Math.random() - 0.5 ) * 1.6, 1.5 + Math.random() * 1.5, ( Math.random() - 0.5 ) * 1.6 ).addScaledVector( velocity, 0.35 );
					const star = emit( shootingStars, _p, _v, STAR_LIFE * ( 0.8 + Math.random() * 0.4 ), 0.26 + size.width * 0.05, - 0.16, STAR_COLOURS[ starCount ++ % STAR_COLOURS.length ], 0.5 );
					star.spin = ( Math.random() < 0.5 ? - 1 : 1 ) * ( 3 + Math.random() * 3 );

				}

			}

		} else trailDue = 0;

		age( from, dt, trailSmoke ? 0.8 : 1 );
		// Fire cools as it goes, from gold through orange to red.
		if ( fire ) for ( const item of fire.items ) {

			if ( item.age >= item.life ) continue;
			const t = item.age / item.life * ( FIRE_COLOURS.length - 1 );
			const i = Math.min( Math.floor( t ), FIRE_COLOURS.length - 2 );
			item.sprite.material.color.lerpColors( FIRE_COLOURS[ i ], FIRE_COLOURS[ i + 1 ], t - i );

		}

	}

	// In the water: foam bubbling up round it as it sinks (`state.sinking`), or a hovercraft's spray
	// thrown up behind it (`state.spray`, 0 to 1 by its speed), on the surface at `state.level`.
	function updateWater( pivot, size, velocity, state, dt ) {

		if ( state?.sinking ) {

			rippleDue -= dt;
			if ( rippleDue <= 0 ) {

				rippleDue += RIPPLE_STEP;
				surface.ripple( _p.copy( frame.middle ).setY( state.level ), size.width );

			}

			bubbleDue -= dt;
			while ( bubbleDue <= 0 ) {

				bubbleDue += BUBBLE_STEP;
				const angle = Math.random() * Math.PI * 2;
				const reach = ( 0.35 + Math.random() * 0.45 ) * Math.max( size.width, size.length ) * 0.6;
				_p.set( Math.cos( angle ) * reach, 0, Math.sin( angle ) * reach ).add( frame.middle ).setY( state.level + 0.15 );
				_v.set( ( Math.random() - 0.5 ) * 0.5, 0.3 + Math.random() * 0.6, ( Math.random() - 0.5 ) * 0.5 );
				emit( mist, _p, _v, 0.9, 0.25 + Math.random() * 0.3, 0.8, 0xffffff );

			}

		} else {

			// The splash's own ring comes first; then a ripple each time it bobs.
			bubbleDue = 0;
			rippleDue = RIPPLE_STEP;

		}

		const spray = state?.spray ?? 0;
		if ( spray > 0 ) {

			sprayDue -= dt * spray;
			while ( sprayDue <= 0 ) {

				sprayDue += SPRAY_STEP;
				// Off the skirt across its back, thrown up and back a little after it.
				const across = ( Math.random() - 0.5 ) * size.width * 0.9;
				pivot.localToWorld( _p.set( across / size.scale, 0, ( size.rear + 0.1 ) / size.scale ) ).setY( state.level + 0.15 );
				_v.set( ( Math.random() - 0.5 ) * 2, 1 + Math.random() * 2.5 * spray, ( Math.random() - 0.5 ) * 2 ).addScaledVector( velocity, 0.55 );
				if ( Math.random() < 0.45 ) emit( mist, _p, _v, 0.9, 0.5, 1.8, 0xffffff, 0.15 );
				else emit( drops, _p, _v, 0.8, 0.1 + Math.random() * 0.12, 0, WATER_COLOURS[ Math.floor( Math.random() * WATER_COLOURS.length ) ], 1 );

			}

		} else sprayDue = 0;

		age( drops, dt, 0.95 );
		age( mist, dt, 0.45 );
		surface.update( dt );

	}

	return {

		// Each frame, with the vehicle's pivot and size and what it's doing:
		// { jumping: in the air off a jump (not flying), pivot, size: { width, height, length, rear, scale }, wheels: [ local points of the rear
		// tyres on the ground ], velocity: its own (m/s, world), flame: 0..1 (booster 1, a drift
		// boost less), drifting, level: 0..3, scrape: { at, normal } where it's scraping along a wall
		// (world) or null, grounded (on its wheels: ink is left on the road), supersonic, water: null
		// or in it, { level: the surface's height (world), sinking, spray: 0..1 }, burnout: 0..1, how
		// hard its rear tyres spin floored from a standstill, preview: on the Garage's turntable (a
		// ribbon trail's drawn out there as if it drove on), dt }.
		update( { pivot, size, wheels, velocity, flame: power, trail: trailPower = 0, drifting, level, scrape = null, grounded = true, supersonic = false, jumping = false, water: wet = null, burnout = 0, dusty = null, dustColour: thrown = null, loose = 0, preview = false, dt } ) {

			flicker += dt;
			setFrame( pivot, size, velocity, power, grounded, dt );
			// The lower of its rear tyres, which stay down as it leans back (drive.js leans it about
			// the wheels on the low side), a few centimetres over the ground.
			if ( wheels.length ) {

				pivot.localToWorld( frame.ground.copy( wheels[ 0 ] ) );
				pivot.localToWorld( _p.copy( wheels[ wheels.length - 1 ] ) );
				if ( _p.dot( frame.up ) < frame.ground.dot( frame.up ) ) frame.ground.copy( _p );

			} else pivot.getWorldPosition( frame.ground );

			for ( const batch of batches ) batch.floor( grounded ? frame.ground : null, frame.up, FLOOR.soft * frame.scale, FLOOR.reach * frame.scale );
			// Overdrive heating the flame, eased as the view's warp is.
			hot += ( ( supersonic ? 1 : 0 ) - hot ) * Math.min( 1, dt * OVERDRIVE_EASE );
			if ( hot < 0.001 ) hot = 0;
			frame.hot = hot;
			// The world's gravity, read each frame (a ghost's fx is made once, wherever it was): every
			// batch's (the supersonic effects' too), and the bursts' and the style's own.
			for ( const batch of batches ) batch.gravity = GRAVITY * frame.gravity;
			bursts.gravity = frame.gravity;
			if ( style ) style.gravity = frame.gravity;
			// A boom asked for while it was out of sight (a ghost's) goes off only if it's still
			// supersonic, never late once it isn't.
			if ( ! supersonic ) due.boom = false;
			goOff( wheels );
			// The flame lights at once, and dies down once it's let go; coughing, it misfires. Worked
			// out before the style's frame, which dies down and coughs with it (frame.lit, frame.dry).
			if ( power >= lit ) lit = power;
			else lit = Math.max( power, lit * Math.exp( - FLAME_FALL * dt ) );
			if ( lit < 0.01 ) lit = 0;
			let burn = lit;
			if ( cough > 0 ) {

				cough = Math.max( 0, cough - dt );
				burn = Math.max( power, COUGH[ Math.min( COUGH.length - 1, Math.floor( ( 1 - cough / COUGH_TIME ) * COUGH.length ) ) ] );

			}

			frame.lit = burn;
			frame.dry = cough > 0;
			bursts.update( frame );
			style?.update( frame );
			sonic.update( frame );
			surge *= Math.exp( - SURGE_FADE * dt );

			flame.visible = burn > 0.01 && ( ! style || !! styled );
			if ( flame.visible && rainbow && ! style ) {

				const hue = flicker / RAINBOW_TURN % 1;
				outer.material.color.setHSL( hue, 1, 0.55 );
				halo.material.color.setHSL( ( hue + 0.08 ) % 1, 1, 0.65 );

			}

			if ( ! licks || ! puffed.smoke || ! puffed.fire ) dress();
			if ( flame.visible ) {

				if ( licks ) for ( const run of licks ) run( dt );
				// Behind the rear, a third of the way up, sized to the vehicle and pointing back.
				const scale = Math.max( 0.35, Math.min( size.width, size.height ) * 0.45 );
				pivot.localToWorld( flame.position.set( 0, size.height * 0.33 / size.scale, ( size.rear + 0.02 ) / size.scale ) );
				pivot.getWorldQuaternion( flame.quaternion );
				// A style's flame may burn longer or shorter, and flicker more wildly; any flame flickers
				// harder the harder it burns, and pops as it lights (surge). In overdrive (hot) its
				// flicker steadies into a hard roar and it burns longer and a little narrower, its core
				// near white and solid (a deep colour's less so, so a red flame stays red); with no air
				// round it (the Moon), a rocket's plume in a vacuum: wider and fainter, no longer. A
				// longer flame still sits in its bounds (see above).
				const air = effects.air !== false;
				const wild = ( styled?.flicker ?? 1 ) * ( 1 - 0.6 * hot );
				const flutter = Math.abs( Math.sin( flicker * 47 * wild ) * Math.sin( flicker * 31 * wild ) );
				const steady = 0.85 + 0.3 * wild * flutter;
				const jitter = steady + 0.18 * wild * burn * flutter + 0.08 * burn * Math.sin( flicker * 83 );
				// (A style's deep cone, drawn over the scene, hardly pops: at overdrive's boom it would
				// shoot out as a long solid stick down the view.)
				const pop = 1 + SURGE * surge * ( deep && style ? 0.25 : 1 );
				const swell = 1 + 0.35 * surge;
				const width = air ? 1 - 0.1 * hot : 1 + 0.5 * hot;
				// (A style's deep cone, drawn over the scene, burns shorter in overdrive instead: its own
				// ragged tongues and fireballs carry the overdrive there, not a long solid stick.)
				const reach = deep && style ? 1 - 0.3 * hot : air ? 1 + 0.3 * hot : 1;
				// (And its flicker shows in how bright it burns more than how long: a wild one's peaks
				// would throw it out down the view.)
				const stretch = deep && style ? Math.min( jitter, 1.1 ) : jitter;
				flame.scale.set( scale * burn * swell * width, scale * burn * swell * width, scale * ( 0.6 + burn * 2.6 ) * stretch * ( styled?.length ?? 1 ) * pop * reach );
				// (A style's deep cone thins out in overdrive too, so it stays fire rather than a solid stick.)
				outer.material.opacity = Math.min( 1, 0.25 + 0.35 * jitter + 0.3 * surge * ( deep && style ? 0.3 : 1 ) + 0.15 * hot ) * ( air ? 1 : 1 - 0.4 * hot ) * ( deep && style ? 1 - 0.6 * hot : 1 );
				inner.material.opacity = 0.9 + 0.1 * hot;
				// (The rainbow's core is white already.)
				if ( ! hued ) inner.material.color.lerpColors( core, WHITE_HOT, hot * ( deep ? 0.35 : 0.8 ) );
				// The glow is as big as it always was, however hard the flame flickers or pops (any bigger,
				// a sprite this low is cut off by the ground): only brighter as it lights. The bursts'
				// flash, which fades out down to the ground, makes the light.
				halo.scale.setScalar( 1.6 * steady / swell );
				halo.material.opacity = Math.min( 1, 0.75 * burn + 0.25 * surge );

			}

			// A boost pad's flash over the vehicle.
			if ( padFlashLeft > 0 ) {

				padFlashLeft = Math.max( 0, padFlashLeft - dt );
				const t = 1 - padFlashLeft / PAD_FLASH;
				padFlash.position.copy( frame.middle );
				padFlash.scale.setScalar( Math.max( size.length ?? size.width, size.width ) * ( 1.15 + 0.35 * t ) );
				padFlash.material.opacity = 0.7 * Math.min( 1, t * 8 ) * ( 1 - t ) ** 2;

			}

			padFlash.visible = padFlashLeft > 0;

			// Floored from a standstill: smoke off the rear tyres as they spin, thick at first.
			if ( burnout > 0.02 && grounded ) {

				burnoutDue -= dt * burnout;
				while ( burnoutDue <= 0 ) {

					burnoutDue += BURNOUT_STEP;
					for ( const wheel of wheels ) {

						pivot.localToWorld( _p.copy( wheel ) ).y += 0.15;
						_v.set( ( Math.random() - 0.5 ) * 1.2, 0.3 + Math.random() * 0.4, ( Math.random() - 0.5 ) * 1.2 ).addScaledVector( frame.back, 0.8 ).addScaledVector( velocity, 0.5 );
						emit( smoke, _p, _v, SMOKE_LIFE, 0.3 + 0.2 * burnout, 1.3, tyres ?? 0xe8e8e8 );

					}

				}

			} else burnoutDue = 0;

			// On a far world's dust, it's thrown up off the rear tyres as they roll: low and thin rolling
			// straight, thicker and higher sliding (a Space drift's own puffs are below).
			const speed = velocity.length();
			if ( dusty !== null && grounded && ! drifting && speed > 2 ) {

				dustDue -= dt * Math.min( 1, speed / DUST_FULL ) * ( 0.33 + 0.67 * dusty ) * ( effects.detail ?? 1 ) * ( effects.calm ? 0.5 : 1 );
				while ( dustDue <= 0 ) {

					dustDue += DUST_STEP;
					// (Off a street onto grass or sand, `thrown` the ground's own colour: the haze alone, which
					// costs next to nothing.)
					// (`loose`, 0..1: gravel, which throws stones and a thicker cloud.)
					const stones = thrown === null || loose > 0.2;
					if ( stones ) grains ??= createGrains( root, { size: GRAIN_POOL, colour: thrown ?? tyres ?? DUST, map: soft } );
					const g = GRAVITY * frame.gravity;
					const many = Math.max( 1, Math.round( GRAINS * ( effects.detail ?? 1 ) * ( effects.calm ? 0.5 : 1 ) ) );
					const fling = 0.5 + 0.5 * Math.min( 1, speed / DUST_FULL );
					for ( const wheel of wheels ) {

						pivot.localToWorld( _p.copy( wheel ) ).y += 0.1;
						// A haze only where there's air to hold it (Mars's).
						if ( frame.air ) {

							_v.set( ( Math.random() - 0.5 ) * 0.6, 0.2 + Math.random() * 0.3 + dusty * 0.5, ( Math.random() - 0.5 ) * 0.6 ).addScaledVector( frame.back, 0.6 ).addScaledVector( velocity, 0.3 );
							emit( smoke, _p, _v, SMOKE_LIFE * ( 0.6 + 0.4 * dusty + 0.6 * loose ), 0.25 + 0.35 * dusty + 0.4 * loose, 1.2 + dusty + loose, thrown ?? tyres ?? DUST );

						}

						for ( let i = 0; stones && i < many; i ++ ) {

							// Up, back off the tyre and out to the sides a little, carried on with some of the car's own
							// speed: a fan behind each wheel, higher and wider sliding.
							_v.copy( frame.up ).multiplyScalar( ( 0.8 + 1.6 * Math.random() + 1.2 * dusty ) * fling )
								.addScaledVector( frame.back, ( 0.6 + 1.4 * Math.random() ) * fling )
								.addScaledVector( frame.right, ( Math.random() - 0.5 ) * ( 1.2 + dusty ) )
								.addScaledVector( velocity, 0.45 );
							grains.throw( _p, _v, g );

						}

					}

				}

			} else dustDue = 0;

			// Smoke puffs from the rear tyres while sliding, dragged along a little behind the
			// vehicle and rising and spreading as they fade.
			if ( drifting ) {

				smokeDue -= dt;
				while ( smokeDue <= 0 ) {

					smokeDue += 0.035;
					for ( const wheel of wheels ) {

						// A little over the tyre, so the ground doesn't cut the puff off flat.
						pivot.localToWorld( _p.copy( wheel ) ).y += 0.25;
						_v.set( ( Math.random() - 0.5 ) * 0.8, 0.5 + Math.random() * 0.5, ( Math.random() - 0.5 ) * 0.8 ).addScaledVector( velocity, 0.6 );
						emit( smoke, _p, _v, SMOKE_LIFE, 0.5, 1.8, tyres ?? 0xf2f2f2 );

					}

				}

			}

			// Sparks off the rear tyres once the drift has earned a boost, in that boost's colour.
			if ( drifting && level > 0 ) {

				sparkDue -= dt;
				colour.set( SPARK_COLOURS[ level - 1 ] );
				while ( sparkDue <= 0 ) {

					sparkDue += 0.02;
					for ( const wheel of wheels ) {

						pivot.localToWorld( _p.copy( wheel ) );
						_v.set( ( Math.random() - 0.5 ) * 3, 0.8 + Math.random() * 1.6, ( Math.random() - 0.5 ) * 3 ).addScaledVector( velocity, 0.85 );
						emit( sparks, _p, _v, SPARK_LIFE, 0.16, 0.05, colour );

					}

				}

			}

			// Scraping along a wall: a fountain of sparks off the corner rubbing on it, thrown back
			// along it, a glow there and scuff marks left on the wall (drive-crash.js).
			if ( scrape ) crashes.scrape( scrape, velocity, dt, groundY ?? undefined );

			// Sliding on its roof in a wipeout (see wipe): dust and sparks off it as it goes.
			if ( wiping ) crashes.wipe( wipeAt, velocity, dt );
			wiping = false;

			age( smoke, dt, 0.7 );
			age( sparks, dt, 1 );
			grains?.update( dt );
			// The ground under its wheels, the last time it was on them, for bits and sparks to bounce on.
			if ( grounded ) groundY = frame.ground.y;
			// A hard hit's hitch: the crash's own sparks and bits held nearly still for a moment.
			const crashDt = hitchLeft > 0 ? dt * HITCH_SLOW : dt;
			hitchLeft = Math.max( 0, hitchLeft - dt );
			crashes.gravity = effects.gravity ?? gravity;
			crashes.update( frame, crashDt );
			ageDebris( crashDt );
			updateTrail( pivot, size, velocity, trailPower, dt, preview );
			if ( hued ) airTint.setHSL( flicker / RAINBOW_TURN % 1, 1, 0.6 );
			airTrails.update( pivot, size, velocity.length(), jumping, dt, supersonic && grounded && ! wet ? wheels : null );
			if ( surface ) updateWater( pivot, size, velocity, wet, dt );

		},

		// The sonic boom, going supersonic: shock rings round it in its colour, a flash and a collar
		// of vapour (calmer for a visitor asking for less motion), at the next update, which knows
		// where it is now.
		boom() {

			due.boom = true;

		},

		// The booster lighting: a burst at the exhaust and its flame popping (at the next update).
		ignite() {

			due.ignite = true;
			due.cool = due.dry = false;

		},

		// The booster let go, or run dry (`dry`): the exhaust cools; run dry, the flame coughs out
		// first.
		cool( dry = false ) {

			due.cool = true;
			due.dry = !! dry;

		},

		// A drift's charge level `level` (1 to 3) reached: a burst at its rear tyres.
		tier( level ) {

			due.tier = Math.max( due.tier, level );

		},

		// A drift's mini-turbo let go, of level `level` (1 to 3): a burst out of the exhaust.
		turbo( level ) {

			due.turbo = Math.max( due.turbo, level );

		},

		// A boost pad driven over at `at` (world), `radius` m across, in `colour`: its burst there, and
		// the vehicle lit up for a moment (not when the visitor asked for less motion).
		pickup( at, colour, radius ) {

			bursts.pickup( at, colour, radius, framed ? frame.velocity : undefined );
			if ( effects.calm || ! framed ) return;
			padFlash.material.color.set( colour );
			padFlashLeft = PAD_FLASH;

		},

		// The colour its bursts and its overdrive take on (see `tint` above), or null for a rainbow
		// flame's, which runs through the hues.
		get tint() {

			return hued ? null : tint;

		},

		// How many dust grains off the tyres are flying now (drive-grains.js).
		get grains() {

			return grains?.count ?? 0;

		},

		// How many of the boost style's, the supersonic effects', the bursts' and the crashes'
		// particles are alive, and the most there can be.
		get particles() {

			return {
				alive: ( style?.alive ?? 0 ) + sonic.alive + bursts.alive + crashes.alive,
				budget: ( style?.budget ?? 0 ) + sonic.budget + bursts.budget + crashes.budget,
			};

		},

		// A hit at `at` (world: over where it hit, for the flash) on something facing `normal`, where
		// the vehicle met it at `contact` (world; `at` if not given), `power` 0 to 1 by how hard: the
		// crash's layers (drive-crash.js) and bits knocked off it, bouncing on the ground at `ground`
		// (a height, world: the ground under where it hit, if it's known). Not known, the ground under
		// its wheels the last time it was on them, if that's under where it hit; else a little under it.
		burst( at, normal, power, contact = at, ground = null ) {

			const floor = ground ?? ( groundY !== null && groundY <= contact.y ? groundY : contact.y - 1.2 );
			crashes.hit( at, contact, normal, power, floor );
			_p.copy( contact ).addScaledVector( normal, 0.1 );
			knock( _p, normal, count( 3 + 9 * power ), 2 + 4 * power, 3.5, floor );

		},

		// Hold the crash's sparks and bits nearly still for `seconds` (a hard hit's hitch), so they're
		// seen in one bright moment before they fly. Not for a visitor asking for less motion.
		hitch( seconds ) {

			if ( ! effects.calm ) hitchLeft = Math.max( hitchLeft, seconds );

		},

		// Coming down on its wheels at `at` (world, on the ground), `power` 0 to 1, round a vehicle
		// `width` (m) wide: hard, a ring of dust spreading over the ground and dust thrown out round it
		// (regolith on the Moon), and grit knocked up from a very hard one; `soft`, a small landing, a
		// puff off each rear tyre (`rear`, world, from `at` back to its rear axle).
		dust( at, power, width, soft = false, rear = null ) {

			crashes.land( at, power, width, soft, rear );
			if ( soft || power <= 0.6 ) return;
			knock( _p.copy( at ).setY( at.y + 0.1 ), UP, count( 4 ), 2, 3, at.y );

		},

		// A wipeout slamming down at `at` (world, on the ground), `power` 0 to 1, a vehicle `width` (m)
		// wide sliding the way `slide` (world, along the ground): a ring of dust, dust spreading
		// (regolith on the Moon), sparks skidding off along the ground and a few bits knocked off.
		slam( at, power, width, slide ) {

			_slide.copy( slide ).setY( 0 );
			if ( _slide.lengthSq() < 1e-6 ) _slide.set( 0, 0, 1 );
			crashes.slam( at, power, width, _slide.normalize() );
			knock( _p.copy( at ).setY( at.y + 0.15 ), UP, count( 2 + 2 * power ), 2 + 2 * power, 2.5, at.y );

		},

		// Sliding along on its roof or side in a wipeout, over the ground at `at` (world), this frame:
		// dust and sparks off it as it goes.
		wipe( at ) {

			wiping = true;
			wipeAt.copy( at );

		},

		// Back on its wheels after a wipeout at `at` (world, on the ground), `width` m wide: a puff of
		// dust round its wheels and a thin ring.
		settle( at, width ) {

			crashes.settle( at, width );

		},

		// Coming down in water: a splash at `at` (world, on the surface), `power` 0 to 1 by how hard,
		// round a vehicle `width` (m) wide. Droplets thrown up and out round it and falling back,
		// billows of spray, and on the surface a ring of foam spreading over a patch of foam where it
		// went in (the ripples after it are update's, as it sinks).
		splash( at, power, width ) {

			if ( ! surface ) return;
			const count = Math.round( 50 + 90 * power );
			for ( let i = 0; i < count; i ++ ) {

				const angle = Math.random() * Math.PI * 2;
				const reach = width * ( 0.25 + Math.random() * 0.45 );
				_p.set( Math.cos( angle ) * reach, 0.15, Math.sin( angle ) * reach ).add( at );
				const out = ( 1 + Math.random() * 3 ) * ( 0.6 + power );
				_v.set( Math.cos( angle ) * out, ( 3 + Math.random() * 5 ) * ( 0.5 + power ), Math.sin( angle ) * out );
				emit( drops, _p, _v, DROP_LIFE * ( 0.6 + Math.random() * 0.5 ), 0.12 + Math.random() * 0.22, 0.05, WATER_COLOURS[ i % WATER_COLOURS.length ], 1 );

			}

			const billows = Math.round( 6 + 8 * power );
			for ( let i = 0; i < billows; i ++ ) {

				const angle = i / billows * Math.PI * 2 + Math.random() * 0.4;
				const reach = width * ( 0.2 + Math.random() * 0.4 );
				_p.set( Math.cos( angle ) * reach, 0.3 + Math.random() * 0.4, Math.sin( angle ) * reach ).add( at );
				const out = 0.6 + Math.random() * 1.6;
				_v.set( Math.cos( angle ) * out, ( 1.5 + Math.random() * 3 ) * ( 0.5 + power ), Math.sin( angle ) * out );
				emit( mist, _p, _v, MIST_LIFE * ( 0.7 + Math.random() * 0.5 ), 0.3 + width * 0.15, 0.8 + 1.2 * power, 0xffffff, 0.35 );

			}

			surface.splash( at, power, width );

		},

		// The scene's frame moved (drive.js's transform): everything left behind in it, the smoke, sparks,
		// bits, trails and every batch's particles, carried by `matrix` (turning and moving only), and
		// where the exhaust was a frame ago, or the next frame's would spread its particles along the
		// whole way from where it was before.
		transform( matrix ) {

			_turn.setFromRotationMatrix( matrix );
			for ( const from of [ smoke, sparks, trailSmoke, sparkles, fire, shootingStars, drops, mist ] ) {

				if ( ! from ) continue;
				for ( const item of from.items ) {

					if ( item.age >= item.life ) continue;
					item.sprite.position.applyMatrix4( matrix );
					item.velocity.applyQuaternion( _turn );

				}

			}

			// The bits (one instanced mesh, each its own place and turn, written each frame from these).
			for ( const item of debris ) {

				if ( item.age >= item.life ) continue;
				// Its floor (a height in the scene) as high as it was under it.
				const floor = _p.copy( item.position ).setY( item.floor ).applyMatrix4( matrix ).y;
				item.position.applyMatrix4( matrix );
				_q.setFromEuler( _euler.set( item.turn.x, item.turn.y, item.turn.z ) ).premultiply( _turn );
				_euler.setFromQuaternion( _q );
				item.turn.set( _euler.x, _euler.y, _euler.z );
				item.velocity.applyQuaternion( _turn );
				item.floor = floor;

			}

			grains?.transform( matrix );
			ribbon?.transform( matrix );
			airTrails.transform( matrix );
			surface?.transform( matrix, _turn );
			for ( const point of [ frame.nozzle, frame.lastNozzle, frame.middle, frame.ground ] ) point.applyMatrix4( matrix );
			for ( const batch of batches ) batch.transform( matrix );
			// The crash's sparks, rings and dust (drive-crash.js), not among the batches above; and the
			// ground the bits last bounced on, a height in the old frame, looked for again.
			crashes.transform( matrix );
			groundY = null;

		},

		dispose() {

			world.remove( root );
			root.traverse( o => {

				// Sprites share one geometry across the whole app; the textures are shared too.
				// (So is Blender's flame, drive-fx-art.js's.)
				if ( ! o.isSprite && ! o.geometry?.userData.shared ) o.geometry?.dispose();
				o.material?.dispose();
				// (An instanced mesh's own buffers, the bits', go with it.)
				if ( o.isInstancedMesh ) o.dispose();

			} );

		},

	};

}

// A ribbon (RAINBOW or NEON above): a strip across the back of the vehicle, drawn out behind it as
// it boosts or flies, each point along it fading as it ages. Its colours are bands side by side: the
// rainbow's red on the left to violet on the right, so it reads as a rainbow at any speed and from
// any side (bands of colour along it instead would be one colour across the few metres the chase
// camera sees at speed); the neon streak's a line of light at each side. Its points go round a
// ring, and each frame they're written newest first into buffers made once; the colours are written
// once, and only how faded each point is changes. On the Garage's turntable, its points are carried
// back (see update's `drift`), so it's drawn out behind it all the same, and curves away as the
// turntable turns it, as it would behind a car turning.
function makeRibbon( root, { bands, half: wide, additive } ) {

	// Each band has two edges of its own, so its colour stops sharply at the next one's.
	const row = bands.length * 2;
	const positions = new Float32Array( RIBBON_POINTS * row * 3 );
	const colours = new Float32Array( RIBBON_POINTS * row * 4 );
	const index = [];
	for ( let i = 0; i < RIBBON_POINTS; i ++ ) for ( let band = 0; band < bands.length; band ++ ) {

		const a = i * row + band * 2;
		bands[ band ][ 2 ].toArray( colours, a * 4 );
		bands[ band ][ 2 ].toArray( colours, ( a + 1 ) * 4 );
		if ( i < RIBBON_POINTS - 1 ) index.push( a, a + 1, a + row, a + 1, a + row + 1, a + row );

	}

	const geometry = new BufferGeometry();
	geometry.setIndex( index );
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ).setUsage( DynamicDrawUsage ) );
	geometry.setAttribute( 'color', new BufferAttribute( colours, 4 ).setUsage( DynamicDrawUsage ) );
	geometry.setDrawRange( 0, 0 );
	const mesh = new Mesh( geometry, new MeshBasicMaterial( { vertexColors: true, transparent: true, side: DoubleSide, depthWrite: false, blending: additive ? AdditiveBlending : NormalBlending } ) );
	// Its bounds change every frame; it's never far from the vehicle, which is on screen.
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	mesh.visible = false;
	root.add( mesh );

	const points = Array.from( { length: RIBBON_POINTS }, () => ( { left: new Vector3(), right: new Vector3(), born: - Infinity } ) );
	let head = 0;
	let clock = 0;
	let due = 0;

	// The newest point, across the back of the vehicle as it is now.
	function across( point, pivot, size ) {

		const half = size.width * wide / size.scale;
		const up = size.height * 0.3 / size.scale;
		const back = ( size.rear + 0.05 ) / size.scale;
		pivot.localToWorld( point.left.set( - half, up, back ) );
		pivot.localToWorld( point.right.set( half, up, back ) );

	}

	return {

		mesh,

		// The scene's frame moved: its points carried by `matrix` (see the fx's transform).
		transform( matrix ) {

			for ( const point of points ) {

				point.left.applyMatrix4( matrix );
				point.right.applyMatrix4( matrix );

			}

		},

		// `drift`: on the Garage's turntable, the way (world, m/s) the points laid are carried, or null.
		update( pivot, size, power, dt, drift = null ) {

			clock += dt;
			// The newest is put back on the vehicle below while it's still being laid.
			if ( drift ) for ( const point of points ) {

				if ( clock - point.born > RIBBON_LIFE ) continue;
				point.left.addScaledVector( drift, dt );
				point.right.addScaledVector( drift, dt );

			}

			if ( power > 0 ) {

				due -= dt;
				if ( due <= 0 ) {

					due = RIBBON_STEP;
					head = ( head + 1 ) % RIBBON_POINTS;
					points[ head ].born = clock;

				}

				// Kept on the vehicle until the next point is laid, so the ribbon stays joined to it.
				across( points[ head ], pivot, size );

			} else due = 0;

			let count = 0;
			for ( ; count < RIBBON_POINTS; count ++ ) {

				const point = points[ ( head - count + RIBBON_POINTS ) % RIBBON_POINTS ];
				const age = clock - point.born;
				if ( age > RIBBON_LIFE ) break;
				const fade = 1 - age / RIBBON_LIFE;
				for ( let edge = 0; edge < row; edge ++ ) {

					// Edge 2b and 2b + 1 are band b's left and right.
					const band = bands[ edge >> 1 ];
					const vertex = count * row + edge;
					_across.lerpVectors( point.left, point.right, band[ edge & 1 ] ).toArray( positions, vertex * 3 );
					colours[ vertex * 4 + 3 ] = fade * band[ 3 ];

				}

			}

			mesh.visible = count > 1;
			geometry.setDrawRange( 0, Math.max( 0, count - 1 ) * bands.length * 6 );
			if ( mesh.visible ) {

				geometry.attributes.position.needsUpdate = true;
				geometry.attributes.color.needsUpdate = true;

			}

		},

	};

}

// Foam on the water's surface: rings spreading out from a splash and from a vehicle bobbing in the
// water, and a patch of foam where it went in, each a flat quad (sharing one shape) grown and
// faded in place. A few of each, reused oldest first.
function makeFoam( root ) {

	const { ring, patch } = getWaterTextures();
	const flat = new PlaneGeometry( 2, 2 ).rotateX( - Math.PI / 2 );
	const make = map => {

		// Just over the surface (the world draws with a logarithmic depth buffer, which a polygon
		// offset doesn't move).
		const mesh = new Mesh( flat, new MeshBasicMaterial( { map, transparent: true, depthWrite: false } ) );
		mesh.visible = false;
		mesh.raycast = () => {};
		root.add( mesh );
		return { mesh, age: Infinity, wait: 0, life: 1, from: 1, to: 1, peak: 1 };

	};

	const rings = Array.from( { length: RINGS }, () => make( ring ) );
	const patches = [ make( patch ), make( patch ) ];
	let nextRing = 0;
	let nextPatch = 0;

	// After `wait` s, grow from `from` to `to` m across over `life` s, fading from `peak`.
	function start( item, at, wait, life, from, to, peak ) {

		item.mesh.position.copy( at ).setY( at.y + 0.06 );
		item.mesh.visible = false;
		Object.assign( item, { age: 0, wait, life, from, to, peak } );

	}

	function grow( item, dt ) {

		if ( item.age > item.wait + item.life ) return;
		item.age += dt;
		const t = ( item.age - item.wait ) / item.life;
		item.mesh.visible = t >= 0 && t < 1;
		if ( ! item.mesh.visible ) return;
		item.mesh.scale.setScalar( item.from + ( item.to - item.from ) * ( 1 - ( 1 - t ) ** 2 ) );
		item.mesh.material.opacity = item.peak * ( 1 - t ) * Math.min( 1, t * 8 );

	}

	return {

		splash( at, power, width ) {

			const from = width * 0.55;
			start( rings[ nextRing ], at, 0, RING_LIFE, from, from + RING_REACH + 3 * power, 0.8 );
			nextRing = ( nextRing + 1 ) % rings.length;
			start( patches[ nextPatch ], at, 0, FOAM_LIFE, width * 0.6, width * ( 1.2 + power * 0.4 ), 0.7 );
			nextPatch = ( nextPatch + 1 ) % patches.length;

		},

		// The scene's frame moved: each ring and patch carried by `matrix`, turned by `turn` (see the
		// fx's transform).
		transform( matrix, turn ) {

			for ( const item of [ ...rings, ...patches ] ) {

				item.mesh.position.applyMatrix4( matrix );
				item.mesh.quaternion.premultiply( turn );

			}

		},

		// A smaller ring from a vehicle `width` m wide bobbing at `at`.
		ripple( at, width ) {

			const from = width * 0.5;
			start( rings[ nextRing ], at, 0, RING_LIFE * 0.8, from, from + RIPPLE_REACH, 0.55 );
			nextRing = ( nextRing + 1 ) % rings.length;

		},

		update( dt ) {

			for ( const item of rings ) grow( item, dt );
			for ( const item of patches ) grow( item, dt );

		},

	};

}
