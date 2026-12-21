import { dxfOf, layerName, planLayerOf, PLAN_LAYERS } from './dxf-export.js';
import { isImperial } from './units.js';

// The library footer's Export DXF: the plan (what's placed and shown, as the snaps see it: outlines,
// pits' tops and floors, paths, circles, markups' lines) as an AutoCAD DXF, each kind on its own
// layer with its name as text. In metres, or feet where the person works in feet and inches.
// at( east, north ): where a site point goes in the drawing ([ x, y ] in metres), the site's own
// east and north unless a survey grid is set (survey.js).

const UNDERLAYS = new Set( [ 'cad-underlay', 'image-underlay' ] );
const FOOT = 0.3048;
// A CAD underlay traced from a scan (trace-tool.js) has no file of its own to go back to: its lines
// (as shown: a layer switched off isn't) come out with the plan, on its own layers, in these
// colours (ACI) by its layers' names, arcs as arcs.
const TRACED_COLOURS = { 'traced heavy lines': 2, 'traced lines': 4, 'traced arcs and circles': 6, 'traced lettering': 8 };
const traced = ref => ref?.kind === 'cad-underlay' && !! ref.params?.traced;
const tracedLayer = name => `TRACED-${ String( name ?? '' ).split( ' · ' ).pop().replace( /^traced\s+/i, '' ) }`;
const tracedColour = name => TRACED_COLOURS[ String( name ?? '' ).split( ' · ' ).pop().toLowerCase() ] ?? 4;

export function planDrawing( shapes, { at = ( e, n ) => [ e, n ], feet = false } = {} ) {

	const scale = feet ? 1 / FOOT : 1;
	const xy = ( [ e, n ] ) => at( e, n ).map( v => v * scale );
	const polylines = [];
	const circles = [];
	const arcs = [];
	const texts = [];
	const named = new Set();
	const tracedLayers = new Map();
	const layerOf = ( ref, name ) => planLayerOf( ref?.kind ?? null, { floor: / floor$/.test( name ?? '' ) } ).name;
	const label = ( ref, name, centre ) => {

		if ( ! ref || named.has( ref ) || ! name || ref.kind === 'markup' ) return;
		named.add( ref );
		texts.push( { layer: PLAN_LAYERS.text.name, at: xy( centre ), text: name, height: 0.25 * scale } );

	};

	for ( const f of shapes.footprints ) {

		if ( UNDERLAYS.has( f.ref?.kind ) ) continue;
		polylines.push( { layer: layerOf( f.ref, f.name ), points: f.corners.map( xy ), closed: true } );
		if ( f.centre ) label( f.ref, f.name, f.centre );

	}

	for ( const p of shapes.polylines ) {

		if ( traced( p.ref ) && p.points.length >= 2 ) {

			// A circle is drawn as a ring of points too: it's exported as the circle it is (below).
			if ( p.closed && p.smooth?.length === p.points.length ) continue;
			const layer = tracedLayer( p.name );
			tracedLayers.set( layerName( layer ), tracedColour( p.name ) );
			const arc = p.smooth?.length === p.points.length - 2 && ! p.closed ? arcOf( p.points.map( xy ) ) : null;
			if ( arc ) arcs.push( { layer, ...arc } );
			else polylines.push( { layer, points: p.points.map( xy ), closed: !! p.closed } );
			continue;

		}

		if ( UNDERLAYS.has( p.ref?.kind ) || p.points.length < 2 ) continue;
		polylines.push( { layer: layerOf( p.ref, p.name ), points: p.points.map( xy ), closed: !! p.closed } );
		const middle = p.points.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / p.points.length, m[ 1 ] + q[ 1 ] / p.points.length ], [ 0, 0 ] );
		if ( ! / floor$/.test( p.name ?? '' ) ) label( p.ref, p.name, middle );

	}

	for ( const c of shapes.circles ) {

		if ( traced( c.ref ) && c.radius > 0 ) {

			const layer = tracedLayer( c.name );
			tracedLayers.set( layerName( layer ), tracedColour( c.name ) );
			circles.push( { layer, centre: xy( c.centre ), radius: c.radius * scale } );
			continue;

		}

		if ( UNDERLAYS.has( c.ref?.kind ) || ! ( c.radius > 0 ) ) continue;
		circles.push( { layer: layerOf( c.ref, c.name ), centre: xy( c.centre ), radius: c.radius * scale } );
		label( c.ref, c.name, c.centre );

	}

	const layers = [ ...Object.values( PLAN_LAYERS ).map( l => ( { name: layerName( l.name ), colour: l.colour } ) ), ...[ ...tracedLayers ].map( ( [ name, colour ] ) => ( { name, colour } ) ) ];
	return { drawing: { polylines, circles, arcs, texts }, layers, units: feet ? 'ft' : 'm' };

}

// Points along a circle (an arc traced, as points) as a DXF arc: { centre, radius, start, end }
// (degrees anticlockwise from east, start to end), or null if they aren't round.
export function arcOf( points ) {

	if ( points.length < 3 ) return null;
	const A = points[ 0 ], B = points.at( - 1 ), M = points[ Math.floor( points.length / 2 ) ];
	const d = 2 * ( A[ 0 ] * ( M[ 1 ] - B[ 1 ] ) + M[ 0 ] * ( B[ 1 ] - A[ 1 ] ) + B[ 0 ] * ( A[ 1 ] - M[ 1 ] ) );
	if ( Math.abs( d ) < 1e-12 ) return null;
	const sq = p => p[ 0 ] * p[ 0 ] + p[ 1 ] * p[ 1 ];
	const cx = ( sq( A ) * ( M[ 1 ] - B[ 1 ] ) + sq( M ) * ( B[ 1 ] - A[ 1 ] ) + sq( B ) * ( A[ 1 ] - M[ 1 ] ) ) / d;
	const cy = ( sq( A ) * ( B[ 0 ] - M[ 0 ] ) + sq( M ) * ( A[ 0 ] - B[ 0 ] ) + sq( B ) * ( M[ 0 ] - A[ 0 ] ) ) / d;
	const radius = Math.hypot( A[ 0 ] - cx, A[ 1 ] - cy );
	if ( points.some( p => Math.abs( Math.hypot( p[ 0 ] - cx, p[ 1 ] - cy ) - radius ) > Math.max( radius / 100, 0.005 ) ) ) return null;
	const angle = p => ( Math.atan2( p[ 1 ] - cy, p[ 0 ] - cx ) * 180 / Math.PI + 360 ) % 360;
	// Which way round it goes: anticlockwise if A, M, B turn left.
	const left = ( M[ 0 ] - A[ 0 ] ) * ( B[ 1 ] - A[ 1 ] ) - ( M[ 1 ] - A[ 1 ] ) * ( B[ 0 ] - A[ 0 ] ) > 0;
	return left ? { centre: [ cx, cy ], radius, start: angle( A ), end: angle( B ) } : { centre: [ cx, cy ], radius, start: angle( B ), end: angle( A ) };

}

export function setUpPlanExport( { button, snaps, getProjectName = () => null, site = null, toast = null, getGrid = () => null } ) {

	function exportNow() {

		const grid = getGrid();
		const { drawing, layers, units } = planDrawing( snaps.shapes(), { at: grid?.at ?? undefined, feet: isImperial() } );
		return { text: dxfOf( drawing, { layers, units } ), counts: { polylines: drawing.polylines.length, circles: drawing.circles.length, arcs: drawing.arcs.length, texts: drawing.texts.length }, units, grid: grid?.name ?? null };

	}

	function download() {

		const out = exportNow();
		if ( ! out.counts.polylines && ! out.counts.circles && ! out.counts.arcs ) {

			toast?.( 'Nothing to export to DXF: nothing placed is shown' );
			return out;

		}

		const stem = String( getProjectName() || site?.name || 'site plan' ).trim().replace( /[^\w .-]+/g, '' ).replace( /\s+/g, '-' ).slice( 0, 60 ) || 'site-plan';
		const name = `${ stem }-plan.dxf`;
		const url = URL.createObjectURL( new Blob( [ out.text ], { type: 'application/dxf' } ) );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = name;
		link.click();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );
		toast?.( `Saved ${ name }: ${ out.counts.polylines } outlines, ${ out.counts.circles } circles${ out.counts.arcs ? `, ${ out.counts.arcs } arcs` : '' }, in ${ out.units === 'ft' ? 'feet' : 'metres' }${ out.grid ? ` on ${ out.grid }` : ' from the site point' }` );
		return out;

	}

	button?.addEventListener( 'click', () => download() );
	return { exportNow, download };

}
