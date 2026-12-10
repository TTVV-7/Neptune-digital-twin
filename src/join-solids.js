import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Path, Shape, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EXISTING, existingColour, existingLevels, existingTiers } from './existing-design.js';
import { existingPaint } from './concrete-models.js';
import { joinOf, joinSolids } from './join-design.js';
import { drawnAfterGround } from './draw-order.js';

// Joined solids in the scene (join-design.js): existing structures with the same `joined` are drawn
// as one solid, their union, in the first one's colour and hatch, with only its real edges. Each
// piece is still there, drawn invisibly (it's what's clicked, selected, moved and changed); its own
// outlines are hidden. A demo piece, or what's over a piece's cut (demo), isn't joined: it's drawn
// as it was. A join with only one piece shown (the others hidden or in another phase) is drawn as
// that piece alone. The union is made again whenever a piece changes, moves, or is shown or hidden
// (looked over AGAIN times a second, by what each piece is and where it is).

const AGAIN = 0.25;
// The pieces' own meshes while they're joined: clicked, not seen; no shadow of their own.
const UNSEEN = new MeshBasicMaterial( { colorWrite: false, depthWrite: false } );
UNSEEN.name = 'joined piece';
const EDGES = new LineBasicMaterial( { color: 0xd9d4c8 } );

export function setUpJoins( { scene, models, onUpdate } ) {

	const root = new Group();
	root.name = 'joined solids';
	scene.add( root );
	let signature = '';
	let wait = 0;
	let count = 0;

	const shown = entry => {

		for ( let o = entry.pivot; o; o = o.parent ) if ( ! o.visible ) return false;
		return ! entry.placing && ! models.isHidden?.( entry );

	};
	const members = () => models.entries.filter( entry => entry.kind === EXISTING && joinOf( entry.params?.joined ) && entry.params.status !== 'demo' );

	// A piece's own drawing hidden (joined) or put back. Its outlines and top cap stay hidden while
	// it's joined, whatever build mode or a move sets them to (models.js showOrHide), and when it's
	// taken out of its join are as build mode and hiding say again.
	const hide = ( entry, joined ) => {

		let restored = false;
		entry.pivot.traverse( object => {

			if ( object.isMesh && object.name === 'existing' && object.material !== UNSEEN && object.material?.name === 'concrete existing' && joined ) {

				object.userData.joinedFrom = { material: object.material, castShadow: object.castShadow };
				object.material = UNSEEN;
				object.castShadow = false;

			} else if ( object.userData.joinedFrom && ! joined ) {

				object.material = object.userData.joinedFrom.material;
				object.castShadow = object.userData.joinedFrom.castShadow;
				delete object.userData.joinedFrom;

			} else if ( ( object.isLine || object.name === 'Existing cap' ) && object.parent?.name !== 'joined solids' ) {

				if ( joined ) {

					if ( object.userData.joinedVisible === undefined ) object.userData.joinedVisible = object.visible;
					object.visible = false;

				} else if ( object.userData.joinedVisible !== undefined ) {

					object.visible = object.userData.joinedVisible;
					delete object.userData.joinedVisible;
					restored = true;

				}

			}

		} );
		// Its build-mode-only parts as build mode has them now, not as they were when it was joined.
		if ( restored ) models.showOrHide?.( entry );

	};

	// A piece's prisms on plan, the scene's x and -z, its levels the scene's y; up to its cut.
	const _p = new Vector3();
	const piecesOf = entry => {

		const body = entry.pivot.getObjectByName( 'existing' );
		if ( ! body ) return [];
		body.updateWorldMatrix( true, false );
		const levels = existingLevels( entry.params, entry.state.up );
		const cut = levels.cut !== undefined ? levels.cut - levels.bottom : Infinity;
		return existingTiers( entry.params ).filter( t => t.from < cut - 1e-6 ).map( tier => {

			const at = ( [ u, v ], y ) => _p.set( u, y, - v ).applyMatrix4( body.matrixWorld );
			const points = tier.points.map( q => {

				at( q, tier.from );
				return [ _p.x, - _p.z ];

			} );
			const bottom = at( tier.points[ 0 ], tier.from ).y;
			const top = at( tier.points[ 0 ], Math.min( tier.to, cut ) ).y;
			return { points, bottom, top };

		} );

	};

	const solidOf = ( pieces, colour ) => {

		const { bands, edges } = joinSolids( pieces );
		const geometries = [];
		for ( const band of bands ) for ( const [ outer, ...holes ] of band.polygons ) {

			const shape = new Shape( outer.slice( 0, - 1 ).map( ( [ x, y ] ) => new Vector2( x, y ) ) );
			for ( const hole of holes ) shape.holes.push( new Path( hole.slice( 0, - 1 ).map( ( [ x, y ] ) => new Vector2( x, y ) ) ) );
			// Extruded along z, then stood up: ( x, -z, d ) -> ( x, d, z ).
			geometries.push( new ExtrudeGeometry( shape, { depth: band.top - band.bottom, bevelEnabled: false } ).rotateX( - Math.PI / 2 ).translate( 0, band.bottom, 0 ) );

		}

		const group = new Group();
		if ( ! geometries.length ) return group;
		const merged = mergeGeometries( geometries.map( g => g.index ? g.toNonIndexed() : g ), false );
		for ( const g of geometries ) g.dispose();
		const mesh = new Mesh( merged, existingPaint( parseInt( colour.slice( 1 ), 16 ) ) );
		mesh.name = 'joined';
		mesh.castShadow = mesh.receiveShadow = true;
		// The pieces are what's clicked.
		mesh.raycast = () => {};
		mesh.userData.noCollide = true;
		const positions = edges.flatMap( ( [ a, b ] ) => [ a[ 0 ], a[ 2 ] + 0.005, - a[ 1 ], b[ 0 ], b[ 2 ] + 0.005, - b[ 1 ] ] );
		const lines = new LineSegments( new BufferGeometry().setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) ), EDGES );
		lines.raycast = () => {};
		lines.userData.noCollide = true;
		group.add( mesh, lines );
		// Drawn after the ground and over a flatten area's surface, as the pieces are (draw-order.js).
		drawnAfterGround( group );
		return group;

	};

	const clear = ( groups = [ ...root.children ] ) => {

		for ( const group of groups ) {

			group.traverse( o => o.geometry?.dispose() );
			root.remove( group );

		}

	};

	// Made again: the new unions made first, then the old ones taken away. A join whose union can't be
	// made is drawn as its pieces, rather than not at all.
	const remake = () => {

		const old = [ ...root.children ];
		const made = [];
		const all = members();
		const byJoin = new Map();
		for ( const entry of all ) if ( shown( entry ) ) {

			const name = entry.params.joined;
			if ( ! byJoin.has( name ) ) byJoin.set( name, [] );
			byJoin.get( name ).push( entry );

		}

		const joined = new Set();
		for ( const [ name, entries ] of byJoin ) {

			if ( entries.length < 2 ) continue;
			try {

				const group = solidOf( entries.flatMap( piecesOf ), existingColour( entries[ 0 ].params ) );
				group.name = `joined ${ name }`;
				group.userData.join = name;
				made.push( group );
				for ( const entry of entries ) joined.add( entry );

			} catch ( error ) {

				console.warn( `Join ${ name } couldn't be drawn as one solid: its pieces are drawn as they are.`, error );

			}

		}

		clear( old );
		for ( const group of made ) root.add( group );
		count = made.length;
		for ( const entry of models.entries ) if ( entry.kind === EXISTING ) hide( entry, joined.has( entry ) );

	};

	const signatureNow = () => {

		const parts = [];
		for ( const entry of members() ) {

			entry.pivot.updateWorldMatrix( true, false );
			parts.push( entry.params.joined, shown( entry ), JSON.stringify( entry.params ), entry.state.up, entry.pivot.matrixWorld.elements.map( v => v.toFixed( 4 ) ).join() );

		}

		// A piece rebuilt (its params set again) has new meshes to hide.
		parts.push( models.entries.length );
		return parts.join( '|' );

	};

	const check = () => {

		const now = signatureNow();
		if ( now === signature ) return;
		signature = now;
		remake();

	};

	// Build mode turned on or off shows the pieces' outlines again (models.js showOrHide): hidden again.
	for ( const type of [ 'add', 'remove', 'change', 'hide', 'visibility', 'buildmode' ] ) models.addEventListener?.( type, () => {

		signature = '';
		wait = 0;

	} );
	onUpdate?.( dt => {

		wait -= dt ?? 0;
		if ( wait > 0 ) return;
		wait = AGAIN;
		check();

	} );

	return {
		// How many joins are drawn now.
		get count() {

			return count;

		},
		// For tests: made again now.
		refresh() {

			signature = '';
			check();

		},
		root,
	};

}
