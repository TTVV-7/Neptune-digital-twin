// Zoos, off the open map: each pen the map has with an animal City Drive has too (wild-kinds.js) has that animal in it; a zoo whose pens
// aren't on the map is given some, on its own open ground. wild-sim.js keeps them in, zoo.js draws the fences and the boards. Plain sums.
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ a, b ] = ring[ i ], [ c, d ] = ring[ j ]; if ( b > y !== d > y && x < ( c - a ) * ( y - b ) / ( d - b ) + a ) hit = ! hit; } return hit; };
const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };

export const PIECE = 3;
// The words for each, in the languages of the map; an animal there's none like (a lion, a hippo) is left out rather than stood in for.
const WHO = [
	[ null, /polar bear|sloth bear|eisb|ours (blanc|polaire)|oso polar|panda|koala|sea lion|bear ?cat|anteater|bearded|elephant (seal|shrew)|camel ?spider|zebra ?fish|foxglove|flying fox/i ],
	[ 'elephant', /elephant|elefant|éléphant|olifant|słoń|слон|象|ゾウ|코끼리/i ], [ 'giraffe', /gira(f|ff)|jirafa|żyraf|жираф|长颈鹿|キリン|기린/i ], [ 'zebra', /zebra|zèbre|cebra|зебр|斑马|シマウマ|얼룩말/i ],
	[ 'camel', /\bcamel|dromedar|trampeltier|kamel|chameau|kameel|wielbłąd|верблюд|骆驼|ラクダ|낙타/i ], [ 'kangaroo', /kangaroo|wallab|wallaroo|känguru|kangourou|canguro|kangoeroe|кенгуру|袋鼠|カンガルー|캥거루/i ],
	[ 'penguin', /penguin|pinguin|pingouin|manchot|pingüin|pinguïn|pingwin|пингвин|企鹅|ペンギン|펭귄/i ], [ 'bear', /\bbears?\b|grizzl|\bbär|braunb|\bours\b|\bosos?\b|\bberen?\b|niedźwied|медвед|棕熊|黑熊|クマ|곰/i ],
	[ 'elk', /\belk\b|wapiti|moose|\belch|reindeer|caribou|rentier|\brenne|kudu|oryx|eland|sable antelope|waterbuck|addax|nyala/i ], [ 'deer', /\bdeer|hirsch|\breh|cerf|chevreuil|ciervo|\bhert|jeleń|олен|antelope|antilope|gazelle|impala|springbok|blackbuck|鹿|シカ|사슴/i ],
	[ 'zebu', /zebu|watusi|ankole|bison|buffalo|büffel|banteng|gaur|\byaks?\b|zubr|wisent/i ], [ 'cow', /\bcows?\b|cattle|\brinder/i ], [ 'capybara', /capybara|carpincho|capivara|wasserschwein/i ],
	[ 'macaque', /macaque|makak|baboon|pavian|babouin|mandrill|monkey|\baffen|\bsinges|\bmonos\b|猴|サル|원숭이/i ], [ 'raccoon', /raccoon|waschbär|raton laveur|mapache|\bcoatis?\b/i ], [ 'fox', /\bfox(es)?\b|\bfuchs|renard|\bzorro/i ],
	[ 'iguana', /iguana|leguan/i ], [ 'hare', /rabbit|\bhares?\b|kaninchen|\blapin|conejo/i ],
];
// Who a zoo with none on the map has, and how big a pen each is given (m).
const USUAL = [ [ 'giraffe', 40, 30 ], [ 'zebra', 36, 28 ], [ 'elephant', 44, 32 ], [ 'camel', 32, 24 ], [ 'bear', 26, 22 ], [ 'kangaroo', 28, 22 ], [ 'deer', 30, 22 ], [ 'macaque', 18, 16 ], [ 'capybara', 20, 16 ], [ 'penguin', 16, 14 ] ], FARM = [ [ 'cow', 24, 18 ], [ 'hare', 12, 10 ], [ 'deer', 24, 18 ], [ 'zebu', 24, 18 ] ];

/** Which of the game's animals a name or a species means, or null. */
export const animalOf = text => WHO.find( ( [ , words ] ) => words.test( text ) )?.[ 0 ] ?? null;

/** Whether the map's ground is a zoo with animals outside: 'zoo', 'farm' (one to pet), or null. */
export function zooOf( p ) {

	if ( p.class !== 'zoo' ) return null;
	const said = `${ p[ '@name' ] ?? '' } ${ p.source_tags ?? '' }`.replace( /\\/g, '' );
	if ( /aquari|butterfl|insect|reptil|schmetterling|papillon|"zoo":"(aviary|enclosure|cage|birds)"|serpent|snake|\bcats?\b|falcon|raptor|disused|abandoned/i.test( said ) ) return null;
	return /petting|\bfarm|streichel|kinderboerderij|"zoo":"petting_zoo"/i.test( said ) ? 'farm' : 'zoo';

}

/** Who's behind a fence, a wall or a hedge of the map's ( p its properties ), or null. */
export function pennedIn( p ) {

	const tags = `${ p.source_tags ?? '' }`.replace( /\\/g, '' );
	if ( ! /"attraction":"animal"|"zoo":"(enclosure|petting_zoo|safari_park)"|"species|"animal"/.test( tags ) ) return null;
	const all = [ p[ '@name' ] ?? '', /"species:wikipedia":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '', /"species:en":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '', /"animal":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '', /"(?:attraction|zoo):animal":"([^"]+)"/.exec( tags )?.[ 1 ] ?? '' ].join( ' ' );
	return animalOf( all );

}

/**
 * @param zoos [ { ring: [ [ x, y ] ] (m), kind: zooOf()'s } ], marks [ { ring, who: pennedIn()'s } ] the map's own pens
 * @param free( x, y, room ) whether a spot and so much round it is off the paths, the houses and the water
 * @returns { pens: [ [ who, x, y, ... (dm) ] ], fences: [ [ x, y (dm), heading (hundredths of a radian) ] ], boards, sheds: the same }, or null
 */
export function planZoo( zoos, marks, { free = () => true, half = Infinity } = {} ) {

	const pens = [], fences = [], boards = [], sheds = [], mids = [];
	const near = ( x, y, r ) => mids.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < r + q[ 2 ] );
	const keep = ( who, ring ) => { const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), w = Math.max( ...xs ) - Math.min( ...xs ), h = Math.max( ...ys ) - Math.min( ...ys ); mids.push( [ Math.min( ...xs ) + w / 2, Math.min( ...ys ) + h / 2, Math.max( w, h ) / 2 ] ); pens.push( [ who, ...ring.flatMap( q => q.map( v => Math.round( v * 10 ) ) ) ] ); };
	for ( const { ring, who } of marks ) {

		const area = areaOf( ring );
		if ( who && area > 90 && area < 90000 && ring.every( ( [ x, y ] ) => Math.abs( x ) < half && Math.abs( y ) < half ) && ! mids.some( q => Math.hypot( q[ 0 ] - ring[ 0 ][ 0 ], q[ 1 ] - ring[ 0 ][ 1 ] ) < 2 ) && pens.length < 60 ) keep( who, ring );

	}

	for ( const { ring, kind } of zoos ) {

		const area = areaOf( ring ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] );
		if ( area < ( kind === 'farm' ? 900 : 9000 ) || mids.filter( q => inside( ring, q[ 0 ], q[ 1 ] ) ).length >= 3 ) continue;
		const [ x0, x1, y0, y1 ] = [ Math.max( - half, Math.min( ...xs ) ), Math.min( half, Math.max( ...xs ) ), Math.max( - half, Math.min( ...ys ) ), Math.min( half, Math.max( ...ys ) ) ], spots = [];
		for ( let x = x0 + 8; x < x1; x += 13 ) for ( let y = y0 + 8; y < y1; y += 13 ) if ( inside( ring, x, y ) && spots.length < 2500 ) spots.push( [ x, y, hash( x, y ) ] );
		spots.sort( ( a, b ) => a[ 2 ] - b[ 2 ] );
		for ( const [ who, long, wide ] of kind === 'farm' ? FARM : USUAL ) {

			// (A zoo in several pieces on the map has one of each, not one to a piece.)
			if ( pens.some( ( pen, i ) => pen[ 0 ] === who && Math.hypot( mids[ i ][ 0 ] - ( x0 + x1 ) / 2, mids[ i ][ 1 ] - ( y0 + y1 ) / 2 ) < 450 ) ) continue;
			// (Turned whichever way fits; a little smaller where nothing that big does.)
			fitting: for ( const size of [ 1, 0.72 ] ) for ( const [ x, y, pick ] of spots ) {

				const L = long * size / 2, W = wide * size / 2;
				if ( near( x, y, L + 4 ) ) continue;
				for ( const a of [ pick * 1.57, pick * 1.57 + 0.785 ] ) {

					const s = Math.sin( a ), c = Math.cos( a ), at = ( l, w ) => [ x + s * l + c * w, y + c * l - s * w ];
					let ok = true;
					for ( let i = - 3; ok && i <= 3; i ++ ) for ( let j = - 3; ok && j <= 3; j ++ ) { const q = at( i / 3 * ( L + 1 ), j / 3 * ( W + 1 ) ); ok = inside( ring, ...q ) && Math.abs( q[ 0 ] ) < half - 2 && Math.abs( q[ 1 ] ) < half - 2 && free( ...q, 1.5 ); }
					if ( ! ok ) continue;
					const box = [ at( - L, - W ), at( L, - W ), at( L, W ), at( - L, W ) ];
					keep( who, box );
					box.forEach( ( p, i ) => { const q = box[ ( i + 1 ) % 4 ], far = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), n = Math.max( 1, Math.round( far / PIECE ) ), turn = Math.atan2( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ); for ( let k = 0; k < n; k ++ ) fences.push( [ Math.round( ( p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * k / n ) * 10 ), Math.round( ( p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * k / n ) * 10 ), Math.round( turn * 100 ), Math.round( far / n / PIECE * 100 ) ] ); } );
					boards.push( [ ...at( 0, W + 0.9 ).map( v => Math.round( v * 10 ) ), Math.round( Math.atan2( c, - s ) * 100 ) ] );
					// (A shelter against the back fence, open to the front.)
					sheds.push( [ ...at( L * 0.35, - W + 2.6 ).map( v => Math.round( v * 10 ) ), Math.round( Math.atan2( c, - s ) * 100 ) ] );
					break fitting;

				}

			}

		}

	}
	return pens.length ? { pens, fences, boards, sheds } : null;

}

/** What wild-sim.js asks: which pen a spot's in, and the pens near it, all in the place's own metres. */
export function zooPens( zoo ) {

	const all = zoo.pens.map( ( [ who, ...flat ], i ) => {

		const ring = Array.from( { length: flat.length / 2 }, ( _, k ) => [ flat[ k * 2 ] / 10, flat[ k * 2 + 1 ] / 10 ] ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), box = [ Math.min( ...xs ), Math.max( ...xs ), Math.min( ...ys ), Math.max( ...ys ) ];
		// (Its middle, or the spot within it that's furthest from its fence where it's bent.)
		let mid = [ ( box[ 0 ] + box[ 1 ] ) / 2, ( box[ 2 ] + box[ 3 ] ) / 2 ], best = - 1;
		for ( let a = 1; a < 8; a ++ ) for ( let b = 1; b < 8; b ++ ) { const x = box[ 0 ] + ( box[ 1 ] - box[ 0 ] ) * a / 8, y = box[ 2 ] + ( box[ 3 ] - box[ 2 ] ) * b / 8; if ( ! inside( ring, x, y ) ) continue; const d = Math.min( ...ring.map( ( p, k ) => { const q = ring[ ( k + 1 ) % ring.length ], ex = q[ 0 ] - p[ 0 ], ey = q[ 1 ] - p[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - p[ 0 ] ) * ex + ( y - p[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); return Math.hypot( p[ 0 ] + ex * t - x, p[ 1 ] + ey * t - y ); } ) ); if ( d > best ) { best = d; mid = [ x, y ]; } }
		return { who, name: `zoo ${ i }`, ring, box, mid, area: areaOf( ring ) };

	} );
	return { all, at: ( x, y ) => all.find( ( { box, ring } ) => x > box[ 0 ] && x < box[ 1 ] && y > box[ 2 ] && y < box[ 3 ] && inside( ring, x, y ) ) ?? null };

}

/** Whether a spot's on a fence or a board the game put up: ( e, n ) => bool, or null. */
export const zooTest = zoo => zoo?.fences.length ? ( e, n ) => zoo.fences.some( q => Math.abs( q[ 0 ] / 10 - e ) < 4 && Math.abs( q[ 1 ] / 10 - n ) < 4 ) || zoo.sheds.some( q => Math.hypot( q[ 0 ] / 10 - e, q[ 1 ] / 10 - n ) < 7 ) || zoo.boards.some( q => Math.hypot( q[ 0 ] / 10 - e, q[ 1 ] / 10 - n ) < 3 ) : null;
