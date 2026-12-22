import { Raycaster, Vector3 } from 'three';
import { bareGround } from './bare-ground.js';
import { rememberSiteHeight } from './product.js';
import { fromGround, isOnGround, onGround, sameOrigin, originOf, MEASURE } from './origin-design.js';

// World Drive Build on the map: level 0 is the ground at the site point, as on a blank site, so a
// level typed from the drawings (a pour's bottom at EL 2.618 with the datum set to the site point's
// EL) lands where the drawings put it. Google's tiles are placed by heights over the WGS84
// ellipsoid, so the scene's origin is lifted to the ground's height over the ellipsoid there
// (SITE.height, world.js createGoogleTiles). Without it level 0 was the ellipsoid itself: at
// Neptune the ground was 15 m above level 0, and every typed level 13 to 17 m out.
//
// The height is measured once, off Google's tiles, as the bare ground (bare-ground.js: buildings,
// stacks and trees taken away) at the site point, then kept: with the project, as the `origin`
// extra ({ height, lat, lon }), and in this browser for the place (product.js). It's fixed, not
// re-read as sharper tiles load: level 0 is a reference, and moving it would move everything at a
// typed level. The tiles are placed with it when the page starts, so taking a new one (measured,
// or a project's own) reloads the page once.
//
// A layout saved before this (no origin) was laid out with level 0 on the ellipsoid: what it has at
// typed levels now sits that much lower relative to the map's ground than it did. Said once, when
// it's opened.

//
// Our own Vancouver (own) is always placed with level 0 on the ground there, so there's nothing to
// measure; its projects keep { ground: true, lat, lon }, which on Google's map means the height is
// still to be taken but the levels are already right.

export function setUpOriginHeight( { site, tiles, own = false, layout, models, showBanner, toast, flushSaves = async () => {} } ) {

	if ( ! tiles || site.blank ) return null;
	if ( own ) return keepOrigin( { site, layout, models } );
	// The height this page's tiles were placed with (null: the ellipsoid, nothing kept yet).
	const placed = Number.isFinite( site.height ) ? site.height : null;
	// Whether the layout now shown came with an origin (see load).
	let carried = false;
	// Whether it was laid out with level 0 on the ground, its height not known (our own map).
	let grounded = false;
	let measuring = null;

	layout.registerExtra( 'origin', {
		save: () => placed !== null ? originOf( site, placed ) : grounded ? onGround( site ) : null,
		load: ( data, { merge = false } = {} ) => {

			// Imported from a file: the file's own origin says nothing about this site.
			if ( merge ) return;
			carried = true;
			// (Moved here from another place, too: its height is to be taken here.)
			grounded = fromGround( data ) && ! sameOrigin( data, site );
			if ( ! sameOrigin( data, site ) ) return;
			const height = Math.round( data.height * 100 ) / 100;
			if ( placed !== null && Math.abs( height - placed ) < 0.01 ) return;
			// The project's level 0 isn't where this page put the tiles: placed afresh.
			rememberSiteHeight( site, height );
			reloadOnce( `Placing the map at this project's level 0 (${ height.toFixed( 2 ) } m over the ellipsoid)…` );

		},
		clear: () => {

			carried = false;
			grounded = false;

		},
	} );

	// A layout opened (restored, or from the account) with things at typed levels but no origin.
	let checked = false;
	function checkOld() {

		if ( checked || carried || placed === null ) return;
		checked = true;
		const typed = models.entries.filter( typedLevel );
		if ( typed.length ) showBanner( `Level 0 is now the ground at the site point, ${ placed.toFixed( 1 ) } m over the ellipsoid it used to be. ${ typed.length } item${ typed.length === 1 ? '' : 's' } at typed levels (${ typed.slice( 0, 3 ).map( nameOf ).join( ', ' ) }${ typed.length > 3 ? '…' : '' }) now sit${ typed.length === 1 ? 's' : '' } that much lower against the map: check them.`, 15000 );
		// Saved with its origin from now on.
		layout.changed();

	}

	layout.onReplace?.( () => {

		carried = false;
		checked = false;
		queueMicrotask( () => afterLoad() );

	} );

	function afterLoad() {

		if ( layout.loading ) return setTimeout( afterLoad, 200 );
		checkOld();
		if ( placed === null ) measure();

	}

	// ---------- Measuring ----------

	const raycaster = new Raycaster();
	const DOWN = new Vector3( 0, - 1, 0 );

	function measure() {

		if ( measuring ) return measuring;
		measuring = ( async () => {

			await settled();
			const { cells, spacing } = MEASURE;
			const n = cells * 2 + 1;
			const heights = new Float64Array( n * n ).fill( NaN );
			let k = 0;
			while ( k < heights.length ) {

				const end = performance.now() + 6;
				for ( ; k < heights.length && performance.now() < end; k ++ ) {

					const i = k % n, j = Math.floor( k / n );
					raycaster.ray.origin.set( ( i - cells ) * spacing, 9000, ( j - cells ) * spacing );
					raycaster.ray.direction.copy( DOWN );
					raycaster.far = 20000;
					const hit = raycaster.intersectObject( tiles.group, true ).find( h => h.object.isMesh );
					heights[ k ] = hit ? hit.point.y : NaN;

				}

				await frame();

			}

			const bare = bareGround( heights, n, n, spacing, spacing );
			const middle = bare?.[ cells * n + cells ];
			if ( ! Number.isFinite( middle ) ) {

				measuring = null;
				return null;

			}

			// The tiles were placed with `placed` (or 0): the ground over the ellipsoid is that plus
			// what's read.
			const height = Math.round( ( ( placed ?? 0 ) + middle ) * 100 ) / 100;
			rememberSiteHeight( site, height );
			const empty = ! models.entries.some( e => e.params || e.library || e.url );
			if ( empty || grounded ) {

				reloadOnce( 'Setting level 0 to the ground here…' );

			} else {

				showBanner( `Level 0 should be the ground at the site point: it's ${ height.toFixed( 1 ) } m over the ellipsoid here, where it was 0. Reload to put it there (anything at a typed level then sits that much lower against the map).`, 20000 );

			}

			return height;

		} )();
		return measuring;

	}

	// The tiles round the site point loaded about as sharp as they'll get from where the camera is
	// (or a while gone by).
	async function settled() {

		const start = performance.now();
		while ( performance.now() - start < 30000 ) {

			const progress = tiles.loadProgress ?? 1;
			if ( tiles.root && performance.now() - start > 3000 && progress >= 0.999 ) return;
			await new Promise( resolve => setTimeout( resolve, 500 ) );

		}

	}

	async function reloadOnce( words ) {

		const key = `world-drive-build.origin-reload.${ site.lat.toFixed( 6 ) },${ site.lon.toFixed( 6 ) }`;
		try {

			// Already reloaded for this a moment ago: don't go round again.
			const last = Number( sessionStorage.getItem( key ) );
			if ( Date.now() - last < 20000 ) return;
			sessionStorage.setItem( key, String( Date.now() ) );

		} catch {

			// No session storage: reload anyway.

		}

		toast?.( words );
		await flushSaves().catch( () => {} );
		window.location.reload();

	}

	return {
		get height() {

			return placed;

		},
		measure,
		afterLoad,
	};

}

// On our own Vancouver: what a project has kept is kept, and one with nothing is marked as laid out
// from the ground, unless it's an old one with things at levels from who knows where.
function keepOrigin( { site, layout, models } ) {

	let kept = null;
	let old = false;
	let came = false; // with an origin, if another place's
	layout.registerExtra( 'origin', {
		save: () => kept ?? ( old ? null : onGround( site ) ),
		load: ( data, { merge = false } = {} ) => {

			if ( merge ) return;
			came = fromGround( data );
			kept = sameOrigin( data, site ) || isOnGround( data, site ) ? data : null;

		},
		clear: () => {

			kept = null;
			old = false;
			came = false;

		},
	} );
	function afterLoad() {

		if ( layout.loading ) return setTimeout( afterLoad, 200 );
		old = ! came && models.entries.some( typedLevel );

	}

	layout.onReplace?.( () => queueMicrotask( afterLoad ) );
	return { height: null, measure: async () => null, afterLoad };

}

const frame = () => new Promise( resolve => requestAnimationFrame( resolve ) );

// Placed at a typed level, not on the ground: a pour or structure at a level, a trench's inverts,
// a manhole's rim, a flatten area at a finished height, or a model set at a height.
function typedLevel( entry ) {

	const p = entry.params;
	if ( p ) return p.levelBy === 'level' || p.invertBy === 'level' || p.rimBy === 'level' || ( p.finished !== null && p.finished !== undefined );
	return entry.state?.snap === false;

}

const nameOf = entry => entry.params?.label ?? entry.kind ?? 'an item';
