import { fileStem, ifcOf, ifcSummary } from './ifc-export.js';
import { loadSimplifier, shapesOf } from './ifc-shapes.js';
import { ROW } from './rows.js';
import { TOWER_CRANE } from './tower-crane.js';

// The library footer's Export IFC: what's placed (and shown) written as an IFC file by
// ifc-export.js, each pour from its design as the editor draws it (concrete.js designOf, its ground
// included), equipment from its models as they stand (ifc-shapes.js), levels as EL with the
// project's datum, and saved. Returns the export, for the tests.

// Equipment: what's placed from the library or dropped in as a model of your own (no kind), a tower
// crane, a row of a library item. Not config.js's own models: those are the site.
const isEquipment = entry => entry.kind ? entry.kind === TOWER_CRANE || entry.kind === ROW : ! entry.inConfig;

export function setUpIfcExport( { button, models, library = [], concrete = null, solids = null, layers = null, getDatum = () => null, getProjectName = () => null, site = null, toast = null } ) {

	const categories = new Map( library.map( item => [ item.id, item.category ] ) );

	async function exportNow() {

		const shown = models.entries.filter( e => ! e.placing && ( e.params || isEquipment( e ) ) && ! models.isHidden( e ) );
		const equipment = shown.filter( isEquipment );
		// (Without the simplifier, should it not load, the models are written whole.)
		const drawn = equipment.length ? shapesOf( equipment, { simplifier: await loadSimplifier().catch( () => null ), isRow: e => e.kind === ROW } ) : null;

		const designs = new Map();
		const bodies = new Map();
		const shapes = new Map();
		const items = shown.map( e => {

			const item = models.toConfig( e );
			if ( concrete?.isPour( e ) ) designs.set( item, concrete.designOf( e ) );
			const body = e.kind === 'solid' ? solids?.bodyOf( e ) : null;
			if ( body ) bodies.set( item, body );
			const shape = drawn?.get( e );
			if ( shape ) {

				const id = e.kind === ROW ? e.params.item : e.kind ?? e.library;
				shapes.set( item, { ...shape, category: categories.get( id ) ?? null, objectType: e.kind || e.library ? 'equipment' : 'model' } );

			}

			return item;

		} );
		const name = getProjectName() || site?.name || 'World Drive Build project';
		const onMap = site && ! site.blank && Number.isFinite( site.lat ) && Number.isFinite( site.lon );
		return ifcOf( items, { name, datum: getDatum(), site: onMap ? { lat: site.lat, lon: site.lon } : null, designs, bodies, shapes, phases: layers?.phases?.phases ?? [] } );

	}

	async function download() {

		const out = await exportNow();
		if ( ! out.counts.elements && ! out.counts.equipment && ! out.counts.rods && ! out.counts.solids ) {

			toast?.( 'Nothing to export to IFC: no concrete pours, existing structures, anchor rods, solids or equipment' );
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
