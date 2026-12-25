// What goes round for ever in the city (a Ferris wheel, a carousel, a cable car's cabins): each thing told here turns about its own line until the square
// it stands in is let go. A ride can still drive into it: rays ask where it is now.
const things = new Map();

/**
 * @param object what turns
 * @param speed radians a second
 * @param axis 'x', 'y' or 'z', its own
 * @param after( angle ) told how far round it is, for what goes with it (a wheel's cars, hung level)
 */
export function turns( object, speed, axis = 'y', { after = null } = {} ) { things.set( object, { speed, axis, after, seen: false, age: 0 } ); }

/** What's moved otherwise (a cable car's cabins, along their cable): `step( dt, camera )`, every frame while its square's there (and the camera, where there is one). */
export function runs( object, step ) { things.set( object, { step, seen: false, age: 0 } ); }

export function turnThings( dt, scene, camera = null ) {

	for ( const [ object, thing ] of things ) {

		let root = object;
		while ( root.parent ) root = root.parent;
		if ( root === scene ) thing.seen = true;
		else { thing.age += dt; if ( thing.seen || thing.age > 120 ) things.delete( object ); continue; }
		if ( thing.step ) { thing.step( dt, camera ); continue; }
		object.rotation[ thing.axis ] = ( object.rotation[ thing.axis ] + thing.speed * dt ) % ( Math.PI * 2 );
		object.updateMatrixWorld( true );
		thing.after?.( object.rotation[ thing.axis ] );

	}

}

export const turningCount = () => things.size;
