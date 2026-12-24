// Mappers write a wall's colour as 'red' or 'blue': paint that weathers is never so pure. Its strength
// is brought down to what brick and render have, and neither black nor white stays quite that.
export function calmed( hex ) {

	const c = [ 1, 3, 5 ].map( i => parseInt( hex.slice( i, i + 2 ), 16 ) / 255 ), most = Math.max( ...c ), least = Math.min( ...c );
	const grey = c[ 0 ] * 0.3 + c[ 1 ] * 0.59 + c[ 2 ] * 0.11, keep = Math.min( 1, 0.42 / Math.max( 0.01, most - least ) );
	const light = Math.max( 0.16, Math.min( 0.93, grey ) );
	return '#' + c.map( v => Math.round( Math.max( 0, Math.min( 1, light + ( v - grey ) * keep ) ) * 255 ).toString( 16 ).padStart( 2, '0' ) ).join( '' );

}
