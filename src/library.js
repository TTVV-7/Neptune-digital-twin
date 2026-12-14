import { BUILD_APP, FREE_ITEMS } from './product.js';

// The asset library: vehicles, site trailers, dumpsters and other pieces at real scale, not tied
// to any one site. public/library/library.json lists model files with their scale and which way
// their front faces: downloaded ones with their licence credit (`npm run add-asset`, see README),
// and our own, drawn in CAD, marked `own` (`npm run add-own-asset`).
// Built-in pieces are generated in code by procedural.js.

export const CATEGORY_ORDER = [
	'Vehicles',
	'Heavy equipment',
	'Cranes & lifts',
	'Material handling',
	'Concrete & batching',
	'Rail',
	'Marine',
	'Site trailers & containers',
	'Temporary covers',
	'Waste',
	'Barriers & fencing',
	'Traffic control',
	'Site services',
	'Power & air',
	'Dewatering & water treatment',
	'Environmental & erosion control',
	'Utilities',
	'Access & scaffolding',
	'Shoring',
	'Tunnelling',
	'Materials',
	'Landscaping & site context',
	'People',
	'Race',
];

export async function loadLibrary() {

	let downloaded = [];
	try {

		const res = await fetch( new URL( 'library/library.json', document.baseURI ) );
		if ( res.ok ) downloaded = await res.json();

	} catch {

		// No catalog: the built-in pieces still work.

	}

	const rank = category => {

		const i = CATEGORY_ORDER.indexOf( category );
		return i === - 1 ? CATEGORY_ORDER.length : i;

	};

	// World Drive Build (product.js): all but the free plan's items are Build Pro's.
	// (Its race pieces, the go-kart and jump ramps, are World Drive's, not a construction site's.)
	// (Built-in pieces fetched here, so a page that only needs itemConfig or frontToYaw (World Drive)
	// doesn't download them all.)
	// An item built in code that has been baked to a .glb and touched up in Blender (`npm run
	// touchup`, marked `baked` in library.json) is listed as that file; its builder stays for baking
	// it again, and for layouts saved with it, which load the file (layout.js resolve).
	const { PROCEDURAL_ITEMS } = await import( './procedural.js' );
	const listed = new Set( downloaded.map( item => item.id ) );
	const items = [ ...downloaded, ...PROCEDURAL_ITEMS.filter( item => ! listed.has( item.id ) ) ]
		.filter( item => ! BUILD_APP || item.category !== 'Race' )
		.map( item => BUILD_APP ? { ...item, premium: ! FREE_ITEMS.has( item.id ) } : item );
	return items
		// Numeric, so sizes come smallest first: a 9 m shelter before a 15 m one.
		.sort( ( a, b ) => rank( a.category ) - rank( b.category ) || a.category.localeCompare( b.category ) || a.name.localeCompare( b.name, undefined, { numeric: true } ) );

}

// Rotation about the vertical axis that turns a model's front (the axis named in the catalog,
// in glTF's Y-up frame) to face -Z, so heading 0 means it faces north.
export function frontToYaw( front = '-z' ) {

	return { '-z': 0, '+z': Math.PI, '+x': Math.PI / 2, '-x': - Math.PI / 2 }[ front ] ?? 0;

}

// Model config for placing a library item, in the same shape as MODELS in config.js. An item with
// a `kind` (a tower crane) is placed as that kind with its default params, to be set up later.
export function itemConfig( item, placement ) {

	return {
		name: item.name,
		library: item.id,
		...( item.kind ? { kind: item.kind, params: { ...item.params } } : item.procedural ? { procedural: item.id } : { url: `library/${ item.file }`, scale: item.scale } ),
		front: item.front,
		// A crane stands and turns on its carrier rather than the middle of its box (see models.js).
		...( item.drive?.pivot ? { pivot: item.drive.pivot } : {} ),
		up: null,
		...placement,
	};

}
