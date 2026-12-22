import { itemConfig } from '../library.js';
import { ownedItems } from './coins.js';
import { specFor } from '../drive.js';
import { makeKart } from '../kart.js';
import { withArt } from './rides/art.js';
import { dressKart } from './rides/go-kart-art.js';
import { fetchAgain } from './fetch-again.js';
import { loadCars } from './cars.js';
import { RIDE_FEATS } from './achievement-rules.js';
import { LIBRARY_VEHICLES, WORKS_RIDES } from './catalog.js';
import { hasFeat } from './feats.js';
import { rideLocked as lockedFor, rideUnlock as levelUnlock } from './levels.js';
import { applyLook, fxOf, lookFor } from './paint.js';
import { storedCounts } from './find-rewards.js';
import { isPro } from './pro.js';
import { getLevel } from './progress.js';
import { PRO_RIDES } from './rides/index.js';
import { rideFit } from './ride-sizes.js';
import { WORKS } from './works.js';

// What you can drive: the go-kart, built in code (kart.js), a few trucks from the library, loaded
// as models.js loads anything placed, so drive.js drives them as it does in the construction app,
// then World Drive's own cars (cars.js: models from Sketchfab whose wheels turn, one free, six with
// levels or the pass and the rest with the pass), the construction rides, and after them the
// Supporter Pass's rides (rides/), built in code. What needs the pass (`pro`, see pro.js) or a level
// (levels.js's ride rewards) is locked without it: rideLocked. And the construction rides
// (works.js), library models too, each locked until its achievement (achievement-rules.js's
// RIDE_FEATS, feats.js), which the pass doesn't give. Each wears its look from the Garage (paint.js).

const KART = {
	id: 'go-kart',
	name: 'Go-kart',
	blurb: 'Quick, light, drifts',
	colour: 'blaze',
	// Drawn in code, dressed in its Blender art once that's loaded (rides/art.js).
	build: withArt( 'go-kart', makeKart, dressKart ),
	// Its tuning, as a library item gives it (see specFor in drive.js).
	drive: { topSpeed: 110, accel: 9, brake: 14, reverse: 25 },
};

// Friendlier names than the library's, and a word on each.
const NAMES = {
	'pickup-truck': { name: 'Pickup', blurb: 'All-rounder' },
};

// [ { id, name, blurb, thumb, credit, item } ]: the kart, then whichever of the library's
// vehicles the site has (the build publishes just those, see vite.drive.config.js), then the cars
// (free first; the rest pro, as the pass's rides, which come last with an icon for a thumb).
export async function loadVehicles() {

	let library = [];
	const cars = loadCars();
	try {

		const res = await fetchAgain( new URL( 'library/library.json', document.baseURI ) );
		if ( res.ok ) library = await res.json();

	} catch {

		// The kart still works.

	}

	const trucks = LIBRARY_VEHICLES.map( id => library.find( item => item.id === id ) ).filter( Boolean ).map( item => ( {
		id: item.id,
		...NAMES[ item.id ],
		thumb: item.thumb ? new URL( `library/${ item.thumb }`, document.baseURI ).href : null,
		credit: item.source ?? null,
		topSpeed: specFor( item ).topSpeed,
		item,
	} ) );
	// The construction rides: from the library, with World Drive's name, word and tuning for each
	// (works.js), their picture drawn as the cars' are (scripts/drive-car-thumbs.mjs --works), and the
	// achievement each needs.
	const works = WORKS_RIDES.map( id => [ WORKS.find( work => work.id === id ), library.find( item => item.id === id ) ] ).filter( ( [ work, item ] ) => work && item ).map( ( [ work, item ] ) => ( {
		id: work.id,
		name: work.name,
		blurb: work.blurb,
		thumb: new URL( `works/${ work.id }.webp`, document.baseURI ).href,
		credit: item.source ?? null,
		topSpeed: work.drive.topSpeed,
		// An achievement's (the first eight), else a level's or the pass's, as the cars are (rideLocked).
		feat: RIDE_FEATS[ work.id ]?.feat ?? null,
		pro: !! work.pro,
		works: true,
		item: { ...item, drive: work.drive },
	} ) );
	const built = ride => ( { ...ride, thumb: null, credit: null, topSpeed: ride.drive.topSpeed, item: ride } );
	// (The construction rides after the cars, which a new player can drive or earn by level, so the
	// pickers start with those and the locked ones' pictures load as they're scrolled to.)
	return [ built( KART ), ...trucks, ...await cars, ...works, ...PRO_RIDES.map( built ) ];

}

// glTF's see-through glass (KHR_materials_transmission) left out of what `loader` loads: three.js draws
// everything behind such a window a second time, the whole city or the whole of the Earth's tiles, for
// as long as one's in view. The pickup, the Cyber muscle and the Formula racer have it, and all three made each
// frame cost twice as much. Their glass is part see-through without it (its opacity).
export function plainGlass( loader ) {

	// A plugin by the same name takes the place of the loader's own.
	return loader.register( () => ( { name: 'KHR_materials_transmission' } ) );

}

// Load `vehicle` into `models` at east, north (m from the place) and heading, its wheels on the
// ground, in its look from the Garage. Resolves to its entry.
export async function loadVehicle( models, vehicle, { east = 0, north = 0, heading = 0 } = {} ) {

	const placement = { name: vehicle.name, east, north, heading, up: null };
	// Made smaller than its model, as ride-sizes.js says.
	const fit = rideFit( vehicle );
	let entry;
	if ( vehicle.build || vehicle.load ) {

		// Built (a ride) or made ready to drive (a car) rather than loaded as it is: a loader that
		// hands over a new one.
		const loader = { loadAsync: async () => ( { scene: vehicle.build ? await vehicle.build() : await vehicle.load( models.loader ) } ) };
		entry = await models.load( { ...placement, url: vehicle.id, library: vehicle.id, scale: fit }, vehicle.id, loader );

	} else {

		const config = itemConfig( vehicle.item, placement );
		config.scale = ( config.scale ?? 1 ) * fit;
		entry = await models.load( config );

	}

	entry.fit = fit;
	if ( vehicle.pull ) entry.pull = vehicle.pull;
	applyLook( entry.pivot, lookOf( vehicle ), vehicle );
	return entry;

}

// The look it's driven in: the Garage's choices for it, those that need the pass or a level only
// with them.
export function lookOf( vehicle ) {

	return lookFor( vehicle, access() );

}

// What this visitor has unlocked looks and rides with: the pass (pro.js), their level (progress.js)
// and their Discoveries on each world (find-rewards.js, for the looks only finds unlock).
export function access() {

	return { pro: isPro(), level: getLevel(), finds: storedCounts(), owned: ownedItems() };

}

// Whether a ride can't be driven yet (levels.js's rideLocked), by this visitor unless `who` says
// otherwise.
export function rideLocked( vehicle, who = access() ) {

	if ( vehicle?.feat ) return ! hasFeat( vehicle.feat );
	return lockedFor( vehicle, who );

}

// What unlocks a ride (levels.js's rideUnlock), or for a construction ride { feat, chip, unlock,
// level: null, pass: false }: its achievement, its chip and its sentence ("Drive 10 km to unlock").
export function rideUnlock( vehicle ) {

	if ( vehicle?.feat ) return { ...RIDE_FEATS[ vehicle.id ], level: null, pass: false };
	return levelUnlock( vehicle );

}

// What a locked ride's chip says: "Lv 15 · or Pass", or for the pass's alone "Pass" (small: the
// level alone, "Lv 15"); a construction ride's, its achievement's ("10 km").
export function unlockChip( { level, pass, feat, chip }, small = false ) {

	if ( feat ) return `🔒 ${ chip }`;
	if ( level === null ) return 'Pass';
	return small || ! pass ? `Lv ${ level }` : `Lv ${ level } · or Pass`;

}

// The tuning drive.js drives it with, and its flame and trail.
export function specOf( vehicle ) {

	return { ...specFor( vehicle.item ), fx: fxOf( lookOf( vehicle ) ) };

}
