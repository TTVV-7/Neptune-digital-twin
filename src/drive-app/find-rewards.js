// What Discoveries earn (docs/world-drive.md, "Discoveries", "What finding them earns"): each world's
// own paint colour and underglow, which only finds there unlock (neither the pass nor a level does),
// and a boost rush as each is collected. Plain functions and a list, nothing of three.js, so
// scripts/test-drive-finds.mjs and paint.js can read them in node. The finds counted are those kept
// in this browser (finds.js's localStorage, the Worker's for the player's account merged in), so
// nothing new is stored: an unlock is only ever the count reached.

import { FINDS_ON } from './finds-data.js';
import { STORAGE, countIn, readStored } from './finds-rules.js';
import { WORLDS } from './worlds.js';

// A world's paint comes at PAINT_AT finds there, its underglow with every one of them.
export const PAINT_AT = 5;
// The boost rush: the gauge filled, and for RUSH s boosting doesn't drain it. Not in a challenge's
// run, where nothing about a find changes the drive.
export const RUSH = 20;

// Each world's two looks, by part ('colour' a body colour, 'glow' an underglow) as paint.js lists
// them. `count` is how many of the world's finds unlock it.
export const FIND_LOOKS = [
	{ world: 'moon', part: 'colour', id: 'regolith', name: 'Regolith grey', hex: 0x8d8a86 },
	{ world: 'moon', part: 'glow', id: 'earthshine', name: 'Earthshine', hex: 0x6fa8ff },
	{ world: 'mars', part: 'colour', id: 'rust', name: 'Martian rust', hex: 0xb5532a },
	{ world: 'mars', part: 'glow', id: 'mars-dusk', name: 'Martian dusk', hex: 0x3f86d8 },
	{ world: 'vesta', part: 'colour', id: 'vesta-basalt', name: 'Vesta basalt', hex: 0x55504b },
	{ world: 'vesta', part: 'glow', id: 'dawn', name: 'Dawn ion', hex: 0x5a6bff },
	{ world: 'ceres', part: 'colour', id: 'ceres-charcoal', name: 'Ceres charcoal', hex: 0x38373a },
	{ world: 'ceres', part: 'glow', id: 'occator', name: 'Occator bright', hex: 0xbffff0 },
	{ world: 'mercury', part: 'colour', id: 'caloris', name: 'Caloris bronze', hex: 0x9a7b5c },
	{ world: 'mercury', part: 'glow', id: 'sunward', name: 'Sunward gold', hex: 0xffc23a },
	{ world: 'venus', part: 'colour', id: 'cloud-top', name: 'Cloud-top cream', hex: 0xe6d29a },
	{ world: 'venus', part: 'glow', id: 'sulfur', name: 'Sulfur', hex: 0xd4ff2e },
	{ world: 'phobos', part: 'colour', id: 'stickney', name: 'Stickney grey', hex: 0x6b625a },
	{ world: 'phobos', part: 'glow', id: 'marsrise', name: 'Marsrise', hex: 0xff5a26 },
	{ world: 'pluto', part: 'colour', id: 'tholin', name: 'Tholin red', hex: 0x8a3f24 },
	{ world: 'pluto', part: 'glow', id: 'pluto-haze', name: 'Pluto haze', hex: 0x4f8dff },
	{ world: 'charon', part: 'colour', id: 'charon-ice', name: 'Charon ice', hex: 0xa9adb3 },
	{ world: 'charon', part: 'glow', id: 'neverland', name: 'Neverland red', hex: 0xd2443a },
	{ world: 'enceladus', part: 'colour', id: 'enceladus-snow', name: 'Enceladus snow', hex: 0xe9f1f7 },
	{ world: 'enceladus', part: 'glow', id: 'tiger-stripe', name: 'Tiger stripe blue', hex: 0x4fc8ff },
	{ world: 'deimos', part: 'colour', id: 'deimos-dust', name: 'Deimos dust', hex: 0x9c8a78 },
	{ world: 'deimos', part: 'glow', id: 'dread-red', name: 'Dread red', hex: 0xff4a2a },
	{ world: 'bennu', part: 'colour', id: 'bennu-rubble', name: 'Bennu rubble', hex: 0x3c3a38 },
	{ world: 'bennu', part: 'glow', id: 'tagsam-gold', name: 'TAGSAM gold', hex: 0xffc23a },
].map( look => ( { ...look, count: look.part === 'colour' ? PAINT_AT : FINDS_ON[ look.world ].length } ) );

// The choices for paint.js's lists: { id, name, hex, find: { world, count } }.
export function choicesFor( part ) {

	return FIND_LOOKS.filter( look => look.part === part ).map( ( { id, name, hex, world, count } ) => ( { id, name, hex, find: { world, count } } ) );

}

// What a Garage choice needs: { world, count }, or null when no find unlocks it.
export function findUnlock( part, id ) {

	const look = FIND_LOOKS.find( look => look.part === part && look.id === id );
	return look ? { world: look.world, count: look.count } : null;

}

// How many finds each world has among `ids`: { moon: 3, ... }.
export function countsOf( ids ) {

	return Object.fromEntries( Object.keys( FINDS_ON ).map( world => [ world, countIn( ids, world ).have ] ) );

}

// The counts this browser has (localStorage's finds), or {} where there's no storage (node, a
// locked-down browser). The Garage asks for every choice it marks: worked out again only when what's
// kept has changed.
let cached = { text: undefined, counts: {} };
export function storedCounts() {

	let text = null;
	try {

		text = globalThis.localStorage?.getItem( STORAGE ) ?? null;

	} catch {

		return {};

	}

	if ( text !== cached.text ) cached = { text, counts: countsOf( Object.keys( readStored( text ) ) ) };
	return { ...cached.counts };

}

// The looks that collecting a find on `world`, going from `before` to `after` finds there, unlocks.
export function unlockedBy( world, before, after ) {

	return FIND_LOOKS.filter( look => look.world === world && before < look.count && after >= look.count );

}

// The card's line for those: "Unlocked in the Garage: Regolith grey paint", or '' for none.
export function unlockLine( looks ) {

	if ( ! looks.length ) return '';
	return `Unlocked in the Garage: ${ looks.map( look => `${ look.name } ${ look.part === 'colour' ? 'paint' : 'underglow' }` ).join( ' and ' ) }`;

}

// The Garage's words for one: the chip ("🔭 5 Moon"), and the whole sentence ("unlocks with 5
// Discoveries on the Moon").
export function unlockChipText( { world, count } ) {

	return `🔭 ${ count } ${ WORLDS[ world ].name }`;

}

export function unlockWords( { world, count } ) {

	const all = count === FINDS_ON[ world ].length;
	return `unlocks with ${ all ? `all ${ count }` : count } Discoveries on ${ placeName( world ) }`;

}

// "the Moon", "Mars": the worlds the docs say "the" before.
export function placeName( world ) {

	const name = WORLDS[ world ].name;
	return world === 'moon' ? `the ${ name }` : name;

}
