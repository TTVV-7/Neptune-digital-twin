// Greenwich mean sidereal time at `ms` (radians): how far the Earth's turned from the inertial frame.
export function gmst( ms ) {

	const d = ( ms - Date.UTC( 2000, 0, 1, 12 ) ) / 86400e3;
	const deg = 280.46061837 + 360.98564736629 * d;
	return ( ( deg % 360 ) + 360 ) % 360 * Math.PI / 180;

}
