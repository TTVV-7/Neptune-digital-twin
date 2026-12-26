import { metresOn } from './dropin-cells.js';
import { EARTH } from './live-protocol.js';
import { spotNear } from './places.js';

// What a spot on the Earth where someone's driving is called, rather than its coordinates
// (docs/world-drive.md, "On the globe: who's driving now"): the start spot near it, else the nearest
// town with its country, else (no town near) its country alone.
//
// The towns are drive/public/places/towns.tsv (Natural Earth's, scripts/make-towns.mjs; about 116 KB as
// it's sent), a file of the site's own: read once, and only once there's somebody to name who's by no
// start spot. The Worker names the owner's drop-in cells with the same file (worker/drive/dropins.js).

const TOWNS = '/places/towns.tsv';
// By a start spot this near (m), by a town this near, and else in the country of a town this near.
const SPOT_NEAR = 25000;
const TOWN_NEAR = 50000;
const COUNTRY_NEAR = 500000;
// Tried again only this long (ms) after it couldn't be had.
const AGAIN = 60000;
// Countries as they're said, where Natural Earth's name isn't.
const SAID = {
	'United States of America': 'United States', 'Necw Zealand': 'New Zealand', 'Hong Kong S.A.R.': 'Hong Kong', 'Macau S.A.R': 'Macau', 'The Bahamas': 'Bahamas', 'The Gambia': 'Gambia',
	'Curacao': 'Curaçao', 'Aland': 'Åland', 'Vatican': 'Vatican City', 'Federated States of Micronesia': 'Micronesia', 'Guinea Bissau': 'Guinea-Bissau', 'eSwatini': 'Eswatini',
};
const WITH_THE = /^(?:United |Bahamas|Gambia|Netherlands|Philippines|Maldives|Seychelles|Comoros|Dominican Republic|Central African Republic|Isle of Man)|Islands$/;

let towns = null;
let asking = null;
let failedAt = - Infinity;
// Who's to be told once they're here (placeNear).
const waiting = new Set();

// The towns, asked for if they haven't been: true once they're here, false if they can't be had just now.
export function loadTowns() {

	if ( towns ) return Promise.resolve( true );
	if ( performance.now() - failedAt < AGAIN ) return Promise.resolve( false );
	asking ??= ( async () => {

		try {

			const res = await fetch( TOWNS );
			if ( ! res.ok ) throw new Error( `${ res.status }` );
			towns = readTowns( await res.text() );
			for ( const then of waiting ) then();
			waiting.clear();
			return true;

		} catch {

			failedAt = performance.now();
			return false;

		} finally {

			asking = null;

		}

	} )();
	return asking;

}

// What ( lat, lon ) on the Earth is by: { name, near }, a start spot or "Lyon, France" (near: true), or a
// country it's in ("France", near: false); name '' far from any. null while the towns aren't here:
// they're asked for, and `then` is called once they are.
export function placeNear( lat, lon, then = null ) {

	const spot = spotNear( lat, lon, SPOT_NEAR );
	if ( spot ) return { name: spot.name, near: true };
	if ( ! towns ) {

		if ( then ) waiting.add( then );
		loadTowns();
		return null;

	}

	const town = towns.nearest( lat, lon, COUNTRY_NEAR );
	if ( ! town ) return { name: '', near: false };
	const country = countryOf( town.region );
	if ( town.metres > TOWN_NEAR ) return { name: country, near: false };
	return { name: town.name === country || ! country ? town.name : `${ town.name }, ${ country }`, near: true };

}

// A region's country, the last of it ("Rhône-Alpes, France").
export function countryOf( region ) {

	const country = region.split( ', ' ).at( - 1 );
	return SAID[ country ] ?? country;

}

// placeNear's answer in words: on its own ("Near Lyon, France", "France"), and in a sentence ("near Lyon,
// France", "in the United States").
export function titleOf( by ) {

	return by?.name ? by.near ? `Near ${ by.name }` : by.name : by ? 'Far from any town' : 'Somewhere on the Earth';

}

export function phraseOf( by ) {

	return by?.name ? by.near ? `near ${ by.name }` : `in ${ WITH_THE.test( by.name ) ? 'the ' : '' }${ by.name }` : by ? 'far from any town' : 'somewhere on the Earth';

}

// Whether a place's name (as a driver's page sends it) says nothing of where it is: a dropped pin's
// coordinates, in either page's way of writing them, or none.
export function isNameless( name ) {

	return ! name || /°|^-?[\d.]+, -?[\d.]+$|^(?:somewhere|dropped pin)$/i.test( name );

}

// Where a driver's place is, in a sentence: "at Golden Gate Bridge", or for a nameless one on the Earth
// what it's by. (Another world's has no towns: its name as it came.) `then` as placeNear's.
export function whereAt( place, then = null ) {

	if ( ! isNameless( place.name ) || ( place.world ?? EARTH ) !== EARTH || ! Number.isFinite( place.lat ) || ! Number.isFinite( place.lon ) ) return place.name ? `at ${ place.name }` : 'driving';
	return phraseOf( placeNear( place.lat, place.lon, then ) );

}

// scripts/make-towns.mjs's file as { count, nearest( lat, lon, within ) }: the nearest town to
// ( lat, lon ) within `within` m on the Earth, { name, region, lat, lon, metres }, or null. The towns
// are from the south pole northward, so only those within its latitude's reach are looked at.
export function readTowns( text ) {

	const split = text.indexOf( '\n\n' );
	if ( split < 0 ) throw new Error( 'Not the towns this expects' );
	const regions = text.slice( 0, split ).split( '\n' );
	const lines = text.slice( split + 2 ).split( '\n' ).filter( Boolean );
	const lats = new Float64Array( lines.length );
	const lons = new Float64Array( lines.length );
	// Only each one's latitude and longitude for now (by where its tabs are, without splitting every
	// line: this is read on an admin page's first ask in each Worker instance); its name and region
	// only for the nearest.
	lines.forEach( ( line, i ) => {

		const second = line.indexOf( '\t', line.indexOf( '\t' ) + 1 );
		const third = line.indexOf( '\t', second + 1 );
		const fourth = line.indexOf( '\t', third + 1 );
		lats[ i ] = Number( line.slice( second + 1, third ) );
		lons[ i ] = Number( fourth < 0 ? line.slice( third + 1 ) : line.slice( third + 1, fourth ) );

	} );
	return {

		count: lines.length,

		nearest( lat, lon, within ) {

			const reach = within / metresOn( 'earth', 0, 0, 1, 0 );
			// The first town at or north of lat - reach, by halving.
			let low = 0;
			let high = lats.length;
			while ( low < high ) {

				const middle = ( low + high ) >> 1;
				if ( lats[ middle ] < lat - reach ) low = middle + 1;
				else high = middle;

			}

			let best = - 1;
			let gap = within;
			for ( let i = low; i < lats.length && lats[ i ] <= lat + reach; i ++ ) {

				const metres = metresOn( 'earth', lat, lon, lats[ i ], lons[ i ] );
				if ( metres <= gap ) {

					best = i;
					gap = metres;

				}

			}

			if ( best < 0 ) return null;
			const [ name, region ] = lines[ best ].split( '\t' );
			return { name, region: regions[ Number( region ) ] ?? '', lat: lats[ best ], lon: lons[ best ], metres: gap };

		},

	};

}
