// Fire stations, schools and hospitals, from the open map's word for a building: which of its walls is the front, what's before it, and
// what it says over the door there. services.js draws the red doors, porches, signs and helipads. Plain sums, tested in node
// (scripts/test-city-services.mjs).

const hash = s => { let h = 2166136261; for ( const c of String( s ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
export const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
export const fromLine = ( x, y, ax, ay, bx, by ) => { const dx = bx - ax, dy = by - ay, t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); return [ ax + dx * t - x, ay + dy * t - y ]; };

// What's written on them: a fire station, a hospital, its way in for emergencies, a school.
const WORDS = {
	en: [ 'FIRE STATION', 'HOSPITAL', 'EMERGENCY', 'SCHOOL' ], gb: [ 'FIRE STATION', 'HOSPITAL', 'EMERGENCY', 'SCHOOL' ], fr: [ 'SAPEURS-POMPIERS', 'HÔPITAL', 'URGENCES', 'ÉCOLE' ], de: [ 'FEUERWEHR', 'KRANKENHAUS', 'NOTAUFNAHME', 'SCHULE' ],
	es: [ 'BOMBEROS', 'HOSPITAL', 'URGENCIAS', 'ESCUELA' ], pt: [ 'BOMBEIROS', 'HOSPITAL', 'URGÊNCIA', 'ESCOLA' ], it: [ 'VIGILI DEL FUOCO', 'OSPEDALE', 'PRONTO SOCCORSO', 'SCUOLA' ], nl: [ 'BRANDWEER', 'ZIEKENHUIS', 'SPOEDEISENDE HULP', 'SCHOOL' ],
	da: [ 'BRANDSTATION', 'HOSPITAL', 'AKUTMODTAGELSE', 'SKOLE' ], no: [ 'BRANNSTASJON', 'SYKEHUS', 'AKUTTMOTTAK', 'SKOLE' ], sv: [ 'BRANDSTATION', 'SJUKHUS', 'AKUTMOTTAGNING', 'SKOLA' ], fi: [ 'PALOASEMA', 'SAIRAALA', 'PÄIVYSTYS', 'KOULU' ],
	pl: [ 'STRAŻ POŻARNA', 'SZPITAL', 'SOR', 'SZKOŁA' ], cs: [ 'HASIČI', 'NEMOCNICE', 'POHOTOVOST', 'ŠKOLA' ], ja: [ '消防署', '病院', '救急入口', '学校' ], ko: [ '소방서', '병원', '응급실', '학교' ], zh: [ '消防救援站', '医院', '急诊', '学校' ],
};

/** The words and the ways of a spot: whose language, and whose fire engines, ambulances and school buses. */
export function serviceZone( lat, lon ) {

	const at = ( a, b, c, d ) => lat > a && lat < b && lon > c && lon < d;
	let tongue = null, style = 'other';
	if ( at( 24, 72, - 170, - 52 ) && ! ( lat < 32.5 && lon > - 117.2 && lon < - 97 && lat < 25.8 + ( - 97 - lon ) * 0.33 ) ) { tongue = at( 45, 63, - 79.5, - 64 ) && ! ( lat < 47.4 && lon > - 69 ) && ! ( lat < 45.6 && lon < - 74.4 ) ? 'fr' : 'en'; style = lat > 49 || lat > 41.7 && lon > - 83.1 && lon < - 79 && lat > 42.9 || lat > 45 && lon > - 79.5 && lon < - 71.4 || lat > 43.3 && lon > - 66.95 || lat > 47.4 && lon > - 69.2 || lat > 46.4 && lon > - 79.5 && lon < - 70 ? 'canada' : 'usa'; if ( lat < 49 && lat > 48.2 && lon < - 123.05 && lon > - 125.5 ) style = 'canada'; if ( lat > 60 && lon < - 141 ) style = 'usa'; }
	else if ( at( - 34, 6, - 74, - 34 ) && lon > - 58 + Math.max( 0, - lat - 24 ) * 0.5 ) tongue = 'pt';
	else if ( at( - 56, 33, - 118, - 34 ) ) tongue = 'es';
	else if ( at( 49.8, 61, - 11, 2 ) ) { tongue = 'gb'; style = 'britain'; }
	else if ( at( 36.8, 42.2, - 9.6, - 6.8 ) ) tongue = 'pt';
	else if ( at( 35.9, 43.4, - 9.4, 3.4 ) || at( 27, 30, - 19, - 13 ) || at( 38.5, 40.2, 1, 4.4 ) ) tongue = 'es';
	else if ( at( 50.7, 53.7, 3.3, 7.1 ) && ! ( lat < 51.8 && lon > 6.2 ) ) tongue = 'nl';
	else if ( at( 42.3, 51.1, - 5, 7.6 ) || at( 45.8, 46.6, 6, 7.1 ) ) tongue = 'fr';
	else if ( at( 36, 46.6, 6.6, 18.6 ) && ! ( lon > 13.7 && lat > 44.6 ) && ! ( lon > 15 && lat > 42 ) ) tongue = 'it';
	else if ( at( 54.7, 57.8, 8, 12.7 ) ) tongue = 'da';
	else if ( at( 57.8, 71.3, 4.5, 31 ) && ( lon < 11.4 || lat > 64 && lon < 11.4 + ( lat - 64 ) * 1.5 ) ) tongue = 'no';
	else if ( at( 55.3, 69, 11, 20 ) ) tongue = 'sv';
	else if ( at( 59.7, 70, 20.5, 30 ) ) tongue = 'fi';
	else if ( at( 48.5, 51.05, 12.1, 18.8 ) && ! ( lat > 50.4 && lon < 13.4 ) ) tongue = 'cs';
	else if ( at( 49, 54.9, 14.6, 24 ) ) tongue = 'pl';
	else if ( at( 45.8, 55, 5.9, 17.2 ) ) tongue = 'de';
	else if ( at( 24, 46, 129.6, 146 ) ) { tongue = 'ja'; style = 'japan'; }
	else if ( at( 33, 38.6, 124.5, 129.7 ) ) tongue = 'ko';
	else if ( at( 18, 53, 98, 123 ) && ! ( lat < 22 && lon < 108 ) ) tongue = 'zh';
	else if ( at( - 48, - 10, 112, 179 ) || at( - 35, - 22, 16, 33 ) || at( 1.1, 1.5, 103.6, 104.1 ) ) tongue = 'en';
	if ( style === 'other' && at( 35, 72, - 25, 40 ) ) style = 'europe';
	const [ fire, hospital, emergency, school ] = WORDS[ tongue ] ?? [];
	return { tongue, style, words: { fire, hospital, emergency, school } };

}

/** Whether a piece of land is a school's or a hospital's own. */
export const isCampus = p => /^(school|kindergarten|hospital|clinic)$/.test( p.class ?? '' );

/** What it is, by the map: 'fire', 'school', 'hospital' or null. */
export function serviceOf( p, area ) {

	const kind = p.class ?? '', name = p[ '@name' ] ?? '';
	if ( kind === 'fire_station' ) return area > 90 ? 'fire' : null;
	if ( kind === 'hospital' ) return area > 500 && ! /parking|parkade|garage|laborator|power ?house|boiler/i.test( name ) ? 'hospital' : null;
	if ( kind === 'school' || kind === 'kindergarten' ) return area > 320 && ! /gym|portable|shed|pool|garage/i.test( name ) ? 'school' : null;
	return null;

}

/** The biggest circle that fits in an outline, near enough: { x, y, r }. */
export function roomOn( ring ) {

	let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
	for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
	const step = Math.max( 2, Math.min( x1 - x0, y1 - y0 ) / 12 ), best = { x: 0, y: 0, r: 0 };
	for ( let x = x0 + step; x < x1; x += step ) for ( let y = y0 + step; y < y1; y += step ) {

		if ( ! inside( ring, x, y ) ) continue;
		let r = Infinity;
		for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) r = Math.min( r, Math.hypot( ...fromLine( x, y, ...ring[ j ], ...ring[ i ] ) ) );
		if ( r > best.r ) Object.assign( best, { x, y, r } );

	}
	return best;

}

// Its walls, those that run on in a line as one: [ { a, b, long, nx, ny (outward) } ].
export function wallsOf( ring ) {

	let turn = 0;
	ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; turn += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } );
	const s = Math.sign( turn ) || 1, walls = [];
	ring.forEach( ( a, i ) => {

		const b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( long < 0.3 ) return;
		const nx = ( b[ 1 ] - a[ 1 ] ) / long * s, ny = - ( b[ 0 ] - a[ 0 ] ) / long * s, last = walls[ walls.length - 1 ];
		if ( last && last.nx * nx + last.ny * ny > 0.997 && Math.hypot( last.b[ 0 ] - a[ 0 ], last.b[ 1 ] - a[ 1 ] ) < 0.4 && Math.abs( ( b[ 0 ] - last.a[ 0 ] ) * last.nx + ( b[ 1 ] - last.a[ 1 ] ) * last.ny ) < 0.35 ) { last.b = b; last.long = Math.hypot( b[ 0 ] - last.a[ 0 ], b[ 1 ] - last.a[ 1 ] ); return; }
		walls.push( { a, b, long, nx, ny } );

	} );
	return walls;

}

const LEAST = { fire: 6.5, school: 9, hospital: 13 }, APART = { fire: 60, school: 130, hospital: 220 }, ROOM = { fire: 9, school: 4, hospital: 8 };

/**
 * @param buildings [ { ring, area, top, p } ] (m), streets [ [ x0, y0, x1, y1, half its width ] ]
 * @param zone serviceZone()'s; lie( x, y ) the ground's height; free( x, y ) whether nothing's built there; half the square's
 * @param grounds the campuses, which mostly have the name: [ { ring, name } ]
 * @param roof ( x, y ) the highest roof there (m over its ground): a helipad only goes where that's level
 * @returns [ { kind, at: [ x, y ], out: [ nx, ny ], long, high, room (m to the street's edge), ground: its height at 0, 4, 8 ... m out, y, name, word, extra, style, seed, pad: { x, y, r, top } } ]
 */
export function planServices( buildings, { streets, zone, lie = () => 0, free = () => true, half = Infinity, grounds = [], roof = null } ) {

	const list = [], all = buildings.map( b => ( { ...b, kind: serviceOf( b.p, b.area ) } ) ).filter( b => b.kind ).sort( ( a, b ) => ( b.p[ '@name' ] ? 1 : 0 ) * 800 + b.area - ( a.p[ '@name' ] ? 1 : 0 ) * 800 - a.area );
	for ( const { ring, top, p, kind } of all ) {

		let best = null, most = 0;
		for ( const wall of wallsOf( ring ) ) {

			if ( wall.long < LEAST[ kind ] ) continue;
			const x = ( wall.a[ 0 ] + wall.b[ 0 ] ) / 2, y = ( wall.a[ 1 ] + wall.b[ 1 ] ) / 2, { nx, ny } = wall;
			if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half ) continue;
			// How far it is to a street that way, and whether anything's in between.
			let room = 80, faces = 0.25;
			for ( const [ x0, y0, x1, y1, wide ] of streets ) {

				if ( Math.min( x0, x1 ) > x + 90 || Math.max( x0, x1 ) < x - 90 || Math.min( y0, y1 ) > y + 90 || Math.max( y0, y1 ) < y - 90 ) continue;
				const [ dx, dy ] = fromLine( x + nx * 2, y + ny * 2, x0, y0, x1, y1 ), d = Math.hypot( dx, dy ), to = ( dx * nx + dy * ny ) / ( d || 1 );
				if ( to > 0.6 && d + 2 - wide < room ) { room = d + 2 - wide; faces = to; }

			}
			let clear = 0;
			for ( let d = 1.5; d <= 16 && free( x + nx * d, y + ny * d ) && free( x + nx * d - ny * 3, y + ny * d + nx * 3 ) && free( x + nx * d + ny * 3, y + ny * d - nx * 3 ); d += 1.5 ) clear = d;
			if ( clear < 2.5 || room < 1.2 ) continue;
			const score = Math.min( wall.long, 45 ) * faces / ( 14 + room ) * Math.min( 1, clear / ROOM[ kind ] );
			if ( score > most ) { most = score; best = { at: [ x, y ], out: [ nx, ny ], long: wall.long, room: Math.min( room, clear + 1 ) }; }

		}

		if ( ! best || list.some( one => one.kind === kind && Math.hypot( one.at[ 0 ] - best.at[ 0 ], one.at[ 1 ] - best.at[ 1 ] ) < APART[ kind ] ) ) continue;
		const on = d => lie( best.at[ 0 ] + best.out[ 0 ] * d, best.at[ 1 ] + best.out[ 1 ] * d ), circle = kind === 'hospital' && top > 11 && ! /gabled|hipped|dome|mansard/.test( p.roof_shape ?? '' ) ? roomOn( ring ) : null;
		const middle = [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length ), campus = kind === 'fire' ? null : grounds.find( g => g.name && inside( g.ring, ...middle ) );
		const name = campus?.name ?? p[ '@name' ] ?? '', word = zone.words[ kind ] ?? '';
		if ( ! name && ! word || campus && list.some( one => one.kind === kind && one.name === name ) ) continue;
		let pad = circle?.r > 10.5 ? { x: circle.x, y: circle.y, r: Math.min( 12, circle.r - 0.5 ), top } : null;
		if ( pad && roof ) {

			const tops = [ [ 0, 0 ], ...Array.from( { length: 8 }, ( _, k ) => [ Math.cos( k * Math.PI / 4 ) * pad.r, Math.sin( k * Math.PI / 4 ) * pad.r ] ) ].map( ( [ u, v ] ) => roof( pad.x + u, pad.y + v ) );
			pad = Math.max( ...tops ) - Math.min( ...tops ) < 1 ? { ...pad, top: Math.max( ...tops ) } : null;

		}
		list.push( { kind, ...best, high: top, ground: [ 0, 4, 8, 12, 16 ].map( on ), name, word, extra: zone.words.emergency ?? '', style: zone.style, seed: hash( p.id ?? name ), ...pad && { pad } } );

	}
	return list;

}

/** The ground before one, for what mustn't stand there: its outline. */
export function apronOf( { kind, at: [ x, y ], out: [ nx, ny ], long, room } ) {

	const w = kind === 'fire' ? Math.min( long, 22 ) / 2 : kind === 'school' ? 5 : 9, d = Math.min( room, kind === 'fire' ? 14 : kind === 'school' ? 6 : 11 );
	return [ [ - w, 0 ], [ w, 0 ], [ w, d ], [ - w, d ] ].map( ( [ u, v ] ) => [ x - ny * u + nx * v, y + nx * u + ny * v ] );

}
