// The hi3D icons (docs/world-drive.md, "Achievements and rewards"): a picture for each achievement,
// each Discovery's kind, each level title and each upgrade, in drive/public/icons/<group>/<id>.webp
// (made by scripts/drive-icons.mjs). Each shows in the circle its emoji or drawing had; one that
// doesn't load (offline, blocked, a new id with no picture yet) puts that emoji or drawing back, so
// nothing is ever left empty. No imports, so the tests and the Worker's checks can read iconPath.

// Where a group's icon is, from the page's base: 'achievements', 'finds', 'titles' or 'upgrades'.
export function iconPath( group, id ) {

	return `icons/${ group }/${ id }.webp`;

}

// Fills `holder` (the element the emoji went in) with the icon for `id` in `group`, and returns it.
// fallback: what was there before, as text, or as markup with { html: true } (an SVG drawing).
export function putIcon( holder, group, id, fallback, { html = false } = {} ) {

	const back = () => {

		if ( html ) holder.innerHTML = fallback;
		else holder.textContent = fallback;

	};
	const img = Object.assign( document.createElement( 'img' ), { className: 'hi-icon', alt: '', loading: 'lazy', decoding: 'async', width: 96, height: 96 } );
	img.addEventListener( 'error', back, { once: true } );
	img.src = new URL( iconPath( group, id ), document.baseURI ).href;
	holder.replaceChildren( img );
	return holder;

}
