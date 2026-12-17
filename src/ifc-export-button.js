import { fileStem, ifcOf, ifcSummary } from './ifc-export.js';

// The library footer's Export IFC: what's placed (and shown) written as an IFC file by
// ifc-export.js, each pour from its design as the editor draws it (concrete.js designOf, its ground
// included), levels as EL with the project's datum, and saved. Returns the export, for the tests.

export function setUpIfcExport( { button, models, concrete = null, solids = null, layers = null, getDatum = () => null, getProjectName = () => null, site = null, toast = null } ) {

	function exportNow() {

		const designs = new Map();
		const bodies = new Map();
		const items = models.entries.filter( e => ! e.placing && e.params && ! models.isHidden( e ) ).map( e => {

			const item = models.toConfig( e );
			if ( concrete?.isPour( e ) ) designs.set( item, concrete.designOf( e ) );
			const body = e.kind === 'solid' ? solids?.bodyOf( e ) : null;
			if ( body ) bodies.set( item, body );
			return item;

		} );
		const name = getProjectName() || site?.name || 'World Drive Build project';
		const onMap = site && ! site.blank && Number.isFinite( site.lat ) && Number.isFinite( site.lon );
		return ifcOf( items, { name, datum: getDatum(), site: onMap ? { lat: site.lat, lon: site.lon } : null, designs, bodies, phases: layers?.phases?.phases ?? [] } );

	}

	function download() {

		const out = exportNow();
		if ( ! out.counts.elements && ! out.counts.rods && ! out.counts.solids ) {

			toast?.( 'Nothing to export to IFC: no concrete pours, existing structures, anchor rods or solids' );
			return out;

		}

		const name = `${ fileStem( getProjectName() || site?.name ) }.ifc`;
		const url = URL.createObjectURL( new Blob( [ out.text ], { type: 'application/x-step' } ) );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = name;
		link.click();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );
		toast?.( `Saved ${ name } (IFC4): ${ ifcSummary( out ) }` );
		return out;

	}

	button?.addEventListener( 'click', () => download() );
	return { exportNow, download };

}
