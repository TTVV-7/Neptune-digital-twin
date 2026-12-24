import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	CustomBlending,
	DataTexture,
	EquirectangularReflectionMapping,
	Euler,
	FrontSide,
	Group,
	LinearFilter,
	LinearMipmapLinearFilter,
	MathUtils,
	Matrix4,
	Mesh,
	NoColorSpace,
	OneMinusSrcAlphaFactor,
	Quaternion,
	RGBAFormat,
	RepeatWrapping,
	ShaderMaterial,
	SphereGeometry,
	SrcAlphaFactor,
	SRGBColorSpace,
	TextureLoader,
	UnsignedByteType,
	Vector2,
	Vector3,
	Vector4,
} from 'three';
import { Ellipsoid } from '3d-tiles-renderer';
import { sunShadowGlsl, sunShadowUniforms } from '../drive-sun-shadow.js';
import { BASE_GROUND_GLSL, baseGroundUniforms } from './base-ground.js';
import { COLONY_GROUND_GLSL, colonyGroundUniforms } from './colony-ground.js';
import { useFastRaycast } from '../raycast.js';
import { createGround, noise } from './body-height.js';
import { groundTile, GROUND_TEXELS, marsTile } from './moon-ground.js';
import { moonGround } from './moon-height.js';
import { MOON, WORLDS } from './worlds.js';
import { bakeStars, makeSunSky, makeTwinkles, skyTurn, STAR_MAP } from './sky.js';
import { drawRatio } from './pixels.js';
import { fetchHeights } from './height-pack.js';
import { loadPicture } from './pictures.js';

// A world made in the page (docs/world-drive.md, "The Moon", "Mars", "Vesta" and "Ceres"): a whole
// world to see from space, pick a spot on and drive, made here rather than streamed. Its shapes are
// NASA's (body-height.js: the real heights at a grid of points, and made-up craters and rolling
// ground below that), its colours a mosaic of photographs of the whole world (drive/public/<world>/
// colour.webp, scripts/make-moon.mjs, make-mars.mjs, make-asteroids.mjs, make-mercury.mjs, make-venus.mjs), and what's close by is shaded with fine grit so the ground
// is seen to move under you. What the world is (its size, files and made-up ground) is worlds.js's;
// how it looks (its light, its sky, what hangs in it) is LOOKS's, below.
//
// The ground is a cube of six faces blown up into a sphere, each face a quadtree: a square of 32 × 32
// squares of ground is split into four of half the size where it's near the camera, so it's fine by
// the vehicle (a point every 1.3 m) and coarse far off, down to six squares for the whole world from
// space. Each square is a plain mesh with its own little bounding volume hierarchy (raycast.js), so
// the Driver, Ground and the globe's taps hit it as they hit Google's tiles; its corners are in the
// world's frame (`group`, recentred by main.js as the Earth is, so the place being driven is at the
// origin), each square's points kept round its own middle so they're precise to the millimetre.
// Squares are only in `terrain` (what's raycast) while they're drawn: three.js's raycasts don't look
// at `visible`, and the coarse square under four fine ones would otherwise be hit too. Where a fine
// square meets a coarse one their edges needn't agree: each square has a skirt hanging down from its
// edges that fills the gap.

// How each world looks, here in the page (the Worker needs none of it).
// - horizon: how much lower (m) than under the camera ground may be all the way to a square for
//   the square to count as surely over the horizon (more for a world with deep canyons).
// - shade: the ground's light: the sun's, the light from all round where the sun doesn't reach (from
//   the Earth on the Moon, from the dusty sky on Mars, a little starlight and light off the hills on
//   Vesta and Ceres) as [ r, g, b ], and the share of Lommel-Seeliger's light (how bare dust scatters
//   it: a full Moon's edge as bright as its middle); and `tint`, [ r, g, b ] times the picture's
//   colours (the Viking mosaic's Mars is pinker and bluer than the butterscotch ground the rovers
//   see; Dawn's pictures of Vesta and Ceres are grey and evened out alike, to the Moon's picture's
//   spread, so the tint is what makes Vesta's pale rock a little brighter than the Moon's and
//   Ceres's dark ground darker).
// - haze: on a world with air, how far off (m) its dust hides half of what's there, and its colour,
//   seen from the ground (none from high up); null for none.
// - sky: on a world with air, its sky's colours, overhead and at the horizon, round the sun, and the
//   heights over the ground (m) it fades to space between; null for none (the stars, day and night).
// - sun: where the sun is while dropping in and driving: [ east, north, up ], fixed in the scene,
//   low enough that every rim and rock has its light and its shade.
// - lights: the vehicles' light, the sun's and the sky's ([ sky, ground ] colours, or null to keep
//   the Earth's).
// - air: the glow round the world seen from space (the globe's), its colour and how far it reaches
//   (a share of the radius); null for none.
// - dust: the colour of the dust a landing throws up (drive-fx.js).
// - star: its sun in the sky (sky.js's makeSunSky): { size: its disc's radius as it looks from there
//   (rad), glow: how bright it is next to the Earth's sun (1) }; null where no sun is seen (Venus).
//   The disc is drawn 1.5 times its true size (SUN_SHOWN), so it reads on a phone's screen.
// - inSky: what hangs in its sky: 'earth' (the Moon's, over the near side) or 'phobos' (Mars's
//   nearer moon) or 'mars' (Phobos's, over the side that always faces it), 'charon' (Pluto's, over
//   the side that always faces it), 'pluto' (Charon's, the same), 'saturn' (Enceladus's, the same) or
//   'mars-far' (Deimos's, Mars smaller and farther off than Phobos's), or null.
// - variety: up close, ground of four kinds by where it is (moon-ground.js; the shader's groundKind):
//   `tile`, which tile ('moon', the airless worlds', or 'mars'); `dark`, the picture's brightness
//   (linear, its ground here and some 40 km round) from which it's the dark kind (G) to which it's
//   the bright (B); `rays`, whether ground much brighter than round it is a ray's fine powder.
// The sun's disc is drawn this many times the size it truly looks (look.star).
const SUN_SHOWN = 1.5;

export const LOOKS = {
	moon: {
		horizon: 150,
		// (The light from all round a little blue: the Earth's, full and bright over the near side.)
		shade: { sun: 2.9, ambient: [ 0.034, 0.042, 0.06 ], lommel: 0.15 },
		base: true,
		haze: null,
		sky: null,
		sun: [ - 0.7, - 0.62, 0.34 ],
		lights: { sun: 3, sky: 0.3, colours: null },
		air: null,
		dust: 0xcfc8bc,
		inSky: 'earth',
		star: { size: 0.00465 * SUN_SHOWN, glow: 1 },
		variety: { tile: 'moon', dark: [ 0.14, 0.24 ], rays: true },
	},
	mars: {
		horizon: 400,
		shade: { sun: 2.0, ambient: [ 0.2, 0.135, 0.085 ], lommel: 0.05, tint: [ 1.08, 0.97, 0.78 ] },
		haze: { half: 30000, colour: 0xc7a07a },
		sky: { overhead: 0x8c6a52, horizon: 0xd6b28c, sun: 0xe6ddd0, below: [ 8000, 70000 ] },
		sun: [ - 0.66, - 0.5, 0.56 ],
		lights: { sun: 2.6, sky: 0.75, colours: [ 0xe0b48a, 0x6e4430 ] },
		air: { colour: [ 0.86, 0.6, 0.42 ], reach: 0.012 },
		dust: 0xb87a55,
		inSky: 'phobos',
		star: { size: 0.00306 * SUN_SHOWN, glow: 0.43 },
		// Its own tile (marsTile): rocky plain where the ground is dark, rippled dust where it's
		// bright, layered rock on slopes; no rays (its fresh craters are darker, not brighter).
		// (Your colony's ground there: colony-ground.js.)
		colony: true,
		variety: { tile: 'mars', dark: [ 0.1, 0.16 ], rays: false },
	},
	// The asteroids: no air, so the stars day and night, and a sun smaller and dimmer than ours (2.4
	// and 2.8 times as far off), kept near the Moon's here so the ground can be seen. Their
	// horizons are close and their relief huge for their size (Vesta's ground is 50 km under its
	// sphere in Rheasilvia and 30 km over it), so a square is only surely over the horizon if it's
	// kilometres lower than the ground under the camera all the way.
	vesta: {
		horizon: 3000,
		shade: { sun: 2.2, ambient: [ 0.03, 0.03, 0.03 ], lommel: 0.15, tint: [ 1.06, 1.03, 0.97 ] },
		haze: null,
		sky: null,
		sun: [ - 0.62, - 0.66, 0.42 ],
		lights: { sun: 2.6, sky: 0.2, colours: null },
		air: null,
		dust: 0xb4ab9c,
		inSky: null,
		star: { size: 0.00197 * SUN_SHOWN, glow: 0.18 },
		variety: { tile: 'moon', dark: [ 0.15, 0.25 ], rays: true },
	},
	ceres: {
		horizon: 2000,
		shade: { sun: 2.2, ambient: [ 0.025, 0.025, 0.025 ], lommel: 0.12, tint: [ 0.6, 0.6, 0.62 ] },
		haze: null,
		sky: null,
		sun: [ - 0.72, - 0.55, 0.42 ],
		lights: { sun: 2.6, sky: 0.2, colours: null },
		air: null,
		dust: 0x5f5d59,
		inSky: null,
		star: { size: 0.00168 * SUN_SHOWN, glow: 0.13 },
		variety: { tile: 'moon', dark: [ 0.2, 0.27 ], rays: true },
	},
	// Mercury: no air, so the stars by day, and a sun two and a half times as wide as ours and six
	// times as bright, kept a little brighter than the Moon's here; its dark lava plains and bright
	// rayed craters the Moon's kinds of ground.
	mercury: {
		horizon: 300,
		shade: { sun: 2.4, ambient: [ 0.03, 0.03, 0.03 ], lommel: 0.15, tint: [ 1.0, 0.98, 0.95 ] },
		haze: null,
		sky: null,
		sun: [ - 0.68, - 0.6, 0.42 ],
		lights: { sun: 3.3, sky: 0.25, colours: null },
		air: null,
		dust: 0xa59d92,
		inSky: null,
		star: { size: 0.0119 * SUN_SHOWN, glow: 6.7 },
		variety: { tile: 'moon', dark: [ 0.17, 0.3 ], rays: true },
	},
	// Venus: air ninety times as thick as ours and clouds 50 km deep, so no sun to be seen (the light comes
	// from the whole sky, dim and orange: the clouds take out the blue, as Venera 13's photos show), a
	// haze that hides the far hills, and an orange glow overhead; from space, the globe's glow is the
	// pale yellow of its clouds. Its rock is bare lava, rough and dark.
	venus: {
		horizon: 400,
		shade: { sun: 1.1, ambient: [ 0.2, 0.12, 0.05 ], lommel: 0.02, tint: [ 0.92, 0.72, 0.5 ] },
		haze: { half: 14000, colour: 0xb88446 },
		sky: { overhead: 0x7a4a1e, horizon: 0xc98f4a, sun: 0xdca868, below: [ 8000, 40000 ] },
		sun: [ - 0.55, - 0.45, 0.7 ],
		lights: { sun: 1.2, sky: 1.1, colours: [ 0xf0a85a, 0x4a2a12 ] },
		air: { colour: [ 0.96, 0.86, 0.6 ], reach: 0.015 },
		dust: 0x6e5238,
		inSky: null,
		star: null,
		// The airless worlds' tile (rock and grit, not Mars's rippled dust: Venus's plains are bare lava
		// slabs, as the Venera photos show), with no rays.
		variety: { tile: 'moon', dark: [ 0.12, 0.2 ], rays: false },
	},
	// Phobos: no air, a dark grey rubble pile (it reflects 7 % of the light), the sun Mars's (as far off),
	// and Mars, 42° across, hanging over the side that always faces it. Its horizon is a few hundred
	// metres off and its relief (2.9 km under its sphere to 2.9 over) is a quarter of its radius.
	phobos: {
		horizon: 600,
		shade: { sun: 2.2, ambient: [ 0.035, 0.03, 0.028 ], lommel: 0.12, tint: [ 0.72, 0.68, 0.64 ] },
		haze: null,
		sky: null,
		sun: [ - 0.6, - 0.6, 0.5 ],
		lights: { sun: 2.6, sky: 0.25, colours: null },
		air: null,
		dust: 0x6a625a,
		inSky: 'mars',
		star: { size: 0.00306 * SUN_SHOWN, glow: 0.43 },
		variety: { tile: 'moon', dark: [ 0.16, 0.26 ], rays: false },
	},
	// Pluto: a thin air of nitrogen (a hundred-thousandth of ours), too thin to light the sky, so the
	// stars by day, but layered blue haze round it seen from space; the sun 34 times as far off as
	// ours, a dazzling star rather than a disc (drawn a little bigger and brighter than it is, so it
	// shows), its light a thousandth of ours, kept near the Moon's here so the ground can be seen, and
	// a little blue; Charon over the side that always faces it, 3.5° across. Its picture is coloured
	// already (scripts/make-pluto.mjs: cream ice, red-brown dark ground).
	pluto: {
		horizon: 500,
		shade: { sun: 2.1, ambient: [ 0.03, 0.032, 0.04 ], lommel: 0.1, tint: [ 1.0, 1.0, 1.0 ] },
		haze: null,
		sky: null,
		sun: [ - 0.66, - 0.55, 0.45 ],
		lights: { sun: 2.5, sky: 0.22, colours: null },
		air: { colour: [ 0.45, 0.62, 1.0 ], reach: 0.03 },
		dust: 0xd9c6ad,
		inSky: 'charon',
		star: { size: 0.0003 * SUN_SHOWN, glow: 0.01 },
		// The airless worlds' tile, with its fresh craters' bright rays (fresh ice).
		variety: { tile: 'moon', dark: [ 0.2, 0.4 ], rays: true },
	},
	// Charon: no air, grey water ice, the same far sun, and Pluto, 7° across (fourteen times as wide as
	// the full Moon from the Earth), hanging over the side that always faces it.
	charon: {
		horizon: 1200,
		shade: { sun: 2.2, ambient: [ 0.03, 0.03, 0.033 ], lommel: 0.12, tint: [ 1.0, 1.0, 1.0 ] },
		haze: null,
		sky: null,
		sun: [ - 0.62, - 0.6, 0.45 ],
		lights: { sun: 2.6, sky: 0.22, colours: null },
		air: null,
		dust: 0xb9b6b1,
		inSky: 'pluto',
		star: { size: 0.0003 * SUN_SHOWN, glow: 0.01 },
		variety: { tile: 'moon', dark: [ 0.2, 0.32 ], rays: true },
	},
	// Enceladus: no air (its plumes too thin to make a sky), the whitest ice in the Solar System, under a
	// sun 9.5 times as far as ours (its light a hundredth of ours, kept near the Moon's here, as Pluto's
	// is, so the ground can be seen), and Saturn, 29° across, hanging over the side that always faces it.
	// Its picture is coloured already (scripts/make-enceladus.mjs: blue-white ice).
	enceladus: {
		horizon: 600,
		shade: { sun: 2.0, ambient: [ 0.04, 0.045, 0.055 ], lommel: 0.12, tint: [ 1.0, 1.0, 1.0 ] },
		haze: null,
		sky: null,
		sun: [ - 0.64, - 0.58, 0.48 ],
		lights: { sun: 2.4, sky: 0.25, colours: null },
		air: null,
		dust: 0xe8eef4,
		inSky: 'saturn',
		star: { size: 0.00049 * SUN_SHOWN, glow: 0.05 },
		variety: { tile: 'moon', dark: [ 0.3, 0.45 ], rays: true },
	},
	// Deimos: no air, a dark grey-red rubble pile under deep dust (it reflects 7 % of the light, as
	// Phobos does), the sun Mars's, and Mars, 17° across, over the side that always faces it. Its
	// horizon is a few hundred metres off.
	deimos: {
		horizon: 500,
		shade: { sun: 2.2, ambient: [ 0.035, 0.03, 0.028 ], lommel: 0.12, tint: [ 0.78, 0.72, 0.66 ] },
		haze: null,
		sky: null,
		sun: [ - 0.6, - 0.6, 0.5 ],
		lights: { sun: 2.6, sky: 0.25, colours: null },
		air: null,
		dust: 0x7a6e62,
		inSky: 'mars-far',
		star: { size: 0.00306 * SUN_SHOWN, glow: 0.43 },
		variety: { tile: 'moon', dark: [ 0.16, 0.26 ], rays: false },
	},
	// Bennu: no air, one of the darkest things in the Solar System (it reflects 4 % of the light, as
	// asphalt does), a little nearer the sun than the Earth on average, and nothing in its sky but the
	// stars. Its horizon is a few tens of metres off: the whole asteroid is 490 m across.
	bennu: {
		horizon: 40,
		shade: { sun: 2.4, ambient: [ 0.03, 0.03, 0.03 ], lommel: 0.15, tint: [ 0.62, 0.6, 0.58 ] },
		haze: null,
		sky: null,
		sun: [ - 0.62, - 0.55, 0.52 ],
		lights: { sun: 3, sky: 0.25, colours: null },
		air: null,
		dust: 0x4a4744,
		inSky: null,
		star: { size: 0.0041 * SUN_SHOWN, glow: 0.8 },
		variety: { tile: 'moon', dark: [ 0.16, 0.26 ], rays: false },
	},
};

export const MOON_ELLIPSOID = new Ellipsoid( WORLDS.moon.radius, WORLDS.moon.radius, WORLDS.moon.radius );
export const MOON_RADIUS = WORLDS.moon.radius;

// Squares across each square of ground.
const SEGMENTS = 32;
// The finest squares' points are about this far apart (m).
const FINEST = 1.3;
// A square is split when the camera is nearer its middle than SPLIT times its size, and joined up
// again past JOIN times (a little further, so it doesn't flicker between the two): a point every 1.3
// to 2.6 m 100 m off, every 13 to 26 m a kilometre off. About 14 squares of each size are drawn
// round the camera. Not split when it's surely over the horizon, even for ground the look's
// `horizon` m lower than under the camera all the way (it's still drawn, only coarser).
const SPLIT = 1.2;
const JOIN = 1.4;
// Building squares: this long (ms) a frame at most, more while the loading screen is up.
const BUDGET = 5;
const RUSH = 40;
// The grit close by: a tile of it this many metres across, and a coarser one (each dividing REPEAT,
// below, so neighbouring squares' grit meets); they fade out by this distance (m).
const GRIT = 4;
const GRAVEL = 32;
const GRIT_FAR = 220;
// So the fine grit's 4 m tile doesn't show as a repeat, where it's read is pushed about by the coarse
// grit (WARP: tiles at full coarse grit); and the grit shades the ground as small bumps (BUMP: m of
// height at full grit), but only where each of its texels is under about a pixel: closer, linearly
// filtered, they'd light as flat blocks. Broad patches of lighter and
// darker ground, PATCH m and a smaller PATCH_SMALL m across, PATCH_DEPTH brighter or darker at most,
// are made in each square's points (squareOf: nothing for the shader to do), fading out on squares
// coarser than PATCH_FROM m between points, gone by PATCH_LEVELS levels coarser.
const WARP = 0.37;
const PATCH = 140;
const PATCH_SMALL = 53;
const PATCH_DEPTH = 0.22;
const BUMP = 0.06;
// The grit tile's texels across (gritTexture's size).
const GRIT_TEXELS = 256;
const PATCH_FROM = 8;
const PATCH_LEVELS = 4;
// The Earth in the Moon's sky, over the middle of the near side (0° N 0° E, which always faces it):
// 1.9° across as it really is, drawn at 2.5°, as big as it looks to someone standing there (a body
// low in the sky looks bigger than it is, as the Moon does from the Earth).
const EARTH_ACROSS = 2.5 * MathUtils.DEG2RAD;
// By your Moon base it's a picture's Earth (Tom, 2026-12-23): big and low over the garage as you arrive,
// where a photograph would have it, not nearly overhead where nobody driving ever saw it. It goes back
// up to its true place and size as you drive off (placeInSky's low). East, north, up.
const EARTH_LOW = new Vector3( 0.15, 0.965, 0.18 ).normalize();
const EARTH_LOW_ACROSS = 6.4 * MathUtils.DEG2RAD;
// Its poles on the Moon's north overhead; standing up, tipped a little, low.
const EARTH_TURN = new Quaternion().setFromEuler( new Euler( Math.PI / 2, 0, 0 ) );
const EARTH_LOW_TURN = new Quaternion().setFromEuler( new Euler( 0.2, 2.6, - 0.35 ) );
// Phobos in Mars's sky: 0.21° across overhead (22 km across, 6,000 km up), drawn at 0.32°; it's
// where PHOBOS_AT says in the scene (as the sun is, fixed), lit by the same sun, and only where it
// can be seen at all (it orbits over Mars's equator so low that from past 69° of latitude it's
// always under the horizon).
const PHOBOS_ACROSS = 0.32 * MathUtils.DEG2RAD;
const PHOBOS_AT = [ 0.62, 0.55, 0.56 ];
const PHOBOS_LATITUDE = 69;
// Mars in Phobos's sky, over the point that always faces it (0° N 0° E, its frame's X, as the Earth is
// over the Moon's): 3,390 km in radius and 9,380 km from Phobos's middle, so 42.4° across, eighty
// times as wide as the full Moon from the Earth; its half seen from the far side is under the horizon.
const MARS_ACROSS = 2 * Math.asin( 3389.5 / 9378 );
// Its picture: the orrery's (scripts/make-orrery.mjs: WORLDS.mars.picture made 1024 × 512, 100 KB
// rather than 1 MB), as sharp as Mars needs to be at 42° across on a screen.
const MARS_PICTURE = '/orrery/mars.webp';
// Pluto and Charon face each other for good (each turns once in the 6.4 days they take to go round),
// 19,596 km apart, middle to middle: from Pluto, Charon (606 km in radius) is 3.5° across, over the
// point of Pluto that always faces it (0° N 0° E); from Charon, Pluto (1,188 km) is 7° across, over
// Charon's. Each shows the other the face round its own 0° E. Their pictures are the orrery's.
const CHARON_ACROSS = 2 * Math.asin( 606 / 19596 );
const PLUTO_ACROSS = 2 * Math.asin( 1188.3 / 19596 );
// Saturn from Enceladus, which goes round it 238,042 km from its middle, as the Moon goes round the
// Earth (its 0° E always facing it): 60,268 km in radius at its equator, so 29° across. Enceladus goes
// round in the rings' plane, so they're edge-on from there, a line too thin to draw; its picture is the
// orrery's (scripts/make-orrery.mjs: its bands), its poles on the frame's Z, as Enceladus's are.
const SATURN_ACROSS = 2 * Math.asin( 60268 / 238042 );
// Mars from Deimos, 23,460 km from its middle and always facing it: 16.6° across, a third as wide as
// from Phobos.
const MARS_FROM_DEIMOS = 2 * Math.asin( 3389.5 / 23460 );
// What hangs over a world's 0° N 0° E (its frame's X): { across, picture, colour (till the picture's
// in), glow (its rim, its air's colour: none for none), faces: whether it shows us its own 0° E }.
const OVERHEAD = {
	mars: { across: MARS_ACROSS, picture: MARS_PICTURE, colour: [ 176, 112, 76 ], glow: 0xe0a27a, faces: false },
	charon: { across: CHARON_ACROSS, picture: '/orrery/charon.webp', colour: [ 150, 146, 140 ], glow: 0x000000, faces: true },
	pluto: { across: PLUTO_ACROSS, picture: '/orrery/pluto.webp', colour: [ 200, 170, 140 ], glow: 0x7fa4ff, faces: true },
	'mars-far': { across: MARS_FROM_DEIMOS, picture: MARS_PICTURE, colour: [ 176, 112, 76 ], glow: 0xe0a27a, faces: false },
	saturn: { across: SATURN_ACROSS, picture: '/orrery/saturn.webp', colour: [ 216, 196, 154 ], glow: 0xe8d8a8, faces: false },
};

// Their shapes, one for each way round, shared: every world's are made as the page opens.
const overheadShapes = {};

const _cam = new Vector3();
const _inverse = new Matrix4();
const _a = new Vector3();
const _sun = new Vector3();
const _low = new Vector3();
const _corner = new Vector3();
const _stormColour = new Color();
const _stormTo = new Color();

// The stars and the grit: made the first time a world needs them (the stars are a cube of six
// 1024² faces, 32 MB, which nobody staying on the Earth should pay for), then shared by every world.
let stars = null;
// Whether they're NASA's real ones yet (sky.js's STAR_MAP, asked for once the made-up ones are up and
// baked over them as it comes), in the sky's own frame rather than a world's.
let realSky = false;
let starMap = null;
const grits = {};

function loadStarMap() {

	if ( starMap || ! skyRenderer ) return;
	starMap = loadPicture( STAR_MAP, { colorSpace: SRGBColorSpace } ).then( map => {

		map.generateMipmaps = false;
		map.minFilter = LinearFilter;
		// (The made-up ones' 32 MB let go of before the real ones take theirs, not after.)
		stars?.userData.target?.dispose();
		const real = bakeStars( skyRenderer, map );
		map.dispose();
		stars = real ?? bakeStars( skyRenderer ) ?? starTexture();
		realSky = !! real;

	} ).catch( err => console.error( 'Star map', err?.message ) );

}
// The page's renderer, to bake the stars with (sky.js's bakeStars); without it, they're painted
// (starTexture), as they were before.
let skyRenderer = null;
export function setSkyRenderer( renderer ) {

	skyRenderer = renderer;

}

// `id`: a world made in the page, one of worlds.js's but the Earth.
export function createBody( id ) {

	const world = WORLDS[ id ];
	const look = LOOKS[ id ];
	// Its pole and meridian in the real sky (sky.js), for NASA's stars.
	const turn = skyTurn( id );
	const ground = id === MOON ? moonGround : createGround( world );
	const { radius: RADIUS } = world;
	// A face of the cube spans this far (m) along the surface; squares are split this deep at most,
	// for a point every FINEST m or so (the Moon's 16 splits, 41.6 m squares; Mars's 17). A world far
	// from round (one with a `level`) has ground well out past its sphere (Vesta's equator is 22 km
	// out), where its squares are that much bigger: it's split until its points are no more than a
	// quarter more than FINEST apart even there (Vesta's 14 splits, a point every 0.85 m at its
	// equator: 13 would be every 1.7 m; Ceres's 14, every 1.44 m).
	const FACE = RADIUS * Math.PI / 2;
	const DEEPEST = world.level
		? Math.ceil( Math.log2( world.level[ 0 ] * Math.PI / 2 / SEGMENTS / ( FINEST * 1.25 ) ) )
		: Math.round( Math.log2( FACE / SEGMENTS / FINEST ) );
	// (lumpy: its relief is a good share of its radius, so a square's bounds are measured once it's
	// built, see squareOf.)
	const space = { id, radius: RADIUS, face: FACE, ground, top: RADIUS + world.highest, look, lumpy: !! world.level };

	const group = new Group();
	group.name = id;
	const terrain = new Group();
	terrain.name = `${ id }-terrain`;
	group.add( terrain );
	const material = makeMaterial( look, world );
	const roots = Array.from( { length: 6 }, ( _, face ) => new Node( space, face, 0, - 1, - 1, 2 ) );
	const drawn = new Set();
	let loading = null;
	let ready = false;
	let pending = 0;
	let progress = 1;
	let rush = false;

	// What hangs in its sky: the Earth over the Moon's near side, Phobos over Mars.
	const inSky = look.inSky === 'earth' ? makeEarth() : look.inSky === 'phobos' ? makePhobos() : OVERHEAD[ look.inSky ] ? makeOverhead( look.inSky ) : null;
	if ( inSky ) inSky.visible = false;
	// Its own sky, round the camera, over the stars (null for a world with no air).
	const sky = look.sky ? makeSky( look.sky ) : null;
	// The sky's colours now: look.sky's, or as terraforming has turned them (terraform( k )).
	let skyNow = look.sky ? { ...look.sky } : null;
	if ( sky ) sky.visible = false;
	// Its sun in the sky, over the stars (none where it can't be seen: Venus's clouds).
	const sunSky = look.star ? makeSunSky( look.star ) : null;
	if ( sunSky ) sunSky.visible = false;
	// Twinkling stars over the baked ones, wherever the sun's seen (sky.js).
	const twinkles = sunSky ? makeTwinkles() : null;
	if ( twinkles ) twinkles.visible = false;

	// Fetch the heights and the picture (once). Resolves when the world can be shown.
	function load() {

		loading ??= Promise.all( [
			// (Kept once here, whatever letGo() lets go of.)
			ground.hasHeights() ? null : fetchHeights( world.heights, { packed: import.meta.env?.PROD } ).catch( err => Promise.reject( new Error( `${ world.the }'s heights didn't load (${ err.message })` ) ) ),
			loadPicture( world.picture, { colorSpace: SRGBColorSpace } ).catch( () => Promise.reject( new Error( `${ world.the }'s picture didn't load` ) ) ),
		] ).then( ( [ heights, picture ] ) => {

			if ( heights ) ground.setHeights( heights );
			material.uniforms.picture.value = picture;
			const tile = look.variety?.tile ?? 'moon';
			material.uniforms.grit.value = grits[ tile ] ??= gritTexture( tile );
			stars ??= ( skyRenderer && bakeStars( skyRenderer ) ) || starTexture();
			loadStarMap();
			for ( const root of roots ) if ( ! root.mesh ) build( root );
			ready = true;

		} ).catch( err => {

			loading = null;
			throw err;

		} );
		return loading;

	}

	// Let go of every square but the six roots (what's built near where it was driven): for a world
	// left for another, which builds again from those when it's back.
	function release() {

		for ( const root of roots ) if ( root.children ) root.join();
		for ( const mesh of drawn ) terrain.remove( mesh );
		drawn.clear();

	}

	// Its picture too (45 MB of graphics memory), on a phone: load() fetches it again, from the
	// browser's own store of it, before the world's next shown.
	function letGo() {

		if ( ! ready ) return;
		ready = false;
		loading = null;
		material.uniforms.picture.value.dispose();
		material.uniforms.picture.value = blank();

	}

	// Split and join squares for where the camera is (and `focus`, a point in the scene that must be
	// sharp: the vehicle), build a few, and put just the drawn ones in `terrain`.
	function update( camera, focus = null ) {

		if ( ! ready || ! group.visible ) return;
		group.updateMatrixWorld();
		_inverse.copy( group.matrixWorld ).invert();
		camera.getWorldPosition( _cam ).applyMatrix4( _inverse );
		const near = focus ? _a.copy( focus ).applyMatrix4( _inverse ) : null;
		const queue = [];
		const want = new Set();
		// The sphere nothing can be seen through: the ground under the camera, less the look's horizon.
		const length = _cam.length();
		const below = RADIUS + ground.groundAt( _cam.x / length, _cam.y / length, _cam.z / length, 50, _ground ).height - look.horizon;
		const horizon = { radius: below, reach: Math.sqrt( Math.max( 0, length * length - below * below ) ) };
		for ( const root of roots ) visit( root, _cam, near, queue, want, horizon );

		// The most wanted first: big squares before small, near before far.
		queue.sort( ( a, b ) => a.urgency - b.urgency );
		const start = performance.now();
		const budget = rush ? RUSH : BUDGET;
		let built = 0;
		for ( const node of queue ) {

			if ( built > 0 && performance.now() - start > budget ) break;
			build( node );
			built ++;

		}

		// Anything wanted this frame means more is to come: children are only looked into once all
		// four are built, so the squares come down a size a frame, and a frame that built all it
		// queued isn't one with nothing left to do.
		pending = queue.length;
		progress = want.size / ( want.size + pending );
		for ( const mesh of drawn ) {

			if ( want.has( mesh ) ) continue;
			terrain.remove( mesh );
			drawn.delete( mesh );

		}

		for ( const mesh of want ) {

			if ( drawn.has( mesh ) ) continue;
			terrain.add( mesh );
			drawn.add( mesh );

		}

		terrain.updateMatrixWorld();

	}

	// Into `node`: split or join it, queue what's missing, and say which meshes to draw.
	function visit( node, camera, focus, queue, want, horizon ) {

		const distance = Math.min( node.centre.distanceTo( camera ), focus ? node.centre.distanceTo( focus ) : Infinity );
		const size = FACE / 2 ** node.level;
		const hidden = node.hiddenFrom( camera, horizon );
		if ( node.children && ( distance > JOIN * size || hidden ) ) node.join();
		else if ( ! node.children && node.level < DEEPEST && distance < SPLIT * size && ! hidden ) node.split();

		if ( node.children ) {

			const missing = node.children.filter( child => ! child.mesh );
			for ( const child of missing ) {

				child.urgency = child.level * 1e7 + distance;
				queue.push( child );

			}

			if ( missing.length === 0 ) {

				for ( const child of node.children ) visit( child, camera, focus, queue, want, horizon );
				return;

			}

		}

		if ( node.mesh ) want.add( node.mesh );

	}

	function build( node ) {

		node.mesh = new Mesh( squareOf( node ), material );
		node.mesh.position.copy( node.centre );
		node.mesh.matrixAutoUpdate = false;
		node.mesh.updateMatrix();
		node.mesh.name = `${ id }-${ node.face }-${ node.level }`;
		// Where its skirt's points start: a face with one of them is the skirt, hanging from an edge to
		// fill a gap, never solid (walk.js's blocks).
		node.mesh.userData.skirt = POINTS;
		useFastRaycast( node.mesh );

	}

	const ellipsoid = id === MOON ? MOON_ELLIPSOID : new Ellipsoid( RADIUS, RADIUS, RADIUS );

	return {
		id,
		world,
		look,
		group,
		terrain,
		// What hangs in its sky (the Earth over the Moon, Phobos over Mars), and its own sky (Mars's):
		// each null for none.
		inSky,
		// (The Moon's Earth by its old name.)
		earth: look.inSky === 'earth' ? inSky : null,
		sky,
		// Its sun in the sky (sky.js), null where none is seen.
		sunSky,
		// Its twinkling stars (sky.js), null where none are seen.
		twinkles,
		ellipsoid,
		radius: RADIUS,
		material,
		load,
		release,
		letGo,
		update,
		get ready() {

			return ready;

		},
		// Squares wanted this frame (0 once the ground is as fine as it's going to be), and how much of
		// what's wanted is drawn (0 to 1).
		get pending() {

			return pending;

		},
		get progress() {

			return progress;

		},
		// The stars all round, in the world's frame (main.js turns them with it); null until loaded.
		get stars() {

			return stars;

		},
		// The turn from the stars' frame into the world's (sky.js's skyTurn) once they're NASA's, which
		// main.js puts after the world's own; null while they're the made-up ones, in its frame already.
		get skyTurn() {

			return realSky ? turn : null;

		},
		// While the loading screen is up, build squares faster.
		set rush( on ) {

			rush = on;

		},
		// Terraforming (Mars's, the colony's shared meter, colony-rules.js's terraStage): `k` 0 (the sky
		// as it is) through pink (0.33) to a blue noon (1). Shown with the next storm() (each frame).
		terraform( k ) {

			if ( ! look.sky ) return;
			const t = Math.max( 0, Math.min( 1, k ) );
			const mix = ( from, pink, blue ) => {

				const c = new Color( from );
				return ( t < 1 / 3 ? c.lerp( new Color( pink ), t * 3 ) : c.set( pink ).lerp( new Color( blue ), ( t - 1 / 3 ) * 1.5 ) ).getHex();

			};
			skyNow = { ...look.sky, overhead: mix( look.sky.overhead, 0x9a6a7a, 0x3f6fb0 ), horizon: mix( look.sky.horizon, 0xe2b4a8, 0xc8d6e4 ), sun: mix( look.sky.sun, 0xf0dcd8, 0xf4f0e6 ) };

		},
		// A dust storm (Mars's, mars-weather.js): `amount` 0 (its look's clear air) to 1 (`storm`'s
		// { half (m), colour, sky, sunLost } all the way): the haze closer in and its colour, the sky one murky
		// colour all round, and what hangs in it (Phobos) lost in it. Only on a world with haze.
		storm( amount, { half, colour, sky: murk, sunLost } ) {

			if ( ! look.haze ) return;
			const a = Math.max( 0, Math.min( 1, amount ) );
			const { uniforms } = material;
			// (Eased by the distances' logs, so a storm closes in evenly from 30 km to hundreds of m.)
			uniforms.hazeHalf.value = Math.exp( Math.log( look.haze.half ) + ( Math.log( half ) - Math.log( look.haze.half ) ) * a );
			_stormColour.set( look.haze.colour ).lerp( _stormTo.set( colour ), a );
			uniforms.haze.value.x = _stormColour.r;
			uniforms.haze.value.y = _stormColour.g;
			uniforms.haze.value.z = _stormColour.b;
			// The sun's light on the ground dimmed (`sunLost` of it), the dusty sky's light up a little
			// (the dust scatters what's lost all round).
			uniforms.sunLight.value = look.shade.sun * ( 1 - ( sunLost ?? 0.7 ) * a );
			uniforms.ambient.value.set( ...look.shade.ambient ).multiplyScalar( 1 + 0.6 * a );
			if ( sky && look.sky ) {

				const s = sky.material.uniforms;
				s.overhead.value.set( skyNow.overhead ).lerp( _stormTo.set( murk ), a );
				s.horizon.value.set( skyNow.horizon ).lerp( _stormTo.set( murk ), a );
				s.glow.value.set( skyNow.sun ).lerp( _stormTo.set( murk ), a * 0.8 );

			}

			if ( inSky ) inSky.userData.stormHidden = a > 0.45;

		},
		// The measured heights as they loaded ({ data, columns, rows, step }: body-height.js's
		// heightsTable), or null before: what the data lens (lens.js) paints.
		heights() {

			return ground.heightsTable();

		},
		// Metres over its sphere at latitude and longitude (degrees), all the detail in.
		heightAt( lat, lon ) {

			return ground.hasHeights() ? ground.heightAt( lat, lon ) : null;

		},
		// The sun's direction (in the scene, toward the sun), on the ground and what hangs in the sky.
		setSun( direction ) {

			material.uniforms.sun.value.copy( direction ).normalize();
			if ( inSky ) inSky.material.uniforms.sun.value.copy( direction ).normalize();
			if ( sky ) sky.material.uniforms.sun.value.copy( direction ).normalize();
			if ( sunSky ) {

				const { sun, plane } = sunSky.material.uniforms;
				sun.value.copy( direction ).normalize();
				// The planets' plane through the sun, rising steeply across the sky from it.
				plane.value.crossVectors( sun.value, _a.set( 0.35, 1, 0.25 ).normalize() ).normalize();

			}

		},
		// What hangs in the sky, drawn `distance` m from the camera in its direction, its size as it
		// looks from the ground: the Earth over the Moon's near side (along its frame's X, 0° N 0° E);
		// Phobos where PHOBOS_AT says in the scene (as the sun is, fixed), unless the place driven
		// (`lat`, degrees) is too far north or south to see it.
		// low: 0 for where it is, to 1 for the Moon's Earth low over your base.
		placeInSky( camera, distance, lat = 0, low = 0 ) {

			if ( ! inSky ) return;
			const overhead = OVERHEAD[ look.inSky ];
			if ( look.inSky === 'earth' || overhead ) {

				group.updateMatrixWorld();
				_sun.set( 1, 0, 0 ).transformDirection( group.matrixWorld );
				let across = EARTH_ACROSS;
				if ( ! overhead ) {

					if ( low > 0 ) {

						// (The scene's frame: [ - east, up, north ].)
						_low.set( - EARTH_LOW.x, EARTH_LOW.z, EARTH_LOW.y );
						_sun.lerp( _low, low ).normalize();
						across = MathUtils.lerp( EARTH_ACROSS, EARTH_LOW_ACROSS, low );
						inSky.userData.dress?.();

					}

					inSky.quaternion.slerpQuaternions( EARTH_TURN, EARTH_LOW_TURN, low );

				}

				inSky.scale.setScalar( distance * ( overhead ? Math.sin( overhead.across / 2 ) : Math.tan( across / 2 ) ) );
				// (Mars turns its own face to Phobos as it goes round, near enough: its frame's; Pluto and
				// Charon keep theirs to each other.)
				if ( overhead ) inSky.quaternion.setFromRotationMatrix( group.matrixWorld );

			} else {

				inSky.visible = Math.abs( lat ) < PHOBOS_LATITUDE;
				// (The scene's frame: [ - east, up, north ].)
				_sun.set( - PHOBOS_AT[ 0 ], PHOBOS_AT[ 2 ], PHOBOS_AT[ 1 ] ).normalize();
				inSky.scale.setScalar( distance * Math.tan( PHOBOS_ACROSS / 2 ) );

			}

			camera.getWorldPosition( inSky.position ).addScaledVector( _sun, distance );
			inSky.updateMatrixWorld();

		},
		// (The Moon's Earth by its old name.)
		placeEarth( camera, distance ) {

			this.placeInSky( camera, distance );

		},
		// Its sky round the camera, `up` the scene's up there (a unit vector), as much of it as `day`
		// (0 to 1: none from space, all of it by the ground), and how much of its haze the ground has
		// (the same, from the camera's height).
		placeSky( camera, up, day ) {

			if ( look.haze ) material.uniforms.haze.value.w = day;
			if ( sunSky ) {

				sunSky.visible = true;
				camera.getWorldPosition( sunSky.position );
				sunSky.scale.setScalar( camera.far * 0.9 );
				// Through Mars's air: no corona or zodiacal light, as much as there's air.
				sunSky.material.uniforms.air.value = look.sky ? day : 0;
				sunSky.updateMatrixWorld();

			}

			if ( twinkles ) {

				// On the camera, turned with the world (as the baked stars are), faded by a day sky.
				const night = look.sky ? 1 - day : 1;
				twinkles.visible = night > 0;
				camera.getWorldPosition( twinkles.position );
				twinkles.quaternion.copy( group.quaternion );
				twinkles.scale.setScalar( camera.far * 0.8 );
				const { uniforms } = twinkles.material;
				uniforms.time.value = performance.now() / 1000;
				uniforms.night.value = night;
				uniforms.scale.value = drawRatio();
				twinkles.updateMatrixWorld();

			}

			if ( ! sky ) return;
			sky.visible = day > 0;
			camera.getWorldPosition( sky.position );
			sky.scale.setScalar( camera.far * 0.9 );
			sky.material.uniforms.up.value.copy( up );
			sky.material.uniforms.day.value = day;
			sky.updateMatrixWorld();

		},
		// How many squares are drawn now, and built in all (for the tests).
		stats() {

			let built = 0;
			const count = node => {

				if ( node.mesh ) built ++;
				node.children?.forEach( count );

			};

			roots.forEach( count );
			const levels = {};
			for ( const mesh of drawn ) {

				const level = mesh.name.split( '-' )[ 2 ];
				levels[ level ] = ( levels[ level ] ?? 0 ) + 1;

			}

			return { drawn: drawn.size, built, levels };

		},
	};

}

// A square of ground: on cube face `face` (0 to 5: +X, -X, +Y, -Y, +Z, -Z), `level` splits deep,
// from ( a, b ) across `size` in the face's own coordinates (-1 to 1 each way).
class Node {

	// `space`: its world's { radius, face, ground, top, lumpy }, as createBody has them.
	constructor( space, face, level, a, b, size ) {

		this.space = space;
		this.face = face;
		this.level = level;
		this.a = a;
		this.b = b;
		this.size = size;
		this.children = null;
		this.mesh = null;
		this.urgency = 0;
		// Its middle on the ground (m, in the world's frame) and how far its corners are from it: from
		// the heights without craters until it's built, then exactly.
		const { radius, face: across, ground } = space;
		const middle = direction( face, a + size / 2, b + size / 2, new Vector3() );
		this.centre = middle.clone().multiplyScalar( radius + ( ground.hasHeights() ? ground.heightAt( lat( middle ), lon( middle ), across / 2 ** level / SEGMENTS ) : 0 ) );
		// How far its furthest corner is from its middle (on a lumpy world, how far its furthest point
		// is once it's built), and how far from the world's middle its highest ground is: the whole
		// world's highest until it's built (then exactly, its squares' no higher than it). Every corner:
		// blown up onto the sphere a square isn't square, its corner nearest the face's middle much
		// further from its middle than the others (a quarter of a face, round the face's middle, by a
		// third of a radius more), and measured from one corner alone the square under a camera by
		// the middle of a face (at a pole) could be taken for over the horizon, and never made finer.
		middle.multiplyScalar( radius );
		this.radius = 0;
		for ( const [ i, j ] of [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 1 ] ] ) {

			this.radius = Math.max( this.radius, direction( face, a + i * size, b + j * size, _corner ).multiplyScalar( radius ).distanceTo( middle ) );

		}
		this.top = space.top;

	}

	// Whether the square is surely over the horizon from `point` (in the world's frame): further off
	// than the camera's horizon on the sphere horizon.radius plus its own highest ground's.
	hiddenFrom( point, horizon ) {

		const { top } = this;
		const own = Math.sqrt( Math.max( 0, top * top - horizon.radius * horizon.radius ) );
		return point.distanceTo( this.centre ) - this.radius > horizon.reach + own;

	}

	split() {

		const half = this.size / 2;
		const level = this.level + 1;
		this.children = [
			new Node( this.space, this.face, level, this.a, this.b, half ),
			new Node( this.space, this.face, level, this.a + half, this.b, half ),
			new Node( this.space, this.face, level, this.a, this.b + half, half ),
			new Node( this.space, this.face, level, this.a + half, this.b + half, half ),
		];
		// (Their ground is no higher than this square's, give or take the detail they add.)
		for ( const child of this.children ) child.top = this.top + this.space.face / 2 ** level / SEGMENTS;

	}

	join() {

		for ( const child of this.children ) child.dispose();
		this.children = null;

	}

	dispose() {

		this.children?.forEach( child => child.dispose() );
		this.children = null;
		if ( this.mesh ) {

			this.mesh.removeFromParent();
			this.mesh.geometry.boundsTree = null;
			this.mesh.geometry.dispose();
			this.mesh = null;

		}

	}

}

// The unit direction to ( a, b ) on cube face `face`: the cube point at the tangent of each (an
// equal-angle cube, so squares are nearly the same size all over a face), made unit length.
const FACES = [
	[ [ 1, 0, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ] ],
	[ [ - 1, 0, 0 ], [ 0, 0, 1 ], [ 0, 1, 0 ] ],
	[ [ 0, 1, 0 ], [ 0, 0, 1 ], [ 1, 0, 0 ] ],
	[ [ 0, - 1, 0 ], [ 1, 0, 0 ], [ 0, 0, 1 ] ],
	[ [ 0, 0, 1 ], [ 1, 0, 0 ], [ 0, 1, 0 ] ],
	[ [ 0, 0, - 1 ], [ 0, 1, 0 ], [ 1, 0, 0 ] ],
];

function direction( face, a, b, target ) {

	const [ n, u, v ] = FACES[ face ];
	const ta = Math.tan( a * Math.PI / 4 );
	const tb = Math.tan( b * Math.PI / 4 );
	return target.set( n[ 0 ] + u[ 0 ] * ta + v[ 0 ] * tb, n[ 1 ] + u[ 1 ] * ta + v[ 1 ] * tb, n[ 2 ] + u[ 2 ] * ta + v[ 2 ] * tb ).normalize();

}

const lat = d => Math.asin( MathUtils.clamp( d.z, - 1, 1 ) ) * MathUtils.RAD2DEG;
const lon = d => Math.atan2( d.y, d.x ) * MathUtils.RAD2DEG;

// The grid of a square, with a ring of points round it for its edges' normals: ( SEGMENTS + 3 )²
// directions and heights, then the mesh's (SEGMENTS + 1)² points, each relative to the square's
// middle, and a skirt round the edge.
const RING = SEGMENTS + 3;
const POINTS = ( SEGMENTS + 1 ) ** 2;
const SKIRT = 4 * ( SEGMENTS + 1 );
const _dir = new Vector3();
const _ground = { height: 0, shade: 1 };
const _grid = new Float64Array( RING * RING * 3 );
const _dirs = new Float64Array( RING * RING * 3 );
const _shade = new Float32Array( RING * RING );
const INDEX = makeIndex();
// The grit's tiles repeat every so many metres; each square's grit is measured from a corner of
// that grid, so neighbours' grit meets.
const REPEAT = 512;

function squareOf( node ) {

	const { space, face, level, a, b, size, centre } = node;
	const { radius, ground } = space;
	const spacing = space.face / 2 ** level / SEGMENTS;
	const step = size / SEGMENTS;
	// How much of the broad patches this square has, by how coarse it is (see PATCH).
	const patchy = PATCH_DEPTH * MathUtils.clamp( 1 - Math.log2( Math.max( 1, spacing / PATCH_FROM ) ) / PATCH_LEVELS, 0, 1 );
	for ( let j = 0; j < RING; j ++ ) {

		for ( let i = 0; i < RING; i ++ ) {

			direction( face, a + ( i - 1 ) * step, b + ( j - 1 ) * step, _dir );
			ground.groundAt( _dir.x, _dir.y, _dir.z, spacing, _ground );
			const r = radius + _ground.height;
			const k = j * RING + i;
			_dirs[ k * 3 ] = _dir.x;
			_dirs[ k * 3 + 1 ] = _dir.y;
			_dirs[ k * 3 + 2 ] = _dir.z;
			_grid[ k * 3 ] = _dir.x * r;
			_grid[ k * 3 + 1 ] = _dir.y * r;
			_grid[ k * 3 + 2 ] = _dir.z * r;
			_shade[ k ] = _ground.shade;
			if ( patchy > 0 ) {

				const x = _grid[ k * 3 ], y = _grid[ k * 3 + 1 ], z = _grid[ k * 3 + 2 ];
				_shade[ k ] *= 1 + patchy * ( 0.65 * noise( x / PATCH, y / PATCH, z / PATCH, 71 ) + 0.35 * noise( x / PATCH_SMALL, y / PATCH_SMALL, z / PATCH_SMALL, 72 ) );

			}

		}

	}

	// The middle, exactly on the ground now, and how far out the highest ground is.
	const m = ( ( SEGMENTS / 2 + 1 ) * RING + SEGMENTS / 2 + 1 ) * 3;
	centre.set( _grid[ m ], _grid[ m + 1 ], _grid[ m + 2 ] );
	let top = 0;
	for ( let k = 0; k < RING * RING; k ++ ) top = Math.max( top, Math.hypot( _grid[ k * 3 ], _grid[ k * 3 + 1 ], _grid[ k * 3 + 2 ] ) );
	node.top = top;
	// On a lumpy world a coarse square's ground can be tens of kilometres higher or lower than its
	// middle (Rheasilvia's wall), which the half diagonal on the sphere doesn't reach: its bounds are
	// how far its furthest point really is (never less), so it's never taken for over the horizon
	// while some of it can still be seen. (The Moon's and Mars's stay the half diagonal.)
	if ( space.lumpy ) {

		let reach = node.radius;
		for ( let k = 0; k < RING * RING; k ++ ) reach = Math.max( reach, Math.hypot( _grid[ k * 3 ] - centre.x, _grid[ k * 3 + 1 ] - centre.y, _grid[ k * 3 + 2 ] - centre.z ) );
		node.radius = reach;

	}
	const ox = Math.round( centre.x / REPEAT ) * REPEAT;
	const oy = Math.round( centre.y / REPEAT ) * REPEAT;
	const oz = Math.round( centre.z / REPEAT ) * REPEAT;

	const count = POINTS + SKIRT;
	const position = new Float32Array( count * 3 );
	const normal = new Float32Array( count * 3 );
	const dir = new Float32Array( count * 3 );
	const grit = new Float32Array( count * 3 );
	const shade = new Float32Array( count );
	const skirt = spacing * 3 + 2;
	let p = 0;
	normals();
	const put = ( k, drop ) => {

		const nx = _normals[ k * 3 ];
		const ny = _normals[ k * 3 + 1 ];
		const nz = _normals[ k * 3 + 2 ];
		const x = _grid[ k * 3 ] - _dirs[ k * 3 ] * drop;
		const y = _grid[ k * 3 + 1 ] - _dirs[ k * 3 + 1 ] * drop;
		const z = _grid[ k * 3 + 2 ] - _dirs[ k * 3 + 2 ] * drop;
		position[ p * 3 ] = x - centre.x;
		position[ p * 3 + 1 ] = y - centre.y;
		position[ p * 3 + 2 ] = z - centre.z;
		normal[ p * 3 ] = nx;
		normal[ p * 3 + 1 ] = ny;
		normal[ p * 3 + 2 ] = nz;
		dir[ p * 3 ] = _dirs[ k * 3 ];
		dir[ p * 3 + 1 ] = _dirs[ k * 3 + 1 ];
		dir[ p * 3 + 2 ] = _dirs[ k * 3 + 2 ];
		grit[ p * 3 ] = x - ox;
		grit[ p * 3 + 1 ] = y - oy;
		grit[ p * 3 + 2 ] = z - oz;
		shade[ p ] = _shade[ k ];
		p ++;

	};

	for ( let j = 0; j <= SEGMENTS; j ++ ) for ( let i = 0; i <= SEGMENTS; i ++ ) put( ( j + 1 ) * RING + i + 1, 0 );
	// The skirt: the edge again, hanging down. Along j = 0, i = SEGMENTS, j = SEGMENTS, i = 0.
	for ( let i = 0; i <= SEGMENTS; i ++ ) put( 1 * RING + i + 1, skirt );
	for ( let j = 0; j <= SEGMENTS; j ++ ) put( ( j + 1 ) * RING + SEGMENTS + 1, skirt );
	for ( let i = 0; i <= SEGMENTS; i ++ ) put( ( SEGMENTS + 1 ) * RING + i + 1, skirt );
	for ( let j = 0; j <= SEGMENTS; j ++ ) put( ( j + 1 ) * RING + 1, skirt );

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
	geometry.setAttribute( 'worldDir', new BufferAttribute( dir, 3 ) );
	geometry.setAttribute( 'grit', new BufferAttribute( grit, 3 ) );
	geometry.setAttribute( 'shade', new BufferAttribute( shade, 1 ) );
	// Its own copy: building the bounding volume hierarchy reorders it.
	geometry.setIndex( new BufferAttribute( INDEX.slice(), 1 ) );
	geometry.computeBoundingSphere();
	return geometry;

}

// The normals of the grid's points (not the ring round it), from their neighbours either way.
const _normals = new Float32Array( RING * RING * 3 );
function normals() {

	for ( let j = 1; j < RING - 1; j ++ ) {

		for ( let i = 1; i < RING - 1; i ++ ) {

			const left = ( j * RING + i - 1 ) * 3;
			const right = ( j * RING + i + 1 ) * 3;
			const down = ( ( j - 1 ) * RING + i ) * 3;
			const up = ( ( j + 1 ) * RING + i ) * 3;
			const ux = _grid[ right ] - _grid[ left ];
			const uy = _grid[ right + 1 ] - _grid[ left + 1 ];
			const uz = _grid[ right + 2 ] - _grid[ left + 2 ];
			const vx = _grid[ up ] - _grid[ down ];
			const vy = _grid[ up + 1 ] - _grid[ down + 1 ];
			const vz = _grid[ up + 2 ] - _grid[ down + 2 ];
			const x = uy * vz - uz * vy;
			const y = uz * vx - ux * vz;
			const z = ux * vy - uy * vx;
			const length = Math.sqrt( x * x + y * y + z * z ) || 1;
			const k = ( j * RING + i ) * 3;
			_normals[ k ] = x / length;
			_normals[ k + 1 ] = y / length;
			_normals[ k + 2 ] = z / length;

		}

	}

}

// Every square's triangles (the same for all): the grid's, facing out, then the skirt's.
function makeIndex() {

	const row = SEGMENTS + 1;
	const index = [];
	for ( let j = 0; j < SEGMENTS; j ++ ) {

		for ( let i = 0; i < SEGMENTS; i ++ ) {

			const k = j * row + i;
			index.push( k, k + 1, k + row + 1, k, k + row + 1, k + row );

		}

	}

	// Each edge's skirt hangs from the edge's points (top) to their copies (bottom), facing out.
	const edge = side => {

		const ring = [];
		for ( let s = 0; s <= SEGMENTS; s ++ ) {

			if ( side === 0 ) ring.push( s );
			else if ( side === 1 ) ring.push( s * row + SEGMENTS );
			else if ( side === 2 ) ring.push( SEGMENTS * row + s );
			else ring.push( s * row );

		}

		return ring;

	};

	for ( let side = 0; side < 4; side ++ ) {

		const top = edge( side );
		const bottom = top.map( ( _, s ) => POINTS + side * row + s );
		// The bottom (j = 0) and right (i = SEGMENTS) edges' outsides are to the right of their way
		// along; the top's and left's to the left.
		for ( let s = 0; s < SEGMENTS; s ++ ) {

			const [ a, b, c, d ] = [ top[ s ], top[ s + 1 ], bottom[ s + 1 ], bottom[ s ] ];
			if ( side < 2 ) index.push( a, d, c, a, c, b );
			else index.push( a, b, c, a, c, d );

		}

	}

	return new Uint16Array( index );

}

// The ground's look: the world's colours by where on it it is (from each point's direction, so the
// picture has no seam where squares meet), brighter or darker as body-height.js says (fresh
// craters), the sun's light on the slopes (Lambert's, with a share of Lommel-Seeliger's, which is
// how bare dust really scatters: a full Moon's edge as bright as its middle), the light from all
// round where the sun doesn't reach (the earthshine on the Moon, the dusty sky's on Mars), close by
// fine grit and gravel (triplanar, by the world's own axes) so the ground is seen to move under you,
// and on a world with air, its haze far off.
function makeMaterial( look, world ) {

	const { shade, haze } = look;
	return new ShaderMaterial( {
		uniforms: {
			picture: { value: blank() },
			// (Made when the world loads, see load.)
			grit: { value: blank() },
			sun: { value: new Vector3( 0.3, 0.8, - 0.5 ).normalize() },
			sunLight: { value: shade.sun },
			ambient: { value: new Vector3( ...shade.ambient ) },
			lommel: { value: shade.lommel },
			tint: { value: new Vector3( ...shade.tint ?? [ 1, 1, 1 ] ) },
			// 1 where the ground up close is of four kinds (the Moon's), 0 for the grit alone.
			variety: { value: look.variety ? 1 : 0 },
			kindDark: { value: new Vector2( ...look.variety?.dark ?? [ 0.14, 0.24 ] ) },
			kindRays: { value: look.variety?.rays ? 1 : 0 },
			// Its level spheroid's [ equatorial, polar ] radii over its sphere's (1, 1 for a round
			// world): slopes are steep against that, not against straight out from its middle.
			levelAxes: { value: new Vector2( ...world.level ? [ world.level[ 0 ] / world.radius, world.level[ 1 ] / world.radius ] : [ 1, 1 ] ) },
			gritScale: { value: new Vector3( 1 / GRIT, 1 / GRAVEL, GRIT_FAR ) },
			gritWarp: { value: new Vector3( WARP, BUMP, GRIT_TEXELS ) },
			// The haze's colour, and how much of it there is (set as the camera climbs: placeSky); and
			// how far off (m) it hides half of what's there (0 for none).
			haze: { value: haze ? new Vector4( ...new Color( haze.colour ).toArray(), 1 ) : new Vector4( 0, 0, 0, 0 ) },
			hazeHalf: { value: haze ? haze.half : 0 },
			// The data lens (lens.js): how much of it is on (0 to 1, eased in and out), the measured
			// heights as a texture (m, over the world's datum, in the picture's columns and rows), the
			// colour ramp they're painted with, the heights at its two ends (m), and how far apart (m)
			// its contour lines are. Off, it costs one uniform test.
			lensAmount: { value: 0 },
			lensHeights: { value: blank() },
			lensRamp: { value: blank() },
			lensLow: { value: 0 },
			lensHigh: { value: 1 },
			lensStep: { value: 1000 },
			// The vehicle's shadow from the sun (drive-sun-shadow.js), and the Moon base's paving, lamp
			// light and shadows (base-ground.js; the Moon's alone), or the Mars colony's (colony-ground.js).
			...sunShadowUniforms,
			...look.base ? baseGroundUniforms : {},
			...look.colony ? colonyGroundUniforms : {},
		},
		vertexShader: /* glsl */ `
			attribute vec3 worldDir;
			attribute vec3 grit;
			attribute float shade;
			varying vec3 vDir;
			varying vec3 vGrit;
			varying vec3 vNormal;
			varying vec3 vMoonNormal;
			varying vec3 vWorld;
			varying float vShade;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vDir = worldDir;
				vGrit = grit;
				vShade = shade;
				vMoonNormal = normal;
				vNormal = normalize( mat3( modelMatrix ) * normal );
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D picture;
			uniform sampler2D grit;
			uniform vec3 sun;
			uniform float sunLight;
			uniform vec3 ambient;
			uniform float lommel;
			uniform vec3 tint;
			uniform float variety;
			uniform vec2 kindDark;
			uniform float kindRays;
			uniform vec2 levelAxes;
			uniform vec3 gritScale;
			uniform vec3 gritWarp;
			uniform vec4 haze;
			uniform float hazeHalf;
			uniform float lensAmount;
			uniform sampler2D lensHeights;
			uniform sampler2D lensRamp;
			uniform float lensLow;
			uniform float lensHigh;
			uniform float lensStep;
			varying vec3 vDir;
			varying vec3 vGrit;
			varying vec3 vNormal;
			varying vec3 vMoonNormal;
			varying vec3 vWorld;
			varying float vShade;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			${ sunShadowGlsl() }
			${ look.base ? BASE_GROUND_GLSL : look.colony ? COLONY_GROUND_GLSL : '' }

			vec4 triplanar4( vec3 p, vec3 w ) {
				return texture2D( grit, p.yz ) * w.x + texture2D( grit, p.zx ) * w.y + texture2D( grit, p.xy ) * w.z;
			}

			// What the ground is here, for ground of four kinds (variety): x the dark kind (the Moon's
			// mare: the picture's ground dark here and for some 40 km round, by kindDark), y steep (a
			// crater's wall, a mountain's side: from about 15° to 28° off level, the level spheroid's),
			// z a bright ray or fresh crater's ejecta (much brighter than the ground round it; kindRays).
			// The rest is the bright kind (the Moon's highland).
			vec3 groundKind( vec2 uv, vec3 d, vec3 up ) {
				float region = dot( textureLod( picture, uv, 4.0 ).rgb, vec3( 0.333 ) );
				float here = dot( textureLod( picture, uv, 1.0 ).rgb, vec3( 0.333 ) );
				float mare = 1.0 - smoothstep( kindDark.x, kindDark.y, max( region, here ) );
				vec3 level = normalize( d / vec3( levelAxes.x * levelAxes.x, levelAxes.x * levelAxes.x, levelAxes.y * levelAxes.y ) );
				float steep = smoothstep( 0.03, 0.12, 1.0 - dot( up, level ) );
				float ray = kindRays * smoothstep( 1.25, 1.7, here / max( region, 0.02 ) ) * ( 1.0 - steep );
				return vec3( mare, steep, ray );
			}


			void main() {
				#include <logdepthbuf_fragment>
				vec3 d = normalize( vDir );
				float lon = atan( d.y, d.x );
				float lat = asin( clamp( d.z, - 1.0, 1.0 ) );
				vec2 uv = vec2( lon / PI2 + 0.5, lat / PI + 0.5 );
				// Across the 180th meridian u jumps from 1 to 0: the gradients of a copy that doesn't.
				float u2 = fract( uv.x + 0.5 ) - 0.5;
				vec2 dx = vec2( dFdx( uv.x ), dFdx( uv.y ) );
				vec2 dy = vec2( dFdy( uv.x ), dFdy( uv.y ) );
				if ( abs( dFdx( u2 ) ) + abs( dFdy( u2 ) ) < abs( dx.x ) + abs( dy.x ) ) {
					dx.x = dFdx( u2 );
					dy.x = dFdy( u2 );
				}
				vec3 albedo = textureGrad( picture, uv, dx, dy ).rgb * tint * vShade;
				// The data lens: the ground's colour by its measured height (only the grid NASA's map
				// has, never the made-up craters, which are in the shape but not in this texture), with
				// thin contour lines that fade out where they'd crowd closer than a few pixels. The
				// picture's brightness is kept a little, and the light below still falls on the slopes,
				// so the relief reads under the colours.
				if ( lensAmount > 0.0 ) {
					float h = texture( lensHeights, uv ).r;
					float t = clamp( ( h - lensLow ) / ( lensHigh - lensLow ), 0.0, 1.0 );
					vec3 c = texture( lensRamp, vec2( t, 0.5 ) ).rgb;
					float f = fract( h / lensStep );
					float fw = fwidth( h / lensStep );
					float line = ( 1.0 - smoothstep( 0.0, 1.5 * fw, min( f, 1.0 - f ) ) ) * ( 1.0 - smoothstep( 0.2, 0.5, fw ) );
					albedo = mix( albedo, c * mix( 1.0, 0.6, line ) * ( 0.75 + 0.5 * dot( albedo, vec3( 0.333 ) ) ), lensAmount );
				}

				vec3 n = normalize( vNormal );
				vec3 view = normalize( cameraPosition - vWorld );
				float distance = length( cameraPosition - vWorld );
				// The grit, fading out with distance.
				vec3 w = pow( abs( normalize( vMoonNormal ) ), vec3( 4.0 ) );
				w /= w.x + w.y + w.z;
				float near = 1.0 - smoothstep( gritScale.z * 0.25, gritScale.z, distance );
				// (The coarse grit's read once, for the base's paving and the ground's own grain.)
				vec4 c = near > 0.0 ? triplanar4( vGrit * gritScale.y, w ) : vec4( 0.5 );
				vec3 lamps = vec3( 0.0 );
				float bare = 1.0;
				${ look.base ? `if ( bgOn.x > 0.0 ) {
					float paved;
					baseGround( vWorld, mix( 0.5, c.r, near ), albedo, paved, lamps );
					bare = 1.0 - paved * 0.85;
				}` : '' }
				${ look.colony ? `ColonyGround plot = ColonyGround( 0.0, 0.0, 0.0, vec3( 0.0 ) );
				if ( bgOn.x > 0.0 ) {
					plot = colonyGround( vWorld, mix( 0.5, c.r, near ), albedo );
					bare = 1.0 - plot.smoothed * 0.8;
				}` : '' }
				if ( near > 0.0 ) {
					float coarse = c.r;
					vec3 fineAt = vGrit * gritScale.x + coarse * gritWarp.x;
					vec4 g = triplanar4( fineAt, w );
					float fine = g.r;
					// The Moon's: both the fine grit and the coarse are the ground of its kind here
					// (moon-ground.js), each kind as strong as it is rough: smooth mare dust faint, highland
					// stones stronger, blocks on a slope strongest; a ray a little brighter and finer.
					float fineDepth = 0.56;
					float coarseDepth = 0.36;
					float coarseShade = coarse;
					if ( variety > 0.0 ) {
						vec3 kind = groundKind( uv, d, normalize( vMoonNormal ) );
						float ground = mix( mix( g.b, g.g, kind.x ), g.a, kind.y );
						float broad = mix( mix( c.b, c.g, kind.x ), c.a, kind.y );
						ground = mix( ground, 0.5 + ( g.r - 0.5 ) * 0.6, kind.z );
						broad = mix( broad, 0.5 + ( c.r - 0.5 ) * 0.4, kind.z );
						fine = mix( fine, ground, variety );
						coarseShade = mix( coarse, broad, variety );
						fineDepth = mix( 0.56, mix( mix( 0.65, 0.6, kind.x ), 0.85, kind.y ), variety );
						coarseDepth = mix( 0.36, mix( mix( 0.75, 0.6, kind.x ), 1.0, kind.y ), variety );
						albedo *= mix( 1.0, 1.0 + 0.1 * kind.z, near * variety );
					}
					fineDepth *= bare;
					coarseDepth *= bare;
					albedo *= mix( 1.0, ( 1.0 - fineDepth * 0.5 + fineDepth * fine ) * ( 1.0 - coarseDepth * 0.5 + coarseDepth * coarseShade ), near );
					// Small bumps where the grit's texels are each under about a pixel (three.js's
					// perturbNormalArb): the ground's normal tipped by how its height changes across the screen.
					float fineKeep = smoothstep( 0.35, 0.9, 1.0 / ( length( fwidth( fineAt ) ) * gritWarp.z + 1e-4 ) ) ;
					float coarseKeep = smoothstep( 0.35, 0.9, 1.0 / ( length( fwidth( vGrit * gritScale.y ) ) * gritWarp.z + 1e-4 ) );
					fineKeep = 1.0 - fineKeep;
					coarseKeep = 1.0 - coarseKeep;
					float h = ( 0.4 * g.r * fineKeep + coarse * coarseKeep ) * gritWarp.y * near * bare;
					vec3 dpx = dFdx( vWorld );
					vec3 dpy = dFdy( vWorld );
					vec3 r1 = cross( dpy, n );
					vec3 r2 = cross( n, dpx );
					float det = dot( dpx, r1 );
					vec3 grad = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 );
					n = normalize( abs( det ) * n - grad );
				}

				${ look.colony ? 'n = normalize( n + plot.tip );' : '' }
				float mu0 = max( dot( n, sun ), 0.0 );
				float mu = max( dot( n, view ), 0.0 );
				float dust = 2.0 * mu0 / ( mu0 + mu + 1e-3 );
				// (Where the vehicle hides the sun, only the light from all round.)
				vec3 light = mix( mu0, min( dust, 1.6 ), lommel ) * sunLight * ( 1.0 - ssShadow( vWorld ) * ssInfo.x ) + ambient;
				${ look.base ? 'light = mix( light, ambient, baseShade( vWorld ) ) + lamps;' : '' }
				${ look.colony ? `float hid = baseShade( vWorld );
				light = mix( light, ambient * 1.15, hid );` : '' }
				vec3 colour = albedo * light;
				${ look.colony ? 'if ( plot.ice + plot.ore > 0.0 ) colour += colonyShine( plot, n, view, sun, haze.rgb, 1.0 - hid );' : '' }
				if ( hazeHalf > 0.0 ) colour = mix( colour, haze.rgb, ( 1.0 - exp2( - distance / hazeHalf ) ) * haze.w );
				gl_FragColor = vec4( colour, 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		side: FrontSide,
	} );

}

// Until the picture arrives: an even grey.
function blank() {

	const texture = new DataTexture( new Uint8Array( [ 140, 140, 140, 255 ] ), 1, 1 );
	texture.needsUpdate = true;
	return texture;

}

// The grit: a seamless tile made once for each `tile` (moon-ground.js): in R grey speckle, small
// stones and their shadows on fine dust (every world's), and in G, B and A the ground's three kinds
// (the Moon's mare, highland and blocks; Mars's rocky plain, rippled dust and layered rock).
function gritTexture( tile ) {

	const size = GROUND_TEXELS;
	const data = tile === 'mars' ? marsTile( size ) : groundTile( size );
	const texture = new DataTexture( data, size, size, RGBAFormat, UnsignedByteType );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.minFilter = LinearMipmapLinearFilter;
	// (A DataTexture's own is nearest, which close up draws its pebbles as squares.)
	texture.magFilter = LinearFilter;
	texture.generateMipmaps = true;
	texture.anisotropy = 8;
	texture.needsUpdate = true;
	return texture;

}

// The stars: a few thousand, most faint, a few bright, and the Milky Way's glow along a band, as a
// picture all round (equirectangular), made once.
function starTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 4096;
	canvas.height = 2048;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#000';
	ctx.fillRect( 0, 0, canvas.width, canvas.height );
	let seed = 99;
	const random = () => ( ( seed = Math.imul( seed ^ ( seed >>> 15 ), 0x2c1b3c6d ) + 0x6d2b79f5 | 0 ) >>> 0 ) / 0x100000000;
	// The Milky Way: a band of faint dust, tilted across the sky.
	for ( let i = 0; i < 60000; i ++ ) {

		const x = random() * canvas.width;
		const y = canvas.height / 2 + Math.sin( x / canvas.width * Math.PI * 2 ) * 420 + ( random() + random() + random() + random() - 2 ) * 110;
		ctx.fillStyle = `rgba( 205, 212, 240, ${ 0.05 + random() * 0.1 } )`;
		ctx.fillRect( x, y, 1.5, 1.5 );

	}

	for ( let i = 0; i < 9000; i ++ ) {

		// Even over the sphere, not crowded at the poles.
		const x = random() * canvas.width;
		const y = Math.acos( 2 * random() - 1 ) / Math.PI * canvas.height;
		const bright = random() ** 6;
		const tint = random();
		const colour = tint < 0.15 ? '255, 214, 180' : tint < 0.3 ? '190, 210, 255' : '255, 255, 255';
		ctx.fillStyle = `rgba( ${ colour }, ${ 0.25 + 0.75 * bright } )`;
		ctx.beginPath();
		// Wider toward the poles, where the picture is stretched across.
		const stretch = 1 / Math.max( 0.15, Math.sin( y / canvas.height * Math.PI ) );
		ctx.ellipse( x, y, ( 0.7 + bright * 1.8 ) * stretch, 0.7 + bright * 1.8, 0, 0, Math.PI * 2 );
		ctx.fill();

	}

	const texture = new CanvasTexture( canvas );
	texture.mapping = EquirectangularReflectionMapping;
	texture.colorSpace = SRGBColorSpace;
	return texture;

}

// The Earth as seen from the Moon: blue oceans, white cloud and ice, a thin bright rim of air, lit
// by the same sun as the ground (so it shows a phase). Drawn far off behind everything.
function makeEarth() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 512;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	const ocean = ctx.createLinearGradient( 0, 0, 0, 256 );
	ocean.addColorStop( 0, '#e8f0f8' );
	ocean.addColorStop( 0.1, '#2a5c9a' );
	ocean.addColorStop( 0.5, '#1d4f8f' );
	ocean.addColorStop( 0.9, '#2a5c9a' );
	ocean.addColorStop( 1, '#f2f6fa' );
	ctx.fillStyle = ocean;
	ctx.fillRect( 0, 0, 512, 256 );
	// Land: a few soft blotches of green and tan.
	let seed = 7;
	const random = () => ( ( seed = Math.imul( seed ^ ( seed >>> 15 ), 0x2c1b3c6d ) + 0x6d2b79f5 | 0 ) >>> 0 ) / 0x100000000;
	for ( let i = 0; i < 40; i ++ ) {

		ctx.fillStyle = random() < 0.5 ? 'rgba( 92, 120, 70, 0.8 )' : 'rgba( 168, 140, 96, 0.75 )';
		ctx.beginPath();
		ctx.ellipse( random() * 512, 50 + random() * 156, 8 + random() * 34, 6 + random() * 22, random() * Math.PI, 0, Math.PI * 2 );
		ctx.fill();

	}

	// Cloud: swirls and bands.
	for ( let i = 0; i < 160; i ++ ) {

		ctx.strokeStyle = `rgba( 255, 255, 255, ${ 0.25 + random() * 0.5 } )`;
		ctx.lineWidth = 2 + random() * 7;
		ctx.beginPath();
		const y = random() * 256;
		const x = random() * 512;
		ctx.ellipse( x, y, 10 + random() * 40, 3 + random() * 10, ( random() - 0.5 ) * 0.6, 0, Math.PI * ( 0.6 + random() ) );
		ctx.stroke();

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const material = new ShaderMaterial( {
		uniforms: { map: { value: texture }, clouds: { value: null }, cloudy: { value: 0 }, sun: { value: new Vector3( 1, 0, 0 ) }, glow: { value: new Color( 0x8fc4ff ) } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vUv = uv;
				vNormal = normalize( mat3( modelMatrix ) * normal );
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vView = normalize( cameraPosition - world.xyz );
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D map;
			uniform sampler2D clouds;
			uniform float cloudy;
			uniform vec3 sun;
			uniform vec3 glow;
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec3 n = normalize( vNormal );
				float day = smoothstep( - 0.08, 0.2, dot( n, sun ) );
				float rim = pow( 1.0 - max( dot( n, normalize( vView ) ), 0.0 ), 3.0 );
				vec3 face = texture2D( map, vUv ).rgb;
				if ( cloudy > 0.0 ) face = mix( face * 1.25, vec3( 0.92 ), texture2D( clouds, vUv ).r * 0.9 );
				vec3 colour = face * ( 0.03 + 1.4 * day ) + glow * rim * day * 0.8;
				gl_FragColor = vec4( colour, 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		depthWrite: false,
	} );
	const mesh = new Mesh( new SphereGeometry( 1, 48, 24 ), material );
	// three.js puts a sphere's poles on Y, the Moon's frame its north on Z: near enough the Earth's.
	mesh.rotation.x = Math.PI / 2;
	mesh.renderOrder = - 1;
	mesh.name = 'earth-in-the-sky';
	// Seen big (low over your Moon base): NASA's picture of it and its clouds (the galaxy view's), once.
	mesh.userData.dress = () => {

		mesh.userData.dress = null;
		const own = ( file, colorSpace ) => loadPicture( `/orrery/${ file }.webp`, { colorSpace } );
		Promise.all( [ own( 'earth', SRGBColorSpace ), own( 'earth-clouds', NoColorSpace ) ] ).then( ( [ map, clouds ] ) => {

			material.uniforms.map.value.dispose();
			material.uniforms.map.value = map;
			material.uniforms.clouds.value = clouds;
			material.uniforms.cloudy.value = 1;

		}, () => {} );

	};
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	return mesh;

}


// A world's own sky (Mars's, look.sky): a sphere round the camera, drawn first, over the stars, as
// much of it as `day` (none from space: placeSky). Darker overhead and pale toward the horizon, and
// round the sun a paler, bluer glow, as the fine dust in Mars's air scatters the sun's light
// forward (its sunsets are blue). Never hit: it's sky.
function makeSky( { overhead, horizon, sun } ) {

	const material = new ShaderMaterial( {
		uniforms: {
			overhead: { value: new Color( overhead ) },
			horizon: { value: new Color( horizon ) },
			glow: { value: new Color( sun ) },
			sun: { value: new Vector3( 0, 1, 0 ) },
			up: { value: new Vector3( 0, 1, 0 ) },
			day: { value: 1 },
		},
		vertexShader: /* glsl */ `
			varying vec3 vWorld;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vWorld = world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 overhead;
			uniform vec3 horizon;
			uniform vec3 glow;
			uniform vec3 sun;
			uniform vec3 up;
			uniform float day;
			varying vec3 vWorld;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec3 d = normalize( vWorld - cameraPosition );
				float high = dot( d, up );
				vec3 colour = mix( horizon, overhead, smoothstep( - 0.02, 0.75, high ) );
				float toward = max( dot( d, normalize( sun ) ), 0.0 );
				colour = mix( colour, glow, pow( toward, 10.0 ) * 0.55 + pow( toward, 400.0 ) * 0.4 );
				gl_FragColor = vec4( colour, day );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		side: BackSide,
		// Over the stars by its share (`day`), before everything else, and behind it all: blended
		// without being sorted with what's see-through.
		blending: CustomBlending,
		blendSrc: SrcAlphaFactor,
		blendDst: OneMinusSrcAlphaFactor,
		depthWrite: false,
		depthTest: false,
	} );
	const mesh = new Mesh( new SphereGeometry( 1, 48, 24 ), material );
	mesh.renderOrder = - 2;
	mesh.name = 'sky';
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	return mesh;

}

// Phobos as seen from Mars: a lumpy grey-brown potato of a moon (27 × 22 × 18 km, the darkest of
// grey: it reflects 7 % of the light that falls on it), lit by the same sun as the ground, so it
// shows a phase. Drawn far off behind everything, over the sky.
function makePhobos() {

	const geometry = new SphereGeometry( 1, 32, 16 );
	const position = geometry.attributes.position;
	let seed = 11;
	const random = () => ( ( seed = Math.imul( seed ^ ( seed >>> 15 ), 0x2c1b3c6d ) + 0x6d2b79f5 | 0 ) >>> 0 ) / 0x100000000;
	// Its shape: stretched along one axis, a few dents (Stickney, its great crater, the biggest).
	const dents = Array.from( { length: 9 }, ( _, i ) => ( { at: new Vector3( random() - 0.5, random() - 0.5, random() - 0.5 ).normalize(), size: i === 0 ? 0.55 : 0.18 + random() * 0.2, depth: i === 0 ? 0.16 : 0.05 + random() * 0.05 } ) );
	const p = new Vector3();
	for ( let i = 0; i < position.count; i ++ ) {

		p.fromBufferAttribute( position, i );
		let r = 1;
		for ( const dent of dents ) {

			const d = p.distanceTo( dent.at ) / dent.size;
			if ( d < 1 ) r -= dent.depth * ( 1 - d * d ) ** 2;

		}

		p.multiplyScalar( r );
		position.setXYZ( i, p.x * 1.2, p.y * 0.97, p.z * 0.8 );

	}

	geometry.computeVertexNormals();
	const material = new ShaderMaterial( {
		uniforms: { sun: { value: new Vector3( 1, 0, 0 ) }, colour: { value: new Color( 0x6f655c ) } },
		vertexShader: /* glsl */ `
			varying vec3 vNormal;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vNormal = normalize( mat3( modelMatrix ) * normal );
				gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4( position, 1.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 sun;
			uniform vec3 colour;
			varying vec3 vNormal;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float day = max( dot( normalize( vNormal ), sun ), 0.0 );
				gl_FragColor = vec4( colour * ( 0.04 + 1.8 * day ), 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		depthWrite: false,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.rotation.set( 0.4, 1.1, 0.2 );
	mesh.renderOrder = - 1;
	mesh.name = 'phobos-in-the-sky';
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	return mesh;

}

// Mars as seen from Phobos (and Charon from Pluto, Pluto from Charon, Saturn from Enceladus: OVERHEAD): its picture (the
// orrery's), a thin rim of its air (none for Charon), lit by the same sun as the ground, so it shows a
// phase. Drawn far off behind everything; the ground hides it where it's under the horizon. Every
// world's body is made as the page opens, so its picture is fetched only the first time it's drawn
// (driving on the world it hangs over): until then it's its own plain colour.
function makeOverhead( id ) {

	const { picture, colour, glow, faces } = OVERHEAD[ id ];

	const rust = new DataTexture( new Uint8Array( [ ...colour, 255 ] ), 1, 1 );
	rust.colorSpace = SRGBColorSpace;
	rust.needsUpdate = true;
	const material = new ShaderMaterial( {
		uniforms: { map: { value: rust }, sun: { value: new Vector3( 1, 0, 0 ) }, glow: { value: new Color( glow ) } },
		vertexShader: /* glsl */ `
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vUv = uv;
				vNormal = normalize( mat3( modelMatrix ) * normal );
				vec4 world = modelMatrix * vec4( position, 1.0 );
				vView = normalize( cameraPosition - world.xyz );
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform sampler2D map;
			uniform vec3 sun;
			uniform vec3 glow;
			varying vec2 vUv;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec3 n = normalize( vNormal );
				float day = smoothstep( - 0.05, 0.25, dot( n, sun ) );
				float rim = pow( 1.0 - max( dot( n, normalize( vView ) ), 0.0 ), 4.0 );
				vec3 colour = texture2D( map, vUv ).rgb * ( 0.02 + 1.3 * day ) + glow * rim * day * 0.5;
				gl_FragColor = vec4( colour, 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		depthWrite: false,
	} );
	// (A SphereGeometry's u runs from -X round by +Z: turned so its 0° E faces the frame's X, and its
	// poles on Z, the frame's north.)
	const kept = overheadShapes[ faces ];
	const geometry = kept ?? new SphereGeometry( 1, 64, 32 ).rotateY( Math.PI / 2 ).rotateX( Math.PI / 2 );
	overheadShapes[ faces ] = geometry;
	// (Seen from the world it hangs over, along the frame's -X: turned round, so that's its 0° E.)
	if ( faces && ! kept ) geometry.rotateZ( Math.PI );
	const mesh = new Mesh( geometry, material );
	mesh.renderOrder = - 1;
	mesh.name = `${ id }-in-the-sky`;
	mesh.raycast = () => {};
	mesh.frustumCulled = false;
	mesh.onBeforeRender = () => {

		mesh.onBeforeRender = () => {};
		new TextureLoader().load( picture, texture => {

			texture.colorSpace = SRGBColorSpace;
			material.uniforms.map.value = texture;
			rust.dispose();

		} );

	};
	return mesh;

}
