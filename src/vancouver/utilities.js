import {
	BufferAttribute,
	BufferGeometry,
	Group,
	LineSegments,
	LineBasicMaterial,
	Mesh,
	MeshLambertMaterial,
	Raycaster,
	Vector2,
	Vector3,
} from 'three';
import './vancouver.css';
import { TILE, tileOf } from './frame.js';
import { geometryOf } from './own-map.js';
import { CITIES, GROUPS, SERVICES, SYSTEMS } from './utility-shapes.js';
import { hitsUtility } from './utility-hits.js';
import { CLASS_COLOURS, CLASS_NAMES, CONDITION, RoadIndex, rankOf } from './road-index.js';
import { WATER_COVER, specOf, thickness } from './road-specs.js';
import { rulesOf, speedOf } from './road-rules.js';
import { setUpPavement } from './pavement.js';
import { setFromView, worldPerPixel } from '../view-ray.js';
import { feetInches, formatLength, isImperial, onUnits } from '../units.js';
import { useFastRaycast } from '../raycast.js';
import { hideUnderEarthworks } from '../terrain.js';

// What's buried under our own cities (docs/vancouver.md): water mains, sewers and drains, street
// lighting's ducts, trunk mains, tunnels and old mains, as pipes in the ground. They're always
// there: dig a pit and the ones across it are in it, or look through the ground with I. The
// Utilities button, beside the map's, also paints where they run on the ground above, as a locator
// would, lists them with a tick for each, and tells what's under a click.
//
// Each city's open data says where its mains run, and a water main's size, material and year. Burnaby,
// New Westminster, the District of North Vancouver and Surrey give sewers' inverts and sizes too. What isn't
// given (any of Vancouver's depths, its sewers' sizes) is drawn as a usual one and said to be assumed.
//
// And the streets over them: a click on one tells its class, as its city publishes it, and what the
// city's standards ask such a street to be built of (road-specs.js), which is also what shows in the
// sides of a pit through it (pavement.js). In Surrey, the rules for it too (road-rules.js).

const REACH = 420, REACH_LITE = 220; // m from the camera
const LOOK = 0.5; // s between looks at what's near
const KEY = 'world-drive-build.utilities';
const CLICK = 5; // px a press may move and still be a click
const NEAR = 9; // px from a main's paint still a click on it
export const WARNING = 'For planning only, never to dig by. Anything marked assumed isn\'t in the city\'s data, and gas, telecom and BC Hydro\'s lines aren\'t here at all, nor most private ones. Call BC 1 Call (1-800-474-6886) before you dig.';
const HINT = 'Click a painted line, a pipe in a pit, or a street, to see what it is.';
const MATERIALS = { CI: 'cast iron', DI: 'ductile iron', ST: 'steel', AC: 'asbestos cement', PVC: 'PVC', HDPE: 'HDPE', PE: 'polyethylene', CONC: 'concrete', RC: 'reinforced concrete', VC: 'vitrified clay', CU: 'copper', BR: 'brick', CMP: 'corrugated metal', GI: 'galvanized iron', RPVC: 'rigid PVC', WOOD: 'wood stave', FRP: 'fibreglass', CIPP: 'lined (CIPP)', PP: 'polypropylene', CC: 'concrete cylinder', AL: 'aluminium', PVCO: 'oriented PVC' };

// tiles: the OwnMap, or buried.js's under another map. getSeeBelow(): see-below.js's, for its button and for clicks through the ground.
export function setUpUtilities( { tiles, scene, camera, canvas, controls, onUpdate, getGround, getSeeBelow, terrain = null, isBusy = () => false } ) {

	if ( ! tiles?.isOwnMap ) return null;
	const reach = tiles.reach.finest ? REACH : REACH_LITE;
	const saved = read();
	let open = saved.open === true;
	const shown = Object.fromEntries( Object.keys( GROUPS ).map( name => [ name, saved.shown?.[ name ] ?? ! [ 'dead', 'service' ].includes( name ) ] ) );

	let classes = saved.classes === true;

	// The streets, fetched the first time they're wanted.
	let roads = null;
	const getRoads = () => roads ??= tiles.ask( { what: 'roads', i: 0, j: 0 }, 100 ).then( data => new RoadIndex( data ), error => {

		roads = null;
		throw error;

	} );
	const pavement = setUpPavement( { tiles, scene, terrain, getRoads, onUpdate } );

	const group = new Group();
	group.name = 'utilities';
	scene.add( group );
	const pipes = new MeshLambertMaterial( { vertexColors: true, name: 'utility pipes' } );
	const paint = new MeshLambertMaterial( { vertexColors: true, name: 'utility paint', polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 4 } );
	// Not over a hole.
	if ( terrain ) hideUnderEarthworks( paint, terrain.mask );
	const near = new Map(); // key -> { group, meshes, marks } or null while it's being made
	let wait = 0;

	function look() {

		if ( ! tiles.known || tiles.level === null ) return;
		group.position.copy( tiles.group.position );
		const at = camera.getWorldPosition( new Vector3() );
		// In a plan or an elevation the camera stands well back: about what's in the middle of the view.
		const x = tiles.site.x - at.x, y = tiles.site.y + at.z;
		const up = camera.userData.plan ? 0 : Math.max( 0, at.y );
		const [ ci, cj ] = tileOf( x, y );
		const seen = new Set();
		for ( let j = cj - 1; j <= cj + 1; j ++ ) for ( let i = ci - 1; i <= ci + 1; i ++ ) {

			const key = `${ i }_${ j }`;
			if ( ! tiles.known.get( key )?.buried ) continue;
			const d = Math.hypot( Math.max( i * TILE - x, 0, x - ( i + 1 ) * TILE ), Math.max( j * TILE - y, 0, y - ( j + 1 ) * TILE ), up * 0.6 );
			if ( d > reach * ( near.has( key ) ? 1.3 : 1 ) ) continue;
			seen.add( key );
			if ( ! near.has( key ) ) load( key, i, j, d );

		}

		for ( const [ key, tile ] of near ) if ( ! seen.has( key ) ) {

			near.delete( key );
			if ( tile ) dispose( tile );

		}

	}

	async function load( key, i, j, d ) {

		near.set( key, null );
		let made;
		try {

			made = await tiles.ask( { what: 'utilities', i, j }, 500 + d );

		} catch ( error ) {

			console.warn( 'Utilities:', key, error );
			// Tried again in a while.
			setTimeout( () => near.get( key ) === null && near.delete( key ), 10000 );
			return;

		}

		if ( near.get( key ) !== null || ! near.has( key ) ) return;
		const tile = { group: new Group(), meshes: [], marks: [] };
		const fitted = [];
		tile.group.position.set( - i * TILE, 0, j * TILE );
		for ( const [ name, { mesh, items, starts } ] of Object.entries( made.groups ) ) {

			const pipe = new Mesh( geometryOf( mesh ), pipes );
			Object.assign( pipe.userData, { utility: name, items, starts, keepOrder: true } );
			tile.meshes.push( pipe );
			fitted.push( { geometry: pipe.geometry, on: false } );
			tile.group.add( pipe );

		}

		for ( const [ name, mesh ] of Object.entries( made.marks ) ) {

			const mark = new Mesh( geometryOf( mesh ), paint );
			mark.userData.utility = name;
			mark.raycast = () => {};
			tile.marks.push( mark );
			fitted.push( { geometry: mark.geometry, on: true } );
			tile.group.add( mark );

		}

		// Under another map's ground than the one they were made for (buried.js).
		if ( tiles.fit ) try {

			await tiles.fit( fitted, i, j );

		} catch ( error ) {

			console.warn( 'Utilities:', key, 'left at the lidar\'s levels', error );

		}

		if ( near.get( key ) !== null || ! near.has( key ) ) return;
		useFastRaycast( tile.group );
		for ( const mark of tile.marks ) mark.raycast = () => {};
		near.set( key, tile );
		group.add( tile.group );
		tile.group.updateMatrixWorld( true );
		show( tile );

	}

	// A tile's streets painted by class, made the first time they're shown.
	async function paintClasses( key, tile ) {

		tile.classes = null;
		const [ i, j ] = key.split( '_' ).map( Number );
		try {

			const index = await getRoads();
			const lines = index.inTile( i, j ).sort( ( a, b ) => rankOf( b.key ) - rankOf( a.key ) ).map( ( { key, line } ) => ( { line: line.map( ( v, k ) => v - ( k % 2 ? j : i ) * TILE ), colour: CLASS_COLOURS[ rankOf( key ) ] } ) );
			const { mesh } = await tiles.ask( { what: 'classes', i, j, lines }, 700 );
			if ( near.get( key ) !== tile || ! mesh ) return;
			const geometry = geometryOf( mesh );
			await tiles.fit?.( [ { geometry, on: true } ], i, j );
			if ( near.get( key ) !== tile ) return;
			tile.classes = new Mesh( geometry, paint );
			tile.classes.raycast = () => {};
			tile.group.add( tile.classes );
			tile.classes.updateMatrixWorld( true );
			show( tile );

		} catch ( error ) {

			console.warn( 'Street classes:', key, error );
			setTimeout( () => delete tile.classes, 10000 );

		}

	}

	const dispose = tile => {

		group.remove( tile.group );
		for ( const mesh of [ ...tile.meshes, ...tile.marks, tile.classes ] ) mesh?.geometry.dispose();

	};
	const show = tile => {

		for ( const mesh of tile.meshes ) mesh.visible = shown[ mesh.userData.utility ];
		for ( const mark of tile.marks ) mark.visible = open && shown[ mark.userData.utility ];
		if ( tile.classes ) tile.classes.visible = open && classes;

	};
	const showAll = () => {

		for ( const tile of near.values() ) if ( tile ) show( tile );

	};

	// ---------- the button and its panel ----------

	const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'utilities-toggle', textContent: 'Utilities & roads', title: 'Water mains, sewers, drains, ducts and street classes from the cities\' open data: painted on the ground, and what each is' } );
	document.querySelector( '.site-picker .site-bar' )?.append( button );
	const panel = document.createElement( 'section' );
	panel.id = 'utilities';
	panel.setAttribute( 'aria-label', 'Utilities and roads' );
	panel.innerHTML = `
		<header><h2>Utilities and roads</h2><button type="button" class="close" title="Close" aria-label="Close">×</button></header>
		<div class="utility-rows"></div>
		<button type="button" class="utility-below"></button>
		<div class="utility-info" role="status"></div>
		<p class="note utility-warning"></p>`;
	panel.querySelector( '.utility-warning' ).textContent = [ WARNING, tiles.map.missing ].filter( Boolean ).join( ' ' );
	document.body.append( panel );
	const rows = panel.querySelector( '.utility-rows' );
	const info = panel.querySelector( '.utility-info' );
	for ( const [ name, title ] of Object.entries( GROUPS ) ) {

		// Only what this city's map has some of. ( Connections are drawn in a colour for each kind. )
		const kinds = Object.entries( SYSTEMS ).filter( ( [ system, { group } ] ) => group === name && ! tiles.map.without.includes( system ) ).flatMap( ( [ system, kind ] ) => system === 'service' ? Object.values( SERVICES ) : kind );
		if ( ! kinds.length ) continue;
		const label = document.createElement( 'label' );
		const tick = Object.assign( document.createElement( 'input' ), { type: 'checkbox', checked: shown[ name ] } );
		tick.addEventListener( 'change', () => {

			shown[ name ] = tick.checked;
			save();
			showAll();

		} );
		const colours = document.createElement( 'span' );
		colours.className = 'swatches';
		for ( const kind of kinds ) {

			const swatch = Object.assign( document.createElement( 'i' ), { title: kind.name ?? kind.one } );
			swatch.style.background = `#${ kind.colour.toString( 16 ).padStart( 6, '0' ) }`;
			colours.append( swatch );

		}

		label.append( tick, title, colours );
		rows.append( label );

	}

	{

		const label = document.createElement( 'label' );
		const tick = Object.assign( document.createElement( 'input' ), { type: 'checkbox', checked: classes } );
		const key = Object.assign( document.createElement( 'ul' ), { className: 'class-key', hidden: ! classes } );
		CLASS_NAMES.forEach( ( name, k ) => {

			const swatch = document.createElement( 'i' );
			swatch.style.background = `#${ CLASS_COLOURS[ k ].toString( 16 ).padStart( 6, '0' ) }`;
			const line = document.createElement( 'li' );
			line.append( swatch, name );
			key.append( line );

		} );
		tick.addEventListener( 'change', () => {

			classes = tick.checked;
			key.hidden = ! classes;
			save();
			showAll();

		} );
		label.append( tick, 'Street classes' );
		rows.append( label, key );

	}

	const below = panel.querySelector( '.utility-below' );
	below.addEventListener( 'click', () => {

		getSeeBelow?.()?.toggle();
		sayBelow();

	} );
	const sayBelow = () => {

		const on = !! getSeeBelow?.()?.on;
		const text = on ? 'Make the ground solid (I)' : 'See through the ground (I)';
		if ( below.textContent !== text ) below.textContent = text;

	};
	const setOpen = value => {

		open = value;
		panel.hidden = ! open;
		button.setAttribute( 'aria-pressed', String( open ) );
		save();
		showAll();
		if ( ! open ) mark( null );
		sayBelow();

	};
	button.addEventListener( 'click', () => setOpen( ! open ) );
	panel.querySelector( '.close' ).addEventListener( 'click', () => setOpen( false ) );

	function save() {

		try {

			localStorage.setItem( KEY, JSON.stringify( { open, shown, classes } ) );

		} catch {

			// No storage: as it starts, next time.

		}

	}

	// ---------- what's under a click ----------

	const raycaster = new Raycaster();
	const ndc = new Vector2();
	const lit = new LineSegments( new BufferGeometry(), new LineBasicMaterial( { color: 0xffffff, depthTest: false, transparent: true, name: 'utility picked' } ) );
	lit.renderOrder = 12;
	lit.frustumCulled = false;
	lit.raycast = () => {};
	scene.add( lit );
	let picked = null;

	// The utility under a place on screen: { item, mesh, first, last } (its triangles), or null.
	let groundAt = null; // where the last click met the ground
	function under( clientX, clientY ) {

		groundAt = null;
		const box = canvas.getBoundingClientRect();
		ndc.set( ( clientX - box.left ) / box.width * 2 - 1, 1 - ( clientY - box.top ) / box.height * 2 );
		setFromView( raycaster, ndc, camera );
		const meshes = [ ...near.values() ].flatMap( tile => tile ? tile.meshes.filter( mesh => mesh.visible ) : [] );
		const ground = raycaster.intersectObjects( [ ...getGround() ], true ).find( hit => hit.object.isMesh && ! hit.object.userData.standing );
		const direct = raycaster.intersectObjects( meshes, false )[ 0 ];
		// A pipe itself: in a pit, or through the ground while that's see-through.
		if ( direct && ( getSeeBelow?.()?.on || ! ground || direct.distance < ground.distance ) ) return hitsUtility( direct.object, direct.faceIndex );
		if ( ! ground ) return null;
		groundAt = ground.point;
		// Else the main whose paint is nearest where the click met the ground: the pipe under it.
		const most = Math.max( 0.35, worldPerPixel( camera, ground.point, box.height ) * NEAR );
		let best = null;
		for ( const mesh of meshes ) {

			const hit = nearestRun( mesh, ground.point, most );
			if ( hit && ( ! best || hit.away < best.away ) ) best = hit;

		}

		return best;

	}

	// The run of a mesh's pipes passing nearest a point, seen from above, within `most`.
	const corner = new Vector3();
	function nearestRun( mesh, point, most ) {

		const { items, starts } = mesh.userData;
		const { position } = mesh.geometry.attributes;
		const { array } = mesh.geometry.index;
		mesh.worldToLocal( corner.copy( point ) );
		const { x, z } = corner;
		let best = null;
		items.forEach( ( item, k ) => {

			if ( item.manhole ) return;
			const first = starts[ k ] * 3, last = ( starts[ k + 1 ] ?? array.length / 3 ) * 3;
			// Each length of pipe is 8 sides of 2 triangles: its first corner and the same a ring on.
			for ( let t = first; t < last; t += 48 ) {

				const a = array[ t ], b = array[ t + 4 ];
				const ax = position.getX( a ), az = position.getZ( a ), dx = position.getX( b ) - ax, dz = position.getZ( b ) - az;
				const l2 = dx * dx + dz * dz;
				const s = l2 ? Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( z - az ) * dz ) / l2 ) ) : 0;
				const away = Math.hypot( ax + dx * s - x, az + dz * s - z );
				if ( away < ( best?.away ?? most ) ) best = { mesh, item, first: first / 3, last: last / 3, away };

			}

		} );
		return best;

	}

	// The mains passing within `most` m of a place on the ground, one of each kind, for the ground's card
	// (ground-layers/): [ { text, at (m down), assumed, away, colour } ].
	function passing( point, most ) {

		const x = tiles.site.x - point.x, y = tiles.site.y + point.z, found = [];
		for ( const key of new Set( [ [ 0, 0 ], [ most, 0 ], [ - most, 0 ], [ 0, most ], [ 0, - most ] ].map( ( [ a, b ] ) => tileOf( x + a, y + b ).join( '_' ) ) ) ) for ( const mesh of near.get( key )?.meshes ?? [] ) {

			const hit = nearestRun( mesh, point, most );
			if ( ! hit ) continue;
			const { item } = hit, deep = item.deep?.filter( d => d > 0 ) ?? [], told = deep.length > 0;
			found.push( { text: `${ describe( item ).title }, ${ item.mm ?? item.assumedMm } mm`, at: told ? deep.reduce( ( a, b ) => a + b ) / deep.length : item.cover ?? 1, assumed: ! told, away: hit.away, colour: SYSTEMS[ item.system ]?.colour ?? 0xffffff } );

		}

		return found.sort( ( a, b ) => a.away - b.away ).filter( ( a, k, all ) => all.findIndex( b => b.text === a.text ) === k );

	}

	// Lit up, with what it is beside it.
	function mark( hit ) {

		picked = hit;
		lit.visible = !! hit;
		if ( ! hit ) {

			info.replaceChildren( Object.assign( document.createElement( 'p' ), { className: 'note', textContent: HINT } ) );
			return;

		}

		const { mesh, first, last } = hit;
		const { position } = mesh.geometry.attributes;
		const { array } = mesh.geometry.index;
		const ends = [];
		const put = k => ends.push( ...corner.fromBufferAttribute( position, k ).applyMatrix4( mesh.matrixWorld ).toArray() );
		for ( let t = first * 3; t < last * 3; t += hit.item.manhole ? 3 : 12 ) {

			put( array[ t ] );
			put( array[ t + ( hit.item.manhole ? 1 : 4 ) ] );

		}

		lit.geometry.dispose();
		lit.geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( ends ), 3 ) );
		tell( describe( hit.item, tiles.level ) );

	}

	// What's in the panel: { title, rows, builds?, notes?, source?, rules? }.
	const unfolded = new Set(); // the kinds of rule left open, from street to street
	function tell( lines ) {

		const list = document.createElement( 'dl' );
		for ( const [ what, value, assumed ] of lines.rows ) {

			const dd = Object.assign( document.createElement( 'dd' ), { textContent: value } );
			if ( assumed ) dd.append( Object.assign( document.createElement( 'em' ), { textContent: ' assumed' } ) );
			list.append( Object.assign( document.createElement( 'dt' ), { textContent: what } ), dd );

		}

		info.replaceChildren( Object.assign( document.createElement( 'h3' ), { textContent: lines.title } ), list );
		for ( const { what, layers } of lines.builds ?? [] ) {

			info.append( Object.assign( document.createElement( 'h4' ), { textContent: what } ) );
			const table = Object.assign( document.createElement( 'ol' ), { className: 'layers' } );
			for ( const [ kind, mm, name ] of layers ) {

				const row = Object.assign( document.createElement( 'li' ), { className: kind } );
				row.style.setProperty( '--mm', mm );
				row.append( Object.assign( document.createElement( 'b' ), { textContent: isImperial() ? `${ ( mm / 25.4 ).toFixed( 1 ) }″` : `${ mm } mm` } ), ` ${ name }` );
				table.append( row );

			}

			info.append( table );

		}

		for ( const text of lines.notes ?? [] ) info.append( Object.assign( document.createElement( 'p' ), { className: 'note', textContent: text } ) );
		if ( lines.source ) {

			const from = Object.assign( document.createElement( 'p' ), { className: 'note' } );
			from.append( Object.assign( document.createElement( 'a' ), { href: lines.source.url, target: '_blank', rel: 'noopener', textContent: lines.source.title } ), `, ${ lines.source.at }` );
			info.append( from );

		}

		// The rules, a fold for each kind, each with a link to the clause it's from.
		if ( lines.rules ) info.append( Object.assign( document.createElement( 'h4' ), { textContent: 'Rules for a street like this' } ) );
		for ( const { title, rules } of lines.rules ?? [] ) {

			const fold = Object.assign( document.createElement( 'details' ), { className: 'rules', open: unfolded.has( title ) } );
			fold.addEventListener( 'toggle', () => fold.open ? unfolded.add( title ) : unfolded.delete( title ) );
			const all = document.createElement( 'ul' );
			for ( const [ text, from ] of rules ) {

				const rule = Object.assign( document.createElement( 'li' ), { textContent: text } );
				if ( from ) rule.append( ' ', Object.assign( document.createElement( 'a' ), { href: from[ 1 ], target: '_blank', rel: 'noopener', textContent: from[ 0 ] } ) );
				all.append( rule );

			}

			fold.append( Object.assign( document.createElement( 'summary' ), { textContent: title } ), all );
			info.append( fold );

		}

		if ( lines.rules ) info.append( Object.assign( document.createElement( 'p' ), { className: 'note', textContent: 'Shortened from the city\'s 2026 documents. They, and the signs on the street, are the rule: check them before you rely on one.' } ) );

	}

	// The street under a click that's on no pipe: told, its centre line lit.
	let asked = 0;
	async function markRoad( point ) {

		const ask = ++ asked;
		const x = tiles.site.x - point.x, y = tiles.site.y + point.z;
		const index = await getRoads().catch( () => null );
		if ( ask !== asked || ! open ) return;
		const found = index?.near( x, y, 12 );
		if ( ! found ) return;
		showRoad( found.road );

	}

	const down = new Vector3( 0, - 1, 0 );
	function levelUnder( x, z ) {

		raycaster.set( corner.set( x, 3000, z ), down );
		const hit = raycaster.intersectObjects( [ ...getGround() ], true ).find( hit => hit.object.isMesh && ! hit.object.userData.standing );
		return hit ? hit.point.y : 0;

	}

	function showRoad( road ) {

		picked = { road };
		const ends = [];
		const { line } = road;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			// Along the ground, a few metres at a time.
			const n = Math.max( 1, Math.ceil( Math.hypot( line[ k + 2 ] - line[ k ], line[ k + 3 ] - line[ k + 1 ] ) / 8 ) );
			const at = s => {

				const x = tiles.site.x - ( line[ k ] + ( line[ k + 2 ] - line[ k ] ) * s / n ), z = line[ k + 1 ] + ( line[ k + 3 ] - line[ k + 1 ] ) * s / n - tiles.site.y;
				return [ x, levelUnder( x, z ) + 0.15, z ];

			};
			for ( let s = 0; s < n; s ++ ) ends.push( ...at( s ), ...at( s + 1 ) );

		}

		lit.visible = true;
		lit.geometry.dispose();
		lit.geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( ends ), 3 ) );
		tell( describeRoad( road, pavement?.out( road ) ) );

	}

	let press = null;
	canvas.addEventListener( 'pointerdown', e => {

		press = e.button === 0 ? { x: e.clientX, y: e.clientY, busy: controls.locked || isBusy() } : null;

	}, true );
	canvas.addEventListener( 'pointerup', e => {

		const from = press;
		press = null;
		if ( ! open || ! from || from.busy || isBusy() || Math.hypot( e.clientX - from.x, e.clientY - from.y ) > CLICK ) return;
		const hit = under( e.clientX, e.clientY );
		mark( hit );
		asked ++;
		if ( ! hit && groundAt ) markRoad( groundAt );

	}, true );
	onUnits( () => picked?.road ? showRoad( picked.road ) : mark( picked ) );

	onUpdate( dt => {

		wait -= dt;
		if ( wait > 0 ) return;
		wait = LOOK;
		look();
		if ( open ) sayBelow();
		if ( open && classes ) for ( const [ key, tile ] of near ) if ( tile && tile.classes === undefined ) paintClasses( key, tile );

	} );
	setOpen( open );

	return {

		group,
		get open() {

			return open;

		},
		setOpen,
		under,
		passing,
		pick: hit => mark( hit ),
		pavement,
		getRoads,
		showRoad,
		get picked() {

			return picked?.item ?? picked?.road ?? null;

		},
		get loaded() {

			return [ ...near.values() ].filter( Boolean ).length;

		},

	};

}

// What a main or a manhole is: { title, rows: [ [ what, value, assumed? ] ] }. level: the scene's level
// 0 above the sea.
export function describe( item, level = null ) {

	const long = m => isImperial() ? feetInches( m, 1 ) : formatLength( m, 1 );
	const rows = [];
	if ( item.manhole ) {

		if ( item.el !== null ) rows.push( [ 'Cover level', `${ item.el.toFixed( 2 ) } m (as published)` ] );
		rows.push( [ 'Depth', long( item.deep ), ! item.told ], [ 'From', CITIES[ item.by ] ] );
		return { title: item.manhole, rows };

	}

	const kind = SYSTEMS[ item.system ];
	const title = item.name || ( item.service ? SERVICES[ item.service ].one : item.duct ? 'Abandoned duct' : item.sewer ? 'Abandoned sewer' : kind.one );
	if ( item.system === 'tunnel' ) return { title, rows: [ [ 'Kind', item.tunnel === 'rail' ? 'rail tunnel' : `${ item.tunnel } tunnel` ], [ 'Depth to its top', long( item.cover ), true ] ] };
	if ( /[a-z] |^Siphon$/.test( item.type ?? '' ) && item.type !== kind.one ) rows.push( [ 'Kind', item.type.toLowerCase() ] );
	else if ( item.system === 'trunk' && item.type === 'Forced' ) rows.push( [ 'Kind', 'force main' ] );
	if ( item.also ) rows.push( [ 'Size', `${ item.mm } × ${ item.also } mm, ${ item.shape }` ], [ 'Wider side', 'across', true ] );
	else if ( item.mm ) rows.push( [ 'Size', `${ item.mm } mm${ item.shape ? `, ${ item.shape }: its other side isn't published` : '' }` ] );
	else rows.push( [ 'Size', `${ item.assumedMm } mm`, true ] );
	if ( item.mat ) rows.push( [ item.system === 'duct' ? 'Wires' : 'Material', MATERIALS[ item.mat ] ?? String( item.mat ) ] );
	if ( item.year ) rows.push( [ 'Laid', String( item.year ) ] );
	if ( item.voltage ) rows.push( [ 'Voltage', `${ Number( item.voltage ) / 1000 || item.voltage } kV` ] );
	if ( item.substance ) rows.push( [ 'Carries', item.substance ] );
	if ( item.owner ) rows.push( [ 'Owner', item.owner === 'Private' ? 'private' : item.owner ] );
	if ( typeof item.by === 'string' && item.by ) rows.push( [ 'Operator', item.by ] );
	if ( item.up !== undefined ) {

		rows.push( [ 'Invert', `${ item.up.toFixed( 2 ) } m to ${ item.down.toFixed( 2 ) } m (as published)` ] );
		// ( A culvert's open end, or an outfall's, can stand clear of the ground drawn there.)
		const [ up, down ] = item.deep.map( d => d === null || d < 0 ? null : d );
		if ( up !== null || down !== null ) rows.push( [ 'Ground to invert', up === null ? `${ long( down ) } at the lower end` : down === null ? `${ long( up ) } at the upper end` : `${ long( up ) } to ${ long( down ) }` ] );

	} else rows.push( [ 'Cover over it', long( item.cover ), true ] );
	if ( item.system === 'water' && WATER_COVER[ item.by ] ) rows.push( [ 'New mains need', `${ long( WATER_COVER[ item.by ][ 0 ] ) } of cover (${ WATER_COVER[ item.by ][ 1 ] })` ] );
	rows.push( [ 'Length', long( item.long ) ] );
	if ( CITIES[ item.by ] ) rows.push( [ 'From', CITIES[ item.by ] ] );
	return { title, rows };

}

// What a street is, and what its city's standards ask such a one to be built of: { title, rows, builds,
// notes, source, rules }. out: what's been dug out of its pavement on this site (pavement.js).
export function describeRoad( road, out = null ) {

	const long = m => isImperial() ? feetInches( m, 1 ) : formatLength( m, 1 );
	const spec = specOf( road.city, road.key );
	const rows = [ [ 'Class', road.class ], [ 'City', road.cityName ] ];
	const rules = rulesOf( road ), speed = speedOf( road );
	if ( speed || rules ) rows.push( [ 'Speed limit', speed ? `${ speed.kmh } km/h` : 'not published' ] );
	if ( road.truck ) rows.push( [ 'Truck route', [ '', 'yes', 'restricted', 'yes, dangerous goods too', 'no heavy trucks' ][ road.truck ] ] );
	if ( road.disaster ) rows.push( [ 'Disaster response', road.disaster === 1 ? 'primary route' : 'secondary route' ] );
	if ( road.major ) rows.push( [ 'Major Road Network', 'yes' ] );
	if ( road.gravel ) rows.push( [ 'Surface', 'gravel' ] );
	if ( road.lanes ) rows.push( [ 'Lanes', String( road.lanes ) ] );
	if ( road.width ) rows.push( [ 'Paved width', long( road.width ) ] );
	if ( road.allowance || rules ) rows.push( [ 'Road allowance', road.allowance ? long( road.allowance ) : 'not published' ] );
	if ( road.year ) rows.push( [ 'Built', String( road.year ) ] );
	if ( road.pci ) rows.push( [ 'Pavement in 2023', CONDITION[ road.pci ] ] );
	if ( road.score !== null && road.score !== undefined ) rows.push( [ 'Pavement quality', `${ road.score } of 100 (${ road.scored })` ] );
	if ( spec?.traffic && ! spec.instead ) rows.push( [ 'Meant for', spec.traffic ] );
	if ( spec?.width && ! spec.instead ) rows.push( [ 'New ones are', spec.width ] );
	const made = { title: road.name || road.class, rows, builds: [], notes: [], rules };
	if ( ! spec ) {

		made.notes.push( 'No published standard for what a street of this class is built of.' );
		return made;

	}

	const total = layers => isImperial() ? `${ ( thickness( layers ) / 25.4 ).toFixed( 0 ) }″` : `${ thickness( layers ) } mm`;
	if ( spec.instead ) made.notes.push( `${ spec.instead }'s own pavement standard isn't in here yet. This is its neighbour's for the same kind of street, assumed in its place.` );
	made.builds.push( { what: `${ spec.instead ? 'Assumed' : 'Least for a new one' }${ spec.sub ? `, ${ spec.sub }` : '' } (${ total( spec.layers ) })`, layers: spec.layers } );
	for ( const [ what, layers ] of spec.others ?? [] ) made.builds.push( { what: `If ${ what } (${ total( layers ) })`, layers } );
	if ( out?.area > 0.5 ) made.notes.push( `Dug out of it on this site, at the first thickness above: about ${ out.area.toFixed( 0 ) } m² of pavement, ${ out.asphalt.toFixed( 1 ) } m³ of asphalt, ${ out.base.toFixed( 1 ) } m³ of base and ${ out.subbase.toFixed( 1 ) } m³ of subbase.` );
	made.notes.push( 'What the standard asks of new work, not what\'s there: an older street can be thicker, thinner or on concrete. Core it to know.' );
	made.source = spec.document;
	return made;

}

function read() {

	try {

		return JSON.parse( localStorage.getItem( KEY ) ) ?? {};

	} catch {

		return {};

	}

}
