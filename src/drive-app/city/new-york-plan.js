// Where New York's street things go (new-york-kerb.js stands them there): plain sums on the city's record, no
// drawing, so a test can ask it (scripts/test-city-new-york-kerb.mjs). Bus shelters, kiosks, newsstands, bike racks
// and benches are where the city's own lists say; a sidewalk shed goes along the street fronts of each building that
// has a permit for one; the subway's stairs go at the corners nearest each station; litter baskets, carts, papers' boxes, post
// boxes, meters, bags of rubbish and the steam pipes' chimneys are made up, by where such things are found.
//
// A heading is the way a thing's front (its +z: new-york-kit.js) looks, clockwise from north, in radians.

import { planKyoto } from './kyoto-plan.js';
import { planTokyo } from './tokyo-plan.js';
import { planLondon } from './london-plan.js';
import { planParis } from './paris-plan.js';
import { planRome } from './rome-plan.js';
import { planMiami } from './miami-plan.js';
import { planIndia } from './india-plan.js';
import { planAmerica } from './american-plan.js';
import { planAmericas } from './americas-plan.js';
import { planAsia } from './asia-plan.js';
import { planEast } from './east-plan.js';
import { planUsa } from './usa-plan.js';
import { planMarkets } from './season-plan.js';
import { courtThings } from './court-kit.js';
import { exhibits } from './museum-kit.js';
import { litHouses, yardThings } from './yuletide-plan.js';

// How far in from the kerb each stands (its middle), m; and how much sidewalk it needs, kerb to wall.
const OUT = { kiosk: 0.95, stand: 1.6, stop: 1.5, rack: 0.75, citybench: 1.0, basket: 0.75, cart: 1.25, papers: 0.6, mailbox: 0.75, muni: 0.55, bags: 0.75, postbox: 0.75, busflag: 0.6, litter: 0.7, hire: 1.25 };
const NEEDS = { kiosk: 2.6, stand: 4, stop: 3.2, cart: 3.6, citybench: 2.6, hire: 2.4, postbox: 1.7 };

/**
 * What each part of the world that has them has, and how much of what's made up (1: as many as there are places for); twin: how wide a one-way
 * street has lights both sides; subway: the two kinds of stairs, how many are the second, and its sign. A city not here has none of it.
 * beds: its street trees grow out of oblongs of earth, and how many of those are planted. whole: these are all it has at the kerb. Otherwise they stand among the plain ones (`beside`: which of those, street-things.js's KERB).
 */
export const KERBS = {
	nyc: { whole: true, beds: 0.36, markets: true, sheds: true, subway: [ 'iron', 'steel', 0.22, 'station' ], baskets: 0.92, carts: 0.36, papers: 0.34, mailbox: 0.16, bags: 0.4, muni: 0.6, chimneys: 0.24, signs: true, twin: 12 },
	boroughs: { whole: true, beds: 0.3, yule: true, sheds: true, subway: [ 'iron', 'steel', 0.22, 'station' ], baskets: 0.7, carts: 0.05, papers: 0.14, mailbox: 0.12, bags: 0.18, muni: 0.4, chimneys: 0, signs: true, twin: 13 },
	// (paris-plan.js's.)
	paris: { beside: 'paris', plan: planParis, subway: [ 'guimard', 'dervaux', 0.3, 'metro' ], bins: 0.85, columns: 0.3, papers: 0.24, posts: 0.62, out: 0.2, bikes: 0.22, benches: 0.42, plates: 0.7 },
	// (tokyo-plan.js's.)
	tokyo: { beside: 'jp', plan: planTokyo, subway: [ 'chika', 'chika', 0, null ], poles: 0.9, walls: 0.8, banners: 0.13, cycles: 0.17, stops: 0.3, mirrors: 0.24 },
	osaka: { beside: 'jp', plan: planTokyo, subway: [ 'chika', 'chika', 0, null ], poles: 0.94, walls: 0.55, banners: 0.18, cycles: 0.28, stops: 0.3, mirrors: 0.26 },
	// (Kyoto keeps its adverts off its poles, and its best streets' wires under the ground: kyoto-plan.js.)
	kyoto: { beside: 'jp', plan: planKyoto, subway: [ 'chika', 'chika', 0, null ], poles: 0.85, walls: 0.75, banners: 0.05, cycles: 0.2, adverts: false, stops: 0.3, mirrors: 0.26 },
	// (miami-plan.js's.)
	miami: { beside: 'us', plan: planMiami, cafes: 0.3, racks: 0.3, scooters: 0.2, valets: 0.1 },
	// (american-plan.js's. cloths: which of american-kit.js's umbrellas; dock: which of its bikes.)
	washington: { beside: 'us', plan: planAmerica, cafes: 0.16, cloths: [ 0, 1, 2, 3 ], racks: 0.24, bikes: 0.1, dock: 0 },
	boston: { beside: 'us', plan: planAmerica, cafes: 0.16, cloths: [ 0, 1, 2 ], racks: 0.16, bikes: 0.1, dock: 1 },
	seattle: { beside: 'us', plan: planAmerica, cafes: 0.2, cloths: [ 0, 0, 2 ], racks: 0.12 },
	neworleans: { beside: 'us', plan: planAmerica, cafes: 0.18, cloths: [ 0, 2, 3 ], racks: 0.12, bikes: 0.05, dock: 1 },
	philadelphia: { beside: 'us', plan: planAmerica, cafes: 0.14, cloths: [ 0, 1, 2 ], racks: 0.2, bikes: 0.08, dock: 1 },
	montreal: { beside: 'us', plan: planAmerica, cafes: 0.24, cloths: [ 0, 1, 2, 3 ], racks: 0.3, bikes: 0.14, dock: 0 },
	sandiego: { beside: 'us', plan: planMiami, cafes: 0.24, racks: 0.3, scooters: 0.24, valets: 0.08 },
	honolulu: { beside: 'us', plan: planMiami, cafes: 0.16, racks: 0.3, scooters: 0.1, valets: 0.08 },
	// (usa-plan.js's, which says what each line means.)
	chicago: { beside: 'us', plan: planUsa, things: [
		{ kinds: [ 'flowerbed0', 'flowerbed1', 'flowerbed2' ], share: 0.8, out: 1.35, r: 1.4, run: 4, step: 5.2, each: 34, wide: 9, room: 3, near: [ [ 41.8690, - 87.6262, 41.9010, - 87.6215 ], [ 41.8755, - 87.6295, 41.8900, - 87.6262 ] ] },
		{ kinds: [ 'dockbikes0' ], share: 0.09, out: 1.5, r: 1.8, room: 2.6, wide: 8 }, { kinds: [ 'sunbins' ], share: 0.4, corner: 0.75, r: 0.8, room: 1.8 }, { kinds: [ 'racks' ], share: 0.22, corner: 0.6, r: 1.1 },
		{ kinds: [ 'parasol0', 'parasol3', 'parasol1' ], share: 0.13, out: 0.4, r: 1.3, run: 4, step: 3.1, each: 30, front: true, room: 3.9 }, { kinds: [ 'valet' ], share: 0.05, out: 1.3, wide: 9, toward: true },
	] },
	losangeles: { beside: 'us', plan: planUsa, things: [
		{ kinds: [ 'adbench0', 'adbench1', 'adbench2' ], share: 0.34, out: 1.5, r: 1.15, room: 2.2, wide: 10, toward: true }, { kinds: [ 'parkpole' ], share: 0.5, out: 0.45, r: 0.4, room: 1, each: 46, wide: 7, toward: true },
		{ kinds: [ 'racks' ], share: 0.3, corner: 0.6, r: 1.1 }, { kinds: [ 'fruitcart' ], share: 0.12, out: 1.5, r: 1.2, room: 2.4, wide: 9, toward: true }, { kinds: [ 'kickscoots0', 'kickscoots1' ], share: 0.16, out: 0.95, r: 1.05, room: 1.9 },
		{ kinds: [ 'parasol2', 'parasol3', 'parasol1' ], share: 0.14, out: 0.4, r: 1.3, run: 4, step: 3.1, each: 34, front: true, room: 3.9 }, { kinds: [ 'dockbikes1' ], share: 0.04, out: 1.5, r: 1.8, room: 2.6, wide: 8 }, { kinds: [ 'valet' ], share: 0.06, out: 1.3, wide: 9, toward: true },
	] },
	vegas: { beside: 'us', plan: planUsa, things: [
		{ kinds: [ 'steelposts' ], share: 0.94, out: 0.5, r: 0.5, room: 1.4, run: 40, step: 7, wide: 9, near: [ [ 36.0850, - 115.1760, 36.1300, - 115.1660 ] ] },
		{ kinds: [ 'palmpot' ], share: 0.5, out: 2, r: 0.8, room: 2, run: 5, step: 8, each: 60, wide: 9, near: [ [ 36.0850, - 115.1790, 36.1480, - 115.1560 ], [ 36.1660, - 115.1490, 36.1745, - 115.1340 ] ] },
		{ kinds: [ 'cactusbed0', 'cactusbed1' ], share: 0.3, out: 1.6, r: 1.4, room: 2.6, each: 40, wide: 8 }, { kinds: [ 'racks' ], share: 0.34, corner: 0.6, r: 1.1 }, { kinds: [ 'valet' ], share: 0.08, out: 1.4, wide: 9, toward: true },
		{ kinds: [ 'adbench1', 'adbench2' ], share: 0.12, out: 1.5, r: 1.15, room: 2.2, wide: 10, toward: true },
	] },
	// (india-plan.js's: its two cities, and the country's own towns.)
	mumbai: { beside: 'india', plan: planIndia, stalls: 0.34, pots: 0.05, blocks: 0.3, barriers: 0.12, bikes: 0.22, barrows: 0.12 },
	delhi: { beside: 'india', plan: planIndia, stalls: 0.3, pots: 0.12, blocks: 0.34, barriers: 0.2, bikes: 0.2, barrows: 0.14 },
	india: { beside: 'india', plan: planIndia, stalls: 0.3, pots: 0.1, blocks: 0.16, barriers: 0.06, bikes: 0.22, barrows: 0.14 },
	// (americas-plan.js's.)
	rio: { beside: 'us', plan: planAmericas, corner: [ [ 'banca', 0.13, 1.75, 1.5, 3.6 ], [ 'coco', 0.09, 1.1, 1.2, 2.8 ] ], turning: [ [ 'fradinhos', 0.42, 1.3, 0.35, 1 ] ], kerb: [ [ 'laranja', 0.09, 0.45, 0.6, 1.4 ], [ 'fradinhos', 0.08, 1.4, 0.35, 1.2 ], [ 'coco', 0.012, 1.2, 1.2, 3 ] ], cafes: 0.09, cloths: [ 2, 3 ] },
	toronto: { beside: 'us', plan: planAmericas, corner: [ [ 'hotdogs', 0.05, 1.3, 1.3, 3.6 ], [ 'racks', 0.2, 1.1, 0.6, 2.2 ] ], turning: [], kerb: [ [ 'anilla0', 0.13, 0.95, 0.6, 1.6 ], [ 'anilla1', 0.08, 0.95, 0.6, 1.6 ] ], cafes: 0.05, cloths: [ 3 ] },
	mexico: { beside: 'us', plan: planAmericas, corner: [ [ 'puesto0', 0.09, 1.6, 1.45, 3.2 ], [ 'puesto1', 0.07, 1.6, 1.45, 3.2 ], [ 'puesto2', 0.06, 1.6, 1.45, 3.2 ], [ 'bolero', 0.06, 0.9, 1.1, 2.6 ], [ 'banca', 0.05, 1.75, 1.5, 3.6 ] ], turning: [ [ 'bolardos', 0.3, 1.3, 0.35, 1 ] ], kerb: [ [ 'puesto0', 0.012, 1.6, 1.45, 3.2 ], [ 'puesto1', 0.012, 1.6, 1.45, 3.2 ], [ 'bolero', 0.01, 0.9, 1.1, 2.6 ] ], cafes: 0.08, cloths: [ 3, 2 ] },
	buenosaires: { beside: 'us', plan: planAmericas, corner: [ [ 'diarios', 0.17, 1.75, 1.5, 3.4 ], [ 'flores', 0.08, 1.4, 1.35, 3 ] ], turning: [ [ 'bolardos', 0.08, 1.3, 0.35, 1 ] ], kerb: [ [ 'postbox', 0.02, 0.4, 0.6, 1.6 ] ], cafes: 0.1, cloths: [ 3, 1 ] },
	saopaulo: { beside: 'us', plan: planAmericas, corner: [ [ 'banca', 0.18, 1.75, 1.5, 3.4 ], [ 'flores', 0.04, 1.4, 1.35, 3 ] ], turning: [ [ 'fradinhos', 0.22, 1.3, 0.35, 1 ] ], kerb: [ [ 'laranja', 0.05, 0.45, 0.6, 1.4 ], [ 'fradinhos', 0.05, 1.4, 0.35, 1.2 ] ], cafes: 0.06, cloths: [ 3, 0 ] },
	// (asia-plan.js's.)
	hongkong: { beside: 'asia', plan: planAsia, subway: [ 'chikaen', 'chikaen', 0, null ], rails: 0.8, corner: [ [ 'hkbin', 0.5, 4, 0.75, 0.4, 1.6 ] ], along: [ [ [ 'hkstall0', 'hkstall1', 'hkstall2' ], 0.22, 0.95, 1.4, 2.6, 5, 11 ] ] },
	singapore: { beside: 'asia', plan: planAsia, subway: [ 'chikaen', 'chikaen', 0, null ], corner: [ [ 'sgbin', 0.4, 4, 0.75, 0.4, 1.8 ] ], along: [ [ [ 'sgtrough' ], 0.3, 0.75, 1.5, 2.4, 8 ], [ [ 'kopi0', 'kopi1', 'kopi2' ], 0.14, 1.1, 1.1, 2.4, 5, 12 ] ] },
	seoul: { beside: 'jp', plan: planAsia, subway: [ 'chikaen', 'chikaen', 0, null ], corner: [ [ 'bunsik', 0.16, 6, 1.3, 1.1, 2.8 ] ], along: [ [ [ 'pocha' ], 0.06, 1.35, 1.8, 3.2, 7 ], [ [ 'vespas0', 'vespas1' ], 0.06, 1.05, 1.4, 2 ] ], poles: 0.8, walls: 0.15, banners: 0, adverts: false, cycles: 0.04, stops: 0, mirrors: 0.2 },
	dubai: { beside: 'asia', plan: planAsia, corner: [ [ 'dxbstop', 0.12, 12, 1.6, 2.6, 3.4 ] ], along: [ [ [ 'dxbtrough' ], 0.22, 0.8, 1.5, 2.6, 8 ], [ [ 'parasol1', 'parasol2', 'parasol3' ], 0.08, 2.4, 1.5, 4.2, 8 ], [ [ 'vespas1' ], 0.05, 1.05, 1.4, 2, 5, 12 ] ] },
	// (london-plan.js's. plates: the streets' names, on the walls at so many of the corners.)
	london: { beside: 'london', plan: planLondon, flags: true, subway: [ 'tubestairs', 'tubestone', 0.3, 'tube' ], bins: 0.62, phones: 0.2, post: 0.2, maps: 0.2, fingers: 0.1, plates: 0.7, posts: 0.3, out: 0.16, stops: 0.42, hire: 0.1, bikes: 0.2, benches: 0.14 },
	// (rome-plan.js's.)
	rome: { beside: 'rome', plan: planRome, subway: [ 'dervaux', 'dervaux', 0, 'metro' ], bins: 0.6, papers: 0.3, posts: 0.26, scooters: 0.5, benches: 0.12, plates: 0.8 },
	// (east-plan.js's: what its two lists mean is there.)
	shanghai: { beside: 'china', plan: planEast, rail: 0.35, corners: [ [ 'jianbing', 1, 0.14, 1.1, 'lanes' ], [ 'sharebikes', 2, 0.3, 1.2 ], [ 'denglong', 1, 0.05, 0.6, 'lanes' ] ], kerbs: [ [ 'sharebikes', 2, 0.13, 1.15 ], [ 'escooters', 2, 0.1, 1.15 ] ] },
	beijing: { beside: 'china', plan: planEast, rail: 0.5, corners: [ [ 'jianbing', 1, 0.12, 1.1, 'lanes' ], [ 'sharebikes', 2, 0.32, 1.2 ], [ 'mendun', 1, 0.1, 1.1, 'lanes' ], [ 'denglong', 1, 0.08, 0.6, 'lanes' ] ], kerbs: [ [ 'sharebikes', 2, 0.14, 1.15 ], [ 'escooters', 2, 0.08, 1.15 ], [ 'mendun', 1, 0.03, 1.1, 'lanes' ] ] },
	bangkok: { beside: 'bangkok', plan: planEast, poles: 0.85, pole: 'saofai', narrow: 13, corners: [ [ 'noodlecart', 1, 0.34, 1.7 ], [ 'fruitcart', 1, 0.2, 1 ], [ 'spirithouse', 1, 0.12, 0.7 ] ], kerbs: [ [ 'bikerow', 2, 0.16, 1.35 ], [ 'noodlecart', 1, 0.07, 1.7, 'shops' ], [ 'fruitcart', 1, 0.05, 1, 'shops' ], [ 'spirithouse', 1, 0.015, 0.7 ] ] },
	cairo: { beside: 'cairo', plan: planEast, corners: [ [ 'coffeechairs', 1, 0.24, 1.1 ], [ 'breadracks', 1, 0.14, 0.95 ], [ 'canejuice', 1, 0.1, 1 ], [ 'waterjars', 1, 0.08, 0.75 ] ], kerbs: [ [ 'coffeechairs', 1, 0.08, 1.1, 'shops' ], [ 'thela', 3, 0.07, 1.25, 'shops' ], [ 'breadracks', 1, 0.035, 0.95, 'shops' ], [ 'bikerow', 2, 0.07, 1.35 ], [ 'kerbstripes', 1, 0.08, 1.3 ], [ 'waterjars', 1, 0.015, 0.75 ] ] },
	// (southeast-kit.js's, by the same plan.)
	kualalumpur: { beside: 'southeast', plan: planEast, corners: [ [ 'mamak', 1, 0.16, 1.5 ], [ 'plastik', 2, 0.2, 1.05 ], [ 'duriancart', 1, 0.09, 1 ], [ 'bungarampai', 1, 0.05, 1.1 ] ], kerbs: [ [ 'plastik', 2, 0.075, 1.05, 'shops' ], [ 'mamak', 1, 0.03, 1.5, 'shops' ], [ 'bungarampai', 1, 0.02, 1.1, 'shops' ], [ 'bikerow', 2, 0.11, 1.35 ], [ 'duriancart', 1, 0.012, 1, 'shops' ] ] },
	jakarta: { beside: 'southeast', plan: planEast, poles: 0.8, pole: 'saofai', narrow: 11, corners: [ [ 'kakilima', 2, 0.4, 1.3 ], [ 'onthel', 2, 0.04, 1.2 ], [ 'potbunga', 1, 0.12, 0.8 ] ], kerbs: [ [ 'kakilima', 2, 0.07, 1.3, 'shops' ], [ 'bikerow', 2, 0.17, 1.35 ], [ 'potbunga', 1, 0.09, 0.8, 'wide' ], [ 'plastik', 2, 0.03, 1.05, 'shops' ], [ 'onthel', 2, 0.012, 1.2, 'wide' ] ] },
	manila: { beside: 'southeast', plan: planEast, poles: 0.92, pole: 'saofai', narrow: 14, corners: [ [ 'ihawan', 1, 0.2, 1.35 ], [ 'sorbetes', 1, 0.12, 1.1 ], [ 'bukocart', 1, 0.14, 1.3 ] ], kerbs: [ [ 'bikerow', 2, 0.1, 1.35 ], [ 'ihawan', 1, 0.035, 1.35, 'shops' ], [ 'sorbetes', 1, 0.022, 1.1 ], [ 'bukocart', 1, 0.03, 1.3, 'shops' ], [ 'plastik', 2, 0.03, 1.05, 'shops' ] ] },
};

/** Whether this part of the world has only these (and so not the plain ones other cities have: streetlife.js, street-things.js, models.js). */
export const hasKerb = city => !! KERBS[ city?.region ]?.whole;
/** Whether it has any of them. */
// (Whether its bus stops are its own too, not the plain ones: props.js.)
export const ownStops = city => !! KERBS[ city?.region ]?.flags;
export const hasThings = city => !! KERBS[ city?.region ];

export function hash( a, b = 0 ) { const v = Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453; return v - Math.floor( v ); }
const TAU = Math.PI * 2;

// The street names as New York's signs have them: 'West 46th Street' → 'W 46 St'.
const SHORT = [ [ /^avenue of the americas$/i, '6 Av' ], [ /^west /i, 'W ' ], [ /^east /i, 'E ' ], [ /^north /i, 'N ' ], [ /^south /i, 'S ' ], [ /\bsaint\b/i, 'St' ], [ /\bst\./i, 'St' ], [ /\b(\d+)(st|nd|rd|th)\b/gi, '$1' ],
	[ /\bstreet\b/i, 'St' ], [ /\bavenue\b/i, 'Av' ], [ /\bplace\b/i, 'Pl' ], [ /\bboulevard\b/i, 'Blvd' ], [ /\bparkway\b/i, 'Pkwy' ], [ /\broad\b/i, 'Rd' ], [ /\bdrive\b/i, 'Dr' ], [ /\bsquare\b/i, 'Sq' ], [ /\bterrace\b/i, 'Ter' ], [ /\blane\b/i, 'Ln' ], [ /\bexpressway\b/i, 'Expwy' ], [ /[–—]/g, '-' ] ];
export const signName = ( name, most = 22 ) => SHORT.reduce( ( text, [ from, to ] ) => text.replace( from, to ), ( name ?? '' ).trim() ).slice( 0, most );
/** A street's name as its signs have it, by its number in the city's roads ('' if it has none). */
export const streetNames = city => { const names = city.street?.names, list = ( names?.streets ?? [] ).map( name => signName( name ) ); return road => list[ ( names?.of?.[ road ] ?? 0 ) - 1 ] ?? ''; };
const wholeNames = city => { const names = city.street?.names; return road => names?.streets?.[ ( names.of?.[ road ] ?? 0 ) - 1 ] ?? ''; };

// What's been stood where, so that nothing's put on anything else: circles, by 4 m squares.
function takenList() {

	const cells = new Map(), key = ( x, y ) => x * 65536 + y;
	return {
		add( e, n, r ) {

			for ( let x = Math.floor( ( e - r ) / 4 ); x <= Math.floor( ( e + r ) / 4 ); x ++ ) for ( let y = Math.floor( ( n - r ) / 4 ); y <= Math.floor( ( n + r ) / 4 ); y ++ ) {

				const k = key( x, y );
				if ( ! cells.has( k ) ) cells.set( k, [] );
				cells.get( k ).push( e, n, r );

			}

		},
		free( e, n, r ) {

			for ( let x = Math.floor( ( e - r ) / 4 ); x <= Math.floor( ( e + r ) / 4 ); x ++ ) for ( let y = Math.floor( ( n - r ) / 4 ); y <= Math.floor( ( n + r ) / 4 ); y ++ ) {

				const list = cells.get( key( x, y ) );
				if ( list ) for ( let i = 0; i < list.length; i += 3 ) if ( ( list[ i ] - e ) ** 2 + ( list[ i + 1 ] - n ) ** 2 < ( list[ i + 2 ] + r ) ** 2 ) return false;

			}

			return true;

		},
	};

}

const each = ( list, fn ) => { for ( let i = 0; i + 1 < ( list?.length ?? 0 ); i += 2 ) fn( list[ i ] / 10, list[ i + 1 ] / 10, i / 2 ); };

/**
 * The corners of a junction: between each two of its streets that follow one another round it, where their kerbs would
 * meet if they weren't rounded. { e, n, sides: [ { way: [ e, n ] (away from the junction), out: [ e, n ] (from the kerb onto the sidewalk), edge } ×2 ] }
 */
export function cornersOf( junction ) {

	const arms = [];
	for ( const node of junction.nodes ) for ( const { edge, way } of node.arms ) {

		const far = way ? edge.a : edge.b;
		if ( far.junction === junction && edge.length < 60 ) continue;
		const p = edge.middle.p, last = p.length - 2, at = way ? [ p[ last ], p[ last + 1 ] ] : [ p[ 0 ], p[ 1 ] ];
		// (The way it goes, by the point some 12 m along it.)
		let k = way ? last - 2 : 2, to = [ p[ k ], p[ k + 1 ] ];
		while ( Math.hypot( to[ 0 ] - at[ 0 ], to[ 1 ] - at[ 1 ] ) < 12 && ( way ? k > 0 : k < last ) ) k += way ? - 2 : 2, to = [ p[ k ], p[ k + 1 ] ];
		const long = Math.hypot( to[ 0 ] - at[ 0 ], to[ 1 ] - at[ 1 ] );
		if ( long > 0.5 && edge.width >= 6 ) arms.push( { at, way: [ ( to[ 0 ] - at[ 0 ] ) / long, ( to[ 1 ] - at[ 1 ] ) / long ], half: edge.width / 2, edge, turn: Math.atan2( to[ 0 ] - at[ 0 ], to[ 1 ] - at[ 1 ] ) } );

	}

	arms.sort( ( a, b ) => a.turn - b.turn );
	const corners = [];
	arms.forEach( ( a, i ) => {

		const b = arms[ ( i + 1 ) % arms.length ], turn = ( ( b.turn - a.turn ) % TAU + TAU ) % TAU;
		if ( a === b || turn < 0.8 || turn > 2.35 ) return;
		// (Clockwise from a to b: the sidewalk's on a's right and b's left.)
		const out = [ [ a.way[ 1 ], - a.way[ 0 ] ], [ - b.way[ 1 ], b.way[ 0 ] ] ];
		const p = [ a.at[ 0 ] + out[ 0 ][ 0 ] * a.half, a.at[ 1 ] + out[ 0 ][ 1 ] * a.half ], q = [ b.at[ 0 ] + out[ 1 ][ 0 ] * b.half, b.at[ 1 ] + out[ 1 ][ 1 ] * b.half ];
		const det = a.way[ 0 ] * - b.way[ 1 ] + a.way[ 1 ] * b.way[ 0 ];
		if ( Math.abs( det ) < 0.3 ) return;
		const t = ( ( q[ 0 ] - p[ 0 ] ) * - b.way[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * b.way[ 0 ] ) / det;
		if ( Math.abs( t ) > 40 ) return;
		corners.push( { e: p[ 0 ] + a.way[ 0 ] * t, n: p[ 1 ] + a.way[ 1 ] * t, sides: [ { way: a.way, out: out[ 0 ], edge: a.edge }, { way: b.way, out: out[ 1 ], edge: b.edge } ] } );

	} );
	return corners;

}

// A ring with its little steps smoothed away: only corners that stand out from the line between their neighbours by more than `by` m.
function plainer( ring, by ) {

	const off = ( p, a, b ) => { const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dy ); return long < 1e-6 ? Math.hypot( p[ 0 ] - a[ 0 ], p[ 1 ] - a[ 1 ] ) : Math.abs( ( p[ 0 ] - a[ 0 ] ) * dy - ( p[ 1 ] - a[ 1 ] ) * dx ) / long; };
	const keep = ( from, to ) => {

		let most = by, at = - 1;
		for ( let i = from + 1; i < to; i ++ ) { const d = off( ring[ i % ring.length ], ring[ from % ring.length ], ring[ to % ring.length ] ); if ( d > most ) most = d, at = i; }
		return at < 0 ? [ ring[ from % ring.length ] ] : [ ...keep( from, at ), ...keep( at, to ) ];

	};

	// (Begun from the corner furthest from the first, so it's a real one.)
	let start = 0, most = 0;
	ring.forEach( ( p, i ) => { const d = Math.hypot( p[ 0 ] - ring[ 0 ][ 0 ], p[ 1 ] - ring[ 0 ][ 1 ] ); if ( d > most ) most = d, start = i; } );
	let far = start; most = 0;
	ring.forEach( ( p, i ) => { const d = Math.hypot( p[ 0 ] - ring[ start ][ 0 ], p[ 1 ] - ring[ start ][ 1 ] ); if ( d > most ) most = d, far = i; } );
	if ( far < start ) far += ring.length;
	return [ ...keep( start, far ), ...keep( far, start + ring.length ) ];

}

const within = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit;
	return hit;

};

/**
 * Everything, planned.
 * @param city the place's record
 * @param net roadnet.js's streets
 * @param field pavement.js's streetField() of the streets proper: near( e, n ) → { edge, s } or null
 * @param sizes { BAY, DEPTHS, CORNER, WELL }: the kit's
 * @param rings the buildings that stand on the ground: [ [ [ e, n ] ... ] ... ], corners in either order
 * @param built( e, n, but, margin ) whether a spot's in a building; road( e, n, margin ) on a street or an alley (footpaths don't count: the city's sidewalks are mapped as those); skip( e, n ) kept clear (a ramp down)
 * @param stood what the city has there already: [ [ e, n, r ] ... ] (lamps, signals, hydrants, trees); shop( e, n ) whether a spot's right before a shop
 * @param trees where its street trees came to stand: [ [ e, n ] ... ]
 * @param lit the traffic lights: [ { e, n, approach } ]
 * @returns { things: [ { kind, e, n, heading, wide?, deep?, tint?, tilt?, up?, name? } ], wells: [ { e, n, heading } ], signs, chimneys }
 */
export function* planKerb( city, { net, field, sizes, rings, built, road, skip = null, stood = [], trees = [], small = false, shop = null } ) {

	const rules = KERBS[ city.region ];
	const things = [], wells = [], lists = city.street ?? {};
	if ( ! rules ) return { things, wells };
	const taken = takenList(), sheds = takenList();
	for ( const [ e, n, r ] of stood ) taken.add( e, n, r );
	const half = city.size[ 0 ] / 2;
	const clear = ( e, n, r = 0.3 ) => Math.abs( e ) < half && Math.abs( n ) < half && ! road( e, n, 0.25 ) && ! built( e, n, null, 0 ) && ! ( r > 0.5 && [ [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].some( ( [ x, y ] ) => built( e + x * 0.8, n + y * 0.8, null, 0 ) ) ) && ! skip?.( e, n );
	// The kerb a spot's nearest: { gap (m to it), way (the street's heading), to: [ e, n ] (a unit, at the road) }.
	const kerbAt = ( e, n ) => {

		const q = field.near( e, n );
		if ( ! q ) return null;
		const { s, edge } = q, t = Math.min( s.long, Math.max( 0, ( e - s.ax ) * s.ux + ( n - s.ay ) * s.uy ) ), dx = s.ax + s.ux * t - e, dy = s.ay + s.uy * t - n, far = Math.hypot( dx, dy ) || 1;
		return { gap: edge, way: Math.atan2( s.ux, s.uy ), to: [ dx / far, dy / far ], s };

	};
	// How wide the sidewalk is from a spot at its kerb, going away from the road.
	const roomFrom = ( e, n, away, most = 6 ) => { for ( let d = 0.5; d <= most; d += 0.5 ) if ( built( e + away[ 0 ] * d, n + away[ 1 ] * d, null, 0 ) ) return d; return most; };
	const put = ( kind, e, n, heading, r, more = null ) => {

		things.push( { kind, e, n, heading, r, ...more } );
		if ( r ) taken.add( e, n, r );
		return things.at( - 1 );

	};

	// --- the holiday markets, in the weeks there are any ---------------------------------------
	if ( rules.markets && city.origin ) {

		planMarkets( { origin: city.origin, half }, { put, clear, taken, built } );
		yield;

	}

	// (Round the court in the round arena, and in the museum on Fifth Avenue: indoors, so nothing of the street's is asked.)
	for ( const { kind, e, n, heading, r, up, base } of [ ...courtThings( city ), ...exhibits( city ) ] ) if ( Math.abs( e ) < half && Math.abs( n ) < half ) put( kind, e, n, heading, r, { up, on: 'road', ...base && { base } } );

	// (And Dyker Heights' front yards at Christmas.)
	if ( rules.yule && city.origin ) {

		for ( const house of litHouses( city ) ) for ( const { kind, e, n, heading, r } of yardThings( house ) ) if ( clear( e, n, r ) && taken.free( e, n, r - 0.25 ) ) put( kind, e, n, heading, r );
		yield;

	}

	// --- sidewalk sheds ------------------------------------------------------------------------
	const cells = new Map();
	if ( rules.sheds && lists.sheds?.length ) {

		for ( const ring of rings ) {

			let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
			for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y ); }
			for ( let x = Math.floor( x0 / 40 ); x <= Math.floor( x1 / 40 ); x ++ ) for ( let y = Math.floor( y0 / 40 ); y <= Math.floor( y1 / 40 ); y ++ ) { const k = `${ x },${ y }`; if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( ring ); }

		}

		// (None over a landmark's own front, whatever's up there this year.)
		const sight = ring => ( city.landmarks ?? [] ).some( ( { at } ) => at && [ [ 0, 0 ], [ 4, 0 ], [ - 4, 0 ], [ 0, 4 ], [ 0, - 4 ] ].some( ( [ x, y ] ) => within( ring, at[ 0 ] + x, at[ 1 ] + y ) ) );
		const done = new Set();
		let turn = 0;
		for ( let i = 0; i + 1 < lists.sheds.length; i += 2 ) {

			if ( ++ turn % 6 === 0 ) yield;
			const e = lists.sheds[ i ] / 10, n = lists.sheds[ i + 1 ] / 10;
			let best = null, most = 0;
			for ( const ring of cells.get( `${ Math.floor( e / 40 ) },${ Math.floor( n / 40 ) }` ) ?? [] ) {

				if ( ! within( ring, e, n ) ) continue;
				const size = Math.abs( ring.reduce( ( sum, [ x, y ], j ) => { const [ a, b ] = ring[ ( j + 1 ) % ring.length ]; return sum + x * b - a * y; }, 0 ) ) / 2;
				if ( size > most ) most = size, best = ring;

			}

			if ( ! best || done.has( best ) || sight( best ) ) continue;
			done.add( best );
			shed( best, i );

		}

	}

	function shed( ring, seed ) {

		const { BAY, DEPTHS, CORNER } = sizes, corners = plainer( ring, 0.7 ), count = corners.length;
		if ( count < 3 ) return;
		const turn = Math.sign( corners.reduce( ( sum, [ x, y ], j ) => { const [ a, b ] = corners[ ( j + 1 ) % count ]; return sum + x * b - a * y; }, 0 ) );
		const tint = 0.86 + hash( seed, 7 ) * 0.3;
		// Each wall: whether a street runs along it, and how deep the shed can be.
		const walls = corners.map( ( a, i ) => {

			const b = corners[ ( i + 1 ) % count ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), u = [ ( b[ 0 ] - a[ 0 ] ) / long, ( b[ 1 ] - a[ 1 ] ) / long ], out = [ u[ 1 ] * turn, - u[ 0 ] * turn ];
			const wall = { a, b, long, u, out, deep: 0, heading: Math.atan2( out[ 0 ], out[ 1 ] ) };
			if ( long < 3.5 ) return wall;
			let gap = Infinity;
			const tries = Math.max( 1, Math.min( 5, Math.floor( long / 6 ) ) );
			for ( let k = 0; k < tries; k ++ ) {

				const t = ( k + 0.5 ) / tries * long, x = a[ 0 ] + u[ 0 ] * t, y = a[ 1 ] + u[ 1 ] * t, q = kerbAt( x + out[ 0 ] * 0.4, y + out[ 1 ] * 0.4 );
				if ( ! q || q.to[ 0 ] * out[ 0 ] + q.to[ 1 ] * out[ 1 ] < 0.9 || built( x + out[ 0 ] * 1.2, y + out[ 1 ] * 1.2, null, 0 ) ) return wall;
				gap = Math.min( gap, q.gap + 0.4 );

			}

			if ( gap > 2.1 && gap < 9.9 ) wall.deep = Math.min( gap - 0.55, 5.4 );
			return wall;

		} );
		const fits = ( x, y ) => { const q = field.near( x, y ); return ( ! q || q.edge > 0.3 ) && ! road( x, y, 0.2 ) && ! built( x, y, null, 0 ) && ! skip?.( x, y ); };
		const classOf = deep => { let best = 0; DEPTHS.forEach( ( d, i ) => { if ( Math.abs( Math.log( d / deep ) ) < Math.abs( Math.log( DEPTHS[ best ] / deep ) ) ) best = i; } ); return best; };
		// Where two walls with one meet at an outward corner that's near enough square: a piece round it.
		const joined = walls.map( ( wall, i ) => {

			const next = walls[ ( i + 1 ) % count ];
			if ( ! wall.deep || ! next.deep || Math.abs( wall.out[ 0 ] * next.out[ 0 ] + wall.out[ 1 ] * next.out[ 1 ] ) > 0.2 || ( wall.u[ 0 ] * next.u[ 1 ] - wall.u[ 1 ] * next.u[ 0 ] ) * turn < 0 ) return false;
			const at = wall.b, p = ( s, t ) => [ at[ 0 ] + wall.out[ 0 ] * wall.deep * s + next.out[ 0 ] * next.deep * t, at[ 1 ] + wall.out[ 1 ] * wall.deep * s + next.out[ 1 ] * next.deep * t ];
			if ( Math.min( wall.deep, next.deep ) < 1.8 || ! [ [ 0.98, 0.36 ], [ 0.36, 0.98 ], [ 0.5, 0.5 ] ].every( q => fits( ...p( ...q ) ) ) ) return false;
			// (The piece has the streets at its +x and its +z: which of the two is which, by the way round.)
			const X = h => [ - Math.cos( h ), Math.sin( h ) ], one = X( wall.heading ), first = one[ 0 ] * next.out[ 0 ] + one[ 1 ] * next.out[ 1 ] > 0;
			const [ z, x ] = first ? [ wall, next ] : [ next, wall ];
			put( 'shedcorner', ...at, z.heading, 0, { wide: x.deep / CORNER, deep: z.deep / CORNER, tint, hit: [ ...p( 0.5, 0.5 ), 1.8 ] } );
			sheds.add( ...p( 0.5, 0.5 ), 2.4 );
			return true;

		} );
		walls.forEach( ( wall, i ) => {

			if ( ! wall.deep ) return;
			const { a, u, out, long, deep, heading } = wall, bays = Math.max( 1, Math.round( long / BAY ) ), each = long / bays, k = classOf( deep ), z = deep / DEPTHS[ k ];
			// (+x of a bay, as it stands: along the wall, or back along it.)
			const along = - Math.cos( heading ) * u[ 0 ] + Math.sin( heading ) * u[ 1 ] > 0 ? 1 : - 1;
			let open = joined[ ( i + count - 1 ) % count ];
			for ( let j = 0; j <= bays; j ++ ) {

				const t = ( j + 0.5 ) * each, mid = [ a[ 0 ] + u[ 0 ] * t, a[ 1 ] + u[ 1 ] * t ], p = ( s, o ) => [ mid[ 0 ] + u[ 0 ] * s * each / 2 + out[ 0 ] * o, mid[ 1 ] + u[ 1 ] * s * each / 2 + out[ 1 ] * o ];
				const stands = j < bays && [ - 0.9, 0, 0.9 ].every( s => fits( ...p( s, deep - 0.05 ) ) ) && fits( ...p( 0, deep * 0.4 ) );
				const start = [ a[ 0 ] + u[ 0 ] * j * each, a[ 1 ] + u[ 1 ] * j * each ];
				if ( stands ) {

					put( `shed${ k }${ ( j + ( seed >> 1 ) ) % 4 === 1 ? 'x' : '' }`, ...mid, heading, 0, { wide: each / BAY, deep: z, tint, hit: [ ...p( 0, deep * 0.55 ), Math.max( 0.8, deep * 0.4 ), each / 2 ] } );
					for ( let o = 0.8; o < deep; o += 1.6 ) sheds.add( ...p( 0, o ), 1.5 );
					// (Its kerb-side leg: nothing else on that.)
					taken.add( ...p( - along, deep - 0.2 ), 0.25 );
					// The run's first bay, and nothing before it: closed off there.
					if ( ! open ) put( along > 0 ? `shedend${ k }m` : `shedend${ k }`, ...start, heading, 0, { deep: z, tint, hit: [ start[ 0 ] + out[ 0 ] * deep / 2, start[ 1 ] + out[ 1 ] * deep / 2, 0.8 ] } );
					open = true;

				} else if ( open && ( j < bays || ! joined[ i ] ) ) {

					put( along > 0 ? `shedend${ k }` : `shedend${ k }m`, ...start, heading, 0, { deep: z, tint, hit: [ start[ 0 ] + out[ 0 ] * deep / 2, start[ 1 ] + out[ 1 ] * deep / 2, 0.8 ] } );
					open = false;

				}

			}

		} );

	}

	yield;

	// --- the junctions' corners ------------------------------------------------------------------
	const corners = [];
	for ( const junction of net.junctions ) for ( const corner of cornersOf( junction ) ) {

		if ( Math.abs( corner.e ) < half - 4 && Math.abs( corner.n ) < half - 4 ) corners.push( { ...corner, junction, seed: Math.round( corner.e * 3 ) * 57 + Math.round( corner.n * 3 ) } );

	}

	// A spot on a corner's sidewalk: `far` m from it along one of its streets, `off` m in from the kerb; its heading at the road.
	const spotAt = ( corner, side, far, off ) => { const { way, out } = side; return [ corner.e + way[ 0 ] * far + out[ 0 ] * off, corner.n + way[ 1 ] * far + out[ 1 ] * off, Math.atan2( - out[ 0 ], - out[ 1 ] ) ]; };

	// --- the subway's stairs -----------------------------------------------------------------------
	if ( rules.subway ) {

		const { long, wide } = sizes.WELL, [ first, second, share, sign ] = rules.subway, ends = ( city.under?.stairs ?? [] ).map( ( { line } ) => [ line.at( - 2 ) / 10, line.at( - 1 ) / 10 ] );
		each( lists.subway, ( e, n, i ) => {

			const said = lists.names?.subway?.[ i ], name = rules.whole ? signName( said, 28 ) : ( said ?? '' ).slice( 0, 28 );
			// The crossing nearest its middle, and the next if there's no room there.
			const near = [ ...new Set( corners.filter( c => Math.hypot( c.e - e, c.n - n ) < 170 ).map( c => c.junction ) ) ].filter( j => j.nodes.reduce( ( sum, node ) => sum + node.arms.length, 0 ) >= 4 || j.control === 'signal' )
				.sort( ( a, b ) => Math.hypot( a.e - e, a.n - n ) - Math.hypot( b.e - e, b.n - n ) ).slice( 0, 3 );
			const most = 3 + Math.floor( hash( i, 5 ) * 2.4 ), steel = hash( Math.round( e ), Math.round( n ) ) < share;
			let made = 0;
			for ( const junction of near ) {

				if ( made >= 3 ) break;
				for ( const corner of corners.filter( c => c.junction === junction ).sort( ( a, b ) => hash( a.seed ) - hash( b.seed ) ) ) {

					if ( made >= most ) break;
					// (Along whichever of its two streets has the room, the wider first.)
					let stands = null;
					for ( const side of [ ...corner.sides ].sort( ( a, b ) => b.edge.width - a.edge.width ) ) for ( const far of [ 6.5, 8.5, 11, 14, 18 ] ) {

						if ( stands ) break;
						const off = 0.55 + wide / 2 + 0.25, [ x, y, heading ] = spotAt( corner, side, far + long / 2, off ), away = side.out;
						const room = [ 0, long / 2 + 0.3, - long / 2 - 0.3 ].every( k => { const p = [ x + side.way[ 0 ] * k, y + side.way[ 1 ] * k ]; return clear( ...p ) && ! road( ...p, off - 0.75 ) && roomFrom( ...p, away ) > 1.9 && taken.free( ...p, 1 ) && sheds.free( ...p, 1.2 ) && kerbAt( ...p )?.gap < off + 0.6; } );
						if ( ! room || ends.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 14 ) ) continue;
						// (Its way in is at the corner's end: -x, by the way it's turned.)
						const plus = [ - Math.cos( heading ), Math.sin( heading ) ], turned = plus[ 0 ] * side.way[ 0 ] + plus[ 1 ] * side.way[ 1 ] > 0 ? heading : heading + Math.PI;
						stands = [ x, y, turned, side ];

					}

					if ( ! stands ) continue;
					const [ x, y, heading, side ] = stands;
					put( steel ? second : first, x, y, heading, 0, { tilt: true, hit: [ x, y, 1, long / 2 ], along: true } );
					if ( name && sign ) put( `${ sign }:${ steel ? 1 : 0 }:${ name }`, x, y, heading, 0, { tilt: true, hit: [ x, y, 1, long / 2 ], along: true } );
					wells.push( { e: x, n: y, heading } );
					for ( let k = - 2; k <= 2; k ++ ) taken.add( x + side.way[ 0 ] * k * 1.4, y + side.way[ 1 ] * k * 1.4, 1.15 );
					made ++;

				}

			}

		} );

	}

	yield;

	// --- what the city lists -------------------------------------------------------------------------
	// Each goes to its own kerb: square to the street, its own way in from it.
	// (`turn`: how far round from facing the road it stands.)
	const listed = ( list, name, pick, r, sizeOf = null, turn = 0 ) => each( list, ( e, n, i ) => {

		const q = kerbAt( e, n );
		if ( ! q || q.gap > 7 || q.gap < - 3 ) return;
		const off = OUT[ name ], x = e + q.to[ 0 ] * ( q.gap - off ), y = n + q.to[ 1 ] * ( q.gap - off );
		if ( ! clear( x, y, r ) || roomFrom( x, y, [ - q.to[ 0 ], - q.to[ 1 ] ] ) + off < ( NEEDS[ name ] ?? 1.6 ) ) return;
		// (Along the kerb a little, if there's something there; and nothing tall under a shed.)
		const u = [ q.s.ux, q.s.uy ];
		for ( const k of [ 0, 1, - 1, 2, - 2, 3.5, - 3.5 ] ) {

			const a = x + u[ 0 ] * k, b = y + u[ 1 ] * k, at = field.near( a, b );
			if ( ! taken.free( a, b, r ) || ! clear( a, b, r ) || ! at || Math.abs( at.edge - off ) > 0.5 ) continue;
			if ( sizeOf === 'tall' && ! sheds.free( a, b, r * 0.6 ) ) continue;
			put( pick( i ), a, b, Math.atan2( q.to[ 0 ], q.to[ 1 ] ) + turn, r );
			break;

		}

	} );

	listed( lists.stands, 'stand', i => `stand${ i % 2 }`, 1.7, 'tall' );
	listed( lists.shelters, 'stop', i => `stop${ i % 3 }`, 2, 'tall' );
	listed( lists.links, 'kiosk', i => `kiosk${ i % 4 }`, 0.55, 'tall' );
	yield;
	listed( lists.benches, 'citybench', () => 'citybench', 1 );
	listed( small ? lists.racks?.filter( ( _, i ) => i % 4 < 2 ) : lists.racks, 'rack', i => ( hash( i, 3 ) < 0.42 ? 'rack' : hash( i, 4 ) < 0.6 ? 'rackbike' : 'rackbikes' ), 0.7 );
	yield;

	// --- the corners' own ----------------------------------------------------------------------------------
	const nameOf = streetNames( city );
	const stand = ( kind, corner, side, tries, off, r, { room = 1.6, tall = false, turn = 0 } = {} ) => {

		for ( const far of tries ) {

			const [ x, y, heading ] = spotAt( corner, side, far, off );
			if ( ! clear( x, y, r ) || ! taken.free( x, y, r ) || roomFrom( x, y, side.out ) + off < room || tall && ! sheds.free( x, y, r ) ) continue;
			const q = field.near( x, y );
			if ( ! q || q.edge < off - 0.35 || q.edge > off + 0.6 ) continue;
			return put( kind, x, y, heading + turn, r );

		}

		return null;

	};

	const more = rules.plan ? yield* rules.plan( { city, net, corners, rules, lists, listed, put, stand, clear, taken, kerbAt, roomFrom, road, built, small, shop, named: wholeNames( city ) } ) : null;
	const signed = new Map();
	for ( const corner of corners ) {

		const [ one, two ] = corner.sides, main = one.edge.width >= two.edge.width ? one : two, cross = main === one ? two : one, { seed, junction } = corner;
		const avenue = main.edge.width >= ( city.region === 'nyc' ? 12 : 10.5 ), r = k => hash( seed, k );
		if ( r( 2 ) < rules.baskets * ( avenue || junction.control === 'signal' ? 1 : 0.35 ) ) stand( 'basket', corner, main, [ 4.6, 5.8, 7 ], OUT.basket, 0.4 );
		// The names, on a post, where no traffic light has them on its arm: one corner of the crossing, or two that face across it.
		if ( rules.signs && junction.control !== 'signal' ) {

			const names = [ nameOf( one.edge.road ), nameOf( two.edge.road ) ], at = signed.get( junction ) ?? [];
			if ( names[ 0 ] && names[ 1 ] && names[ 0 ] !== names[ 1 ] && at.length < 2 && at.every( ( [ e, n ] ) => Math.hypot( e - corner.e, n - corner.n ) > 14 ) ) {

				const t = 1.75, x = corner.e + ( one.way[ 0 ] + two.way[ 0 ] ) * t, y = corner.n + ( one.way[ 1 ] + two.way[ 1 ] ) * t;
				if ( clear( x, y ) && taken.free( x, y, 0.3 ) ) {

					// (A blade runs along its own street: it's read from across it.)
					put( 'post', x, y, 0, 0.3 );
					for ( const [ i, side ] of corner.sides.entries() ) put( `blade:${ names[ i ] }`, x, y, Math.atan2( side.out[ 0 ], side.out[ 1 ] ), 0, { up: 3.15 - i * 0.3, with: true } );
					signed.set( junction, [ ...at, [ corner.e, corner.n ] ] );

				}

			}

		}

		if ( ! avenue ) continue;
		if ( r( 3 ) < rules.papers ) stand( r( 4 ) < 0.6 ? 'papers' : 'papers2', corner, main, [ 8.5, 10.5, 13 ], OUT.papers, 1.05 );
		if ( r( 5 ) < rules.mailbox ) stand( 'mailbox', corner, r( 6 ) < 0.5 ? main : cross, [ 7, 8.5, 10 ], OUT.mailbox, 0.45 );
		if ( r( 7 ) < rules.carts ) stand( [ 'hotdogs', 'halal', 'sausages', 'halal' ][ Math.floor( r( 8 ) * 4 ) ], corner, r( 9 ) < 0.55 ? cross : main, [ 10, 12.5, 15, 18 ], OUT.cart, 1.75, { room: NEEDS.cart, tall: true } );

	}

	yield;

	// --- along the streets -----------------------------------------------------------------------------------
	const chimneys = [];
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 34 || edge.width < 6 ) continue;
		const p = edge.middle.p, seed = edge.id * 7.31 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2;
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( wide + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( wide + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out ];

			}

		};

		for ( const side of [ 1, - 1 ] ) {

			// Bags for the truck, in heaps, on the side streets: some blocks' night for it, others not.
			const put0 = hash( seed, side + 11 ) < ( edge.width < 12 ? 0.62 : 0.2 ) ? rules.bags * ( edge.width < 12 ? 1 : 0.6 ) : 0;
			if ( put0 ) for ( let d = 15; d < edge.length - 14; d += 11 ) {

				const n = seed + d * 3.7 + side;
				if ( hash( n, 1 ) > put0 * 1.4 ) continue;
				const [ x, y, heading, out ] = spot( d + hash( n, 2 ) * 5, side, OUT.bags ), kind = [ 'bagsA', 'bagsB', 'bagsC' ][ Math.floor( hash( n, 3 ) * 3 ) ], r = kind === 'bagsC' ? 1.9 : 1.4;
				// (By a building's door: not beside a park or a lot.)
				if ( ! clear( x, y, 0.8 ) || ! taken.free( x, y, r ) || road( x, y, 0.4 ) || roomFrom( x, y, out ) >= 6 ) continue;
				put( kind, x, y, heading + ( hash( n, 4 ) < 0.5 ? Math.PI : 0 ), r );

			}

			// The meter for the block's parking.
			if ( edge.length > 60 && hash( seed, side + 21 ) < rules.muni ) {

				const [ x, y, heading, out ] = spot( edge.length * ( 0.35 + hash( seed, side ) * 0.3 ), side, OUT.muni );
				if ( clear( x, y ) && taken.free( x, y, 0.4 ) && roomFrom( x, y, out ) < 6 ) put( 'muni', x, y, heading, 0.4 );

			}

		}

		// A chimney over the steam pipes: in an avenue's outer lane, just past a crossing, clear of what's parked.
		if ( rules.chimneys && edge.width >= 12.5 && edge.length > 50 && hash( seed, 31 ) < rules.chimneys ) {

			const side = hash( seed, 32 ) < 0.5 ? 1 : - 1, [ x, y, heading ] = spot( edge.trim[ 0 ] + 5 + hash( seed, 33 ) * 3, side, - 1.45 );
			if ( Math.abs( x ) < half - 2 && Math.abs( y ) < half - 2 && ! skip?.( x, y ) ) chimneys.push( put( 'chimney', x, y, heading, 0.5, { on: 'road' } ) );

		}

	}

	yield;

	// Bollards across the ends of the squares made out of street, where another street runs past.
	for ( const [ , ...flat ] of lists.plazas ?? [] ) for ( let i = 0; i < flat.length; i += 2 ) {

		const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ ( i + 2 ) % flat.length ] / 10, by = flat[ ( i + 3 ) % flat.length ] / 10, long = Math.hypot( bx - ax, by - ay );
		if ( long < 4 || long > 26 ) continue;
		for ( let d = 1; d < long; d += 1.7 ) {

			const x = ax + ( bx - ax ) * d / long, y = ay + ( by - ay ) * d / long, q = kerbAt( x, y );
			if ( ! q || q.gap > 5 || Math.abs( Math.sin( q.way - Math.atan2( bx - ax, by - ay ) ) ) > 0.5 ) continue;
			const e = x + q.to[ 0 ] * ( q.gap - 0.75 ), n = y + q.to[ 1 ] * ( q.gap - 0.75 );
			if ( clear( e, n ) && taken.free( e, n, 0.25 ) ) put( 'bollard', e, n, 0, 0.25 );

		}

	}

	// The earth each street tree grows out of (tree-kit.js), along its kerb: shorter where something's in the way of it. A house that
	// plants its own has its neighbours doing it too, so they go by the block; most fences are round what's planted.
	if ( rules.beds ) for ( const [ i, [ e, n ] ] of trees.entries() ) {

		if ( i % 60 === 59 ) yield;
		const q = kerbAt( e, n );
		if ( ! q || q.gap < 0.35 || q.gap > 1.7 || ! clear( e, n ) ) continue;
		const [ x, y ] = q.to, room = far => [ - 1, 1 ].every( s => { const a = e - y * far * s, b = n + x * far * s; return ! road( a, b, 0.15 ) && ! built( a, b, null, 0 ) && ! skip?.( a, b ) && taken.free( a, b, 0.22 ); } );
		const wide = room( 1.1 ) ? 1 : room( 0.75 ) ? 0.62 : 0;
		if ( ! wide || built( e - x, n - y, null, 0 ) ) continue;
		const seed = Math.round( e * 4 ) * 7919 + Math.round( n * 4 ), kept = rules.beds * ( 0.35 + 1.3 * hash( Math.floor( e / 70 ) * 613 + Math.floor( n / 70 ), 71 ) ), planted = hash( seed, 72 ) < kept, heading = Math.atan2( x, y );
		put( planted ? `treebloom${ Math.floor( hash( seed, 73 ) * 3 ) }` : hash( seed, 74 ) < 0.45 ? 'treeblocks' : 'treebed', e, n, heading, 0, { wide, tilt: true, fixed: true, tint: 0.88 + hash( seed, 75 ) * 0.2 } );
		if ( ! small && hash( seed, 76 ) < ( planted ? 0.8 : 0.14 ) ) put( `treefence${ Math.floor( hash( Math.floor( e / 70 ) * 211 + Math.floor( n / 70 ), 77 ) * 3 ) }`, e, n, heading, 0, { wide, tilt: true, hit: [ e, n, 0.5, 1.1 * wide ] } );

	}

	return { things, wells, chimneys, corners: corners.length, ...more };

}
