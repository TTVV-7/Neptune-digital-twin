import { BufferGeometry, Line, LineBasicMaterial, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { enuToLocal, localToEnu } from './geo.js';
import { setFromView } from './view-ray.js';
import { SOLID } from './solid-design.js';
import { formatLength, parseLength } from './units.js';

// Sketch on a face (the Precise menu, one item selected): click a flat face of it, level or
// upright, then click (snapped) or type round an outline on that face's plane, and push it out of
// the face or into it by a typed distance: a new solid, joined to the item or cut from it when the
// item is a solid (solids.js addTo). In an elevation the sketch is on the view's plane through the
// item, without a face to click.
//
// { start( entry ), stop(), get active() }

const DEG = 180 / Math.PI;
const line = new LineBasicMaterial( { color: 0xffe14a, depthTest: false, transparent: true } );

export function setUpSketchTool( { scene, camera, canvas, models, sidebar, snaps, solids, transform, getPlanView = () => null, toast = () => {} } ) {

	// { entry, step: 'face' | 'outline' | 'distance', plane: { o: { east, north, up }, normal: [ e, n, up ],
	//   level, heading }, points: [ [ x, y ] ], cursor: [ x, y ] }
	let active = null;
	const raycaster = new Raycaster();
	const ndc = new Vector2();
	const preview = new Line( new BufferGeometry(), line );
	preview.renderOrder = 1003;
	preview.frustumCulled = false;
	preview.raycast = () => {};

	const card = document.createElement( 'section' );
	card.className = 'sketch-card';
	card.hidden = true;
	card.innerHTML = `
		<header><span class="title">Sketch on a face</span><button type="button" class="close" title="Stop (Esc)" aria-label="Close">×</button></header>
		<p class="hint"></p>
		<form class="typed-form"><input class="point" type="text" autocomplete="off" spellcheck="false"><button type="submit">OK</button></form>
		<div class="row"><button type="button" class="close-outline">Close the outline</button></div>`;
	document.body.append( card );
	const $ = s => card.querySelector( s );
	const input = $( '.point' );
	$( '.close' ).addEventListener( 'click', () => stop() );
	$( '.close-outline' ).addEventListener( 'click', () => closeOutline() );
	$( '.typed-form' ).addEventListener( 'submit', e => {

		e.preventDefault();
		typed( input.value );

	} );
	card.addEventListener( 'keydown', e => {

		e.stopPropagation();
		if ( e.key === 'Escape' ) stop();

	} );

	function say() {

		if ( ! active ) return;
		const { step, points, plane } = active;
		const where = plane ? ( plane.level ? 'the level face' : `the face looking ${ compass( plane.heading ) }` ) : '';
		$( '.hint' ).textContent = step === 'face'
			? `Click a flat face of ${ active.entry.state.name } (its top, a side): the sketch goes on it.`
			: step === 'outline'
				? `On ${ where }: click round the outline (snapped), or type the next point: a length along the pointer, or "x, y" from the last point${ points.length ? ` (${ points.length } so far)` : '' }. Click the first point or Close the outline to end.`
				: `Push it out of ${ where } by a distance, or into it with a minus ("-0.3")${ active.entry.kind === SOLID ? ': joined to it, or cut out of it' : '' }.`;
		input.placeholder = step === 'distance' ? 'distance, e.g. 0.5 or -0.3' : step === 'outline' ? ( points.length ? 'length, or x, y' : 'x, y from the face\'s point' ) : '';
		$( '.typed-form' ).hidden = step === 'face';
		$( '.row' ).hidden = step !== 'outline';
		$( '.close-outline' ).disabled = points.length < 3;

	}

	const compass = heading => [ 'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west' ][ Math.round( ( ( heading % 360 ) + 360 ) % 360 / 45 ) % 8 ];

	// --- starting and stopping ------------------------------------------------------------------

	function start( entry ) {

		stop();
		active = { entry, step: 'face', plane: null, points: [], cursor: null };
		card.hidden = false;
		document.body.classList.add( 'transforming' );
		scene.add( preview );
		// In an elevation: on the view's plane through the item, facing the viewer.
		const plan = getPlanView();
		if ( plan?.ortho && ! plan.on ) {

			const toViewer = new Vector3();
			camera.getWorldDirection( toViewer ).negate();
			const n = localToEnu( toViewer );
			const at = localToEnu( entry.pivot.getWorldPosition( new Vector3() ) );
			setPlane( { east: at.east, north: at.north, up: at.up }, [ n.east, n.north, 0 ] );

		}

		say();

	}

	function stop() {

		if ( ! active ) return;
		active = null;
		card.hidden = true;
		input.value = '';
		document.body.classList.remove( 'transforming' );
		scene.remove( preview );
		snaps.clear?.();

	}

	// The plane: a point on it and its normal (east, north, up), level or upright.
	function setPlane( o, normal ) {

		const len = Math.hypot( ...normal );
		const n = normal.map( v => v / len );
		if ( Math.abs( n[ 2 ] ) > 0.999 ) active.plane = { o, normal: [ 0, 0, Math.sign( n[ 2 ] ) ], level: true, heading: 0 };
		else if ( Math.abs( n[ 2 ] ) < 0.02 ) {

			const heading = Math.atan2( n[ 0 ], n[ 1 ] ) * DEG;
			active.plane = { o, normal: [ Math.sin( heading / DEG ), Math.cos( heading / DEG ), 0 ], level: false, heading: Math.round( heading * 1e6 ) / 1e6 };

		} else {

			toast( 'Sketch on a level face (a top) or an upright one (a side): that face slopes' );
			return false;

		}

		active.step = 'outline';
		say();
		input.focus();
		return true;

	}

	// A point (east, north, up) on the plane's own x and y; and back.
	function toPlane( { east, north, up } ) {

		const { o, level, heading } = active.plane;
		if ( level ) return [ east - o.east, north - o.north ];
		const h = heading / DEG;
		return [ ( east - o.east ) * Math.cos( h ) - ( north - o.north ) * Math.sin( h ), up - o.up ];

	}

	function fromPlane( [ x, y ] ) {

		const { o, level, heading } = active.plane;
		if ( level ) return { east: o.east + x, north: o.north + y, up: o.up };
		const h = heading / DEG;
		return { east: o.east + x * Math.cos( h ), north: o.north - x * Math.sin( h ), up: o.up + y };

	}

	// --- picking ----------------------------------------------------------------------------------

	function rayAt( e ) {

		const rect = canvas.getBoundingClientRect();
		ndc.set( ( e.clientX - rect.left ) / rect.width * 2 - 1, - ( e.clientY - rect.top ) / rect.height * 2 + 1 );
		return setFromView( raycaster, ndc, camera );

	}

	function pickFace( e ) {

		const hit = rayAt( e ).intersectObject( active.entry.pivot, true ).find( h => h.object.isMesh && h.face && h.object.visible );
		if ( ! hit ) return toast( `Click a face of ${ active.entry.state.name }` );
		const normal = hit.face.normal.clone().transformDirection( hit.object.matrixWorld );
		// (A face seen from inside, as a see-through cap can be: its normal toward the viewer.)
		if ( normal.dot( raycaster.ray.direction ) > 0 ) normal.negate();
		const n = localToEnu( normal );
		const p = localToEnu( hit.point );
		setPlane( { east: p.east, north: p.north, up: p.up }, [ n.east, n.north, n.up ] );

	}

	// Where the pointer is on the plane, snapped if there's something to snap to: [ x, y ].
	function pointOn( e ) {

		const snapped = snaps.snap( e, { skip: null } );
		if ( snapped ) return { at: toPlane( snapped ), snapped: true };
		const { o, normal } = active.plane;
		const n = enuToLocal( normal[ 0 ], normal[ 1 ], normal[ 2 ], new Vector3() ).sub( enuToLocal( 0, 0, 0, new Vector3() ) ).normalize();
		const plane = new Plane().setFromNormalAndCoplanarPoint( n, enuToLocal( o.east, o.north, o.up, new Vector3() ) );
		const hit = rayAt( e ).ray.intersectPlane( plane, new Vector3() );
		return hit ? { at: toPlane( localToEnu( hit ) ), snapped: false } : null;

	}

	const onCanvas = e => e.target === canvas;
	window.addEventListener( 'pointerdown', e => {

		if ( ! active || ! onCanvas( e ) || e.button !== 0 || active.step === 'distance' ) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		if ( active.step === 'face' ) return pickFace( e );
		const pick = pointOn( e );
		if ( ! pick ) return;
		const first = active.points[ 0 ];
		if ( active.points.length >= 3 && Math.hypot( pick.at[ 0 ] - first[ 0 ], pick.at[ 1 ] - first[ 1 ] ) < 1e-6 ) return closeOutline();
		addPoint( pick.at );

	}, true );
	for ( const type of [ 'pointerup', 'click', 'dblclick' ] ) window.addEventListener( type, e => {

		if ( active && onCanvas( e ) ) {

			e.stopImmediatePropagation();
			if ( type === 'dblclick' && active.step === 'outline' && active.points.length >= 3 ) closeOutline();

		}

	}, true );
	window.addEventListener( 'pointermove', e => {

		if ( ! active || active.step !== 'outline' || ! onCanvas( e ) ) return;
		const pick = pointOn( e );
		if ( ! pick ) return;
		active.cursor = pick.at;
		draw();

	}, true );
	window.addEventListener( 'keydown', e => {

		if ( ! active || e.target.closest?.( '.sketch-card' ) ) return;
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			stop();

		}

		if ( e.key === 'Enter' && active.step === 'outline' && active.points.length >= 3 ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			closeOutline();

		}

	}, true );

	function addPoint( at ) {

		const [ x, y ] = at.map( v => Math.round( v * 1e6 ) / 1e6 );
		const last = active.points[ active.points.length - 1 ];
		if ( last && Math.hypot( x - last[ 0 ], y - last[ 1 ] ) < 1e-6 ) return;
		active.points.push( [ x, y ] );
		input.value = '';
		draw();
		say();

	}

	// Typed: a point ("x, y" from the last, or from the face's point at first), a length along the
	// pointer from the last point, or the distance to push it.
	function typed( text ) {

		if ( ! active ) return;
		const t = String( text ).trim();
		if ( active.step === 'distance' ) {

			const d = parseLength( t );
			if ( ! Number.isFinite( d ) || Math.abs( d ) < 0.001 ) return toast( 'A distance: 0.5 out of the face, -0.3 into it' );
			return make( d );

		}

		if ( active.step !== 'outline' ) return;
		const last = active.points[ active.points.length - 1 ] ?? [ 0, 0 ];
		const pair = t.split( ',' );
		if ( pair.length === 2 ) {

			const [ dx, dy ] = pair.map( s => parseLength( s.trim() ) );
			if ( ! Number.isFinite( dx ) || ! Number.isFinite( dy ) ) return toast( 'A point is "x, y" from the last one' );
			return addPoint( [ last[ 0 ] + dx, last[ 1 ] + dy ] );

		}

		const length = parseLength( t );
		const cursor = active.cursor;
		if ( ! Number.isFinite( length ) || ! active.points.length || ! cursor ) return toast( active.points.length ? 'A length along the pointer, or "x, y" from the last point' : 'The first point: click it, or type "x, y" from the face\'s point' );
		const dir = [ cursor[ 0 ] - last[ 0 ], cursor[ 1 ] - last[ 1 ] ];
		const len = Math.hypot( ...dir );
		if ( len < 1e-9 ) return toast( 'Point the way first' );
		addPoint( [ last[ 0 ] + dir[ 0 ] / len * length, last[ 1 ] + dir[ 1 ] / len * length ] );

	}

	function closeOutline() {

		if ( ! active || active.points.length < 3 ) return;
		active.step = 'distance';
		active.cursor = null;
		draw();
		say();
		input.value = '';
		input.focus();

	}

	function draw() {

		const pts = [ ...active.points, ...active.step === 'outline' && active.cursor ? [ active.cursor ] : [] ];
		if ( active.step === 'distance' && pts.length ) pts.push( pts[ 0 ] );
		const local = pts.map( p => {

			const { east, north, up } = fromPlane( p );
			return enuToLocal( east, north, up, new Vector3() );

		} );
		preview.geometry.dispose();
		preview.geometry = new BufferGeometry().setFromPoints( local );
		const last = active.points[ active.points.length - 1 ];
		if ( active.step === 'outline' && last && active.cursor ) input.placeholder = `${ formatLength( Math.hypot( active.cursor[ 0 ] - last[ 0 ], active.cursor[ 1 ] - last[ 1 ] ) ) } (type a length, or x, y)`;

	}

	// --- making it ------------------------------------------------------------------------------

	async function make( d ) {

		const { entry, plane, points } = active;
		const { o, level, normal, heading } = plane;
		let config;
		if ( level ) {

			// Up (or down, on an underside) from the face: its bottom the lower of the two.
			const top = o.up + normal[ 2 ] * d;
			config = { kind: SOLID, name: 'Sketch', params: { shape: 'extrude', plane: 'plan', profile: points, height: Math.abs( d ) }, east: o.east, north: o.north, up: Math.min( o.up, top ), heading: 0 };

		} else {

			// Stood on the face, pushed through by d about its middle: its middle d / 2 out.
			config = { kind: SOLID, name: 'Sketch', params: { shape: 'extrude', plane: 'elevation', profile: points, height: Math.abs( d ) }, east: o.east + normal[ 0 ] * d / 2, north: o.north + normal[ 1 ] * d / 2, up: o.up, heading };

		}

		stop();
		try {

			if ( entry.kind === SOLID ) {

				const [ out ] = await solids.addTo( entry, config, d > 0 ? 'union' : 'subtract' );
				toast( `${ d > 0 ? 'Pulled out of' : 'Pushed into' } ${ entry.state.name } by ${ formatLength( Math.abs( d ) ) }: ${ out.state.name }` );

			} else {

				await sidebar.placeConfigs( [ config ], 'sketch' );
				toast( `A solid sketched on ${ entry.state.name }, ${ formatLength( Math.abs( d ) ) } ${ d > 0 ? 'out of' : 'into' } it` );

			}

		} catch ( error ) {

			toast( error.message );

		}

	}

	transform?.addMenuItem?.( {
		op: 'sketch',
		name: 'Sketch on a face',
		title: 'Click a flat face of it, draw an outline on it (snapped, typed), push it out or in: a solid, joined to it or cut from it',
		shown: entries => entries.length === 1,
		run: ( [ entry ] ) => entry && start( entry ),
	} );

	return {
		start,
		stop,
		typed,
		get active() {

			return active ? { step: active.step, points: active.points.map( p => [ ...p ] ), plane: active.plane && { ...active.plane } } : null;

		},
	};

}
