// Where snow lies: one rule for the ground round the ride, the country beyond it and the roofs, so they agree.
// Above the season's snow line (place.js's snowLineAt) everything's white; below it the snow thins out over a
// narrow band of height, a bit higher up on slopes that face the sun than on shaded ones. What's falling
// (weather.js) lays it everywhere. Plain JS but for the shaders' text, tested in node (scripts/test-city-snow.mjs).

// The rule of thumb's line is where it lies for good; in practice it's white from this much (m) lower.
const EARLY = 160;
// How much height (m) it thins out over, and how much higher it starts on a slope facing the sun (lower on one facing away).
export const BAND = 45, SUNNY = 50;

const smooth = ( a, b, v ) => { const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };

/** From how high (m above the sea) all's white, by the season's snow line. */
export const whiteFrom = line => line - EARLY;

/**
 * How white the ground is, 0 to 1: by how far it is over whiteFrom's height (m), and how much it rises to the
 * `north` (m for each metre). south: whether it's the southern half of the world, where the sun's in the north.
 */
export function snowOn( over, north = 0, south = false ) {

	return smooth( - BAND, 0, over - SUNNY * Math.max( - 1, Math.min( 1, ( south ? - north : north ) * 2.5 ) ) );

}

/** From how white it is the ground's driven on as snow. */
export const DEEP = 0.55;

// How much the weather has laid, 0 to 1 (weather.js sets it), shared by everything that's snowed on.
export const SNOWFALL = { snowLaid: { value: 0 } };

// How much of a spot snow covers, from how white it is there and how high it stands out of the ground close to ( grain, 0 to 1 ):
// thin snow shows the ground through it, evenly, and what stands up longest.
export const SNOW_GLSL = /* glsl */`
uniform float snowLaid;
float snowCover( float white, float grain ) {
	float lies = max( white, snowLaid );
	return clamp( lies * 1.6 - ( 1.0 - lies ) * ( 0.25 + grain ), 0.0, 1.0 );
}`;
// Its colour (as light as the whitest paint here, and a little blue).
export const SNOW_COLOUR = 'vec3( 0.80, 0.84, 0.89 )';
