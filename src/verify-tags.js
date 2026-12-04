import { Vector3 } from 'three';

// The VERIFY ON SITE tags over existing work (extrude-models.js verifyTag) kept small and apart: each
// is drawn the same size on the screen however near it is (TAG_HEIGHT pixels tall, never more than
// its full size in metres), and where two would overlap on the screen only the nearer is shown, so
// a cluster of pedestals doesn't become a stack of yellow over the work. They're never clicked (the
// tags pass clicks through to what's under them). Done each frame for the few tags there are; the
// list of them is made again only when what's placed changes.

const TAG = 'VERIFY ON SITE';
// On the screen (px): the tag's height, and the gap kept between two.
const TAG_HEIGHT = 16;
const GAP = 4;

const _p = new Vector3();
const _camera = new Vector3();

export function setUpVerifyTags( { models, camera, renderer, onUpdate } ) {

	let tags = null;
	const list = () => {

		tags = [];
		for ( const entry of models.entries ) entry.pivot.traverse( o => {

			if ( o.isSprite && o.name === TAG ) {

				// Its size as made (metres), the most it's drawn.
				o.userData.fullScale ??= o.scale.clone();
				tags.push( o );

			}

		} );

	};
	for ( const type of [ 'add', 'remove', 'change' ] ) models.addEventListener?.( type, () => tags = null );

	const placed = [];
	onUpdate( () => {

		if ( ! tags ) list();
		if ( ! tags.length ) return;
		const height = renderer.domElement.clientHeight || window.innerHeight;
		const width = renderer.domElement.clientWidth || window.innerWidth;
		camera.getWorldPosition( _camera );
		// Metres per pixel at a distance of 1 (perspective) or anywhere (plan view's orthographic camera).
		const perPixel = camera.isOrthographicCamera ? ( camera.top - camera.bottom ) / camera.zoom / height : 2 * Math.tan( camera.fov * Math.PI / 360 ) / height;
		const shown = [];
		for ( const tag of tags ) {

			tag.visible = false;
			let seen = true;
			for ( let o = tag.parent; o; o = o.parent ) if ( ! o.visible ) seen = false;
			if ( ! seen ) continue;
			tag.getWorldPosition( _p );
			const distance = _p.distanceTo( _camera );
			const full = tag.userData.fullScale;
			const metres = Math.min( full.y, TAG_HEIGHT * perPixel * ( camera.isOrthographicCamera ? 1 : distance ) );
			// The item's own scale divides it back out (an item scaled up gets the same tag).
			const k = metres / full.y / Math.max( 1e-6, tag.parent.getWorldScale( _p.clone() ).y );
			tag.scale.set( full.x * k, full.y * k, 1 );
			tag.getWorldPosition( _p );
			_p.project( camera );
			if ( _p.z > 1 || _p.z < - 1 ) continue;
			shown.push( { tag, distance, x: ( _p.x + 1 ) / 2 * width, y: ( 1 - _p.y ) / 2 * height, h: metres / ( perPixel * ( camera.isOrthographicCamera ? 1 : distance ) ), ratio: full.x / full.y } );

		}

		shown.sort( ( a, b ) => a.distance - b.distance );
		placed.length = 0;
		for ( const s of shown ) {

			// Its box on the screen: centred across, standing on its anchor.
			const w = s.h * s.ratio;
			const box = { left: s.x - w / 2 - GAP, right: s.x + w / 2 + GAP, top: s.y - s.h - GAP, bottom: s.y + GAP };
			if ( placed.some( b => box.left < b.right && box.right > b.left && box.top < b.bottom && box.bottom > b.top ) ) continue;
			placed.push( box );
			s.tag.visible = true;

		}

	} );

	return {
		// How many tags are shown now, and how many there are (tests).
		get counts() {

			if ( ! tags ) list();
			return { shown: tags.filter( t => t.visible ).length, all: tags.length };

		},
	};

}
