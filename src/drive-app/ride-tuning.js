import { storedCounts } from './find-rewards.js';
import { tuningAt } from './levels.js';
import { readWorn, withBuff, wornBuff } from './planet-buffs.js';

// What your level and the planet buff you wear do to every ride (Driver.setTuning), in the main game
// and in City Drive alike.

// The upgrades at a level (levels.js's tuningAt), worked out once a level: asked every frame.
const tunings = new Map();
const tuningFor = level => tunings.get( level ) ?? tunings.set( level, tuningAt( level ) ).get( level );
// The planet buff worn (planet-buffs.js), looked at again every BUFF_LOOK s (it's kept in
// localStorage, changed in the Discoveries book or unlocked by a find), and the upgrades with it on.
const BUFF_LOOK = 0.5;
let buffWorn = null;
let buffLooked = Infinity;
const buffed = new Map();
export function rideTuning( level, dt ) {

	buffLooked += dt;
	if ( buffLooked >= BUFF_LOOK ) {

		buffLooked = 0;
		buffWorn = wornBuff( readWorn(), storedCounts() );

	}

	const key = `${ level }:${ buffWorn?.id ?? '' }`;
	return buffed.get( key ) ?? buffed.set( key, withBuff( tuningFor( level ), buffWorn ) ).get( key );

}
