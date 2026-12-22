// Trees of our own Vancouver standing where something's dug or levelled are taken down whole, and
// those beside it left whole: a pit's edge or a flatten area's through a crown would leave half a
// tree. (Buildings are cut and pressed as Google's are: earthworks.js, flatten.js.)

const WAIT = 0.15; // s between goes, while a pit's being dragged

export function setUpClearTrees( { tiles, terrain, onUpdate } ) {

	if ( ! tiles?.isOwnMap ) return null;
	let wait = 0, due = false;
	const again = () => due = true;
	terrain.addEventListener( 'change', again );
	terrain.addEventListener( 'zones', again );
	terrain.addEventListener( 'untouched', again );
	tiles.addEventListener( 'load-model', ( { scene } ) => scene.traverse( mesh => mesh.userData.trees && clear( mesh ) ) );

	// A tree's corners all drawn to one point: nothing of it's left to see. As they were kept, to put back.
	function clear( mesh ) {

		const { at, starts, down } = mesh.userData.trees;
		const { position } = mesh.geometry.attributes;
		const { x: ox, z: oz } = mesh.parent.position;
		const { group } = tiles;
		let changed = false;
		for ( let k = 0; k < starts.length; k ++ ) {

			const gone = terrain.takesTree( group.position.x + ox - at[ k * 2 ], group.position.z + oz + at[ k * 2 + 1 ] );
			if ( gone === down.has( k ) ) continue;
			const from = starts[ k ] * 3, to = ( starts[ k + 1 ] ?? position.count ) * 3;
			if ( gone ) {

				down.set( k, position.array.slice( from, to ) );
				for ( let n = from + 3; n < to; n ++ ) position.array[ n ] = position.array[ n - 3 ];

			} else {

				position.array.set( down.get( k ), from );
				down.delete( k );

			}

			changed = true;

		}

		if ( changed ) position.needsUpdate = true;

	}

	onUpdate( dt => {

		wait -= dt;
		if ( ! due || wait > 0 ) return;
		due = false;
		wait = WAIT;
		tiles.forEachLoadedModel( scene => scene.traverse( mesh => mesh.userData.trees && clear( mesh ) ) );

	} );

	return { clear };

}
