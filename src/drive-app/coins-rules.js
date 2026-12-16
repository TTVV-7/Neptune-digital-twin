// Coins (docs/world-drive.md, "Coins and your garage", since 2026-12-10): what driving earns to
// spend, and what there is to spend it on. Plain data and small functions, nothing of three.js or
// the browser, so the Worker imports it too (worker/drive/coins.js): the page shows what the Worker
// counts, by the same rules.
//
// Coins come from XP: every COIN_XP of it is a coin, so whatever earns XP earns coins (each km,
// a new area, a start spot, a Discovery, the day's first drive, tricks), the pass's 1.5 times
// included (levels.js's SUPPORTER_XP), and they're as hard to make up as levels are: the Worker's
// caps on what a report can say are theirs too. Nothing earns coins that doesn't earn XP, so a
// player's coins earned are their XP / COIN_XP (xpOf: their account's best player's, as their
// level), and what's spent is kept in D1 (coin_buys, migration 0029), so a balance is the one sum
// less the other. Players who'd driven before coins came have the coins of what they drove.
//
// Tom's numbers (2026-12-10): about 10 coins a minute of driving, +20 a new area, +20 a
// Discovery, +50 a start spot; a bonus Earth drive 300 coins, raised to 2,000 on 2026-12-11 so it's a real goal and never
// beats a day pass, and to 3,000 on 2026-12-14 (Tom: coins shouldn't be an easy way round the pass;
// about 5 hours of driving, 3 and a bit with the pass's 1.5 times)
// (still one bonus a day an address);
// the garage's decorations 50 to 400; Garage looks the level track unlocks bought early for 100 to
// 400 (the pass's own stay the pass's).

import { REWARDS } from './levels.js';
import { BASE, HOME, baseBlock } from './base-rules.js';

export const COIN_XP = 5;

// The coins of `xp` earned.
export function coinsOf( xp ) {

	return Number.isFinite( xp ) && xp > 0 ? Math.floor( xp / COIN_XP ) : 0;

}

// "1,240": a number of coins as they're shown.
export function coinText( coins ) {

	return Math.max( 0, Math.floor( coins ) ).toLocaleString( 'en-US' );

}

// A bonus Earth drive: kept until the address has had its free one for the day, then taken (one
// bonus a day an address, a find's or a coin's: worker/drive/find-bonus.js's BONUS_A_DAY), so
// coins can't add to the Maps bill past what the caps allow. At most DRIVES_HELD bought and not yet
// taken, so nobody spends all they have on drives they can't use for weeks.
export const EARTH_DRIVE = 'earth-drive';
export const DRIVE_PRICE = 3000;
export const DRIVES_HELD = 3;

// The garage's decorations (home-garage.js draws each one it has): bought once each.
export const DECOR = [
	{ id: 'decor-sign', name: 'Name sign', does: 'Your nickname in lights over the door', price: 50, icon: '🪧' },
	{ id: 'decor-flag', name: 'Flag', does: 'A flag on a pole by the door', price: 100, icon: '🚩' },
	{ id: 'decor-paint-red', name: 'Red paint', does: 'The garage painted racing red', price: 100, icon: '🟥', paint: 0xc8283a },
	{ id: 'decor-paint-blue', name: 'Blue paint', does: 'The garage painted deep blue', price: 100, icon: '🟦', paint: 0x2856c8 },
	{ id: 'decor-neon', name: 'Neon strip', does: 'A neon strip round the roof', price: 150, icon: '💡' },
	{ id: 'decor-dish', name: 'Satellite dish', does: 'A dish on the roof, pointed at the Earth', price: 200, icon: '📡' },
	{ id: 'decor-pad', name: 'Landing lights', does: 'Lights round the pad out front', price: 250, icon: '🛬' },
	{ id: 'decor-gold', name: 'Gold door', does: 'A gold garage door', price: 400, icon: '🏆' },
];

// Garage upgrades (home-garage.js; Tom, 2026-12-10): the garage starts as a plain shed, and coins
// buy a bigger building for it, made with hi3D (drive/public/garages/). The best one bought is the
// one that stands; the decorations go on whichever it is. Bought once each, in any order.
export const HOMES = [
	{ id: 'home-garage', name: 'Lunar garage', does: 'A proper garage in white and orange, with a solar panel and an antenna', price: 600, icon: '🏠' },
	{ id: 'home-hangar', name: 'Dome hangar', does: 'A big hangar with a glowing door, joined to a dome by an airlock', price: 1500, icon: '🛖' },
];

// The building that stands for `owned` (ids bought): the dearest upgrade bought, or null (the shed).
export function homeOf( owned ) {

	return [ ...HOMES ].reverse().find( item => owned?.has( item.id ) ) ?? null;

}

// Pets (pets.js; Tom, 2026-12-10): they live by your garage on the Moon and grow up as your level
// does. The pup is free to adopt; the others cost coins; each is adopted once. Their wear (WEAR) is
// bought once and put on any of them (which pet wears what, and their names, are kept in this
// browser: pets.js).
export const PETS = [
	{ id: 'pet-pup', kind: 'pup', name: 'Moon pup', does: 'A loyal pup that runs out to meet you', price: 0, icon: '🐶' },
	{ id: 'pet-cat', kind: 'cat', name: 'Space cat', does: 'Naps on the garage roof, mostly', price: 200, icon: '🐱' },
	{ id: 'pet-bot', kind: 'bot', name: 'Robo-pup', does: 'A little rover with a wagging antenna', price: 400, icon: '🤖' },
];
export const WEAR = [
	{ id: 'wear-bow', name: 'Bow tie', does: 'A red bow tie', price: 50, icon: '🎀' },
	{ id: 'wear-party', name: 'Party hat', does: 'A striped party hat', price: 100, icon: '🥳' },
	{ id: 'wear-helmet', name: 'Space helmet', does: 'A bubble helmet, as the Moon has no air', price: 150, icon: '🧑‍🚀' },
	{ id: 'wear-crown', name: 'Crown', does: 'A gold crown', price: 300, icon: '👑' },
];
// Your character's extras (character.js: the Garage's "You" tab, worn walking): bought once each,
// the colours being free. Tom's prices (2026-12-15), as the garage's decorations: 50 to 400.
export const OUTFITS = [
	{ id: 'outfit-shades', name: 'Sunglasses', does: 'Dark glasses, worn with any hat or none', price: 50, icon: '🕶️' },
	{ id: 'outfit-tophat', name: 'Top hat', does: 'A tall black top hat in place of the helmet', price: 100, icon: '🎩' },
	{ id: 'outfit-chrome', name: 'Chrome jetpack', does: 'A mirror-polished jetpack', price: 150, icon: '🪞' },
	{ id: 'outfit-cape', name: 'Cape', does: 'A cape that flies out behind you', price: 200, icon: '🦸' },
	{ id: 'outfit-rainbow', name: 'Rainbow flames', does: 'The jetpack burns every colour', price: 250, icon: '🌈' },
	{ id: 'outfit-crown', name: 'Crown', does: 'A gold crown in place of the helmet', price: 300, icon: '👑' },
	{ id: 'outfit-gold', name: 'Gold suit', does: 'A shining gold suit', price: 400, icon: '🥇' },
];

// A pet's age by your level: [ from level, the word for it, its size ].
export const PET_AGES = [
	[ 1, 'baby', 0.9 ],
	[ 10, 'young', 1.2 ],
	[ 25, 'grown', 1.5 ],
	[ 40, 'legend', 1.7 ],
];

export function petAge( level ) {

	const [ from, word, size ] = PET_AGES.filter( ( [ at ] ) => at <= Math.max( 1, level ) ).pop();
	const next = PET_AGES.find( ( [ at ] ) => at > level );
	return { from, word, size, next: next ? { level: next[ 0 ], word: next[ 1 ] } : null };

}

// Your garage (home-garage.js): on the Moon, which is free to drive any time, on the flat mare a
// couple of km east of Tranquility Base (Apollo 11's lander, world-hardware.js, stays clear), its
// door facing HOME_FRONT (degrees from north: south). "Go to my garage" drops in at HOME_PLACE, the
// pad out in front of the door, facing it.
export { HOME };
export const HOME_FRONT = 180;
const MOON_RADIUS = 1737400;
export const HOME_PLACE = {
	world: 'moon',
	name: 'Your garage',
	region: 'Near Tranquility Base · the Moon',
	lat: HOME.lat - 45 / MOON_RADIUS * 180 / Math.PI,
	lon: HOME.lon,
	heading: 0,
};

// The garage's paint: the last paint bought, else its plain white.
export const PLAIN_PAINT = 0xe4e6ea;

// Garage looks on the level track (levels.js's REWARDS), bought before the level: dearer the later
// the level, 100 to 400 in 50s. The pass's own looks (none of the track's) aren't for coins.
export const LOOK_PRICE = { least: 100, most: 400, perLevel: 6 };

export function lookPrice( level ) {

	const raw = LOOK_PRICE.least + level * LOOK_PRICE.perLevel;
	return Math.min( LOOK_PRICE.most, Math.max( LOOK_PRICE.least, Math.round( raw / 50 ) * 50 ) );

}

export const lookItem = ( part, id ) => `look:${ part }:${ id }`;

export const LOOKS = REWARDS.filter( reward => reward.kind === 'look' ).map( reward => ( {
	id: lookItem( reward.part, reward.id ),
	part: reward.part,
	look: reward.id,
	name: reward.name,
	level: reward.level,
	price: lookPrice( reward.level ),
} ) );

const BY_ID = new Map( [
	[ EARTH_DRIVE, { id: EARTH_DRIVE, name: 'Bonus Earth drive', price: DRIVE_PRICE, kind: 'drive' } ],
	...DECOR.map( item => [ item.id, { ...item, kind: 'decor' } ] ),
	...HOMES.map( item => [ item.id, { ...item, kind: 'home' } ] ),
	...PETS.map( item => [ item.id, { ...item, pet: item.kind, kind: 'pet' } ] ),
	...WEAR.map( item => [ item.id, { ...item, kind: 'wear' } ] ),
	...OUTFITS.map( item => [ item.id, { ...item, kind: 'outfit' } ] ),
	...LOOKS.map( item => [ item.id, { ...item, kind: 'look' } ] ),
	// Your Moon base's buildings (base-rules.js).
	...BASE.map( item => [ item.id, { ...item, kind: 'base' } ] ),
] );

// The item with this id ({ id, name, price, kind: 'drive', 'decor', 'home', 'pet', 'wear',
// 'outfit', 'look' or 'base' }), or null.
export function itemOf( id ) {

	return typeof id === 'string' ? BY_ID.get( id ) ?? null : null;

}

// Whether an item is had once (all but the Earth drive, which is used up).
export function once( id ) {

	return id !== EARTH_DRIVE;

}

// Whether a look (a Garage part and choice, paint.js's) has been bought: `owned` the ids bought.
export function lookBought( owned, part, id ) {

	const as = part === 'smoke' ? 'colour' : part;
	return !! owned && owned.has( lookItem( as, id ) );

}

// What `state` ({ coins, owned: Set, drives }) can do about `id`: 'buy', 'owned', 'poor' (not
// enough coins), 'full' (DRIVES_HELD drives held), 'level' (a base build of a higher base level),
// 'needs' (a base building whose `needs` isn't
// bought yet), or 'unknown'.
export function canBuy( state, id ) {

	const item = itemOf( id );
	if ( ! item ) return 'unknown';
	if ( once( id ) && state.owned.has( id ) ) return 'owned';
	if ( id === EARTH_DRIVE && state.drives >= DRIVES_HELD ) return 'full';
	if ( item.kind === 'base' && baseBlock( state.owned, id ) ) return baseBlock( state.owned, id );
	return state.coins >= item.price ? 'buy' : 'poor';

}
