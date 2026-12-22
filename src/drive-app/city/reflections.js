import { MathUtils } from 'three';

// Keeps what the city mirrors (sky.js's environment map, also a good part of the light on everything) in step
// with the sky. Drawing the map again takes some milliseconds, so it can't be done each frame; done only now
// and then, the whole city jumped brighter or darker each time (twice as bright in one step at dawn). So
// between drawings the map's strength follows the sky's brightness, and it's drawn again before the two
// are far apart: each new one comes in as bright as the last was showing.

// Drawn again once the sky's this much brighter or darker than in the map, or the sun's moved on this far
// (hours); never sooner after the last than GAP (s), as when the weather or the hour's being changed.
const APART = 1.08, HOURS = 1.2, GAP = 0.6;
const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

// About how bright the sky is as a whole, from its dome's colours (sky.js's uniforms).
export function skyBrightness( u ) {

	const clear = 0.85 * lum( u.zenith.value ) + 0.21 * lum( u.horizon.value );
	const cloud = ( lum( u.cloudLight.value ) + lum( u.cloudDark.value ) ) / 2;
	return MathUtils.lerp( clear, cloud, MathUtils.lerp( 0.2, 0.9, u.cover.value ) ) + 0.02;

}

// uniforms: the dome's. update( dt, hour, flashing ) each frame: { again: draw the map now, share: how strongly to show it }.
export function startReflections( uniforms ) {

	let drawn = null, at = 0, since = Infinity, share = 1;
	return {
		update( dt, hour, flashing = false ) {

			since += dt;
			// (Lightning isn't the sky: it's not to be caught in the map and stay.)
			if ( flashing ) return { again: false, share };
			const now = skyBrightness( uniforms ), apart = drawn === null ? Infinity : Math.max( now / drawn, drawn / now );
			const moved = Math.abs( ( ( hour - at + 36 ) % 24 ) - 12 );
			const again = since >= GAP && ( apart > APART || moved > HOURS );
			if ( again ) { drawn = now; at = hour; since = 0; }
			share = drawn === null ? 1 : now / drawn;
			return { again, share };

		},
	};

}
