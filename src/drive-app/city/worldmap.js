// The big map (M): a real street map of the whole world to scroll and zoom, the ride on it as an
// arrow and the built area as an outline; a click drops a pin, and "Drive here" goes there. Drawn by
// MapLibre GL from OpenFreeMap's tiles (OpenStreetMap's data), both fetched only when the map is
// first opened. Where either can't be had, main.js keeps its own plain chart.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';

let library = null;
const load = () => library ??= Promise.all( [ import( 'maplibre-gl' ), import( 'maplibre-gl/dist/maplibre-gl-worker.mjs?url' ), import( 'maplibre-gl/dist/maplibre-gl.css' ) ] ).then( ( [ lib, worker ] ) => {

	lib.setWorkerUrl( worker.default );
	return lib;

} );

// holder: the element the map fills; onPick( { lat, lon, name } | null ): a spot was clicked (or the
// pin taken away). Answers, once the map has drawn (or throws if it can't within a few seconds):
//   show( { lat, lon, heading, area } )   centre on the ride; area: the built ground's corners, [ lon, lat ] each
//   move( { lat, lon, heading } )         the ride's arrow
//   clear()                               take the pin away
//   trip( { from, to, line, point } | null )  a way between two spots ({ lat, lon } each, `line` of them), or none;
//                                         point: no road, so it's dotted
export async function createWorldMap( { holder, onPick = () => {} } ) {

	const lib = await load();
	const map = new lib.Map( { container: holder, style: STYLE, center: [ 0, 20 ], zoom: 1.5, dragRotate: false, pitchWithRotate: false, attributionControl: { compact: true } } );
	map.touchZoomRotate?.disableRotation?.();
	await new Promise( ( resolve, reject ) => {

		const late = setTimeout( () => reject( new Error( 'the map took too long' ) ), 25000 );
		map.once( 'load', () => { clearTimeout( late ); resolve(); } );
		map.on( 'error', e => { if ( ! map.isStyleLoaded?.() && /style|Failed to fetch|NetworkError|404|403/i.test( String( e?.error?.message ?? '' ) ) ) { clearTimeout( late ); reject( e.error ); } } );

	} ).catch( err => { map.remove(); throw err; } );

	map.addControl( new lib.NavigationControl( { showCompass: false } ), 'top-right' );
	map.addSource( 'built', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } );
	map.addLayer( { id: 'built-edge', type: 'line', source: 'built', paint: { 'line-color': '#ff7a1a', 'line-width': 2.5, 'line-dasharray': [ 2, 1.5 ] } } );
	map.addSource( 'trip', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } );
	for ( const [ id, colour, wide ] of [ [ 'trip-edge', '#0b2f6b', 9 ], [ 'trip-line', '#2f80ff', 5.5 ] ] ) map.addLayer( { id, type: 'line', source: 'trip', filter: [ '!', [ 'get', 'point' ] ], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': colour, 'line-width': wide } } );
	map.addLayer( { id: 'trip-point', type: 'line', source: 'trip', filter: [ 'get', 'point' ], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#2f80ff', 'line-width': 5, 'line-dasharray': [ 0.1, 2 ] } } );
	const flags = { from: new lib.Marker( { color: '#2fa84f' } ), to: new lib.Marker( { color: '#2f80ff' } ) };
	let fitted = null;
	const arrow = document.createElement( 'div' );
	arrow.className = 'worldmap-ride';
	const ride = new lib.Marker( { element: arrow, rotationAlignment: 'map' } ).setLngLat( [ 0, 0 ] ).addTo( map );
	const pin = new lib.Marker( { color: '#e5383b' } );
	let pinned = false;

	// The nearest named town or suburb drawn near a spot: what to call it.
	const nameNear = point => {

		let best = null, least = Infinity;
		for ( const reach of [ 140, 2000 ] ) {

			const found = map.queryRenderedFeatures( [ [ point.x - reach, point.y - reach ], [ point.x + reach, point.y + reach ] ] );
			for ( const f of found ) {

				if ( f.sourceLayer !== 'place' || f.geometry?.type !== 'Point' ) continue;
				const name = f.properties[ 'name:latin' ] ?? f.properties.name_en ?? f.properties.name;
				if ( ! name ) continue;
				const at = map.project( f.geometry.coordinates ), d = Math.hypot( at.x - point.x, at.y - point.y );
				if ( d < least ) { least = d; best = reach > 140 ? `near ${ name }` : name; }

			}

			if ( best ) break;

		}

		return best;

	};

	map.on( 'click', e => {

		// (Scrolled round the world, its longitude is a turn or more out: -234 for 126 east.)
		const spot = e.lngLat.wrap();
		pin.setLngLat( spot ).addTo( map );
		pinned = true;
		onPick( { lat: spot.lat, lon: spot.lng, name: nameNear( e.point ) } );

	} );

	return {
		map,
		show( { lat, lon, heading = 0, area = null } ) {

			map.resize();
			map.jumpTo( { center: [ lon, lat ], zoom: Math.max( map.getZoom(), 13 ) } );
			if ( area ) map.getSource( 'built' ).setData( { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [ ...area, area[ 0 ] ] } } );
			this.move( { lat, lon, heading } );

		},
		move( { lat, lon, heading = 0 } ) {

			ride.setLngLat( [ lon, lat ] );
			ride.setRotation( heading );

		},
		clear() {

			if ( pinned ) pin.remove();
			pinned = false;

		},
		trip( way ) {

			for ( const end in flags ) if ( way?.[ end ] ) flags[ end ].setLngLat( [ way[ end ].lon, way[ end ].lat ] ).addTo( map ); else flags[ end ].remove();
			const line = way?.line?.map( ( { lat, lon } ) => [ lon, lat ] ) ?? null;
			map.getSource( 'trip' ).setData( { type: 'FeatureCollection', features: line ? [ { type: 'Feature', properties: { point: !! way.point }, geometry: { type: 'LineString', coordinates: line } } ] : [] } );
			// (All of it in view, once for each: not pulled back from where it's been scrolled to.)
			if ( ! line || way.line === fitted ) return;
			fitted = way.line;
			const box = line.reduce( ( b, at ) => b.extend( at ), new lib.LngLatBounds( line[ 0 ], line[ 0 ] ) ), { clientWidth: wide, clientHeight: tall } = holder;
			map.fitBounds( box, { padding: { top: 60, bottom: 40, right: 50, left: wide > 760 ? 390 : 40 }, maxZoom: 16, duration: tall ? 600 : 0 } );

		},
	};

}
