import { Box3, Object3D, Sphere } from 'three';

// A city is some 80,000 things, filed by the square they stand in, of which a few thousand are near
// enough to be shown. three.js asks after every one of them several times a frame all the same: to work
// out where it is, and again for the picture, for each shadow map and for each mirror. On a fast computer
// that was half of the frame (Jan 2027: 23 pictures a second in the middle of Vancouver), and it's what
// made the game give up its shadows and its grass there.
//
// Here a parent of many keeps a list of the children that are shown, made again only when one of them is
// shown, hidden, added or taken away. Where things are is worked out by that list, and while a picture is
// drawn the parent has only those children. Rays and everything else still find them all.

// Parents of fewer than this are walked as ever, hidden children and all.
const MANY = 24;

const plain = Object3D.prototype.updateMatrixWorld;
// Things added to what's already in the scene, whose places haven't been worked out yet.
let fresh = [], scene = null, drawing = 0;
const parents = [], swapped = [];

function patch() {

	const proto = Object3D.prototype;
	if ( Object.getOwnPropertyDescriptor( proto, 'visible' ) ) return;
	// (three.js sets it on every new thing, which comes here.)
	Object.defineProperty( proto, 'visible', {
		configurable: true,
		get() { return this.shownNow; },
		set( shown ) {

			if ( this.shownNow === shown ) return;
			this.shownNow = shown;
			const parent = this.parent;
			if ( parent ) parent.seenStale = true;

		},
	} );
	for ( const name of [ 'add', 'attach', 'remove' ] ) {

		const was = proto[ name ];
		proto[ name ] = function ( ...things ) {

			const back = was.apply( this, things );
			this.seenStale = true;
			// (For nearby.js, which keeps lists of its own.)
			this.kidsTurn = ( this.kidsTurn ?? 0 ) + 1;
			if ( name !== 'remove' && scene && rootOf( this ) === scene ) for ( const thing of things ) if ( thing?.isObject3D ) fresh.push( thing );
			return back;

		};

	}

}

function rootOf( thing ) {

	while ( thing.parent ) thing = thing.parent;
	return thing;

}

function seenOf( parent ) {

	const { children } = parent;
	if ( parent.seenStale !== false || parent.seenCount !== children.length ) {

		parent.seenList = children.filter( shown );
		parent.seenCount = children.length;
		parent.seenStale = false;

	}

	return parent.seenList;

}

// (isBehind: behind buildings, behind.js.)
const shown = child => child.visible !== false && child.isBehind !== true;

// (As Object3D's own updateMatrixWorld.)
function place( thing, force ) {

	if ( thing.matrixAutoUpdate ) thing.updateMatrix();
	if ( thing.matrixWorldNeedsUpdate || force ) {

		if ( thing.matrixWorldAutoUpdate === true ) {

			if ( thing.parent === null ) thing.matrixWorld.copy( thing.matrix );
			else thing.matrixWorld.multiplyMatrices( thing.parent.matrixWorld, thing.matrix );

		}

		thing.matrixWorldNeedsUpdate = false;
		force = true;

	}

	let { children } = thing;
	if ( children.length >= MANY && ! drawing ) {

		const seen = seenOf( thing );
		if ( seen.length < children.length ) { parents.push( thing ); children = seen; }

	}

	for ( let i = 0, l = children.length; i < l; i ++ ) {

		const child = children[ i ];
		if ( child.updateMatrixWorld === plain ) place( child, force );
		else if ( child.isStill ) { if ( ! drawing ) list( child ); }
		else child.updateMatrixWorld( force );

	}

}

// What's in a group that never moves (`isStill`: its places were worked out once, as it was built).
function list( group ) {

	let { children } = group;
	if ( children.length >= MANY ) {

		const seen = seenOf( group );
		if ( seen.length < children.length ) { parents.push( group ); children = seen; }

	}

	for ( const child of children ) if ( child.visible && child.children.length ) list( child );

}

// Make `of` (the game's scene) go only by what's shown. `mend()`: call it at the start of each frame,
// so a picture that failed halfway doesn't leave anything out of its parent.
export function onlySeen( of ) {

	patch();
	scene = of;
	of.updateMatrixWorld = force => {

		if ( ! drawing ) parents.length = 0;
		if ( fresh.length ) {

			const now = fresh;
			fresh = [];
			for ( const thing of now ) if ( rootOf( thing ) === of ) thing.updateWorldMatrix( true, true );

		}

		place( of, force );

	};

	const back = () => {

		for ( const { parent, children } of swapped ) parent.children = children;
		swapped.length = 0;
		drawing = 0;

	};

	of.onBeforeRender = () => {

		if ( drawing ++ ) return;
		for ( const parent of parents ) {

			swapped.push( { parent, children: parent.children } );
			parent.children = parent.seenList;

		}

	};

	of.onAfterRender = () => { if ( -- drawing <= 0 ) back(); };
	return { mend() { if ( drawing ) back(); } };

}

// A share of the picture's height: what's smaller than that (a harbour's cranes from across the city, each of
// a dozen meshes) isn't drawn. A few times a second is enough.
const SPECK = 0.011;

export function hideSpecks( group ) {

	const list = ( group?.children ?? [] ).map( thing => ( { thing, about: new Box3().setFromObject( thing ).getBoundingSphere( new Sphere() ), hidden: false } ) ).filter( ( { about } ) => about.radius > 0 );
	let last = - Infinity;
	return { update( camera, now = performance.now() ) {

		if ( now - last < 300 ) return;
		last = now;
		const tall = 2 * Math.tan( camera.fov * Math.PI / 360 ) * SPECK;
		for ( const one of list ) {

			const small = one.about.radius * 2 < one.about.center.distanceTo( camera.position ) * tall;
			if ( small === one.hidden ) continue;
			// (Only what's shown is hidden, and only what was hidden here is shown again.)
			if ( small && ! one.thing.visible ) continue;
			one.hidden = small;
			one.thing.visible = ! small;

		}

	} };

}
