// A rider for the tests and pictures: it looks a little way up the street and takes whichever place across it is
// clear for longest, keeping near where it is.
export function pilot( ride ) {

	return () => {

		const { s, d, things, cars } = ride, half = ride.route.at( s ).half, speed = Math.max( 6, ride.bike.speed );
		let best = d, most = - Infinity;
		for ( let at = - half + 0.6; at <= half - 0.6; at += 0.35 ) {

			let free = 2.5;
			for ( const thing of [ ...things, ...cars.filter( c => c.type === 'cross' ) ] ) {

				const ahead = thing.s - s;
				if ( ahead < - thing.long - 0.8 || ahead > 45 ) continue;
				const out = thing.door !== null && thing.door !== undefined ? 1.15 : 0;
				if ( at < thing.d - thing.wide - out - 0.5 || at > thing.d + thing.wide + 0.5 ) continue;
				if ( thing.type === 'cross' ) continue;
				free = Math.min( free, Math.max( 0, ahead - thing.long - 0.8 ) / ( speed - thing.speed ) );

			}
			const score = free - Math.abs( at - d ) * 0.09 - Math.abs( at - 1.5 ) * 0.02;
			if ( score > most ) { most = score; best = at; }

		}
		const off = best - d;
		return { turn: Math.abs( off ) < 0.15 ? 0 : Math.sign( off ), brake: false };

	};

}
