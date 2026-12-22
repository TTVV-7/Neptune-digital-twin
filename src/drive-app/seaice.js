import { DataTexture, LinearFilter, Mesh, MeshBasicMaterial, RGBAFormat, SphereGeometry, UnsignedByteType } from 'three';
import { iceAt, iceGrid, iceWords } from './ice-rules.js';

// Real sea ice on the Earth (docs/world-drive.md, "Real tides and sea ice"), for everyone: where the
// sea is frozen today, from NOAA's daily sea ice analysis (the Worker's GET /api/seaice, sea-feeds.js).
// On the globe it's a white layer on the sea, as much of each 1° square as is ice: the Arctic's pack,
// Hudson Bay and the Baltic's gulfs filling in through the winter, the ring round Antarctica. Driving
// on the sea (sea.js's water), the ice round the vehicle (the 0.25° grid of its cell) is drawn as floes
// on the water, as much of it as the ice's share there, solid pack ice at full cover, and the waves
// all but stilled under it (waves.js). A drop-in out on the frozen Arctic Ocean is a drive on its pack.

// The whole Earth's asked for again after this long (s); round the vehicle, when it's in another
// 1° cell, or after this long.
const ALL_EVERY = 3 * 3600;
const HERE_EVERY = 30 * 60;
// How far (km) the ice of a point of its cell's 0.25° grid reaches (ice-rules.js's iceAt.points).
const REACH = 36;

// scene; earth: the Earth's group (its frame), testEarth: our own Earth's mesh (test-globe.js's), whose
// shape and turn the layer takes; patch: lights the layer's material for day and night (daylight.js's
// patchNight); chip: its element, or null.
export function createSeaIce( { earth, testEarth, patch = null, chip = null, fetch: get = ( ...args ) => fetch( ...args ) } ) {

	const data = new Uint8Array( 360 * 180 * 4 );
	const texture = new DataTexture( data, 360, 180, RGBAFormat, UnsignedByteType );
	texture.magFilter = texture.minFilter = LinearFilter;
	texture.flipY = false;
	const material = new MeshBasicMaterial( { map: texture, transparent: true, depthWrite: false } );
	patch?.( material );
	const layer = new Mesh( testEarth.geometry ?? new SphereGeometry( 1, 256, 128 ), material );
	layer.name = 'sea-ice';
	layer.rotation.copy( testEarth.rotation );
	// (A hair over the Earth's picture, so it's always drawn on top of it.)
	layer.scale.copy( testEarth.scale ).multiplyScalar( 1.0004 );
	layer.renderOrder = 1;
	layer.visible = false;
	// Never in the way of a ray: the globe's controls (and its taps, and surfaceHeight) cast them at
	// the Earth's group, and this shell, 2.5 km up, read as the ground. After every flight to a pin the
	// controls lifted the view off it, and on a phone the pin went under its card (2026-12-15).
	layer.raycast = () => {};
	earth.add( layer );

	let grid = null;
	let allAt = - Infinity;
	let askingAll = false;
	let here = null;
	let hereAt = - Infinity;
	let askingHere = false;
	let cover = 0;
	let time = 0;

	function paint( rows ) {

		// The texture runs from 180° W and from the south pole up (flipY off: row 0 is its bottom, which
		// the sphere's v = 0 is: the south pole).
		for ( let r = 0; r < 180; r ++ ) {

			for ( let c = 0; c < 360; c ++ ) {

				const share = iceAt.share( rows, r, c );
				const i = ( r * 360 + c ) * 4;
				data[ i ] = 236;
				data[ i + 1 ] = 244;
				data[ i + 2 ] = 252;
				data[ i + 3 ] = Math.round( Math.min( 1, share * 1.1 ) * 235 );

			}

		}

		texture.needsUpdate = true;

	}

	function askAll() {

		askingAll = true;
		allAt = time;
		get( '/api/seaice', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null ).then( answer => {

			const got = iceGrid( answer );
			if ( got ) {

				grid = got;
				paint( got );

			}

		} ).catch( () => {} ).finally( () => {

			askingAll = false;

		} );

	}

	function askHere( lat, lon ) {

		const cell = `${ Math.floor( lat ) },${ Math.floor( lon ) }`;
		askingHere = true;
		hereAt = time;
		get( `/api/seaice?lat=${ lat.toFixed( 3 ) }&lon=${ lon.toFixed( 3 ) }`, { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null ).then( answer => {

			here = { cell, points: Array.isArray( answer?.points ) ? answer.points : [] };

		} ).catch( () => {

			here = { cell, points: [] };

		} ).finally( () => {

			askingHere = false;

		} );

	}

	return {

		layer,

		// Every frame. dt (s); globe: whether our own Earth is drawn (the globe, or high up); car: { lat,
		// lon } while driving on the Earth (else null); onSea: whether sea.js's water is round it; show:
		// whether the chip may show.
		update( dt, { globe, car = null, onSea = false, show = true } ) {

			time += dt;
			if ( ( globe || car ) && ! askingAll && time - allAt > ALL_EVERY ) askAll();
			layer.visible = !! globe && !! grid;
			cover = 0;
			if ( car ) {

				// (Only where the whole Earth's grid has some ice within a square or two: elsewhere, no need
				// to ask.)
				const near = grid && iceAt.near( grid, car.lat, car.lon );
				const cell = `${ Math.floor( car.lat ) },${ Math.floor( car.lon ) }`;
				if ( near && ! askingHere && ( here?.cell !== cell || time - hereAt > HERE_EVERY ) ) askHere( car.lat, car.lon );
				if ( near && here?.cell === cell ) cover = iceAt.points( here.points, car.lat, car.lon, REACH );

			}

			if ( chip ) {

				const words = show && car && onSea ? iceWords( cover ) : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// How much of the sea round the vehicle is ice (0..1), for waves.js.
		get cover() {

			return cover;

		},

		// The whole Earth's grid (iceGrid's), for tests.
		get grid() {

			return grid;

		},

	};

}
