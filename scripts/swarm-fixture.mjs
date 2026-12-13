// A CSV like CelesTrak's "active" group (GROUP=active&FORMAT=csv), made up for tests and pictures
// (test-drive-sky.mjs, test-drive-sky-ui.mjs, shots-satellite-swarm.mjs): its shells as counted on
// 2026-12-13 (16,962 satellites: 11,156 Starlink at 43°, 53°, 70° and 97.6°, OneWeb and Qianfan near
// polar, Kuiper at 52°, the geostationary ring, the navigation satellites...), each satellite's node
// and place along its orbit made up, so the shells look as they do but no orbit is a real one.

// [ count, inclination, mean motion (rev/day), eccentricity ]
const SHELLS = [
	[ 3655, 53, 15.3, 0.0001 ], [ 3156, 43, 15.3, 0.0001 ], [ 1434, 97.6, 15.3, 0.0001 ], [ 847, 70, 15.3, 0.0001 ],
	[ 1150, 53, 15.6, 0.0002 ], [ 420, 43, 15.6, 0.0002 ], [ 387, 51.9, 14.8, 0.0001 ], [ 646, 87.9, 13.15, 0.0002 ],
	[ 260, 89, 13.6, 0.0003 ], [ 75, 86.4, 14.34, 0.0002 ], [ 160, 97.4, 15.3, 0.001 ], [ 560, 2, 1.0027, 0.0003 ],
	[ 140, 55, 2.0056, 0.005 ], [ 30, 64.8, 2.13, 0.001 ], [ 30, 56, 1.7, 0.0004 ], [ 3962, 0, 0, 0 ],
];
// (The last shell: everything else, spread over low orbits of every inclination.)

export function swarmCsv( at = Date.UTC( 2026, 11, 13, 5, 0 ) ) {

	let seed = 1;
	const random = () => ( ( seed = ( seed * 16807 ) % 2147483647 ) - 1 ) / 2147483646;
	const lines = [ 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT' ];
	let number = 900;
	for ( const [ count, inc, motion, ecc ] of SHELLS ) {

		// (A shell's satellites in planes, as Starlink's are: 72 nodes, each plane's spread round it.)
		const planes = Math.max( 1, Math.min( 72, Math.round( count / 20 ) ) );
		for ( let k = 0; k < count; k ++ ) {

			const epoch = new Date( at - random() * 2 * 86400e3 ).toISOString().replace( 'Z', '000' );
			const i = inc || 30 + random() * 70;
			const n = motion || 14 + random() * 1.6;
			const e = ecc || random() * 0.01;
			const node = inc ? ( k % planes ) * 360 / planes + random() * 2 : random() * 360;
			const name = `SAT ${ number }`;
			lines.push( [ name, '2026-001A', epoch, n.toFixed( 8 ), e.toFixed( 7 ).replace( /^0/, '' ), i.toFixed( 4 ), node.toFixed( 4 ), ( random() * 360 ).toFixed( 4 ), ( random() * 360 ).toFixed( 4 ), 0, 'U', number ++, 999, 1000, '.1E-3', '.1E-5', 0 ].join( ',' ) );

		}

	}

	return lines.join( '\r\n' ) + '\r\n';

}
