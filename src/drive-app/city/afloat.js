// Whether the ride's a boat: it turns into one on the water, and stays one until it's down on land
// again (Tom, 2026-12-23: a hop or a drift's jump used to turn it back into the car in the air).
//
// The water's own level is 0: a bridge's deck, a dock, the shore and the air are all above it.

// How long (s) it's down on the other before it turns, and how high (m) is still the water: a little
// more for a boat nosing up the shore, so it doesn't flicker at the water's edge (not for one that
// has come down on it out of the air: a low beach is land).
const TURN = 0.25, WET = 0.3, WET_BOAT = 0.6;

export function createAfloat() {

	let time = 0, flew = false;
	const float = {
		on: false,
		reset() { float.on = false; time = 0; flew = false; },
		// Each frame: grounded, y: the ride's; ground: the land's own height there (the sea's bed);
		// flooded: it's on a flood's deep water, however high that lies (flood.js); under: it's in a tunnel. True on the frame it turns.
		update( dt, { grounded, y, ground, flooded = false, under = false } ) {

			// (In the air it's whatever it was when it left.)
			if ( ! grounded ) {

				flew = true;
				return false;

			}

			const wet = ! under && ( flooded || y < ( float.on && ! flew ? WET_BOAT : WET ) && ground < 1 );
			if ( wet ) flew = false;
			time = wet === float.on ? 0 : time + dt;
			if ( time <= TURN ) return false;
			float.on = wet;
			time = 0;
			return true;

		},
	};
	return float;

}
