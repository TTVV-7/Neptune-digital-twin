import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, Raycaster, RingGeometry, SRGBColorSpace, Vector2, Vector3 } from 'three';
import './ground-layers.css';
import { SITE } from '../config.js';
import { latLonToEnu, localToLatLon } from '../geo.js';
import { inUse } from '../map-choice.js';
import { hideUnderEarthworks } from '../terrain.js';
import { feetInches, formatLength, isImperial, onUnits } from '../units.js';
import { setFromView } from '../view-ray.js';
import { GroundData, coreOf, inBC, wellFor } from './ground-data.js';
import { STUFF, drainageName, laidDown, stopsRoots, waterTable } from './words.js';

// What the ground is made of, for World Drive Build in British Columbia (docs/ground.md). The Ground button beside
// the map's: point anywhere and the card tells everything known under that spot at once, as one column from
// the grass down: the soil survey's layers, the mains passing, then what the nearest driller went through, with the water and the
// bedrock; and the aquifer and the flood plain it's in. A click holds the card on a spot. The soils are painted on
// the ground too, and the drilled wells stand in it as columns of what was met, seen through the ground (I).

const KEY = 'world-drive-build.ground';
const EVERY = 0.1; // s between looks at what's pointed at
const CLICK = 5; // px a press may move and still be a click
const REACH = 1600; // m round the camera that maps are asked for
const WELL_MOST = 1000; // m to the nearest log for it to be told of as a guide to here
const PIPES = 4; // m a main may pass from the spot and be in its column
const SIDE = 1800, STEP = 12, STEP_SLOW = 30, LIFT = 0.4; // m: the paint, its mesh, and how far over the ground it lies
const POINTS = 1536; // the paint's picture, across
const WELLS_DRAWN = 200, WELLS_REACH = 2500;
export const GROUND_WARNING = 'A guide for planning, not a site investigation. Soil areas are broad surveys, and a well log is one driller\'s notes at one spot, its place on the map often rough. Have the ground tested before you design on it, and call BC 1 Call (1-800-474-6886) before you dig.';
const SOURCES = [
	[ 'Soil survey, well logs, aquifers, flood plains: Province of BC', 'https://www2.gov.bc.ca/gov/content/data/policy-standards/data-policies/open-data/open-government-licence-bc', 'Contains information licensed under the Open Government Licence - British Columbia' ],
	[ 'Soil layers: Canada\'s National Soil Database', 'https://open.canada.ca/en/open-government-licence-canada', 'Contains information licensed under the Open Government Licence - Canada' ],
];

const hex = colour => `#${ colour.toString( 16 ).padStart( 6, '0' ) }`;
const long = m => isImperial() ? feetInches( m, 1 ) : formatLength( m, 1 );
const away = m => isImperial() ? `${ Math.round( m / 0.3048 ) } ft` : `${ Math.round( m ) } m`;
// "8 to 30 cm" near the top, "1.5 to 25.3 m" further down.
const between = ( a, b ) => isImperial() ? `${ long( a ) } to ${ long( b ) }` : b <= 2 ? `${ Math.round( a * 100 ) } to ${ Math.round( b * 100 ) } cm` : `${ a.toFixed( 1 ) } to ${ b.toFixed( 1 ) } m`;
const make = ( tag, props = {}, ...inside ) => { const el = Object.assign( document.createElement( tag ), props ); el.append( ...inside ); return el; };

// tiles: the map, or null; utilities: vancouver/utilities.js's, or null where there are no pipes.
export function setUpGroundLayers( { tiles, scene, camera, canvas, controls, onUpdate, getGround, utilities = null, getSeeBelow, terrain = null, isBusy = () => false, data = new GroundData() } ) {

	if ( SITE.blank || ! inBC( SITE ) ) return null;
	const saved = read();
	let open = saved.open === true;
	const shown = { soil: saved.soil !== false, wells: saved.wells !== false };
	// (Google's map isn't to be drawn over with what's read off it: there, the card alone.)
	const paints = inUse.own;

	const group = new Group();
	group.name = 'ground layers';
	scene.add( group );

	// ---------- the button and its panel ----------

	const button = make( 'button', { type: 'button', className: 'ground-toggle', textContent: 'Ground', title: 'Soil types, drillers\' logs, aquifers and flood plains: point at a spot to see all that\'s under it' } );
	document.querySelector( '.site-picker .site-bar' )?.append( button );
	const panel = make( 'section', { id: 'ground-layers' } );
	panel.setAttribute( 'aria-label', 'What\'s in the ground' );
	const close = make( 'button', { type: 'button', className: 'close', title: 'Close', ariaLabel: 'Close', textContent: '×' } );
	const info = make( 'div', { className: 'ground-info' } );
	const key = make( 'ul', { className: 'ground-key' } );
	for ( const [ name, { name: title, colour } ] of Object.entries( STUFF ) ) if ( name !== 'unknown' ) key.append( make( 'li', {}, swatch( colour ), title ) );
	const below = make( 'button', { type: 'button', className: 'ground-below' } );
	const from = make( 'p', { className: 'note' } );
	SOURCES.forEach( ( [ text, href, title ], k ) => from.append( k ? '. ' : '', make( 'a', { href, title, target: '_blank', rel: 'noopener', textContent: text } ) ) );
	panel.append(
		make( 'header', {}, make( 'h2', { textContent: 'What\'s in the ground' } ), close ),
		make( 'p', { className: 'note warning', textContent: 'A guide only. Call BC 1 Call before you dig.' } ), info,
		...paints ? [ tick( 'soil', 'Soil types on the ground' ), tick( 'wells', 'Drilled wells' ), key, below ] : [ key ],
		make( 'p', { className: 'note', textContent: GROUND_WARNING } ), from,
	);
	document.body.append( panel );

	function swatch( colour ) {

		const i = document.createElement( 'i' );
		i.style.background = hex( colour );
		return i;

	}

	function tick( name, title ) {

		const box = make( 'input', { type: 'checkbox', checked: shown[ name ] } );
		box.addEventListener( 'change', () => {

			shown[ name ] = box.checked;
			save();
			show();

		} );
		return make( 'label', {}, box, title );

	}

	below.addEventListener( 'click', () => {

		getSeeBelow?.()?.toggle();
		sayBelow();

	} );
	const sayBelow = () => {

		const on = getSeeBelow?.()?.on, text = on ? 'Make the ground solid (I)' : 'See through the ground (I)';
		if ( below.textContent !== text ) below.textContent = text;
		// (Thinner while what's under it is looked at.)
		coat.opacity = on ? 0.2 : 0.5;

	};
	const show = () => {

		group.visible = open;
		if ( paint ) paint.visible = shown.soil;
		if ( columns ) columns.visible = shown.wells;

	};
	const setOpen = value => {

		open = value;
		panel.hidden = ! open;
		document.body.classList.toggle( 'ground-open', open );
		button.setAttribute( 'aria-pressed', String( open ) );
		save();
		if ( ! open ) held = false;
		sayBelow();
		show();

	};
	button.addEventListener( 'click', () => setOpen( ! open ) );
	close.addEventListener( 'click', () => setOpen( false ) );

	function save() {

		try {

			localStorage.setItem( KEY, JSON.stringify( { open, ...shown } ) );

		} catch {

			// No storage: as it starts, next time.

		}

	}

	// ---------- the spot pointed at ----------

	const raycaster = new Raycaster(), ndc = new Vector2(), DOWN = new Vector3( 0, - 1, 0 ), high = new Vector3();
	let pointer = null; // where the mouse is over the map, on screen
	let spot = null; // where that meets the ground, in the scene
	let held = false; // the card kept on a spot clicked
	const ring = new Mesh( new RingGeometry( 0.75, 1, 40 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, side: DoubleSide, name: 'ground spot' } ) );
	ring.renderOrder = 12;
	ring.raycast = () => {};
	ring.visible = false;
	group.add( ring );

	function pointedAt( { x, y } ) {

		const box = canvas.getBoundingClientRect();
		ndc.set( ( x - box.left ) / box.width * 2 - 1, 1 - ( y - box.top ) / box.height * 2 );
		if ( controls.locked ) ndc.set( 0, 0 );
		setFromView( raycaster, ndc, camera );
		return raycaster.intersectObjects( [ ...getGround() ], true ).find( hit => hit.object.isMesh && ! hit.object.userData.standing )?.point ?? null;

	}

	let press = null;
	canvas.addEventListener( 'pointermove', e => { if ( ! e.buttons ) pointer = { x: e.clientX, y: e.clientY }; } );
	canvas.addEventListener( 'pointerdown', e => { press = e.button === 0 && ! isBusy() ? { x: e.clientX, y: e.clientY } : null; }, true );
	canvas.addEventListener( 'pointerup', e => {

		const from = press;
		press = null;
		if ( ! open || ! from || isBusy() || Math.hypot( e.clientX - from.x, e.clientY - from.y ) > CLICK ) return;
		// (A finger never hovers: each tap holds the next spot.)
		if ( held && e.pointerType !== 'touch' ) held = false;
		else {

			const at = pointedAt( { x: e.clientX, y: e.clientY } );
			held = !! at;
			if ( at ) spot = at;

		}

		told = null;

	}, true );

	// ---------- the card ----------

	let told = null; // what the card was last made from
	function tell() {

		if ( ! spot ) {

			if ( told !== 'none' ) info.replaceChildren( make( 'p', { className: 'note', textContent: 'Point at the ground to see what\'s under it. Click to hold a spot.' } ) );
			told = 'none';
			ring.visible = false;
			return;

		}

		ring.visible = true;
		ring.position.copy( spot );
		ring.scale.setScalar( Math.max( 0.6, camera.userData.plan ? 2 : camera.position.distanceTo( spot ) * 0.012 ) );
		const place = localToLatLon( spot );
		const soil = data.soil( place ), well = wellFor( data.wells( place, WELL_MOST ), soil );
		const pipes = utilities?.passing( spot, PIPES ) ?? [];
		const aquifers = data.areas( 'aquifers', place ), floods = data.areas( 'flood', place );
		const states = [ 'soil', 'wells', 'aquifers', 'flood' ].map( kind => data.state( kind, place ) );
		// Made again only when it would say something else.
		const now = JSON.stringify( [ soil?.none, soil?.parts.map( p => [ p.name, p.percent, p.layers.length ] ), well?.id, well && Math.round( well.away / 10 ), pipes.map( p => [ p.text, p.at.toFixed( 1 ) ] ), aquifers.map( a => a.id ), floods.map( f => f.id ), states, held, isImperial() ] );
		if ( now === told ) return;
		told = now;
		const rows = [], out = [];
		const first = soil?.parts[ 0 ];
		if ( first ) {

			if ( soil.parts.length > 1 ) rows.push( [ 'Soils here', soil.parts.map( p => `${ p.name }${ p.percent ? ` ${ p.percent }%` : '' }` ).join( ', ' ) ] );
			const slow = first.layers.map( l => l.sinks ).filter( v => v !== null && v !== undefined );
			for ( const [ what, value ] of [
				[ 'Laid down as', laidDown( first.laid ) ], [ 'Drains', drainageName( first.drain ) ], [ 'Water table', waterTable( first.water ) ], [ 'Roots stopped by', stopsRoots( first.stops ) ],
				[ 'Slowest layer soaks', slow.length ? isImperial() ? `${ ( Math.min( ...slow ) / 2.54 ).toFixed( 2 ) }″ an hour` : `${ Math.min( ...slow ) } cm an hour` : null ],
			] ) if ( value ) rows.push( [ what, value ] );

		} else rows.push( [ 'Soil', soil?.none ?? saying( states[ 0 ], 'not surveyed here' ) ] );
		if ( well ) {

			rows.push( [ 'Nearest drilled well', make( 'span', {}, /^https:/.test( well.url ?? '' ) ? make( 'a', { href: well.url, target: '_blank', rel: 'noopener', textContent: `No. ${ well.id }` } ) : `No. ${ well.id }`, `, ${ away( well.away ) } away` ) ] );
			if ( well.rock ) rows.push( [ 'Bedrock there', `${ long( well.rock ) } down` ] );

		} else rows.push( [ 'Drilled wells', saying( states[ 1 ], `none logged within ${ away( WELL_MOST ) }` ) ] );
		if ( aquifers.length ) for ( const { tells } of aquifers ) rows.push( [ 'Aquifer below', `${ tells.NAME || `No. ${ tells.AQUIFER_ID }` }${ tells.MATERIAL ? `, ${ tells.MATERIAL.toLowerCase() }` : '' }${ tells.VULNERABILITY ? `; ${ tells.VULNERABILITY.toLowerCase() } vulnerability` : '' }` ] );
		else rows.push( [ 'Aquifer below', saying( states[ 2 ], 'none mapped' ) ] );
		rows.push( [ 'Flood plain', floods.length ? floods.map( ( { tells } ) => [ tells.FEATURE_NAME, tells.FLOODPLAIN_NAME ].filter( Boolean ).join( ', ' ) || 'yes' ).join( '; ' ) : saying( states[ 3 ], 'not in one the province has mapped' ) ] );

		out.push( make( 'h3', { textContent: first ? `${ first.name }${ /^(N|U)$/.test( first.kind ) ? '' : ' soil' }` : 'Under this spot' } ) );
		out.push( make( 'p', { className: 'note', textContent: held ? 'Held on this spot. Click the ground to let go.' : 'Click to hold this spot.' } ) );
		const core = coreOf( { soil, well, pipes } );
		if ( core.length ) out.push( column( core, well ) );
		const list = document.createElement( 'dl' );
		for ( const [ what, value ] of rows ) list.append( make( 'dt', { textContent: what } ), make( 'dd', {}, value ) );
		out.push( list );
		info.replaceChildren( ...out );

	}

	const saying = ( state, none ) => state === 'known' ? none : state === 'failed' ? 'the province\'s map isn\'t answering' : 'looking…';

	// The core: each layer as tall as it's thick, but the deep ones less so.
	function column( core, well ) {

		const list = make( 'ol', { className: 'ground-core' } );
		let source = null;
		for ( const part of core ) {

			if ( part.mark ) {

				const row = make( 'li', { className: `mark ${ part.mark }` }, make( 'b', { textContent: long( part.at ) } ), ` ${ part.text }` );
				if ( part.colour !== undefined ) row.style.setProperty( '--mark', hex( part.colour ) );
				if ( part.assumed ) row.append( make( 'em', { textContent: ' depth assumed' } ) );
				list.append( row );
				continue;

			}

			if ( part.from !== source ) {

				source = part.from;
				list.append( make( 'li', { className: 'source', textContent: source === 'soil' ? 'From the soil survey' : `From well ${ well.id }, ${ away( well.away ) } away` } ) );

			}

			const row = make( 'li', {}, make( 'b', { textContent: between( part.top, part.bottom ) } ), ` ${ part.text }` );
			row.style.setProperty( '--stuff', hex( STUFF[ part.stuff ].colour ) );
			row.style.minHeight = `${ Math.round( 18 + 14 * Math.sqrt( part.bottom - part.top ) ) }px`;
			row.classList.toggle( 'dark', new Color( STUFF[ part.stuff ].colour ).getHSL( {} ).l < 0.25 );
			list.append( row );

		}

		return list;

	}

	onUnits( () => { told = null; } );

	// ---------- on the ground and in it ----------

	// The ground's height at a place in the scene, or null.
	function levelAt( x, z ) {

		if ( tiles?.groundAt ) return tiles.groundAt( x, z );
		raycaster.set( high.set( x, 3000, z ), DOWN );
		raycaster.far = Infinity;
		return raycaster.intersectObjects( [ ...getGround() ], true ).find( hit => hit.object.isMesh && ! hit.object.userData.standing )?.point.y ?? null;

	}

	const picture = document.createElement( 'canvas' );
	const coat = new MeshBasicMaterial( { transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, name: 'soil types' } );
	// Not over a hole.
	if ( terrain ) hideUnderEarthworks( coat, terrain.mask );
	let paint = null, columns = null;
	const laid = { x: Infinity, z: Infinity, holes: 0, version: - 1, busy: false };

	// The soils painted on the ground round a place: a sheet lying on it, its picture drawn from their areas.
	async function layPaint( cx, cz ) {

		const step = tiles?.groundAt ? STEP : STEP_SLOW, n = Math.round( SIDE / step ) + 1;
		const place = new Float32Array( n * n * 3 ), uv = new Float32Array( n * n * 2 ), index = [];
		let holes = 0, until = performance.now() + 6;
		for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < n; c ++ ) {

			const k = r * n + c, x = cx + SIDE / 2 - c * step, z = cz - SIDE / 2 + r * step, y = levelAt( x, z );
			if ( y === null ) holes ++;
			place.set( [ x, y === null ? NaN : y + LIFT, z ], k * 3 );
			uv.set( [ c / ( n - 1 ), r / ( n - 1 ) ], k * 2 );
			if ( performance.now() > until ) {

				await new Promise( resolve => setTimeout( resolve, 0 ) );
				until = performance.now() + 6;

			}

		}

		const solid = k => ! Number.isNaN( place[ k * 3 + 1 ] );
		for ( let r = 0; r + 1 < n; r ++ ) for ( let c = 0; c + 1 < n; c ++ ) {

			const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
			if ( solid( a ) && solid( b ) && solid( d ) && solid( e ) ) index.push( a, d, b, b, d, e );

		}

		for ( let k = 1; k < place.length; k += 3 ) if ( Number.isNaN( place[ k ] ) ) place[ k ] = 0;
		const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( place, 3 ) ).setAttribute( 'uv', new BufferAttribute( uv, 2 ) ).setIndex( index );
		if ( ! paint ) {

			picture.width = picture.height = POINTS;
			coat.map = new CanvasTexture( picture );
			coat.map.colorSpace = SRGBColorSpace;
			coat.map.minFilter = LinearFilter;
			coat.map.generateMipmaps = false;
			coat.side = DoubleSide;
			paint = new Mesh( geometry, coat );
			paint.name = 'soil types';
			paint.renderOrder = 2;
			paint.raycast = () => {};
			group.add( paint );

		} else {

			paint.geometry.dispose();
			paint.geometry = geometry;

		}

		Object.assign( laid, { x: cx, z: cz, holes } );
		drawSoils();
		show();

	}

	function drawSoils() {

		const ctx = picture.getContext( '2d' ), scale = POINTS / SIDE;
		ctx.clearRect( 0, 0, POINTS, POINTS );
		// (East is -x; the picture's top is the north.)
		const to = ( [ lon, lat ] ) => { const { east, north } = latLonToEnu( lat, lon ); return [ ( east + laid.x + SIDE / 2 ) * scale, ( SIDE / 2 - north + laid.z ) * scale ]; };
		for ( const area of data.all( 'soil' ) ) {

			const soil = data.soils && areaSoil( area );
			if ( ! soil ) continue;
			ctx.beginPath();
			for ( const { rings } of area.shapes ) for ( const ring of rings ) {

				ring.forEach( ( p, k ) => ctx[ k ? 'lineTo' : 'moveTo' ]( ...to( p ) ) );
				ctx.closePath();

			}

			ctx.fillStyle = hex( STUFF[ soil ].colour );
			ctx.fill( 'evenodd' );
			ctx.lineWidth = 3;
			ctx.strokeStyle = '#1b1712';
			ctx.stroke();

		}

		coat.map.needsUpdate = true;

	}

	const areaSoil = area => data.soilIn( area )?.parts[ 0 ]?.stuff ?? null;

	// The wells: each layer drilled a length of its colour, and a post over it.
	function standWells( at ) {

		if ( columns ) {

			columns.geometry.dispose();
			group.remove( columns );
			columns = null;

		}

		const place = [], normal = [], colour = [], index = [], c = new Color();
		const drum = ( x, z, top, bottom, r, paint ) => {

			const from = place.length / 3;
			c.setHex( paint );
			for ( let k = 0; k <= 10; k ++ ) for ( const y of [ top, bottom ] ) {

				const a = k / 10 * Math.PI * 2;
				place.push( x + Math.cos( a ) * r, y, z + Math.sin( a ) * r );
				normal.push( Math.cos( a ), 0, Math.sin( a ) );
				colour.push( c.r, c.g, c.b );

			}

			for ( let k = 0; k < 10; k ++ ) { const a = from + k * 2; index.push( a, a + 2, a + 1, a + 1, a + 2, a + 3 ); }
			const lid = place.length / 3;
			place.push( x, top, z );
			normal.push( 0, 1, 0 );
			colour.push( c.r, c.g, c.b );
			for ( let k = 0; k <= 10; k ++ ) { const a = k / 10 * Math.PI * 2; place.push( x + Math.cos( a ) * r, top, z + Math.sin( a ) * r ); normal.push( 0, 1, 0 ); colour.push( c.r, c.g, c.b ); }
			for ( let k = 0; k < 10; k ++ ) index.push( lid, lid + 2 + k, lid + 1 + k );

		};
		for ( const well of data.wells( at, WELLS_REACH ).slice( 0, WELLS_DRAWN ) ) {

			const { east, north } = latLonToEnu( well.lat, well.lon ), y = levelAt( - east, north );
			if ( y === null ) continue;
			drum( - east, north, y + 2.4, y, 0.12, 0xffffff );
			drum( - east, north, y + 3.1, y + 2.4, 0.45, 0x2f9bff );
			for ( const { top, bottom, stuff } of well.layers ) drum( - east, north, y - top, y - bottom, 0.7, STUFF[ stuff ].colour );

		}

		if ( ! index.length ) return;
		const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( place ), 3 ) ).setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) ).setAttribute( 'color', new BufferAttribute( new Float32Array( colour ), 3 ) ).setIndex( index );
		columns = new Mesh( geometry, new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, name: 'drilled wells' } ) );
		columns.name = 'drilled wells';
		columns.raycast = () => {};
		group.add( columns );
		show();

	}

	let wait = 0, slow = 0;
	async function look() {

		const at = camera.getWorldPosition( high.clone() ), place = localToLatLon( at );
		if ( inBC( place ) ) data.near( place, REACH );
		if ( ! paints || laid.busy || ( tiles && ! tiles.root ) ) return;
		const moved = Math.hypot( at.x - laid.x, at.z - laid.z ) > SIDE / 5, version = data.version;
		if ( ! moved && version === laid.version && ! laid.holes ) return;
		laid.busy = true;
		try {

			// (Laid again while there's ground still to come.)
			if ( moved || laid.holes ) await layPaint( Math.round( at.x / 50 ) * 50, Math.round( at.z / 50 ) * 50 );
			else drawSoils();
			standWells( place );
			laid.version = version;

		} finally {

			laid.busy = false;

		}

	}

	onUpdate( dt => {

		if ( ! open ) return;
		slow -= dt;
		if ( slow <= 0 ) {

			slow = 2;
			look();
			sayBelow();

		}

		wait -= dt;
		if ( wait > 0 ) return;
		wait = EVERY;
		if ( ! held && pointer && ! press && ! isBusy() ) spot = pointedAt( pointer ) ?? spot;
		tell();

	} );
	setOpen( open );

	return {

		group, data, setOpen,
		get open() { return open; },
		// Hold the card on a place in the scene.
		hold( at ) { spot = at; held = !! at; told = null; },
		get painted() { return !! paint; },
		get wells() { return columns; },

	};

}

function read() {

	try {

		return JSON.parse( localStorage.getItem( KEY ) ) ?? {};

	} catch {

		return {};

	}

}
