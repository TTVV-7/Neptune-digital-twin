import { dxfOf, layerName, planLayerOf, PLAN_LAYERS } from './dxf-export.js';
import { isImperial } from './units.js';

// The library footer's Export DXF: the plan (what's placed and shown, as the snaps see it: outlines,
// pits' tops and floors, paths, circles, markups' lines) as an AutoCAD DXF, each kind on its own
// layer with its name as text. In metres, or feet where the person works in feet and inches.
// at( east, north ): where a site point goes in the drawing ([ x, y ] in metres), the site's own
// east and north unless a survey grid is set (survey.js).

const UNDERLAYS = new Set( [ 'cad-underlay', 'image-underlay' ] );
const FOOT = 0.3048;

export function planDrawing( shapes, { at = ( e, n ) => [ e, n ], feet = false } = {} ) {

	const scale = feet ? 1 / FOOT : 1;
	const xy = ( [ e, n ] ) => at( e, n ).map( v => v * scale );
	const polylines = [];
	const circles = [];
	const texts = [];
	const named = new Set();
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

		if ( UNDERLAYS.has( p.ref?.kind ) || p.points.length < 2 ) continue;
		polylines.push( { layer: layerOf( p.ref, p.name ), points: p.points.map( xy ), closed: !! p.closed } );
		const middle = p.points.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / p.points.length, m[ 1 ] + q[ 1 ] / p.points.length ], [ 0, 0 ] );
		if ( ! / floor$/.test( p.name ?? '' ) ) label( p.ref, p.name, middle );

	}

	for ( const c of shapes.circles ) {

		if ( UNDERLAYS.has( c.ref?.kind ) || ! ( c.radius > 0 ) ) continue;
		circles.push( { layer: layerOf( c.ref, c.name ), centre: xy( c.centre ), radius: c.radius * scale } );
		label( c.ref, c.name, c.centre );

	}

	const layers = Object.values( PLAN_LAYERS ).map( l => ( { name: layerName( l.name ), colour: l.colour } ) );
	return { drawing: { polylines, circles, texts }, layers, units: feet ? 'ft' : 'm' };

}

export function setUpPlanExport( { button, snaps, getProjectName = () => null, site = null, toast = null, getGrid = () => null } ) {

	function exportNow() {

		const grid = getGrid();
		const { drawing, layers, units } = planDrawing( snaps.shapes(), { at: grid?.at ?? undefined, feet: isImperial() } );
		return { text: dxfOf( drawing, { layers, units } ), counts: { polylines: drawing.polylines.length, circles: drawing.circles.length, texts: drawing.texts.length }, units, grid: grid?.name ?? null };

	}

	function download() {

		const out = exportNow();
		if ( ! out.counts.polylines && ! out.counts.circles ) {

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
		toast?.( `Saved ${ name }: ${ out.counts.polylines } outlines, ${ out.counts.circles } circles, in ${ out.units === 'ft' ? 'feet' : 'metres' }${ out.grid ? ` on ${ out.grid }` : ' from the site point' }` );
		return out;

	}

	button?.addEventListener( 'click', () => download() );
	return { exportNow, download };

}
