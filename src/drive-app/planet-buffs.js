// Planet buffs (docs/world-drive.md, "Discoveries", "Planet buffs"): each world off the Earth has a
// driving buff that BUFF_AT of its Discoveries unlock. One is worn at a time, picked in the
// Discoveries book, and it works on every world, the Earth too: a reason to go out there that comes
// home with you. It's a little more of the level track's upgrades (levels.js's UPGRADES: engine,
// turbo, air, springs), multiplied onto them and held under CAPS, and off in a challenge's run as
// they are (main.js), so the boards stay a test of driving. Plain functions and a list, nothing of
// three.js, so the tests can read them in node.

import { FINDS_ON } from './finds-data.js';

// Discoveries on a world that unlock its buff.
export const BUFF_AT = 3;
// Where the buff being worn is kept (its world's id), in this browser.
export const BUFF_STORAGE = 'worlddrive.buff';

// Each world's buff: its name, what it does in words, and its multipliers (parts not named stay 1).
export const BUFFS = [
	{ world: 'moon', id: 'moon-boots', name: 'Moon boots', does: 'Jumps launch 15% higher', tuning: { springs: 1.15 } },
	{ world: 'mars', id: 'dust-devil', name: 'Dust devil', does: 'Boost lasts 15% longer and refills faster', tuning: { turbo: 1.15 } },
	{ world: 'vesta', id: 'tumble', name: 'Vesta tumble', does: 'Spin and flip 10% faster in the air', tuning: { air: 1.1 } },
	{ world: 'ceres', id: 'cryovolcano', name: 'Cryovolcano', does: 'Jumps 8% higher, boost lasts 8% longer', tuning: { springs: 1.08, turbo: 1.08 } },
	{ world: 'mercury', id: 'winged-wheels', name: 'Winged wheels', does: '6% more top speed and acceleration', tuning: { engine: 1.06 } },
	{ world: 'venus', id: 'greenhouse', name: 'Greenhouse turbo', does: 'Boost lasts 12% longer, 3% more speed', tuning: { turbo: 1.12, engine: 1.03 } },
	{ world: 'phobos', id: 'orbit-hopper', name: 'Orbit hopper', does: 'Jumps 8% higher, spins 8% faster', tuning: { springs: 1.08, air: 1.08 } },
	{ world: 'pluto', id: 'heart-glider', name: 'Heart glider', does: 'Spins 8% faster, 4% more speed', tuning: { air: 1.08, engine: 1.04 } },
	{ world: 'charon', id: 'kubrick-climber', name: 'Kubrick climber', does: 'Jumps 10% higher, 4% more speed', tuning: { springs: 1.1, engine: 1.04 } },
];

// The most any part comes to, upgrades and buff together: a little past the level track's best
// (engine 1.15, turbo 1.6, air 1.3, springs 1.36), and air's under the three times a second the
// Worker's scores allow (worker/drive/scores.js's RATE).
export const CAPS = Object.freeze( { engine: 1.2, turbo: 1.8, air: 1.4, springs: 1.5 } );

export function buffOf( world ) {

	return BUFFS.find( buff => buff.world === world ) ?? null;

}

// Whether `counts` ({ moon: 3, ... }, find-rewards.js's countsOf) has unlocked `world`'s buff.
export function buffUnlocked( world, counts ) {

	return !! buffOf( world ) && ( counts?.[ world ] ?? 0 ) >= Math.min( BUFF_AT, FINDS_ON[ world ]?.length ?? BUFF_AT );

}

// The buff worn: the one kept, if it's still unlocked, or null.
export function wornBuff( kept, counts ) {

	return kept && buffUnlocked( kept, counts ) ? buffOf( kept ) : null;

}

// The upgrades' tuning with `buff` on: each part multiplied, held under CAPS (never lowered below
// what the upgrades give on their own). The same object back with no buff.
export function withBuff( tuning, buff ) {

	if ( ! buff ) return tuning;
	const next = { ...tuning };
	for ( const [ part, times ] of Object.entries( buff.tuning ) ) next[ part ] = Math.max( tuning[ part ], Math.min( CAPS[ part ], tuning[ part ] * times ) );
	return Object.freeze( next );

}

// The buffs that collecting a find on `world`, going from `before` to `after` finds there, unlocks.
export function buffUnlockedBy( world, before, after ) {

	const buff = buffOf( world );
	if ( ! buff ) return null;
	const at = Math.min( BUFF_AT, FINDS_ON[ world ]?.length ?? BUFF_AT );
	return before < at && after >= at ? buff : null;

}

// The kept buff's world, or null (no storage: node, a locked-down browser).
export function readWorn() {

	try {

		const id = globalThis.localStorage?.getItem( BUFF_STORAGE ) ?? null;
		return buffOf( id ) ? id : null;

	} catch {

		return null;

	}

}

export function keepWorn( world ) {

	try {

		if ( world ) globalThis.localStorage?.setItem( BUFF_STORAGE, world );
		else globalThis.localStorage?.removeItem( BUFF_STORAGE );

	} catch {}

}
