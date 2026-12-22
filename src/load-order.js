// Saved items load in parallel, and each joins the end of models.entries when its download
// finishes, so after a reload a quick kind (a markup, a section) lands ahead of a library model
// saved before it. The next save then writes the items in a new order, which moves an item's
// number over MCP (get_project, view_site) and makes a reloaded layout save differently.
//
// putInSavedOrder( entries, loaded ) puts the loaded entries back in the order they were saved
// (the order of `loaded`), using only the slots they already hold in `entries`, so anything else
// there (models from MODELS in config.js, something placed while loading) stays where it is.
// Entries no longer in `entries` (removed while loading) are skipped. Changes `entries` in place.
export function putInSavedOrder( entries, loaded ) {

	const present = loaded.filter( entry => entry && entries.includes( entry ) );
	const slots = present.map( entry => entries.indexOf( entry ) ).sort( ( a, b ) => a - b );
	slots.forEach( ( slot, i ) => {

		entries[ slot ] = present[ i ];

	} );
	return entries;

}
