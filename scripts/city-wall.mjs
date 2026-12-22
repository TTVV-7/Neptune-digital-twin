// For the City Drive tests that drive into buildings (test-city-workshop-ui.mjs, test-city-first-ui.mjs).

// A straight run at a building's wall square on, over ground that's level and open: found by looking
// from the streets, [ east, north, heading, metres to the wall, metres through it ].
export const wallAhead = page => page.evaluate( () => {

	const { city, driver, groundAt } = window.cityDrive;
	const cast = ( e, n, y, sin, cos, far ) => {

		const { raycaster } = driver;
		raycaster.set( raycaster.ray.origin.clone().set( - e, y, n ), raycaster.ray.direction.clone().set( - sin, 0, cos ) );
		raycaster.far = far;
		return raycaster.intersectObjects( [ city.colliders ], true );

	};
	const deep = city.footprints.filter( f => ! f.raised && ! f.wet && f.p.length === 4 && f.top - f.foot > 7 && f.top - f.foot < 40 );
	for ( const f of deep ) {

		const p = f.p, sides = p.map( ( a, i ) => { const b = p[ ( i + 1 ) % 4 ]; return { a, b, long: Math.hypot( b.x - a.x, b.y - a.y ) }; } );
		for ( const [ i, side ] of sides.entries() ) {

			const through = sides[ ( i + 1 ) % 4 ].long;
			if ( side.long < 14 || through < 9 || through > 30 ) continue;
			const mx = ( side.a.x + side.b.x ) / 2, my = ( side.a.y + side.b.y ) / 2;
			for ( const s of [ - 1, 1 ] ) {

				const sin = s * ( side.b.y - side.a.y ) / side.long, cos = - s * ( side.b.x - side.a.x ) / side.long;
				const e = mx - sin * 26, n = my - cos * 26, y = groundAt( e, n )?.y;
				if ( y === undefined || y < 1 ) continue;
				// (Open and level all the way there, and out past the other side.)
				let ok = true;
				for ( let d = 0; d < 26 + through + 22 && ok; d += 3 ) { const g = city.heightAt( e + sin * d, n + cos * d ); ok = Math.abs( g - y ) < 0.7; }
				if ( ! ok || Math.abs( groundAt( e, n ).y - city.heightAt( e, n ) ) > 0.5 ) continue;
				const hits = cast( e, n, y + 0.6, sin, cos, 26 + through + 25 ), walls = hits.filter( h => h.object.name === 'buildings' );
				if ( walls.length !== 2 || hits.length !== 2 || walls[ 0 ].distance < 22 || walls[ 1 ].distance - walls[ 0 ].distance < 8 ) continue;
				if ( [ - 1.6, 1.6 ].some( side => cast( e + cos * side, n - sin * side, y + 0.6, sin, cos, 26 + through + 20 ).length !== 2 ) ) continue;
				if ( city.smash.near( e + sin * 10, n + cos * 10, 17 ).some( item => [ 'car', 'truck' ].includes( item.name ) ) ) continue;
				return [ e, n, Math.atan2( sin, cos ) * 180 / Math.PI, walls[ 0 ].distance, walls[ 1 ].distance - walls[ 0 ].distance ];

			}

		}

	}

	return null;

} );
export const put = ( page, [ e, n, heading ], speed ) => page.evaluate( async ( [ e, n, heading, speed ] ) => { const { driveAt, driver } = window.cityDrive; await driveAt( e, n, heading ); driver.speed = speed; }, [ e, n, heading, speed ] );
export const along = ( page, [ e, n, heading ] ) => page.evaluate( ( [ e, n, h ] ) => { const { driver } = window.cityDrive; return ( driver.east - e ) * Math.sin( h ) + ( driver.north - n ) * Math.cos( h ); }, [ e, n, heading * Math.PI / 180 ] );
